# Cognito AI Search v1.3.0

A cleaner interface for self-hosted web search and local AI summaries. This release brings search, results, and documentation onto the same light and dark themes and removes the browser-specific overrides that accumulated in earlier releases.

## What’s new

- **One theme across the app.** Search controls, results, documentation, and highlighted code follow your saved light or dark preference. On first visit Cognito follows your system setting. The theme is applied before the page content appears.
- **A simpler search interface.** Warm neutrals, rust and olive accents, and plainer search and answer cards make results easier to scan. Loading indicators, configuration errors, and AI retry controls show what’s happening beside the relevant content.
- **Cleaner AI answers.** Markdown tables, code blocks, and equations use styles scoped to answers. Wide code and display equations can scroll within the answer on small screens. Math styles load with the answer renderer.
- **Less CSS to carry.** The app uses Tailwind CSS 4’s CSS-first configuration and one set of theme tokens. Shared styles cover Chromium, Firefox, and WebKit. Compared with the production build at the start of the cleanup, shared CSS is about 30% smaller gzipped and the search page loads about 46% less CSS before the first answer.
- **Updated runtime.** The app uses Next.js 16 and React 19. The Docker image builds and runs on Node.js 24.

## Upgrade

Docker users can pull the versioned image and recreate their container with the existing Ollama and SearXNG settings.

```sh
docker pull kekepower/cognito-ai-search:1.3.0
```

For source installs, use Node.js 24 and pnpm, then run `pnpm install --frozen-lockfile` and `pnpm build`. The app uses the same service URLs and environment variables for Ollama and SearXNG.

The browser baseline is Chrome and Edge 111+, Firefox 128+, and Safari 16.4+. Older browser versions may lack CSS features required by Tailwind 4.

[Setup and configuration](https://github.com/kekePower/cognito-ai-search/blob/v1.3.0/docs/HOWTO.md) · [Changes since 1.2.1](https://github.com/kekePower/cognito-ai-search/compare/1.2.1...v1.3.0)
