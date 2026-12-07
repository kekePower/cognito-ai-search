import { AlertTriangle, Check, Copy, Download, Loader2, RefreshCw } from "lucide-react"
import { Button } from "@/components/ui/button"
import { useState } from "react"
import dynamic from "next/dynamic"

const MarkdownRenderer = dynamic(() => import("@/lib/markdown-renderer").then((module) => module.MarkdownRenderer))

interface AIResponseCardProps {
  response: string;
  isError?: boolean;
  isAiLoading?: boolean; // Renamed from isStreaming
  isOptimizing?: boolean;
  optimizedQuery?: string;
  onRegenerate?: () => void;
}

export default function AIResponseCard({
  response,
  isError = false,
  isAiLoading = false,
  onRegenerate,
}: AIResponseCardProps) {
  // Track clipboard state
  const [copiedToClipboard, setCopiedToClipboard] = useState(false);

  // Copy to clipboard function
  const copyToClipboard = async () => {
    try {
      await navigator.clipboard.writeText(response);
      setCopiedToClipboard(true);
      setTimeout(() => setCopiedToClipboard(false), 2000);
    } catch (err) {
      console.error('Failed to copy to clipboard:', err);
    }
  };

  // Download as PDF function using dedicated module
  const downloadAsPDF = async () => {
    try {
      console.log('[AIResponseCard] Attempting to download PDF for response:', response.substring(0, 100) + '...');
      // Dynamic import to reduce bundle size
      const { generateMarkdownPDF } = await import('@/lib/pdf-generator');
      
      await generateMarkdownPDF(response, {
        headerText: 'Cognito AI Search - Analysis Report',
        includeTimestamp: true
      });
    } catch (err) {
      console.error('Failed to generate PDF:', err);
    }
  };

  return (
    <div className="rounded-md border bg-card p-4 sm:p-6">
      <div className="mb-6 flex items-center justify-between gap-2">
        <div className="flex items-center gap-3">
          <h2 className="text-lg font-semibold text-foreground">
            AI Response
          </h2>
        </div>
        <div className="flex items-center gap-2">
          <div className="whitespace-nowrap rounded border bg-muted px-2 py-1 text-xs font-medium text-muted-foreground sm:px-3">
            Local AI
          </div>
        </div>
      </div>
      
      <div className="relative">
        {isAiLoading ? (
          <div className="space-y-4">
            <div className="flex items-center gap-3 text-primary">
              <Loader2 className="h-5 w-5 animate-spin" />
              <div className="flex items-center gap-2">
                <span className="text-sm font-medium">Analyzing your query</span>
                <div className="flex gap-1">
                  <div className="w-1.5 h-1.5 bg-primary rounded-full motion-safe:animate-bounce" style={{ animationDelay: '0ms' }}></div>
                  <div className="w-1.5 h-1.5 bg-primary rounded-full motion-safe:animate-bounce" style={{ animationDelay: '150ms' }}></div>
                  <div className="w-1.5 h-1.5 bg-primary rounded-full motion-safe:animate-bounce" style={{ animationDelay: '300ms' }}></div>
                </div>
              </div>
            </div>
            
            <div className="space-y-3">
              {[1, 2, 3].map((i) => (
                <div key={i} className="overflow-hidden">
                  <div className="h-4 rounded bg-muted shimmer" />
                </div>
              ))}
            </div>
            
            <div className="rounded-md border bg-muted/45 p-4 mt-4">
              <div className="space-y-2">
                <div className="h-3 rounded w-1/2 bg-muted-foreground/20 shimmer" />
                <div className="h-3 rounded w-3/4 bg-muted-foreground/15 shimmer" />
                <div className="h-3 rounded w-2/3 bg-muted-foreground/10 shimmer" />
              </div>
            </div>
          </div>
        ) : isError ? (
          <div className="rounded-md border border-destructive/30 bg-destructive/10 p-4 sm:p-6">
            <div className="flex items-center gap-3 mb-3">
              <AlertTriangle className="h-5 w-5 text-destructive" />
              <p className="text-destructive font-medium">Error generating response</p>
            </div>
            <p className="text-muted-foreground">{response || "Please try again or refine your search query."}</p>
          </div>
        ) : (
          <div className="relative">
            {response === "AI is generating an optimized search query" ? (
              <div className="flex items-center gap-3 text-primary">
                <Loader2 className="h-5 w-5 animate-spin text-primary" />
                <span className="text-sm font-medium text-foreground">
                  Optimizing the search query
                </span>
              </div>
            ) : (
              <MarkdownRenderer content={response} />
            )}
            
            {isAiLoading && (
              <span className="inline-block h-4 w-2 bg-primary motion-safe:animate-pulse ml-1 rounded-sm" />
            )}
          </div>
        )}
      </div>
      
      {!isAiLoading && response && !isError && response.length > 50 && (
        <div className="flex flex-wrap justify-end gap-2 pt-6">
          <Button 
            variant="outline" 
            size="sm" 
            onClick={copyToClipboard}
            className="border-primary/30 text-primary transition-colors hover:border-primary/50 hover:text-primary/80"
          >
            {copiedToClipboard ? (
              <>
                <Check className="h-3 w-3 mr-2" />
                Copied!
              </>
            ) : (
              <>
                <Copy className="h-3 w-3 mr-2" />
                Copy
              </>
            )}
          </Button>
          
          <Button 
            variant="outline" 
            size="sm" 
            onClick={downloadAsPDF}
            className="border-primary/30 text-primary transition-colors hover:border-primary/50 hover:text-primary/80"
          >
            <Download className="h-3 w-3 mr-2" />
            Download PDF
          </Button>
        </div>
      )}

      {!isAiLoading && onRegenerate && (isError || !response || response.length < 50) && (
        <div className="pt-6 flex justify-end">
          <Button 
            variant="outline" 
            size="sm" 
            onClick={onRegenerate}
            className="border-primary/30 text-primary transition-colors hover:border-primary/50 hover:text-primary/80"
          >
            <RefreshCw className="h-3 w-3 mr-2" />
            Regenerate
          </Button>
        </div>
      )}
    </div>
  )
}
