// The interface on a public page. Once you have said yes on your computer, it works with the agents there: the page
// talks to the ANTOPIA running on that computer, in the background. Until then practice agents show how it goes.
if (location.pathname.endsWith('.html')) history.replaceState(null, '', location.pathname.slice(0, -5) + location.search + location.hash)      // the address is /app
const home = document.querySelector('meta[name=program]').content
const top1 = window.top === window              // never from inside someone else's page
const box = await caches.open('antopia').catch(() => null)
const link = top1 ? await box?.match('/link').then(r => r?.json()).catch(() => null) : null
const fetch0 = window.fetch.bind(window)
let key = link?.home === home ? link.key : ''
const far = (path, o = {}) => fetch0(home + path, { ...o, headers: { ...o.headers, 'X-Key': key }, credentials: 'omit', cache: 'no-store' })
const hello = async () => (await far('/api/hello', { signal: AbortSignal.timeout(60000) })).json()

/** The same calls as on the computer itself, sent there. */
function connect() {
  window.fetch = (u, o) => typeof u === 'string' && u.startsWith('/api/') ? far(u, o) : fetch0(u, o)
  window.EventSource = class {
    constructor(path) { this.path = path; this.listen() }
    async listen() {
      for (;;) {
        try {
          const r = await far(this.path)
          if (r.status === 401) { await box.delete('/link'); location.reload(); return }
          if (!r.ok) throw Error()
          this.onopen?.()
          const from = r.body.pipeThrough(new TextDecoderStream()).getReader()
          for (let left = '';;) {
            const { value, done } = await from.read()
            if (done) break
            const parts = (left + value).split('\n\n'); left = parts.pop()
            for (const p of parts) if (p.startsWith('data: ')) this.onmessage?.({ data: p.slice(6) })
          }
        } catch { }
        this.onerror?.()
        await new Promise(r => setTimeout(r, 1500))
      }
    }
  }
  // A download is fetched with the key and then saved.
  addEventListener('click', async e => {
    const a = e.target.closest?.('a[download][href^="/api/"]')
    if (!a) return
    e.preventDefault()
    const r = await far(a.getAttribute('href')), url = URL.createObjectURL(await r.blob())
    Object.assign(document.createElement('a'), { href: url, download: r.headers.get('Content-Disposition')?.match(/filename="([^"]+)"/)?.[1] || a.download || 'file' }).click()
    setTimeout(() => URL.revokeObjectURL(url), 9000)
  }, true)
}

/** What the first steps need to reach the program: the browser asks first, then the program itself, each only once. */
const steps = {
  asks: () => navigator.permissions.query({ name: 'loopback-network' }).then(p => p.state === 'prompt', () => false),
  there: () => hello().then(() => true, () => false),
  async hello() {
    const h = await hello().catch(async () => {
      const p = await navigator.permissions.query({ name: 'loopback-network' }).catch(() => null)
      throw Object.assign(Error(), { why: p?.state === 'denied' ? 'browser' : 'off' })
    })
    return !!h.known
  },
  async pair() {
    const r = await far('/api/pair', { method: 'POST' }), d = await r.json()
    if (!r.ok) throw Error(d.error)
    key = d.key
    await box.put('/link', new Response(JSON.stringify({ home, key })))
  },
  open: connect,
  practice() { sessionStorage.look = '1'; location.hash = '#/'; location.reload() },
}

/** The browser has said yes before, and nothing answers: then the first thing to do is to start the program. */
const asleep = async () => (await navigator.permissions.query({ name: 'loopback-network' }).catch(() => null))?.state === 'granted' && !await steps.there()
let on = false
if (key) {
  const h = await hello().catch(() => null)
  on = !!h?.known
  if (h && !h.known) { key = ''; await box.delete('/link') }
}
if (on) {
  connect()
  await navigator.serviceWorker?.register('bridge.js').then(() => Promise.race([navigator.serviceWorker.ready, new Promise(r => setTimeout(r, 3000))])).catch(() => {})
  await import('./main.js?v=1fc1f17d13')
} else {
  const first = top1 && box && !sessionStorage.look
  if (first) (await import('./welcome.js?v=1fc1f17d13')).welcome({ link: steps, err: key || await asleep() ? 'off' : '', done: () => { location.hash = '#/'; location.reload() } })
  else {
    const store = sessionStorage
    globalThis.WHOLE = 1; globalThis.TOURQ = 'around=0&see=live'
    await import('./tour.js?v=e7731202a3')
    if (top1 && box) {
      const b = Object.assign(document.createElement('button'), { id: 'mine', textContent: 'Sign in', title: 'Practice agents work on this page. Sign in, and your own agents do.' })
      b.onclick = () => { store.removeItem('look'); location.reload() }
      document.body.append(b)
    }
  }
}
