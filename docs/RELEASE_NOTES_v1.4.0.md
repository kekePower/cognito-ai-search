# Cognito AI Search v1.4.0

A major feature and polish release delivering the community roadmap from Issue #10 and Issue #4 while keeping Cognito fast, private, and single-container self-hosted.

## What’s new

- **Multi-backend LLM support & live model switching.** Connect to **Ollama** or any **OpenAI-compatible** server (vLLM, LM Studio, Open WebUI, llama.cpp, OpenRouter) via `LLM_PROVIDER=openai`, `LLM_API_URL`, and server-only `LLM_API_KEY`. Switch between live models directly from the search bar without restarting your server or Docker container.
- **Query optimization toggle & multi-language preservation.** Toggle AI query rewriting on or off right under the search bar. Prompts now explicitly preserve your query language across optimization, SearXNG (`Accept-Language` / `language=auto`), and AI synthesis.
- **Multi-turn follow-up questions.** Continue exploring any generated AI response in a follow-up thread grounded in your search context, with mid-thread model switching and an optional per-turn web search toggle.
- **Deep AI Analysis.** Click **Deep Analyze** on any web result to fetch and extract the source page server-side (with SSRF, size, and timeout safeguards) and synthesize a deeper analysis alongside your initial summary.
- **Zero-DB local document RAG.** Point `LOCAL_DOCS_DIR` at a folder of `.md`, `.txt`, `.pdf`, `.html`, `.json`, or `.csv` files for private local search (`Web` / `Local Docs` / `Web + Docs`) with incremental JSON indexing, BM25 keyword retrieval out of the box, optional hybrid vector embeddings (`LLM_EMBEDDING_MODEL`), and opt-in browser uploads (`LOCAL_DOCS_UPLOAD=true`).
- **Opt-in Save to Memory.** Configure **mem0** (`MEM0_API_KEY` / `MEM0_API_URL`) or a generic webhook (`MEMORY_WEBHOOK_URL`) to export summaries, follow-ups, and deep analyses directly to your memory or vector database.
- **Redesigned PDF reports.** Exported PDFs now feature Cognito’s warm editorial palette, vector brand mark, query/model metadata strip, full Markdown tables, dark syntax-styled code blocks, clickable links, accurate `Page X of Y` footers, and a dedicated final **Referenced Sources** page.
- **Browser search engine, real favicons & UX polish.**
  - Dynamic `/opensearch.xml` lets browsers (Firefox, Zen, Chrome, Edge) add Cognito as a search engine directly from the address bar.
  - Real multi-size `favicon.ico`, `icon.svg`, PNG icons, and `site.webmanifest` for clean bookmark toolbars.
  - Fixed the Firefox/Zen second-search bug that previously required refreshing (`F5`).
  - Smooth, zero-jump AI response reveal transitions, refreshed 2026+ search ideas, quieter server/client logs, and modernized React 19 / Next.js 16 internals on **Node.js 26 Alpine** and unified `radix-ui`.

## Upgrade

Docker users can pull the versioned image and recreate their container. All existing `OLLAMA_*` and `SEARXNG_API_URL` variables continue to work without changes; new features are opt-in via environment variables.

```sh
docker pull kekepower/cognito-ai-search:1.4.0
```

For source installs, use Node.js 26 and pnpm, then run `pnpm install --frozen-lockfile` and `pnpm build`.

[Setup and configuration](https://github.com/kekePower/cognito-ai-search/blob/v1.4.0/docs/HOWTO.md) · [Changes since v1.3.0](https://github.com/kekePower/cognito-ai-search/compare/v1.3.0...v1.4.0)
