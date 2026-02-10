import { NextResponse } from "next/server"
import { createClient } from "@supabase/supabase-js"
import fs from "fs"
import os from "os"
import path from "path"
import { execFileSync } from "child_process"

export const runtime = "nodejs"

type ExtractedIntake = {
  case_number?: string
  request_type?: string
  urgency_reason?: string
  preferred_dates?: string[]
  justification?: string
}

const getSupabaseClient = () => {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
  const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!supabaseUrl || !supabaseKey) {
    throw new Error("Supabase credentials not configured")
  }
  return createClient(supabaseUrl, supabaseKey)
}

const ensureEnv = (key: string) => {
  const value = process.env[key]
  if (!value) {
    throw new Error(`Missing ${key}`)
  }
  return value
}

const callDeepgramStt = async (audioBuffer: ArrayBuffer, contentType: string) => {
  const apiKey = ensureEnv("DEEPGRAM_API_KEY")
  const url = process.env.DEEPGRAM_STT_URL || "https://api.deepgram.com/v1/listen"
  const res = await fetch(url, {
    method: "POST",
    headers: {
      Authorization: `Token ${apiKey}`,
      "Content-Type": contentType || "audio/webm",
    },
    body: audioBuffer,
  })
  if (!res.ok) {
    const msg = await res.text()
    const detail = msg?.trim() ? msg : "empty response body"
    throw new Error(`Deepgram STT failed (${res.status} ${res.statusText}): ${detail}`)
  }
  const json = await res.json()
  const transcript =
    json?.results?.channels?.[0]?.alternatives?.[0]?.transcript || ""
  return transcript
}

const callLocalWhisperStt = async (audioBuffer: ArrayBuffer, filename: string) => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "voice-intake-"))
  const filePath = path.join(tmpDir, filename)
  fs.writeFileSync(filePath, Buffer.from(audioBuffer))

  try {
    const scriptPath = path.resolve(process.cwd(), "scripts/whisper_stt.py")
    const output = execFileSync("python3", [scriptPath, filePath], {
      encoding: "utf-8",
      env: process.env,
    })
    const parsed = JSON.parse(output)
    return parsed.transcript || ""
  } finally {
    try {
      fs.unlinkSync(filePath)
      fs.rmdirSync(tmpDir)
    } catch {
      // best effort cleanup
    }
  }
}

const callGeminiExtract = async (transcript: string) => {
  const apiKey = ensureEnv("GEMINI_API_KEY")
  const url =
    process.env.GEMINI_API_URL ||
    "https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-pro:generateContent"

  const prompt = `Extract a JSON object for a court priority request.
Return ONLY valid JSON with keys: case_number, request_type, urgency_reason, preferred_dates, justification.
Transcript: ${transcript}`

  const res = await fetch(`${url}?key=${apiKey}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      contents: [{ parts: [{ text: prompt }] }],
      generationConfig: { temperature: 0.2 },
    }),
  })
  if (!res.ok) {
    const msg = await res.text()
    throw new Error(`Gemini extract failed: ${msg}`)
  }
  const json = await res.json()
  const text =
    json?.candidates?.[0]?.content?.parts?.[0]?.text ||
    json?.candidates?.[0]?.content?.parts?.map((p: any) => p?.text).join("") ||
    ""
  let extracted: ExtractedIntake = {}
  try {
    extracted = JSON.parse(text)
  } catch {
    extracted = { justification: text }
  }
  return extracted
}

const callDeepgramTts = async (text: string) => {
  const apiKey = ensureEnv("DEEPGRAM_API_KEY")
  const url = process.env.DEEPGRAM_TTS_URL || "https://api.deepgram.com/v1/speak"
  const voice = process.env.DEEPGRAM_TTS_VOICE || "aura-asteria-en"
  const res = await fetch(`${url}?voice=${encodeURIComponent(voice)}`, {
    method: "POST",
    headers: {
      Authorization: `Token ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ text }),
  })
  if (!res.ok) {
    const msg = await res.text()
    throw new Error(`Deepgram TTS failed: ${msg}`)
  }
  const audio = await res.arrayBuffer()
  const audioBase64 = Buffer.from(audio).toString("base64")
  return `data:audio/mpeg;base64,${audioBase64}`
}

const callUpliftTts = async (text: string) => {
  const apiKey = ensureEnv("UPLIFT_TTS_API_KEY")
  const voiceId = process.env.UPLIFT_TTS_VOICE_ID || "v_meklc281"
  const wsUrl =
    process.env.UPLIFT_TTS_WS_URL ||
    "wss://api.upliftai.org/text-to-speech/multi-stream"

  return await new Promise<string>(async (resolve, reject) => {
    let io: typeof import("socket.io-client").io
    try {
      ;({ io } = await import("socket.io-client"))
    } catch (err) {
      reject(new Error("Failed to load socket.io-client for Uplift TTS"))
      return
    }
    const requestId = crypto.randomUUID()
    const chunks: Buffer[] = []
    const socket = io(wsUrl, {
      auth: { token: apiKey },
      transports: ["websocket"],
    })

    const cleanup = () => {
      socket.disconnect()
    }

    const timeout = setTimeout(() => {
      cleanup()
      reject(new Error("Uplift TTS timeout"))
    }, 20000)

    socket.on("connect_error", (err) => {
      clearTimeout(timeout)
      cleanup()
      reject(err)
    })

    socket.on("message", (data: any) => {
      switch (data?.type) {
        case "ready":
          socket.emit("synthesize", {
            type: "synthesize",
            requestId,
            text,
            voiceId,
            outputFormat: "MP3_22050_32",
          })
          break
        case "audio":
          if (data?.requestId === requestId && data?.audio) {
            chunks.push(Buffer.from(data.audio, "base64"))
          }
          break
        case "audio_end":
          if (data?.requestId === requestId) {
            clearTimeout(timeout)
            const audio = Buffer.concat(chunks)
            cleanup()
            resolve(`data:audio/mpeg;base64,${audio.toString("base64")}`)
          }
          break
        case "error":
          if (!data?.requestId || data?.requestId === requestId) {
            clearTimeout(timeout)
            cleanup()
            reject(new Error(data?.message || "Uplift TTS error"))
          }
          break
        default:
          break
      }
    })
  })
}

export async function POST(req: Request) {
  try {
    const form = await req.formData()
    const audioFile = form.get("audio") as File | null
    const caseNumber = (form.get("case_number") as string | null)?.trim()
    const typedJustification = (form.get("typed_justification") as string | null)?.trim()

    if (!audioFile) {
      return NextResponse.json({ error: "Missing audio file" }, { status: 400 })
    }
    if (!caseNumber) {
      return NextResponse.json({ error: "Missing case number" }, { status: 400 })
    }

    const audioBuffer = await audioFile.arrayBuffer()
    const useLocalWhisper =
      process.env.WHISPER_STT_MODE === "local" || !process.env.DEEPGRAM_API_KEY
    const transcript = useLocalWhisper
      ? await callLocalWhisperStt(audioBuffer, audioFile.name || "intake.webm")
      : await callDeepgramStt(audioBuffer, audioFile.type || "audio/webm")
    const extracted = await callGeminiExtract(transcript)
    if (typedJustification) {
      extracted.justification = typedJustification
    }

    const supabase = getSupabaseClient()
    const { data: caseRow, error: caseError } = await supabase
      .from("cases")
      .select("id, case_number")
      .eq("case_number", caseNumber)
      .maybeSingle()

    if (caseError) {
      throw new Error(caseError.message)
    }
    if (!caseRow?.id) {
      return NextResponse.json(
        { error: "Case number not found" },
        { status: 404 }
      )
    }

    const justification =
      extracted?.justification ||
      extracted?.urgency_reason ||
      transcript ||
      "Voice request"

    const { error: insertError } = await supabase
      .from("priority_requests")
      .insert({
        case_id: caseRow.id,
        justification,
        status: "pending",
      })

    if (insertError) {
      throw new Error(insertError.message)
    }

    const responseText =
      "آپ کی ترجیحی درخواست موصول ہو گئی ہے۔ ہم جلد جائزہ لیں گے۔"
    const ttsAudio = process.env.UPLIFT_TTS_API_KEY
      ? await callUpliftTts(responseText)
      : await callDeepgramTts(responseText)

    return NextResponse.json({
      message: "Request submitted",
      transcript,
      extracted,
      tts_audio: ttsAudio,
    })
  } catch (err: any) {
    const detail = {
      error: err?.message || "Voice intake failed",
      stack: err?.stack || null,
    }
    console.error("VOICE_INTAKE_ERROR", detail)
    return NextResponse.json(detail, { status: 500 })
  }
}
