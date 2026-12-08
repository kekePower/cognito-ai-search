import { NextResponse } from 'next/server'
import { getLocalDocsStatus } from '@/lib/rag/store'

const NO_CACHE_HEADERS = {
  'Cache-Control': 'no-store, no-cache, must-revalidate',
}

export async function GET() {
  try {
    const status = await getLocalDocsStatus()
    return NextResponse.json(status, { headers: NO_CACHE_HEADERS })
  } catch (error: unknown) {
    console.error('[Docs API] GET Error:', error)
    const message = error instanceof Error ? error.message : 'Failed to load local documents status'
    return NextResponse.json({ error: message }, { status: 500, headers: NO_CACHE_HEADERS })
  }
}
