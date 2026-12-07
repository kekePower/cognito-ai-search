"use client"

import Link from "next/link"
import { BookOpen, FileText, GitFork, Search } from "lucide-react"
import { ThemeToggleButton } from "@/components/theme-toggle-button"

export function SiteHeader() {
  const navLinkClass =
    "inline-flex h-10 items-center gap-2 rounded-md px-3 text-sm font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"

  return (
    <header className="sticky top-0 z-50 w-full border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/80">
      <div className="mx-auto flex h-16 w-full max-w-7xl items-center justify-between px-4 md:px-6 lg:px-8">
        <div className="flex items-center">
          <Link 
            href="/" 
            className="flex items-center gap-3 rounded-md text-foreground transition-colors hover:text-primary"
            onClick={() => {
              window.history.replaceState({}, '', '/')
              localStorage.removeItem('currentSearchQuery')
            }}
          >
            <div className="flex h-9 w-9 items-center justify-center rounded-md border bg-card">
              <Search className="h-4 w-4 text-primary" />
            </div>
            <span className="hidden text-base font-semibold tracking-tight sm:inline-block">
              Cognito AI Search
            </span>
          </Link>
        </div>
        <nav className="flex items-center gap-1 sm:gap-2">
          <Link 
            href="/how-it-works" 
            aria-label="How it works"
            className={navLinkClass}
          >
            <BookOpen className="h-4 w-4" />
            <span className="hidden md:inline">How it works</span>
          </Link>
          <Link 
            href="/documentation" 
            aria-label="Docs"
            className={navLinkClass}
          >
            <FileText className="h-4 w-4" />
            <span className="hidden md:inline">Docs</span>
          </Link>
          <a 
            href="https://github.com/kekePower/cognito-ai-search"
            aria-label="Source"
            target="_blank"
            rel="noreferrer"
            className={navLinkClass}
          >
            <GitFork className="h-4 w-4" />
            <span className="hidden md:inline">Source</span>
          </a>
          <ThemeToggleButton />
        </nav>
      </div>
    </header>
  )
}
