import { getMemoryConfig } from './config'
import type { MemoryConfig, MemorySaveRequest, MemorySaveResponse } from './types'

/**
 * Persist a search summary, follow-up answer, or deep analysis to mem0 or a generic webhook.
 */
export async function saveToMemory(
  payload: MemorySaveRequest,
  configInput?: MemoryConfig | null
): Promise<MemorySaveResponse> {
  const config = configInput === undefined ? getMemoryConfig() : configInput
  if (!config) {
    throw new Error('Memory export is not configured. Set MEM0_API_KEY/MEM0_API_URL or MEMORY_WEBHOOK_URL.')
  }

  const timestamp = new Date().toISOString()

  if (config.provider === 'mem0' && config.apiUrl) {
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      Accept: 'application/json',
    }
    if (config.apiKey) {
      headers.Authorization = `Token ${config.apiKey}`
    }

    const body = {
      messages: [
        { role: 'user', content: payload.query },
        { role: 'assistant', content: payload.content },
      ],
      user_id: config.userId,
      metadata: {
        source: 'cognito-ai-search',
        type: payload.type || 'summary',
        ...(payload.model ? { model: payload.model } : {}),
        ...(payload.optimizedQuery ? { optimizedQuery: payload.optimizedQuery } : {}),
        ...(payload.urls && payload.urls.length > 0 ? { urls: payload.urls.slice(0, 10) } : {}),
        timestamp,
      },
    }

    const response = await fetch(`${config.apiUrl}/memories/`, {
      method: 'POST',
      headers,
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(15000),
      cache: 'no-store',
    })

    if (!response.ok) {
      const errorText = await response.text()
      throw new Error(`mem0 API error (${response.status}): ${errorText}`)
    }

    const data = (await response.json().catch(() => ({}))) as {
      id?: string
      results?: Array<{ id?: string }>
    }

    return {
      saved: true,
      provider: 'mem0',
      id: data.id || data.results?.[0]?.id,
    }
  }

  if (config.webhookUrl) {
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      Accept: 'application/json',
    }
    if (config.webhookSecret) {
      headers.Authorization = `Bearer ${config.webhookSecret}`
      headers['X-Cognito-Secret'] = config.webhookSecret
    }

    const body = {
      source: 'cognito-ai-search',
      type: payload.type || 'summary',
      query: payload.query,
      optimizedQuery: payload.optimizedQuery,
      content: payload.content,
      model: payload.model,
      urls: payload.urls || [],
      timestamp,
    }

    const response = await fetch(config.webhookUrl, {
      method: 'POST',
      headers,
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(15000),
      cache: 'no-store',
    })

    if (!response.ok) {
      const errorText = await response.text()
      throw new Error(`Memory webhook error (${response.status}): ${errorText}`)
    }

    return {
      saved: true,
      provider: 'webhook',
    }
  }

  throw new Error('Memory export configuration is incomplete')
}
