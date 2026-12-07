'use client'

import { useEffect, useState } from 'react'
import { Button } from '@/components/ui/button'
import { RotateCcw, Search } from 'lucide-react'
import { useSearchSuggestions } from '../hooks/use-search-suggestions'

export interface SearchSuggestionsProps {
  onSuggestionClick: (suggestion: string) => void
}

/**
 * SearchSuggestions Component
 * Displays a grid of search suggestions with refresh functionality.
 */
export function SearchSuggestions({ onSuggestionClick }: SearchSuggestionsProps) {
  const { suggestions, refreshSuggestions, isLoading } = useSearchSuggestions({ count: 6 })
  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    setMounted(true)
  }, [])

  if (!mounted) {
    // Show skeleton during hydration
    return (
      <div className="w-full">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold text-primary flex items-center gap-2">
            <Search className="h-5 w-5" />
            Search Ideas
          </h3>
          <Button
            variant="ghost"
            size="sm"
            disabled
            className="text-muted-foreground"
          >
            <RotateCcw className="h-4 w-4 mr-2" />
            Refresh
          </Button>
        </div>
        <div className="flex flex-wrap gap-4 max-w-5xl">
          {[...Array(6)].map((_, index) => (
            <div
              key={index}
              className="h-10 rounded-md border bg-muted flex-1 min-w-[200px] motion-safe:animate-subtle-pulse"
              style={{
                animationDelay: `${index * 0.3}s`
              }}
            />
          ))}
        </div>
      </div>
    )
  }

  return (
    <div className="w-full">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-semibold text-foreground flex items-center gap-2">
          <Search className="h-5 w-5 text-primary" />
          Search Ideas
        </h3>
        <Button
          variant="ghost"
          size="sm"
          onClick={refreshSuggestions}
          disabled={isLoading}
          className="border text-muted-foreground transition-colors hover:border-primary/45 hover:text-foreground disabled:opacity-50"
        >
          <RotateCcw className={`h-4 w-4 mr-2 ${isLoading ? 'animate-spin' : ''}`} />
          <span>Refresh</span>
        </Button>
      </div>
      <div className="flex flex-wrap gap-4 max-w-6xl justify-center">
        {isLoading ? (
          // Skeleton loading for suggestions
          [...Array(6)].map((_, index) => (
            <div
              key={index}
              className="h-10 rounded-md border bg-muted flex-1 min-w-[200px] motion-safe:animate-subtle-pulse"
              style={{
                animationDelay: `${index * 0.3}s`
              }}
            />
          ))
        ) : suggestions.length > 0 ? (
          suggestions.map((suggestion, index) => {
            return (
            <button
              key={index}
              onClick={() => onSuggestionClick(suggestion)}
              className="rounded-md border bg-card px-4 py-2.5 text-sm text-foreground transition-colors hover:border-primary/50 hover:bg-muted"
            >
              {suggestion}
            </button>
          )})
        ) : (
          <div className="rounded-md border bg-card p-4 text-muted-foreground text-sm">
            <Search className="h-4 w-4 inline mr-2" />
            Click refresh to load search ideas
          </div>
        )}
      </div>
    </div>
  )
}
