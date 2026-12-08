import { describe, it, mock } from 'node:test'
import assert from 'node:assert/strict'
import {
  AI_SUMMARY_SYSTEM_PROMPT,
  OPTIMIZATION_PROMPT_TEMPLATE,
  cleanLlmResponseText,
  generateCompletion,
  listModels,
  normalizeOpenAiBaseUrl,
} from '../lib/api/llm'
import type { ApiConfig } from '../lib/api/types'

const baseConfig: ApiConfig = {
  searxngApiUrl: 'http://127.0.0.1:8888',
  llmProvider: 'ollama',
  llmApiUrl: 'http://127.0.0.1:11434',
  defaultModel: 'phi4-mini:3.8b',
  ollamaApiUrl: 'http://127.0.0.1:11434',
  defaultOllamaModel: 'phi4-mini:3.8b',
  aiResponseMaxTokens: 512,
  ollamaTimeoutMs: 10000,
  deepAnalysisMaxChars: 8000,
  allowPrivateFetchUrls: false,
}

describe('lib/api/llm', () => {
  it('normalizes OpenAI-compatible base URLs cleanly', () => {
    assert.equal(normalizeOpenAiBaseUrl('http://localhost:8000'), 'http://localhost:8000/v1')
    assert.equal(normalizeOpenAiBaseUrl('http://localhost:8000/'), 'http://localhost:8000/v1')
    assert.equal(normalizeOpenAiBaseUrl('http://localhost:8000/v1'), 'http://localhost:8000/v1')
    assert.equal(normalizeOpenAiBaseUrl('https://openrouter.ai/api/v1/'), 'https://openrouter.ai/api/v1')
  })

  it('strips think tags, prefixes, and wrapping quotes', () => {
    assert.equal(
      cleanLlmResponseText('<think>internal reasoning</think>\nOptimized Query: "recette crêpes faciles"'),
      'recette crêpes faciles'
    )
    assert.equal(
      cleanLlmResponseText('<Thinking>step 1</Thinking>Hello\nWorld'),
      'Hello\nWorld'
    )
  })

  it('includes explicit language-preservation rules in both prompts', () => {
    assert.match(OPTIMIZATION_PROMPT_TEMPLATE, /same language/i)
    assert.match(OPTIMIZATION_PROMPT_TEMPLATE, /NEVER translate/i)
    assert.match(AI_SUMMARY_SYSTEM_PROMPT, /EXACT same language/i)
  })

  it('lists Ollama models from /api/tags', async () => {
    const originalFetch = globalThis.fetch
    globalThis.fetch = mock.fn(async (input: string | URL | Request) => {
      assert.equal(String(input), 'http://127.0.0.1:11434/api/tags')
      return new Response(
        JSON.stringify({
          models: [
            { name: 'qwen3:8b', size: 5000 },
            { name: 'llama3.2:3b', size: 2000 },
          ],
        }),
        { status: 200 }
      )
    }) as typeof fetch

    try {
      const models = await listModels(baseConfig)
      assert.equal(models.length, 2)
      assert.equal(models[0].id, 'llama3.2:3b')
      assert.equal(models[1].id, 'qwen3:8b')
      assert.equal(models[0].provider, 'ollama')
    } finally {
      globalThis.fetch = originalFetch
    }
  })

  it('lists OpenAI-compatible models with Bearer auth', async () => {
    const originalFetch = globalThis.fetch
    globalThis.fetch = mock.fn(async (input: string | URL | Request, init?: RequestInit) => {
      assert.equal(String(input), 'http://127.0.0.1:8000/v1/models')
      const headers = init?.headers as Record<string, string>
      assert.equal(headers.Authorization, 'Bearer secret-token')
      return new Response(
        JSON.stringify({
          data: [{ id: 'vllm/qwen2.5' }, { id: 'mistral-7b' }],
        }),
        { status: 200 }
      )
    }) as typeof fetch

    try {
      const models = await listModels({
        ...baseConfig,
        llmProvider: 'openai',
        llmApiUrl: 'http://127.0.0.1:8000',
        llmApiKey: 'secret-token',
      })
      assert.equal(models.length, 2)
      assert.equal(models[0].id, 'mistral-7b')
      assert.equal(models[1].id, 'vllm/qwen2.5')
    } finally {
      globalThis.fetch = originalFetch
    }
  })

  it('sends multi-turn messages to OpenAI-compatible /chat/completions', async () => {
    const originalFetch = globalThis.fetch
    globalThis.fetch = mock.fn(async (input: string | URL | Request, init?: RequestInit) => {
      assert.equal(String(input), 'http://127.0.0.1:8000/v1/chat/completions')
      const parsed = JSON.parse(String(init?.body))
      assert.equal(parsed.model, 'custom-model')
      assert.equal(parsed.messages.length, 4)
      assert.equal(parsed.messages[0].role, 'system')
      assert.equal(parsed.messages[3].content, 'Tell me more')
      return new Response(
        JSON.stringify({
          choices: [{ message: { content: '<think>ok</think>Here is more detail.' } }],
        }),
        { status: 200 }
      )
    }) as typeof fetch

    try {
      const result = await generateCompletion(
        {
          systemPrompt: 'Be helpful',
          model: 'custom-model',
          messages: [
            { role: 'user', content: 'Initial question' },
            { role: 'assistant', content: 'Initial answer' },
            { role: 'user', content: 'Tell me more' },
          ],
        },
        {
          ...baseConfig,
          llmProvider: 'openai',
          llmApiUrl: 'http://127.0.0.1:8000/v1',
        }
      )
      assert.equal(result.content, 'Here is more detail.')
      assert.equal(result.model, 'custom-model')
    } finally {
      globalThis.fetch = originalFetch
    }
  })
})
