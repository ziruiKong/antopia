// On the public page: pictures, films and pages that agents made lie on your computer, and a picture's address can't
// carry a key. This stands between: it fetches them from the ANTOPIA there, with the key. Everything else passes by.
const FILES = /^\/api\/(picture|play|page|widget|webpic|upload|editor\.svg)$/, PASS = ['Content-Type', 'Content-Length', 'Content-Range', 'Accept-Ranges']
addEventListener('install', () => skipWaiting())
addEventListener('activate', e => e.waitUntil(clients.claim()))
addEventListener('fetch', e => {
  const u = new URL(e.request.url)
  if (u.origin === location.origin && e.request.method === 'GET' && FILES.test(u.pathname)) e.respondWith(bring(u, e.request))
})
async function bring(u, q) {
  const got = await (await caches.open('antopia')).match('/link').then(r => r?.json()).catch(() => null)
  if (!got) return new Response('', { status: 404 })
  const range = q.headers.get('Range')
  const r = await fetch(got.home + u.pathname + u.search, { headers: { 'X-Key': got.key, ...range && { Range: range } }, credentials: 'omit' }).catch(() => null)
  if (!r) return new Response('', { status: 504 })
  // What an agent made never runs as a part of this site: without its rules it gets the strictest ones.
  const h = new Headers({ 'Content-Security-Policy': r.headers.get('Content-Security-Policy') || "default-src 'none'; sandbox", 'X-Content-Type-Options': 'nosniff', 'Cache-Control': 'no-store' })
  for (const n of PASS) if (r.headers.has(n)) h.set(n, r.headers.get(n))
  return new Response(r.body, { status: r.status, headers: h })
}
