import { SearchResult, CachedResult, RecentSearch, LocalDocResult, SearchScope } from './api/types'

// Cache management constants
const CACHE_EXPIRY = 1000 * 60 * 30 // 30 minutes
const MAX_RECENT_SEARCHES = 10

export interface CacheKeyOptions {
  model?: string
  optimize?: boolean
  scope?: SearchScope
}

/**
 * Generate a cache key for a search query & active options
 */
function getCacheKey(query: string, options: CacheKeyOptions = {}): string {
  const scope = options.scope || 'web'
  const opt = options.optimize === false ? 'raw' : 'opt'
  const model = (options.model || 'default').trim().toLowerCase()
  return `search_cache_${scope}_${opt}_${model}_${query.trim().toLowerCase()}`
}

/**
 * Get cached search result
 */
export function getCachedResult(query: string, options: CacheKeyOptions = {}): CachedResult | null {
  if (typeof window === 'undefined') return null

  try {
    const cacheKey = getCacheKey(query, options)
    const cacheString = localStorage.getItem(cacheKey)
    if (!cacheString) return null

    const cache = JSON.parse(cacheString) as CachedResult

    // Check if cache is expired
    if (Date.now() - cache.timestamp > CACHE_EXPIRY) {
      localStorage.removeItem(cacheKey)
      return null
    }

    return cache
  } catch (error) {
    console.error('Error retrieving from cache:', error)
    return null
  }
}

/**
 * Cache search results
 */
export function cacheResults(
  query: string,
  results: SearchResult[],
  aiResponse: string,
  optimizedQuery?: string,
  options: CacheKeyOptions = {},
  localResults?: LocalDocResult[]
): void {
  if (typeof window === 'undefined') return

  try {
    const cacheKey = getCacheKey(query, options)
    const cacheData: CachedResult = {
      results,
      localResults,
      aiResponse,
      timestamp: Date.now(),
      optimizedQuery,
      model: options.model,
    }

    localStorage.setItem(cacheKey, JSON.stringify(cacheData))
  } catch (error) {
    console.error('Error caching results:', error)
  }
}

/**
 * Clear expired cache entries
 */
export function clearExpiredCache(): void {
  if (typeof window === 'undefined') return

  try {
    const keys = Object.keys(localStorage)
    const cacheKeys = keys.filter((key) => key.startsWith('search_cache_'))

    cacheKeys.forEach((key) => {
      try {
        const cacheString = localStorage.getItem(key)
        if (cacheString) {
          const cache = JSON.parse(cacheString) as CachedResult
          if (Date.now() - cache.timestamp > CACHE_EXPIRY) {
            localStorage.removeItem(key)
          }
        }
      } catch {
        localStorage.removeItem(key)
      }
    })
  } catch (error) {
    console.error('Error clearing expired cache:', error)
  }
}

/**
 * Load recent searches from localStorage
 */
export function loadRecentSearches(): RecentSearch[] {
  if (typeof window === 'undefined') return []

  try {
    const storedSearches = localStorage.getItem('recentSearches')
    if (storedSearches) {
      const searches = JSON.parse(storedSearches) as RecentSearch[]
      const thirtyDaysAgo = Date.now() - 30 * 24 * 60 * 60 * 1000
      return searches.filter((search) => search.timestamp > thirtyDaysAgo)
    }
  } catch (error) {
    console.error('Failed to parse recent searches:', error)
  }
  return []
}

/**
 * Save recent searches to localStorage
 */
export function saveRecentSearches(searches: RecentSearch[]): void {
  if (typeof window === 'undefined') return

  try {
    localStorage.setItem('recentSearches', JSON.stringify(searches))
  } catch (error) {
    console.error('Failed to save recent searches:', error)
  }
}

/**
 * Add a search to recent searches
 */
export function addToRecentSearches(
  query: string,
  currentSearches: RecentSearch[]
): RecentSearch[] {
  const normalizedQuery = query.trim()
  if (!normalizedQuery) return currentSearches

  const filteredSearches = currentSearches.filter(
    (search) => search.query.toLowerCase() !== normalizedQuery.toLowerCase()
  )

  const updatedSearches = [
    { query: normalizedQuery, timestamp: Date.now() },
    ...filteredSearches,
  ].slice(0, MAX_RECENT_SEARCHES)

  saveRecentSearches(updatedSearches)

  return updatedSearches
}

/**
 * Remove a recent search by query string
 */
export function removeRecentSearch(
  queryToRemove: string,
  currentSearches: RecentSearch[]
): RecentSearch[] {
  const normalizedQueryToRemove = queryToRemove.trim().toLowerCase()
  const updatedSearches = currentSearches.filter(
    (search) => search.query.trim().toLowerCase() !== normalizedQueryToRemove
  )

  if (updatedSearches.length !== currentSearches.length) {
    saveRecentSearches(updatedSearches)

    if (typeof window !== 'undefined') {
      try {
        const suffix = `_${normalizedQueryToRemove}`
        Object.keys(localStorage)
          .filter((key) => key.startsWith('search_cache_') && key.endsWith(suffix))
          .forEach((key) => localStorage.removeItem(key))
      } catch (error) {
        console.error(`Error removing cached result for query '${queryToRemove}':`, error)
      }
    }
  }

  return updatedSearches
}

/**
 * Clear all recent searches and cached search results
 */
export function clearRecentSearches(): RecentSearch[] {
  if (typeof window !== 'undefined') {
    localStorage.removeItem('recentSearches')

    const keys = Object.keys(localStorage)
    const cacheKeys = keys.filter((key) => key.startsWith('search_cache_'))
    cacheKeys.forEach((key) => localStorage.removeItem(key))
  }
  return []
}
