import { useState, useEffect, useCallback, useRef, useSyncExternalStore } from 'react'
import { useRouter } from 'next/navigation'
import { LocalDocResult, RecentSearch, SearchResult, SearchScope } from '@/lib/api/types'
import {
  getCachedResult,
  cacheResults,
  loadRecentSearches,
  addToRecentSearches,
  removeRecentSearch,
  clearRecentSearches,
  clearExpiredCache,
} from '@/lib/cache'
import { cleanResponse } from '@/lib/utils'
import { deduplicateRequest } from '@/lib/utils/request-deduplicator'

interface UseSearchOptions {
  initialQuery?: string | string[]
  selectedModel?: string
  optimizeQuery?: boolean
  searchScope?: SearchScope
}

interface UseSearchReturn {
  optimizedQuery: string
  activeModel: string
  // State
  query: string
  isLoading: boolean
  isOptimizing: boolean
  isTransitioning: boolean
  isAiLoading: boolean
  aiResponse: string
  searchResults: SearchResult[]
  localResults: LocalDocResult[]
  recentSearches: RecentSearch[]
  isInitialized: boolean
  hasSearched: boolean

  // Actions
  setQuery: (query: string) => void
  handleSearch: (searchQuery: string, options?: { isInitialLoad?: boolean; bypassCache?: boolean }) => Promise<void>
  handleRecentSearchClick: (searchQuery: string) => void
  handleRemoveRecentSearch: (query: string) => void
  handleClearRecentSearches: () => void
  retryAi: () => void
}

function buildAiSynthesisPrompt(
  query: string,
  webResults: SearchResult[],
  localResults: LocalDocResult[],
  scope: SearchScope
): string {
  const sections: string[] = []

  if (localResults.length > 0) {
    const localBlock = localResults
      .map((doc) => {
        const loc = doc.section ? `${doc.filePath} — ${doc.section}` : doc.page ? `${doc.filePath} (p.${doc.page})` : doc.filePath
        return `- [Local: ${loc}] ${doc.excerpt.substring(0, 400)}`
      })
      .join('\n')
    sections.push(`Local document excerpts:\n${localBlock}`)
  }

  if (webResults.length > 0) {
    const webBlock = webResults
      .map((r) => `- [Web: ${r.title}] (${r.url}): ${r.content?.substring(0, 220) || ''}`)
      .join('\n')
    sections.push(`Web search results:\n${webBlock}`)
  }

  if (sections.length === 0) {
    return scope === 'docs'
      ? `The user searched their local documents for "${query}", but no matching local excerpts were found. Briefly note that no matching local document excerpts were found and provide helpful general guidance in the same language as the query.`
      : `Based on the query "${query}", please provide a concise, helpful answer in the same language as the query.`
  }

  return `User query: "${query}"\n\nPlease synthesize a clear, accurate answer grounded in the sources below (citing [Local: filename] or web source titles where relevant) in the exact same language as the user query:\n\n${sections.join('\n\n')}`
}

const emptySubscribe = () => () => {}

export function useSearch({
  initialQuery = '',
  selectedModel = '',
  optimizeQuery = true,
  searchScope = 'web',
}: UseSearchOptions = {}): UseSearchReturn {
  const router = useRouter()
  const isHydrated = useSyncExternalStore(emptySubscribe, () => true, () => false)

  const [query, setQuery] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [isOptimizing, setIsOptimizing] = useState(false)
  const [isTransitioning, setIsTransitioning] = useState(false)
  const [isAiLoading, setIsAiLoading] = useState(false)
  const [aiResponse, setAiResponse] = useState('')
  const [searchResults, setSearchResults] = useState<SearchResult[]>([])
  const [recentSearches, setRecentSearches] = useState<RecentSearch[]>(() => loadRecentSearches())
  const [localResults, setLocalResults] = useState<LocalDocResult[]>([])
  const [hasSearched, setHasSearched] = useState(false)
  const [optimizedQuery, setOptimizedQuery] = useState('')
  const [activeModel, setActiveModel] = useState('')

  const searchAbortController = useRef<AbortController | null>(null)
  const aiAbortController = useRef<AbortController | null>(null)
  const recentSearchesRef = useRef<RecentSearch[]>([])
  const lastExecutedSignatureRef = useRef<string>('')

  useEffect(() => {
    recentSearchesRef.current = recentSearches
  }, [recentSearches])

  const handleSearch = useCallback(
    async (
      searchQuery: string,
      opts: { isInitialLoad?: boolean; bypassCache?: boolean } = {}
    ) => {
      const normalizedQuery = searchQuery.trim()
      if (!normalizedQuery) {
        setOptimizedQuery('')
        setIsLoading(false)
        setIsAiLoading(false)
        setIsOptimizing(false)
        setIsTransitioning(false)
        return
      }

      const cacheOpts = {
        model: selectedModel || undefined,
        optimize: optimizeQuery,
        scope: searchScope,
      }

      const shouldOptimizeWeb = optimizeQuery && searchScope !== 'docs'

      setOptimizedQuery('')
      setAiResponse('')
      setQuery(normalizedQuery)
      setHasSearched(true)

      searchAbortController.current?.abort()
      aiAbortController.current?.abort()

      const searchController = new AbortController()
      const aiController = new AbortController()
      searchAbortController.current = searchController
      aiAbortController.current = aiController

      setIsLoading(true)
      setIsOptimizing(shouldOptimizeWeb)
      setIsTransitioning(true)
      setIsAiLoading(true)

      try {
        if (!opts.bypassCache) {
          const cachedResult = getCachedResult(normalizedQuery, cacheOpts)
          if (cachedResult) {
            if (searchController.signal.aborted) return

            setSearchResults(cachedResult.results || [])
            setLocalResults(cachedResult.localResults || [])
            setAiResponse(cachedResult.aiResponse)
            setOptimizedQuery(cachedResult.optimizedQuery || '')
            setActiveModel(cachedResult.model || selectedModel || '')
            setIsLoading(false)
            setIsAiLoading(false)
            setIsTransitioning(false)
            setIsOptimizing(false)

            const updatedSearches = addToRecentSearches(normalizedQuery, recentSearchesRef.current)
            setRecentSearches(updatedSearches)
            return
          }
        }

        let fetchedWebResults: SearchResult[] = []
        let fetchedLocalResults: LocalDocResult[] = []
        let resolvedOptimizedQuery = normalizedQuery
        let searchConfigError = ''

        const webPromise =
          searchScope === 'web' || searchScope === 'both'
            ? fetch('/api/searxng', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                  query: normalizedQuery,
                  optimize: optimizeQuery,
                  model: selectedModel || undefined,
                }),
                signal: searchController.signal,
              }).then(async (res) => {
                const data = await res.json().catch(() => ({}))
                if (!res.ok) {
                  if (res.status === 503 && data?.error) {
                    searchConfigError = data.error
                    return { results: [], optimizedQuery: normalizedQuery }
                  }
                  throw new Error(data?.error || `Search API request failed with status: ${res.status}`)
                }
                return data as { results?: SearchResult[]; optimizedQuery?: string }
              })
            : Promise.resolve({ results: [] as SearchResult[], optimizedQuery: normalizedQuery })

        const docsPromise =
          searchScope === 'docs' || searchScope === 'both'
            ? fetch('/api/docs/search', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ query: normalizedQuery, topK: 6 }),
                signal: searchController.signal,
              })
                .then(async (res) => {
                  if (!res.ok) return { results: [] as LocalDocResult[] }
                  return (await res.json()) as { results?: LocalDocResult[] }
                })
                .catch(() => ({ results: [] as LocalDocResult[] }))
            : Promise.resolve({ results: [] as LocalDocResult[] })

        const [webData, docsData] = await Promise.all([webPromise, docsPromise])

        if (searchController.signal.aborted) return

        fetchedWebResults = webData.results || []
        fetchedLocalResults = docsData.results || []
        resolvedOptimizedQuery = webData.optimizedQuery || normalizedQuery

        setSearchResults(fetchedWebResults)
        setLocalResults(fetchedLocalResults)
        setOptimizedQuery(
          optimizeQuery && resolvedOptimizedQuery.toLowerCase() !== normalizedQuery.toLowerCase()
            ? resolvedOptimizedQuery
            : ''
        )

        const updatedSearches = addToRecentSearches(normalizedQuery, recentSearchesRef.current)
        setRecentSearches(updatedSearches)

        setIsLoading(false)
        setIsOptimizing(false)
        setIsTransitioning(false)

        if (searchConfigError && searchScope === 'web') {
          setAiResponse(searchConfigError)
          setIsAiLoading(false)
          return
        }

        // Trigger AI synthesis
        const constructedAiPrompt = buildAiSynthesisPrompt(
          normalizedQuery,
          fetchedWebResults,
          fetchedLocalResults,
          searchScope
        )

        try {
          const aiApiResponse = await fetch('/api/ollama', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              prompt: constructedAiPrompt,
              model: selectedModel || undefined,
            }),
            signal: aiController.signal,
          })

          if (aiApiResponse.ok) {
            const aiData = await aiApiResponse.json()
            if (aiData.response && !aiController.signal.aborted) {
              const cleanedResponse = cleanResponse(aiData.response)
              const usedModel = aiData.model || selectedModel || ''
              setAiResponse(cleanedResponse)
              setActiveModel(usedModel)
              cacheResults(
                normalizedQuery,
                fetchedWebResults,
                cleanedResponse,
                optimizeQuery && resolvedOptimizedQuery !== normalizedQuery ? resolvedOptimizedQuery : '',
                { ...cacheOpts, model: usedModel || cacheOpts.model },
                fetchedLocalResults
              )
            } else if (aiData.error && !aiController.signal.aborted) {
              setAiResponse(aiData.error)
            }
          } else if (aiApiResponse.status === 503) {
            try {
              const errorData = await aiApiResponse.json()
              if (errorData.error && !aiController.signal.aborted) {
                setAiResponse(errorData.error)
              } else if (!aiController.signal.aborted) {
                setAiResponse(
                  'AI assistant is currently unavailable. Please check that your LLM server is running and accessible.'
                )
              }
            } catch {
              if (!aiController.signal.aborted) {
                setAiResponse(
                  'AI assistant is currently unavailable. Please check that your LLM server is running and accessible.'
                )
              }
            }
          } else {
            throw new Error(`AI request failed with status: ${aiApiResponse.status}`)
          }
        } catch (error) {
          if (aiController.signal.aborted) return
          console.error('Error in AI request:', error)
          setAiResponse(
            'AI assistant is currently unavailable. This might be due to network issues or server timeout.'
          )
        } finally {
          if (!aiController.signal.aborted) {
            setIsAiLoading(false)
          }
        }
      } catch (error) {
        if (searchController.signal.aborted) return
        console.error('Search error:', error)
        setIsLoading(false)
        setIsAiLoading(false)
        setIsOptimizing(false)
        setIsTransitioning(false)
      } finally {
        if (searchController.signal.aborted) {
          setIsLoading(false)
          setIsAiLoading(false)
          setIsOptimizing(false)
          setIsTransitioning(false)
        }
      }
    },
    [selectedModel, optimizeQuery, searchScope]
  )

  // Sync with URL query changes (handles initial load, subsequent Form searches, and browser Back/Forward!)
  useEffect(() => {
    const normalizedInitial =
      typeof initialQuery === 'string'
        ? initialQuery.trim()
        : Array.isArray(initialQuery)
          ? (initialQuery[0] || '').trim()
          : ''

    if (normalizedInitial) {
      const signature = `${normalizedInitial}|${searchScope}`
      if (lastExecutedSignatureRef.current !== signature) {
        lastExecutedSignatureRef.current = signature
        handleSearch(normalizedInitial, { isInitialLoad: true })
      }
    } else if (lastExecutedSignatureRef.current !== '' || hasSearched) {
      lastExecutedSignatureRef.current = ''
      searchAbortController.current?.abort()
      aiAbortController.current?.abort()
      setQuery('')
      setSearchResults([])
      setLocalResults([])
      setAiResponse('')
      setHasSearched(false)
      setOptimizedQuery('')
      setIsLoading(false)
      setIsAiLoading(false)
      setIsOptimizing(false)
      setIsTransitioning(false)
    }
  }, [initialQuery, searchScope, hasSearched, handleSearch])

  const retryAi = useCallback(async () => {
    if (!query) return

    setAiResponse('')
    setIsAiLoading(true)

    aiAbortController.current?.abort()
    const controller = new AbortController()
    aiAbortController.current = controller

    deduplicateRequest(`ai-${query}-${selectedModel}`, async () => {
      try {
        const prompt = buildAiSynthesisPrompt(query, searchResults, localResults, searchScope)
        const response = await fetch('/api/ollama', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ prompt, model: selectedModel || undefined }),
          signal: controller.signal,
        })

        if (response.ok) {
          const data = await response.json()
          if (data.response && !controller.signal.aborted) {
            const cleanedResponse = cleanResponse(data.response)
            const usedModel = data.model || selectedModel || ''
            setAiResponse(cleanedResponse)
            setActiveModel(usedModel)
            cacheResults(
              query,
              searchResults,
              cleanedResponse,
              optimizedQuery,
              { model: usedModel || undefined, optimize: optimizeQuery, scope: searchScope },
              localResults
            )
          } else if (data.error && !controller.signal.aborted) {
            setAiResponse(data.error)
          }
        } else if (response.status === 503) {
          try {
            const data = await response.json()
            if (!controller.signal.aborted) {
              setAiResponse(
                data.error ||
                  'AI assistant is currently unavailable. Please check that your LLM server is running and accessible.'
              )
            }
          } catch {
            if (!controller.signal.aborted) {
              setAiResponse(
                'AI assistant is currently unavailable. Please check that your LLM server is running and accessible.'
              )
            }
          }
        } else {
          throw new Error(`AI request failed with status: ${response.status}`)
        }
      } catch (error) {
        if (controller.signal.aborted) return
        console.error('Error in AI request:', error)
        setAiResponse(
          'AI assistant is currently unavailable. This might be due to network issues or server timeout.'
        )
      } finally {
        if (!controller.signal.aborted) {
          setIsAiLoading(false)
        }
      }
    })
  }, [query, searchResults, localResults, optimizedQuery, selectedModel, optimizeQuery, searchScope])

  // Clear expired cache entries once on mount
  useEffect(() => {
    clearExpiredCache()
  }, [])

  const handleRecentSearchClick = useCallback(
    (searchQuery: string) => {
      const searchUrl = `/?q=${encodeURIComponent(searchQuery)}`
      router.push(searchUrl, { scroll: false })
    },
    [router]
  )

  const handleRemoveRecentSearch = useCallback((queryToRemove: string) => {
    const updatedSearches = removeRecentSearch(queryToRemove, recentSearchesRef.current)
    setRecentSearches(updatedSearches)
  }, [])

  const handleClearRecentSearches = useCallback(() => {
    const cleared = clearRecentSearches()
    setRecentSearches(cleared)
  }, [])

  return {
    query,
    optimizedQuery,
    activeModel,
    isLoading,
    isOptimizing,
    isTransitioning,
    isAiLoading,
    aiResponse,
    searchResults,
    localResults,
    recentSearches: isHydrated ? recentSearches : [],
    isInitialized: isHydrated,
    hasSearched,
    setQuery,
    handleSearch,
    handleRecentSearchClick,
    handleRemoveRecentSearch,
    handleClearRecentSearches,
    retryAi,
  }
}
