'use client'

import { Bot, FileText, Globe, Layers, RefreshCw, Sparkles } from 'lucide-react'
import type { AppCapabilities, LlmModelInfo, SearchScope } from '@/lib/api/types'
import { Button } from '@/components/ui/button'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip'

interface SearchControlsProps {
  models: LlmModelInfo[]
  selectedModel: string
  onModelChange: (model: string) => void
  onRefreshModels: () => void
  isLoadingModels: boolean
  isOffline?: boolean
  provider?: 'ollama' | 'openai'
  optimizeQuery: boolean
  onOptimizeQueryChange: (enabled: boolean) => void
  searchScope: SearchScope
  onSearchScopeChange: (scope: SearchScope) => void
  features?: AppCapabilities['features']
  onOpenDocsSheet?: () => void
}

export function SearchControls({
  models,
  selectedModel,
  onModelChange,
  onRefreshModels,
  isLoadingModels,
  isOffline = false,
  provider = 'ollama',
  optimizeQuery,
  onOptimizeQueryChange,
  searchScope,
  onSearchScopeChange,
  features,
  onOpenDocsSheet,
}: SearchControlsProps) {
  const ragEnabled = Boolean(features?.ragEnabled)
  const docCount = features?.ragDocumentCount ?? 0

  const modelOptions =
    selectedModel && !models.some((m) => m.id === selectedModel)
      ? [{ id: selectedModel, name: selectedModel, provider }, ...models]
      : models

  return (
    <TooltipProvider delayDuration={300}>
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs">
        {/* Left group: Model picker + Optimize query toggle */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Live Model Selector */}
          <div className="inline-flex items-center gap-1.5 rounded-md border bg-card px-2 py-1">
            <Bot className="h-3.5 w-3.5 shrink-0 text-primary" aria-hidden="true" />
            <label htmlFor="cognito-model-select" className="sr-only">
              AI Model
            </label>
            <select
              id="cognito-model-select"
              value={selectedModel}
              onChange={(e) => onModelChange(e.target.value)}
              disabled={isLoadingModels && modelOptions.length === 0}
              aria-label="Select AI model"
              className="max-w-[190px] truncate bg-transparent text-xs font-medium text-foreground focus:outline-none sm:max-w-[240px]"
            >
              {modelOptions.length === 0 ? (
                <option value="">
                  {isLoadingModels
                    ? 'Loading models...'
                    : isOffline
                      ? 'LLM server offline'
                      : 'Default model'}
                </option>
              ) : (
                modelOptions.map((m) => (
                  <option key={m.id} value={m.id} className="bg-card text-foreground">
                    {m.name}
                  </option>
                ))
              )}
            </select>
            <Tooltip>
              <TooltipTrigger asChild>
                <button
                  type="button"
                  onClick={onRefreshModels}
                  disabled={isLoadingModels}
                  aria-label="Refresh available models"
                  className="rounded p-0.5 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground disabled:opacity-50"
                >
                  <RefreshCw className={`h-3 w-3 ${isLoadingModels ? 'animate-spin' : ''}`} />
                </button>
              </TooltipTrigger>
              <TooltipContent>
                <p>Refresh models from {provider === 'openai' ? 'OpenAI-compatible server' : 'Ollama'}</p>
              </TooltipContent>
            </Tooltip>
          </div>

          {/* Search Optimization Toggle */}
          <Tooltip>
            <TooltipTrigger asChild>
              <button
                type="button"
                role="switch"
                aria-checked={optimizeQuery}
                onClick={() => onOptimizeQueryChange(!optimizeQuery)}
                className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-medium transition-colors ${
                  optimizeQuery
                    ? 'border-primary/45 bg-primary/10 text-primary'
                    : 'border-border bg-card text-muted-foreground hover:bg-muted hover:text-foreground'
                }`}
              >
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Optimize query</span>
                <span
                  className={`ml-0.5 rounded px-1 py-0.25 text-[10px] font-semibold uppercase ${
                    optimizeQuery
                      ? 'bg-primary text-primary-foreground'
                      : 'bg-muted text-muted-foreground'
                  }`}
                >
                  {optimizeQuery ? 'On' : 'Off'}
                </span>
              </button>
            </TooltipTrigger>
            <TooltipContent className="max-w-xs">
              <p>
                {optimizeQuery
                  ? 'AI refines your query before sending it to SearXNG (preserving language). Click to search verbatim.'
                  : 'Searching verbatim without AI query rewriting (faster for exact phrases).'}
              </p>
            </TooltipContent>
          </Tooltip>
        </div>

        {/* Right group: Local Document RAG Scope & Management (only when configured) */}
        {ragEnabled && (
          <div className="flex flex-wrap items-center gap-2">
            <div
              role="group"
              aria-label="Search scope"
              className="inline-flex items-center rounded-md border bg-card p-0.5"
            >
              {(
                [
                  { value: 'web', label: 'Web', icon: Globe },
                  { value: 'docs', label: 'Local Docs', icon: FileText },
                  { value: 'both', label: 'Web + Docs', icon: Layers },
                ] as const
              ).map(({ value, label, icon: Icon }) => {
                const active = searchScope === value
                return (
                  <button
                    key={value}
                    type="button"
                    aria-pressed={active}
                    onClick={() => onSearchScopeChange(value)}
                    className={`inline-flex items-center gap-1 rounded px-2 py-0.5 text-xs font-medium transition-colors ${
                      active
                        ? 'bg-primary text-primary-foreground'
                        : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                    }`}
                  >
                    <Icon className="h-3 w-3" aria-hidden="true" />
                    <span>{label}</span>
                  </button>
                )
              })}
            </div>

            {onOpenDocsSheet && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={onOpenDocsSheet}
                className="h-7 px-2.5 text-xs"
              >
                <FileText className="mr-1.5 h-3 w-3 text-primary" />
                Docs ({docCount})
              </Button>
            )}
          </div>
        )}
      </div>
    </TooltipProvider>
  )
}
