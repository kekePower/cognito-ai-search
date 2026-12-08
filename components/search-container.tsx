'use client'

import { useState, useEffect, useRef, useCallback } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import Form from 'next/form'
import Link from 'next/link'
import { AlertTriangle, Bot, Clock, Globe, Loader2, Search, X } from 'lucide-react'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { SearchButton } from '@/components/search-button'
import { SearchResultsContainer } from '@/components/search/search-results-container'
import { SearchControls } from '@/components/search/search-controls'
import { LocalDocsSheet } from '@/components/search/local-docs-sheet'
import { SearchSuggestions } from '@/modules/suggestions'
import { useSearch } from '@/hooks/use-search'
import { EmptyState } from './ui/empty-state'
import type { AppCapabilities, SearchScope } from '@/lib/api/types'

const STORAGE_MODEL_KEY = 'cognito_selected_model'
const STORAGE_OPTIMIZE_KEY = 'cognito_optimize_query'
const STORAGE_SCOPE_KEY = 'cognito_search_scope'

export default function SearchContainer() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const initialQuery = searchParams.get('q') || ''

  const inputRef = useRef<HTMLInputElement>(null)
  const [inputValue, setInputValue] = useState(initialQuery)
  const [capabilities, setCapabilities] = useState<AppCapabilities | null>(null)
  const [isLoadingModels, setIsLoadingModels] = useState(true)
  const [selectedModel, setSelectedModel] = useState('')
  const [optimizeQuery, setOptimizeQuery] = useState(true)
  const [searchScope, setSearchScope] = useState<SearchScope>('web')
  const [docsSheetOpen, setDocsSheetOpen] = useState(false)

  // Hydrate persisted user preferences on mount
  useEffect(() => {
    try {
      const savedModel = localStorage.getItem(STORAGE_MODEL_KEY)
      if (savedModel) setSelectedModel(savedModel)

      const savedOptimize = localStorage.getItem(STORAGE_OPTIMIZE_KEY)
      if (savedOptimize !== null) setOptimizeQuery(savedOptimize !== 'false')

      const savedScope = localStorage.getItem(STORAGE_SCOPE_KEY)
      if (savedScope === 'web' || savedScope === 'docs' || savedScope === 'both') {
        setSearchScope(savedScope)
      }
    } catch {
      // ignore storage errors
    }
  }, [])

  const fetchCapabilities = useCallback(async () => {
    setIsLoadingModels(true)
    try {
      const res = await fetch('/api/models', { cache: 'no-store' })
      if (res.ok) {
        const data = (await res.json()) as AppCapabilities
        setCapabilities(data)
        setSelectedModel((prev) => {
          if (prev) return prev
          return data.defaultModel || data.models[0]?.id || ''
        })
        if (!data.features.ragEnabled) {
          setSearchScope('web')
        }
      }
    } catch (err) {
      console.warn('Failed to fetch model capabilities:', err)
    } finally {
      setIsLoadingModels(false)
    }
  }, [])

  useEffect(() => {
    fetchCapabilities()
  }, [fetchCapabilities])

  const handleModelChange = (model: string) => {
    setSelectedModel(model)
    try {
      localStorage.setItem(STORAGE_MODEL_KEY, model)
    } catch {
      // ignore
    }
  }

  const handleOptimizeQueryChange = (enabled: boolean) => {
    setOptimizeQuery(enabled)
    try {
      localStorage.setItem(STORAGE_OPTIMIZE_KEY, String(enabled))
    } catch {
      // ignore
    }
  }

  const handleSearchScopeChange = (scope: SearchScope) => {
    setSearchScope(scope)
    try {
      localStorage.setItem(STORAGE_SCOPE_KEY, scope)
    } catch {
      // ignore
    }
  }

  const {
    query,
    isLoading,
    isOptimizing,
    isTransitioning,
    isAiLoading,
    aiResponse,
    searchResults,
    localResults,
    optimizedQuery,
    activeModel,
    recentSearches,
    hasSearched,
    handleSearch,
    handleRecentSearchClick,
    handleRemoveRecentSearch,
    handleClearRecentSearches,
    retryAi,
  } = useSearch({
    initialQuery,
    selectedModel,
    optimizeQuery,
    searchScope,
  })

  useEffect(() => {
    setInputValue(initialQuery)
  }, [initialQuery])

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setInputValue(e.target.value)
  }

  // Handle submitting the exact same query again (Next.js Form skips navigation when URL is unchanged)
  const handleFormSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    const trimmed = inputValue.trim()
    if (!trimmed) {
      e.preventDefault()
      return
    }
    if (trimmed === initialQuery.trim()) {
      e.preventDefault()
      handleSearch(trimmed, { bypassCache: true })
    }
  }

  const handleSuggestionClick = (suggestion: string) => {
    const searchUrl = `/?q=${encodeURIComponent(suggestion)}`
    router.push(searchUrl, { scroll: false })
  }

  const isConfigError = Boolean(
    aiResponse &&
      (aiResponse.includes('configuration is incomplete') ||
        aiResponse.includes('environment setup'))
  )

  const hasAnyResults = searchResults.length > 0 || localResults.length > 0
  const showNoResults =
    hasSearched && !isLoading && !isOptimizing && !hasAnyResults && !aiResponse && query && !isConfigError
  const showResults =
    hasSearched && !isOptimizing && (hasAnyResults || (Boolean(aiResponse) && !isConfigError))

  return (
    <div className="relative">
      <div className="container mx-auto px-4 pt-8 pb-12 text-foreground">
        <div className="w-full max-w-6xl mx-auto">
          <div
            className={`surface-panel relative overflow-hidden rounded-md ${
              showResults ? 'p-4 mb-6' : 'p-4 sm:p-6 md:p-8 mb-8'
            }`}
          >
            <div
              className={`text-center transition-[margin] duration-300 ${
                showResults ? 'mb-4' : 'mb-8'
              }`}
            >
              <Button
                onClick={() => router.push('/', { scroll: false })}
                variant="ghost"
                className={`mx-auto flex h-auto max-w-full items-center justify-center gap-3 whitespace-normal rounded-md px-2 py-2 text-foreground hover:bg-muted ${
                  showResults ? 'mb-3' : 'mb-6'
                }`}
              >
                <div className="flex items-center gap-3">
                  <Search
                    className={`text-primary ${showResults ? 'sm:size-8' : 'sm:size-10'}`}
                  />
                </div>
                <h1
                  className={`font-semibold tracking-tight text-foreground transition-[font-size] duration-300 ${
                    showResults ? 'text-2xl sm:text-3xl' : 'text-2xl sm:text-4xl md:text-5xl'
                  }`}
                >
                  Cognito AI Search
                </h1>
              </Button>
              {!showResults && (
                <p className="mx-auto max-w-2xl text-base leading-7 text-muted-foreground md:text-lg">
                  Private web search with local AI summaries. Ask directly, keep the workflow on your own infrastructure.
                </p>
              )}
            </div>

            <div
              className={`mx-auto transition-[max-width,margin] duration-300 ${
                showResults ? 'max-w-3xl mb-4' : 'max-w-4xl mb-8'
              }`}
            >
              <Form action="/" onSubmit={handleFormSubmit} className="relative group">
                <div className="relative">
                  <div className="relative flex items-center justify-between gap-2 rounded-md border bg-card p-2 focus-within:border-primary focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-primary sm:p-3">
                    <div className="pointer-events-none absolute inset-y-0 left-0 z-10 flex w-10 items-center justify-center sm:w-14">
                      <Search className="size-5 text-muted-foreground sm:size-6" />
                    </div>

                    <Input
                      ref={inputRef}
                      name="q"
                      type="search"
                      value={inputValue}
                      onChange={handleInputChange}
                      placeholder={
                        searchScope === 'docs'
                          ? 'Search your local documents...'
                          : 'Search privately...'
                      }
                      className="min-w-0 flex-1 border-none bg-transparent py-3 pl-8 pr-1 text-base shadow-none focus-visible:ring-0 focus-visible:ring-offset-0 sm:pl-12 sm:pr-4 sm:text-lg"
                      aria-label="Search query"
                    />

                    <SearchButton
                      type="submit"
                      isLoading={isLoading || isTransitioning}
                      query={inputValue}
                    />
                  </div>
                </div>
              </Form>

              <SearchControls
                models={capabilities?.models || []}
                selectedModel={selectedModel}
                onModelChange={handleModelChange}
                onRefreshModels={fetchCapabilities}
                isLoadingModels={isLoadingModels}
                isOffline={capabilities?.offline}
                provider={capabilities?.provider}
                optimizeQuery={optimizeQuery}
                onOptimizeQueryChange={handleOptimizeQueryChange}
                searchScope={searchScope}
                onSearchScopeChange={handleSearchScopeChange}
                features={capabilities?.features}
                onOpenDocsSheet={() => setDocsSheetOpen(true)}
              />

              {isConfigError && (
                <div className="mt-4 rounded-md border border-destructive/35 bg-destructive/10 p-4">
                  <div className="flex items-center gap-3 text-destructive">
                    <AlertTriangle className="h-5 w-5 flex-shrink-0" />
                    <div className="text-sm">
                      <div className="font-medium">Configuration Issue</div>
                      <div className="mt-1 text-destructive/80">
                        Missing API endpoints. Please check your environment setup.
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {!showResults && !isOptimizing && (
              <div
                className={`max-w-6xl mx-auto mt-10 mb-4 transition-all duration-500 ${
                  isLoading
                    ? 'opacity-0 transform translate-y-4'
                    : 'opacity-100 transform translate-y-0'
                }`}
              >
                <SearchSuggestions onSuggestionClick={handleSuggestionClick} />
              </div>
            )}

            {isLoading && (
              <div
                className={`rounded-md border bg-muted p-8 text-center transition-all duration-500 ${
                  isLoading
                    ? 'opacity-100 transform translate-y-0 motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-bottom-4 motion-safe:duration-220'
                    : 'opacity-0 transform translate-y-4'
                }`}
              >
                <div className="flex items-center justify-center gap-3 text-primary">
                  <Loader2 className="h-6 w-6 animate-spin" />
                  <span className="text-lg font-medium">
                    {isOptimizing
                      ? 'Optimizing the search query'
                      : searchScope === 'docs'
                        ? 'Searching local documents'
                        : 'Searching...'}
                  </span>
                </div>
              </div>
            )}
          </div>

          <div className="mt-8 w-full">
            {recentSearches.length > 0 && !hasSearched && !showResults && (
              <div
                className={`surface-panel rounded-md p-6 mb-8 transition-all duration-500 ${
                  isLoading
                    ? 'opacity-0 transform translate-y-4'
                    : 'opacity-100 transform translate-y-0 motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-bottom-4 motion-safe:duration-220'
                }`}
              >
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-xl font-semibold text-foreground flex items-center gap-2">
                    <Clock className="h-5 w-5 text-primary" />
                    Recent Searches
                  </h3>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={handleClearRecentSearches}
                    className="text-muted-foreground hover:text-primary transition-colors duration-200"
                  >
                    Clear all
                  </Button>
                </div>
                <div className="space-y-2">
                  {recentSearches.slice(0, 5).map((search) => (
                    <div key={search.query} className="relative group">
                      <Button
                        onClick={() => handleRecentSearchClick(search.query)}
                        variant="ghost"
                        className="relative w-full justify-start rounded-md border bg-transparent p-3 text-left text-foreground transition-colors hover:border-primary/45 hover:bg-muted"
                      >
                        <span className="block text-left">{search.query}</span>
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => handleRemoveRecentSearch(search.query)}
                        className="absolute right-2 top-1/2 -translate-y-1/2 h-8 w-8 p-0 opacity-0 group-hover:opacity-100 transition-opacity z-20"
                      >
                        <X className="h-4 w-4" />
                      </Button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {!hasSearched && !showResults && (
              <div className="mt-8 w-full">
                <div className="grid gap-4 sm:grid-cols-2">
                  <Link href="/how-it-works" passHref>
                    <div className="h-full rounded-md border bg-card transition-colors hover:border-primary/50 hover:bg-muted/35">
                      <div className="p-6 flex items-center space-x-4">
                        <Globe className="h-10 w-10 text-primary" />
                        <div>
                          <h4 className="font-semibold text-foreground">Private Web Search</h4>
                          <p className="text-sm text-muted-foreground">
                            Powered by SearXNG, searches stay anonymous and avoid advertising profiles while pulling from multiple engines.
                          </p>
                        </div>
                      </div>
                    </div>
                  </Link>

                  <Link href="/documentation" passHref>
                    <div className="h-full rounded-md border bg-card transition-colors hover:border-primary/50 hover:bg-muted/35">
                      <div className="p-6 flex items-center space-x-4">
                        <Bot className="h-10 w-10 text-primary" />
                        <div>
                          <h4 className="font-semibold text-foreground">Local AI Intelligence</h4>
                          <p className="text-sm text-muted-foreground">
                            Ollama and OpenAI-compatible servers handle summaries, follow-ups, deep analysis, and local document search on your hardware.
                          </p>
                        </div>
                      </div>
                    </div>
                  </Link>
                </div>
              </div>
            )}

            {showResults && (
              <div className="motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-bottom-6 motion-safe:duration-220 motion-safe:ease-out">
                <SearchResultsContainer
                  query={query}
                  searchResults={searchResults}
                  localResults={localResults}
                  aiResponse={aiResponse}
                  activeModel={activeModel}
                  selectedModel={selectedModel}
                  isAiLoading={isAiLoading}
                  isOptimizing={isOptimizing}
                  optimizedQuery={optimizedQuery}
                  memoryEnabled={Boolean(capabilities?.features?.memoryEnabled)}
                  onRetryAi={retryAi}
                />
              </div>
            )}

            {showNoResults && (
              <div
                className={`transition-all duration-700 ${
                  isLoading
                    ? 'opacity-0 transform translate-y-4'
                    : 'opacity-100 transform translate-y-0 motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-bottom-4 motion-safe:duration-220'
                }`}
              >
                <EmptyState
                  icon={<Search />}
                  title={`No results found for "${query}"`}
                  description="Try different keywords or check your search query"
                  size="md"
                />
              </div>
            )}
          </div>
        </div>
      </div>

      {capabilities?.features?.ragEnabled && (
        <LocalDocsSheet
          open={docsSheetOpen}
          onOpenChange={setDocsSheetOpen}
          onIndexUpdated={(docCount) => {
            setCapabilities((prev) =>
              prev
                ? {
                    ...prev,
                    features: { ...prev.features, ragDocumentCount: docCount },
                  }
                : prev
            )
          }}
        />
      )}
    </div>
  )
}
