import { NextResponse } from 'next/server'
import { getApiConfig, getMemoryConfig, getRagConfig } from '@/lib/api/config'
import { listModels } from '@/lib/api/llm'
import { getLocalDocsQuickCount } from '@/lib/rag/store'
import type { AppCapabilities, LlmModelInfo } from '@/lib/api/types'

const NO_CACHE_HEADERS = {
  'Cache-Control': 'no-store, no-cache, must-revalidate',
}

export async function GET() {
  const ragConfig = getRagConfig()
  const memoryConfig = getMemoryConfig()

  let config
  try {
    config = getApiConfig({ requireSearxng: false, requireLlm: false })
  } catch {
    const fallback: AppCapabilities = {
      provider: 'ollama',
      defaultModel: '',
      models: [],
      offline: true,
      features: {
        memoryEnabled: Boolean(memoryConfig),
        memoryProvider: memoryConfig?.provider,
        ragEnabled: Boolean(ragConfig),
        ragUploadEnabled: Boolean(ragConfig?.uploadEnabled),
        ragDocumentCount: 0,
      },
    }
    return NextResponse.json(fallback, { headers: NO_CACHE_HEADERS })
  }

  let models: LlmModelInfo[] = []
  let offline = false

  if (config.llmApiUrl) {
    try {
      models = await listModels(config)
    } catch (error) {
      console.warn('[Models API] Failed to fetch model list:', error)
      offline = true
    }
  } else {
    offline = true
  }

  const defaultModel = config.defaultModel || models[0]?.id || ''
  const ragDocumentCount = ragConfig ? await getLocalDocsQuickCount().catch(() => 0) : 0

  const payload: AppCapabilities = {
    provider: config.llmProvider,
    defaultModel,
    models,
    offline,
    features: {
      memoryEnabled: Boolean(memoryConfig),
      memoryProvider: memoryConfig?.provider,
      ragEnabled: Boolean(ragConfig),
      ragUploadEnabled: Boolean(ragConfig?.uploadEnabled),
      ragDocumentCount,
      ragMode: ragConfig ? (config.embeddingModel ? 'hybrid' : 'keyword') : undefined,
    },
  }

  return NextResponse.json(payload, { headers: NO_CACHE_HEADERS })
}
