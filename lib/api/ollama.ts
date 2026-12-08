import { getApiConfig } from './config'
import {
  checkLlmHealth,
  cleanLlmResponseText,
  generateCompletion,
  optimizeSearchQuery,
} from './llm'

export { cleanLlmResponseText as cleanOllamaResponseText }

export async function checkOllamaHealth(ollamaApiUrl?: string): Promise<boolean> {
  if (!ollamaApiUrl) {
    return checkLlmHealth()
  }
  try {
    const response = await fetch(`${ollamaApiUrl.replace(/\/+$/, '')}/api/tags`, {
      method: 'GET',
      signal: AbortSignal.timeout(5000),
    })
    return response.ok
  } catch (error) {
    console.error('Ollama health check failed:', error)
    return false
  }
}

export async function getOptimizedQuery(
  originalQuery: string,
  ollamaApiUrl: string,
  ollamaModel: string,
  timeoutMs?: number
): Promise<string> {
  const baseConfig = getApiConfig({ requireSearxng: false, requireLlm: false })
  return optimizeSearchQuery(originalQuery, ollamaModel, {
    ...baseConfig,
    llmApiUrl: ollamaApiUrl || baseConfig.llmApiUrl,
    ollamaApiUrl: ollamaApiUrl || baseConfig.ollamaApiUrl,
    defaultModel: ollamaModel || baseConfig.defaultModel,
    defaultOllamaModel: ollamaModel || baseConfig.defaultOllamaModel,
    ollamaTimeoutMs: timeoutMs && timeoutMs > 0 ? timeoutMs : baseConfig.ollamaTimeoutMs,
  })
}

export async function generateAIResponse(
  prompt: string,
  ollamaApiUrl: string,
  ollamaModel: string,
  maxTokens: number = 150,
  timeoutMs?: number
): Promise<string> {
  const baseConfig = getApiConfig({ requireSearxng: false, requireLlm: false })
  const { content } = await generateCompletion(
    {
      userPrompt: prompt,
      model: ollamaModel,
      maxTokens,
      timeoutMs,
    },
    {
      ...baseConfig,
      llmApiUrl: ollamaApiUrl || baseConfig.llmApiUrl,
      ollamaApiUrl: ollamaApiUrl || baseConfig.ollamaApiUrl,
      defaultModel: ollamaModel || baseConfig.defaultModel,
      defaultOllamaModel: ollamaModel || baseConfig.defaultOllamaModel,
    }
  )
  return content
}
