import type { LocalDocResult } from '../api/types'

export interface IndexedChunk {
  id: string
  filePath: string
  title: string
  text: string
  section?: string
  page?: number
  embedding?: number[]
}

const STOP_WORDS = new Set([
  'the', 'a', 'an', 'and', 'or', 'but', 'in', 'on', 'at', 'to', 'for', 'of', 'with', 'by', 'is', 'are', 'was', 'were', 'be', 'this', 'that', 'it', 'as', 'from',
])

export function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .split(/[^\p{L}\p{N}]+/u)
    .filter((token) => token.length > 1 && !STOP_WORDS.has(token))
}

export function cosineSimilarity(a: number[], b: number[]): number {
  if (a.length === 0 || a.length !== b.length) return 0
  let dot = 0
  let normA = 0
  let normB = 0
  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i]
    normA += a[i] * a[i]
    normB += b[i] * b[i]
  }
  const denom = Math.sqrt(normA) * Math.sqrt(normB)
  return denom > 0 ? dot / denom : 0
}

/**
 * Pure-TypeScript BM25 scoring over indexed chunks.
 */
export function rankByBm25(
  query: string,
  chunks: IndexedChunk[],
  k1 = 1.5,
  b = 0.75
): Array<{ chunk: IndexedChunk; score: number }> {
  const queryTerms = Array.from(new Set(tokenize(query)))
  if (queryTerms.length === 0 || chunks.length === 0) return []

  const tokenizedDocs = chunks.map((chunk) => tokenize(`${chunk.title} ${chunk.section || ''} ${chunk.text}`))
  const totalDocs = chunks.length
  const avgDocLen = tokenizedDocs.reduce((sum, tokens) => sum + tokens.length, 0) / Math.max(1, totalDocs)

  // Document frequency per query term
  const docFreq = new Map<string, number>()
  for (const term of queryTerms) {
    let df = 0
    for (const tokens of tokenizedDocs) {
      if (tokens.includes(term)) df++
    }
    docFreq.set(term, df)
  }

  const scored: Array<{ chunk: IndexedChunk; score: number }> = []

  for (let i = 0; i < chunks.length; i++) {
    const tokens = tokenizedDocs[i]
    const docLen = tokens.length || 1
    const tfMap = new Map<string, number>()
    for (const t of tokens) {
      tfMap.set(t, (tfMap.get(t) || 0) + 1)
    }

    let score = 0
    for (const term of queryTerms) {
      const tf = tfMap.get(term) || 0
      if (tf === 0) continue
      const df = docFreq.get(term) || 0
      const idf = Math.log(1 + (totalDocs - df + 0.5) / (df + 0.5))
      const denom = tf + k1 * (1 - b + b * (docLen / avgDocLen))
      score += idf * ((tf * (k1 + 1)) / denom)
    }

    if (score > 0) {
      scored.push({ chunk: chunks[i], score })
    }
  }

  return scored.sort((a, bItem) => bItem.score - a.score)
}

/**
 * Hybrid retrieval combining BM25 lexical ranking with cosine vector similarity
 * via Reciprocal Rank Fusion (RRF), automatically falling back to pure BM25
 * when query/chunk embeddings are not available.
 */
export function retrieveChunks(
  query: string,
  chunks: IndexedChunk[],
  options: { topK?: number; queryEmbedding?: number[] } = {}
): LocalDocResult[] {
  const topK = options.topK ?? 6
  if (!query.trim() || chunks.length === 0) return []

  const bm25Ranked = rankByBm25(query, chunks)

  const queryEmbedding = options.queryEmbedding
  const hasEmbeddings =
    Array.isArray(queryEmbedding) &&
    queryEmbedding.length > 0 &&
    chunks.some((c) => Array.isArray(c.embedding) && c.embedding.length === queryEmbedding.length)

  if (!hasEmbeddings) {
    const maxScore = bm25Ranked[0]?.score || 1
    return bm25Ranked.slice(0, topK).map(({ chunk, score }) => ({
      id: chunk.id,
      title: chunk.title,
      filePath: chunk.filePath,
      excerpt: chunk.text,
      score: Math.round((score / maxScore) * 100) / 100,
      section: chunk.section,
      page: chunk.page,
    }))
  }

  const vectorRanked = chunks
    .filter((c) => Array.isArray(c.embedding) && c.embedding.length === queryEmbedding.length)
    .map((chunk) => ({
      chunk,
      score: cosineSimilarity(queryEmbedding, chunk.embedding!),
    }))
    .filter((item) => item.score > 0.15)
    .sort((a, b) => b.score - a.score)

  // Reciprocal Rank Fusion (k = 60)
  const rrfK = 60
  const rrfScores = new Map<string, { chunk: IndexedChunk; score: number }>()

  bm25Ranked.slice(0, 30).forEach((entry, rank) => {
    const prev = rrfScores.get(entry.chunk.id)
    const add = 1 / (rrfK + rank + 1)
    rrfScores.set(entry.chunk.id, { chunk: entry.chunk, score: (prev?.score || 0) + add })
  })

  vectorRanked.slice(0, 30).forEach((entry, rank) => {
    const prev = rrfScores.get(entry.chunk.id)
    const add = 1 / (rrfK + rank + 1)
    rrfScores.set(entry.chunk.id, { chunk: entry.chunk, score: (prev?.score || 0) + add })
  })

  const fused = Array.from(rrfScores.values()).sort((a, b) => b.score - a.score)
  const maxFused = fused[0]?.score || 1

  return fused.slice(0, topK).map(({ chunk, score }) => ({
    id: chunk.id,
    title: chunk.title,
    filePath: chunk.filePath,
    excerpt: chunk.text,
    score: Math.round((score / maxFused) * 100) / 100,
    section: chunk.section,
    page: chunk.page,
  }))
}
