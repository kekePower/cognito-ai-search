import fs from 'fs/promises'
import path from 'path'
import { extractTextFromHtml } from '../api/page-extractor'

export const SUPPORTED_DOC_EXTENSIONS = new Set([
  '.md',
  '.mdx',
  '.txt',
  '.json',
  '.csv',
  '.html',
  '.htm',
  '.pdf',
])

export interface RawChunk {
  text: string
  section?: string
  page?: number
}

export interface ChunkOptions {
  maxChars?: number
  overlapChars?: number
}

/**
 * Split plain text into overlapping chunks preferring paragraph / sentence boundaries.
 */
export function splitTextWithOverlap(
  text: string,
  options: ChunkOptions = {}
): string[] {
  const maxChars = options.maxChars ?? 800
  const overlapChars = Math.min(options.overlapChars ?? 120, Math.floor(maxChars / 2))

  const normalized = text.replace(/\r\n/g, '\n').trim()
  if (!normalized) return []
  if (normalized.length <= maxChars) return [normalized]

  const chunks: string[] = []
  let start = 0

  while (start < normalized.length) {
    let end = Math.min(start + maxChars, normalized.length)

    if (end < normalized.length) {
      const window = normalized.slice(start, end)
      const lastParagraph = window.lastIndexOf('\n\n')
      const lastNewline = window.lastIndexOf('\n')
      const lastSentence = Math.max(window.lastIndexOf('. '), window.lastIndexOf('? '), window.lastIndexOf('! '))
      const lastSpace = window.lastIndexOf(' ')

      const minBreak = Math.floor(maxChars * 0.45)
      if (lastParagraph >= minBreak) {
        end = start + lastParagraph
      } else if (lastNewline >= minBreak) {
        end = start + lastNewline
      } else if (lastSentence >= minBreak) {
        end = start + lastSentence + 1
      } else if (lastSpace >= minBreak) {
        end = start + lastSpace
      }
    }

    const slice = normalized.slice(start, end).trim()
    if (slice) {
      chunks.push(slice)
    }

    if (end >= normalized.length) break
    const nextStart = Math.max(start + 1, end - overlapChars)
    start = nextStart
  }

  return chunks
}

/**
 * Heading-aware chunker for Markdown / MDX files.
 */
export function chunkMarkdown(markdown: string, options: ChunkOptions = {}): RawChunk[] {
  const lines = markdown.replace(/\r\n/g, '\n').split('\n')
  const sections: Array<{ section?: string; lines: string[] }> = []
  let current: { section?: string; lines: string[] } = { lines: [] }

  for (const line of lines) {
    const headingMatch = line.match(/^(#{1,6})\s+(.+?)\s*#*$/)
    if (headingMatch) {
      if (current.lines.join('\n').trim()) {
        sections.push(current)
      }
      current = {
        section: headingMatch[2].trim(),
        lines: [line],
      }
    } else {
      current.lines.push(line)
    }
  }

  if (current.lines.join('\n').trim()) {
    sections.push(current)
  }

  const results: RawChunk[] = []
  for (const sec of sections) {
    const body = sec.lines.join('\n').trim()
    const parts = splitTextWithOverlap(body, options)
    for (const part of parts) {
      results.push({
        text: part,
        ...(sec.section ? { section: sec.section } : {}),
      })
    }
  }
  return results
}

/**
 * Extract and chunk a supported document file from disk.
 */
export async function extractAndChunkFile(
  absoluteFilePath: string,
  options: ChunkOptions = {}
): Promise<{ title: string; chunks: RawChunk[] }> {
  const ext = path.extname(absoluteFilePath).toLowerCase()
  const fallbackTitle = path.basename(absoluteFilePath, ext)

  if (!SUPPORTED_DOC_EXTENSIONS.has(ext)) {
    return { title: fallbackTitle, chunks: [] }
  }

  if (ext === '.pdf') {
    const buffer = await fs.readFile(absoluteFilePath)
    const { extractText } = await import('unpdf')
    const parsed = await extractText(new Uint8Array(buffer), { mergePages: false })
    const pages = Array.isArray(parsed.text) ? parsed.text : [String(parsed.text || '')]
    const chunks: RawChunk[] = []

    pages.forEach((pageText, index) => {
      const cleaned = pageText.replace(/\s+/g, ' ').trim()
      if (!cleaned) return
      for (const piece of splitTextWithOverlap(cleaned, options)) {
        chunks.push({
          text: piece,
          page: index + 1,
        })
      }
    })

    return { title: fallbackTitle, chunks }
  }

  const raw = await fs.readFile(absoluteFilePath, 'utf-8')

  if (ext === '.md' || ext === '.mdx') {
    const h1Match = raw.match(/^#\s+(.+)$/m)
    const title = h1Match ? h1Match[1].trim() : fallbackTitle
    return { title, chunks: chunkMarkdown(raw, options) }
  }

  if (ext === '.html' || ext === '.htm') {
    const extracted = extractTextFromHtml(raw, 250_000)
    const title = extracted.title || fallbackTitle
    const chunks = splitTextWithOverlap(extracted.text, options).map((text) => ({ text }))
    return { title, chunks }
  }

  // .txt, .json, .csv
  const chunks = splitTextWithOverlap(raw, options).map((text) => ({ text }))
  return { title: fallbackTitle, chunks }
}
