// A curated list of modern AI, local inference, self-hosting, and tech search suggestions (2026+)
export const searchSuggestions = [
  // Open-Weight & Local LLMs
  "Qwen 3 vs DeepSeek reasoning models for local inference",
  "Best open-weight coding models to run locally",
  "Llama 4 Mixture of Experts architecture explained",
  "Gemma 3 multimodal capabilities on consumer hardware",
  "Phi-4 small language models for fast local tasks",
  "Mistral open-weight models comparison",
  "Best small reasoning models under 14B parameters",
  "Open-weight vision-language models for document OCR",
  "How Mixture of Experts (MoE) lowers inference cost",
  "State space models (Mamba) vs Transformer architectures",

  // Reasoning, Post-Training & Fine-Tuning
  "Test-time compute scaling in reasoning models explained",
  "GRPO vs PPO and DPO for reinforcement learning on LLMs",
  "How verifiable rewards train better reasoning models",
  "LoRA, QLoRA, and DoRA fine-tuning comparison",
  "Unsloth vs Axolotl for fast local model fine-tuning",
  "Synthetic data generation for domain adaptation",
  "Distilling reasoning capabilities into small models",
  "Mitigating catastrophic forgetting during fine-tuning",
  "Context window extension techniques like YaRN and RoPE",
  "Structured JSON output and grammar-constrained decoding",

  // Agentic AI, MCP & Tool Calling
  "Model Context Protocol (MCP) architecture and server setup",
  "Building reliable multi-step AI agents with tool calling",
  "Sandboxing code execution for autonomous coding agents",
  "Agentic coding workflows and human-in-the-loop review",
  "Evaluating coding agents on SWE-bench and real repositories",
  "Orchestrating multi-agent systems with shared memory",
  "Function calling reliability in local open-weight models",
  "Browser automation and computer-use agents explained",
  "Guardrails and permission boundaries for AI agents",
  "Long-term agent memory architectures like mem0",

  // Local AI Servers, Inference & Serving
  "Ollama vs llama.cpp server vs LM Studio comparison",
  "vLLM vs SGLang for high-throughput LLM serving",
  "Running OpenAI-compatible local endpoints with Open WebUI",
  "GGUF vs EXL2 vs AWQ vs FP8 quantization formats",
  "KV-cache quantization and prefix caching explained",
  "Speculative decoding and Medusa heads for faster tokens",
  "Continuous batching and PagedAttention in LLM servers",
  "FlashAttention-3 optimizations on modern GPUs",
  "Running MoE models across mixed GPU VRAM and system RAM",
  "MLX framework for fast local inference on Apple Silicon",

  // Modern AI Hardware (2026+)
  "NVIDIA RTX 5090 vs Blackwell workstation GPUs for local AI",
  "Apple Silicon unified memory bandwidth for large LLMs",
  "AMD Ryzen AI Max (Strix Halo) for local 70B+ inference",
  "AMD ROCm vs NVIDIA CUDA ecosystem for local LLMs",
  "Multi-GPU tensor parallelism on consumer motherboards",
  "Memory bandwidth vs TFLOPS bottleneck in LLM generation",
  "NPUs and edge accelerators for on-device AI",
  "Power efficiency of local inference rigs vs cloud APIs",
  "FP4 and FP8 hardware acceleration explained",
  "Estimating VRAM requirements for quantized models and context",

  // RAG, Search & Knowledge Systems
  "Hybrid search combining BM25 and dense vector embeddings",
  "Reciprocal Rank Fusion (RRF) for better search ranking",
  "Agentic RAG vs traditional retrieve-then-generate pipelines",
  "Contextual retrieval and late chunking for RAG accuracy",
  "Best open-weight embedding and reranker models",
  "Chunking strategies for Markdown, code, and PDF documents",
  "GraphRAG vs vector RAG for complex knowledge bases",
  "Self-hosting SearXNG with custom engines and JSON API",
  "Local-first personal knowledge bases with AI search",
  "Evaluating RAG faithfulness and citation grounding",

  // Privacy & Self-Hosted Infrastructure
  "Building a fully offline private AI stack with Docker",
  "Hardening self-hosted AI apps against SSRF and prompt injection",
  "WireGuard and Tailscale for private access to home AI servers",
  "Reverse proxy setup with Caddy or Traefik for self-hosted apps",
  "IPv6 networking best practices in Docker Compose",
  "OpenSearch XML specification for custom browser search engines",
  "Zero-telemetry open source developer tools",
  "Comparing self-hosted vector databases: Qdrant, Milvus, and pgvector",
  "Managing secrets safely in self-hosted Next.js applications",
  "Observability and token usage tracking for local LLM APIs",

  // Modern AI Dev Stack (Python & TypeScript)
  "Using uv for fast Python environments and dependency management",
  "PyTorch 2 torch.compile performance tuning guide",
  "FastAPI streaming endpoints with Server-Sent Events for LLMs",
  "TypeScript AI SDKs and schema validation with Zod",
  "Next.js App Router patterns for streaming AI interfaces",
  "WebGPU and ONNX Runtime Web for in-browser AI inference",
  "Running Whisper and open-weight speech models locally",
  "Local text-to-speech models for natural voice interfaces",
  "Open-weight image and video generation workflows with ComfyUI",
  "Polars vs DuckDB for fast local dataset preprocessing",

  // Evaluation, Safety & Alignment
  "LLM-as-a-judge evaluation best practices and pitfalls",
  "Detecting and reducing hallucinations in grounded search",
  "Prompt injection defenses for web-browsing AI assistants",
  "Red teaming open-weight models for safety and robustness",
  "Mechanistic interpretability and sparse autoencoders",
  "AI alignment techniques beyond standard RLHF",
  "Benchmark contamination and designing private eval suites",
  "Measuring latency, TTFT, and tokens per second accurately",
  "Watermarking and provenance standards like C2PA for AI media",
  "Open source AI licensing models and compliance basics",

  // Fundamentals & Math
  "How transformer self-attention scales with sequence length",
  "Rotary positional embeddings (RoPE) intuition and math",
  "Information theory, cross-entropy, and perplexity in LLMs",
  "Grouped-query attention (GQA) and multi-head latent attention (MLA)",
  "Linear algebra concepts behind low-rank adaptation",
  "Sampling parameters: temperature, top-p, min-p, and DRY penalty",
  "Tokenization pitfalls across multilingual text and code",
  "Understanding scaling laws for pretraining and inference compute",
  "Cosine similarity vs dot product for embedding search",
  "Bayesian uncertainty estimation in machine learning",

  // Emerging Frontiers
  "World models and spatial reasoning in robotics",
  "AI-assisted scientific discovery and protein design",
  "Embodied AI and vision-language-action (VLA) models",
  "Diffusion language models vs autoregressive decoding",
  "Energy-efficient ternary and 1-bit neural networks (BitNet)",
  "Federated and privacy-preserving collaborative training",
  "Formal verification and theorem proving with AI",
  "Real-time multimodal voice and video assistants",
  "Decentralized inference networks for open-weight models",
  "Neuromorphic hardware and next-generation AI chips",
];

/**
 * Get a random subset of search suggestions
 * @param count Number of suggestions to return (default: 4)
 * @returns Array of random suggestion strings
 */
export function getRandomSuggestions(count: number = 4): string[] {
  // Create a copy of the array to avoid modifying the original
  const shuffled = [...searchSuggestions];

  // Fisher-Yates shuffle algorithm
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }

  // Return the first 'count' elements
  return shuffled.slice(0, count);
}
