import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { jsPDF } from 'jspdf'
import { MarkdownPDFGenerator, parseInlineTokens } from '../lib/pdf-generator'

describe('lib/pdf-generator', () => {
  it('parses inline markdown links, bold, italic, code, and math tokens accurately', () => {
    const tokens = parseInlineTokens(
      'Compare **Qwen 4** with *Gemma 4*, check `pnpm build`, read [Docs](https://example.com/docs), and note $O(n)$.'
    )

    assert.ok(tokens.some((t) => t.kind === 'bold' && t.text === 'Qwen 4'))
    assert.ok(tokens.some((t) => t.kind === 'italic' && t.text === 'Gemma 4'))
    assert.ok(tokens.some((t) => t.kind === 'code' && t.text === 'pnpm build'))
    assert.ok(tokens.some((t) => t.kind === 'link' && t.text === 'Docs' && t.url === 'https://example.com/docs'))
    assert.ok(tokens.some((t) => t.kind === 'math' && t.text === 'O(n)'))
  })

  it('builds a valid multi-page PDF with tables, code blocks, blockquotes, and sources', () => {
    const doc = new jsPDF({ unit: 'mm', format: 'a4', orientation: 'portrait' })
    const generator = new MarkdownPDFGenerator(doc)

    const sampleMarkdown = `
## Executive Summary

**Cognito AI Search** combines private web search via [SearXNG](https://docs.searxng.org) with local open-weight models like \`qwen4:35b-a3b\` and *Gemma 4*.

> Privacy does not have to mean sacrificing speed or polish. Running inference locally keeps every query on your own hardware.

### Architecture Comparison

| Model Family | Active Params | Context | License |
| --- | --- | --- | --- |
| Qwen4-35B-A3B | 3B MoE | 1M tokens | Apache 2.0 |
| Gemma 4 26B A4B | 4B MoE | 256K tokens | Apache 2.0 |
| DeepSeek-V4.1 Flash | MoE | 1M tokens | MIT |

### Quick Docker Setup

\`\`\`bash
docker run -d \\
  -p 3000:3000 \\
  -e OLLAMA_API_URL="http://127.0.0.1:11434" \\
  -e SEARXNG_API_URL="http://127.0.0.1:8888" \\
  kekepower/cognito-ai-search:latest
\`\`\`

### Key Takeaways

1. **Zero tracking**: Queries stay between your browser and your own containers.
2. **Flexible backends**: Works with Ollama, vLLM, LM Studio, and Open WebUI.
   - Supports dynamic live model switching without restarting containers.
   - Optional local document RAG supports Markdown, text, HTML, and PDF files.
`

    const filename = generator.buildDocument(sampleMarkdown, {
      title: 'Private Local AI Search in 2026',
      subtitle: 'AI Search Summary Report',
      query: 'best open-weight local LLM search stack 2026',
      model: 'qwen4:35b-a3b',
      sources: [
        { title: 'SearXNG Documentation', url: 'https://docs.searxng.org' },
        { title: 'Cognito AI Search Repository', url: 'https://github.com/kekePower/cognito-ai-search' },
      ],
      includeTimestamp: true,
    })

    assert.equal(filename, 'cognito-ai-search-private-local-ai-search-in-2026.pdf')
    assert.ok(doc.getNumberOfPages() >= 2, 'Referenced Sources should be placed on its own final page')
    const pdfBytes = doc.output('arraybuffer')
    assert.ok(pdfBytes.byteLength > 2000)
    const header = Buffer.from(pdfBytes.slice(0, 5)).toString('ascii')
    assert.equal(header, '%PDF-')
  })
})
