import { NextRequest } from "next/server"
import path from "path"
import { execFileSync } from "child_process"
import fs from "fs"

const SCRIPT_PATH = path.resolve(process.cwd(), "scripts/predict_model.py")
const TRAIN_SCRIPT = path.resolve(process.cwd(), "scripts/train_models.py")
const MODEL_DIR = path.resolve(process.cwd(), "data/models")

const TARGET_MODELS: Record<string, string> = {
  hearing_duration_minutes: "hearing_duration_model.joblib",
  num_hearings: "num_hearings_model.joblib",
}

export async function POST(req: NextRequest) {
  const body = await req.json()
  const target = String(body?.target || "").trim()

  if (!target) {
    return Response.json({ error: "Missing target" }, { status: 400 })
  }

  const payload = JSON.stringify(body)

  const modelFile = TARGET_MODELS[target]
  if (!modelFile) {
    return Response.json({ error: "Unknown target" }, { status: 400 })
  }

  const modelPath = path.join(MODEL_DIR, modelFile)
  if (!fs.existsSync(modelPath)) {
    try {
      execFileSync("python3", [TRAIN_SCRIPT], {
        encoding: "utf-8",
        env: process.env,
      })
    } catch (err: any) {
      const stderr = err?.stderr?.toString() || ""
      const message = stderr || err?.message || "Model training failed"
      return Response.json({ error: message }, { status: 500 })
    }
  }

  let output = ""
  try {
    output = execFileSync("python3", [SCRIPT_PATH, target], {
      input: payload,
      encoding: "utf-8",
      env: process.env,
    })
  } catch (err: any) {
    const stderr = err?.stderr?.toString() || ""
    const message = stderr || err?.message || "Model inference failed"
    return Response.json({ error: message }, { status: 500 })
  }

  return Response.json(JSON.parse(output))
}
