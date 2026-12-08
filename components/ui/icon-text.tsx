import * as React from "react"
import { cn } from "@/lib/utils"

interface IconTextProps extends React.ComponentProps<"div"> {
  icon: React.ReactNode
  children: React.ReactNode
  iconPosition?: "left" | "right" | "top"
  gap?: "1" | "2" | "3" | "4"
  align?: "start" | "center" | "end"
  iconSize?: "sm" | "md" | "lg"
}

const GAP_CLASSES = {
  "1": "gap-1",
  "2": "gap-2",
  "3": "gap-3",
  "4": "gap-4",
} as const

const ALIGN_CLASSES = {
  start: "items-start",
  center: "items-center",
  end: "items-end",
} as const

const ICON_SIZE_CLASSES = {
  sm: "h-4 w-4",
  md: "h-5 w-5",
  lg: "h-6 w-6",
} as const

function IconText({
  icon,
  children,
  iconPosition = "left",
  gap = "2",
  align = "center",
  iconSize = "md",
  className,
  ref,
  ...props
}: IconTextProps) {
  const flexDirection = iconPosition === "top" ? "flex-col" : "flex-row"
  const reverseOrder = iconPosition === "right" ? "flex-row-reverse" : ""

  const iconElement = React.isValidElement<{ className?: string }>(icon)
    ? React.cloneElement(icon, {
        className: cn(ICON_SIZE_CLASSES[iconSize], icon.props.className),
      })
    : icon

  return (
    <div
      ref={ref}
      className={cn(
        "flex",
        flexDirection,
        reverseOrder,
        ALIGN_CLASSES[align],
        GAP_CLASSES[gap],
        className
      )}
      {...props}
    >
      <div className="shrink-0">{iconElement}</div>
      <div className="flex-1">{children}</div>
    </div>
  )
}

export { IconText, type IconTextProps }
