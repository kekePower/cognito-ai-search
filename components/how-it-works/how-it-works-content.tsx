"use client"

import React from "react"
import { Search, Sparkles, Globe, Bot, Shield, Zap, Database, ArrowRight } from "lucide-react"
import { BackButton } from "@/components/ui/back-button"
import { SectionHeader } from "@/components/ui/section-header"

export function HowItWorksContent() {
  return (
    <main className="flex-1 container max-w-4xl mx-auto px-4 py-8 md:py-12">
      <div className="mb-8">
        <BackButton href="/" />
      </div>
      
      <div className="reading-content">
        <SectionHeader
          title="How Cognito AI Search Works"
          size="xl"
          align="left"
          className="mb-6"
        />

        <section className="mb-10">
          <SectionHeader
            title="What is Cognito AI Search?"
            size="lg"
            className="mb-4"
          />
          <p>
            Cognito AI Search is a privacy-first intelligent search platform that seamlessly combines comprehensive web results 
            with AI-powered insights. Unlike traditional search engines, everything runs on your own infrastructure, 
            ensuring your data remains completely private and secure while delivering a premium search experience.
          </p>
          <p>
            Experience the power of web search enhanced by artificial intelligence - think Google's comprehensive results 
            meets ChatGPT's intelligence, but with complete privacy and no data collection. Every interaction is smooth, 
            fast, and designed with attention to detail.
          </p>
        </section>

        <section className="mb-10">
          <SectionHeader
            title="Your Search Journey: Step by Step"
            size="lg"
            className="mb-6"
          />
          
          <div className="grid gap-6 mb-8">
            <div className="flex items-start gap-4 p-6 bg-card rounded-lg border">
              <div className="flex-shrink-0 w-12 h-12 bg-muted rounded-full flex items-center justify-center">
                <Search className="h-6 w-6 text-primary" />
              </div>
              <div>
                <SectionHeader
                  title="1. Ask Your Question"
                  size="md"
                  className="mb-2"
                />
                <p>
                  Type your question naturally in the search field. No special syntax is needed - the local AI can work with
                  plain language and context.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-4 p-6 bg-card rounded-lg border">
              <div className="flex-shrink-0 w-12 h-12 bg-muted rounded-full flex items-center justify-center">
                <Zap className="h-6 w-6 text-primary" />
              </div>
              <div>
                <SectionHeader
                  title="Instant AI Analysis"
                  size="md"
                  className="mb-2"
                />
                <p>
                  The local AI optimizes your search query for relevance. For example, "Paris" can become
                  "things to do in Paris travel guide" while keeping the process on your own infrastructure.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-4 p-6 bg-card rounded-lg border">
              <div className="flex-shrink-0 w-12 h-12 bg-muted rounded-full flex items-center justify-center">
                <Globe className="h-6 w-6 text-primary" />
              </div>
              <div>
                <SectionHeader
                  title="3. Anonymous Web Search"
                  size="md"
                  className="mb-2"
                />
                <p>
                  Your optimized query is sent to SearXNG, which searches multiple engines (Google, Bing, DuckDuckGo, etc.) 
                  without tracking you or storing your data. You get comprehensive results while staying anonymous.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-4 p-6 bg-card rounded-lg border">
              <div className="flex-shrink-0 w-12 h-12 bg-muted rounded-full flex items-center justify-center">
                <Bot className="h-6 w-6 text-primary" />
              </div>
              <div>
                <SectionHeader
                  title="4. AI Analysis & Summary"
                  size="md"
                  className="mb-2"
                />
                <p>
                  While search runs, the local AI prepares a summary. Web results and AI analysis appear in one interface
                  so you can compare source material with the generated overview.
                </p>
              </div>
            </div>
          </div>
        </section>

        <section className="mb-10">
          <SectionHeader
            title="Why Choose Cognito AI Search?"
            size="lg"
            className="mb-6"
          />
          
          <div className="grid md:grid-cols-2 gap-6 mb-8">
            <div className="p-6 bg-card rounded-lg">
              <div className="flex items-center gap-3 mb-3">
                <Shield className="h-6 w-6 text-primary" />
                <SectionHeader
                  title="100% Private"
                  size="md"
                  className="mb-0"
                />
              </div>
              <ul className="space-y-2 text-sm">
                <li>• No tracking or data collection</li>
                <li>• No advertising profiles</li>
                <li>• All processing on your hardware</li>
                <li>• Search history stays local</li>
              </ul>
            </div>

            <div className="p-6 bg-card rounded-lg">
              <div className="flex items-center gap-3 mb-3">
                <Sparkles className="h-6 w-6 text-primary" />
                <SectionHeader
                  title="AI-Enhanced"
                  size="md"
                  className="mb-0"
                />
              </div>
              <ul className="space-y-2 text-sm">
                <li>• Smart query optimization</li>
                <li>• Intelligent AI responses</li>
                <li>• Natural language understanding</li>
                <li>• Contextual summaries</li>
              </ul>
            </div>

            <div className="p-6 bg-card rounded-lg">
              <div className="flex items-center gap-3 mb-3">
                <Database className="h-6 w-6 text-primary" />
                <SectionHeader
                  title="Self-Hosted"
                  size="md"
                  className="mb-0"
                />
              </div>
              <ul className="space-y-2 text-sm">
                <li>• Complete control over your data</li>
                <li>• No dependency on external services</li>
                <li>• Customizable and extensible</li>
                <li>• Works offline for AI responses</li>
              </ul>
            </div>

            <div className="p-6 bg-card rounded-lg">
              <div className="flex items-center gap-3 mb-3">
                <Globe className="h-6 w-6 text-primary" />
                <SectionHeader
                  title="Comprehensive"
                  size="md"
                  className="mb-0"
                />
              </div>
              <ul className="space-y-2 text-sm">
                <li>• Results from multiple search engines</li>
                <li>• Both web results and AI insights</li>
                <li>• Fast, responsive interface</li>
                <li>• Works on all devices</li>
              </ul>
            </div>
          </div>
        </section>

        <section className="mb-10">
          <SectionHeader
            title="Privacy: What Makes Us Different"
            size="lg"
            className="mb-4"
          />
          <p className="mb-4">
            Traditional search engines like Google track everything you search to build detailed profiles for advertising. 
            Here's how we're different:
          </p>
          
          <div className="bg-card p-6 rounded-lg border mb-4">
            <SectionHeader
              title="Traditional Search Engines:"
              size="md"
              className="mb-2"
            />
            <ul className="space-y-1">
              <li>• Track every search you make</li>
              <li>• Build advertising profiles</li>
              <li>• Store your data indefinitely</li>
              <li>• Share data with third parties</li>
            </ul>
          </div>

          <div className="bg-card p-6 rounded-lg border">
            <SectionHeader
              title="Cognito AI Search:"
              size="md"
              className="mb-2"
            />
            <ul className="space-y-1">
              <li>• No tracking or data collection</li>
              <li>• No advertising or profiling</li>
              <li>• Data stays on your hardware</li>
              <li>• You control your search history</li>
              <li>• 100% Open Source</li>
            </ul>
          </div>
        </section>

        <section className="mb-10">
          <SectionHeader
            title="Enhanced Search Experience"
            size="lg"
            className="mb-6"
          />
          
          <div className="grid md:grid-cols-2 gap-6 mb-8">
            <div className="p-6 bg-card rounded-lg border">
              <div className="flex items-center gap-3 mb-3">
                <Sparkles className="h-6 w-6 text-primary" />
                <SectionHeader
                  title="Refined Interface"
                  size="md"
                  className="mb-0"
                />
              </div>
              <p className="text-sm mb-3">
                The interface keeps search front and center with flat surfaces, clear hierarchy, and restrained motion.
                It is designed for repeated use rather than spectacle.
              </p>
              <ul className="space-y-1 text-sm">
                <li>• Neutral light and dark themes</li>
                <li>• Warm rust and olive accents</li>
                <li>• Simple cards with stable borders</li>
                <li>• Motion used only for state changes</li>
              </ul>
            </div>

            <div className="p-6 bg-card rounded-lg border">
              <div className="flex items-center gap-3 mb-3">
                <Zap className="h-6 w-6 text-primary" />
                <SectionHeader
                  title="Performance Excellence"
                  size="md"
                  className="mb-0"
                />
              </div>
              <p className="text-sm mb-3">
                Built for speed with 50% faster builds, optimized codebase with 68% fewer components, 
                and enhanced caching for lightning-fast search responses.
              </p>
              <ul className="space-y-1 text-sm">
                <li>• 50% faster builds (4.0s → 2.0s)</li>
                <li>• 68% reduction in UI components</li>
                <li>• Enhanced caching system</li>
                <li>• Optimized request handling</li>
              </ul>
            </div>
            
            <div className="p-6 bg-card rounded-lg border">
              <div className="flex items-center gap-3 mb-3">
                <Database className="h-6 w-6 text-primary" />
                <SectionHeader
                  title="Advanced Features"
                  size="md"
                  className="mb-0"
                />
              </div>
              <p className="text-sm mb-3">
                Export search results to PDF with LaTeX support, enjoy 200+ AI-focused search suggestions, 
                and experience seamless Next.js 16 form integration.
              </p>
              <ul className="space-y-1 text-sm">
                <li>• PDF export with LaTeX formatting</li>
                <li>• 200+ curated AI search topics</li>
                <li>• Next.js 16 form integration</li>
                <li>• Enhanced error handling</li>
              </ul>
            </div>

            <div className="p-6 bg-card rounded-lg border">
              <div className="flex items-center gap-3 mb-3">
                <Shield className="h-6 w-6 text-primary" />
                <SectionHeader
                  title="Cross-Platform Support"
                  size="md"
                  className="mb-0"
                />
              </div>
              <p className="text-sm mb-3">
                Light and dark themes follow your preference across supported browsers. Docker deployments can use IPv6.
              </p>
              <ul className="space-y-1 text-sm">
                <li>• Cross-browser compatibility</li>
                <li>• IPv6 Docker configuration</li>
                <li>• Clean light mode</li>
                <li>• Reduced-noise dark mode</li>
              </ul>
            </div>
          </div>
        </section>

        <section className="mb-10">
          <SectionHeader
            title="Technical Details (For the Curious)"
            size="lg"
            className="mb-4"
          />
          <details className="bg-card rounded-lg p-6 border border-border">
            <summary className="cursor-pointer font-semibold text-primary mb-4 flex items-center gap-2">
              <ArrowRight className="h-4 w-4 transition-transform duration-200" />
              Technical Details (For the Curious)
            </summary>
            <div className="space-y-6 mt-4">
              <div>
                <SectionHeader
                  title="Search Engine: SearXNG"
                  size="md"
                  className="mb-2"
                />
                <p className="mb-2">
                  SearXNG is a privacy-respecting metasearch engine that aggregates results from multiple search engines 
                  without storing your data or tracking your searches.
                </p>
                <ul className="text-sm space-y-1 ml-4">
                  <li>• Searches Google, Bing, DuckDuckGo, and 70+ other engines</li>
                  <li>• No logs, no tracking, no data retention</li>
                  <li>• Open source and self-hostable</li>
                  <li>• Removes tracking parameters from results</li>
                </ul>
              </div>
              
              <div>
                <SectionHeader
                  title="AI Processing: Ollama"
                  size="md"
                  className="mb-2"
                />
                <p className="mb-2">
                  Ollama runs large language models locally on your hardware, ensuring your conversations never leave your infrastructure.
                  <strong className="text-warning"> Requires Ollama v0.30.0+ for compatibility with advanced features.</strong>
                </p>
                <ul className="text-sm space-y-1 ml-4">
                  <li>• Supports Llama, Mistral, CodeLlama, and many other models</li>
                  <li>• Runs entirely on your hardware (CPU or GPU)</li>
                  <li>• No internet connection required for AI responses</li>
                  <li>• Models can be customized and fine-tuned</li>
                  <li>• Uses 'think: false' parameter for optimized responses</li>
                </ul>
              </div>
              
              <div>
                <SectionHeader
                  title="Technology Stack"
                  size="md"
                  className="mb-2"
                />
                <ul className="text-sm space-y-1 ml-4">
                  <li>• <strong>Frontend:</strong> Next.js 16, TypeScript, Tailwind CSS</li>
                  <li>• <strong>Search:</strong> SearXNG metasearch engine</li>
                  <li>• <strong>AI:</strong> Ollama v0.30.0+ with local language models</li>
                  <li>• <strong>Deployment:</strong> Docker with IPv6 support or Node.js</li>
                  <li>• <strong>Styling:</strong> Shared theme tokens and on-demand math styling</li>
                  <li>• <strong>Design:</strong> Flat interface with token-based light and dark themes</li>
                </ul>
              </div>
              
              <div>
                <SectionHeader
                  title="Deployment Options"
                  size="md"
                  className="mb-2"
                />
                <ul className="text-sm space-y-1 ml-4">
                  <li>• <strong>Home Server:</strong> Run on a spare computer or NAS</li>
                  <li>• <strong>VPS/Cloud:</strong> Deploy on any Linux server</li>
                  <li>• <strong>Raspberry Pi:</strong> Works great on Pi 4 with 8GB RAM</li>
                </ul>
              </div>

              <div>
                <SectionHeader
                  title="How It All Works Together"
                  size="md"
                  className="mb-2"
                />
                <p className="text-sm">
                  When you search, your query is processed in parallel: sent to both SearXNG for web results and to 
                  Ollama for AI-generated responses. The optimized query ensures better search results, while the AI 
                  provides contextual understanding and summaries. Everything happens locally, so your data never 
                  leaves your infrastructure.
                </p>
              </div>
            </div>
          </details>
        </section>
      </div>
    </main>
  )
}
