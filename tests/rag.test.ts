import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'fs/promises'
import os from 'os'
import path from 'path'
import { chunkMarkdown, splitTextWithOverlap } from '../lib/rag/chunker'
import { cosineSimilarity, retrieveChunks, type IndexedChunk } from '../lib/rag/retriever'
import { reindexLocalDocs, resolveSafeDocPath, searchLocalDocs } from '../lib/rag/store'

describe('lib/rag', () => {
  it('splits long text with overlap and preserves markdown headings', () => {
    const chunks = splitTextWithOverlap('word '.repeat(300), { maxChars: 200, overlapChars: 40 })
    assert.ok(chunks.length > 5)
    for (const c of chunks) {
      assert.ok(c.length <= 200)
    }

    const mdChunks = chunkMarkdown('# Intro\nHello world.\n\n## Setup\nInstall with pnpm.')
    assert.equal(mdChunks.length, 2)
    assert.equal(mdChunks[0].section, 'Intro')
    assert.equal(mdChunks[1].section, 'Setup')
  })

  it('rejects path traversal outside LOCAL_DOCS_DIR', () => {
    const root = '/tmp/cognito-docs-test'
    assert.equal(resolveSafeDocPath(root, 'notes.md'), path.join(root, 'notes.md'))
    assert.throws(() => resolveSafeDocPath(root, '../etc/passwd'))
    assert.throws(() => resolveSafeDocPath(root, '/etc/passwd'))
  })

  it('ranks chunks using BM25 and fuses vector similarity via RRF', () => {
    const chunks: IndexedChunk[] = [
      {
        id: 'a#0',
        filePath: 'docker.md',
        title: 'Docker Guide',
        text: 'Configure SearXNG and Ollama inside Docker Compose with IPv6 networking.',
        embedding: [0.9, 0.1, 0],
      },
      {
        id: 'b#0',
        filePath: 'baking.md',
        title: 'Bread Recipe',
        text: 'Mix flour, water, yeast, and salt to bake sourdough bread.',
        embedding: [0.0, 0.1, 0.99],
      },
    ]

    const bm25Only = retrieveChunks('Docker SearXNG IPv6', chunks, { topK: 2 })
    assert.equal(bm25Only.length, 1)
    assert.equal(bm25Only[0].filePath, 'docker.md')

    assert.ok(cosineSimilarity([1, 0], [1, 0]) > 0.99)
    const hybrid = retrieveChunks('container networking', chunks, {
      topK: 2,
      queryEmbedding: [0.95, 0.05, 0],
    })
    assert.equal(hybrid[0].filePath, 'docker.md')
  })

  it('indexes and searches real files incrementally in a temp directory', async () => {
    const tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), 'cognito-rag-test-'))
    const indexPath = path.join(tmpDir, '.cognito-index.json')
    try {
      await fs.writeFile(
        path.join(tmpDir, 'guide.md'),
        '# Deployment\nUse Node 26 Alpine and pnpm frozen lockfile for production builds.\n',
        'utf-8'
      )
      await fs.writeFile(
        path.join(tmpDir, 'notes.txt'),
        'French pancake recipe uses flour, milk, eggs, and melted butter.\n',
        'utf-8'
      )

      const ragConfig = {
        docsDir: tmpDir,
        indexPath,
        uploadEnabled: false,
        maxFileSizeBytes: 5 * 1024 * 1024,
      }

      const status = await reindexLocalDocs(ragConfig)
      assert.equal(status.documentCount, 2)
      assert.ok(status.chunkCount >= 2)

      const results = await searchLocalDocs('Node 26 Alpine production', 5, ragConfig)
      assert.ok(results.length >= 1)
      assert.equal(results[0].filePath, 'guide.md')
    } finally {
      await fs.rm(tmpDir, { recursive: true, force: true })
    }
  })
})
