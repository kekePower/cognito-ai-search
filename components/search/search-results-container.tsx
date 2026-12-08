'use client'

import { useEffect, useRef, useState } from 'react'
import { Bot, Globe } from 'lucide-react'
import { toast } from 'sonner'
import AIResponseCard from '@/components/ai-response-card'
import SearchResults from '@/components/search-results'
import { FollowUpThread } from '@/components/followup-thread'
import { DeepAnalysisPanel } from '@/components/deep-analysis-panel'
import { LocalDocsResults } from '@/components/search/local-docs-results'
import { SmoothHeight } from '@/components/ui/smooth-height'
import type {
  DeepAnalysisResponse,
  FollowUpTurn,
  LocalDocResult,
  SearchResult,
  SearchScope,
} from '@/lib/api/types'

interface SearchResultsContainerProps {
  query: string
  searchResults: SearchResult[]
  localResults?: LocalDocResult[]
  aiResponse: string
  activeModel?: string
  selectedModel?: string
  isWebLoading?: boolean
  isAiLoading: boolean
  isOptimizing?: boolean
  optimizedQuery?: string
  searchScope?: SearchScope
  memoryEnabled?: boolean
  onRetryAi?: () => void
}

function WebResultsSkeleton() {
  return (
    <div className="space-y-4">
      {[1, 2, 3].map((item) => (
        <div key={item} className="rounded-md border bg-card p-6 space-y-3">
          <div className="h-3 w-44 rounded bg-muted shimmer" />
          <div className="h-5 w-3/4 rounded bg-muted shimmer" />
          <div className="space-y-2">
            <div className="h-3.5 w-full rounded bg-muted/80 shimmer" />
            <div className="h-3.5 w-5/6 rounded bg-muted/80 shimmer" />
          </div>
        </div>
      ))}
    </div>
  )
}

export function SearchResultsContainer({
  query,
  searchResults,
  localResults = [],
  aiResponse,
  activeModel,
  selectedModel,
  isWebLoading = false,
  isAiLoading,
  isOptimizing = false,
  optimizedQuery,
  searchScope = 'web',
  memoryEnabled = false,
  onRetryAi,
}: SearchResultsContainerProps) {
  const [followUpTurns, setFollowUpTurns] = useState<FollowUpTurn[]>([])
  const [deepTarget, setDeepTarget] = useState<{ title: string; url: string } | null>(null)
  const [deepLoading, setDeepLoading] = useState(false)
  const [deepData, setDeepData] = useState<DeepAnalysisResponse | null>(null)
  const [deepError, setDeepError] = useState<string | null>(null)
  const deepPanelRef = useRef<HTMLDivElement>(null)

  // Reset follow-up thread and deep analysis whenever a new top-level query runs
  useEffect(() => {
    setFollowUpTurns([])
    setDeepTarget(null)
    setDeepLoading(false)
    setDeepData(null)
    setDeepError(null)
  }, [query])

  const isAiError = Boolean(
    aiResponse &&
      (aiResponse.includes('AI assistant is currently unavailable') ||
        aiResponse.includes('network issues') ||
        aiResponse.includes('server timeout') ||
        aiResponse.includes('Error generating') ||
        aiResponse.includes('failed to fetch') ||
        aiResponse.includes('connection refused') ||
        aiResponse.includes('timeout')) &&
      !(
        aiResponse.includes('configuration is incomplete') ||
        aiResponse.includes('environment setup')
      )
  )

  const handleDeepAnalyze = async (result: SearchResult) => {
    setDeepTarget({ title: result.title, url: result.url })
    setDeepLoading(true)
    setDeepData(null)
    setDeepError(null)

    setTimeout(() => {
      deepPanelRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
    }, 60)

    try {
      const res = await fetch('/api/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          query,
          existingAiResponse: isAiError ? undefined : aiResponse,
          result: {
            title: result.title,
            url: result.url,
            content: result.content,
          },
          model: selectedModel || undefined,
        }),
      })
      const json = await res.json()
      if (!res.ok || json.error) {
        throw new Error(json.error || `Deep analysis failed (${res.status})`)
      }
      setDeepData(json as DeepAnalysisResponse)
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Failed to analyze this result'
      setDeepError(message)
      toast.error(message)
    } finally {
      setDeepLoading(false)
    }
  }

  const showAiPanel = isOptimizing || isAiLoading || Boolean(aiResponse)
  const showFollowUp = !isOptimizing && !isAiLoading && Boolean(aiResponse) && !isAiError && aiResponse.length > 20
  const showWebSection = searchScope !== 'docs' && (isWebLoading || searchResults.length > 0)

  return (
    <div className="space-y-8">
      {showAiPanel && (
        <div className="surface-panel rounded-md p-4 sm:p-6">
          <div className="flex items-center gap-3 mb-6">
            <div className="rounded-md border bg-muted p-2">
              <Bot className="h-6 w-6 text-primary" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-xl font-semibold text-foreground">AI Analysis</h3>
              </div>
              <p className="text-sm text-muted-foreground">Local summary and context</p>
            </div>
          </div>

          {/* Persistent AIResponseCard shell: smoothly expands without unmounting/remounting */}
          <AIResponseCard
            query={query}
            response={aiResponse}
            model={activeModel || selectedModel}
            isAiLoading={isAiLoading}
            isOptimizing={isOptimizing}
            optimizedQuery={optimizedQuery}
            isError={isAiError}
            memoryEnabled={memoryEnabled}
            sourceUrls={searchResults.map((r) => r.url)}
            onRegenerate={isAiError ? onRetryAi : undefined}
          />

          <SmoothHeight transitionKey={showFollowUp ? `open:${followUpTurns.length}` : 'closed'} durationMs={360}>
            {showFollowUp && (
              <div className="followup-reveal">
                <FollowUpThread
                  originalQuery={query}
                  initialResponse={aiResponse}
                  webResults={searchResults}
                  localResults={localResults}
                  selectedModel={selectedModel || activeModel}
                  memoryEnabled={memoryEnabled}
                  turns={followUpTurns}
                  onTurnsChange={setFollowUpTurns}
                />
              </div>
            )}
          </SmoothHeight>
        </div>
      )}

      {deepTarget && (
        <div ref={deepPanelRef} className="ai-response-reveal">
          <DeepAnalysisPanel
            query={query}
            targetTitle={deepTarget.title}
            targetUrl={deepTarget.url}
            isLoading={deepLoading}
            data={deepData}
            error={deepError}
            memoryEnabled={memoryEnabled}
            onClose={() => {
              setDeepTarget(null)
              setDeepData(null)
              setDeepError(null)
            }}
          />
        </div>
      )}

      {localResults.length > 0 && (
        <div className="ai-response-reveal">
          <LocalDocsResults results={localResults} />
        </div>
      )}

      {showWebSection && (
        <div className="surface-panel rounded-md p-4 sm:p-6">
          <div className="flex items-center gap-3 mb-6">
            <div className="rounded-md border bg-muted p-2">
              <Globe className="h-6 w-6 text-primary" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-xl font-semibold text-foreground">Web Results</h3>
              </div>
              <p className="text-sm text-muted-foreground">
                {isWebLoading && searchResults.length === 0
                  ? 'Fetching private results from SearXNG...'
                  : 'Results from SearXNG'}
              </p>
            </div>
          </div>

          <SmoothHeight
            transitionKey={isWebLoading && searchResults.length === 0 ? 'loading' : `web:${searchResults.length}`}
            durationMs={380}
          >
            {isWebLoading && searchResults.length === 0 ? (
              <WebResultsSkeleton />
            ) : (
              <div className="ai-response-reveal overflow-visible">
                <SearchResults
                  results={searchResults}
                  query={query}
                  analyzingUrl={deepLoading ? deepTarget?.url || null : null}
                  activeAnalyzedUrl={deepTarget?.url || null}
                  onDeepAnalyze={handleDeepAnalyze}
                />
              </div>
            )}
          </SmoothHeight>
        </div>
      )}
    </div>
  )
}
