import { NextRequest, NextResponse } from 'next/server'
import { getApiConfig } from '@/lib/api/config'
import { AI_SUMMARY_SYSTEM_PROMPT, generateCompletion } from '@/lib/api/llm'
import { AIResponse } from '@/lib/api/types'
import { cleanResponse } from '@/lib/utils'

const NO_CACHE_HEADERS = {
  'Cache-Control': 'no-store, no-cache, must-revalidate',
  Pragma: 'no-cache',
  Expires: '0',
}

/**
 * POST handler for the AI completion API route (Ollama + OpenAI-compatible)
 */
export async function POST(request: NextRequest) {
  try {
    let config
    try {
      config = getApiConfig({ requireSearxng: false, requireLlm: true })
    } catch (configError) {
      console.error('[AI API] Configuration error:', configError)
      const response: AIResponse = {
        response: '',
        error: 'AI assistant configuration is incomplete. Please check your environment setup.',
      }
      return NextResponse.json(response, { status: 503, headers: NO_CACHE_HEADERS })
    }

    const requestBody = (await request.json()) as {
      prompt?: string
      model?: string
    }
    const { prompt, model } = requestBody

    if (!prompt || typeof prompt !== 'string' || !prompt.trim()) {
      return NextResponse.json({ error: 'Prompt is required' }, { status: 400 })
    }

    console.log(
      `[AI API] Generating response via ${config.llmProvider} (model: ${model || config.defaultModel || 'auto'})`
    )

    const { content, model: usedModel } = await generateCompletion(
      {
        systemPrompt: AI_SUMMARY_SYSTEM_PROMPT,
        userPrompt: prompt,
        model: model || undefined,
        maxTokens: config.aiResponseMaxTokens,
        timeoutMs: config.ollamaTimeoutMs,
      },
      config
    )

    const cleanedResponse = cleanResponse(content)

    const response: AIResponse = {
      response: cleanedResponse,
      model: usedModel,
    }

    return NextResponse.json(response, { headers: NO_CACHE_HEADERS })
  } catch (error: unknown) {
    console.error('[AI API] Error:', error)
    const message = error instanceof Error ? error.message : 'An unexpected error occurred'

    const response: AIResponse = {
      response: '',
      error: message,
    }

    return NextResponse.json(response, {
      status: 500,
      headers: NO_CACHE_HEADERS,
    })
  }
}

/**
 * GET handler for the AI completion API route
 */
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const prompt = searchParams.get('q')

    if (!prompt) {
      return NextResponse.json({ error: "Query parameter 'q' is required" }, { status: 400 })
    }

    const model = searchParams.get('model') || undefined

    return POST(
      new NextRequest(request.url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt, model }),
      })
    )
  } catch (error: unknown) {
    console.error('[AI API] GET Error:', error)
    const message = error instanceof Error ? error.message : 'An unexpected error occurred'
    const response: AIResponse = {
      response: '',
      error: message,
    }
    return NextResponse.json(response, {
      status: 500,
      headers: NO_CACHE_HEADERS,
    })
  }
}
