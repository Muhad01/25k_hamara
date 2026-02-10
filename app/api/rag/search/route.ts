import { NextRequest } from "next/server"
import fs from "fs"
import path from "path"
import { execFileSync } from "child_process"
import { searchIndex } from "@/lib/rag/index"
import type { RagIndexItem } from "@/lib/rag/types"

const INDEX_PATH = path.resolve(process.cwd(), "data/rag_index.json")
const EMBED_SCRIPT = path.resolve(process.cwd(), "scripts/embed-query.py")

let cachedIndex: RagIndexItem[] | null = null

function loadIndex() {
  if (cachedIndex) return cachedIndex
  const raw = fs.readFileSync(INDEX_PATH, "utf-8")
  cachedIndex = JSON.parse(raw)
  return cachedIndex
}

function embedQuery(query: string) {
  const output = execFileSync("python3", [EMBED_SCRIPT, query], {
    encoding: "utf-8",
    env: process.env,
  })
  const parsed = JSON.parse(output)
  return parsed.embedding as number[]
}

export async function POST(req: NextRequest) {
  const body = await req.json()
  const query = String(body?.query || "").trim()
  const topK = Number(body?.topK || 5)
  if (!query) {
    return Response.json({ error: "Missing query" }, { status: 400 })
  }

  const index = loadIndex()
  const queryEmbedding = embedQuery(query)
  const results = searchIndex(index, queryEmbedding, topK)

  return Response.json({
    query,
    topK,
    results,
  })
}
