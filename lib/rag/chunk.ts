import type { RagChunk } from "./types"

type CapCase = {
  id: number | string
  name?: string
  name_abbreviation?: string
  decision_date?: string
  citations?: Array<{ type?: string; cite?: string }>
  court?: { name?: string }
  jurisdiction?: { name?: string }
  casebody?: { opinions?: Array<{ text?: string }> }
}

const MAX_CHARS = 1800
const MIN_CHARS = 400

export function extractCapChunks(c: CapCase): RagChunk[] {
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
  const chunks: RagChunk[] = []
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
