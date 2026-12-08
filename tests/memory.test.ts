import { describe, it, mock } from 'node:test'
import assert from 'node:assert/strict'
import { saveToMemory } from '../lib/api/memory'

describe('lib/api/memory', () => {
  it('throws cleanly when memory integration is not configured', async () => {
    await assert.rejects(() => saveToMemory({ query: 'hello', content: 'world' }, null), /not configured/i)
  })

  it('posts expected mem0 payload with Token auth header', async () => {
    const originalFetch = globalThis.fetch
    globalThis.fetch = mock.fn(async (input: string | URL | Request, init?: RequestInit) => {
      assert.equal(String(input), 'https://api.mem0.ai/v1/memories/')
      const headers = init?.headers as Record<string, string>
      assert.equal(headers.Authorization, 'Token mem0-secret')
      const body = JSON.parse(String(init?.body))
      assert.equal(body.user_id, 'stig')
      assert.equal(body.messages.length, 2)
      assert.equal(body.metadata.source, 'cognito-ai-search')
      return new Response(JSON.stringify({ id: 'mem_123' }), { status: 200 })
    }) as typeof fetch

    try {
      const res = await saveToMemory(
        { query: 'What is SearXNG?', content: 'A privacy-respecting metasearch engine.' },
        {
          provider: 'mem0',
          apiUrl: 'https://api.mem0.ai/v1',
          apiKey: 'mem0-secret',
          userId: 'stig',
        }
      )
      assert.equal(res.saved, true)
      assert.equal(res.provider, 'mem0')
      assert.equal(res.id, 'mem_123')
    } finally {
      globalThis.fetch = originalFetch
    }
  })

  it('posts structured JSON to generic webhook with secret header', async () => {
    const originalFetch = globalThis.fetch
    globalThis.fetch = mock.fn(async (input: string | URL | Request, init?: RequestInit) => {
      assert.equal(String(input), 'https://hooks.example.com/ingest')
      const headers = init?.headers as Record<string, string>
      assert.equal(headers['X-Cognito-Secret'], 'hook-secret')
      const body = JSON.parse(String(init?.body))
      assert.equal(body.type, 'deep-analysis')
      assert.deepEqual(body.urls, ['https://example.com'])
      return new Response('ok', { status: 200 })
    }) as typeof fetch

    try {
      const res = await saveToMemory(
        {
          query: 'Deep dive',
          content: 'Full analysis text',
          type: 'deep-analysis',
          urls: ['https://example.com'],
        },
        {
          provider: 'webhook',
          userId: 'cognito-user',
          webhookUrl: 'https://hooks.example.com/ingest',
          webhookSecret: 'hook-secret',
        }
      )
      assert.equal(res.saved, true)
      assert.equal(res.provider, 'webhook')
    } finally {
      globalThis.fetch = originalFetch
    }
  })
})
