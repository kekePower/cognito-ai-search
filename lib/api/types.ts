// API Types and Interfaces
export type LlmProvider = 'ollama' | 'openai'
export type SearchScope = 'web' | 'docs' | 'both'

export interface SearchResult {
  title: string
  url: string
  content: string
  parsed_url?: string[]
  img_src?: string
  engine?: string
  score?: number
}

export interface SearXNGResult {
  title: string
  url: string
  content?: string
  snippet?: string
}

export interface ChatMessage {
  role: 'system' | 'user' | 'assistant'
  content: string
}

export interface LlmModelInfo {
  id: string
  name: string
  size?: number
  modifiedAt?: string
  provider: LlmProvider
}

export interface OllamaRequestOptions {
  num_predict: number
  temperature: number
  top_p: number
}

export interface OllamaRequest {
  model: string
  prompt: string
  stream: boolean
  options: OllamaRequestOptions
  think?: boolean
}

export interface OllamaResponse {
  response: string
  done: boolean
  context?: number[]
  total_duration?: number
  load_duration?: number
  prompt_eval_count?: number
  prompt_eval_duration?: number
  eval_count?: number
  eval_duration?: number
}

export interface SearchApiResponse {
  results: SearchResult[]
  originalQuery: string
  optimizedQuery: string
  optimized?: boolean
  error?: string
}

export interface AIResponse {
  response: string
  model?: string
  error?: string
}

export interface FollowUpTurn {
  id: string
  question: string
  answer: string
  model?: string
  sources?: SearchResult[]
  usedWebSearch?: boolean
  timestamp: number
}

export interface FollowUpRequest {
  originalQuery: string
  initialResponse: string
  searchContext?: Array<{
    title: string
    url?: string
    content: string
    source?: 'web' | 'doc'
  }>
  history: Array<{ role: 'user' | 'assistant'; content: string }>
  question: string
  model?: string
  includeWebSearch?: boolean
}

export interface FollowUpResponse {
  response: string
  model: string
  sources?: SearchResult[]
  error?: string
}

export interface DeepAnalysisRequest {
  query: string
  existingAiResponse?: string
  result: {
    title: string
    url: string
    content?: string
  }
  model?: string
}

export interface DeepAnalysisResponse {
  analysis: string
  model: string
  sourceTitle: string
  sourceUrl: string
  usedFallbackSnippet: boolean
  extractedChars: number
  error?: string
}

export interface LocalDocResult {
  id: string
  title: string
  filePath: string
  excerpt: string
  score: number
  section?: string
  page?: number
}

export interface LocalDocFileInfo {
  filePath: string
  title: string
  chunks: number
  sizeBytes: number
  updatedAt: string
}

export interface LocalDocsStatus {
  enabled: boolean
  uploadEnabled: boolean
  mode: 'hybrid' | 'keyword'
  documentCount: number
  chunkCount: number
  lastIndexedAt?: string
  files: LocalDocFileInfo[]
}

export interface MemorySaveRequest {
  query: string
  content: string
  type?: 'summary' | 'followup' | 'deep-analysis'
  model?: string
  urls?: string[]
  optimizedQuery?: string
}

export interface MemorySaveResponse {
  saved: boolean
  provider: 'mem0' | 'webhook'
  id?: string
  error?: string
}

export interface AppCapabilities {
  provider: LlmProvider
  defaultModel: string
  models: LlmModelInfo[]
  offline?: boolean
  features: {
    memoryEnabled: boolean
    memoryProvider?: 'mem0' | 'webhook'
    ragEnabled: boolean
    ragUploadEnabled: boolean
    ragDocumentCount: number
    ragMode?: 'hybrid' | 'keyword'
  }
}

export interface RagConfig {
  docsDir: string
  indexPath: string
  uploadEnabled: boolean
  maxFileSizeBytes: number
}

export interface MemoryConfig {
  provider: 'mem0' | 'webhook'
  apiUrl?: string
  apiKey?: string
  userId: string
  webhookUrl?: string
  webhookSecret?: string
}

// Environment configuration
export interface ApiConfig {
  searxngApiUrl: string
  llmProvider: LlmProvider
  llmApiUrl: string
  llmApiKey?: string
  defaultModel: string
  embeddingModel?: string
  // Backward-compatible aliases
  ollamaApiUrl: string
  defaultOllamaModel: string
  aiResponseMaxTokens: number
  ollamaTimeoutMs: number
  deepAnalysisMaxChars: number
  allowPrivateFetchUrls: boolean
}

// Cache types
export interface CachedResult {
  results: SearchResult[]
  localResults?: LocalDocResult[]
  aiResponse: string
  timestamp: number
  optimizedQuery?: string
  model?: string
}

export interface RecentSearch {
  query: string
  timestamp: number
}
