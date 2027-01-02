// The phone page's calls, carried by the tunnel: the page asks /api/ as it does at home, and the tunnel brings the answers.
import { T, call, onTunnel, listen, start } from './tunnel.js'
import { changed } from './store.js'
export const L = { get ok() { return ['ready', 'lost'].includes(T.state) }, get off() { return T.state === 'away' }, get bad() { return T.why } }
const blobs = new Map(), BLANK = 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw=='
/** A picture of a task: an empty one at first, then the real one, and the page draws again by itself. */
export function link(path) {
  const k = blobs.get(path); if (k) return k.url
  const x = { url: BLANK }; blobs.set(path, x)
  call('GET', path).then(r => { if (r.status === 200) { x.url = URL.createObjectURL(new Blob([r.bytes], { type: r.type })); changed() } }).catch(() => blobs.delete(path))
  return BLANK
}
const fetch0 = window.fetch.bind(window)
window.fetch = async (u, o = {}) => { if (typeof u !== 'string' || !u.startsWith('/api/')) return fetch0(u, o); const r = await call(o.method || 'GET', u, o.body); return new Response(r.bytes, { status: r.status, headers: { 'Content-Type': r.type } }) }
window.EventSource = class { constructor() { this.readyState = 1; setTimeout(() => this.onopen?.(), 0); this.stop = listen(m => m[0]?.type === 'again' ? this.onopen?.() : this.onmessage?.({ data: JSON.stringify(m) })) } close() { this.readyState = 2; this.stop() } }
await start(); onTunnel(changed)
