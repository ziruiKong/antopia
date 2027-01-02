// The encrypted tunnel to your computer. The relay between the two sees frames it cannot open. The other side, and how it works, is tunnel.py.
const HOST = 'mgzvojtawrbmbvvofjbq.supabase.co', KEY = 'sb_publishable_IZs_6otIk8Lv4l1zPcmWfw_WDfYpSxu', PIECE = 120000      // the relay's public key: it opens no data
export const T = { state: 'joining', name: '', ms: 0, why: '', control: 'off' }
const subs = new Set(), ears = new Set(), enc = new TextEncoder(), dec = new TextDecoder(), sub = crypto.subtle
const put = (state, why = '') => { if (T.state === state && T.why === why) return; T.state = state; T.why = why; subs.forEach(f => f()) }
const tell = () => subs.forEach(f => f())
export const onTunnel = f => { subs.add(f); return () => subs.delete(f) }
export const listen = f => { ears.add(f); return () => ears.delete(f) }
// ---- bytes and keys
const cat = (...l) => { const o = new Uint8Array(l.reduce((n, x) => n + x.length, 0)); let i = 0; for (const x of l) { o.set(x, i); i += x.length } return o }
const rand = n => crypto.getRandomValues(new Uint8Array(n)), hex = b => [...b].map(x => x.toString(16).padStart(2, '0')).join('')
const b64 = b => btoa(String.fromCharCode(...b)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
const un64 = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0))
const root = raw => sub.importKey('raw', raw, 'HKDF', false, ['deriveBits', 'deriveKey'])          // cannot be read out again, not by this page either
const how = (info, salt) => ({ name: 'HKDF', hash: 'SHA-256', salt: salt || new Uint8Array(32), info: enc.encode(info) })
const bits = async (k, info, n = 32, salt) => new Uint8Array(await sub.deriveBits(how(info, salt), k, n * 8))
const aes = (k, info, salt) => sub.deriveKey(how(info, salt), k, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt'])
const close = async (k, iv, d, aad) => new Uint8Array(await sub.encrypt({ name: 'AES-GCM', iv, additionalData: aad }, k, d))
const open = async (k, iv, d, aad) => new Uint8Array(await sub.decrypt({ name: 'AES-GCM', iv, additionalData: aad }, k, d))
// ---- what this phone keeps
const db = () => new Promise((ok, no) => { const r = indexedDB.open('antopia', 1); r.onupgradeneeded = () => r.result.createObjectStore('k'); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error) })
const kept = async (mode, f) => { const d = await db(); try { return await new Promise((ok, no) => { const t = d.transaction('k', mode), r = f(t.objectStore('k')); t.oncomplete = () => ok(r?.result); t.onerror = t.onabort = () => no(t.error) }) } finally { d.close() } }
const load = () => kept('readonly', s => s.get('computer')), save = v => kept('readwrite', s => s.put(v, 'computer')), wipe = () => kept('readwrite', s => s.delete('computer'))
// ---- one connection
let me = null, ws = null, ses = null, room = '', n = 0, last = 0, wait = 1, timer = 0, secret = null, pairing = false, own = null, chain = Promise.resolve(), outs = Promise.resolve(), epoch = 0
const calls = new Map(), ref = () => String(++n)
const text = (topic, ev, d, j = null) => ws?.readyState === 1 && ws.send(JSON.stringify([j, ref(), topic, ev, d]))
function say(body) {
  if (ws?.readyState !== 1) return false
  const j = enc.encode('1'), r = enc.encode(ref()), t = enc.encode('realtime:' + room), e = enc.encode('m')
  ws.send(cat(new Uint8Array([3, j.length, r.length, t.length, e.length, 0, 0]), j, r, t, e, body)); return true
}
function send(kind, body, mid) {
  const s = ses; if (!s?.ok) return Promise.reject(new Error('Not connected'))
  return outs = outs.catch(() => {}).then(async () => {
    const k = Math.max(1, Math.ceil(body.length / PIECE))
    for (let i = 0; i < k; i++) {
      if (ses !== s) throw new Error('The connection was lost')
      const h = new Uint8Array(13), v = new DataView(h.buffer); h[0] = 3; h.set(s.sid, 1); v.setBigUint64(5, BigInt(++s.sent))
      const p = new Uint8Array(9), q = new DataView(p.buffer); p[0] = kind; q.setUint32(1, mid); q.setUint16(5, i); q.setUint16(7, k)
      say(cat(h, await close(s.out, cat(new Uint8Array(4), h.subarray(5)), cat(p, body.subarray(i * PIECE, (i + 1) * PIECE)), h)))
    }
  })
}
async function greet() {
  const k = pairing ? secret : me?.key; if (!k) return
  const num = rand(16), iv = rand(12), head = cat([1], num), d = { t: Date.now() / 1000, z: 'DecompressionStream' in self }
  if (pairing) { own ||= rand(32); d.r = b64(own); d.name = /iPhone|iPad/.exec(navigator.userAgent)?.[0] || (/Android/.test(navigator.userAgent) ? 'Android phone' : 'Phone') }
  ses = { num, ok: false }
  say(cat(head, iv, await close(await aes(k, 'antopia hello'), iv, enc.encode(JSON.stringify(d)), head)))
}
async function welcome(b) {
  const s = ses; if (!s || s.ok || s.sid) return
  const k = pairing ? secret : me.key, mine = b.slice(1, 17), d = JSON.parse(dec.decode(await open(await aes(k, 'antopia welcome', s.num), b.subarray(17, 29), b.subarray(29), b.subarray(0, 17))))
  if (ses !== s) return
  T.name = String(d.name || 'Computer')
  if (pairing) {
    me = { key: await root(await bits(await root(cat(codeKey, own)), 'antopia phone')), name: T.name }; await save(me); pairing = false; secret = codeKey = own = null
    return join()
  }
  const salt = cat(s.num, mine)
  Object.assign(s, { sid: mine.slice(0, 4), out: await aes(k, 'phone to computer', salt), inn: await aes(k, 'computer to phone', salt), sent: 0, got: 0n, parts: new Map(), ok: true })
  T.control = d.control || 'off'; last = Date.now(); wait = 1
  await send(7, enc.encode(String(performance.now())), 0); put('ready'); tell()
  if (greeted) ears.forEach(f => f([{ type: 'again' }])); greeted = true
}
let codeKey = null, greeted = false
async function take(b) {
  const s = ses; if (b[0] === 2) return welcome(b)
  if (b[0] !== 3 || !s?.ok || s.sid.some((x, i) => x !== b[i + 1])) return
  const at = new DataView(b.buffer, b.byteOffset).getBigUint64(5); if (at <= s.got) return
  const d = await open(s.inn, cat(new Uint8Array(4), b.subarray(5, 13)), b.subarray(13), b.subarray(0, 13)); s.got = at; last = Date.now()
  const v = new DataView(d.buffer), kind = d[0], mid = v.getUint32(1), i = v.getUint16(5), k = v.getUint16(7)
  let body = d.subarray(9)
  if (k > 1) { const p = s.parts.get(mid) || s.parts.set(mid, []).get(mid); p[i] = body; if (p.filter(Boolean).length < k) return; s.parts.delete(mid); body = cat(...p) }
  if (kind === 8) { T.ms = Math.max(1, Math.round(performance.now() - +dec.decode(body))); if (T.state === 'lost') put('ready'); return }
  if (kind === 3) { const l = JSON.parse(dec.decode(body)), c = l.find(m => m.type === 'control'); if (c) { T.control = c.control; tell() } return ears.forEach(f => f(l.filter(m => m.type !== 'control'))) }
  if (kind === 4) return frame(body)
  if (kind === 9 && !mid) { const d = JSON.parse(dec.decode(body)); live.on = false; return en?.(d.why || '') }
  const c = calls.get(mid); if (!c) return
  calls.delete(mid); clearTimeout(c.t); c.ok(body)
}
function ask(kind, body, ms = 30000) {
  const mid = ++n
  return new Promise((ok, no) => { calls.set(mid, { ok, no, t: setTimeout(() => { calls.delete(mid); no(new Error('Your computer does not answer.')) }, ms) }); send(kind, body, mid).catch(e => { calls.delete(mid); no(e) }) })
}
export async function call(method, path, body) {
  for (let i = 0; i < 40 && !ses?.ok; i++) await new Promise(r => setTimeout(r, 250))
  const b = await ask(1, cat(enc.encode(JSON.stringify({ m: method, p: path }) + '\n'), body instanceof Uint8Array ? body : body ? enc.encode(typeof body === 'string' ? body : JSON.stringify(body)) : new Uint8Array()))
  const i = b.indexOf(10), h = JSON.parse(dec.decode(b.subarray(0, i))); let out = b.slice(i + 1)
  if (h.z) out = new Uint8Array(await new Response(new Blob([out]).stream().pipeThrough(new DecompressionStream('deflate'))).arrayBuffer())
  return { status: h.status, type: h.type, bytes: out }
}
// ---- the line, kept up
async function join() {
  room = hex(await bits(pairing ? secret : me.key, 'antopia room', 16)); drop('moved'); dial()
}
function drop(why) {
  epoch++; const w = ws; ws = null; ses = null; for (const c of calls.values()) { clearTimeout(c.t); c.no(new Error('The connection was lost')) } calls.clear()
  if (live.on) { live.on = false; en?.(why === 'moved' ? '' : 'The connection was lost.') }
  if (w) { w.onclose = w.onmessage = null; w.close() }
}
function dial() {
  clearTimeout(timer); const at = ++epoch, w = ws = new WebSocket(`wss://${HOST}/realtime/v1/websocket?apikey=${KEY}&vsn=2.0.0`); w.binaryType = 'arraybuffer'; chain = Promise.resolve(); last = Date.now()
  w.onopen = () => { w.send(JSON.stringify(['1', '1', 'realtime:' + room, 'phx_join', { config: { broadcast: { ack: false, self: false }, presence: { enabled: false }, private: false } }])) }
  w.onmessage = ({ data }) => {
    if (typeof data === 'string') { const m = JSON.parse(data); if (m[3] === 'phx_reply' && m[1] === '1') m[4].status === 'ok' ? greet() : lost(); else if (m[3] === 'phx_error' || m[3] === 'phx_close') lost(); return }
    const b = new Uint8Array(data); if (b[0] !== 4) return
    const i = 5 + b[1], j = i + b[2]; if (dec.decode(b.subarray(i, j)) !== 'm') return
    chain = chain.then(() => at === epoch ? take(b.slice(j + b[3])) : 0).catch(() => {})            // what does not open is thrown away
  }
  w.onclose = () => at === epoch && lost()
}
function lost() { drop('lost'); if (T.state === 'ready') put('lost'); clearTimeout(timer); timer = setTimeout(dial, wait * 1000); wait = Math.min(20, wait * 2) }
setInterval(() => {
  if (document.hidden || !ws || ws.readyState !== 1) return
  const q = Date.now() - last
  if (ses?.ok) { if (q > 25000) return lost(); if (q > 12000) put('lost'); send(7, enc.encode(String(performance.now())), 0).catch(() => {}) }
  else if (pairing && q > 11000) { pairing = false; room = ''; drop('moved'); put('none', 'This code was used or is too old. Show a new one on your computer.') }
  else if (q > 4000) { if (T.state !== 'lost' || q > 30000) put(pairing ? 'joining' : 'away', pairing ? '' : 'Your computer does not answer. ANTOPIA has to be open on it.'); greet() }
}, 5000)
setInterval(() => text('phoenix', 'heartbeat', {}), 24000)
document.addEventListener('visibilitychange', () => { if (!document.hidden && room && (!ws || ws.readyState > 1 || Date.now() - last > 12000)) { wait = 1; drop('moved'); dial() } })
addEventListener('online', () => { if (room) { wait = 1; drop('moved'); dial() } })
export const again = () => { if (!room) return; wait = 1; put('joining'); drop('moved'); dial() }
export const forget = async () => { clearTimeout(timer); await wipe(); me = null; room = ''; drop('moved'); put('none') }
/** Takes the code: the 32 characters, or the whole link they stand in. False when there is none. */
export async function pair(w) {
  const c = /(?:^|#)([\w-]{32})$/.exec(String(w).trim())?.[1]; if (!c) return false
  codeKey = await bits(await root(un64(c)), 'antopia code'); secret = await root(codeKey); pairing = true; join(); return true
}
export async function start() {
  const c = location.hash
  if (/^#[\w-]{32}$/.test(c)) { history.replaceState(null, '', location.pathname + location.search); return void await pair(c) }           // the code does not stay in the address
  me = await load().catch(() => null); if (!me) return put('none')
  T.name = me.name; join()
}
// ---- the screen
let fr = null, en = null, moved = 0, later = null, ready = null
function frame(b) {
  const i = b.indexOf(10), d = JSON.parse(dec.decode(b.subarray(0, i))); let at = i + 1
  const tiles = d.tiles.map(([x, y, w, h, k]) => ({ x, y, w, h, jpg: b.subarray(at, at += k) }))
  Promise.resolve(fr?.({ w: d.w, h: d.h, full: d.full, tiles, cursor: d.cursor })).catch(() => {}).then(() => send(10, enc.encode(JSON.stringify({ n: d.n })), 0)).catch(() => {})
}
const push = e => send(6, enc.encode(JSON.stringify(e)), 0).catch(() => {})
export const live = {
  on: false,
  async open({ pin, display = 0, wide = 1280 } = {}) {
    const d = JSON.parse(dec.decode(await ask(5, enc.encode(JSON.stringify({ do: 'open', pin, display, wide })))))
    if (!d.ok) throw Object.assign(new Error(d.error || 'That did not work.'), { code: d.code, left: d.left })
    live.on = true; return d
  },
  onframe(f) { fr = f }, onend(f) { en = f },
  send(e) {
    if (!live.on) return
    if (e.k !== 'move') { if (later) { clearTimeout(ready); ready = null; push(later); later = null } return push(e) }
    const q = 33 - (Date.now() - moved); if (q <= 0 && !ready) { moved = Date.now(); return push(e) }
    later = e; ready ||= setTimeout(() => { ready = null; if (later) { moved = Date.now(); push(later); later = null } }, Math.max(1, q))
  },
  close() { if (live.on) { live.on = false; send(5, enc.encode('{"do":"close"}'), 0).catch(() => {}) } },
}
