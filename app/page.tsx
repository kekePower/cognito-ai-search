import { Suspense } from "react"
import { SiteHeader } from "@/components/layout/site-header"
import { SearchClientWrapper } from "@/components/search/search-client-wrapper"
import { Search } from "lucide-react"

// Loading skeleton for the search container
function SearchContainerSkeleton() {
  return (
    <div className="w-full max-w-6xl mx-auto">
      {/* Header skeleton */}
      <div className="surface-panel rounded-md p-8 mb-8">
        <div className="text-center mb-6">
          <div className="flex items-center justify-center gap-3 mb-4">
            <Search className="text-primary h-8 w-8" />
            <div className="h-8 w-48 bg-muted rounded-md motion-safe:animate-pulse"></div>
          </div>
          <div className="h-6 w-96 max-w-full bg-muted rounded-md motion-safe:animate-pulse mx-auto"></div>
        </div>

        {/* Search form skeleton */}
        <div className="max-w-6xl mx-auto mb-6">
          <div className="relative flex items-center gap-2">
            <div className="h-16 flex-grow bg-muted rounded-md motion-safe:animate-pulse"></div>
            <div className="h-16 w-16 bg-muted rounded-md motion-safe:animate-pulse"></div>
          </div>
        </div>

        {/* Always show suggestions skeleton to maintain layout */}
        <div className="max-w-6xl mx-auto mb-6">
          <div className="flex items-center justify-between mb-4">
            <div className="h-6 w-48 bg-muted rounded-md motion-safe:animate-pulse"></div>
            <div className="h-8 w-20 bg-muted rounded-md motion-safe:animate-pulse"></div>
          </div>
          <div className="flex flex-wrap gap-2">
            {[...Array(4)].map((_, i) => (
              <div 
                key={i} 
                className="h-8 bg-muted rounded-md motion-safe:animate-pulse"
                style={{ width: `${120 + (i * 20)}px` }}
              />
            ))}
          </div>
        </div>

        {/* Feature boxes skeleton */}
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-6">
            <div className="h-8 w-80 max-w-full bg-muted rounded-md motion-safe:animate-pulse mx-auto mb-3"></div>
            <div className="h-6 w-96 max-w-full bg-muted rounded-md motion-safe:animate-pulse mx-auto"></div>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {[...Array(2)].map((_, i) => (
              <div key={i} className="flex items-start p-6 rounded-md border bg-card">
                <div className="mr-4 mt-1 bg-muted p-3 rounded-md w-12 h-12 motion-safe:animate-pulse"></div>
                <div className="flex-1">
                  <div className="h-6 w-40 bg-muted rounded-md motion-safe:animate-pulse mb-2"></div>
                  <div className="space-y-2">
                    <div className="h-4 w-full bg-muted rounded-md motion-safe:animate-pulse"></div>
                    <div className="h-4 w-3/4 bg-muted rounded-md motion-safe:animate-pulse"></div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}

export default function HomePage() {
  return (
    <div className="flex flex-col transition-colors duration-300">
      {/* Header */}
      <SiteHeader />

      {/* Main Content */}
      <main className="flex-1">
        <div className="container mx-auto px-4 py-8">
          {/* Search box gets priority placement */}
          <div>
            <Suspense fallback={<SearchContainerSkeleton />}>
              <SearchClientWrapper />
            </Suspense>
          </div>
        </div>
      </main>
    </div>
  )
}
