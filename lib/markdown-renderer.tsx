'use client'

import { memo, isValidElement, type ReactNode } from 'react'
import { useTheme } from 'next-themes'
import ReactMarkdown, { type Components } from 'react-markdown'
import remarkGfm from 'remark-gfm'
import remarkMath from 'remark-math'
import rehypeKatex from 'rehype-katex'
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter'
import { oneDark, oneLight } from 'react-syntax-highlighter/dist/cjs/styles/prism'
import 'katex/dist/katex.min.css'

interface MarkdownRendererProps {
  content: string
}

function CodeBlock({ children }: { children?: ReactNode }) {
  const { resolvedTheme } = useTheme()
  const code = isValidElement<{ className?: string; children?: ReactNode }>(children)
    ? children.props
    : undefined
  const language = /(?:^|\s)language-([^\s]+)/.exec(code?.className ?? '')?.[1]

  if (!language) {
    return <pre tabIndex={0}>{children}</pre>
  }

  return (
    <SyntaxHighlighter
      style={resolvedTheme === 'dark' ? oneDark : oneLight}
      language={language}
      tabIndex={0}
    >
      {String(code?.children ?? '').replace(/\n$/, '')}
    </SyntaxHighlighter>
  )
}

const REMARK_PLUGINS = [remarkGfm, remarkMath]
const REHYPE_PLUGINS: Parameters<typeof ReactMarkdown>[0]['rehypePlugins'] = [
  [rehypeKatex, { throwOnError: false, errorColor: '#FF5733' }],
]

// Hoisted to module scope so component identities stay stable across parent re-renders
// and ReactMarkdown never unmounts/remounts the rendered DOM tree.
const MARKDOWN_COMPONENTS: Components = {
  pre: CodeBlock,
  table: ({ children }) => (
    <div className="overflow-x-auto my-4" tabIndex={0}>
      <table>{children}</table>
    </div>
  ),
  h1: ({ children }) => (
    <h1 className="text-2xl font-bold mb-4 mt-6 first:mt-0 text-foreground">{children}</h1>
  ),
  h2: ({ children }) => (
    <h2 className="text-xl font-semibold mb-3 mt-5 text-foreground">{children}</h2>
  ),
  h3: ({ children }) => (
    <h3 className="text-lg font-medium mb-2 mt-4 text-foreground">{children}</h3>
  ),
  ul: ({ children }) => (
    <ul className="list-disc list-inside space-y-1 mb-4 ml-4">{children}</ul>
  ),
  ol: ({ children }) => (
    <ol className="list-decimal list-inside space-y-1 mb-4 ml-4">{children}</ol>
  ),
  li: ({ children }) => (
    <li className="text-foreground/90 leading-relaxed">{children}</li>
  ),
  p: ({ children }) => (
    <p className="mb-4 leading-relaxed text-foreground/90">{children}</p>
  ),
  blockquote: ({ children }) => (
    <blockquote className="border-l border-primary/45 pl-4 py-2 mb-4 bg-muted/20 rounded-r-lg italic text-muted-foreground">
      {children}
    </blockquote>
  ),
  a: ({ children, href }) => (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="hover:text-foreground"
    >
      {children}
    </a>
  ),
  hr: () => <hr className="my-6 border-border/30" />,
  strong: ({ children }) => (
    <strong className="font-semibold text-foreground">{children}</strong>
  ),
  em: ({ children }) => <em className="italic text-foreground/90">{children}</em>,
}

export const MarkdownRenderer = memo(function MarkdownRenderer({
  content,
}: MarkdownRendererProps) {
  return (
    <div className="reading-content markdown-content">
      <ReactMarkdown
        remarkPlugins={REMARK_PLUGINS}
        rehypePlugins={REHYPE_PLUGINS}
        components={MARKDOWN_COMPONENTS}
      >
        {content}
      </ReactMarkdown>
    </div>
  )
})
