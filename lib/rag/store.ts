import crypto from 'crypto'
import fs from 'fs/promises'
import path from 'path'
import { getApiConfig, getRagConfig } from '../api/config'
import { generateEmbeddings } from '../api/llm'
import type { LocalDocFileInfo, LocalDocResult, LocalDocsStatus, RagConfig } from '../api/types'
import { extractAndChunkFile, SUPPORTED_DOC_EXTENSIONS } from './chunker'
import { type IndexedChunk, retrieveChunks } from './retriever'

const INDEX_SCHEMA_VERSION = 1

interface StoredFileMeta {
  filePath: string
  title: string
  hash: string
  sizeBytes: number
  updatedAt: string
  chunkCount: number
}

interface StoredRagIndex {
  version: number
  embeddingModel?: string
  lastIndexedAt: string
  files: Record<string, StoredFileMeta>
  chunks: IndexedChunk[]
}

/**
 * Assert that a target path stays strictly inside the configured root directory.
 */
export function resolveSafeDocPath(rootDir: string, relativeOrName: string): string {
  const resolvedRoot = path.resolve(rootDir)
  const candidate = path.resolve(resolvedRoot, relativeOrName)
  const rel = path.relative(resolvedRoot, candidate)
  if (!rel || rel.startsWith('..') || path.isAbsolute(rel)) {
    throw new Error('Invalid document path: outside LOCAL_DOCS_DIR')
  }
  return candidate
}

async function walkSupportedFiles(rootDir: string, maxFileSizeBytes: number): Promise<string[]> {
  const results: string[] = []

  async function visit(dir: string) {
    let entries
    try {
      entries = await fs.readdir(dir, { withFileTypes: true })
    } catch {
      return
    }

    for (const entry of entries) {
      // Skip hidden files & directories (.git, .cognito-index.json, etc.)
      if (entry.name.startsWith('.')) continue

      const fullPath = path.join(dir, entry.name)
      if (entry.isDirectory()) {
        await visit(fullPath)
      } else if (entry.isFile()) {
        const ext = path.extname(entry.name).toLowerCase()
        if (!SUPPORTED_DOC_EXTENSIONS.has(ext)) continue
        try {
          const stat = await fs.stat(fullPath)
          if (stat.size <= maxFileSizeBytes && stat.size > 0) {
            results.push(fullPath)
          }
        } catch {
          // ignore unreadable file
        }
      }
    }
  }

  await visit(rootDir)
  return results.sort()
}

async function computeFileHash(filePath: string): Promise<{ hash: string; sizeBytes: number; updatedAt: string }> {
  const [buf, stat] = await Promise.all([fs.readFile(filePath), fs.stat(filePath)])
  const hash = crypto.createHash('sha256').update(buf).digest('hex')
  return {
    hash,
    sizeBytes: stat.size,
    updatedAt: stat.mtime.toISOString(),
  }
}

async function readIndexFile(indexPath: string): Promise<StoredRagIndex | null> {
  try {
    const raw = await fs.readFile(indexPath, 'utf-8')
    const parsed = JSON.parse(raw) as StoredRagIndex
    if (parsed && parsed.version === INDEX_SCHEMA_VERSION && Array.isArray(parsed.chunks)) {
      return parsed
    }
    return null
  } catch {
    return null
  }
}

async function writeIndexFileAtomic(indexPath: string, data: StoredRagIndex): Promise<void> {
  await fs.mkdir(path.dirname(indexPath), { recursive: true })
  const tmpPath = `${indexPath}.${process.pid}.${Date.now()}.tmp`
  await fs.writeFile(tmpPath, JSON.stringify(data), 'utf-8')
  await fs.rename(tmpPath, indexPath)
}

/**
 * Incrementally index all supported documents in LOCAL_DOCS_DIR.
 * Unchanged files (matching SHA-256 and embedding model) reuse their existing chunks/embeddings.
 */
export async function reindexLocalDocs(ragConfigInput?: RagConfig | null): Promise<LocalDocsStatus> {
  const ragConfig = ragConfigInput === undefined ? getRagConfig() : ragConfigInput
  if (!ragConfig) {
    return {
      enabled: false,
      uploadEnabled: false,
      mode: 'keyword',
      documentCount: 0,
      chunkCount: 0,
      files: [],
    }
  }

  await fs.mkdir(ragConfig.docsDir, { recursive: true })

  let embeddingModel: string | undefined
  let apiConfig
  try {
    apiConfig = getApiConfig({ requireSearxng: false, requireLlm: false })
    embeddingModel = apiConfig.llmApiUrl ? apiConfig.embeddingModel : undefined
  } catch {
    embeddingModel = undefined
  }

  const existing = await readIndexFile(ragConfig.indexPath)
  const canReuseEmbeddings = existing?.embeddingModel === embeddingModel

  const existingChunksByFile = new Map<string, IndexedChunk[]>()
  if (existing && canReuseEmbeddings) {
    for (const chunk of existing.chunks) {
      const list = existingChunksByFile.get(chunk.filePath) || []
      list.push(chunk)
      existingChunksByFile.set(chunk.filePath, list)
    }
  }

  const discoveredFiles = await walkSupportedFiles(ragConfig.docsDir, ragConfig.maxFileSizeBytes)
  const nextFiles: Record<string, StoredFileMeta> = {}
  const nextChunks: IndexedChunk[] = []

  for (const absPath of discoveredFiles) {
    const relPath = path.relative(ragConfig.docsDir, absPath).split(path.sep).join('/')
    const { hash, sizeBytes, updatedAt } = await computeFileHash(absPath)

    const prevMeta = existing?.files?.[relPath]
    if (canReuseEmbeddings && prevMeta && prevMeta.hash === hash && existingChunksByFile.has(relPath)) {
      const reused = existingChunksByFile.get(relPath)!
      nextFiles[relPath] = prevMeta
      nextChunks.push(...reused)
      continue
    }

    try {
      const { title, chunks } = await extractAndChunkFile(absPath)
      if (chunks.length === 0) continue

      let embeddings: number[][] | undefined
      if (embeddingModel && apiConfig) {
        try {
          // Batch embeddings in groups of 24 to stay gentle on local servers
          embeddings = []
          for (let i = 0; i < chunks.length; i += 24) {
            const batch = chunks.slice(i, i + 24).map((c) => c.text)
            const batchVecs = await generateEmbeddings(batch, apiConfig)
            embeddings.push(...batchVecs)
          }
        } catch (err) {
          console.warn(`[RAG] Embedding generation failed for ${relPath}, falling back to keyword chunks:`, err)
          embeddings = undefined
        }
      }

      const fileChunks: IndexedChunk[] = chunks.map((chunk, idx) => ({
        id: `${relPath}#${idx}`,
        filePath: relPath,
        title,
        text: chunk.text,
        ...(chunk.section ? { section: chunk.section } : {}),
        ...(chunk.page ? { page: chunk.page } : {}),
        ...(embeddings?.[idx] ? { embedding: embeddings[idx] } : {}),
      }))

      nextFiles[relPath] = {
        filePath: relPath,
        title,
        hash,
        sizeBytes,
        updatedAt,
        chunkCount: fileChunks.length,
      }
      nextChunks.push(...fileChunks)
    } catch (err) {
      console.warn(`[RAG] Failed to index ${relPath}:`, err)
    }
  }

  const indexData: StoredRagIndex = {
    version: INDEX_SCHEMA_VERSION,
    ...(embeddingModel ? { embeddingModel } : {}),
    lastIndexedAt: new Date().toISOString(),
    files: nextFiles,
    chunks: nextChunks,
  }

  await writeIndexFileAtomic(ragConfig.indexPath, indexData)

  return toDocsStatus(indexData, ragConfig, Boolean(embeddingModel))
}

function toDocsStatus(
  indexData: StoredRagIndex | null,
  ragConfig: RagConfig,
  hasEmbeddingModel: boolean
): LocalDocsStatus {
  const fileEntries: LocalDocFileInfo[] = indexData
    ? Object.values(indexData.files)
        .map((f) => ({
          filePath: f.filePath,
          title: f.title,
          chunks: f.chunkCount,
          sizeBytes: f.sizeBytes,
          updatedAt: f.updatedAt,
        }))
        .sort((a, b) => a.filePath.localeCompare(b.filePath))
    : []

  return {
    enabled: true,
    uploadEnabled: ragConfig.uploadEnabled,
    mode: hasEmbeddingModel ? 'hybrid' : 'keyword',
    documentCount: fileEntries.length,
    chunkCount: indexData?.chunks.length ?? 0,
    lastIndexedAt: indexData?.lastIndexedAt,
    files: fileEntries,
  }
}

/**
 * Get current local documents status (auto-indexing once if directory exists and index hasn't been built yet).
 */
export async function getLocalDocsStatus(ragConfigInput?: RagConfig | null): Promise<LocalDocsStatus> {
  const ragConfig = ragConfigInput === undefined ? getRagConfig() : ragConfigInput
  if (!ragConfig) {
    return {
      enabled: false,
      uploadEnabled: false,
      mode: 'keyword',
      documentCount: 0,
      chunkCount: 0,
      files: [],
    }
  }

  let hasEmbeddingModel = false
  try {
    const apiConfig = getApiConfig({ requireSearxng: false, requireLlm: false })
    hasEmbeddingModel = Boolean(apiConfig.llmApiUrl && apiConfig.embeddingModel)
  } catch {
    hasEmbeddingModel = false
  }

  const existing = await readIndexFile(ragConfig.indexPath)
  if (!existing) {
    return reindexLocalDocs(ragConfig)
  }

  return toDocsStatus(existing, ragConfig, hasEmbeddingModel)
}

/**
 * Fast document count helper for /api/models without blocking on full re-index.
 */
export async function getLocalDocsQuickCount(): Promise<number> {
  const ragConfig = getRagConfig()
  if (!ragConfig) return 0
  const existing = await readIndexFile(ragConfig.indexPath)
  if (existing) {
    return Object.keys(existing.files).length
  }
  const files = await walkSupportedFiles(ragConfig.docsDir, ragConfig.maxFileSizeBytes)
  return files.length
}

/**
 * Search indexed local documents (auto-indexing on first search if needed).
 */
export async function searchLocalDocs(
  query: string,
  topK: number = 6,
  ragConfigInput?: RagConfig | null
): Promise<LocalDocResult[]> {
  const ragConfig = ragConfigInput === undefined ? getRagConfig() : ragConfigInput
  if (!ragConfig || !query.trim()) return []

  let index = await readIndexFile(ragConfig.indexPath)
  if (!index) {
    await reindexLocalDocs(ragConfig)
    index = await readIndexFile(ragConfig.indexPath)
  }
  if (!index || index.chunks.length === 0) return []

  let queryEmbedding: number[] | undefined
  try {
    const apiConfig = getApiConfig({ requireSearxng: false, requireLlm: false })
    if (apiConfig.llmApiUrl && apiConfig.embeddingModel && index.embeddingModel === apiConfig.embeddingModel) {
      const vecs = await generateEmbeddings([query], apiConfig)
      queryEmbedding = vecs[0]
    }
  } catch (err) {
    console.warn('[RAG] Query embedding failed, falling back to BM25:', err)
  }

  return retrieveChunks(query, index.chunks, { topK, queryEmbedding })
}

/**
 * Save an uploaded document safely into LOCAL_DOCS_DIR and re-index.
 */
export async function saveUploadedLocalDoc(
  originalFileName: string,
  data: Uint8Array,
  ragConfigInput?: RagConfig | null
): Promise<{ filePath: string; status: LocalDocsStatus }> {
  const ragConfig = ragConfigInput === undefined ? getRagConfig() : ragConfigInput
  if (!ragConfig) {
    throw new Error('Local documents are not configured (set LOCAL_DOCS_DIR)')
  }
  if (!ragConfig.uploadEnabled) {
    throw new Error('Document upload is disabled (set LOCAL_DOCS_UPLOAD=true to enable)')
  }
  if (data.byteLength === 0) {
    throw new Error('Uploaded file is empty')
  }
  if (data.byteLength > ragConfig.maxFileSizeBytes) {
    throw new Error(`File exceeds maximum allowed size (${Math.round(ragConfig.maxFileSizeBytes / (1024 * 1024))} MB)`)
  }

  const baseName = path.basename(originalFileName).replace(/[^a-zA-Z0-9._-]/g, '_')
  const ext = path.extname(baseName).toLowerCase()
  if (!SUPPORTED_DOC_EXTENSIONS.has(ext)) {
    throw new Error(`Unsupported file type "${ext}". Supported: ${Array.from(SUPPORTED_DOC_EXTENSIONS).join(', ')}`)
  }
  if (!baseName || baseName.startsWith('.')) {
    throw new Error('Invalid file name')
  }

  await fs.mkdir(ragConfig.docsDir, { recursive: true })
  const targetAbs = resolveSafeDocPath(ragConfig.docsDir, baseName)
  await fs.writeFile(targetAbs, data)

  const status = await reindexLocalDocs(ragConfig)
  return { filePath: baseName, status }
}
