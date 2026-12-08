import dns from 'dns/promises'
import net from 'net'

const MAX_DOWNLOAD_BYTES = 1_500_000 // 1.5 MB
const DEFAULT_TIMEOUT_MS = 15_000

export class PageExtractionError extends Error {
  code: 'INVALID_URL' | 'BLOCKED_HOST' | 'FETCH_FAILED' | 'UNSUPPORTED_TYPE' | 'EMPTY_CONTENT'

  constructor(
    code: 'INVALID_URL' | 'BLOCKED_HOST' | 'FETCH_FAILED' | 'UNSUPPORTED_TYPE' | 'EMPTY_CONTENT',
    message: string
  ) {
    super(message)
    this.name = 'PageExtractionError'
    this.code = code
  }
}

/**
 * Determine whether an IPv4 or IPv6 address belongs to a loopback, private, link-local,
 * carrier-grade NAT, multicast, or unspecified range.
 */
export function isPrivateOrReservedIp(ip: string): boolean {
  const normalized = ip.trim().toLowerCase()
  if (!normalized) return true

  // Handle IPv4-mapped IPv6 addresses like ::ffff:127.0.0.1
  if (normalized.startsWith('::ffff:')) {
    const v4Part = normalized.slice('::ffff:'.length)
    if (net.isIPv4(v4Part)) {
      return isPrivateOrReservedIp(v4Part)
    }
  }

  if (net.isIPv4(normalized)) {
    const parts = normalized.split('.').map((p) => Number(p))
    if (parts.length !== 4 || parts.some((n) => Number.isNaN(n))) return true
    const [a, b] = parts

    if (a === 0) return true // 0.0.0.0/8
    if (a === 10) return true // 10.0.0.0/8
    if (a === 127) return true // 127.0.0.0/8 loopback
    if (a === 169 && b === 254) return true // 169.254.0.0/16 link-local & cloud metadata
    if (a === 172 && b >= 16 && b <= 31) return true // 172.16.0.0/12
    if (a === 192 && b === 168) return true // 192.168.0.0/16
    if (a === 100 && b >= 64 && b <= 127) return true // 100.64.0.0/10 CGNAT
    if (a >= 224) return true // multicast / reserved
    return false
  }

  if (net.isIPv6(normalized)) {
    if (normalized === '::' || normalized === '::1') return true
    if (normalized.startsWith('fc') || normalized.startsWith('fd')) return true // ULA fc00::/7
    if (
      normalized.startsWith('fe8') ||
      normalized.startsWith('fe9') ||
      normalized.startsWith('fea') ||
      normalized.startsWith('feb')
    ) {
      return true // link-local fe80::/10
    }
    if (normalized.startsWith('ff')) return true // multicast ff00::/8
    return false
  }

  return true
}

function decodeHtmlEntities(text: string): string {
  return text
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&#x([0-9a-f]+);/gi, (_, hex) => {
      const code = parseInt(hex, 16)
      return Number.isFinite(code) ? String.fromCodePoint(code) : ''
    })
    .replace(/&#(\d+);/g, (_, dec) => {
      const code = parseInt(dec, 10)
      return Number.isFinite(code) ? String.fromCodePoint(code) : ''
    })
}

/**
 * Extract readable main text from an HTML document.
 */
export function extractTextFromHtml(html: string, maxChars: number = 8000): {
  title?: string
  text: string
  truncated: boolean
} {
  const titleMatch = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)
  const title = titleMatch ? decodeHtmlEntities(titleMatch[1].replace(/\s+/g, ' ').trim()) : undefined

  // Prefer <article> or <main> if large enough, else full <body> / document
  const articleMatch = html.match(/<article\b[^>]*>([\s\S]*?)<\/article>/i)
  const mainMatch = html.match(/<main\b[^>]*>([\s\S]*?)<\/main>/i)
  const bodyMatch = html.match(/<body\b[^>]*>([\s\S]*?)<\/body>/i)

  let working = html
  if (articleMatch && articleMatch[1].length > 500) {
    working = articleMatch[1]
  } else if (mainMatch && mainMatch[1].length > 500) {
    working = mainMatch[1]
  } else if (bodyMatch) {
    working = bodyMatch[1]
  }

  // Strip non-content elements
  working = working
    .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, ' ')
    .replace(/<noscript\b[^>]*>[\s\S]*?<\/noscript>/gi, ' ')
    .replace(/<svg\b[^>]*>[\s\S]*?<\/svg>/gi, ' ')
    .replace(/<nav\b[^>]*>[\s\S]*?<\/nav>/gi, ' ')
    .replace(/<footer\b[^>]*>[\s\S]*?<\/footer>/gi, ' ')
    .replace(/<aside\b[^>]*>[\s\S]*?<\/aside>/gi, ' ')
    .replace(/<!--[\s\S]*?-->/g, ' ')

  // Preserve basic block breaks
  working = working.replace(/<\/(p|div|h1|h2|h3|h4|h5|h6|li|tr|blockquote|section|article|br)>/gi, '\n')
  working = working.replace(/<br\s*\/?>/gi, '\n')
  working = working.replace(/<[^>]+>/g, ' ')

  const decoded = decodeHtmlEntities(working)
  const normalized = decoded
    .split('\n')
    .map((line) => line.replace(/\s+/g, ' ').trim())
    .filter((line) => line.length > 0)
    .join('\n')

  if (normalized.length > maxChars) {
    return {
      title,
      text: normalized.slice(0, maxChars).trimEnd(),
      truncated: true,
    }
  }

  return {
    title,
    text: normalized,
    truncated: false,
  }
}

export interface ExtractPageOptions {
  maxChars?: number
  timeoutMs?: number
  allowPrivateUrls?: boolean
}

export interface ExtractedPage {
  title?: string
  text: string
  truncated: boolean
  charCount: number
}

async function assertSafeUrl(rawUrl: string, allowPrivateUrls: boolean): Promise<URL> {
  let parsed: URL
  try {
    parsed = new URL(rawUrl)
  } catch {
    throw new PageExtractionError('INVALID_URL', 'Invalid URL format')
  }

  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    throw new PageExtractionError('INVALID_URL', 'Only http:// and https:// URLs are supported')
  }

  if (allowPrivateUrls) {
    return parsed
  }

  const hostname = parsed.hostname.replace(/^\[|\]$/g, '').toLowerCase()
  if (hostname === 'localhost' || hostname.endsWith('.local') || hostname.endsWith('.internal')) {
    throw new PageExtractionError('BLOCKED_HOST', 'Fetching local or internal network URLs is disabled')
  }

  if (net.isIP(hostname)) {
    if (isPrivateOrReservedIp(hostname)) {
      throw new PageExtractionError('BLOCKED_HOST', 'Fetching private or loopback IP addresses is disabled')
    }
    return parsed
  }

  try {
    const records = await dns.lookup(hostname, { all: true })
    if (!records || records.length === 0) {
      throw new PageExtractionError('FETCH_FAILED', 'Could not resolve hostname')
    }
    for (const rec of records) {
      if (isPrivateOrReservedIp(rec.address)) {
        throw new PageExtractionError('BLOCKED_HOST', 'Target host resolves to a private or reserved IP address')
      }
    }
  } catch (err) {
    if (err instanceof PageExtractionError) throw err
    throw new PageExtractionError('FETCH_FAILED', 'DNS lookup failed for target URL')
  }

  return parsed
}

/**
 * Fetch and extract clean readable text from an external web page with SSRF, size, and timeout guards.
 */
export async function extractPageContent(
  rawUrl: string,
  options: ExtractPageOptions = {}
): Promise<ExtractedPage> {
  const maxChars = options.maxChars ?? 8000
  const timeoutMs = options.timeoutMs ?? DEFAULT_TIMEOUT_MS
  const allowPrivateUrls = options.allowPrivateUrls ?? false

  const safeUrl = await assertSafeUrl(rawUrl, allowPrivateUrls)

  const controller = new AbortController()
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs)

  try {
    const response = await fetch(safeUrl.toString(), {
      method: 'GET',
      headers: {
        'User-Agent': 'CognitoAISearch/1.4 (+https://github.com/kekePower/cognito-ai-search)',
        Accept: 'text/html,application/xhtml+xml,text/plain;q=0.9,*/*;q=0.1',
      },
      redirect: 'follow',
      signal: controller.signal,
      cache: 'no-store',
    })

    // Re-check final URL after redirects for SSRF safety
    if (response.url && response.url !== safeUrl.toString()) {
      await assertSafeUrl(response.url, allowPrivateUrls)
    }

    if (!response.ok) {
      throw new PageExtractionError('FETCH_FAILED', `Remote server returned HTTP ${response.status}`)
    }

    const contentType = (response.headers.get('content-type') || '').toLowerCase()
    const isHtml = contentType.includes('text/html') || contentType.includes('application/xhtml+xml')
    const isPlain = contentType.includes('text/plain')
    if (contentType && !isHtml && !isPlain) {
      throw new PageExtractionError('UNSUPPORTED_TYPE', `Unsupported content type: ${contentType}`)
    }

    // Stream up to MAX_DOWNLOAD_BYTES
    const reader = response.body?.getReader()
    if (!reader) {
      throw new PageExtractionError('EMPTY_CONTENT', 'Empty response body')
    }

    const chunks: Uint8Array[] = []
    let received = 0
    while (true) {
      const { done, value } = await reader.read()
      if (done) break
      if (value) {
        received += value.byteLength
        if (received > MAX_DOWNLOAD_BYTES) {
          const allowed = value.slice(0, Math.max(0, MAX_DOWNLOAD_BYTES - (received - value.byteLength)))
          if (allowed.byteLength > 0) chunks.push(allowed)
          await reader.cancel().catch(() => {})
          break
        }
        chunks.push(value)
      }
    }

    const combined = Buffer.concat(chunks.map((c) => Buffer.from(c)))
    const rawText = combined.toString('utf-8')

    if (isPlain) {
      const trimmed = rawText.trim()
      if (!trimmed) {
        throw new PageExtractionError('EMPTY_CONTENT', 'No readable text found')
      }
      const truncated = trimmed.length > maxChars
      const text = truncated ? trimmed.slice(0, maxChars).trimEnd() : trimmed
      return { text, truncated, charCount: text.length }
    }

    const extracted = extractTextFromHtml(rawText, maxChars)
    if (!extracted.text || extracted.text.length < 40) {
      throw new PageExtractionError('EMPTY_CONTENT', 'Page did not contain extractable text')
    }

    return {
      title: extracted.title,
      text: extracted.text,
      truncated: extracted.truncated,
      charCount: extracted.text.length,
    }
  } catch (error: unknown) {
    if (error instanceof PageExtractionError) throw error
    if (error instanceof Error && error.name === 'AbortError') {
      throw new PageExtractionError('FETCH_FAILED', 'Timed out fetching target page')
    }
    throw new PageExtractionError(
      'FETCH_FAILED',
      error instanceof Error ? error.message : 'Failed to fetch target page'
    )
  } finally {
    clearTimeout(timeoutId)
  }
}
