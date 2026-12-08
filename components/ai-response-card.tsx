import { AlertTriangle, BookmarkPlus, Check, Copy, Download, Loader2, RefreshCw, Sparkles } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useState } from 'react'
import dynamic from 'next/dynamic'
import { toast } from 'sonner'

const MarkdownRenderer = dynamic(() =>
  import('@/lib/markdown-renderer').then((module) => module.MarkdownRenderer)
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
  optimizedQuery,
  memoryEnabled = false,
  sourceUrls = [],
  onRegenerate,
}: AIResponseCardProps) {
  const [copiedToClipboard, setCopiedToClipboard] = useState(false)
  const [isSavingMemory, setIsSavingMemory] = useState(false)
  const [savedToMemory, setSavedToMemory] = useState(false)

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

  return (
    <div className="rounded-md border bg-card p-4 sm:p-6">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-3">
          <h2 className="text-lg font-semibold text-foreground">AI Response</h2>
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

      <div className="relative">
        {isAiLoading ? (
          <div className="space-y-4">
            <div className="flex items-center gap-3 text-primary">
              <Loader2 className="h-5 w-5 animate-spin" />
              <div className="flex items-center gap-2">
                <span className="text-sm font-medium">Analyzing your query</span>
                <div className="flex gap-1">
                  <div
                    className="w-1.5 h-1.5 bg-primary rounded-full motion-safe:animate-bounce"
                    style={{ animationDelay: '0ms' }}
                  />
                  <div
                    className="w-1.5 h-1.5 bg-primary rounded-full motion-safe:animate-bounce"
                    style={{ animationDelay: '150ms' }}
                  />
                  <div
                    className="w-1.5 h-1.5 bg-primary rounded-full motion-safe:animate-bounce"
                    style={{ animationDelay: '300ms' }}
                  />
                </div>
              </div>
            </div>

            <div className="space-y-3">
              {[1, 2, 3].map((i) => (
                <div key={i} className="overflow-hidden">
                  <div className="h-4 rounded bg-muted shimmer" />
                </div>
              ))}
            </div>

            <div className="rounded-md border bg-muted/45 p-4 mt-4">
              <div className="space-y-2">
                <div className="h-3 rounded w-1/2 bg-muted-foreground/20 shimmer" />
                <div className="h-3 rounded w-3/4 bg-muted-foreground/15 shimmer" />
                <div className="h-3 rounded w-2/3 bg-muted-foreground/10 shimmer" />
              </div>
            </div>
          </div>
        ) : isError ? (
          <div className="rounded-md border border-destructive/30 bg-destructive/10 p-4 sm:p-6">
            <div className="flex items-center gap-3 mb-3">
              <AlertTriangle className="h-5 w-5 text-destructive" />
              <p className="text-destructive font-medium">Error generating response</p>
            </div>
            <p className="text-muted-foreground">
              {response || 'Please try again or refine your search query.'}
            </p>
          </div>
        ) : (
          <div className="relative">
            {response === 'AI is generating an optimized search query' ? (
              <div className="flex items-center gap-3 text-primary">
                <Loader2 className="h-5 w-5 animate-spin text-primary" />
                <span className="text-sm font-medium text-foreground">
                  Optimizing the search query
                </span>
              </div>
            ) : (
              <MarkdownRenderer content={response} />
            )}
          </div>
        )}
      </div>

      {!isAiLoading && response && !isError && response.length > 50 && (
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

      {!isAiLoading && onRegenerate && (isError || !response || response.length < 50) && (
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
    </div>
  )
}
