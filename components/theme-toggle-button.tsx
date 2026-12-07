"use client"

import { Moon, Sun } from "lucide-react"
import { useTheme } from "next-themes"

import { Button } from "@/components/ui/button"

export function ThemeToggleButton() {
  const { setTheme, resolvedTheme } = useTheme()

  return (
    <Button
      variant="outline"
      size="icon"
      onClick={() => setTheme(resolvedTheme === "light" ? "dark" : "light")}
      className="h-10 w-10 border bg-background transition-colors hover:bg-muted"
      aria-label="Toggle theme"
    >
      <Moon className="h-5 w-5 text-primary dark:hidden" aria-hidden="true" />
      <Sun className="hidden h-5 w-5 text-primary dark:block" aria-hidden="true" />
    </Button>
  )
}
