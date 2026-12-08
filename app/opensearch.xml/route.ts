import { NextRequest } from "next/server"

function escapeXml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;")
}

function resolveOrigin(request: NextRequest): string {
  const forwardedHost = request.headers.get("x-forwarded-host")?.split(",")[0]?.trim()
  const host = forwardedHost || request.headers.get("host")?.trim()
  const forwardedProto = request.headers.get("x-forwarded-proto")?.split(",")[0]?.trim()

  if (host) {
    const protocol = forwardedProto || (request.nextUrl.protocol.replace(/:$/, "") || "http")
    return `${protocol}://${host}`
  }

  return request.nextUrl.origin
}

export async function GET(request: NextRequest) {
  const origin = escapeXml(resolveOrigin(request))

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<OpenSearchDescription xmlns="http://a9.com/-/spec/opensearch/1.1/">
  <ShortName>Cognito AI Search</ShortName>
  <Description>Private web search with local AI summaries</Description>
  <InputEncoding>UTF-8</InputEncoding>
  <OutputEncoding>UTF-8</OutputEncoding>
  <Image width="16" height="16" type="image/x-icon">${origin}/favicon.ico</Image>
  <Image width="32" height="32" type="image/png">${origin}/favicon-32x32.png</Image>
  <Url type="text/html" method="get" template="${origin}/?q={searchTerms}" />
</OpenSearchDescription>
`

  return new Response(xml, {
    status: 200,
    headers: {
      "Content-Type": "application/opensearchdescription+xml; charset=utf-8",
      "Cache-Control": "public, max-age=3600",
    },
  })
}
