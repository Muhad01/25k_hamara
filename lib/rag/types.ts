export type RagChunk = {
  id: string
  caseId: string
  caseName: string
  court?: string
  jurisdiction?: string
  decisionDate?: string
  citation?: string
  text: string
}

export type RagIndexItem = RagChunk & {
  embedding: number[]
}

export type RagSearchResult = RagChunk & {
  score: number
}
