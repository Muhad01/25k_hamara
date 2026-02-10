import { GoogleGenerativeAI } from "@google/generative-ai"

type EmbedOptions = {
  model?: string
}

const DEFAULT_MODEL = "text-embedding-004"

export async function embedText(texts: string[], opts: EmbedOptions = {}) {
  const apiKey = process.env.GOOGLE_API_KEY
  if (!apiKey) {
    throw new Error("Missing GOOGLE_API_KEY for embeddings")
  }

  const genAI = new GoogleGenerativeAI(apiKey)
  const model = genAI.getGenerativeModel({ model: opts.model || DEFAULT_MODEL })

  const embeddings: number[][] = []
  for (const text of texts) {
    const result = await model.embedContent({
      content: { parts: [{ text }], role: "user" },
    })
    embeddings.push(result.embedding.values)
  }
  return embeddings
}
