'use client'

import { useState } from 'react'
import dynamic from 'next/dynamic'
import {
  AlertTriangle,
  BookmarkPlus,
  Check,
  Copy,
  Download,
  ExternalLink,
  Loader2,
  Sparkles,
  X,
} from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import type { DeepAnalysisResponse } from '@/lib/api/types'

const MarkdownRenderer = dynamic(() =>
  import('@/lib/markdown-renderer').then((module) => module.MarkdownRenderer)
)

interface DeepAnalysisPanelProps {
  query: string
  targetTitle: string
  targetUrl: string
  isLoading: boolean
  data: DeepAnalysisResponse | null
  error: string | null
  memoryEnabled?: boolean
  onClose: () => void
}

export function DeepAnalysisPanel({
  query,
  targetTitle,
  targetUrl,
  isLoading,
  data,
  error,
  memoryEnabled = false,
  onClose,
}: DeepAnalysisPanelProps) {
  const [copied, setCopied] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  const [isSaved, setIsSaved] = useState(false)

  const handleCopy = async () => {
    if (!data?.analysis) return
    try {
      await navigator.clipboard.writeText(data.analysis)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      toast.error('Failed to copy deep analysis')
    }
  }

  const handleDownloadPdf = async () => {
    if (!data?.analysis) return
    try {
      const { generateMarkdownPDF } = await import('@/lib/pdf-generator')
      await generateMarkdownPDF(
        `# Deep Analysis: ${data.sourceTitle}\n\nSource: ${data.sourceUrl}\n\n${data.analysis}`,
        {
          headerText: 'Cognito AI Search - Deep Analysis Report',
          includeTimestamp: true,
        }
      )
    } catch {
      toast.error('Failed to export PDF')
    }
  }

  const handleSaveToMemory = async () => {
    if (!data?.analysis) return
    setIsSaving(true)
    try {
      const res = await fetch('/api/memory', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          query: `${query} — Deep Analysis: ${data.sourceTitle}`,
          content: data.analysis,
          type: 'deep-analysis',
          model: data.model,
          urls: [data.sourceUrl],
        }),
      })
      const json = await res.json()
      if (!res.ok || !json.saved) {
        throw new Error(json.error || 'Failed to save to memory')
      }
      setIsSaved(true)
      toast.success(`Saved deep analysis to ${json.provider}`)
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Failed to save to memory')
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <div className="surface-panel rounded-md border-primary/40 p-4 sm:p-6">
      <div className="mb-4 flex items-start justify-between gap-3">
        <div className="flex items-start gap-3 min-w-0">
          <div className="rounded-md border bg-primary/10 p-2 shrink-0">
            <Sparkles className="h-5 w-5 text-primary" />
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-lg font-semibold text-foreground">Deep AI Analysis</h3>
              {data?.model && (
                <span className="rounded border bg-muted px-2 py-0.5 text-xs font-medium text-muted-foreground">
                  {data.model}
                </span>
              )}
            </div>
            <a
              href={targetUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-0.5 inline-flex max-w-full items-center gap-1.5 text-xs text-primary hover:underline"
            >
              <span className="truncate">{targetTitle}</span>
              <ExternalLink className="h-3 w-3 shrink-0" />
            </a>
          </div>
        </div>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          onClick={onClose}
          aria-label="Close deep analysis"
          className="h-8 w-8 shrink-0"
        >
          <X className="h-4 w-4" />
        </Button>
      </div>

      {isLoading ? (
        <div className="rounded-md border bg-card p-6">
          <div className="flex items-center gap-3 text-primary">
            <Loader2 className="h-5 w-5 animate-spin" />
            <span className="text-sm font-medium">
              Fetching source page and synthesizing deep analysis...
            </span>
          </div>
        </div>
      ) : error ? (
        <div className="rounded-md border border-destructive/30 bg-destructive/10 p-4 text-sm text-destructive flex items-start gap-2.5">
          <AlertTriangle className="h-4 w-4 mt-0.5 shrink-0" />
          <span>{error}</span>
        </div>
      ) : data ? (
        <div className="rounded-md border bg-card p-4 sm:p-6">
          {data.usedFallbackSnippet && (
            <div className="mb-4 rounded border border-warning/35 bg-warning/10 px-3 py-2 text-xs text-foreground">
              Full page content could not be retrieved from the target site; this analysis was synthesized using the search snippet and your initial AI summary.
            </div>
          )}

          <MarkdownRenderer content={data.analysis} />

          <div className="mt-6 flex flex-wrap justify-end gap-2">
            <Button type="button" variant="outline" size="sm" onClick={handleCopy}>
              {copied ? <Check className="mr-1.5 h-3.5 w-3.5" /> : <Copy className="mr-1.5 h-3.5 w-3.5" />}
              {copied ? 'Copied' : 'Copy'}
            </Button>
            <Button type="button" variant="outline" size="sm" onClick={handleDownloadPdf}>
              <Download className="mr-1.5 h-3.5 w-3.5" />
              Download PDF
            </Button>
            {memoryEnabled && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={isSaving || isSaved}
                onClick={handleSaveToMemory}
              >
                {isSaving ? (
                  <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
                ) : isSaved ? (
                  <Check className="mr-1.5 h-3.5 w-3.5" />
                ) : (
                  <BookmarkPlus className="mr-1.5 h-3.5 w-3.5" />
                )}
                {isSaved ? 'Saved' : 'Save to Memory'}
              </Button>
            )}
          </div>
        </div>
      ) : null}
    </div>
  )
}
