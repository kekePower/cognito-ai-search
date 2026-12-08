import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { getRagConfig } from '@/lib/api/config'
import { searchLocalDocs } from '@/lib/rag/store'

const NO_CACHE_HEADERS = {
  'Cache-Control': 'no-store, no-cache, must-revalidate',
}

const searchSchema = z.object({
  query: z.string().trim().min(1).max(1000),
  topK: z.number().int().min(1).max(20).optional(),
})

export async function POST(request: NextRequest) {
  try {
    const ragConfig = getRagConfig()
    if (!ragConfig) {
      return NextResponse.json(
        { results: [], error: 'Local document search is not configured.' },
        { status: 503, headers: NO_CACHE_HEADERS }
      )
    }

    const rawBody = await request.json()
    const parsed = searchSchema.safeParse(rawBody)
    if (!parsed.success) {
      return NextResponse.json(
        { results: [], error: 'Invalid search query' },
        { status: 400, headers: NO_CACHE_HEADERS }
      )
    }

    const results = await searchLocalDocs(parsed.data.query, parsed.data.topK ?? 6, ragConfig)
    return NextResponse.json({ results }, { headers: NO_CACHE_HEADERS })
  } catch (error: unknown) {
    console.error('[Docs Search API] Error:', error)
    const message = error instanceof Error ? error.message : 'Failed to search local documents'
    return NextResponse.json({ results: [], error: message }, { status: 500, headers: NO_CACHE_HEADERS })
  }
}
