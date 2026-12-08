import * as React from "react"
import { cn } from "@/lib/utils"

interface SectionHeaderProps extends React.ComponentProps<"div"> {
  title: string
  subtitle?: string
  icon?: React.ReactNode
  action?: React.ReactNode
  size?: "sm" | "md" | "lg" | "xl"
  align?: "left" | "center" | "right"
}

const SIZE_CLASSES = {
  sm: {
    title: "text-lg font-semibold",
    subtitle: "text-sm text-muted-foreground",
    gap: "gap-2",
  },
  md: {
    title: "text-xl font-semibold",
    subtitle: "text-base text-muted-foreground",
    gap: "gap-3",
  },
  lg: {
    title: "text-2xl font-bold",
    subtitle: "text-lg text-muted-foreground",
    gap: "gap-4",
  },
  xl: {
    title: "text-3xl md:text-4xl font-bold tracking-tight",
    subtitle: "text-xl text-muted-foreground",
    gap: "gap-4",
  },
} as const

const ALIGN_CLASSES = {
  left: "text-left",
  center: "text-center",
  right: "text-right",
} as const

const FLEX_ALIGN_CLASSES = {
  left: "justify-start",
  center: "justify-center",
  right: "justify-end",
} as const

function SectionHeader({
  title,
  subtitle,
  icon,
  action,
  size = "md",
  align = "left",
  className,
  ref,
  ...props
}: SectionHeaderProps) {
  const styles = SIZE_CLASSES[size]

  return (
    <div
      ref={ref}
      className={cn(
        "flex items-start",
        action ? "justify-between" : FLEX_ALIGN_CLASSES[align],
        className
      )}
      {...props}
    >
      <div className={cn("flex items-start", styles.gap)}>
        {icon && <div className="shrink-0 mt-1">{icon}</div>}

        <div className={cn("space-y-1", ALIGN_CLASSES[align])}>
          <h2 className={cn(styles.title, "text-foreground")}>{title}</h2>
          {subtitle && <p className={styles.subtitle}>{subtitle}</p>}
        </div>
      </div>

      {action && <div className="shrink-0">{action}</div>}
    </div>
  )
}

export { SectionHeader, type SectionHeaderProps }
