import { NextRequest } from "next/server"
import path from "path"
import { execFileSync } from "child_process"

const SCRIPT_PATH = path.resolve(process.cwd(), "scripts/predict_outcomes.py")
const TRAIN_SCRIPT = path.resolve(process.cwd(), "scripts/train_outcome_models.py")
const MODEL_DIR = path.resolve(process.cwd(), "data/models")
const MODEL_FILES = [
  "settlement_model.joblib",
  "plaintiff_win_model.joblib",
  "appeal_model.joblib",
]

export async function POST(req: NextRequest) {
  const body = await req.json()
  const payload = JSON.stringify(body)

  const hasAllModels = MODEL_FILES.every((f) => {
    try {
      return require("fs").existsSync(path.join(MODEL_DIR, f))
    } catch {
      return false
    }
  })

  if (!hasAllModels) {
    try {
      execFileSync("python3", [TRAIN_SCRIPT], {
        encoding: "utf-8",
        env: process.env,
      })
    } catch (err: any) {
      const stderr = err?.stderr?.toString() || ""
      const message = stderr || err?.message || "Outcome model training failed"
      return Response.json({ error: message }, { status: 500 })
    }
  }

  let output = ""
  try {
    output = execFileSync("python3", [SCRIPT_PATH], {
      input: payload,
      encoding: "utf-8",
      env: process.env,
    })
  } catch (err: any) {
    const stderr = err?.stderr?.toString() || ""
    const message = stderr || err?.message || "Outcome inference failed"
    return Response.json({ error: message }, { status: 500 })
  }

  return Response.json(JSON.parse(output))
}
