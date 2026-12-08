import { NextRequest, NextResponse } from 'next/server'
import { getRagConfig } from '@/lib/api/config'
import { saveUploadedLocalDoc } from '@/lib/rag/store'

const NO_CACHE_HEADERS = {
  'Cache-Control': 'no-store, no-cache, must-revalidate',
}

export async function POST(request: NextRequest) {
  try {
    const ragConfig = getRagConfig()
    if (!ragConfig) {
      return NextResponse.json(
        { error: 'Local document search is not configured (set LOCAL_DOCS_DIR).' },
        { status: 503, headers: NO_CACHE_HEADERS }
      )
    }
    if (!ragConfig.uploadEnabled) {
      return NextResponse.json(
        { error: 'Document upload is disabled. Set LOCAL_DOCS_UPLOAD=true to enable.' },
        { status: 403, headers: NO_CACHE_HEADERS }
      )
    }

    const formData = await request.formData()
    const file = formData.get('file')
    if (!(file instanceof File)) {
      return NextResponse.json({ error: 'Missing file in form data' }, { status: 400, headers: NO_CACHE_HEADERS })
    }

    const bytes = new Uint8Array(await file.arrayBuffer())
    const result = await saveUploadedLocalDoc(file.name, bytes, ragConfig)

    return NextResponse.json(result, { headers: NO_CACHE_HEADERS })
  } catch (error: unknown) {
    console.error('[Docs Upload API] Error:', error)
    const message = error instanceof Error ? error.message : 'Failed to upload document'
    return NextResponse.json({ error: message }, { status: 400, headers: NO_CACHE_HEADERS })
  }
}
