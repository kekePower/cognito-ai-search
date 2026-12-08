import * as React from "react"
import { cn } from "@/lib/utils"
import { Button } from "./button"

interface EmptyStateProps extends React.ComponentProps<"div"> {
  icon?: React.ReactNode
  title: string
  description?: string
  action?: {
    label: string
    onClick: () => void
    variant?: "default" | "outline" | "ghost"
  }
  size?: "sm" | "md" | "lg"
}

const SIZE_CLASSES = {
  sm: {
    container: "py-8",
    icon: "h-8 w-8",
    title: "text-lg font-medium",
    description: "text-sm text-muted-foreground",
    spacing: "space-y-2",
  },
  md: {
    container: "py-12",
    icon: "h-12 w-12",
    title: "text-xl font-semibold",
    description: "text-base text-muted-foreground",
    spacing: "space-y-3",
  },
  lg: {
    container: "py-16",
    icon: "h-16 w-16",
    title: "text-2xl font-bold",
    description: "text-lg text-muted-foreground",
    spacing: "space-y-4",
  },
} as const

function EmptyState({
  icon,
  title,
  description,
  action,
  size = "md",
  className,
  ref,
  ...props
}: EmptyStateProps) {
  const styles = SIZE_CLASSES[size]

  return (
    <div
      ref={ref}
      className={cn(
        "flex flex-col items-center justify-center text-center",
        styles.container,
        className
      )}
      {...props}
    >
      <div className={cn("flex flex-col items-center", styles.spacing)}>
        {icon && (
          <div className="flex items-center justify-center rounded-full bg-muted p-3">
            {React.isValidElement<{ className?: string }>(icon)
              ? React.cloneElement(icon, {
                  className: cn("text-muted-foreground", styles.icon, icon.props.className),
                })
              : icon}
          </div>
        )}

        <div className="space-y-2">
          <h3 className={styles.title}>{title}</h3>
          {description && (
            <p className={cn(styles.description, "max-w-md")}>{description}</p>
          )}
        </div>

        {action && (
          <Button
            variant={action.variant || "default"}
            onClick={action.onClick}
            className="mt-4"
          >
            {action.label}
          </Button>
        )}
      </div>
    </div>
  )
}

export { EmptyState, type EmptyStateProps }
