'use client'

import { useState } from 'react'
import dynamic from 'next/dynamic'
import {
  BookmarkPlus,
  Check,
  Copy,
  ExternalLink,
  Globe,
  Loader2,
  MessageSquarePlus,
  Send,
  Trash2,
} from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import type { FollowUpTurn, LocalDocResult, SearchResult } from '@/lib/api/types'

const MarkdownRenderer = dynamic(() =>
  import('@/lib/markdown-renderer').then((module) => module.MarkdownRenderer)
)

interface FollowUpThreadProps {
  originalQuery: string
  initialResponse: string
  webResults: SearchResult[]
  localResults?: LocalDocResult[]
  selectedModel?: string
  memoryEnabled?: boolean
  turns: FollowUpTurn[]
  onTurnsChange: (turns: FollowUpTurn[]) => void
}

export function FollowUpThread({
  originalQuery,
  initialResponse,
  webResults,
  localResults = [],
  selectedModel,
  memoryEnabled = false,
  turns,
  onTurnsChange,
}: FollowUpThreadProps) {
  const [question, setQuestion] = useState('')
  const [includeWebSearch, setIncludeWebSearch] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [copiedId, setCopiedId] = useState<string | null>(null)
  const [savingId, setSavingId] = useState<string | null>(null)
  const [savedIds, setSavedIds] = useState<Record<string, boolean>>({})

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    const trimmed = question.trim()
    if (!trimmed || isSubmitting) return

    setIsSubmitting(true)
    setError('')

    try {
      const searchContext = [
        ...localResults.slice(0, 4).map((d) => ({
          title: d.title,
          content: d.excerpt,
          source: 'doc' as const,
        })),
        ...webResults.slice(0, 6).map((r) => ({
          title: r.title,
          url: r.url,
          content: r.content || '',
          source: 'web' as const,
        })),
      ]

      const history = turns.flatMap((t) => [
        { role: 'user' as const, content: t.question },
        { role: 'assistant' as const, content: t.answer },
      ])

      const res = await fetch('/api/followup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          originalQuery,
          initialResponse,
          searchContext,
          history,
          question: trimmed,
          model: selectedModel || undefined,
          includeWebSearch,
        }),
      })

      const data = await res.json()
      if (!res.ok || data.error) {
        throw new Error(data.error || `Request failed (${res.status})`)
      }

      const newTurn: FollowUpTurn = {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        question: trimmed,
        answer: data.response,
        model: data.model,
        sources: data.sources,
        usedWebSearch: includeWebSearch,
        timestamp: Date.now(),
      }

      onTurnsChange([...turns, newTurn])
      setQuestion('')
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Failed to answer follow-up question'
      setError(message)
      toast.error(message)
    } finally {
      setIsSubmitting(false)
    }
  }

  const copyAnswer = async (turn: FollowUpTurn) => {
    try {
      await navigator.clipboard.writeText(turn.answer)
      setCopiedId(turn.id)
      setTimeout(() => setCopiedId((prev) => (prev === turn.id ? null : prev)), 2000)
    } catch {
      toast.error('Failed to copy response')
    }
  }

  const saveTurnToMemory = async (turn: FollowUpTurn) => {
    setSavingId(turn.id)
    try {
      const res = await fetch('/api/memory', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          query: `${originalQuery} — Follow-up: ${turn.question}`,
          content: turn.answer,
          type: 'followup',
          model: turn.model,
          urls: turn.sources?.map((s) => s.url) || webResults.slice(0, 5).map((r) => r.url),
        }),
      })
      const data = await res.json()
      if (!res.ok || !data.saved) {
        throw new Error(data.error || 'Failed to save to memory')
      }
      setSavedIds((prev) => ({ ...prev, [turn.id]: true }))
      toast.success(`Saved follow-up to ${data.provider}`)
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Failed to save to memory')
    } finally {
      setSavingId(null)
    }
  }

  return (
    <div className="mt-6 rounded-md border bg-card/70 p-4 sm:p-5">
      <div className="mb-3 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-sm font-semibold text-foreground">
          <MessageSquarePlus className="h-4 w-4 text-primary" />
          <span>Follow-up Questions</span>
          {turns.length > 0 && (
            <span className="rounded bg-muted px-1.5 py-0.5 text-xs font-medium text-muted-foreground">
              {turns.length}
            </span>
          )}
        </div>
        {turns.length > 0 && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => onTurnsChange([])}
            className="h-7 px-2 text-xs text-muted-foreground hover:text-destructive"
          >
            <Trash2 className="mr-1 h-3 w-3" />
            Clear thread
          </Button>
        )}
      </div>

      {/* Prior Follow-up Turns */}
      {turns.length > 0 && (
        <div className="mb-4 space-y-4">
          {turns.map((turn) => (
            <div key={turn.id} className="rounded-md border bg-card p-4">
              <div className="mb-3 flex flex-wrap items-start justify-between gap-2 border-b pb-2.5">
                <p className="text-sm font-semibold text-foreground">{turn.question}</p>
                <div className="flex items-center gap-1.5">
                  {turn.usedWebSearch && (
                    <span className="inline-flex items-center gap-1 rounded border bg-muted px-2 py-0.5 text-[11px] text-muted-foreground">
                      <Globe className="h-3 w-3 text-primary" />
                      Web
                    </span>
                  )}
                  {turn.model && (
                    <span className="rounded border bg-muted px-2 py-0.5 text-[11px] font-medium text-muted-foreground">
                      {turn.model}
                    </span>
                  )}
                </div>
              </div>

              <MarkdownRenderer content={turn.answer} />

              {turn.sources && turn.sources.length > 0 && (
                <div className="mt-3 flex flex-wrap gap-1.5 border-t pt-3">
                  {turn.sources.map((src, idx) => (
                    <a
                      key={idx}
                      href={src.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex max-w-[240px] items-center gap-1 truncate rounded border bg-muted/60 px-2 py-1 text-xs text-muted-foreground transition-colors hover:border-primary/40 hover:text-primary"
                    >
                      <span className="truncate">{src.title}</span>
                      <ExternalLink className="h-3 w-3 shrink-0" />
                    </a>
                  ))}
                </div>
              )}

              <div className="mt-3 flex flex-wrap justify-end gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => copyAnswer(turn)}
                  className="h-7 px-2.5 text-xs"
                >
                  {copiedId === turn.id ? (
                    <>
                      <Check className="mr-1.5 h-3 w-3" />
                      Copied
                    </>
                  ) : (
                    <>
                      <Copy className="mr-1.5 h-3 w-3" />
                      Copy
                    </>
                  )}
                </Button>
                {memoryEnabled && (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={savingId === turn.id || savedIds[turn.id]}
                    onClick={() => saveTurnToMemory(turn)}
                    className="h-7 px-2.5 text-xs"
                  >
                    {savingId === turn.id ? (
                      <Loader2 className="mr-1.5 h-3 w-3 animate-spin" />
                    ) : savedIds[turn.id] ? (
                      <Check className="mr-1.5 h-3 w-3" />
                    ) : (
                      <BookmarkPlus className="mr-1.5 h-3 w-3" />
                    )}
                    {savedIds[turn.id] ? 'Saved' : 'Save to Memory'}
                  </Button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {error && (
        <p className="mb-3 rounded border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs text-destructive">
          {error}
        </p>
      )}

      {/* Follow-up Input Bar */}
      <form onSubmit={handleSubmit} className="space-y-2">
        <div className="flex items-center gap-2">
          <Input
            type="text"
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            placeholder="Ask a follow-up question..."
            disabled={isSubmitting}
            aria-label="Ask a follow-up question"
            className="flex-1 bg-background text-sm"
          />
          <Button type="submit" size="sm" disabled={isSubmitting || !question.trim()} className="shrink-0">
            {isSubmitting ? (
              <>
                <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />
                Thinking...
              </>
            ) : (
              <>
                <Send className="mr-1.5 h-4 w-4" />
                Ask
              </>
            )}
          </Button>
        </div>

        <div className="flex items-center justify-between text-xs text-muted-foreground">
          <button
            type="button"
            role="switch"
            aria-checked={includeWebSearch}
            onClick={() => setIncludeWebSearch((v) => !v)}
            className={`inline-flex items-center gap-1.5 rounded border px-2 py-0.5 text-xs transition-colors ${
              includeWebSearch
                ? 'border-primary/45 bg-primary/10 text-primary'
                : 'border-border bg-background text-muted-foreground hover:text-foreground'
            }`}
          >
            <Globe className="h-3 w-3" />
            <span>Search web for follow-up: {includeWebSearch ? 'On' : 'Off'}</span>
          </button>
          {selectedModel && <span className="truncate">Model: {selectedModel}</span>}
        </div>
      </form>
    </div>
  )
}
