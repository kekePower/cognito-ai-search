'use client'

import { FileText } from 'lucide-react'
import type { LocalDocResult } from '@/lib/api/types'

interface LocalDocsResultsProps {
  results: LocalDocResult[]
}

export function LocalDocsResults({ results }: LocalDocsResultsProps) {
  if (!results || results.length === 0) return null

  return (
    <div className="surface-panel rounded-md p-4 sm:p-6">
      <div className="mb-6 flex items-center gap-3">
        <div className="rounded-md border bg-muted p-2">
          <FileText className="h-6 w-6 text-primary" />
        </div>
        <div>
          <h3 className="text-xl font-semibold text-foreground">Local Documents</h3>
          <p className="text-sm text-muted-foreground">
            Matching excerpts from your indexed local files
          </p>
        </div>
      </div>

      <div className="space-y-3">
        {results.map((doc) => (
          <div key={doc.id} className="rounded-md border bg-card p-4 sm:p-5">
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
              <div className="flex flex-wrap items-center gap-2 min-w-0">
                <span className="font-mono font-medium text-primary truncate">{doc.filePath}</span>
                {doc.section && (
                  <span className="rounded border bg-muted px-2 py-0.5 text-foreground">
                    {doc.section}
                  </span>
                )}
                {doc.page && (
                  <span className="rounded border bg-muted px-2 py-0.5 text-foreground">
                    Page {doc.page}
                  </span>
                )}
              </div>
              <span className="rounded border bg-muted px-2 py-0.5 font-medium">
                Relevance {Math.round(doc.score * 100)}%
              </span>
            </div>

            <h4 className="mb-1.5 text-base font-medium text-foreground">{doc.title}</h4>
            <p className="whitespace-pre-wrap text-sm leading-relaxed text-body line-clamp-5">
              {doc.excerpt}
            </p>
          </div>
        ))}
      </div>
    </div>
  )
}
