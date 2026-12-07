import { ExternalLink, Globe, Search } from "lucide-react"

interface SearchResult {
  title: string
  url: string
  content?: string
  // Add any additional fields that might come from the SearXNG API
  parsed_url?: string[]
  img_src?: string
  engine?: string
  score?: number
}

interface SearchResultsProps {
  results: SearchResult[]
  query?: string
}

export default function SearchResults({ results, query = '' }: SearchResultsProps) {
  if (!results || results.length === 0) {
    return (
      <div className="surface-panel rounded-md p-12 text-center">
        <div className="flex flex-col items-center text-body">
          <div className="mb-4">
            <Search className="h-12 w-12 text-primary" />
          </div>
          <p className="mb-2 text-lg font-medium text-foreground">No results found</p>
          <p className="text-sm text-muted-foreground">Search query: "<span className="font-medium text-foreground">{query}</span>"</p>
          <p className="mt-2 text-xs text-muted-foreground">Try a different phrase or fewer constraints.</p>
        </div>
      </div>
    )
  }

  // Function to format the URL for display
  const formatUrl = (url: string) => {
    try {
      const urlObj = new URL(url)
      // Remove protocol and www. for cleaner display
      return urlObj.hostname.replace('www.', '') + urlObj.pathname
    } catch {
      return url
    }
  }

  return (
    <div className="space-y-4 overflow-visible">
      {results.map((result, index) => {
        const displayUrl = result.parsed_url ?
          `${result.parsed_url[1]?.replace('www.', '')}${result.parsed_url[2] || ''}${result.parsed_url[3] || ''}` :
          formatUrl(result.url || '')

        return (
          <div key={index} className="rounded-md border bg-card p-6 transition hover:border-primary/45 motion-safe:hover:-translate-y-px">
            <div className="flex flex-col space-y-3">
              <div className="flex items-center text-sm text-muted-foreground">
                <Globe className="h-3 w-3 mr-2 text-primary" />
                <span className="truncate max-w-[200px] sm:max-w-xs text-muted-foreground font-medium">{displayUrl}</span>
                {result.engine && (
                  <>
                    <span className="mx-2 text-muted-foreground">•</span>
                    <div className="rounded border bg-muted px-2 py-1 text-xs">
                      <span className="font-medium text-muted-foreground">{result.engine}</span>
                    </div>
                  </>
                )}
              </div>

              <h3 className="text-lg font-medium">
                <a
                  href={result.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-start text-foreground transition-colors hover:text-primary hover:underline"
                >
                  {result.title}
                  <ExternalLink className="ml-2 h-4 w-4 shrink-0 mt-0.5 opacity-50 text-primary" />
                </a>
              </h3>

              {result.content && (
                <p className="text-body text-sm line-clamp-3 leading-relaxed">
                  {result.content}
                </p>
              )}

              <div className="flex items-center pt-3">
                <a
                  href={result.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center rounded-md border bg-background px-4 py-2 text-sm font-medium text-primary transition-colors hover:border-primary/50 hover:bg-muted"
                >
                  <span>Open Result</span>
                  <ExternalLink className="ml-2 h-3 w-3" />
                </a>
              </div>
            </div>
          </div>
        )
      })}
    </div>
  )
}
