"use client"

import packageJson from "../package.json"

export function Footer() {
  return (
    <footer className="border-t bg-background/90 py-4 text-xs text-muted-foreground">
      <div className="container text-center">
        <div className="flex items-center justify-center">
          <span>
            Cognito AI Search v{packageJson.version} - {new Date().getFullYear()} - 
            <span className="mx-1 text-foreground">Built by kekePower</span>
            with Windsurf. Licensed under{" "}
            <a href="https://github.com/kekePower/cognito-ai-search/blob/main/LICENSE" className="text-primary underline underline-offset-2 transition-colors hover:text-primary/80">MIT</a>.
          </span>
        </div>
      </div>
    </footer>
  )
}
