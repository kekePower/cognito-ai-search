import { SearchResult, SearXNGResult } from './types'

export interface FetchSearchOptions {
  maxResults?: number
  timeoutMs?: number
  language?: string
  acceptLanguage?: string
}

/**
 * Fetch search results from SearXNG
 */
export async function fetchSearchResults(
  query: string,
  searxngApiUrl: string,
  maxResultsOrOptions: number | FetchSearchOptions = 10,
  timeoutMsArg: number = 30000
): Promise<SearchResult[]> {
  const options: FetchSearchOptions =
    typeof maxResultsOrOptions === 'number'
      ? { maxResults: maxResultsOrOptions, timeoutMs: timeoutMsArg }
      : maxResultsOrOptions

  const maxResults = options.maxResults ?? 10
  const timeoutMs = options.timeoutMs ?? 30000

  try {
    const baseUrl = searxngApiUrl.replace(/\/+$/, '')
    const params = new URLSearchParams({
      format: 'json',
      q: query,
    })

    if (options.language && options.language.trim()) {
      params.set('language', options.language.trim())
    } else {
      params.set('language', 'auto')
    }

    const searchUrl = `${baseUrl}/search?${params.toString()}`

    const controller = new AbortController()
    const timeoutId = setTimeout(() => controller.abort(), timeoutMs)

    const headers: Record<string, string> = {
      Accept: 'application/json',
    }
    if (options.acceptLanguage) {
      headers['Accept-Language'] = options.acceptLanguage
    }

    const response = await fetch(searchUrl, {
      method: 'GET',
      headers,
      signal: controller.signal,
      cache: 'no-store',
      next: { revalidate: 0 },
    })

    clearTimeout(timeoutId)

    if (!response.ok) {
      const errorText = await response.text()
      throw new Error(`SearXNG API Error: ${response.status} - ${errorText}`)
    }

    const data = await response.json()

    // Process the SearXNG response
    const results = data.results && Array.isArray(data.results)
      ? data.results
          .map((result: SearXNGResult & { parsed_url?: string[]; engine?: string; score?: number }) => ({
            title: result.title || 'No title',
            url: result.url || '#',
            content: result.content || result.snippet || 'No description available',
            ...(result.parsed_url ? { parsed_url: result.parsed_url } : {}),
            ...(result.engine ? { engine: result.engine } : {}),
            ...(typeof result.score === 'number' ? { score: result.score } : {}),
          }))
          .slice(0, maxResults)
      : []

    return results
  } catch (error: unknown) {
    if (error instanceof Error && error.name === 'AbortError') {
      throw new Error('Request to SearXNG timed out. Please check if the server is running and accessible.')
    }
    throw error
  }
}

/**
 * Check SearXNG server health
 */
export async function checkSearXNGHealth(searxngApiUrl: string): Promise<boolean> {
  try {
    const response = await fetch(`${searxngApiUrl}/healthz`, {
      method: 'GET',
      cache: 'no-store',
      next: { revalidate: 0 },
    })

    return response.ok
  } catch (error) {
    console.error('Error checking SearXNG status:', error)
    return false
  }
}
