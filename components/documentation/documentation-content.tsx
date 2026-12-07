"use client"

import React from "react"
import Link from "next/link"
import { Settings, Zap, BookOpen, GitFork, ExternalLink, Terminal, Globe, Bot, Database, Sparkles } from "lucide-react"
import { BackButton } from "@/components/ui/back-button"
import { SectionHeader } from "@/components/ui/section-header"
import packageJson from "../../package.json"

export function DocumentationContent() {
  return (
    <main className="flex-1 container max-w-5xl mx-auto px-4 py-8 md:py-12">
      <div className="mb-8">
        <BackButton href="/" />
      </div>
      
      <div className="reading-content">
        <SectionHeader
          title="Documentation"
          size="xl"
          align="left"
          className="mb-4"
        />
        
        <div className="flex items-center gap-3 mb-6">
          <span className="rounded-full border bg-muted px-3 py-1 text-sm font-medium text-muted-foreground">
            v{packageJson.version}
          </span>
          <span className="rounded-full border bg-muted px-3 py-1 text-sm font-medium text-muted-foreground">
            Latest
          </span>
        </div>
        
        <p className="text-xl text-muted-foreground mb-8">
          Complete guide to setting up, configuring, and using Cognito AI Search v{packageJson.version}
        </p>

        {/* Quick Navigation */}
        <div className="grid md:grid-cols-3 gap-4 mb-10">
          <a href="#getting-started" className="p-4 bg-card rounded-lg border hover:bg-muted transition-colors">
            <div className="flex items-center gap-3 mb-2">
              <Zap className="h-5 w-5 text-primary" />
              <h3 className="font-semibold">Quick Start</h3>
            </div>
            <p className="text-sm">Get up and running in minutes</p>
          </a>
          
          <a href="#configuration" className="p-4 bg-card rounded-lg border hover:bg-muted transition-colors">
            <div className="flex items-center gap-3 mb-2">
              <Settings className="h-5 w-5 text-primary" />
              <h3 className="font-semibold">Configuration</h3>
            </div>
            <p className="text-sm">Detailed setup and customization</p>
          </a>
          
          <a href="#contributing" className="p-4 bg-card rounded-lg border hover:bg-muted transition-colors">
            <div className="flex items-center gap-3 mb-2">
              <GitFork className="h-5 w-5 text-primary" />
              <h3 className="font-semibold">Contributing</h3>
            </div>
            <p className="text-sm">Help improve the project</p>
          </a>
        </div>

        {/* What's New Section */}
        <section className="mb-12" id="whats-new">
          <SectionHeader
            title={`What's New in v${packageJson.version}`}
            size="lg"
            align="left"
            className="mb-4"
            icon={<Sparkles className="h-6 w-6 text-primary" />}
          />
          
          <div className="grid md:grid-cols-2 gap-6 mb-8">
            <div className="p-6 bg-card rounded-lg border">
              <h3 className="text-lg font-semibold mb-3">Refined Interface</h3>
              <ul className="space-y-2 text-sm">
                <li>• Flat, modern surfaces with restrained borders</li>
                <li>• Neutral palette with warm rust and olive accents</li>
                <li>• Clear typography and tighter content hierarchy</li>
                <li>• Reduced visual noise across search and docs</li>
              </ul>
            </div>
            
            <div className="p-6 bg-card rounded-lg border">
              <h3 className="text-lg font-semibold mb-3">🚀 Performance & Architecture</h3>
              <ul className="space-y-2 text-sm">
                <li>• Smaller shared stylesheet</li>
                <li>• Math styles load with AI answers</li>
                <li>• Next.js 16 and Tailwind CSS 4</li>
                <li>• Enhanced caching and request deduplication</li>
              </ul>
            </div>
            
            <div className="p-6 bg-card rounded-lg border">
              <h3 className="text-lg font-semibold mb-3">📄 Enhanced Search Experience</h3>
              <ul className="space-y-2 text-sm">
                <li>• PDF export with advanced LaTeX support</li>
                <li>• 200+ AI-focused search suggestions</li>
                <li>• Next.js 16 Form integration</li>
                <li>• Clean error handling with retry functionality</li>
              </ul>
            </div>
            
            <div className="p-6 bg-card rounded-lg border">
              <h3 className="text-lg font-semibold mb-3">🔧 Technical Improvements</h3>
              <ul className="space-y-2 text-sm">
                <li>• Ollama 'think: false' parameter support</li>
                <li>• IPv6 Docker support configuration</li>
                <li>• Shared browser styling with class-based themes</li>
                <li>• Modular architecture with TypeScript</li>
              </ul>
            </div>
            
            <div className="p-6 bg-card rounded-lg border">
              <h3 className="text-lg font-semibold mb-3">User Experience</h3>
              <ul className="space-y-2 text-sm">
                <li>• Cleaner light and dark themes</li>
                <li>• Simpler search, result, and response cards</li>
                <li>• Direct labels across navigation and actions</li>
                <li>• Reduced layout shift with stable controls</li>
              </ul>
            </div>
            
            <div className="p-6 bg-card rounded-lg border">
              <h3 className="text-lg font-semibold mb-3">🔒 Security & Privacy</h3>
              <ul className="space-y-2 text-sm">
                <li>• Enhanced input validation and error handling</li>
                <li>• Secure storage with automatic cleanup</li>
                <li>• No tracking, complete local processing</li>
                <li>• Improved content security policies</li>
              </ul>
            </div>
          </div>
          
          <div className="bg-warning/10 rounded-lg p-6 border border-warning/30 mb-6">
            <h3 className="text-lg font-semibold mb-3 flex items-center gap-2">
              <span className="text-xl">⚠️</span>
              Compatibility and upgrade notes
            </h3>
            <ul className="space-y-2 text-sm">
              <li>• <strong>Ollama v0.30.0+ Required:</strong> Due to 'think: false' parameter support</li>
              <li>• <strong>Environment Variables:</strong> New configuration options available</li>
              <li>• <strong>Node.js 20.9+:</strong> Required when running from source</li>
              <li>• <strong>Browsers:</strong> Chrome and Edge 111+, Firefox 128+, or Safari 16.4+</li>
            </ul>
          </div>
        </section>

        {/* Getting Started Section */}
        <section className="mb-12" id="getting-started">
          <SectionHeader
            title="Getting Started"
            size="lg"
            align="left"
            className="mb-4"
            icon={<Zap className="h-6 w-6 text-primary" />}
          />
          
          <div className="bg-card rounded-lg p-6 border mb-6">
            <h3 className="text-lg font-semibold mb-4">Prerequisites</h3>
            <ul className="space-y-2">
              <li>• <strong>Node.js 20.9+</strong> and npm/yarn/pnpm</li>
              <li>• <strong>SearXNG instance</strong> (self-hosted or public URL)</li>
              <li>• <strong>Ollama v0.30.0+</strong> installed with desired AI models</li>
              <li>• <strong>Redis</strong> (optional, recommended for caching)</li>
            </ul>
          </div>

          <h3 className="text-lg font-semibold mb-4">Quick Installation</h3>
          
          <div className="terminal-panel p-4 mb-6">
            <div className="flex items-center gap-2 mb-3 text-inherit">
              <Terminal className="h-4 w-4" />
              <span className="text-sm font-medium">Terminal</span>
            </div>
            <pre className="terminal-code">
{`# Clone the repository
git clone https://github.com/kekePower/cognito-ai-search.git
cd cognito-ai-search

# Install dependencies
pnpm install

# Create environment file
cp env.example .env.local

# Start development server
pnpm dev`}
            </pre>
          </div>

          <div className="bg-card rounded-lg p-4 border mb-6">
            <div className="flex items-start gap-3">
              <div className="flex-shrink-0 w-6 h-6 bg-muted rounded-full flex items-center justify-center mt-0.5">
                <span className="text-xs font-bold text-primary">!</span>
              </div>
              <div>
                <p className="text-sm">
                  <strong>Important:</strong> You'll need to configure your <code>.env.local</code> file with your SearXNG and Ollama endpoints before the application will work properly.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Docker Deployment Section */}
        <section className="mb-12" id="docker-deployment">
          <SectionHeader
            title="Docker Deployment"
            size="lg"
            align="left"
            className="mb-4"
            icon={<div className="h-6 w-6 text-primary">🐳</div>}
          />
          
          <div className="bg-card rounded-lg p-6 border mb-6">
            <h3 className="text-lg font-semibold mb-4">🚀 Quick Start with Docker Hub</h3>
            <p className="mb-4">
              The easiest way to get started is using our pre-built Docker image from Docker Hub:
            </p>
            
            <div className="terminal-panel p-4">
              <div className="flex items-center gap-2 mb-3 text-inherit">
                <Terminal className="h-4 w-4" />
                <span className="text-sm font-medium">Docker Run Command</span>
              </div>
              <pre className="terminal-code">
{`docker run -d \\
  -p 3000:3000 \\
  -e OLLAMA_API_URL="http://YOUR_OLLAMA_HOST:11434" \\
  -e DEFAULT_OLLAMA_MODEL="phi4-mini:3.8b-q8_0" \\
  -e AI_RESPONSE_MAX_TOKENS="1200" \\
  -e SEARXNG_API_URL="http://YOUR_SEARXNG_HOST:8888" \\
  --name cognito-ai-search \\
  kekepower/cognito-ai-search:latest`}
              </pre>
            </div>
          </div>

          <div className="grid md:grid-cols-2 gap-6 mb-6">
            <div className="p-6 bg-card rounded-lg border">
              <h4 className="font-semibold mb-3">📦 Available Tags</h4>
              <ul className="space-y-2 text-sm">
                <li>• <code>kekepower/cognito-ai-search:latest</code> - Latest stable</li>
                <li>• <code>kekepower/cognito-ai-search:1.1.0</code> - Version 1.1.0</li>
              </ul>
            </div>
            
            <div className="p-6 bg-card rounded-lg border">
              <h4 className="font-semibold mb-3">🔧 Key Environment Variables</h4>
              <ul className="space-y-2 text-sm">
                <li>• <code>OLLAMA_API_URL</code> - Your Ollama instance</li>
                <li>• <code>SEARXNG_API_URL</code> - Your SearXNG instance</li>
                <li>• <code>DEFAULT_OLLAMA_MODEL</code> - AI model to use</li>
                <li>• <code>AI_RESPONSE_MAX_TOKENS</code> - Response length</li>
              </ul>
            </div>
          </div>

          <div className="bg-warning/10 rounded-lg p-4 border border-warning/30 mb-6">
            <div className="flex items-start gap-3">
              <div className="flex-shrink-0 w-6 h-6 bg-warning/15 rounded-full flex items-center justify-center mt-0.5">
                <span className="text-xs font-bold text-warning">🔄</span>
              </div>
              <div>
                <p className="text-sm">
                  <strong>Docker tags:</strong> Use latest to follow stable releases, or pin a version for repeatable deployments.
                  Pull the <code>latest</code> tag to get the newest features and fixes.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Configuration Section */}
        <section className="mb-12" id="configuration">
          <SectionHeader
            title="Configuration"
            size="lg"
            align="left"
            className="mb-4"
            icon={<Settings className="h-6 w-6 text-primary" />}
          />

          <h3 className="text-lg font-semibold mb-4">Environment Variables</h3>
          
          <div className="terminal-panel p-4 mb-6">
            <div className="flex items-center gap-2 mb-3 text-inherit">
              <Settings className="h-4 w-4" />
              <span className="text-sm font-medium">.env.local</span>
            </div>
            <pre className="terminal-code">
{`# SearXNG Configuration
SEARXNG_API_URL=http://your-searxng-instance:port

# Ollama Configuration  
OLLAMA_API_URL=http://your-ollama-instance:11434
DEFAULT_OLLAMA_MODEL=phi4-mini:3.8b-q8_0
AI_RESPONSE_MAX_TOKENS=100

# Next.js Configuration
NEXT_PUBLIC_APP_URL=http://localhost:3000`}
            </pre>
          </div>

          <div className="grid md:grid-cols-2 gap-6 mb-8">
            <div className="p-6 bg-card rounded-lg border">
              <div className="flex items-center gap-3 mb-3">
                <Globe className="h-6 w-6 text-primary" />
                <h4 className="font-semibold">SearXNG Setup</h4>
              </div>
              <p className="text-sm mb-3">
                SearXNG is your privacy-focused search engine. You can either self-host it or use a public instance.
              </p>
              <ul className="space-y-1 text-sm">
                <li>• Enable API and JSON support</li>
                <li>• Configure rate limiting</li>
                <li>• Set up Redis caching (recommended)</li>
                <li>• Enable IPv6 support if needed</li>
              </ul>
            </div>

            <div className="p-6 bg-card rounded-lg border">
              <div className="flex items-center gap-3 mb-3">
                <Bot className="h-6 w-6 text-primary" />
                <h4 className="font-semibold">Ollama Configuration</h4>
              </div>
              <p className="text-sm mb-3">
                Ollama runs your AI models locally. Choose models based on your hardware capabilities.
              </p>
              <ul className="space-y-1 text-sm">
                <li>• <strong>Recommended:</strong> phi4-mini:3.8b-q8_0</li>
                <li>• <strong>Alternative:</strong> mistral, llama3</li>
                <li>• <strong>GPU:</strong> Enable CUDA/Metal acceleration</li>
                <li>• <strong>Memory:</strong> 8GB+ RAM recommended</li>
              </ul>
            </div>
          </div>

          <h3 className="text-lg font-semibold mb-4">Deployment Options</h3>
          
          <div className="grid md:grid-cols-3 gap-4 mb-6">
            <div className="p-4 bg-card rounded-lg border">
              <h4 className="font-semibold mb-2">🏠 Home Server</h4>
              <p className="text-sm text-muted-foreground">Run on a spare computer or NAS device</p>
            </div>
            
            <div className="p-4 bg-card rounded-lg border">
              <h4 className="font-semibold mb-2">☁️ VPS/Cloud</h4>
              <p className="text-sm text-muted-foreground">Deploy on any Linux server or cloud provider</p>
            </div>
            
            <div className="p-4 bg-card rounded-lg border">
              <h4 className="font-semibold mb-2">🥧 Raspberry Pi</h4>
              <p className="text-sm text-muted-foreground">Works great on Pi 4 with 8GB RAM</p>
            </div>
          </div>
        </section>

        {/* Architecture Section */}
        <section className="mb-12" id="architecture">
          <SectionHeader
            title="Architecture Overview"
            size="lg"
            align="left"
            className="mb-4"
            icon={<Database className="h-6 w-6 text-primary" />}
          />
          
          <div className="bg-card rounded-lg p-6 border mb-6">
            <h3 className="text-lg font-semibold mb-4">How It All Works Together</h3>
            <p className="mb-4">
              Cognito AI Search operates on a parallel processing architecture where your search query is simultaneously:
            </p>
            <ul className="space-y-2">
              <li>• <strong>Optimized by AI:</strong> Local Ollama models enhance your query for better results</li>
              <li>• <strong>Searched via SearXNG:</strong> Anonymous web search across 70+ search engines</li>
              <li>• <strong>Analyzed by AI:</strong> Intelligent summaries and contextual responses</li>
              <li>• <strong>Cached intelligently:</strong> Smart caching prevents duplicate requests</li>
            </ul>
          </div>

          <h3 className="text-lg font-semibold mb-4">Technology Stack</h3>
          
          <div className="grid md:grid-cols-2 gap-6 mb-6">
            <div className="space-y-4">
              <div className="p-6 bg-card rounded-lg border">
                <h4 className="font-semibold mb-2">Frontend</h4>
                <ul className="text-sm space-y-1">
                  <li>• Next.js 16 with App Router</li>
                  <li>• TypeScript for type safety</li>
                  <li>• Tailwind CSS for styling</li>
                  <li>• Lucide React for icons</li>
                </ul>
              </div>
              
              <div className="p-6 bg-card rounded-lg border">
                <h4 className="font-semibold mb-2">Search Engine</h4>
                <ul className="text-sm space-y-1">
                  <li>• SearXNG metasearch engine</li>
                  <li>• 70+ search engine sources</li>
                  <li>• Privacy-focused design</li>
                  <li>• No tracking or logging</li>
                </ul>
              </div>
            </div>
            
            <div className="space-y-4">
              <div className="p-6 bg-card rounded-lg border">
                <h4 className="font-semibold mb-2">AI Processing</h4>
                <ul className="text-sm space-y-1">
                  <li>• Ollama for local AI models</li>
                  <li>• Support for Llama, Mistral, Phi</li>
                  <li>• GPU acceleration support</li>
                  <li>• Completely offline capable</li>
                </ul>
              </div>
              
              <div className="p-6 bg-card rounded-lg border">
                <h4 className="font-semibold mb-2">Infrastructure</h4>
                <ul className="text-sm space-y-1">
                  <li>• Docker containerization</li>
                  <li>• Redis caching (optional)</li>
                  <li>• IPv6 support</li>
                  <li>• Self-hosted deployment</li>
                </ul>
              </div>
            </div>
          </div>
        </section>

        {/* Contributing Section */}
        <section className="mb-12" id="contributing">
          <SectionHeader
            title="Contributing"
            size="lg"
            align="left"
            className="mb-4"
            icon={<GitFork className="h-6 w-6 text-primary" />}
          />
          
          <div className="bg-card rounded-lg p-6 border mb-8">
            <h3 className="text-lg font-semibold mb-4">🚀 Join Our Mission</h3>
            <p className="mb-4">
              Help us build the future of private, intelligent search! Whether you're fixing bugs, adding features, 
              improving documentation, or sharing ideas - every contribution makes Cognito AI Search better for everyone.
            </p>
            <div className="flex flex-wrap gap-2">
              <span className="px-3 py-1 bg-muted rounded-full text-sm font-medium">
                🐛 Bug Fixes
              </span>
              <span className="px-3 py-1 bg-muted rounded-full text-sm font-medium">
                ✨ New Features
              </span>
              <span className="px-3 py-1 bg-muted rounded-full text-sm font-medium">
                📚 Documentation
              </span>
              <span className="px-3 py-1 bg-muted rounded-full text-sm font-medium">
                🎨 UI/UX
              </span>
            </div>
          </div>
          
          <h3 className="text-lg font-semibold mb-6">How to Contribute</h3>
          
          <div className="grid md:grid-cols-3 gap-6 mb-8">
            <div className="p-6 bg-card rounded-lg border">
              <div className="flex items-center gap-3 mb-4">
                <div className="flex-shrink-0 w-10 h-10 bg-muted rounded-full flex items-center justify-center">
                  <span className="text-lg font-bold text-primary">1</span>
                </div>
                <h4 className="font-semibold">Fork & Branch</h4>
              </div>
              <p className="text-sm mb-3">
                Fork the repository and create your feature branch from <code className="bg-muted px-1.5 py-0.5 rounded text-xs">main</code>
              </p>
              <div className="bg-muted rounded p-3">
                <code className="text-xs">
                  git checkout -b feature/amazing-feature
                </code>
              </div>
            </div>

            <div className="p-6 bg-card rounded-lg border">
              <div className="flex items-center gap-3 mb-4">
                <div className="flex-shrink-0 w-10 h-10 bg-muted rounded-full flex items-center justify-center">
                  <span className="text-lg font-bold text-primary">2</span>
                </div>
                <h4 className="font-semibold">Code Quality</h4>
              </div>
              <p className="text-sm mb-3">
                Write clean, well-documented code that follows our style guidelines and includes proper TypeScript types
              </p>
              <ul className="text-xs space-y-1">
                <li>• Use TypeScript throughout</li>
                <li>• Follow existing patterns</li>
                <li>• Add proper error handling</li>
                <li>• Include JSDoc comments</li>
              </ul>
            </div>

            <div className="p-6 bg-card rounded-lg border">
              <div className="flex items-center gap-3 mb-4">
                <div className="flex-shrink-0 w-10 h-10 bg-muted rounded-full flex items-center justify-center">
                  <span className="text-lg font-bold text-primary">3</span>
                </div>
                <h4 className="font-semibold">Pull Request</h4>
              </div>
              <p className="text-sm mb-3">
                Open a detailed PR describing your changes, the problem you're solving, and how to test it
              </p>
              <ul className="text-xs space-y-1">
                <li>• Clear description</li>
                <li>• Screenshots if UI changes</li>
                <li>• Test instructions</li>
                <li>• Link related issues</li>
              </ul>
            </div>
          </div>

          <h3 className="text-lg font-semibold mb-4">Development Setup</h3>
          
          <div className="terminal-panel p-6 mb-6">
            <div className="flex items-center gap-2 mb-4 text-inherit">
              <Terminal className="h-5 w-5" />
              <span className="font-medium">Quick Development Setup</span>
            </div>
            <div className="space-y-4">
              <div>
                <p className="text-sm mb-2">1. Clone and install dependencies:</p>
                <pre className="terminal-code rounded-md bg-white/5 p-3">
{`git clone https://github.com/YOUR-USERNAME/cognito-ai-search.git
cd cognito-ai-search
pnpm install`}
                </pre>
              </div>
              
              <div>
                <p className="text-sm mb-2">2. Set up your environment:</p>
                <pre className="terminal-code rounded-md bg-white/5 p-3">
{`cp .env.example .env.local
# Edit .env.local with your SearXNG and Ollama URLs`}
                </pre>
              </div>
              
              <div>
                <p className="text-sm mb-2">3. Start development:</p>
                <pre className="terminal-code rounded-md bg-white/5 p-3">
{`pnpm dev          # Start development server
pnpm type-check   # Run TypeScript checks
pnpm build        # Test production build`}
                </pre>
              </div>
            </div>
          </div>

          <div className="grid md:grid-cols-2 gap-6 mb-8">
            <div className="p-6 bg-card rounded-lg border">
              <h4 className="font-semibold mb-3 flex items-center gap-2">
                🐛 Reporting Issues
              </h4>
              <p className="text-sm mb-3">
                Found a bug? Help us fix it by providing detailed information:
              </p>
              <ul className="space-y-2 text-sm">
                <li>• <strong>What happened:</strong> Clear description of the issue</li>
                <li>• <strong>Expected behavior:</strong> What should have happened</li>
                <li>• <strong>Steps to reproduce:</strong> How to trigger the bug</li>
                <li>• <strong>Environment:</strong> OS, Node.js version, browser</li>
                <li>• <strong>Screenshots:</strong> Visual evidence if applicable</li>
                <li>• <strong>Error logs:</strong> Console output or error messages</li>
              </ul>
            </div>

            <div className="p-6 bg-card rounded-lg border">
              <h4 className="font-semibold mb-3 flex items-center gap-2">
                💡 Feature Requests
              </h4>
              <p className="text-sm mb-3">
                Have an idea to make Cognito AI Search better? We'd love to hear it:
              </p>
              <ul className="space-y-2 text-sm">
                <li>• <strong>Problem:</strong> What issue does this solve?</li>
                <li>• <strong>Solution:</strong> Your proposed approach</li>
                <li>• <strong>Use case:</strong> When would this be useful?</li>
                <li>• <strong>Alternatives:</strong> Other solutions considered</li>
                <li>• <strong>Impact:</strong> Who would benefit from this?</li>
              </ul>
            </div>
          </div>

          <div className="bg-card rounded-lg p-6 border">
            <h4 className="font-semibold mb-3 flex items-center gap-2">
              🌟 Code Style Guidelines
            </h4>
            <div className="grid md:grid-cols-2 gap-6">
              <div>
                <h5 className="font-medium mb-2">✅ Do:</h5>
                <ul className="space-y-1 text-sm">
                  <li>• Use descriptive variable and function names</li>
                  <li>• Add TypeScript types for all parameters</li>
                  <li>• Include JSDoc comments for complex functions</li>
                  <li>• Follow the existing component structure</li>
                  <li>• Use Tailwind CSS for styling</li>
                  <li>• Handle errors gracefully</li>
                </ul>
              </div>
              <div>
                <h5 className="font-medium mb-2">❌ Avoid:</h5>
                <ul className="space-y-1 text-sm">
                  <li>• Using <code>any</code> types in TypeScript</li>
                  <li>• Hardcoding values that should be configurable</li>
                  <li>• Large, monolithic components</li>
                  <li>• Inline styles instead of Tailwind classes</li>
                  <li>• Console.log statements in production code</li>
                  <li>• Breaking changes without discussion</li>
                </ul>
              </div>
            </div>
          </div>
        </section>

        {/* Resources Section */}
        <section className="mb-12">
          <SectionHeader
            title="Additional Resources"
            size="lg"
            align="left"
            className="mb-4"
            icon={<BookOpen className="h-6 w-6 text-primary" />}
          />
          
          <div className="grid md:grid-cols-2 gap-6">
            <a 
              href="https://github.com/kekePower/cognito-ai-search" 
              target="_blank" 
              rel="noreferrer"
              className="p-6 bg-card rounded-lg border hover:bg-muted transition-colors group"
            >
              <div className="flex items-center gap-3 mb-3">
                <GitFork className="h-6 w-6 text-muted-foreground group-hover:text-primary" />
                <h3 className="font-semibold">GitHub Repository</h3>
                <ExternalLink className="h-4 w-4 text-muted-foreground group-hover:text-foreground" />
              </div>
              <p className="text-sm text-muted-foreground">
                Source code, issues, and latest releases
              </p>
            </a>
            
            <a 
              href="https://docs.searxng.org/" 
              target="_blank" 
              rel="noreferrer"
              className="p-6 bg-card rounded-lg border hover:bg-muted transition-colors group"
            >
              <div className="flex items-center gap-3 mb-3">
                <Globe className="h-6 w-6 text-muted-foreground group-hover:text-primary" />
                <h3 className="font-semibold">SearXNG Documentation</h3>
                <ExternalLink className="h-4 w-4 text-muted-foreground group-hover:text-foreground" />
              </div>
              <p className="text-sm text-muted-foreground">
                Official SearXNG setup and configuration guide
              </p>
            </a>
            
            <a 
              href="https://ollama.ai/" 
              target="_blank" 
              rel="noreferrer"
              className="p-6 bg-card rounded-lg border hover:bg-muted transition-colors group"
            >
              <div className="flex items-center gap-3 mb-3">
                <Bot className="h-6 w-6 text-muted-foreground group-hover:text-primary" />
                <h3 className="font-semibold">Ollama</h3>
                <ExternalLink className="h-4 w-4 text-muted-foreground group-hover:text-foreground" />
              </div>
              <p className="text-sm text-muted-foreground">
                Local AI model runner and management
              </p>
            </a>
            
            <Link 
              href="/how-it-works"
              className="p-6 bg-card rounded-lg border hover:bg-muted transition-colors group"
            >
              <div className="flex items-center gap-3 mb-3">
                <BookOpen className="h-6 w-6 text-muted-foreground group-hover:text-primary" />
                <h3 className="font-semibold">How It Works</h3>
              </div>
              <p className="text-sm text-muted-foreground">
                Learn about the technology and user experience
              </p>
            </Link>
          </div>
        </section>
      </div>
    </main>
  )
}
