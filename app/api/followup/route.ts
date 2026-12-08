import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { getApiConfig } from '@/lib/api/config'
import { generateCompletion } from '@/lib/api/llm'
import { fetchSearchResults } from '@/lib/api/searxng'
import type { ChatMessage, FollowUpResponse, SearchResult } from '@/lib/api/types'
import { cleanResponse } from '@/lib/utils'

const NO_CACHE_HEADERS = {
  'Cache-Control': 'no-store, no-cache, must-revalidate',
  Pragma: 'no-cache',
  Expires: '0',
}

const followUpSchema = z.object({
  originalQuery: z.string().min(1).max(1000),
  initialResponse: z.string().min(1).max(30000),
  searchContext: z
    .array(
      z.object({
        title: z.string().max(300),
        url: z.string().max(2000).optional(),
        content: z.string().max(1500),
        source: z.enum(['web', 'doc']).optional(),
      })
    )
    .max(12)
    .optional(),
  history: z
    .array(
      z.object({
        role: z.enum(['user', 'assistant']),
        content: z.string().max(15000),
      })
    )
    .max(20)
    .default([]),
  question: z.string().trim().min(1).max(2000),
  model: z.string().trim().max(200).optional(),
  includeWebSearch: z.boolean().optional(),
})

export async function POST(request: NextRequest) {
  try {
    let config
    try {
      config = getApiConfig({ requireSearxng: false, requireLlm: true })
    } catch {
      return NextResponse.json(
        { response: '', model: '', error: 'AI assistant configuration is incomplete.' },
        { status: 503, headers: NO_CACHE_HEADERS }
      )
    }

    const rawBody = await request.json()
    const parsed = followUpSchema.safeParse(rawBody)
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Invalid follow-up request', details: parsed.error.flatten() },
        { status: 400, headers: NO_CACHE_HEADERS }
      )
    }

    const {
      originalQuery,
      initialResponse,
      searchContext = [],
      history,
      question,
      model,
      includeWebSearch = false,
    } = parsed.data

    let freshSources: SearchResult[] = []
    if (includeWebSearch && config.searxngApiUrl) {
      try {
        const acceptLanguage = request.headers.get('accept-language') || undefined
        freshSources = await fetchSearchResults(question, config.searxngApiUrl, {
          maxResults: 5,
          acceptLanguage,
        })
      } catch (err) {
        console.warn('[FollowUp API] Optional fresh web search failed, continuing conversationally:', err)
      }
    }

    const contextLines: string[] = []
    if (searchContext.length > 0) {
      contextLines.push(
        'Initial search context:\n' +
          searchContext
            .slice(0, 8)
            .map((item) => {
              const prefix = item.source === 'doc' ? '[Local Doc]' : '[Web]'
              return `- ${prefix} ${item.title}${item.url ? ` (${item.url})` : ''}: ${item.content.slice(0, 260)}`
            })
            .join('\n')
      )
    }

    if (freshSources.length > 0) {
      contextLines.push(
        'Fresh web search results for the current follow-up question:\n' +
          freshSources
            .map((s) => `- [Web] ${s.title} (${s.url}): ${s.content.slice(0, 260)}`)
            .join('\n')
      )
    }

    const systemPrompt = `/no_think
You are an AI search assistant continuing an ongoing research conversation with the user.
Follow these rules:
1. ALWAYS respond in the EXACT same language as the user's latest follow-up question, unless asked otherwise.
2. Build directly on the initial search context and previous conversation turns without repeating everything already stated.
3. Ground claims in the provided search context and fresh web results when available; be transparent when something is uncertain.
4. Format answers clearly using Markdown headings, bullet lists (marker and text on the same line), and fenced code blocks where helpful.

${contextLines.join('\n\n')}`

    // Keep context bounded to the last 8 prior messages (4 Q&A turns) plus the initial exchange
    const trimmedHistory = history.slice(-8)
    const messages: ChatMessage[] = [
      { role: 'user', content: originalQuery },
      { role: 'assistant', content: initialResponse.slice(0, 6000) },
      ...trimmedHistory.map((m) => ({
        role: m.role,
        content: m.content.slice(0, 4000),
      })),
      { role: 'user', content: question },
    ]

    const { content, model: usedModel } = await generateCompletion(
      {
        systemPrompt,
        messages,
        model: model || undefined,
        maxTokens: config.aiResponseMaxTokens,
        timeoutMs: config.ollamaTimeoutMs,
      },
      config
    )

    const payload: FollowUpResponse = {
      response: cleanResponse(content),
      model: usedModel,
      ...(freshSources.length > 0 ? { sources: freshSources } : {}),
    }

    return NextResponse.json(payload, { headers: NO_CACHE_HEADERS })
  } catch (error: unknown) {
    console.error('[FollowUp API] Error:', error)
    const message = error instanceof Error ? error.message : 'Failed to generate follow-up response'
    return NextResponse.json(
      { response: '', model: '', error: message },
      { status: 500, headers: NO_CACHE_HEADERS }
    )
  }
}
