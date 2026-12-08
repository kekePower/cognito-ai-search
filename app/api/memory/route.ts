import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { getMemoryConfig } from '@/lib/api/config'
import { saveToMemory } from '@/lib/api/memory'

const NO_CACHE_HEADERS = {
  'Cache-Control': 'no-store, no-cache, must-revalidate',
}

const memorySaveSchema = z.object({
  query: z.string().trim().min(1).max(2000),
  content: z.string().trim().min(1).max(40000),
  type: z.enum(['summary', 'followup', 'deep-analysis']).optional(),
  model: z.string().max(200).optional(),
  urls: z.array(z.string().max(2000)).max(20).optional(),
  optimizedQuery: z.string().max(1000).optional(),
})

export async function POST(request: NextRequest) {
  try {
    const config = getMemoryConfig()
    if (!config) {
      return NextResponse.json(
        { saved: false, error: 'Memory export is not configured on this server.' },
        { status: 503, headers: NO_CACHE_HEADERS }
      )
    }

    const rawBody = await request.json()
    const parsed = memorySaveSchema.safeParse(rawBody)
    if (!parsed.success) {
      return NextResponse.json(
        { saved: false, error: 'Invalid memory payload', details: parsed.error.flatten() },
        { status: 400, headers: NO_CACHE_HEADERS }
      )
    }

    const result = await saveToMemory(parsed.data, config)
    return NextResponse.json(result, { headers: NO_CACHE_HEADERS })
  } catch (error: unknown) {
    console.error('[Memory API] Error:', error)
    const message = error instanceof Error ? error.message : 'Failed to save to memory'
    return NextResponse.json({ saved: false, error: message }, { status: 500, headers: NO_CACHE_HEADERS })
  }
}
