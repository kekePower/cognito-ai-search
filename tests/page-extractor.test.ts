import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import {
  extractPageContent,
  extractTextFromHtml,
  isPrivateOrReservedIp,
  PageExtractionError,
} from '../lib/api/page-extractor'

describe('lib/api/page-extractor', () => {
  it('blocks private, loopback, link-local, and IPv6 ULA addresses', () => {
    assert.equal(isPrivateOrReservedIp('127.0.0.1'), true)
    assert.equal(isPrivateOrReservedIp('10.0.0.5'), true)
    assert.equal(isPrivateOrReservedIp('172.16.0.1'), true)
    assert.equal(isPrivateOrReservedIp('192.168.1.10'), true)
    assert.equal(isPrivateOrReservedIp('169.254.169.254'), true)
    assert.equal(isPrivateOrReservedIp('::1'), true)
    assert.equal(isPrivateOrReservedIp('fe80::1'), true)
    assert.equal(isPrivateOrReservedIp('fd00::1'), true)
    assert.equal(isPrivateOrReservedIp('::ffff:127.0.0.1'), true)
    // Public IPs should be allowed
    assert.equal(isPrivateOrReservedIp('1.1.1.1'), false)
    assert.equal(isPrivateOrReservedIp('93.184.216.34'), false)
    assert.equal(isPrivateOrReservedIp('2606:4700:4700::1111'), false)
  })

  it('rejects localhost and private IP URLs when allowPrivateUrls is false', async () => {
    await assert.rejects(
      () => extractPageContent('http://127.0.0.1:11434/api/tags'),
      (err: unknown) => err instanceof PageExtractionError && err.code === 'BLOCKED_HOST'
    )
    await assert.rejects(
      () => extractPageContent('http://localhost:3000/'),
      (err: unknown) => err instanceof PageExtractionError && err.code === 'BLOCKED_HOST'
    )
    await assert.rejects(
      () => extractPageContent('http://169.254.169.254/latest/meta-data/'),
      (err: unknown) => err instanceof PageExtractionError && err.code === 'BLOCKED_HOST'
    )
    await assert.rejects(
      () => extractPageContent('file:///etc/passwd'),
      (err: unknown) => err instanceof PageExtractionError && err.code === 'INVALID_URL'
    )
  })

  it('extracts readable text from HTML while stripping scripts, styles, and nav', () => {
    const html = `<!doctype html>
      <html>
        <head><title>Sample &amp; Article</title><style>body{color:red}</style></head>
        <body>
          <nav><a href="/">Home</a></nav>
          <main>
            <h1>Main Heading</h1>
            <p>First paragraph with &quot;quotes&quot;.</p>
            <script>console.log("secret")</script>
            <p>Second paragraph.</p>
          </main>
          <footer>Copyright</footer>
        </body>
      </html>`

    const result = extractTextFromHtml(html, 500)
    assert.equal(result.title, 'Sample & Article')
    assert.match(result.text, /Main Heading/)
    assert.match(result.text, /First paragraph with "quotes"\./)
    assert.doesNotMatch(result.text, /console\.log/)
    assert.doesNotMatch(result.text, /color:red/)
    assert.doesNotMatch(result.text, /Copyright/)
    assert.equal(result.truncated, false)
  })
})
