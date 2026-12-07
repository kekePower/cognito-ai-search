"use client"

import AIResponseCard from "@/components/ai-response-card"
import SearchResults from "@/components/search-results"
import { SearchResult } from "@/lib/api/types"
import { Bot, Globe, Loader2 } from 'lucide-react'

interface SearchResultsContainerProps {
  searchResults: SearchResult[];
  aiResponse: string;
  isAiLoading: boolean;
  isOptimizing?: boolean; // Added
  optimizedQuery?: string; // Added
  onRetryAi?: () => void;
}

export function SearchResultsContainer({
  searchResults,
  aiResponse,
  isAiLoading,
  isOptimizing, // Added
  optimizedQuery, // Added
  onRetryAi,
}: SearchResultsContainerProps) {
  // Detect if the AI response is an error message (excluding configuration errors which are handled above)
  const isAiError = Boolean(aiResponse && (
    aiResponse.includes("AI assistant is currently unavailable") ||
    aiResponse.includes("network issues") ||
    aiResponse.includes("server timeout") ||
    aiResponse.includes("Error generating") ||
    aiResponse.includes("failed to fetch") ||
    aiResponse.includes("connection refused") ||
    aiResponse.includes("timeout")
  ) && !(
    aiResponse.includes("configuration is incomplete") ||
    aiResponse.includes("environment setup")
  ))

  return (
    <div className="space-y-8">
      <div className="surface-panel rounded-md p-4 sm:p-6">
        <div className="flex items-center gap-3 mb-6">
          <div className="rounded-md border bg-muted p-2">
            <Bot className="h-6 w-6 text-primary" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-xl font-semibold text-foreground">
                AI Analysis
              </h3>
            </div>
            <p className="text-sm text-muted-foreground">Local summary and context</p>
          </div>
        </div>
        
        <div>
          {aiResponse ? (
            <div className="motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-top-2 motion-safe:duration-220">
              <AIResponseCard 
                response={aiResponse} 
                isAiLoading={isAiLoading} // Prop renamed in AIResponseCard
                isOptimizing={isOptimizing} // Pass down
                optimizedQuery={optimizedQuery} // Pass down
                isError={isAiError}
                onRegenerate={isAiError ? onRetryAi : undefined}
              />
            </div>
          ) : isAiLoading ? (
            <div className="relative rounded-md border bg-muted p-6">
              <div className="flex items-center justify-center gap-3 text-primary">
                <Loader2 className="h-5 w-5 animate-spin" />
                <span className="text-sm font-medium">Generating insights...</span>
              </div>
            </div>
          ) : null}
        </div>
      </div>
      
      {searchResults.length > 0 && (
        <div className="surface-panel rounded-md p-4 sm:p-6">
          <div className="flex items-center gap-3 mb-6">
            <div className="rounded-md border bg-muted p-2">
              <Globe className="h-6 w-6 text-primary" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-xl font-semibold text-foreground">
                  Web Results
                </h3>
              </div>
              <p className="text-sm text-muted-foreground">Results from SearXNG</p>
            </div>
          </div>
          
          <div className="motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-top-2 motion-safe:duration-220 overflow-visible">
            <SearchResults results={searchResults} />
          </div>
        </div>
      )}
    </div>
  )
}
