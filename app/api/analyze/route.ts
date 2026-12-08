import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { getApiConfig } from '@/lib/api/config'
import { generateCompletion } from '@/lib/api/llm'
import { extractPageContent, PageExtractionError } from '@/lib/api/page-extractor'
import type { DeepAnalysisResponse } from '@/lib/api/types'
import { cleanResponse } from '@/lib/utils'

const NO_CACHE_HEADERS = {
  'Cache-Control': 'no-store, no-cache, must-revalidate',
  Pragma: 'no-cache',
  Expires: '0',
}

const analyzeSchema = z.object({
  query: z.string().trim().min(1).max(1000),
  existingAiResponse: z.string().max(30000).optional(),
  result: z.object({
    title: z.string().min(1).max(500),
    url: z.string().url().max(2000),
    content: z.string().max(5000).optional(),
  }),
  model: z.string().trim().max(200).optional(),
})

export async function POST(request: NextRequest) {
  try {
    let config
    try {
      config = getApiConfig({ requireSearxng: false, requireLlm: true })
    } catch {
      return NextResponse.json(
        { error: 'AI assistant configuration is incomplete.' },
        { status: 503, headers: NO_CACHE_HEADERS }
      )
    }

    const rawBody = await request.json()
    const parsed = analyzeSchema.safeParse(rawBody)
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Invalid deep analysis request', details: parsed.error.flatten() },
        { status: 400, headers: NO_CACHE_HEADERS }
      )
    }

    const { query, existingAiResponse, result, model } = parsed.data

    let extractedText = ''
    let usedFallbackSnippet = false
    let sourceTitle = result.title

    try {
      const page = await extractPageContent(result.url, {
        maxChars: config.deepAnalysisMaxChars,
        allowPrivateUrls: config.allowPrivateFetchUrls,
      })
      extractedText = page.text
      if (page.title && !sourceTitle) {
        sourceTitle = page.title
      }
    } catch (err) {
      if (err instanceof PageExtractionError && err.code === 'BLOCKED_HOST') {
        return NextResponse.json(
          { error: err.message },
          { status: 403, headers: NO_CACHE_HEADERS }
        )
      }
      console.warn(`[Analyze API] Could not extract full page (${result.url}), falling back to snippet:`, err)
      usedFallbackSnippet = true
      extractedText = result.content || 'No snippet available.'
    }

    const systemPrompt = `/no_think
You are an expert research analyst. Your task is to combine an initial AI search overview with a specific web source to produce one unified, deep, well-structured analysis.

Rules:
1. ALWAYS respond in the EXACT same language as the user's query.
2. Structure your response cleanly with Markdown headings:
   - ## Executive Synthesis
   - ## Key Findings from This Source
   - ## Additional Context & Nuances (how this source expands, confirms, or refines the initial overview)
   - ## Practical Takeaways
3. Clearly attribute claims to the analyzed source where relevant and note any gaps if only a partial excerpt was available.
4. Keep Markdown list markers and text on the same line.`

    const userPrompt = `User Query: "${query}"

Initial AI Overview:
${existingAiResponse ? existingAiResponse.slice(0, 4500) : '(None available)'}

Selected Source:
- Title: ${sourceTitle}
- URL: ${result.url}
- Extraction Mode: ${usedFallbackSnippet ? 'Search snippet fallback (full page could not be fetched)' : 'Full page text'}

Source Content:
${extractedText}`

    const maxTokens = Math.min(Math.round(config.aiResponseMaxTokens * 1.5), 3000)

    const { content, model: usedModel } = await generateCompletion(
      {
        systemPrompt,
        userPrompt,
        model: model || undefined,
        maxTokens,
        timeoutMs: config.ollamaTimeoutMs,
      },
      config
    )

    const payload: DeepAnalysisResponse = {
      analysis: cleanResponse(content),
      model: usedModel,
      sourceTitle,
      sourceUrl: result.url,
      usedFallbackSnippet,
      extractedChars: extractedText.length,
    }

    return NextResponse.json(payload, { headers: NO_CACHE_HEADERS })
  } catch (error: unknown) {
    console.error('[Analyze API] Error:', error)
    const message = error instanceof Error ? error.message : 'Failed to perform deep analysis'
    return NextResponse.json({ error: message }, { status: 500, headers: NO_CACHE_HEADERS })
  }
}
