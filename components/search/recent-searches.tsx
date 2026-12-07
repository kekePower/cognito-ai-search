"use client"

import { Clock, RefreshCw, X } from "lucide-react"
import { Button } from "@/components/ui/button"

export interface RecentSearch {
  query: string
  timestamp: number
}

interface RecentSearchesProps {
  searches: RecentSearch[]
  onSearchClick: (query: string) => void
  onRemoveSearch: (index: number) => void
  onClearSearches: () => void
}

export function RecentSearches({
  searches,
  onSearchClick,
  onRemoveSearch,
  onClearSearches
}: RecentSearchesProps) {
  if (searches.length === 0) return null
  
  return (
    <div className="rounded-md border bg-card">
      <div className="flex items-center border-b bg-muted/40 p-4">
        <Clock className="h-5 w-5 mr-2 text-muted-foreground" />
        <h3 className="font-medium text-foreground">Recent Searches</h3>
      </div>
      
      <div className="p-4 relative">
        <div className="flex flex-wrap gap-3 mb-3">
          {searches.map((search, index) => (
            <div key={index} className="flex items-center rounded-md border bg-background text-sm text-body transition-colors hover:border-primary/45 hover:bg-muted hover:text-primary">
              <button
                className="px-4 py-2 text-left"
                onClick={() => onSearchClick(search.query)}
              >
                <span>{search.query}</span>
              </button>
              <button
                onClick={() => onRemoveSearch(index)}
                className="mr-2 rounded p-1 transition-colors hover:bg-background"
                aria-label={`Remove ${search.query} from recent searches`}
              >
                <X className="h-3 w-3 text-muted-foreground" />
              </button>
            </div>
          ))}
        </div>
        
        <div className="relative group">
          <Button 
            variant="ghost" 
            size="sm" 
            className="text-xs text-muted-foreground transition-colors hover:bg-muted/50 hover:text-foreground"
            onClick={onClearSearches}
          >
            <RefreshCw className="mr-1.5 h-3.5 w-3.5" />
            Clear all recent searches
          </Button>

          <div className="pointer-events-none absolute bottom-full left-1/2 z-50 mb-2 -translate-x-1/2 whitespace-nowrap rounded-md border bg-card px-3 py-2 opacity-0 shadow-sm transition-opacity duration-200 group-hover:opacity-100">
            <div className="text-xs font-medium text-foreground">
              Remove all search history
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
