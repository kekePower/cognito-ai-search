import type { jsPDF } from 'jspdf'

export interface PDFSourceItem {
  title?: string
  url: string
}

export interface PDFGenerationOptions {
  title?: string
  subtitle?: string
  query?: string
  model?: string
  sources?: PDFSourceItem[]
  filename?: string
  includeTimestamp?: boolean
  headerText?: string
}

type RGB = readonly [number, number, number]

const PALETTE = {
  primary: [174, 76, 41] as RGB,         // Warm terracotta (#AE4C29)
  primarySoft: [248, 238, 233] as RGB,   // Soft terracotta tint
  ink: [27, 31, 38] as RGB,              // Deep charcoal headings (#1B1F26)
  body: [55, 62, 74] as RGB,             // Slate reading body (#373E4A)
  muted: [110, 117, 130] as RGB,         // Muted metadata/captions
  stone: [247, 244, 238] as RGB,         // Warm stone fill (#F7F4EE)
  stoneAlt: [251, 249, 245] as RGB,      // Subtle table zebra row
  codePill: [239, 234, 224] as RGB,      // Inline code pill fill
  border: [221, 214, 201] as RGB,        // Warm hairline border (#DDD6C9)
  terminalBg: [22, 25, 32] as RGB,       // Dark code block surface (#161920)
  terminalBar: [32, 37, 47] as RGB,      // Code header strip
  terminalText: [236, 232, 223] as RGB,  // Crisp warm mono code ink
  terminalMuted: [152, 160, 174] as RGB, // Language badge text
  accent: [91, 116, 62] as RGB,          // Sage accent
  white: [255, 255, 255] as RGB,
} as const

type InlineTokenKind = 'text' | 'bold' | 'italic' | 'bolditalic' | 'code' | 'link' | 'math'

interface InlineToken {
  kind: InlineTokenKind
  text: string
  url?: string
}

interface PositionedPiece {
  kind: InlineTokenKind
  text: string
  url?: string
  width: number
  font: 'helvetica' | 'courier'
  style: 'normal' | 'bold' | 'italic' | 'bolditalic'
  size: number
}

const PT_TO_MM = 0.352778

/**
 * Sanitize text for standard PDF WinAnsi encoding so typographic punctuation stays crisp
 * and unsupported emoji/combining glyphs don't render as mojibake.
 */
function sanitizePdfText(input: string): string {
  return input
    .replace(/[\uFEFF\u200B-\u200D]/g, '')
    .replace(/\u2192/g, '->')
    .replace(/\u2190/g, '<-')
    .replace(/\u2194/g, '<->')
    .replace(/\u2264/g, '<=')
    .replace(/\u2265/g, '>=')
    .replace(/\u2260/g, '!=')
    .replace(/\u00D7/g, 'x')
    .replace(/\u2026/g, '...')
    // Replace non-WinAnsi symbols/emojis (outside Latin-1 & common punctuation) cleanly
    .replace(/[^\x09\x0A\x0D\x20-\x7E\xA0-\xFF\u2013\u2014\u2018\u2019\u201C\u201D\u2022\u20AC]/g, '')
}

/**
 * Parse inline Markdown spans (links, bold-italic, bold, italic, inline code, inline math)
 * into clean tokens before word wrapping so formatting never breaks across lines.
 */
export function parseInlineTokens(raw: string): InlineToken[] {
  const input = sanitizePdfText(raw)
  const tokens: InlineToken[] = []
  let rest = input

  const patterns: Array<{
    kind: InlineTokenKind
    regex: RegExp
  }> = [
    { kind: 'link', regex: /\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/ },
    { kind: 'code', regex: /`([^`]+)`/ },
    { kind: 'bolditalic', regex: /\*\*\*(.+?)\*\*\*/ },
    { kind: 'bold', regex: /\*\*(.+?)\*\*/ },
    { kind: 'bold', regex: /__(.+?)__/ },
    { kind: 'italic', regex: /\*([^*]+)\*/ },
    { kind: 'italic', regex: /(?:^|\s)_([^_]+)_(?=\s|$|[.,!?;:])/ },
    { kind: 'math', regex: /\$([^$\n]+)\$/ },
  ]

  let safety = 0
  while (rest.length > 0 && safety < 500) {
    safety++
    let earliest: {
      index: number
      length: number
      token: InlineToken
      leadingSpace?: string
    } | null = null

    for (const p of patterns) {
      const m = p.regex.exec(rest)
      if (!m) continue
      const matchIndex = m.index
      if (earliest === null || matchIndex < earliest.index) {
        if (p.kind === 'link') {
          earliest = {
            index: matchIndex,
            length: m[0].length,
            token: { kind: 'link', text: m[1], url: m[2] },
          }
        } else if (p.kind === 'italic' && m[0].startsWith(' ')) {
          earliest = {
            index: matchIndex,
            length: m[0].length,
            leadingSpace: ' ',
            token: { kind: 'italic', text: m[1] },
          }
        } else {
          earliest = {
            index: matchIndex,
            length: m[0].length,
            token: { kind: p.kind, text: m[1] },
          }
        }
      }
    }

    if (!earliest) {
      tokens.push({ kind: 'text', text: rest })
      break
    }

    const before = rest.slice(0, earliest.index) + (earliest.leadingSpace || '')
    if (before) {
      tokens.push({ kind: 'text', text: before })
    }
    tokens.push(earliest.token)
    rest = rest.slice(earliest.index + earliest.length)
  }

  return tokens
}

function isTableSeparatorRow(line: string): boolean {
  const trimmed = line.trim()
  if (!trimmed.includes('|')) return false
  const inner = trimmed.replace(/^\|/, '').replace(/\|$/, '')
  const cells = inner.split('|').map((c) => c.trim())
  return cells.length >= 2 && cells.every((c) => /^:?-{2,}:?$/.test(c))
}

function parseTableRow(line: string): string[] {
  const trimmed = line.trim().replace(/^\|/, '').replace(/\|$/, '')
  return trimmed.split('|').map((cell) => cell.trim())
}

/**
 * Editorial-quality PDF generator for Cognito AI Search Markdown reports.
 */
export class MarkdownPDFGenerator {
  private doc: jsPDF
  private pageWidth: number
  private pageHeight: number
  private marginX: number = 18
  private marginTop: number = 22
  private footerReserve: number = 18
  private contentWidth: number
  private y: number = 22
  private reportTitle: string = 'Cognito AI Search'
  private brandLabel: string = 'COGNITO AI SEARCH'

  constructor(doc: jsPDF) {
    this.doc = doc
    this.pageWidth = doc.internal.pageSize.getWidth()
    this.pageHeight = doc.internal.pageSize.getHeight()
    this.contentWidth = this.pageWidth - this.marginX * 2
  }

  private get maxY(): number {
    return this.pageHeight - this.footerReserve
  }

  private ensureSpace(neededMm: number): boolean {
    if (this.y + neededMm <= this.maxY) return false
    this.doc.addPage()
    this.y = this.marginTop
    return true
  }

  /**
   * Draw the Cognito brand mark (terracotta tile + crisp white magnifying glass) in vector PDF shapes.
   */
  private drawBrandMark(x: number, y: number, size: number): void {
    // Rounded terracotta badge
    this.doc.setFillColor(...PALETTE.primary)
    this.doc.roundedRect(x, y, size, size, size * 0.22, size * 0.22, 'F')

    // White magnifying glass ring + handle
    this.doc.setDrawColor(...PALETTE.white)
    this.doc.setLineWidth(size * 0.1)
    const cx = x + size * 0.44
    const cy = y + size * 0.44
    const r = size * 0.21
    this.doc.circle(cx, cy, r, 'S')
    this.doc.line(
      cx + r * 0.72,
      cy + r * 0.72,
      x + size * 0.78,
      y + size * 0.78
    )

    // Warm gold spark dot
    this.doc.setFillColor(246, 213, 142)
    this.doc.circle(x + size * 0.76, y + size * 0.26, size * 0.065, 'F')
  }

  /**
   * Draw Page 1 editorial masthead, title, and warm metadata card.
   */
  private drawCoverHeader(options: PDFGenerationOptions & { resolvedTitle: string }): void {
    // Full-width top terracotta accent bar
    this.doc.setFillColor(...PALETTE.primary)
    this.doc.rect(0, 0, this.pageWidth, 2.6, 'F')

    const markSize = 8.5
    const headerTop = 11
    this.drawBrandMark(this.marginX, headerTop, markSize)

    // Brand name & report subtitle
    const brandX = this.marginX + markSize + 3.2
    this.doc.setFont('helvetica', 'bold')
    this.doc.setFontSize(9)
    this.doc.setTextColor(...PALETTE.primary)
    this.doc.text(this.brandLabel, brandX, headerTop + 3.6)

    const subtitle = sanitizePdfText(
      options.subtitle || options.headerText || 'Private AI Analysis Report'
    )
    this.doc.setFont('helvetica', 'normal')
    this.doc.setFontSize(8.2)
    this.doc.setTextColor(...PALETTE.muted)
    this.doc.text(subtitle, brandX, headerTop + 7.5)

    // Right-aligned date stamp
    if (options.includeTimestamp !== false) {
      const formattedDate = new Intl.DateTimeFormat('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      }).format(new Date())
      this.doc.setFont('helvetica', 'normal')
      this.doc.setFontSize(8)
      this.doc.setTextColor(...PALETTE.muted)
      const dateWidth = this.doc.getTextWidth(formattedDate)
      this.doc.text(formattedDate, this.pageWidth - this.marginX - dateWidth, headerTop + 4.2)
    }

    // Divider line
    let cursorY = headerTop + markSize + 4.5
    this.doc.setDrawColor(...PALETTE.border)
    this.doc.setLineWidth(0.25)
    this.doc.line(this.marginX, cursorY, this.pageWidth - this.marginX, cursorY)
    cursorY += 7.5

    // Main Report Title
    const displayTitle = sanitizePdfText(options.resolvedTitle)
    this.doc.setFont('helvetica', 'bold')
    this.doc.setFontSize(17.5)
    this.doc.setTextColor(...PALETTE.ink)
    const titleLines = this.doc.splitTextToSize(displayTitle, this.contentWidth) as string[]
    const titleLineHeight = 17.5 * PT_TO_MM * 1.24
    for (const tl of titleLines) {
      this.doc.text(tl, this.marginX, cursorY)
      cursorY += titleLineHeight
    }

    // Metadata strip (Query / Model / Source count)
    const metaItems: Array<{ label: string; value: string }> = []
    if (options.query && options.query.trim().toLowerCase() !== options.resolvedTitle.trim().toLowerCase()) {
      metaItems.push({ label: 'QUERY', value: sanitizePdfText(options.query) })
    }
    if (options.model) {
      metaItems.push({ label: 'MODEL', value: sanitizePdfText(options.model) })
    }
    if (options.sources && options.sources.length > 0) {
      metaItems.push({
        label: 'SOURCES',
        value: `${options.sources.length} reference${options.sources.length === 1 ? '' : 's'}`,
      })
    }

    if (metaItems.length > 0) {
      cursorY += 1.5
      const cardPadX = 4
      const cardPadY = 3.2
      const metaText = metaItems.map((m) => `${m.label}: ${m.value}`).join('   |   ')
      this.doc.setFont('helvetica', 'normal')
      this.doc.setFontSize(8.2)
      const wrappedMeta = this.doc.splitTextToSize(metaText, this.contentWidth - cardPadX * 2) as string[]
      const metaLineH = 4.2
      const boxH = wrappedMeta.length * metaLineH + cardPadY * 2

      this.doc.setFillColor(...PALETTE.stone)
      this.doc.setDrawColor(...PALETTE.border)
      this.doc.setLineWidth(0.2)
      this.doc.roundedRect(this.marginX, cursorY, this.contentWidth, boxH, 1.8, 1.8, 'FD')

      // Accent left stripe on metadata card
      this.doc.setFillColor(...PALETTE.primary)
      this.doc.rect(this.marginX, cursorY + 1.2, 1.1, boxH - 2.4, 'F')

      let metaY = cursorY + cardPadY + 3.2
      for (const line of wrappedMeta) {
        this.doc.setTextColor(...PALETTE.body)
        this.doc.text(line, this.marginX + cardPadX + 1.2, metaY)
        metaY += metaLineH
      }
      cursorY += boxH + 6.5
    } else {
      cursorY += 4
    }

    this.y = cursorY
  }

  /**
   * Apply running headers (pages 2+) and accurate `Page X of Y` footers across ALL pages in a final pass.
   */
  private applyRunningHeadersAndFooters(): void {
    const internal = this.doc.internal as unknown as {
      getNumberOfPages: () => number
    }
    const totalPages = internal.getNumberOfPages()
    const truncatedTitle =
      this.reportTitle.length > 68 ? `${this.reportTitle.slice(0, 65)}...` : this.reportTitle

    for (let page = 1; page <= totalPages; page++) {
      this.doc.setPage(page)

      // Subtle running header on pages 2+
      if (page > 1) {
        this.doc.setFillColor(...PALETTE.primary)
        this.doc.rect(0, 0, this.pageWidth, 1.4, 'F')

        this.doc.setFont('helvetica', 'bold')
        this.doc.setFontSize(7.5)
        this.doc.setTextColor(...PALETTE.primary)
        this.doc.text(this.brandLabel, this.marginX, 11.5)

        this.doc.setFont('helvetica', 'normal')
        this.doc.setFontSize(7.5)
        this.doc.setTextColor(...PALETTE.muted)
        const titleW = this.doc.getTextWidth(truncatedTitle)
        this.doc.text(truncatedTitle, this.pageWidth - this.marginX - titleW, 11.5)

        this.doc.setDrawColor(...PALETTE.border)
        this.doc.setLineWidth(0.2)
        this.doc.line(this.marginX, 14, this.pageWidth - this.marginX, 14)
      }

      // Clean footer on every page
      const footerLineY = this.pageHeight - 13
      this.doc.setDrawColor(...PALETTE.border)
      this.doc.setLineWidth(0.2)
      this.doc.line(this.marginX, footerLineY, this.pageWidth - this.marginX, footerLineY)

      this.doc.setFont('helvetica', 'normal')
      this.doc.setFontSize(7.8)
      this.doc.setTextColor(...PALETTE.muted)
      this.doc.text(
        'Generated locally with Cognito AI Search',
        this.marginX,
        this.pageHeight - 8
      )

      const pageLabel = `Page ${page} of ${totalPages}`
      const pageLabelW = this.doc.getTextWidth(pageLabel)
      this.doc.setFont('helvetica', 'bold')
      this.doc.setTextColor(...PALETTE.body)
      this.doc.text(pageLabel, this.pageWidth - this.marginX - pageLabelW, this.pageHeight - 8)
    }
  }

  /**
   * Measure & wrap rich inline Markdown tokens cleanly across lines.
   */
  private layoutRichLines(
    rawText: string,
    opts: {
      fontSize: number
      baseStyle?: 'normal' | 'bold' | 'italic' | 'bolditalic'
      maxWidth: number
    }
  ): PositionedPiece[][] {
    const tokens = parseInlineTokens(rawText)
    const baseStyle = opts.baseStyle ?? 'normal'
    const lines: PositionedPiece[][] = [[]]
    let currentWidth = 0

    const pushPiece = (piece: PositionedPiece) => {
      const currentLine = lines[lines.length - 1]
      // Skip leading whitespace at the start of a wrapped line
      if (currentLine.length === 0 && piece.kind === 'text' && !piece.text.trim()) {
        return
      }
      if (currentWidth + piece.width > opts.maxWidth && currentLine.length > 0) {
        lines.push([])
        currentWidth = 0
        if (piece.kind === 'text' && !piece.text.trim()) return
      }
      lines[lines.length - 1].push(piece)
      currentWidth += piece.width
    }

    for (const token of tokens) {
      const isMono = token.kind === 'code' || token.kind === 'math'
      const font: 'helvetica' | 'courier' = isMono ? 'courier' : 'helvetica'
      const size = isMono ? opts.fontSize * 0.88 : opts.fontSize

      let style: 'normal' | 'bold' | 'italic' | 'bolditalic' = baseStyle
      if (token.kind === 'bold') {
        style = baseStyle === 'italic' ? 'bolditalic' : 'bold'
      } else if (token.kind === 'italic') {
        style = baseStyle === 'bold' ? 'bolditalic' : 'italic'
      } else if (token.kind === 'bolditalic') {
        style = 'bolditalic'
      } else if (isMono) {
        style = 'normal'
      }

      this.doc.setFont(font, style)
      this.doc.setFontSize(size)

      // Keep short inline code spans as a single unbroken pill so spaces stay inside one pill
      const extraPadding = token.kind === 'code' ? 1.8 : 0
      if (token.kind === 'code') {
        const fullWidth = this.doc.getTextWidth(token.text) + extraPadding
        if (fullWidth <= opts.maxWidth) {
          pushPiece({
            kind: token.kind,
            text: token.text,
            url: token.url,
            width: fullWidth,
            font,
            style,
            size,
          })
          continue
        }
      }

      // Split into word/space chunks so long spans wrap naturally
      const segments = token.text.split(/(\s+)/).filter((s) => s.length > 0)
      for (const seg of segments) {
        const w = this.doc.getTextWidth(seg) + extraPadding

        if (w > opts.maxWidth && seg.trim().length > 0) {
          // Break unusually long unspaced tokens (like long URLs or identifiers)
          const broken = this.doc.splitTextToSize(seg, opts.maxWidth - extraPadding) as string[]
          for (const part of broken) {
            pushPiece({
              kind: token.kind,
              text: part,
              url: token.url,
              width: this.doc.getTextWidth(part) + extraPadding,
              font,
              style,
              size,
            })
          }
        } else {
          pushPiece({
            kind: token.kind,
            text: seg,
            url: token.url,
            width: w,
            font,
            style,
            size,
          })
        }
      }
    }

    return lines.filter((line, idx) => line.length > 0 || idx === 0)
  }

  /**
   * Render rich wrapped Markdown text at the given indent with proper styling, pills, and clickable links.
   */
  private renderRichText(
    rawText: string,
    opts: {
      fontSize?: number
      baseStyle?: 'normal' | 'bold' | 'italic' | 'bolditalic'
      color?: RGB
      lineHeightFactor?: number
      indentX?: number
      rightPad?: number
      afterSpace?: number
      prefix?: {
        text: string
        color?: RGB
        style?: 'normal' | 'bold'
        offsetX: number
      }
    } = {}
  ): void {
    const fontSize = opts.fontSize ?? 10.2
    const color = opts.color ?? PALETTE.body
    const lineHeightFactor = opts.lineHeightFactor ?? 1.52
    const indentX = opts.indentX ?? 0
    const rightPad = opts.rightPad ?? 0
    const lineHeightMm = fontSize * PT_TO_MM * lineHeightFactor
    const usableWidth = Math.max(20, this.contentWidth - indentX - rightPad)

    const lines = this.layoutRichLines(rawText, {
      fontSize,
      baseStyle: opts.baseStyle,
      maxWidth: usableWidth,
    })

    lines.forEach((pieces, lineIdx) => {
      this.ensureSpace(lineHeightMm)

      if (lineIdx === 0 && opts.prefix) {
        this.doc.setFont('helvetica', opts.prefix.style ?? 'bold')
        this.doc.setFontSize(fontSize)
        this.doc.setTextColor(...(opts.prefix.color ?? PALETTE.primary))
        this.doc.text(opts.prefix.text, this.marginX + opts.prefix.offsetX, this.y)
      }

      let x = this.marginX + indentX
      for (const piece of pieces) {
        this.doc.setFont(piece.font, piece.style)
        this.doc.setFontSize(piece.size)

        if (piece.kind === 'code') {
          const textW = this.doc.getTextWidth(piece.text)
          const pillH = piece.size * PT_TO_MM * 1.34
          const pillY = this.y - piece.size * PT_TO_MM * 0.96
          this.doc.setFillColor(...PALETTE.codePill)
          this.doc.roundedRect(x, pillY, textW + 1.8, pillH, 0.85, 0.85, 'F')
          this.doc.setTextColor(...PALETTE.ink)
          this.doc.text(piece.text, x + 0.9, this.y)
          x += textW + 1.8
        } else if (piece.kind === 'link' && piece.url) {
          this.doc.setTextColor(...PALETTE.primary)
          this.doc.textWithLink(piece.text, x, this.y, { url: piece.url })
          const textW = this.doc.getTextWidth(piece.text)
          this.doc.setDrawColor(...PALETTE.primary)
          this.doc.setLineWidth(0.15)
          this.doc.line(x, this.y + 0.55, x + textW, this.y + 0.55)
          x += textW
        } else if (piece.kind === 'math') {
          this.doc.setTextColor(...PALETTE.ink)
          this.doc.text(piece.text, x, this.y)
          x += piece.width
        } else {
          this.doc.setTextColor(...color)
          this.doc.text(piece.text, x, this.y)
          x += piece.width
        }
      }

      this.y += lineHeightMm
    })

    if (opts.afterSpace) {
      this.y += opts.afterSpace
    }
  }

  /**
   * Render a dark terminal-style fenced code or display math block with language header bar.
   */
  private renderCodeBlock(codeLines: string[], label: string): void {
    const fontSize = 8.6
    const lineHeightMm = fontSize * PT_TO_MM * 1.45
    const padX = 4
    const padY = 3.5
    const headerH = label ? 6.2 : 0
    const innerWidth = this.contentWidth - padX * 2

    this.doc.setFont('courier', 'normal')
    this.doc.setFontSize(fontSize)

    const wrappedLines: string[] = []
    for (const raw of codeLines) {
      const clean = sanitizePdfText(raw)
      if (!clean) {
        wrappedLines.push('')
        continue
      }
      const split = this.doc.splitTextToSize(clean, innerWidth) as string[]
      wrappedLines.push(...split)
    }

    if (wrappedLines.length === 0) return

    this.y += 1.5
    let lineCursor = 0
    let isFirstSlice = true

    while (lineCursor < wrappedLines.length) {
      const topBarH = isFirstSlice ? headerH : 0
      const minBlockH = topBarH + padY * 2 + lineHeightMm * 2
      this.ensureSpace(minBlockH)

      const availableH = this.maxY - this.y - topBarH - padY * 2
      const linesThatFit = Math.max(1, Math.floor(availableH / lineHeightMm))
      const slice = wrappedLines.slice(lineCursor, lineCursor + linesThatFit)
      const boxH = topBarH + padY * 2 + slice.length * lineHeightMm

      // Dark container
      this.doc.setFillColor(...PALETTE.terminalBg)
      this.doc.roundedRect(this.marginX, this.y, this.contentWidth, boxH, 1.8, 1.8, 'F')

      // Language header strip on first slice
      if (topBarH > 0) {
        this.doc.setFillColor(...PALETTE.terminalBar)
        this.doc.roundedRect(this.marginX, this.y, this.contentWidth, topBarH, 1.8, 1.8, 'F')
        // Square off bottom corners of header bar
        this.doc.rect(this.marginX, this.y + topBarH - 1.5, this.contentWidth, 1.5, 'F')

        this.doc.setFont('helvetica', 'bold')
        this.doc.setFontSize(7.2)
        this.doc.setTextColor(...PALETTE.terminalMuted)
        this.doc.text(sanitizePdfText(label).toUpperCase(), this.marginX + padX, this.y + 4.2)
      }

      // Code lines
      this.doc.setFont('courier', 'normal')
      this.doc.setFontSize(fontSize)
      this.doc.setTextColor(...PALETTE.terminalText)
      let codeY = this.y + topBarH + padY + fontSize * PT_TO_MM * 0.85
      for (const ln of slice) {
        if (ln) {
          this.doc.text(ln, this.marginX + padX, codeY)
        }
        codeY += lineHeightMm
      }

      this.y += boxH + 3.5
      lineCursor += slice.length
      isFirstSlice = false
    }
  }

  /**
   * Render a warm stone blockquote card with terracotta accent stripe.
   */
  private renderBlockquote(quoteLines: string[]): void {
    const combined = quoteLines.join(' ').trim()
    if (!combined) return

    const fontSize = 9.8
    const lineHeightMm = fontSize * PT_TO_MM * 1.5
    const padX = 5
    const padY = 3.2
    const innerWidth = this.contentWidth - padX * 2 - 2

    const wrapped = this.layoutRichLines(combined, {
      fontSize,
      baseStyle: 'italic',
      maxWidth: innerWidth,
    })

    const boxH = wrapped.length * lineHeightMm + padY * 2
    this.ensureSpace(Math.min(boxH, 40))

    const boxTop = this.y
    this.doc.setFillColor(...PALETTE.stone)
    this.doc.roundedRect(this.marginX, boxTop, this.contentWidth, boxH, 1.4, 1.4, 'F')
    this.doc.setFillColor(...PALETTE.primary)
    this.doc.rect(this.marginX, boxTop, 1.2, boxH, 'F')

    this.y = boxTop + padY + fontSize * PT_TO_MM * 0.85
    this.renderRichText(combined, {
      fontSize,
      baseStyle: 'italic',
      color: PALETTE.muted,
      lineHeightFactor: 1.5,
      indentX: padX + 1.2,
      rightPad: padX,
    })
    this.y = Math.max(this.y, boxTop + boxH) + 3
  }

  /**
   * Render a Markdown table with styled header row, zebra striping, wrapped cells,
   * and automatic header repetition across page breaks.
   */
  private renderTable(headers: string[], rows: string[][]): void {
    const colCount = Math.max(headers.length, ...rows.map((r) => r.length))
    if (colCount === 0) return

    const colWidth = this.contentWidth / colCount
    const cellPadX = 2.6
    const cellPadY = 2.4
    const fontSize = 8.8
    const lineHeightMm = fontSize * PT_TO_MM * 1.42

    const measureRow = (cells: string[], isHeader: boolean) => {
      this.doc.setFont('helvetica', isHeader ? 'bold' : 'normal')
      this.doc.setFontSize(fontSize)
      const wrappedCells = Array.from({ length: colCount }, (_, idx) => {
        const raw = sanitizePdfText(cells[idx] || '').replace(/\*\*(.*?)\*\*/g, '$1').replace(/`(.*?)`/g, '$1')
        return this.doc.splitTextToSize(raw, colWidth - cellPadX * 2) as string[]
      })
      const maxLines = Math.max(1, ...wrappedCells.map((c) => c.length))
      return {
        wrappedCells,
        height: maxLines * lineHeightMm + cellPadY * 2,
      }
    }

    const drawRow = (
      measured: { wrappedCells: string[][]; height: number },
      opts: { isHeader: boolean; zebra: boolean }
    ) => {
      const rowTop = this.y
      if (opts.isHeader) {
        this.doc.setFillColor(...PALETTE.stone)
        this.doc.rect(this.marginX, rowTop, this.contentWidth, measured.height, 'F')
      } else if (opts.zebra) {
        this.doc.setFillColor(...PALETTE.stoneAlt)
        this.doc.rect(this.marginX, rowTop, this.contentWidth, measured.height, 'F')
      }

      this.doc.setDrawColor(...PALETTE.border)
      this.doc.setLineWidth(opts.isHeader ? 0.35 : 0.18)
      this.doc.rect(this.marginX, rowTop, this.contentWidth, measured.height, 'S')

      this.doc.setFont('helvetica', opts.isHeader ? 'bold' : 'normal')
      this.doc.setFontSize(fontSize)
      this.doc.setTextColor(...(opts.isHeader ? PALETTE.ink : PALETTE.body))

      measured.wrappedCells.forEach((lines, colIdx) => {
        const cellX = this.marginX + colIdx * colWidth
        if (colIdx > 0) {
          this.doc.setDrawColor(...PALETTE.border)
          this.doc.setLineWidth(0.15)
          this.doc.line(cellX, rowTop, cellX, rowTop + measured.height)
        }
        let textY = rowTop + cellPadY + fontSize * PT_TO_MM * 0.85
        for (const ln of lines) {
          this.doc.text(ln, cellX + cellPadX, textY)
          textY += lineHeightMm
        }
      })

      this.y = rowTop + measured.height
    }

    this.y += 1.5
    const headerMeasured = measureRow(headers, true)
    const firstRowMeasured = rows[0] ? measureRow(rows[0], false) : null
    this.ensureSpace(headerMeasured.height + (firstRowMeasured?.height ?? 0))
    drawRow(headerMeasured, { isHeader: true, zebra: false })

    rows.forEach((row, idx) => {
      const measured = measureRow(row, false)
      const broke = this.ensureSpace(measured.height)
      if (broke) {
        drawRow(headerMeasured, { isHeader: true, zebra: false })
      }
      drawRow(measured, { isHeader: false, zebra: idx % 2 === 1 })
    })

    this.y += 4
  }

  /**
   * Render a clean heading with orphan protection so headings never sit stranded at page bottom.
   */
  private renderHeading(level: 1 | 2 | 3 | 4, text: string): void {
    const clean = text.replace(/^#+\s+/, '').trim()
    if (!clean) return

    const specs = {
      1: { size: 14.5, before: 6, after: 4.5, underline: true, color: PALETTE.ink },
      2: { size: 12.2, before: 5.5, after: 4.2, underline: true, color: PALETTE.ink },
      3: { size: 10.8, before: 4.2, after: 2.2, underline: false, color: PALETTE.primary },
      4: { size: 10.2, before: 3.2, after: 1.8, underline: false, color: PALETTE.ink },
    }[level]

    // Keep heading together with at least 2 following body lines
    this.ensureSpace(specs.before + specs.size * PT_TO_MM * 2.8 + 14)
    this.y += specs.before

    this.renderRichText(clean, {
      fontSize: specs.size,
      baseStyle: 'bold',
      color: specs.color,
      lineHeightFactor: 1.25,
    })

    if (specs.underline) {
      const ruleY = this.y - 2.2
      this.doc.setDrawColor(...PALETTE.border)
      this.doc.setLineWidth(0.25)
      this.doc.line(this.marginX, ruleY, this.pageWidth - this.marginX, ruleY)
      // Short terracotta accent notch on the left
      this.doc.setDrawColor(...PALETTE.primary)
      this.doc.setLineWidth(0.7)
      this.doc.line(this.marginX, ruleY, this.marginX + 18, ruleY)
    }

    this.y += specs.after
  }

  /**
   * Parse and render Markdown content into structured PDF blocks.
   */
  private parseMarkdown(text: string): void {
    const lines = text.replace(/\r\n/g, '\n').split('\n')
    let i = 0

    while (i < lines.length) {
      const line = lines[i]
      const trimmed = line.trim()

      // Empty line
      if (!trimmed) {
        this.y += 2.2
        i++
        continue
      }

      // Display math block $$ ... $$
      if (trimmed === '$$') {
        const mathLines: string[] = []
        i++
        while (i < lines.length && lines[i].trim() !== '$$') {
          mathLines.push(lines[i])
          i++
        }
        i++ // consume closing $$
        this.renderCodeBlock(mathLines, 'MATH')
        continue
      }

      // Fenced code block ```lang ... ```
      const fenceMatch = trimmed.match(/^```(.*)$/)
      if (fenceMatch) {
        const lang = fenceMatch[1].trim() || 'CODE'
        const codeLines: string[] = []
        i++
        while (i < lines.length && !lines[i].trim().startsWith('```')) {
          codeLines.push(lines[i])
          i++
        }
        i++ // consume closing ```
        this.renderCodeBlock(codeLines, lang)
        continue
      }

      // Markdown table (header row + separator row)
      if (
        trimmed.includes('|') &&
        i + 1 < lines.length &&
        isTableSeparatorRow(lines[i + 1])
      ) {
        const headers = parseTableRow(line)
        const rows: string[][] = []
        i += 2
        while (i < lines.length && lines[i].trim().includes('|') && !isTableSeparatorRow(lines[i])) {
          rows.push(parseTableRow(lines[i]))
          i++
        }
        this.renderTable(headers, rows)
        continue
      }

      // Blockquote (group consecutive > lines)
      if (/^>\s?/.test(trimmed)) {
        const quoteLines: string[] = []
        while (i < lines.length && /^>\s?/.test(lines[i].trim())) {
          quoteLines.push(lines[i].trim().replace(/^>\s?/, ''))
          i++
        }
        this.renderBlockquote(quoteLines)
        continue
      }

      // Headings H1–H4
      const headingMatch = trimmed.match(/^(#{1,4})\s+(.+)$/)
      if (headingMatch) {
        const level = Math.min(4, headingMatch[1].length) as 1 | 2 | 3 | 4
        this.renderHeading(level, headingMatch[2])
        i++
        continue
      }

      // Horizontal rule
      if (/^(\*{3,}|-{3,}|_{3,})$/.test(trimmed)) {
        this.ensureSpace(8)
        this.y += 3
        this.doc.setDrawColor(...PALETTE.border)
        this.doc.setLineWidth(0.25)
        this.doc.line(this.marginX, this.y, this.pageWidth - this.marginX, this.y)
        this.y += 4.5
        i++
        continue
      }

      // Bulleted list item (supports nesting via leading spaces)
      const bulletMatch = line.match(/^(\s*)[-*+]\s+(.+)$/)
      if (bulletMatch) {
        const depth = Math.min(3, Math.floor(bulletMatch[1].length / 2))
        const baseOffset = 3 + depth * 5
        this.renderRichText(bulletMatch[2].trim(), {
          fontSize: 10.1,
          color: PALETTE.body,
          indentX: baseOffset + 4.5,
          afterSpace: 1.1,
          prefix: {
            text: depth === 0 ? '•' : '–',
            color: PALETTE.primary,
            style: 'bold',
            offsetX: baseOffset,
          },
        })
        i++
        continue
      }

      // Numbered / lettered list item
      const orderedMatch = line.match(/^(\s*)(\d+\.|[a-zA-Z]\.)\s+(.+)$/)
      if (orderedMatch) {
        const depth = Math.min(3, Math.floor(orderedMatch[1].length / 2))
        const marker = orderedMatch[2]
        const baseOffset = 2.5 + depth * 5
        const markerGap = Math.max(6, marker.length * 2.2 + 2.5)
        this.renderRichText(orderedMatch[3].trim(), {
          fontSize: 10.1,
          color: PALETTE.body,
          indentX: baseOffset + markerGap,
          afterSpace: 1.2,
          prefix: {
            text: marker,
            color: PALETTE.primary,
            style: 'bold',
            offsetX: baseOffset,
          },
        })
        i++
        continue
      }

      // Paragraph (combine adjacent plain lines)
      const paraLines: string[] = [trimmed]
      i++
      while (
        i < lines.length &&
        lines[i].trim() !== '' &&
        !/^(#{1,4}\s+|```|\$\$|>\s?|\s*[-*+]\s+|\s*(?:\d+|[a-zA-Z])\.\s+|(\*{3,}|-{3,}|_{3,})$)/.test(
          lines[i]
        ) &&
        !(lines[i].includes('|') && i + 1 < lines.length && isTableSeparatorRow(lines[i + 1]))
      ) {
        paraLines.push(lines[i].trim())
        i++
      }

      this.renderRichText(paraLines.join(' '), {
        fontSize: 10.2,
        color: PALETTE.body,
        afterSpace: 2.2,
      })
    }
  }

  /**
   * Render Referenced Sources on its own dedicated final page, keeping each
   * source title and URL grouped together so an entry never splits across pages.
   */
  private renderSourcesSection(sources: PDFSourceItem[]): void {
    const valid = sources.filter((s) => s.url && /^https?:\/\//i.test(s.url)).slice(0, 12)
    if (valid.length === 0) return

    // Always place Referenced Sources on its own dedicated final page
    this.doc.addPage()
    this.y = this.marginTop + 1

    this.renderHeading(1, 'Referenced Sources')
    this.renderRichText(
      `${valid.length} source${valid.length === 1 ? '' : 's'} consulted during this search — click any title to open.`,
      {
        fontSize: 8.8,
        color: PALETTE.muted,
        lineHeightFactor: 1.4,
        afterSpace: 4.5,
      }
    )

    const titleFontSize = 9.6
    const urlFontSize = 7.8
    const titleLineH = titleFontSize * PT_TO_MM * 1.48
    const urlLineH = urlFontSize * PT_TO_MM * 1.38
    const indentX = 9.5
    const usableW = this.contentWidth - indentX - 3

    valid.forEach((src, idx) => {
      const label = sanitizePdfText(src.title?.trim() || src.url)
      const displayUrl = sanitizePdfText(src.url)
      const showUrlLine = Boolean(src.title?.trim() && src.title.trim() !== src.url)

      const titleLines = this.layoutRichLines(`[${label}](${src.url})`, {
        fontSize: titleFontSize,
        maxWidth: usableW,
      })
      const urlLines = showUrlLine
        ? this.layoutRichLines(displayUrl, {
            fontSize: urlFontSize,
            maxWidth: usableW,
          })
        : []

      const entryHeight =
        titleLines.length * titleLineH +
        (showUrlLine ? urlLines.length * urlLineH + 0.5 : 0) +
        4.2

      // Keep title + URL atomic so a source entry never splits across pages
      this.ensureSpace(entryHeight)

      const rowTop = this.y
      // Warm numbered pill badge
      const badgeW = 6.2
      const badgeH = 4.6
      const badgeY = rowTop - 3.3
      this.doc.setFillColor(...PALETTE.stone)
      this.doc.setDrawColor(...PALETTE.border)
      this.doc.setLineWidth(0.2)
      this.doc.roundedRect(this.marginX, badgeY, badgeW, badgeH, 1, 1, 'FD')

      const numText = String(idx + 1)
      this.doc.setFont('helvetica', 'bold')
      this.doc.setFontSize(7.8)
      this.doc.setTextColor(...PALETTE.primary)
      const numW = this.doc.getTextWidth(numText)
      this.doc.text(numText, this.marginX + (badgeW - numW) / 2, rowTop - 0.15)

      this.renderRichText(`[${label}](${src.url})`, {
        fontSize: titleFontSize,
        color: PALETTE.body,
        lineHeightFactor: 1.48,
        indentX,
        rightPad: 3,
        afterSpace: showUrlLine ? 0.3 : 1.4,
      })

      if (showUrlLine) {
        this.renderRichText(displayUrl, {
          fontSize: urlFontSize,
          color: PALETTE.muted,
          lineHeightFactor: 1.38,
          indentX,
          rightPad: 3,
          afterSpace: 1.6,
        })
      }

      if (idx < valid.length - 1) {
        this.doc.setDrawColor(...PALETTE.border)
        this.doc.setLineWidth(0.14)
        this.doc.line(this.marginX + indentX, this.y, this.pageWidth - this.marginX, this.y)
        this.y += 3.2
      }
    })
  }

  private extractTitle(text: string): string {
    const headerMatch = text.match(/^#\s+(.+)$/m)
    if (headerMatch) {
      return headerMatch[1].trim()
    }
    const lines = text.split('\n').filter((line) => line.trim().length > 0)
    if (lines.length > 0) {
      const firstLine = lines[0].replace(/^#+\s*/, '').replace(/[*_`]/g, '').trim()
      if (firstLine.length <= 80 && !firstLine.includes('.')) {
        return firstLine
      }
    }
    return text.replace(/[#*_`]/g, '').trim().split(/\s+/).slice(0, 7).join(' ') || 'AI Analysis Report'
  }

  private createSafeFilename(title: string, prefix: string = 'cognito-ai-search'): string {
    const cleanTitle = title
      .replace(/[#*_`]/g, '')
      .replace(/[^\w\s-]/g, '')
      .replace(/\s+/g, '-')
      .toLowerCase()
      .replace(/^-+|-+$/g, '')
      .substring(0, 50)

    return `${prefix}-${cleanTitle || 'report'}.pdf`
  }

  /**
   * Build the full PDF document (without calling doc.save, useful for tests and previews).
   */
  public buildDocument(markdownContent: string, options: PDFGenerationOptions = {}): string {
    const resolvedTitle = options.title || options.query || this.extractTitle(markdownContent)
    this.reportTitle = sanitizePdfText(resolvedTitle)
    const filename = options.filename || this.createSafeFilename(resolvedTitle)

    // Strip duplicate top H1 if it matches the cover title
    let bodyContent = markdownContent
    const firstH1 = bodyContent.match(/^\s*#\s+(.+)\n?/)
    if (firstH1 && firstH1[1].trim().toLowerCase() === resolvedTitle.trim().toLowerCase()) {
      bodyContent = bodyContent.slice(firstH1[0].length)
    }

    this.drawCoverHeader({ ...options, resolvedTitle })
    this.parseMarkdown(bodyContent)

    if (options.sources && options.sources.length > 0) {
      this.renderSourcesSection(options.sources)
    }

    this.applyRunningHeadersAndFooters()
    return filename
  }

  /**
   * Generate and download PDF from markdown content.
   */
  public async generatePDF(
    markdownContent: string,
    options: PDFGenerationOptions = {}
  ): Promise<void> {
    try {
      const filename = this.buildDocument(markdownContent, options)
      this.doc.save(filename)
    } catch (error) {
      console.error('Failed to generate PDF:', error)
      throw new Error('PDF generation failed')
    }
  }
}

/**
 * Convenience function to generate PDF from markdown.
 */
export async function generateMarkdownPDF(
  markdownContent: string,
  options: PDFGenerationOptions = {},
  docInstance?: jsPDF
): Promise<void> {
  const jsPDF = (await import('jspdf')).default
  const doc = docInstance || new jsPDF({ unit: 'mm', format: 'a4', orientation: 'portrait' })
  const generator = new MarkdownPDFGenerator(doc)
  await generator.generatePDF(markdownContent, options)
}
