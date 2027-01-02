const base = new URL(self.registration.scope)
const prefix = 'antopia-phone:' + base.pathname + ':'
const revision = 9
const version = prefix + revision
const own = new Set([
  'index.html', 'app.webmanifest', 'icon.svg', 'icon-180.png', 'icon-192.png', 'icon-512.png', 'icon-maskable-512.png',
  'app.css', 'affect.css', 'show.css', 'phone.css', 'live.css',
  'phone.js', 'extra.js', 'live.js', 'touch.js', 'core.js', 'mdown.js', 'store.js', 'wire.js', 'tunnel.js',
  'ant.js', 'antbot.js', 'genus.js', 'now.js', 'arts.js', 'hold.js', 'logo.js', 'calm.js',
  'logos/claude.svg', 'logos/codex.svg', 'logos/deepseek.svg', 'logos/local.svg', 'logos/antigravity.svg', 'logos/gemini.svg', 'logos/qwen.svg', 'logos/kimi.svg', 'logos/cursor.svg', 'logos/copilot.svg', 'logos/opencode.svg', 'logos/grok.svg', 'logos/codebuddy.svg', 'logos/qoder.svg', 'logos/goose.svg', 'logos/vibe.svg',
].map(path => new URL(path, base).href))
const index = new URL('index.html', base).href

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(version)
    await cache.addAll([...own].map(url => new Request(url, { cache: 'reload', redirect: 'error' })))
    await self.skipWaiting()
  })())
})
async function cleanOlderVersions() {
  for (const key of await caches.keys()) {
    const old = Number(key.slice(prefix.length))
    if (key.startsWith(prefix) && Number.isInteger(old) && old < revision) await caches.delete(key)
  }
}

self.addEventListener('activate', event => {
  event.waitUntil(cleanOlderVersions().then(() => self.clients.claim()))
})
self.addEventListener('message', event => {
  if (event.data === 'phone-cache-ready') event.waitUntil(cleanOlderVersions())
})
self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET') return
  const url = new URL(event.request.url)
  if (url.origin !== base.origin) return
  const entry = event.request.mode === 'navigate' && (url.pathname === base.pathname || url.pathname === new URL(index).pathname)
  const key = entry ? index : url.href
  if (!own.has(key)) return
  event.respondWith(caches.match(key, { cacheName: version }).then(saved => saved || fetch(new Request(key, { redirect: 'error' }))))
})
