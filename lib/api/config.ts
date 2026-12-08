import path from 'path'
import type { ApiConfig, LlmProvider, MemoryConfig, RagConfig } from './types'

function parsePositiveInt(raw: string | undefined, fallback: number, fallbackOnInvalid?: number): number {
  if (!raw || !raw.trim()) return fallback
  const parsed = parseInt(raw, 10)
  if (Number.isNaN(parsed) || parsed <= 0) {
    return fallbackOnInvalid ?? fallback
  }
  return parsed
}

function detectLlmProvider(): LlmProvider {
  const explicit = process.env.LLM_PROVIDER?.trim().toLowerCase()
  if (explicit === 'openai' || explicit === 'openai-compatible') return 'openai'
  if (explicit === 'ollama') return 'ollama'
  if (!process.env.OLLAMA_API_URL?.trim() && process.env.OPENAI_API_BASE_URL?.trim()) {
    return 'openai'
  }
  return 'ollama'
}

/**
 * Get API configuration from environment variables.
 * Preserves full backward compatibility with OLLAMA_* variables while supporting
 * OpenAI-compatible servers via LLM_* / OPENAI_* variables.
 */
export function getApiConfig(options: { requireSearxng?: boolean; requireLlm?: boolean } = {}): ApiConfig {
  const { requireSearxng = true, requireLlm = true } = options
  const llmProvider = detectLlmProvider()

  const searxngApiUrl = process.env.SEARXNG_API_URL?.trim() || ''
  const llmApiUrl = (
    process.env.LLM_API_URL?.trim() ||
    (llmProvider === 'openai'
      ? process.env.OPENAI_API_BASE_URL?.trim()
      : process.env.OLLAMA_API_URL?.trim()) ||
    process.env.OLLAMA_API_URL?.trim() ||
    process.env.OPENAI_API_BASE_URL?.trim() ||
    ''
  ).replace(/\/+$/, '')

  const llmApiKey = process.env.LLM_API_KEY?.trim() || process.env.OPENAI_API_KEY?.trim() || undefined
  const defaultModel =
    process.env.LLM_DEFAULT_MODEL?.trim() ||
    process.env.DEFAULT_OLLAMA_MODEL?.trim() ||
    process.env.OPENAI_DEFAULT_MODEL?.trim() ||
    ''

  const embeddingModel = process.env.LLM_EMBEDDING_MODEL?.trim() || undefined

  const missingRequiredVars: string[] = []
  if (requireSearxng && !searxngApiUrl) {
    missingRequiredVars.push('SEARXNG_API_URL')
  }
  if (requireLlm && !llmApiUrl) {
    missingRequiredVars.push(llmProvider === 'openai' ? 'LLM_API_URL (or OPENAI_API_BASE_URL)' : 'OLLAMA_API_URL (or LLM_API_URL)')
  }

  if (missingRequiredVars.length > 0) {
    throw new Error(
      `Missing required environment variables: ${missingRequiredVars.join(', ')}. ` +
      `Please define them in your .env.local file or environment.`
    )
  }

  const aiResponseMaxTokens = parsePositiveInt(process.env.AI_RESPONSE_MAX_TOKENS, 1200)
  const ollamaTimeoutMs = parsePositiveInt(
    process.env.LLM_TIMEOUT_MS || process.env.OLLAMA_TIMEOUT_MS,
    120000,
    180000
  )
  const deepAnalysisMaxChars = parsePositiveInt(process.env.DEEP_ANALYSIS_MAX_CHARS, 8000)
  const allowPrivateFetchUrls = process.env.ALLOW_PRIVATE_FETCH_URLS?.trim().toLowerCase() === 'true'

  return {
    searxngApiUrl: searxngApiUrl.replace(/\/+$/, ''),
    llmProvider,
    llmApiUrl,
    llmApiKey,
    defaultModel,
    embeddingModel,
    // Backward-compatible aliases
    ollamaApiUrl: llmApiUrl,
    defaultOllamaModel: defaultModel,
    aiResponseMaxTokens,
    ollamaTimeoutMs,
    deepAnalysisMaxChars,
    allowPrivateFetchUrls,
  }
}

/**
 * Optional local document RAG configuration.
 * Returns null when LOCAL_DOCS_DIR is not configured.
 */
export function getRagConfig(): RagConfig | null {
  const rawDir = process.env.LOCAL_DOCS_DIR?.trim()
  if (!rawDir) return null

  const docsDir = path.resolve(rawDir)
  const rawIndexPath = process.env.LOCAL_DOCS_INDEX_PATH?.trim()
  const indexPath = rawIndexPath
    ? path.resolve(rawIndexPath)
    : path.join(docsDir, '.cognito-index.json')

  const uploadEnabled = process.env.LOCAL_DOCS_UPLOAD?.trim().toLowerCase() === 'true'
  const maxFileSizeMb = parsePositiveInt(process.env.LOCAL_DOCS_MAX_FILE_MB, 10)

  return {
    docsDir,
    indexPath,
    uploadEnabled,
    maxFileSizeBytes: maxFileSizeMb * 1024 * 1024,
  }
}

/**
 * Optional Memory / Vector DB export configuration (mem0 or generic webhook).
 * Returns null when neither is configured.
 */
export function getMemoryConfig(): MemoryConfig | null {
  const mem0Key = process.env.MEM0_API_KEY?.trim()
  const mem0Url = process.env.MEM0_API_URL?.trim()
  const webhookUrl = process.env.MEMORY_WEBHOOK_URL?.trim()
  const webhookSecret = process.env.MEMORY_WEBHOOK_SECRET?.trim() || undefined
  const userId = process.env.MEM0_USER_ID?.trim() || 'cognito-user'

  if (mem0Key || mem0Url) {
    return {
      provider: 'mem0',
      apiUrl: (mem0Url || 'https://api.mem0.ai/v1').replace(/\/+$/, ''),
      apiKey: mem0Key || undefined,
      userId,
      webhookUrl: webhookUrl || undefined,
      webhookSecret,
    }
  }

  if (webhookUrl) {
    return {
      provider: 'webhook',
      userId,
      webhookUrl,
      webhookSecret,
    }
  }

  return null
}
