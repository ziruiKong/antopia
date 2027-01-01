// Pages as tabs of the bar on top: a page of the web, drawn by the browser that works behind it (www.py), and a file
// a task made, as it looks. Both have the same thin row of tools.
import { D2, DOWNS, list, round } from './downs.js?v=6d8476f59c'
import { VPNACT, vpnButton, vpnMenu, vpnSeen } from './vpn.js?v=c5173eab52'
import { collect } from './gather.js?v=b57317b842'
import { h, icon, many, post, toast } from './core.js?v=06a6512a7f'
import { noteAt } from './vault.js?v=d3c4401810'
import { APART, apart } from './apart.js?v=2f3fa9e6b4'
import { SPOTACT, leave1, spot } from './watch.js?v=8dfcdd29d8'
import { D as DEV, HERE, INSIDE, inside as behind } from './inside.js?v=53306f6310'
import { take } from './attach.js?v=c300c8323b'
import { WIKIACT, card, cards, leave, look as lookup, rest, shut as shutCard } from './wiki.js?v=0a1034a7e1'
import { S, changed, face } from './store.js?v=4742d021c3'
import { film, filmSize, stop as cut, touched } from './film1.js?v=91c03a68a5'
import { body1, sort, text, tools1, F, LOOKS, owner } from './files.js?v=a6188e0996'
import { away as elsewhere, coming, hearPage, place, real, take as hold1, toPage } from './real.js?v=eb816cc536'

export const W2 = { wide: '', clip: null, side: '', list: null, found: null, busy: '', picks: new Set(), pick: null, plugs: null, size: {}, over: null, open: false }
const one = id => S.www?.tabs.find(t => t.id === id)
const bare = u => u.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '')
const wide = n => !n ? '' : n > 1e9 ? (n / 1e9).toFixed(1) + ' GB' : n > 1e6 ? (n / 1e6).toFixed(1) + ' MB' : Math.max(1, Math.round(n / 1e3)) + ' KB'
export const webName = id => one(id)?.title || 'Web'
export const webGone = id => S.www && !one(id)
export const webSign = id => { const t = one(id); return t?.busy ? h`<i class="spin"></i>` : t?.icon ? h`<img class="wb-i" src="${t.icon}" alt="">` : icon('globe') }

// ---- the picture, and what you do to it
let on = '', es = null, el = null, box = null, line = [], going = false, over = null, nth = 0
const go = b => post('www', { id: on, ...b }).catch(e => toast(e.message, true))
const shape = () => ({ w: Math.round(box?.clientWidth || 1100), h: Math.round(box?.clientHeight || 720), scale: devicePixelRatio || 1 })
function put(e) {
  const last = line.at(-1)
  if (e.k === 'move' && last?.k === 'move') line[line.length - 1] = e
  else if (e.k === 'wheel' && last?.k === 'wheel') { last.dx += e.dx; last.dy += e.dy; last.x = e.x; last.y = e.y } else line.push(e)
  flush()
}
/** What the pointer looks like there: asked now and then while it moves, and once more where it comes to rest. */
let handing = false, handed = null
async function hand(e) {
  handed = e
  if (handing) return
  handing = true
  while (handed) {
    const { x, y } = handed, id = on; handed = null
    try { const r = await post('www', { do: 'pointer', id, x, y }); if (id === on && r.c && el) { el.style.cursor = r.c; over = r.sel } } catch { /* the page is changing */ }
    await new Promise(r => setTimeout(r, 70))
  }
  handing = false
}
/** A wheel turns in steps of a hundred points. The page glides them, as it would in a window of its own. */
let glide = null, turned = 0
const larger = how => { drop(); shutCard(); W2.pick = null; return go({ do: 'zoom', how }) }
function wheel(e) {
  if (e.mod & 6 && !one(on)?.who) { turned += e.dy; if (Math.abs(turned) >= 60) { larger(turned < 0 ? 'in' : 'out'); turned = 0 } return }
  if (Math.abs(e.dx) < 40 && Math.abs(e.dy) < 40 && !glide || e.mod) return put(e)
  if (glide) { Object.assign(glide, { x: e.x, y: e.y, dx: glide.dx + e.dx, dy: glide.dy + e.dy }); return }
  glide = { ...e }
  const id = on; let was = performance.now() - 16
  requestAnimationFrame(function step(now) {
    if (on !== id || !glide) { glide = null; return }
    const part = 1 - Math.exp(-Math.min(60, Math.max(4, now - was)) / 60), few = Math.abs(glide.dx) + Math.abs(glide.dy) < 2, dx = few ? glide.dx : glide.dx * part, dy = few ? glide.dy : glide.dy * part
    was = now; glide.dx -= dx; glide.dy -= dy
    put({ ...glide, dx, dy })
    if (few) glide = null; else requestAnimationFrame(step)
  })
}
async function flush() {
  if (going || !line.length || !on) return
  going = true
  const all = line, id = on
  line = []; if (all.some(e => e.k !== 'move' || e.bs)) touched()
  try { await post('www', { do: 'in', id, all }) } catch { /* the page is changing */ }
  if (all.some(e => e.k === 'move')) hand(all.findLast(e => e.k === 'move'))
  going = false
  if (line.length) requestAnimationFrame(flush)
}
/** Single pictures at once, and the film as soon as it runs. */
function show(id) {
  hear(id)
  if (one(id)?.who) return cut()
  film(id, box, el, () => { es?.close(); es = new EventSource(`/api/www?id=${id}&film=1`); es.addEventListener('end', () => es?.close()) }, begun => { if (begun && on === id && one(id)) setTimeout(() => on === id && box && show(id), 900) })
}
/** A tab that has not drawn anything yet is a black picture. */
function lit(pic) {
  const c = new OffscreenCanvas(12, 12), x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(pic, 0, 0, 12, 12)
  return x.getImageData(0, 0, 12, 12).data.some((v, i) => i % 4 < 3 && v > 24)
}
function hear(id) {
  es?.close()
  const mine = es = new EventSource('/api/www?id=' + id)
  es.onmessage = async e => {
    const [w, ht, b64] = JSON.parse(e.data), n = ++nth, raw = atob(b64), b = new Uint8Array(raw.length)
    for (let i = 0; i < raw.length; i++) b[i] = raw.charCodeAt(i)
    const pic = await createImageBitmap(new Blob([b], { type: 'image/jpeg' })).catch(() => null)
    if (!pic || es !== mine || n < (el?.nth || 0) || !el) return
    if (!el.seen && !(el.seen = lit(pic) || (el.since ||= performance.now()) < performance.now() - 1500)) return pic.close()
    el.nth = n
    if (el.width !== pic.width || el.height !== pic.height) { el.width = pic.width; el.height = pic.height }
    if (!one(id)?.who) { el.style.width = w + 'px'; el.style.height = (Math.abs(pic.width / pic.height / (w / ht) - 1) > .012 ? w * pic.height / pic.width : ht) + 'px' }      // never stretched
    el.getContext('2d', { alpha: false }).drawImage(pic, 0, 0); pic.close(); el.style.visibility = ''
  }
  es.addEventListener('bad', e => { mine.close(); toast(JSON.parse(e.data), true) })
  es.addEventListener('gone', () => mine.close())
  es.addEventListener('end', () => { mine.close(); setTimeout(() => es === mine && on === id && !real(one(id)) && hear(id), 250) })
  es.onerror = () => { mine.close(); if (es === mine && on === id && one(id)) setTimeout(() => es === mine && hear(id), 900) }
}
// ---- the video or picture under the pointer: its button stands on it, and Alt and a click save it at once
let asked = 0, near = 0, away = 0
const inside = (r, p) => r && p.x >= r.x && p.x < r.x + r.w && p.y >= r.y && p.y < r.y + r.h
const drop = () => { clearTimeout(near); asked++; if (W2.over) { W2.over = null; W2.open = false; changed() } }
async function look(p, now) {
  if (!now && inside(W2.over?.at, p)) return W2.over
  const n = ++asked, id = on, r = await post('www', { do: 'under', id, ...p }).catch(() => null)
  if (n !== asked || id !== on) return null
  const had = W2.over; W2.over = r?.at ? r : null
  if (had || W2.over) { W2.open = false; changed() }
  return W2.over
}
export const best = (x, i = 0) => ({ url: x.sizes?.[i]?.url || x.url, pick: x.sizes?.[i]?.pick || '', size: x.sizes?.[i]?.size || x.size || 0, name: x.name })
async function keep(x, i) { if (!x?.url) return x?.why && toast(x.why, true); if (await go({ do: 'save', items: [best(x, i)] })) toast('Saving ' + (x.name || 'it').slice(0, 60)) }
let sizing
const seen = new ResizeObserver(() => { clearTimeout(sizing); sizing = setTimeout(() => on && box?.clientWidth && (filmSize(box, box.clientWidth, box.clientHeight), 1) && post('www', { do: 'size', id: on, ...shape() }).catch(() => { }), 90) })
const mods = e => (e.altKey ? 1 : 0) | (e.ctrlKey ? 2 : 0) | (e.metaKey ? 4 : 0) | (e.shiftKey ? 8 : 0)
const at = e => { const r = el.getBoundingClientRect(), t = one(on), k = t?.who ? t.w / r.width : 1; return { x: Math.round((e.clientX - r.left) * k), y: Math.round((e.clientY - r.top) * k) } }
const B = ['left', 'middle', 'right']
const askWord = b => { const id = on; return one(id)?.who ? null : post('www', { id, ...b }).then(r => id === on ? r : null).catch(() => null) }
/** An agent works there, and you only watch. */
const off = () => { const t = one(on); return t?.who && !t.held }
const keys = () => document.getElementById('wbkeys')
const typeThere = () => real(one(on)) ? toPage() : keys()?.focus({ preventScroll: true })
const aims = () => ['apart', 'spot'].includes(W2.side)

function join() {
  el = document.createElement('canvas'); el.style.visibility = 'hidden'; box.replaceChildren(el)
  let n = 0, was = null
  el.onpointermove = e => {
    if (off()) return
    const p = at(e)
    put({ k: 'move', ...p, bs: e.buttons, b: e.buttons & 1 ? 'left' : 'none', mod: mods(e) })
    clearTimeout(near); clearTimeout(away)
    if (W2.over && !inside(W2.over.at, p)) drop()
    if (!e.buttons && !W2.over) near = setTimeout(() => look(p), 110)
    if (e.buttons || aims()) shutCard(); else rest(p, askWord)
  }
  el.onpointerleave = () => { clearTimeout(near); leave(); away = setTimeout(drop, 350) }
  el.onpointerdown = async e => {
    e.preventDefault(); shutCard()
    const p = at(e), f = keys(), mine = one(on); el.from = p
    if (mine?.who && !box.closest('.wbfull,.wbcol')) { W2.wide = mine.who; return changed() }
    if (mine?.who && !mine.held) { mine.held = true; await go({ do: 'take' }); changed() }
    if (e.altKey && e.button === 0) { const x = await look(p); if (x) return keep(x, 0) }
    el.setPointerCapture(e.pointerId)
    if (W2.pick) { W2.pick = null; changed() }
    if (f) { f.style.left = p.x + 'px'; f.style.top = p.y + 'px'; f.focus({ preventScroll: true }) }
    if (over && e.button === 0) { const r = await go({ do: 'list', ...p }); if (r?.list) { W2.pick = r.list; changed(); return } }
    n = was && e.timeStamp - was.t < 450 && Math.hypot(p.x - was.x, p.y - was.y) < 5 && was.b === e.button ? n % 3 + 1 : 1; was = { ...p, t: e.timeStamp, b: e.button }
    put({ k: 'down', ...p, b: B[e.button] || 'left', bs: e.buttons, n, mod: mods(e) })
  }
  el.onpointerup = e => {
    if (off()) return
    const p = at(e); put({ k: 'up', ...p, b: B[e.button] || 'left', bs: e.buttons, n, mod: mods(e) })
    if (e.button === 0 && (n === 2 || Math.hypot(p.x - el.from?.x, p.y - el.from?.y) > 8)) setTimeout(() => lookup(p, true, askWord), 140)
  }
  el.onmousedown = e => { if (e.button === 1) e.preventDefault() }
  el.oncontextmenu = e => e.preventDefault()
  el.addEventListener('wheel', e => { if (off()) return; e.preventDefault(); drop(); shutCard(); const k = e.deltaMode === 1 ? 32 : 1; wheel({ k: 'wheel', ...at(e), dx: e.deltaX * k, dy: e.deltaY * k, mod: mods(e) }) }, { passive: false })
  const f = keys(); let ime = false
  if (!f || f.joined) return
  f.joined = true
  f.onkeydown = async e => {
    if (e.isComposing || ime || e.key === 'Process' || off()) return
    const cmd = e.ctrlKey || e.metaKey, k = e.key.toLowerCase(), z = cmd && !e.altKey && !one(on)?.who && { '=': 'in', '+': 'in', '-': 'out', '_': 'out', 0: 'as' }[k]
    if (z) { e.preventDefault(); return larger(z) }
    if (cmd && !e.altKey) {
      if (k === 'l') { e.preventDefault(); e.stopPropagation(); document.getElementById('wbat')?.select(); return }
      if (k === 'r') { e.preventDefault(); e.stopPropagation(); return go({ do: 'again' }) }
      if (k === 'v') return e.stopPropagation()              // the paste follows
      if ('kjb`'.includes(k)) return                          // ours
      if (k === 'c' || k === 'x') { e.preventDefault(); e.stopPropagation(); const r = await go({ do: 'copy' }); if (r?.text) navigator.clipboard.writeText(r.text).catch(() => { }); if (k === 'c') return }
    }
    if (e.altKey && /^Arrow(Left|Right)$/.test(e.key)) { e.preventDefault(); e.stopPropagation(); return go({ do: e.key === 'ArrowLeft' ? 'back' : 'fwd' }) }
    e.preventDefault(); e.stopPropagation()
    put({ k: 'key', key: e.key, code: e.code, vk: e.keyCode, mod: mods(e), again: e.repeat, text: cmd ? '' : e.key === 'Enter' ? '\r' : e.key.length === 1 ? e.key : '' })
  }
  f.onkeyup = e => { if (!ime && e.key !== 'Process') { e.stopPropagation(); put({ k: 'keyup', key: e.key, code: e.code, vk: e.keyCode, mod: mods(e) }) } }
  f.oninput = () => { if (ime) return; const v = f.value; f.value = ''; if (v) put({ k: 'text', text: v }) }
  f.addEventListener('compositionstart', () => { ime = true })
  f.addEventListener('compositionend', () => { ime = false; f.oninput() })
  f.onpaste = e => { e.preventDefault(); const v = e.clipboardData.getData('text/plain'); if (v) put({ k: 'text', text: v }) }
}
let inside1 = false, woken = ''
/** A tab from before has no page yet: it gets one. */
const go1 = id => { if (woken === id) return; woken = id; post('www', { do: 'wake', id }).catch(() => { }).finally(() => setTimeout(() => { woken = '' }, 3000)) }
const plain = (key, more) => document.body.dispatchEvent(new KeyboardEvent('keydown', { key, code: key === '`' ? 'Backquote' : key.length === 1 ? 'Key' + key.toUpperCase() : key, bubbles: true, cancelable: true, ...more }))
hearPage({
  move(p) { clearTimeout(near); clearTimeout(away); if (W2.over && !inside(W2.over.at, p)) drop(); if (!W2.over) near = setTimeout(() => look(p), 110); if (aims()) shutCard(); else rest(p, askWord) },
  out() { clearTimeout(near); leave(); away = setTimeout(drop, 350) },
  press() { shutCard(); drop() },
  marked(p) { if (!aims()) setTimeout(() => lookup(p, true, askWord), 140) },
  key({ ctrl, shift, key }) {
    const z = ctrl && { '=': 'in', '-': 'out', 0: 'as' }[key]
    if (z) { larger(z); return toPage() }
    if (ctrl && key === 'l') return document.getElementById('wbat')?.select()
    plain(key, { ctrlKey: ctrl, shiftKey: shift })
  },
})
/** Called after every drawing: joins the picture to the tab you are at, or lets go. */
export function webAt(id) {
  const b = document.getElementById('wbox'), t = one(id)
  const field = document.getElementById('wbat')
  if (field && t && document.activeElement !== field) { const v = t.url === 'about:blank' ? '' : bare(t.url); if (field.value !== v) field.value = v }
  const mine = real(t)
  if (!id || !b || !t || t.url === 'about:blank') { place(null); if (on) { cut(); es?.close(); es = null; on = ''; el = null; box = null; seen.disconnect() } if (field && t && !field.told) { field.told = true; field.focus() } return }
  if (t.who || !mine) place(null)
  if (mine) {
    place(b, t.target); if (!t.target) go1(id)
    if (on === id && box === b && inside1) return
  } else if (on === id && box === b && !inside1) return
  if (!t.who && !mine) { hold1(); if (coming()) return }            // the window takes the pages: a moment later they are real ones
  if (on !== id) { shutCard(); W2.found = null; W2.pick = null; W2.over = null; line = []; if (W2.side === 'clip') W2.side = '' }
  on = id; box = b; inside1 = mine
  if (mine) { cut(); es?.close(); es = null; el = null; seen.disconnect(); b.replaceChildren(); if (document.activeElement?.id !== 'wbat') toPage(); return }
  join()
  if (t.who) { show(id); seen.disconnect(); if (b.closest('.wide')) seen.observe(b); return }
  post('www', { do: 'size', id, ...shape() }).catch(() => { }).then(() => { if (on === id && box === b) show(id) })
  seen.disconnect(); seen.observe(b)
  if (document.activeElement?.id !== 'wbat') keys()?.focus({ preventScroll: true })
}

export async function openWeb(url = '') {
  if (!S.www) return window.open(url || 'about:blank', '_blank', 'noopener,noreferrer')
  await hold1()
  const old = url && S.www.tabs.find(t => !t.who && t.url === url || t.url === url + '/')
  if (old) { location.hash = '#/web/' + old.id; return }
  const m = document.getElementById('main')
  const r = await post('www', { do: 'open', url, w: m?.clientWidth || 1100, h: Math.max(300, (m?.clientHeight || 760) - 44), scale: devicePixelRatio || 1 }).catch(e => { toast(e.message, true) })
  if (r) location.hash = '#/web/' + r.id
}
addEventListener('openweb', e => openWeb(e.detail))
export const shutWeb = id => { if (S.www) S.www = { ...S.www, tabs: S.www.tabs.filter(t => t.id !== id) }; post('www', { do: 'close', id }).catch(() => { }) }

// ---- the pages
const tool = (ic, name, act, more = '') => h`<button class="tool" data-act="${act}" aria-label="${name}" title="${name}" ${more}>${icon(ic)}</button>`
/** Everything that is not needed at every moment, in one menu. */
function more1(t) {
  const on1 = DEV.on.has(t.id), item = (ic, name, act, on, v, key) => h`<button data-act="${act}" ${v ? h`data-v="${v}"` : ''} aria-pressed="${!!on}">${icon(ic)}<span>${name}</span>${key ? h`<small>${key}</small>` : ''}</button>`
  return h`<div class="wbm" data-k="more" role="group" aria-label="More"><div class="wbz"><span>Zoom</span><button class="tool" data-act="webzoom" data-v="out" aria-label="Smaller" title="Smaller (Ctrl and −)" ${t.zoom <= 25 ? 'disabled' : ''}>${icon('minus')}</button><button class="wbzn num" data-act="webzoom" data-v="as" aria-label="${t.zoom}%, back to 100%" title="Back to 100% (Ctrl and 0)">${t.zoom}%</button><button class="tool" data-act="webzoom" data-v="in" aria-label="Larger" title="Larger (Ctrl and +)" ${t.zoom >= 500 ? 'disabled' : ''}>${icon('plus')}</button></div><hr>
    ${item('toNote', 'Keep as a note', 'webclip', W2.side === 'clip')}${item('eye', 'Watch a place', 'webspot', W2.side === 'spot')}${item('apart', 'Take apart', 'webapart', W2.side === 'apart')}<button data-act="webside" data-v="plugins" aria-pressed="${W2.side === 'plugins'}">${icon('puzzle')}<span>Plugins</span>${t.media ? h`<small class="num">${t.media}</small>` : ''}</button><hr>
    ${item('dl1', 'Downloads', 'webmenu', false, 'saves')}${HERE ? item('code', 'Developer tools', 'webdev', on1, '', 'F12') : ''}${on1 ? item(DEV.right ? 'below' : 'side', DEV.right ? 'Tools below the page' : 'Tools beside the page', 'webdock') : ''}</div>`
}
export function web(id) {
  const t = one(id)
  if (!t) return h`<div class="wb0 wb-none"><p>This tab is closed.</p><button class="vo6" data-act="webnew">${icon('globe')}Open a page</button></div>`
  if (t.who) return h`<div class="wb0 wbfull" data-k="webw${id}">${watch(t, true)}</div>`
  if (elsewhere(t)) return h`<div class="wb0 wb-none"><p>This page is open in the ANTOPIA window.</p></div>`
  vpnSeen()
  const blank = t.url === 'about:blank', mine = real(t)
  if (blank) return h`<div class="wb0" data-k="web${id}"><div class="wb-start"><canvas class="vo7" data-own data-k="sgweb" data-kind="web" aria-hidden="true"></canvas><div class="vpn-start"><span class="wb2" data-own data-k="at0"><input type="text" id="wbat" data-web placeholder="Search or type an address" aria-label="Address" autocomplete="off" spellcheck="false"></span>${vpnButton()}${vpnMenu()}</div></div></div>`
  return h`<div class="wb0" data-k="webp${id}"><header class="wb1"><button class="tool" data-act="webdo" data-v="back" aria-label="Back" title="Back" ${t.back ? '' : 'disabled'}>${icon('left')}</button><button class="tool" data-act="webdo" data-v="fwd" aria-label="Forward" title="Forward" ${t.fwd ? '' : 'disabled'}>${icon('right')}</button>${t.busy ? h`<button class="tool" data-act="webdo" data-v="stop" data-k="st" aria-label="Stop" title="Stop">${icon('x')}</button>` : h`<button class="tool" data-act="webdo" data-v="again" data-k="ag" aria-label="Load again" title="Load again">${icon('again1')}</button>`}
      <span class="wb2" data-own data-k="at"><input type="text" id="wbat" data-web placeholder="Search or type an address" aria-label="Address" autocomplete="off" spellcheck="false"><button class="tool" data-act="webout" aria-label="Open in your own browser" title="Open in your own browser">${icon('out')}</button></span>
      ${vpnButton()}${round()}<span class="wbh"><button class="tool" data-act="webmenu" data-v="more" aria-expanded="${D2.open === 'more'}" aria-label="More" title="More">${icon('more')}</button></span>${D2.open === 'vpn' ? vpnMenu() : D2.open === 'more' ? more1(t) : list()}</header>
    <div class="wb3 ${DEV.on.has(id) ? DEV.right ? 'dvr' : 'dvd' : ''}"><div class="wb4"><div class="wbox" id="wbox" data-own data-k="box${id}"></div><textarea id="wbkeys" data-own data-k="keys" aria-label="Type into the page" autocomplete="off" autocapitalize="off" spellcheck="false"></textarea>
      ${W2.over && !aims() ? over1(W2.over) : ''}
      ${!aims() && !W2.over ? card(box?.clientWidth || 1000, box?.clientHeight || 700) : ''}
      ${W2.pick && !mine ? h`<div class="wb-pick" data-k="pick" role="listbox" style="left:${Math.round(W2.pick.x)}px;top:${Math.round(W2.pick.y + W2.pick.h + 2)}px;min-width:${Math.round(W2.pick.w)}px">${W2.pick.all.map((o, i, l) => h`${o.g && o.g !== l[i - 1]?.g ? h`<small>${o.g}</small>` : ''}<button data-act="webpick" data-i="${o.i}" role="option" aria-selected="${o.i === W2.pick.on}" ${o.off ? 'disabled' : ''}>${o.t || ' '}</button>`)}</div>` : ''}
      ${t.ask && !mine ? h`<div class="wb-ask" data-k="ask" role="alertdialog"><p>${t.ask.kind === 'beforeunload' ? 'Leave this page? What you typed may be lost.' : t.ask.text}</p>${t.ask.kind === 'prompt' ? h`<input type="text" id="wbsay" value="${t.ask.say}">` : ''}<div class="row">${t.ask.kind === 'alert' ? '' : h`<button class="btn quiet" data-act="webanswer">Cancel</button>`}<button class="btn go" data-act="webanswer" data-v="1">${t.ask.kind === 'beforeunload' ? 'Leave' : 'OK'}</button></div></div>` : ''}</div>
      ${W2.side ? h`<aside class="wb5" data-k="side">${W2.side === 'clip' ? clip(t) : W2.side === 'words' ? words(t) : W2.side === 'apart' ? apart(t) : W2.side === 'spot' ? spot(t) : W2.found ? found(t) : plugs(t)}<button class="tool wb5x" data-act="webside" data-v="" data-k="x" aria-label="Close" title="Close">${icon('x')}</button></aside>` : ''}${DEV.on.has(id) ? behind(t) : ''}</div></div>`
}
/** The browser an agent works in: what it sees, where it points, and the button that makes it yours for a while. */
function watch(t, full) {
  const wide1 = full || W2.wide === t.who, name = S.tasks[t.who]?.call || 'The agent', spot = !t.held && t.spot
  return h`<div class="wba ${wide1 ? 'wide' : ''}" data-k="wba"><header>${full ? h`<a class="tool" href="#/task/${t.who}/talk" aria-label="To the conversation" title="To the conversation">${icon('left')}</a>` : ''}<b class="cut" title="${t.url}">${t.url === 'about:blank' ? 'Browser' : wide1 ? bare(t.url) : t.title}</b>${wide1 ? h`<button class="btn ${t.held ? 'go' : 'quiet'}" data-act="webhold" data-id="${t.id}">${t.held ? 'Give back' : 'Take over'}</button>` : ''}${full ? '' : h`<button class="tool" data-act="webwide" data-id="${t.who}" aria-label="${wide1 ? 'Close' : 'Larger'}" title="${wide1 ? 'Close' : 'Larger'}">${icon(wide1 ? 'x' : 'full')}</button>`}</header>
    <div class="wbfit" data-held="${!!t.held}"><div class="wbox" id="wbox" data-own data-k="box${t.id}${wide1 ? 'w' : ''}"></div>${spot ? h`<i class="wbspot" data-k="spot" style="left:${spot[0] / t.w * 100}%;top:${spot[1] / t.h * 100}%;width:${spot[2] / t.w * 100}%;height:${spot[3] / t.h * 100}%"></i>` : ''}<textarea id="wbkeys" data-own data-k="keys" aria-label="Type into the page" autocomplete="off" autocapitalize="off" spellcheck="false"></textarea>${t.ask ? h`<div class="wb-ask" data-k="ask"><p>${t.ask.text}</p><div class="row"><button class="btn go" data-act="webanswer" data-v="1">OK</button></div></div>` : ''}</div>
    ${wide1 ? h`<ol class="wbd" aria-label="What ${name} did">${t.held ? h`<li data-k="held"><time>now</time><span>You have it. ${name} waits</span></li>` : ''}${[...t.did || []].reverse().map(([at, w], i) => h`<li data-k="${at}${w}"><time class="num">${new Date(at * 1000).toLocaleTimeString('en-GB')}</time><span class="cut">${w}</span></li>`)}</ol>` : h`<p class="cut">${t.held ? h`You have it. ${name} waits` : t.say || ''}</p>`}</div>`
}
export const ownWeb = tid => S.www?.tabs.find(t => t.who === tid)
/** The same as a column beside the conversation. */
export const beside1 = tid => { const t = W2.wide === tid && ownWeb(tid); return t ? h`<aside class="panel wbcol" data-k="panelw" aria-label="Browser"><div class="grip" id="grip" role="separator" aria-orientation="vertical" aria-label="Width of the browser"></div>${watch(t)}</aside>` : '' }
export const watching = tid => { const t = ownWeb(tid); return t ? watch(t) : '' }

/** A page as a note: what it is called, what is kept of it, and where. */
function clip(t) {
  const c = W2.clip
  if (!c || c.id !== t.id) return h`${top('Keep as a note')}<div class="wb-empty"><i class="spin"></i></div>`
  const tick = (k, name, n) => h`<label class="cl-t" data-k="${k}"><input type="checkbox" data-clip="${k}" ${c.on[k] ? 'checked' : ''}><span>${name}</span><small class="num">${n}</small></label>`
  const f = c.films[c.film], many1 = n => n >= 1e4 ? Math.round(n / 1e3) + 'k' : n
  return h`${top('Keep as a note')}<div class="wb6 cl-0"><textarea class="cl-n" data-own data-k="n${c.key}" data-clip="title" rows="2" aria-label="Name" spellcheck="false">${c.title}</textarea>
    ${[['author', 'Author'], ['published', 'Published'], ['tags', 'Tags'], ['folder', 'Folder']].map(([k, n]) => h`<label class="cl-p" data-k="${k}"><span>${n}</span><input type="text" data-clip="${k}" data-own data-k="${k}${c.key}" value="${c[k] || ''}" placeholder="${k === 'published' ? 'Unknown' : k === 'author' ? 'Unknown' : ''}" spellcheck="false" autocomplete="off"></label>`)}
    <div class="cl-w">${c.words ? tick('text', c.marked ? 'What you marked' : 'Text', `${many1(c.words)} words`) : ''}${c.pics ? tick('pics', 'Pictures', c.pics) : ''}${f ? h`${tick('film', 'Video', '')}${c.films.length > 1 ? h`<label class="wb-sz"><select data-clip="film" aria-label="Which video">${c.films.map((x, i) => h`<option value="${i}" ${i === c.film ? 'selected' : ''}>${x.name || `Video ${i + 1}`}</option>`)}</select>${icon('down')}</label>` : ''}${f.sizes?.length > 1 ? h`<label class="wb-sz"><select data-clip="size" aria-label="Size">${f.sizes.map((s, i) => h`<option value="${i}" ${i === c.size ? 'selected' : ''}>${s.label}</option>`)}</select>${icon('down')}</label>` : ''}` : ''}${c.subs ? tick('subs', 'What is said', 'with times') : ''}</div>
    ${c.start ? h`<p class="cl-s">${c.start}</p>` : ''}</div>
    <footer>${c.done ? h`<a class="btn go" href="#/data/n/${encodeURIComponent(c.done)}">Open the note</a><button class="btn quiet" data-act="webclip" data-v="again">Once more</button>` : h`<button class="btn go" data-act="webkeep" ${c.busy || !(c.words && c.on.text || f && c.on.film || c.subs && c.on.subs) ? 'disabled' : ''}>${c.busy ? h`<i class="spin"></i>` : 'Add to notes'}</button><button class="btn quiet" data-act="website" title="Read the pages of this site into a folder of notes">Whole site</button>`}</footer>`
}
function over1(x) {
  const a = x.at, w = box?.clientWidth || 1000, right = Math.max(8, w - Math.min(w, a.x + a.w) + 8), up = Math.max(8, a.y + 8), l = x.sizes || []
  return h`<div class="wb-over" data-k="over" style="right:${Math.round(right)}px;top:${Math.round(up)}px">${x.why ? h`<span>${x.why}</span>` : h`<button data-act="webover" data-i="0" aria-label="Save" title="Save the largest (Alt and click)">${icon('dl1')}${l[0] ? h`<b class="num">${l[0].label}</b>` : ''}</button>${l.length > 1 ? h`<button data-act="weboverall" aria-expanded="${W2.open}" aria-label="Other sizes" title="Other sizes">${icon('down')}</button>` : ''}`}
    ${W2.open ? h`<div class="wb-sizes">${l.map((s, i) => h`<button data-act="webover" data-i="${i}" data-k="${i}"><b class="num">${s.label}</b><small class="num">${s.size ? (x.plan ? '≈ ' : '') + wide(s.size) : ''}</small></button>`)}</div>` : ''}</div>`
}
const small = (t, x) => x.shot ? h`<img src="${x.shot}" alt="">` : x.pic ? h`<img src="/api/www?id=${t.id}&pic=${x.pic}" alt="" loading="lazy" decoding="async">` : x.clip ? h`<video src="/api/www?id=${t.id}&pic=${x.clip}#t=0.5" muted playsinline preload="metadata"></video>` : ''
const sizesOf = (x, i) => x.sizes?.length > 1 ? h`<label class="wb-sz"><select data-websize="${i}" aria-label="Size">${x.sizes.map((s, k) => h`<option value="${k}" ${(W2.size[x.url] || 0) === k ? 'selected' : ''}>${s.label}</option>`)}</select>${icon('down')}</label>` : x.sizes?.[0] ? h`<small class="num">${x.sizes[0].label}</small>` : ''
const top = (name, back) => !back ? '' : h`<header>${h`<button class="tool" data-act="webside" data-v="plugins" data-back="1" aria-label="All plugins" title="All plugins">${icon('left')}</button>`}</header>`
function plugs(t) {
  if (!W2.plugs) { W2.plugs = []; post('www', { do: 'plugins' }).then(r => { W2.plugs = r.plugins; changed() }).catch(() => { }) }
  return h`${top('Plugins')}<div class="wb6"><label class="wb7" data-k="wk"><i>${icon('skill')}</i><span><b>Encyclopedia</b><small>Rest on a word, or mark one, and a card says what it is</small></span><input type="checkbox" class="switch" data-act="pfset" data-v="wordcards" ${cards() ? 'checked' : ''} aria-label="Encyclopedia"></label>${W2.plugs.map(p => h`<button class="wb7" data-act="webplug" data-id="${p.id}" data-k="${p.id}" ${W2.busy ? 'disabled' : ''}><i>${W2.busy === p.id ? h`<b class="spin"></b>` : icon(['film', 'image', 'doc', 'globe', 'search', 'eye', 'say1'].includes(p.icon) ? p.icon : 'puzzle')}</i><span><b>${p.name}</b><small>${p.about}</small></span>${p.id === 'videos' && t.media ? h`<em class="num">${t.media}</em>` : ''}</button>`)}</div><button class="wb8" data-act="webmake">${icon('plus')}Make a plugin</button>`
}
// ---- the words of a video, line by line as they are heard
const X = { id: '', l: [], busy: false }
const clock = s => { s = Math.floor(s); const p = n => String(n).padStart(2, '0'); return s >= 3600 ? `${Math.floor(s / 3600)}:${p(Math.floor(s / 60) % 60)}:${p(s % 60)}` : `${Math.floor(s / 60)}:${p(s % 60)}` }
const word = b => post('www', { do: 'words', id: on, ...b }).catch(e => { toast(e.message, true) })
async function more(t) {
  if (X.id !== t.id || X.l.length > t.words.n) { X.id = t.id; X.l = [] }
  if (X.busy || X.l.length >= t.words.n) return
  X.busy = true
  const r = await word({ how: 'from', n: X.l.length }); X.busy = false
  if (r && X.id === t.id) { const box = document.querySelector('.wb-w'), low = box && box.scrollHeight - box.scrollTop - box.clientHeight < 80; X.l.push(...r.lines); changed(); if (low && t.words.state === 'on') requestAnimationFrame(() => requestAnimationFrame(() => { const b = document.querySelector('.wb-w'); if (b) b.scrollTop = b.scrollHeight })) }
}
function words(t) {
  const w = t.words
  if (!w || w.state === 'off') return h`${top('', true)}<div class="wb-empty">${w?.why ? h`<p>${w.why}</p><button class="btn quiet" data-act="webwords" data-how="start">Try again</button>` : h`<i class="spin"></i>`}</div>`
  more(t)
  const l = X.id === t.id ? X.l : [], live = w.state === 'on'
  return h`<header><button class="tool" data-act="webside" data-v="plugins" data-back="1" aria-label="All plugins" title="All plugins">${icon('left')}</button><span class="push row" style="gap:2px">${live ? h`<small class="num mute">${w.secs ? Math.min(99, Math.round(w.at / w.secs * 100)) + '%' : clock(w.at)}</small><button class="tool" data-act="webwords" data-how="stop" aria-label="Stop" title="Stop">${icon('pause')}</button>` : ''}<button class="tool" data-act="webwords" data-how="on" aria-pressed="${w.on}" aria-label="On the video" title="On the video">${icon('eye')}</button></span></header>
    ${live ? h`<u class="wb-p" style="--p:${w.secs ? Math.min(100, w.at / w.secs * 100) : 4}%"></u>` : ''}
    <div class="wb6 wb-w">${l.length ? l.map(([a, , s], i) => h`<button data-act="webwords" data-how="to" data-at="${a}" data-k="${i}"><i class="num">${clock(a)}</i><span>${s}</span></button>`) : h`<div class="wb-empty"><i class="spin"></i></div>`}</div>
    <footer><button class="btn go" data-act="webwords" data-how="note" ${l.length ? '' : 'disabled'}>Add to notes</button><button class="btn quiet" data-act="webwords" data-how="file" ${l.length ? '' : 'disabled'}>Save as .srt</button></footer>`
}
function found(t) {
  const f = W2.found, all = f.items, chosen = all.filter((_, i) => W2.picks.has(i))
  if (f.text) return h`${top(f.name, true)}<div class="wb6 wb-text">${f.text.slice(0, 20000)}</div><footer><button class="btn go" data-act="webagent">Give to an agent</button><button class="btn quiet" data-act="webcopy">Copy</button></footer>`
  if (!all.length) return h`${top(f.name, true)}<div class="wb-empty"><p>${f.say || 'Nothing found'}</p><button class="btn quiet" data-act="webplug" data-id="${f.id}">Look again</button></div>`
  return h`${top(`${f.name} ${all.length}`, true)}<div class="wb6">${all.some(x => x.kind !== 'picture') ? all.map((x, i) => h`<div class="wbv" data-k="${x.url}" title="${x.url}"><label class="wbp"><input type="checkbox" data-act="webtick" data-i="${i}" ${W2.picks.has(i) ? 'checked' : ''} aria-label="Choose ${x.name}">${small(t, x)}${x.kind === 'sound' ? icon('say1') : ''}${x.note ? h`<i class="num">${x.note}</i>` : ''}</label><span><b>${x.name || bare(x.url)}</b><small>${[wide(best(x, W2.size[x.url]).size), new URL(x.url).hostname.replace(/^www\./, '')].filter(Boolean).join(' · ')}</small>${sizesOf(x, i)}</span></div>`)
    : h`<div class="wbg">${all.map((x, i) => h`<div data-k="${x.url}" title="${x.name}"><label class="wbp"><input type="checkbox" data-act="webtick" data-i="${i}" ${W2.picks.has(i) ? 'checked' : ''} aria-label="Choose ${x.name}">${small(t, x)}</label>${sizesOf(x, i)}</div>`)}</div>`}</div><footer>${all.length > 1 ? h`<button class="btn quiet" data-act="weball">${chosen.length === all.length ? 'None' : 'All'}</button>` : ''}<button class="btn go" data-act="websave" ${chosen.length ? '' : 'disabled'}>${chosen.length ? `Save ${chosen.length === all.length && all.length > 1 ? 'all ' : ''}${chosen.length}` : 'Save'}</button><button class="btn quiet" data-act="webplug" data-id="${f.id}">Look again</button></footer>`
}

export const WEBACT = {
  ...INSIDE, ...APART, ...DOWNS, ...VPNACT, ...SPOTACT(v => v === undefined ? W2.side : W2.side = v), ...WIKIACT,
  webnew: () => openWeb(''),
  weblink: (e, d) => openWeb(d.url),
  webdo: (e, d) => go({ do: d.v }),
  webzoom: (e, d) => larger(d.v),
  webout() { const t = one(on); if (t) window.open(t.url, '_blank', 'noopener,noreferrer') },
  webside(e, d) { leave1(); W2.side = d.back ? 'plugins' : W2.side === d.v ? '' : d.v; if (d.back || !W2.side) W2.found = null; changed() },
  async webwords(e, d) {
    const r = await word({ how: d.how, at: +d.at, on: !one(on)?.words?.on })
    if (r?.p) location.hash = noteAt(r.p)
    if (r?.name) toast('Saved ' + r.name)
  },
  async webplug(e, d) {
    if (d.id === 'subtitles') { W2.side = 'words'; changed(); if (!await word({ how: 'start' })) { W2.side = 'plugins'; changed() } return }
    const p = W2.plugs.find(p => p.id === d.id), id = on
    W2.busy = d.id; changed()
    const r = await post('www', { do: 'plug', id, name: d.id }).catch(x => { toast(x.message, true) })
    W2.busy = ''
    if (r && id === on) { W2.found = { ...r, id: d.id, name: p.name }; W2.picks = new Set(r.items.length <= 3 ? r.items.keys() : []) }
    changed()
  },
  webtick(e, d) { const i = +d.i; W2.picks.has(i) ? W2.picks.delete(i) : W2.picks.add(i); changed() },
  weball() { const n = W2.found.items.length; W2.picks = new Set(W2.picks.size === n ? [] : W2.found.items.keys()); changed() },
  webover(e, d) { keep(W2.over, +d.i); W2.open = false; changed(); typeThere() },
  weboverall() { W2.open = !W2.open; changed() },
  async websave() { const l = W2.found.items.filter((_, i) => W2.picks.has(i)).map(x => best(x, W2.size[x.url])); if (await go({ do: 'save', items: l })) { W2.side = ''; W2.found = null; W2.picks = new Set(); changed() } },
  webwide(e, d) { W2.wide = W2.wide === d.id ? '' : d.id; changed() },
  async webhold(e, d) { const t = one(d.id), held = !t.held; t.held = held; changed(); await post('www', { do: held ? 'take' : 'give', id: d.id }).catch(x => toast(x.message, true)); if (held) keys()?.focus({ preventScroll: true }) },
  async website() { const t = S.www?.tabs.find(t => t.id === W2.clip?.id); if (t && await collect(t.url)) toast('Its pages are being collected', false, ['See', () => { location.hash = '#/data' }]) },
  async webclip(e, d) {
    if (W2.side === 'clip' && !d.v) { W2.side = ''; return changed() }
    leave1(); const id = on; W2.side = 'clip'; W2.clip = null; changed()
    const r = await post('www', { do: 'clip', id }).catch(x => { toast(x.message, true) })
    if (id !== on || W2.side !== 'clip') return
    if (!r) W2.side = ''
    else W2.clip = { ...r, id, key: Date.now(), tags: 'clippings', folder: 'Clippings', film: 0, size: 0, on: { text: true, pics: true, film: r.films.length === 1, subs: r.subs } }
    changed()
  },
  async webkeep() {
    const c = W2.clip, f = c.films[c.film]; c.busy = true; changed()
    const r = await post('www', { do: 'clip', keep: true, id: c.id, title: c.title.trim(), author: c.author, published: c.published, folder: c.folder, tags: c.tags.split(/[,，\s]+/).filter(Boolean), text: !!c.on.text, pics: !!c.on.pics && !!c.on.text, subs: !!c.on.subs, film: f && c.on.film ? { ...best(f, c.size) } : null }).catch(x => { toast(x.message, true) })
    c.busy = false; if (r) { c.done = r.p; if (r.film) toast('The video is being saved into the note') }
    changed()
  },
  webclear: () => go({ do: 'clear' }),
  webpick(e, d) { W2.pick = null; go({ do: 'pick', i: +d.i }); changed(); keys()?.focus({ preventScroll: true }) },
  webanswer: (e, d) => go({ do: 'answer', yes: !!d.v, say: document.getElementById('wbsay')?.value || '' }),
  async webcopy() { await navigator.clipboard.writeText(W2.found.text).then(() => toast('Copied')).catch(() => toast('Your browser did not allow copying', true)) },
  async webagent() {
    const f = W2.found
    dispatchEvent(new CustomEvent('begin', { detail: '' }))
    await take('newtext', [new File([f.text], (f.title || 'page').replace(/[\\/:*?"<>|]+/g, ' ').trim().slice(0, 60) + '.md', { type: 'text/markdown' })])
  },
  webmake: () => dispatchEvent(new CustomEvent('begin', { detail: 'Make a plugin for ANTOPIA\'s browser: a folder in ~/.antopia/plugins with plugin.json (name, about) and plugin.js. The script runs on the open page and returns { text } or { items: [{ url, name, note }], say }. It should ' })),
}
document.addEventListener('keydown', e => {
  if (e.target.id === 'wbat') {
    if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); e.stopPropagation(); const id = location.hash.split('/')[2], url = e.target.value; e.target.blur(); post('www', { do: 'go', id, url, ...shape() }).catch(x => toast(x.message, true)).then(typeThere) }
    if (e.key === 'Escape') { e.target.blur(); changed() }
  } else if (e.key === 'Escape' && W2.pick) { W2.pick = null; changed() }
}, true)
document.addEventListener('input', e => { const k = e.target.dataset?.clip; if (k && W2.clip && e.target.type !== 'checkbox' && e.target.localName !== 'select') W2.clip[k] = e.target.value }, true)
document.addEventListener('change', e => { const k = e.target.dataset?.clip; if (k && W2.clip) { if (e.target.type === 'checkbox') W2.clip.on[k] = e.target.checked; else if (e.target.localName === 'select') { W2.clip[k] = +e.target.value; if (k === 'film') W2.clip.size = 0 } changed() } })
document.addEventListener('change', e => { const i = e.target.dataset?.websize; if (i != null) { W2.size[W2.found.items[i].url] = +e.target.value; W2.picks.add(+i); changed() } })
document.addEventListener('pointerover', e => { if (e.target.closest?.('.wb-over')) clearTimeout(away); const v = e.target.closest?.('.wbp')?.querySelector('video'); if (v) v.play().catch(() => { }) })
document.addEventListener('pointerout', e => { const p = e.target.closest?.('.wbp'), v = p?.querySelector('video'); if (v && !p.contains(e.relatedTarget)) v.pause() })
document.addEventListener('error', e => { const c = e.target.closest?.('.wbp'); if (c) { c.parentElement.parentElement.className === 'wbg' ? c.parentElement.hidden = true : e.target.remove() } }, true)
document.addEventListener('focusin', e => { if (e.target.id === 'wbat') { const t = one(location.hash.split('/')[2]); if (t && t.url !== 'about:blank') e.target.value = t.url; setTimeout(() => e.target.select()) } })

// ---- a file as a tab
/** What is made to be looked at has a tab of its own. Code stays beside the conversation. */
export const seen1 = p => LOOKS.test(p)
export const seeAt = (id, path) => '#/see/' + encodeURIComponent(id + '|' + path)
const cut2 = k => { const i = k.indexOf('|'); return [k.slice(0, i), k.slice(i + 1)] }
export const seeName = k => cut2(k)[1].split('/').pop()
export const seeSign = k => sort(cut2(k)[1])
export const seeOwner = k => owner(cut2(k)[0])
export function see(k) {
  const [id, path] = cut2(k), t = owner(id)
  if (!t) return h`<div class="wb0 wb-none"><p>The task it belongs to is gone.</p></div>`
  F.at[t.id] = path
  const c = text(t, path)
  return h`<div class="wb0" data-k="see${k}"><header class="wb1"><a class="wb-from" href="#/${t.old ? 'traces/' + t.old : `task/${t.id}/talk`}" title="Back to the conversation">${icon('left')}${t.old ? '' : face(t)}<span class="cut">${t.title || 'Conversation'}</span></a><span class="push row wb-t">${tools1(t, path, c)}</span></header>
    <div class="fbody solo1">${body1(t, path, c)}</div></div>`
}
