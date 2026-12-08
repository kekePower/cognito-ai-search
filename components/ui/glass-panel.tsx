import * as React from "react"
import { cn } from "@/lib/utils"

interface GlassPanelProps extends React.ComponentProps<"div"> {
  variant?: "default" | "subtle" | "strong"
  blur?: "sm" | "md" | "lg"
}

const VARIANTS = {
  default: "bg-background/80 border border-border/50",
  subtle: "bg-background/60 border border-border/30",
  strong: "bg-background/90 border border-border/70",
} as const

const BLUR_CLASSES = {
  sm: "backdrop-blur-sm",
  md: "backdrop-blur-md",
  lg: "backdrop-blur-lg",
} as const

function GlassPanel({
  variant = "default",
  blur = "md",
  className,
  ref,
  ...props
}: GlassPanelProps) {
  return (
    <div
      ref={ref}
      className={cn(
        VARIANTS[variant],
        BLUR_CLASSES[blur],
        "rounded-lg shadow-sm",
        className
      )}
      {...props}
    />
  )
}

export { GlassPanel, type GlassPanelProps }
