import type { ApiConfig, ChatMessage, LlmModelInfo } from './types'
import { getApiConfig } from './config'

export const OPTIMIZATION_PROMPT_TEMPLATE = `/no_think
You are a Search Query Optimizer.
Task: Transform the User Query into an improved, concise search query, preserving the exact user intent and language.
If the User Query is already optimal (clear, specific, good intent), OR if you cannot confidently improve it while strictly adhering to all rules, return the original User Query verbatim.

Rules:
- ALWAYS keep the optimized query in the EXACT same language as the User Query. NEVER translate the query to English or another language.
- ONLY return the optimized query string.
- SINGLE LINE.
- NO explanations, NO labels, NO quotes, NO extra text.
- Max 32 words.

Examples:
User: "best laptop"
Optimized: top rated lightweight laptops under $1000

User: "current exchange rate USD to EUR"
Optimized: current exchange rate USD to EUR

User: "recette crêpes"
Optimized: recette crêpes faciles et rapides

User: "hvordan lage vafler"
Optimized: oppskrift gode norske vafler

User Query: "{USER_QUERY}"
Optimized:`

export const AI_SUMMARY_SYSTEM_PROMPT = `/no_think
You are an advanced AI assistant integrated into a private search engine. Your primary goal is to provide accurate, comprehensive, and well-structured responses grounded in the provided search context.

Follow these guidelines:
1. **Language Matching (CRITICAL):**
   - ALWAYS respond in the EXACT same language as the user's query (e.g., if the user writes in French, respond in French; if Norwegian, respond in Norwegian), unless the user explicitly requests a different language.

2. **Content Depth & Structure:**
   - Provide thorough, helpful answers organized with clear Markdown headings (##, ###) when useful.
   - Ground facts in the provided web and/or local document context when available, and acknowledge uncertainty or missing information honestly.
   - Use Markdown tables, blockquotes, and fenced code blocks (\`\`\`language) when helpful.

3. **Markdown List Formatting:**
   - Keep each list marker (e.g. "1.", "-") and its text on the SAME line.

4. **Focus & Relevance:**
   - Directly answer the user's query without unnecessary filler.`

/**
 * Normalize an OpenAI-compatible base URL so it cleanly ends with `/v1`
 * unless the user already included a versioned path segment.
 */
export function normalizeOpenAiBaseUrl(baseUrl: string): string {
  const trimmed = baseUrl.replace(/\/+$/, '')
  if (/\/v\d+$/i.test(trimmed) || trimmed.endsWith('/openai')) {
    return trimmed
  }
  return `${trimmed}/v1`
}

/**
 * Strip thinking tags, labels, and outer quotes from LLM responses.
 */
export function cleanLlmResponseText(text: string): string {
  if (!text) return ''
  let cleaned = text
    .replace(/<Thinking>[\s\S]*?<\/Thinking>/gi, '')
    .replace(/<think>[\s\S]*?<\/think>/gi, '')
    .trim()
    .replace(/^Optimized(?:\s+Query)?:\s*/i, '')
    .replace(/^Your Output:\s*/i, '')
    .trim()

  // Remove matching surrounding quotes on single-line query outputs
  if (!cleaned.includes('\n')) {
    cleaned = cleaned.replace(/^["'](.*)["']$/, '$1').trim()
  }

  return cleaned
}

function buildAuthHeaders(config: ApiConfig): Record<string, string> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    Accept: 'application/json',
  }
  if (config.llmApiKey) {
    headers.Authorization = `Bearer ${config.llmApiKey}`
  }
  return headers
}

/**
 * List available models from either Ollama (/api/tags) or an OpenAI-compatible server (/v1/models).
 */
export async function listModels(configInput?: ApiConfig): Promise<LlmModelInfo[]> {
  const config = configInput ?? getApiConfig({ requireSearxng: false, requireLlm: true })
  const headers = buildAuthHeaders(config)

  if (config.llmProvider === 'openai') {
    const url = `${normalizeOpenAiBaseUrl(config.llmApiUrl)}/models`
    const response = await fetch(url, {
      method: 'GET',
      headers,
      signal: AbortSignal.timeout(10000),
      cache: 'no-store',
    })

    if (!response.ok) {
      const errorText = await response.text()
      throw new Error(`OpenAI-compatible models error (${response.status}): ${errorText}`)
    }

    const data = (await response.json()) as { data?: Array<{ id?: string; created?: number }> }
    const models = Array.isArray(data?.data) ? data.data : []
    return models
      .filter((m): m is { id: string; created?: number } => Boolean(m?.id))
      .map((m) => ({
        id: m.id,
        name: m.id,
        provider: 'openai' as const,
      }))
      .sort((a, b) => a.name.localeCompare(b.name))
  }

  // Ollama provider
  const url = `${config.llmApiUrl}/api/tags`
  const response = await fetch(url, {
    method: 'GET',
    headers,
    signal: AbortSignal.timeout(10000),
    cache: 'no-store',
  })

  if (!response.ok) {
    const errorText = await response.text()
    throw new Error(`Ollama models error (${response.status}): ${errorText}`)
  }

  const data = (await response.json()) as {
    models?: Array<{ name?: string; model?: string; size?: number; modified_at?: string }>
  }
  const models = Array.isArray(data?.models) ? data.models : []
  return models
    .map((m) => {
      const id = m.name || m.model || ''
      return {
        id,
        name: id,
        size: m.size,
        modifiedAt: m.modified_at,
        provider: 'ollama' as const,
      }
    })
    .filter((m) => Boolean(m.id))
    .sort((a, b) => a.name.localeCompare(b.name))
}

/**
 * Resolve which model to use: explicit override > configured default > first model reported by backend.
 */
export async function resolveModel(requestedModel: string | undefined, config: ApiConfig): Promise<string> {
  if (requestedModel && requestedModel.trim()) {
    return requestedModel.trim()
  }
  if (config.defaultModel && config.defaultModel.trim()) {
    return config.defaultModel.trim()
  }
  const available = await listModels(config)
  if (available.length > 0) {
    return available[0].id
  }
  throw new Error(
    'No AI model is configured or available. Set DEFAULT_OLLAMA_MODEL / LLM_DEFAULT_MODEL or pull a model on your LLM server.'
  )
}

export interface GenerateCompletionOptions {
  systemPrompt?: string
  userPrompt?: string
  messages?: ChatMessage[]
  model?: string
  maxTokens?: number
  temperature?: number
  topP?: number
  timeoutMs?: number
}

/**
 * Unified chat completion across Ollama (/api/chat) and OpenAI-compatible (/v1/chat/completions).
 */
export async function generateCompletion(
  options: GenerateCompletionOptions,
  configInput?: ApiConfig
): Promise<{ content: string; model: string }> {
  const config = configInput ?? getApiConfig({ requireSearxng: false, requireLlm: true })
  const model = await resolveModel(options.model, config)
  const timeoutMs = options.timeoutMs && options.timeoutMs > 0 ? options.timeoutMs : config.ollamaTimeoutMs
  const maxTokens = options.maxTokens && options.maxTokens > 0 ? options.maxTokens : config.aiResponseMaxTokens
  const temperature = options.temperature ?? 0.7
  const topP = options.topP ?? 0.9

  const messages: ChatMessage[] = []
  if (options.systemPrompt) {
    messages.push({ role: 'system', content: options.systemPrompt })
  }
  if (options.messages && options.messages.length > 0) {
    messages.push(...options.messages)
  } else if (options.userPrompt) {
    messages.push({ role: 'user', content: options.userPrompt })
  }

  if (messages.length === 0) {
    throw new Error('At least one prompt or message is required for completion')
  }

  const controller = new AbortController()
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs)

  try {
    const headers = buildAuthHeaders(config)

    if (config.llmProvider === 'openai') {
      const url = `${normalizeOpenAiBaseUrl(config.llmApiUrl)}/chat/completions`
      const response = await fetch(url, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          model,
          messages,
          stream: false,
          max_tokens: maxTokens,
          temperature,
          top_p: topP,
        }),
        signal: controller.signal,
        cache: 'no-store',
        next: { revalidate: 0 },
      })

      if (!response.ok) {
        const errorText = await response.text()
        throw new Error(`OpenAI-compatible API error: ${response.status} - ${errorText}`)
      }

      const data = (await response.json()) as {
        choices?: Array<{ message?: { content?: string } }>
      }
      const rawContent = data?.choices?.[0]?.message?.content
      if (typeof rawContent !== 'string' || !rawContent.trim()) {
        throw new Error('Invalid or empty response from OpenAI-compatible server')
      }

      return {
        content: cleanLlmResponseText(rawContent),
        model,
      }
    }

    // Ollama /api/chat
    const url = `${config.llmApiUrl}/api/chat`
    const response = await fetch(url, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        model,
        messages,
        stream: false,
        think: false,
        options: {
          num_predict: maxTokens,
          temperature,
          top_p: topP,
        },
      }),
      signal: controller.signal,
      cache: 'no-store',
      next: { revalidate: 0 },
    })

    if (!response.ok) {
      const errorText = await response.text()
      throw new Error(`Ollama API error: ${response.status} - ${errorText}`)
    }

    const data = (await response.json()) as {
      message?: { content?: string }
      response?: string
    }
    const rawContent = data?.message?.content ?? data?.response
    if (typeof rawContent !== 'string' || !rawContent.trim()) {
      throw new Error('Invalid response format from Ollama')
    }

    return {
      content: cleanLlmResponseText(rawContent),
      model,
    }
  } catch (error: unknown) {
    if (error instanceof Error && error.name === 'AbortError') {
      throw new Error('AI response generation timed out')
    }
    throw error
  } finally {
    clearTimeout(timeoutId)
  }
}

/**
 * Optimize a search query using the active LLM provider while preserving language and intent.
 * Always falls back gracefully to the original query on error or unexpected output.
 */
export async function optimizeSearchQuery(
  originalQuery: string,
  model?: string,
  configInput?: ApiConfig
): Promise<string> {
  try {
    const config = configInput ?? getApiConfig({ requireSearxng: false, requireLlm: true })
    const resolvedModel = await resolveModel(model, config)
    let prompt = OPTIMIZATION_PROMPT_TEMPLATE.replace('{USER_QUERY}', originalQuery)

    if (resolvedModel.startsWith('deepseek-r1')) {
      prompt +=
        '\n\nIMPORTANT: Return ONLY a single line in the exact same language as the User Query, max 32 words, with NO extra text or reasoning.'
    } else if (resolvedModel.startsWith('qwen')) {
      prompt +=
        '\n\nReturn ONLY the optimized search query string on a single line in the exact same language as the User Query.'
    }

    const { content } = await generateCompletion(
      {
        userPrompt: prompt,
        model: resolvedModel,
        maxTokens: 100,
        temperature: 0.2,
        topP: 0.5,
        timeoutMs: Math.min(config.ollamaTimeoutMs, 45000),
      },
      config
    )

    const firstLine = content.split('\n').map((l) => l.trim()).find(Boolean) || ''
    const cleaned = cleanLlmResponseText(firstLine)

    if (cleaned.length > 0 && cleaned.length <= 200) {
      return cleaned
    }
    return originalQuery
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : String(error)
    console.warn(`[LLM] Query optimization failed, using original query: ${msg}`)
    return originalQuery
  }
}

/**
 * Generate vector embeddings for Local Document RAG (only called when LLM_EMBEDDING_MODEL is set).
 */
export async function generateEmbeddings(
  texts: string[],
  configInput?: ApiConfig
): Promise<number[][]> {
  const config = configInput ?? getApiConfig({ requireSearxng: false, requireLlm: true })
  const embeddingModel = config.embeddingModel
  if (!embeddingModel) {
    throw new Error('LLM_EMBEDDING_MODEL is not configured')
  }
  if (texts.length === 0) return []

  const headers = buildAuthHeaders(config)

  if (config.llmProvider === 'openai') {
    const url = `${normalizeOpenAiBaseUrl(config.llmApiUrl)}/embeddings`
    const response = await fetch(url, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        model: embeddingModel,
        input: texts,
      }),
      signal: AbortSignal.timeout(config.ollamaTimeoutMs),
      cache: 'no-store',
    })

    if (!response.ok) {
      const errorText = await response.text()
      throw new Error(`OpenAI embeddings API error: ${response.status} - ${errorText}`)
    }

    const data = (await response.json()) as {
      data?: Array<{ embedding: number[]; index: number }>
    }
    if (!Array.isArray(data?.data)) {
      throw new Error('Unexpected embeddings response format')
    }
    return data.data.sort((a, b) => a.index - b.index).map((item) => item.embedding)
  }

  // Ollama /api/embed (batch input supported in modern Ollama; fallback per-item if needed)
  const url = `${config.llmApiUrl}/api/embed`
  const response = await fetch(url, {
    method: 'POST',
    headers,
    body: JSON.stringify({
      model: embeddingModel,
      input: texts,
    }),
    signal: AbortSignal.timeout(config.ollamaTimeoutMs),
    cache: 'no-store',
  })

  if (!response.ok) {
    const errorText = await response.text()
    throw new Error(`Ollama embeddings API error: ${response.status} - ${errorText}`)
  }

  const data = (await response.json()) as { embeddings?: number[][] }
  if (!Array.isArray(data?.embeddings)) {
    throw new Error('Unexpected Ollama embeddings response format')
  }
  return data.embeddings
}

/**
 * Health check for the active LLM backend.
 */
export async function checkLlmHealth(configInput?: ApiConfig): Promise<boolean> {
  try {
    await listModels(configInput)
    return true
  } catch {
    return false
  }
}
