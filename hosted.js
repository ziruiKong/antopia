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

let say = () => {}
/** Asks the browser, then the person at the computer. Both ask only once. */
async function use(b) {
  const was = b.textContent
  b.disabled = true; b.textContent = 'Connecting'
  try {
    const h = await hello().catch(async () => {
      const p = await navigator.permissions.query({ name: 'loopback-network' }).catch(() => null)
      throw Error(p?.state === 'denied' ? 'This browser keeps pages away from your computer. Allow it in the site settings, or use Chrome or Edge' : 'ANTOPIA is not running on this computer. Start it, then try again')
    })
    if (!h.known) {
      b.textContent = 'Say yes in the window'
      const r = await far('/api/pair', { method: 'POST' }), d = await r.json()
      if (!r.ok) throw Error(d.error)
      await box.put('/link', new Response(JSON.stringify({ home, key: d.key })))
    }
    location.hash = '#/'
    location.reload()
  } catch (e) { say(e.message, true); b.disabled = false; b.textContent = was }
}

let on = false
if (key) {
  const h = await hello().catch(() => null)
  on = !!h?.known
  if (h && !h.known) { key = ''; await box.delete('/link') }
}
if (on) {
  connect()
  await navigator.serviceWorker?.register('bridge.js').then(() => Promise.race([navigator.serviceWorker.ready, new Promise(r => setTimeout(r, 3000))])).catch(() => {})
  await import('./main.js')
} else {
  globalThis.WHOLE = 1; globalThis.TOURQ = 'around=0&see=live'
  await import('./tour.js')
  if (top1 && box) {
    ({ toast: say } = await import('./core.js'))
    const b = Object.assign(document.createElement('button'), { id: 'mine', textContent: key ? 'Connect again' : 'Use my agents', title: 'Practice agents work on this page. Connect the ANTOPIA on your computer, and your own agents do.' })
    b.onclick = () => use(b)
    document.body.append(b)
  }
}
