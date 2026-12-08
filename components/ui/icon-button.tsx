import * as React from "react"
import { Button, type ButtonProps } from "./button"
import { cn } from "@/lib/utils"

interface IconButtonProps extends ButtonProps {
  icon: React.ReactNode
  children: React.ReactNode
  iconPosition?: "left" | "right"
  gap?: "1" | "2" | "3" | "4"
}

const GAP_CLASSES = {
  "1": "gap-1",
  "2": "gap-2",
  "3": "gap-3",
  "4": "gap-4",
} as const

function IconButton({
  icon,
  children,
  iconPosition = "left",
  gap = "2",
  className,
  ref,
  ...props
}: IconButtonProps) {
  return (
    <Button
      ref={ref}
      className={cn("flex items-center", GAP_CLASSES[gap], className)}
      {...props}
    >
      {iconPosition === "left" && icon}
      {children}
      {iconPosition === "right" && icon}
    </Button>
  )
}

export { IconButton, type IconButtonProps }
