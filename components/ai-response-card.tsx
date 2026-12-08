'use client'

import { useEffect, useRef, useState } from 'react'
import dynamic from 'next/dynamic'
import { AlertTriangle, BookmarkPlus, Check, Copy, Download, Loader2, RefreshCw, Sparkles } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { SmoothHeight } from '@/components/ui/smooth-height'

function ResponseSkeleton({ stageLabel }: { stageLabel: string }) {
  return (
    <div className="space-y-4 py-1">
      <div className="flex items-center gap-2.5 text-primary">
        <Loader2 className="h-4 w-4 animate-spin shrink-0" />
        <span className="text-sm font-medium">{stageLabel}</span>
      </div>

      <div className="space-y-2.5">
        <div className="h-4 w-2/5 rounded bg-muted shimmer" />
        <div className="h-3.5 w-full rounded bg-muted/85 shimmer" />
        <div className="h-3.5 w-11/12 rounded bg-muted/85 shimmer" />
        <div className="h-3.5 w-4/5 rounded bg-muted/85 shimmer" />
      </div>

      <div className="rounded-md border bg-muted/35 p-4 space-y-2">
        <div className="h-3 w-1/2 rounded bg-muted-foreground/20 shimmer" />
        <div className="h-3 w-5/6 rounded bg-muted-foreground/15 shimmer" />
        <div className="h-3 w-2/3 rounded bg-muted-foreground/15 shimmer" />
      </div>
    </div>
  )
}

const MarkdownRenderer = dynamic(
  () => import('@/lib/markdown-renderer').then((module) => module.MarkdownRenderer),
  {
    loading: () => <ResponseSkeleton stageLabel="Formatting response..." />,
  }
)

interface AIResponseCardProps {
  query?: string
  response: string
  model?: string
  isError?: boolean
  isAiLoading?: boolean
  isOptimizing?: boolean
  optimizedQuery?: string
  memoryEnabled?: boolean
  sourceUrls?: string[]
  onRegenerate?: () => void
}

export default function AIResponseCard({
  query = '',
  response,
  model,
  isError = false,
  isAiLoading = false,
  isOptimizing = false,
  optimizedQuery,
  memoryEnabled = false,
  sourceUrls = [],
  onRegenerate,
}: AIResponseCardProps) {
  const [copiedToClipboard, setCopiedToClipboard] = useState(false)
  const [isSavingMemory, setIsSavingMemory] = useState(false)
  const [savedToMemory, setSavedToMemory] = useState(false)
  const [justArrived, setJustArrived] = useState(false)
  const prevBusyRef = useRef(isAiLoading || isOptimizing)

  const isBusy = isOptimizing || isAiLoading || !response

  // Preload MarkdownRenderer chunk while AI is generating so there is zero flash on arrival
  useEffect(() => {
    void import('@/lib/markdown-renderer')
  }, [])

  // Reset saved state when a new response arrives
  useEffect(() => {
    setSavedToMemory(false)
  }, [response])

  // Trigger a subtle completion pulse when transitioning from loading -> ready
  useEffect(() => {
    const wasBusy = prevBusyRef.current
    prevBusyRef.current = isBusy

    if (wasBusy && !isBusy && response && !isError) {
      setJustArrived(true)
      const timer = setTimeout(() => setJustArrived(false), 900)
      return () => clearTimeout(timer)
    }
  }, [isBusy, response, isError])

  const copyToClipboard = async () => {
    try {
      await navigator.clipboard.writeText(response)
      setCopiedToClipboard(true)
      setTimeout(() => setCopiedToClipboard(false), 2000)
    } catch (err) {
      console.error('Failed to copy to clipboard:', err)
    }
  }

  const downloadAsPDF = async () => {
    try {
      const { generateMarkdownPDF } = await import('@/lib/pdf-generator')
      await generateMarkdownPDF(response, {
        headerText: 'Cognito AI Search - Analysis Report',
        includeTimestamp: true,
      })
    } catch (err) {
      console.error('Failed to generate PDF:', err)
    }
  }

  const saveToMemory = async () => {
    setIsSavingMemory(true)
    try {
      const res = await fetch('/api/memory', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          query: query || optimizedQuery || 'Cognito AI Search Summary',
          optimizedQuery: optimizedQuery || undefined,
          content: response,
          type: 'summary',
          model: model || undefined,
          urls: sourceUrls.slice(0, 10),
        }),
      })
      const data = await res.json()
      if (!res.ok || !data.saved) {
        throw new Error(data.error || 'Failed to save to memory')
      }
      setSavedToMemory(true)
      toast.success(`Saved to ${data.provider}`)
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Failed to save to memory')
    } finally {
      setIsSavingMemory(false)
    }
  }

  const showOptimizedBadge = Boolean(
    optimizedQuery && query && optimizedQuery.trim().toLowerCase() !== query.trim().toLowerCase()
  )

  const stageLabel = isOptimizing
    ? 'Optimizing your search query...'
    : model
      ? `Synthesizing answer with ${model}...`
      : 'Synthesizing insights...'

  return (
    <div
      className={`relative overflow-hidden rounded-md border bg-card transition-colors duration-300 ${
        justArrived ? 'ai-card-arrived' : ''
      }`}
    >
      {/* Top progress beam while busy */}
      <div
        aria-hidden="true"
        className={`h-0.5 w-full transition-opacity duration-300 ${
          isBusy ? 'ai-progress-beam opacity-100' : 'opacity-0'
        }`}
      />

      <div className="p-4 sm:p-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <h2 className="text-lg font-semibold text-foreground">AI Response</h2>
            {isBusy && (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-primary/25 bg-primary/10 px-2 py-0.5 text-[11px] font-medium text-primary">
                <span className="h-1.5 w-1.5 rounded-full bg-primary motion-safe:animate-pulse" />
                {isOptimizing ? 'Optimizing' : 'Generating'}
              </span>
            )}
          </div>
          <div className="flex items-center gap-2">
            <div className="max-w-[220px] truncate whitespace-nowrap rounded border bg-muted px-2 py-1 text-xs font-medium text-muted-foreground sm:px-3">
              {model || 'Local AI'}
            </div>
          </div>
        </div>

        {showOptimizedBadge && (
          <div className="mb-4 flex items-center gap-2 rounded border bg-muted/60 px-3 py-1.5 text-xs text-muted-foreground">
            <Sparkles className="h-3.5 w-3.5 shrink-0 text-primary" />
            <span className="truncate">
              Searched as: <strong className="font-medium text-foreground">{optimizedQuery}</strong>
            </span>
          </div>
        )}

        <SmoothHeight durationMs={440}>
          {isBusy ? (
            <ResponseSkeleton stageLabel={stageLabel} />
          ) : isError ? (
            <div className="ai-response-reveal rounded-md border border-destructive/30 bg-destructive/10 p-4 sm:p-6">
              <div className="flex items-center gap-3 mb-3">
                <AlertTriangle className="h-5 w-5 text-destructive" />
                <p className="text-destructive font-medium">Error generating response</p>
              </div>
              <p className="text-muted-foreground">
                {response || 'Please try again or refine your search query.'}
              </p>
            </div>
          ) : (
            <div className="ai-response-reveal">
              <MarkdownRenderer content={response} />

              {response.length > 50 && (
                <div className="flex flex-wrap justify-end gap-2 pt-6">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={copyToClipboard}
                    className="border-primary/30 text-primary transition-colors hover:border-primary/50 hover:text-primary/80"
                  >
                    {copiedToClipboard ? (
                      <>
                        <Check className="h-3 w-3 mr-2" />
                        Copied!
                      </>
                    ) : (
                      <>
                        <Copy className="h-3 w-3 mr-2" />
                        Copy
                      </>
                    )}
                  </Button>

                  <Button
                    variant="outline"
                    size="sm"
                    onClick={downloadAsPDF}
                    className="border-primary/30 text-primary transition-colors hover:border-primary/50 hover:text-primary/80"
                  >
                    <Download className="h-3 w-3 mr-2" />
                    Download PDF
                  </Button>

                  {memoryEnabled && (
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={isSavingMemory || savedToMemory}
                      onClick={saveToMemory}
                      className="border-primary/30 text-primary transition-colors hover:border-primary/50 hover:text-primary/80"
                    >
                      {isSavingMemory ? (
                        <Loader2 className="h-3 w-3 mr-2 animate-spin" />
                      ) : savedToMemory ? (
                        <Check className="h-3 w-3 mr-2" />
                      ) : (
                        <BookmarkPlus className="h-3 w-3 mr-2" />
                      )}
                      {savedToMemory ? 'Saved' : 'Save to Memory'}
                    </Button>
                  )}
                </div>
              )}
            </div>
          )}

          {!isBusy && onRegenerate && (isError || !response || response.length < 50) && (
            <div className="pt-6 flex justify-end">
              <Button
                variant="outline"
                size="sm"
                onClick={onRegenerate}
                className="border-primary/30 text-primary transition-colors hover:border-primary/50 hover:text-primary/80"
              >
                <RefreshCw className="h-3 w-3 mr-2" />
                Regenerate
              </Button>
            </div>
          )}
        </SmoothHeight>
      </div>
    </div>
  )
}
