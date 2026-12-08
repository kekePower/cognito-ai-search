// A curated list of modern AI, local inference, self-hosting, and tech search suggestions (2026+)
export const searchSuggestions = [
  // Open-Weight & Local LLMs (Late 2026)
  "Qwen4-35B-A3B hybrid Gated DeltaNet and sparse attention explained",
  "Gemma 4 E4B vs 26B A4B MoE vs 31B Dense for local inference",
  "DeepSeek-V4.1 Flash MIT-licensed MoE with 1M context window",
  "Devstral Small 2 for local agentic coding and tool calling",
  "GLM-5.3 and GLM-5.3-Flash for long-horizon agentic coding",
  "Kimi K3 vs K2.7 Code on repository-scale software engineering",
  "GPT-OSS-20B vs GPT-OSS-120B running locally via Ollama",
  "MiniMax M3 and M4 long-context multimodal MoE capabilities",
  "NVIDIA Nemotron 3 Ultra and 3.5 Super VL for enterprise RAG",
  "AI2 OLMo fully open weights, datasets, and training recipes",
  "Qwen3-Coder-Next 80B MoE on 64GB unified memory setups",
  "Mistral Small 3.1 speed and Apache 2.0 enterprise deployment",

  // Reasoning, Post-Training & Fine-Tuning
  "Test-time compute scaling and configurable thinking modes in Gemma 4",
  "GRPO vs PPO and DPO for reinforcement learning on reasoning LLMs",
  "How verifiable rewards train stronger coding and math models",
  "LoRA, QLoRA, and DoRA fine-tuning comparison",
  "Unsloth vs Axolotl for fast local model fine-tuning",
  "Synthetic data generation for domain-specific post-training",
  "Distilling frontier reasoning capabilities into edge models",
  "Mitigating catastrophic forgetting during continual fine-tuning",
  "Hybrid linear attention (Gated DeltaNet) for 1M-token contexts",
  "Structured JSON output and grammar-constrained decoding",

  // Agentic AI, MCP & Tool Calling
  "Model Context Protocol (MCP) architecture and server setup",
  "Building reliable multi-step AI agents with native tool calling",
  "Sandboxing code execution for autonomous coding agents",
  "Agentic coding workflows and human-in-the-loop review",
  "Evaluating coding agents on Terminal-Bench and SWE-bench",
  "Orchestrating multi-agent systems with shared memory",
  "Tool-calling reliability across Qwen 4, Gemma 4, and Devstral",
  "Browser automation and computer-use agents explained",
  "Guardrails and permission boundaries for autonomous agents",
  "Long-term agent memory architectures like mem0",

  // Local AI Servers, Inference & Serving
  "Ollama vs llama.cpp server vs LM Studio comparison",
  "vLLM vs SGLang for high-throughput MoE LLM serving",
  "Running OpenAI-compatible local endpoints with Open WebUI",
  "GGUF vs EXL2 vs AWQ vs FP8 quantization tradeoffs",
  "KV-cache quantization and prefix caching for long contexts",
  "Speculative decoding techniques for faster local token generation",
  "Continuous batching and PagedAttention in production LLM servers",
  "FlashAttention-3 optimizations on modern GPUs",
  "Offloading large MoE models across GPU VRAM and system RAM",
  "MLX framework for fast local inference on Apple Silicon",

  // Modern AI Hardware (2026+)
  "NVIDIA RTX 5090 32GB GDDR7 vs Blackwell workstation GPUs",
  "Apple M5 Max vs M5 Ultra unified memory for 120B+ MoE models",
  "AMD Ryzen AI Max+ 395 (Strix Halo) 128GB for local LLMs",
  "AMD ROCm and Vulkan vs NVIDIA CUDA for llama.cpp inference",
  "Multi-GPU tensor parallelism on consumer motherboards",
  "Memory bandwidth vs TFLOPS bottleneck in LLM token generation",
  "NPUs and edge accelerators for on-device multimodal AI",
  "Power efficiency of Apple M5 Ultra vs multi-GPU inference rigs",
  "FP4 and FP8 hardware acceleration explained",
  "Estimating VRAM requirements for quantized MoE models and 256K context",

  // RAG, Search & Knowledge Systems
  "Hybrid search combining BM25 and dense vector embeddings",
  "Reciprocal Rank Fusion (RRF) for better retrieval ranking",
  "Agentic RAG vs traditional retrieve-then-generate pipelines",
  "Contextual retrieval and late chunking for RAG accuracy",
  "Best open-weight embedding and reranker models for local RAG",
  "Chunking strategies for Markdown, code, and PDF documents",
  "GraphRAG vs vector RAG for complex knowledge bases",
  "Self-hosting SearXNG with custom engines and JSON API",
  "Local-first personal knowledge bases with private AI search",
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
  "Managing API keys and secrets safely in self-hosted Next.js apps",
  "Observability and token usage tracking for local LLM gateways",

  // Modern AI Dev Stack (Python & TypeScript)
  "Using uv for fast Python environments and dependency management",
  "PyTorch 2 torch.compile performance tuning guide",
  "FastAPI streaming endpoints with Server-Sent Events for LLMs",
  "TypeScript AI backends and runtime schema validation with Zod",
  "Next.js App Router patterns for responsive AI search interfaces",
  "WebGPU and ONNX Runtime Web for in-browser AI inference",
  "Running open-weight speech recognition models locally",
  "Local text-to-speech models for natural voice assistants",
  "Open-weight image and video generation workflows with ComfyUI",
  "Polars vs DuckDB for fast local dataset preprocessing",

  // Evaluation, Safety & Alignment
  "LLM-as-a-judge evaluation best practices and pitfalls",
  "Detecting and reducing hallucinations in grounded web search",
  "Prompt injection defenses for web-browsing AI assistants",
  "Red teaming open-weight models for safety and robustness",
  "Mechanistic interpretability and sparse autoencoders",
  "Tiered safety evaluation frameworks for frontier open weights",
  "Benchmark contamination and designing private eval suites",
  "Measuring latency, TTFT, and tokens per second accurately",
  "Watermarking and provenance standards like C2PA for AI media",
  "Comparing Apache 2.0, MIT, and custom open-weight AI licenses",

  // Fundamentals & Math
  "How sparse attention scales to 1-million-token context windows",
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
  "Real-time native multimodal audio, vision, and video models",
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
