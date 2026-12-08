import { NextResponse } from 'next/server'
import { getRagConfig } from '@/lib/api/config'
import { reindexLocalDocs } from '@/lib/rag/store'

const NO_CACHE_HEADERS = {
  'Cache-Control': 'no-store, no-cache, must-revalidate',
}

export async function POST() {
  try {
    const ragConfig = getRagConfig()
    if (!ragConfig) {
      return NextResponse.json(
        { error: 'Local document search is not configured (set LOCAL_DOCS_DIR).' },
        { status: 503, headers: NO_CACHE_HEADERS }
      )
    }

    const status = await reindexLocalDocs(ragConfig)
    return NextResponse.json(status, { headers: NO_CACHE_HEADERS })
  } catch (error: unknown) {
    console.error('[Docs Reindex API] Error:', error)
    const message = error instanceof Error ? error.message : 'Failed to reindex local documents'
    return NextResponse.json({ error: message }, { status: 500, headers: NO_CACHE_HEADERS })
  }
}
