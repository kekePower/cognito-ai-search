import * as React from "react"
import { Card, CardHeader, CardContent, CardFooter } from "./card"
import { Skeleton } from "./skeleton"
import { cn } from "@/lib/utils"

interface LoadingCardProps extends React.ComponentProps<"div"> {
  showHeader?: boolean
  showFooter?: boolean
  headerHeight?: "sm" | "md" | "lg"
  contentLines?: number
  footerHeight?: "sm" | "md" | "lg"
}

const HEIGHT_CLASSES = {
  sm: "h-4",
  md: "h-6",
  lg: "h-8",
} as const

function LoadingCard({
  showHeader = true,
  showFooter = false,
  headerHeight = "md",
  contentLines = 3,
  footerHeight = "sm",
  className,
  ref,
  ...props
}: LoadingCardProps) {
  return (
    <Card ref={ref} className={cn("", className)} {...props}>
      {showHeader && (
        <CardHeader className="pb-2">
          <Skeleton className={cn(HEIGHT_CLASSES[headerHeight], "w-32")} />
        </CardHeader>
      )}

      <CardContent>
        <div className="space-y-2">
          {Array.from({ length: contentLines }).map((_, i) => (
            <Skeleton
              key={i}
              className={cn("h-4", i === contentLines - 1 ? "w-3/4" : "w-full")}
            />
          ))}
        </div>
      </CardContent>

      {showFooter && (
        <CardFooter>
          <Skeleton className={cn(HEIGHT_CLASSES[footerHeight], "w-24")} />
        </CardFooter>
      )}
    </Card>
  )
}

export { LoadingCard, type LoadingCardProps }
