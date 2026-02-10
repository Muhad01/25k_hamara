import fs from "fs"
import path from "path"
import { fileURLToPath } from "url"
import { GoogleGenerativeAI } from "@google/generative-ai"

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

const INPUT = path.resolve(__dirname, "../cap_cases.json")
const OUTPUT = path.resolve(__dirname, "../data/rag_index.json")

const apiKey = process.env.GOOGLE_API_KEY
if (!apiKey) {
  console.error("Missing GOOGLE_API_KEY")
  process.exit(1)
}

const genAI = new GoogleGenerativeAI(apiKey)
const model = genAI.getGenerativeModel({ model: "text-embedding-004" })

const MAX_CHARS = 1800
const MIN_CHARS = 400

function extractCapChunks(c) {
  const caseId = String(c.id)
  const caseName = c.name || c.name_abbreviation || "Unknown Case"
  const court = c.court?.name
  const jurisdiction = c.jurisdiction?.name
  const decisionDate = c.decision_date
  const citation = c.citations && c.citations[0] ? c.citations[0].cite : undefined
  const opinions = c.casebody?.opinions || []
  const text = opinions.map((o) => o.text || "").join("\n\n").trim()
  if (!text) return []

  const paragraphs = text.split(/\n{2,}/g).map((p) => p.trim()).filter(Boolean)
  const chunks = []
  let buf = ""
  let idx = 0

  const pushBuf = () => {
    const trimmed = buf.trim()
    if (trimmed.length >= MIN_CHARS) {
      chunks.push({
        id: `${caseId}-${idx}`,
        caseId,
        caseName,
        court,
        jurisdiction,
        decisionDate,
        citation,
        text: trimmed,
      })
      idx += 1
    }
    buf = ""
  }

  for (const p of paragraphs) {
    if ((buf + "\n\n" + p).length > MAX_CHARS) {
      pushBuf()
      buf = p
    } else {
      buf = buf ? `${buf}\n\n${p}` : p
    }
  }
  if (buf) pushBuf()

  return chunks
}

async function embed(text) {
  const result = await model.embedContent({
    content: { parts: [{ text }], role: "user" },
  })
  return result.embedding.values
}

async function main() {
  const raw = JSON.parse(fs.readFileSync(INPUT, "utf-8"))
  const chunks = raw.flatMap(extractCapChunks)

  const index = []
  for (let i = 0; i < chunks.length; i += 1) {
    const chunk = chunks[i]
    const embedding = await embed(chunk.text)
    index.push({ ...chunk, embedding })
    if ((i + 1) % 25 === 0) {
      console.log(`embedded ${i + 1}/${chunks.length}`)
    }
  }

  fs.writeFileSync(OUTPUT, JSON.stringify(index, null, 2))
  console.log(`wrote ${OUTPUT} (${index.length} chunks)`)
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
