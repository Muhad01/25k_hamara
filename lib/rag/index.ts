import type { RagIndexItem, RagSearchResult } from "./types"

export function cosineSimilarity(a: number[], b: number[]) {
  let dot = 0
  let normA = 0
  let normB = 0
  const len = Math.min(a.length, b.length)
  for (let i = 0; i < len; i += 1) {
    dot += a[i] * b[i]
    normA += a[i] * a[i]
    normB += b[i] * b[i]
  }
  if (normA === 0 || normB === 0) return 0
  return dot / (Math.sqrt(normA) * Math.sqrt(normB))
}

export function searchIndex(
  index: RagIndexItem[],
  queryEmbedding: number[],
  topK = 5,
  minScore = 0.15
): RagSearchResult[] {
  const scored = index
    .map((item) => ({
      score: cosineSimilarity(item.embedding, queryEmbedding),
      item,
    }))
    .filter((x) => x.score >= minScore)
    .sort((a, b) => b.score - a.score)
    .slice(0, topK)

  return scored.map(({ score, item }) => ({
    score,
    id: item.id,
    caseId: item.caseId,
    caseName: item.caseName,
    court: item.court,
    jurisdiction: item.jurisdiction,
    decisionDate: item.decisionDate,
    citation: item.citation,
    text: item.text,
  }))
}
