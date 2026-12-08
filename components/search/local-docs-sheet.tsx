'use client'

import { useEffect, useRef, useState } from 'react'
import { FileText, Loader2, RefreshCw, Upload } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet'
import type { LocalDocsStatus } from '@/lib/api/types'

interface LocalDocsSheetProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  onIndexUpdated?: (documentCount: number) => void
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

export function LocalDocsSheet({ open, onOpenChange, onIndexUpdated }: LocalDocsSheetProps) {
  const [status, setStatus] = useState<LocalDocsStatus | null>(null)
  const [isReindexing, setIsReindexing] = useState(false)
  const [isUploading, setIsUploading] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const onIndexUpdatedRef = useRef(onIndexUpdated)

  useEffect(() => {
    onIndexUpdatedRef.current = onIndexUpdated
  }, [onIndexUpdated])

  useEffect(() => {
    if (!open) return
    let cancelled = false

    ;(async () => {
      try {
        const res = await fetch('/api/docs')
        if (!cancelled && res.ok) {
          const data = (await res.json()) as LocalDocsStatus
          setStatus(data)
          onIndexUpdatedRef.current?.(data.documentCount)
        }
      } catch {
        if (!cancelled) {
          toast.error('Failed to load local document index')
        }
      }
    })()

    return () => {
      cancelled = true
    }
  }, [open])

  const isLoading = open && !status

  const handleReindex = async () => {
    setIsReindexing(true)
    try {
      const res = await fetch('/api/docs/reindex', { method: 'POST' })
      const data = await res.json()
      if (!res.ok) {
        throw new Error(data.error || 'Re-index failed')
      }
      setStatus(data)
      onIndexUpdated?.(data.documentCount)
      toast.success(`Indexed ${data.documentCount} document(s) (${data.chunkCount} chunks)`)
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Failed to re-index documents')
    } finally {
      setIsReindexing(false)
    }
  }

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    setIsUploading(true)
    try {
      const formData = new FormData()
      formData.append('file', file)
      const res = await fetch('/api/docs/upload', {
        method: 'POST',
        body: formData,
      })
      const data = await res.json()
      if (!res.ok) {
        throw new Error(data.error || 'Upload failed')
      }
      setStatus(data.status)
      onIndexUpdated?.(data.status.documentCount)
      toast.success(`Uploaded and indexed ${data.filePath}`)
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Failed to upload document')
    } finally {
      setIsUploading(false)
      if (fileInputRef.current) {
        fileInputRef.current.value = ''
      }
    }
  }

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="flex flex-col overflow-y-auto sm:max-w-md">
        <SheetHeader>
          <SheetTitle className="flex items-center gap-2">
            <FileText className="h-5 w-5 text-primary" />
            Local Documents
          </SheetTitle>
          <SheetDescription>
            Search your local Markdown, text, JSON, CSV, HTML, and PDF files privately alongside web results.
          </SheetDescription>
        </SheetHeader>

        <div className="mt-6 flex-1 space-y-4">
          {isLoading && !status ? (
            <div className="flex items-center justify-center py-10 text-muted-foreground">
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              Loading index...
            </div>
          ) : status ? (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border bg-muted/50 p-3 text-xs">
                <div>
                  <div className="font-medium text-foreground">
                    {status.documentCount} document(s) · {status.chunkCount} chunks
                  </div>
                  <div className="mt-0.5 text-muted-foreground">
                    Retrieval mode:{' '}
                    <span className="font-medium text-foreground">
                      {status.mode === 'hybrid' ? 'Hybrid (Vector + BM25)' : 'Keyword (BM25)'}
                    </span>
                  </div>
                </div>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={handleReindex}
                  disabled={isReindexing}
                  className="h-7 px-2.5 text-xs"
                >
                  <RefreshCw className={`mr-1.5 h-3 w-3 ${isReindexing ? 'animate-spin' : ''}`} />
                  Re-index
                </Button>
              </div>

              {status.uploadEnabled && (
                <div className="rounded-md border border-dashed p-4 text-center">
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".md,.mdx,.txt,.json,.csv,.html,.htm,.pdf"
                    onChange={handleFileChange}
                    className="hidden"
                    id="local-doc-upload"
                  />
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={isUploading}
                    onClick={() => fileInputRef.current?.click()}
                  >
                    {isUploading ? (
                      <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />
                    ) : (
                      <Upload className="mr-1.5 h-4 w-4" />
                    )}
                    {isUploading ? 'Uploading & indexing...' : 'Upload Document'}
                  </Button>
                  <p className="mt-2 text-xs text-muted-foreground">
                    Supports .md, .txt, .pdf, .html, .json, .csv
                  </p>
                </div>
              )}

              <div className="space-y-2">
                <h4 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  Indexed Files
                </h4>
                {status.files.length === 0 ? (
                  <p className="rounded-md border bg-card p-4 text-xs text-muted-foreground">
                    No supported files found in your configured <code>LOCAL_DOCS_DIR</code> yet. Add files and click Re-index.
                  </p>
                ) : (
                  <ul className="space-y-2">
                    {status.files.map((file) => (
                      <li
                        key={file.filePath}
                        className="rounded-md border bg-card px-3 py-2 text-xs"
                      >
                        <div className="font-medium text-foreground truncate" title={file.filePath}>
                          {file.filePath}
                        </div>
                        <div className="mt-0.5 text-muted-foreground">
                          {file.chunks} chunk(s) · {formatBytes(file.sizeBytes)}
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </>
          ) : null}
        </div>
      </SheetContent>
    </Sheet>
  )
}
