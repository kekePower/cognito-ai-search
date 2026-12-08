import { NextResponse, type NextRequest } from 'next/server'
import { getApiConfig } from '@/lib/api/config'
import { optimizeSearchQuery } from '@/lib/api/llm'
import { fetchSearchResults } from '@/lib/api/searxng'
import type { SearchApiResponse } from '@/lib/api/types'

const NO_CACHE_HEADERS = {
  'Cache-Control': 'no-store, no-cache, must-revalidate',
  Pragma: 'no-cache',
  Expires: '0',
}

async function executeSearch(params: {
  query: string
  optimize: boolean
  model?: string
  language?: string
  acceptLanguage?: string
}): Promise<NextResponse> {
  let config
  try {
    config = getApiConfig({ requireSearxng: true, requireLlm: false })
  } catch (configError) {
    console.error('[SearXNG API] Configuration error:', configError)
    const response: SearchApiResponse = {
      results: [],
      originalQuery: params.query,
      optimizedQuery: params.query,
      optimized: false,
      error: 'Search service configuration is incomplete. Please check your environment setup.',
    }
    return NextResponse.json(response, { status: 503, headers: NO_CACHE_HEADERS })
  }

  let optimizedQuery = params.query
  const shouldOptimize = Boolean(params.optimize && config.llmApiUrl)

  if (shouldOptimize) {
    optimizedQuery = await optimizeSearchQuery(params.query, params.model, config)
    console.log(`[SearXNG API] Query optimized: "${params.query}" -> "${optimizedQuery}"`)
  } else {
    console.log(`[SearXNG API] Skipping query optimization for: "${params.query}"`)
  }

  const results = await fetchSearchResults(optimizedQuery, config.searxngApiUrl, {
    language: params.language,
    acceptLanguage: params.acceptLanguage,
  })

  console.log(`[SearXNG API] Found ${results.length} results for "${optimizedQuery}"`)

  const response: SearchApiResponse = {
    results,
    originalQuery: params.query,
    optimizedQuery,
    optimized: shouldOptimize && optimizedQuery.toLowerCase() !== params.query.toLowerCase(),
  }

  return NextResponse.json(response, { headers: NO_CACHE_HEADERS })
}

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const query = searchParams.get('q')?.trim()

    if (!query) {
      return NextResponse.json({ error: 'Query parameter "q" is required' }, { status: 400 })
    }

    const optimizeParam = searchParams.get('optimize')
    const optimize = optimizeParam !== 'false' && optimizeParam !== '0'
    const model = searchParams.get('model') || undefined
    const language = searchParams.get('language') || undefined
    const acceptLanguage = request.headers.get('accept-language') || undefined

    return await executeSearch({ query, optimize, model, language, acceptLanguage })
  } catch (error: unknown) {
    console.error('[SearXNG API] GET Error:', error)
    const message = error instanceof Error ? error.message : 'An unexpected error occurred'
    const response: SearchApiResponse = {
      results: [],
      originalQuery: '',
      optimizedQuery: '',
      error: message,
    }
    return NextResponse.json(response, { status: 500, headers: NO_CACHE_HEADERS })
  }
}

export async function POST(request: NextRequest) {
  let originalQueryAttempt = ''
  try {
    const body = (await request.json()) as {
      query?: string
      optimize?: boolean
      model?: string
      language?: string
    }
    const query = typeof body.query === 'string' ? body.query.trim() : ''
    originalQueryAttempt = query

    if (!query) {
      return NextResponse.json(
        { error: 'Query parameter "query" in JSON body is required' },
        { status: 400 }
      )
    }

    const optimize = body.optimize !== false
    const model = typeof body.model === 'string' ? body.model : undefined
    const language = typeof body.language === 'string' ? body.language : undefined
    const acceptLanguage = request.headers.get('accept-language') || undefined

    return await executeSearch({ query, optimize, model, language, acceptLanguage })
  } catch (error: unknown) {
    console.error('[SearXNG API] POST Error:', error)
    const message = error instanceof Error ? error.message : 'An unexpected error occurred in SearXNG API'

    const response: SearchApiResponse = {
      results: [],
      originalQuery: originalQueryAttempt,
      optimizedQuery: originalQueryAttempt,
      error: message,
    }

    return NextResponse.json(response, { status: 500, headers: NO_CACHE_HEADERS })
  }
}

/**
 * HEAD handler for health check of the SearXNG server
 */
export async function HEAD() {
  try {
    const config = getApiConfig({ requireSearxng: true, requireLlm: false })
    const response = await fetch(`${config.searxngApiUrl}/healthz`, {
      method: 'GET',
      cache: 'no-store',
      next: { revalidate: 0 },
    })

    return NextResponse.json({
      status: response.ok ? 'ok' : 'error',
      message: response.ok ? 'SearXNG server is reachable' : 'SearXNG server not reachable',
    })
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Unknown error'
    return NextResponse.json({
      status: 'error',
      message: `Failed to connect to SearXNG: ${message}`,
    })
  }
}
