/** @type {import('next').NextConfig} */
const nextConfig = {
  poweredByHeader: false,
  turbopack: {
    root: process.cwd(),
  },
  images: {
    unoptimized: false,
    remotePatterns: [
      {
        protocol: 'https',
        hostname: '**',
      },
    ],
  },
  reactStrictMode: true,
  env: {
    // Only forward non-secret public variables to the client bundle.
    // Server secrets (LLM_API_KEY, OPENAI_API_KEY, MEM0_API_KEY, MEMORY_WEBHOOK_SECRET) stay server-only.
    NEXT_PUBLIC_DEFAULT_OLLAMA_MODEL:
      process.env.LLM_DEFAULT_MODEL || process.env.DEFAULT_OLLAMA_MODEL || '',
    ...Object.fromEntries(
      Object.entries(process.env)
        .filter(([key]) => key.startsWith('NEXT_PUBLIC_'))
        .map(([key, value]) => [key, String(value)])
    ),
  },
  experimental: {
    optimizePackageImports: ['lucide-react', 'radix-ui'],
    serverActions: {
      allowedOrigins: ['localhost:3000'],
    },
  },
}

export default nextConfig
