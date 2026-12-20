const repo = 'imperiumhq/cdn'
const folders = /^(brand|games|art|shots|email)\/[a-z0-9][a-z0-9/.-]*$/
const pinned = /^(v\d+(\.\d+){0,2}|[0-9a-f]{40})$/
const types = {
  webp: 'image/webp',
  avif: 'image/avif',
  png: 'image/png',
  jpg: 'image/jpeg',
  svg: 'image/svg+xml',
  ico: 'image/x-icon',
  woff2: 'font/woff2',
  json: 'application/json; charset=utf-8',
}

function reply(body, status, extra = {}) {
  return new Response(body, {
    status,
    headers: { 'access-control-allow-origin': '*', 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'public, max-age=60', ...extra },
  })
}

export default {
  async fetch(request) {
    if (request.method === 'OPTIONS') return reply(null, 204, { 'access-control-allow-methods': 'GET, HEAD', 'access-control-max-age': '86400' })
    if (request.method !== 'GET' && request.method !== 'HEAD') return reply('Method not allowed\n', 405, { allow: 'GET, HEAD' })

    const url = new URL(request.url)
    if (url.pathname === '/') return Response.redirect(`https://github.com/${repo}`, 302)

    let path = decodeURIComponent(url.pathname.slice(1))
    let ref = 'main'
    const at = path.match(/^@([^/]+)\/(.+)$/)
    if (at) {
      if (!pinned.test(at[1])) return reply('Pin a tag like @v1.2.0 or a full commit hash\n', 400)
      ref = at[1]
      path = at[2]
    }
    if (path.includes('..') || (path !== 'manifest.json' && !folders.test(path))) return reply('Not found\n', 404)
    const type = types[path.split('.').pop()]
    if (!type) return reply('Not found\n', 404)

    const fixed = ref !== 'main'
    const edge = fixed ? 31536000 : 3600
    const origin = await fetch(`https://raw.githubusercontent.com/${repo}/${ref}/${path}`, {
      cf: { cacheEverything: true, cacheTtlByStatus: { '200-299': edge, '404': 60, '500-599': 0 } },
    })
    if (origin.status === 404) return reply('Not found\n', 404)
    if (!origin.ok) return reply('Upstream error\n', 502, { 'cache-control': 'no-store' })

    const headers = {
      'content-type': type,
      'cache-control': fixed ? 'public, max-age=31536000, immutable' : 'public, max-age=3600, stale-while-revalidate=86400',
      'access-control-allow-origin': '*',
      'timing-allow-origin': '*',
      'x-content-type-options': 'nosniff',
      'cross-origin-resource-policy': 'cross-origin',
    }
    const etag = origin.headers.get('etag')
    if (etag) headers.etag = etag
    if (type === 'image/svg+xml') headers['content-security-policy'] = "default-src 'none'; style-src 'unsafe-inline'; sandbox"
    if (etag && request.headers.get('if-none-match') === etag) return new Response(null, { status: 304, headers })
    return new Response(request.method === 'HEAD' ? null : origin.body, { status: 200, headers })
  },
}
