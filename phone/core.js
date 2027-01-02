// Small helpers: safe templates, patching the page in place, the server, time.

export const NAME = document.querySelector('meta[name=product]').content
export let TOKEN = document.querySelector('meta[name=token]').content
/** After a restart the program has a new key; the page asks for it, so that nothing you typed is lost to a reload. */
export async function rekey() {
  const m = /<meta name="?token"? content="([\w-]{20,})"/.exec(await fetch(location.pathname, { cache: 'no-store' }).then(r => r.text()).catch(() => ''))
  if (m) TOKEN = m[1]
}

const ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }
export const esc = s => String(s).replace(/[&<>"']/g, c => ESC[c])

export class Html { constructor(s) { this.s = s } toString() { return this.s } }
/** Markup we made ourselves, passed through as it is. */
export const raw = s => new Html(s)
const put = v => v == null ? '' : Array.isArray(v) ? v.map(put).join('') : v instanceof Html ? v.s : esc(v)
/** Everything placed in the template is escaped unless it is itself h`…`. */
export const h = (parts, ...vals) => new Html(parts.reduce((a, p, i) => a + put(vals[i - 1]) + p))

export { md } from './mdown.js'

// Older WebKit puts these floating boxes above the page with its usual stacking order.
export function popover(el, display) {
  if (el.showPopover) return { show: () => el.showPopover(), hide: () => el.hidePopover(), open: () => el.matches(':popover-open') }
  el.setAttribute('popover', 'manual')
  el.style.display = 'none'
  el.style.zIndex = '10000'
  return { show: () => { el.style.display = display }, hide: () => { el.style.display = 'none' }, open: () => el.style.display !== 'none' }
}

// ---- patch: change only what differs, so focus, scroll and typed text survive
const keyOf = n => n.nodeType === 1 ? n.dataset.k || n.id || '' : ''
const alike = (a, b) => a.nodeType === b.nodeType && a.nodeName === b.nodeName && keyOf(a) === keyOf(b)
const parser = new DOMParser()
export function patch(el, html) {
  const doc = parser.parseFromString(`<template>${html}</template>`, 'text/html')
  children(el, doc.head.firstChild.content)
}
function children(a, b) {
  let cur = a.firstChild
  for (const want of [...b.childNodes]) {
    let hit = cur
    if (!hit || !alike(hit, want)) {
      hit = null
      if (keyOf(want)) for (let n = cur; n; n = n.nextSibling) if (alike(n, want)) { hit = n; break }
    }
    if (hit) {
      if (hit !== cur) a.insertBefore(hit, cur)
      else cur = cur.nextSibling
      node(hit, want)
    } else a.insertBefore(want, cur)
  }
  while (cur) { const n = cur.nextSibling; cur.remove(); cur = n }
}
function node(a, b) {
  if (a.nodeType !== 1) { if (a.nodeValue !== b.nodeValue) a.nodeValue = b.nodeValue; return }
  const moved = a.dataset.since !== b.dataset.since
  for (const { name, value } of [...b.attributes]) if (a.getAttribute(name) !== value) {
    a.setAttribute(name, value)
    if (name === 'checked') a.checked = true
  }
  for (const { name } of [...a.attributes]) if (!b.hasAttribute(name) && !(a.nodeName === 'CANVAS' && (name === 'width' || name === 'height')) && !(name === 'open' && a.nodeName === 'DETAILS') && !name.startsWith('data-live') && !(name === 'style' && a.liveKey) && !('em' in a.dataset && (name === 'width' || name === 'height'))) {
    a.removeAttribute(name)
    if (name === 'checked') a.checked = false
  }
  if (a.nodeName === 'TEXTAREA' || a.dataset.own != null) return
  if (a.dataset.since == null) children(a, b)
  else if (moved || !a.firstChild) a.textContent = b.textContent
}

// ---- server
export async function get(path) {
  const r = await fetch('/api/' + path)
  const d = await r.json()
  if (!r.ok) throw Error(d.error || 'Something went wrong')
  return d
}
export async function post(name, body = {}) {
  let r
  try {
    r = await fetch('/api/' + name, { method: 'POST', headers: { 'X-Token': TOKEN, 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
  } catch { throw Error(`${NAME} is not running. Start it again, then reload this page.`) }
  const d = await r.json()
  if (!r.ok) throw Error(d.error || 'Something went wrong')
  return d
}

// ---- words
let skew = 0
export const setClock = serverNow => { skew = serverNow - Date.now() / 1000 }
export const now = () => Date.now() / 1000 + skew
export function resetTime(at) {
  const d = new Date(at * 1000), today = d.toDateString() === new Date().toDateString()
  const time = d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })
  return today ? time : d.toLocaleDateString('en-GB', { weekday: 'short' }) + ' ' + time
}
export function dur(s) {
  s = Math.max(0, s)
  if (s < 1) return s < .05 ? '0s' : s.toFixed(1) + 's'
  if (s < 60) return Math.round(s) + 's'
  if (s < 3600) return Math.floor(s / 60) + 'm ' + String(Math.floor(s % 60)).padStart(2, '0') + 's'
  if (s < 86400) return Math.floor(s / 3600) + 'h ' + String(Math.floor(s % 3600 / 60)).padStart(2, '0') + 'm'
  return Math.floor(s / 86400) + 'd'
}
export const ago = t => { const s = now() - t; return s < 5 ? 'just now' : dur(s) + ' ago' }
const HM = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit' }), DM = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short' })     // making one takes longer than using it a hundred times
export const clock = t => HM.format(t * 1000)
export const day = t => {
  const d = new Date(t * 1000), n = new Date()
  return d.toDateString() === n.toDateString() ? clock(t) : DM.format(d) + ' ' + clock(t)
}
export const money = v => v == null ? '–' : v === 0 ? '$0' : v < .01 ? '<$0.01' : '$' + v.toFixed(2)
export const count = n => n >= 1e6 ? (n / 1e6).toFixed(1) + 'M' : n >= 1e3 ? (n / 1e3).toFixed(n < 1e4 ? 1 : 0) + 'k' : String(n)
export const many = (n, one, more = one + 's') => `${n} ${n === 1 ? one : more}`
export const names = a => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a.at(-1)
/** A span whose text the clock keeps current without a redraw. */
export const since = (t, style = 'dur') => h`<span data-since="${t}" data-style="${style}">${style === 'ago' ? ago(t) : dur(now() - t)}</span>`
/** A number whose digits roll to their new value. */
export const roll = text => h`<span class="roll" role="img" aria-label="${text}">${[...String(text)].map((c, i, a) => /\d/.test(c) ? h`<i data-k="r${a.length - i}" style="--d:${c};--i:${a.length - i}"></i>` : h`<span>${c}</span>`)}</span>`
/** Text in which `names` are set as code. */
export const ticks = text => String(text).split('`').map((x, i) => i % 2 ? h`<code>${x}</code>` : x)
/** The one place a state gets its colour: a soft tint, with a dot that pulses while something runs. */
export const badge = (tone, text, live) => h`<span class="bdg ${tone}">${live ? h`<i class="live"></i>` : ''}${text}</span>`
/** Work in progress. Its label rolls to the next thing being done (see affect.js). */
export const loader = text => h`<span class="think" data-k="think"><i class="lamp yellow" aria-hidden="true"></i><span class="tl2" data-own data-say="${text}"></span></span>`
const RINGS = Array.from({ length: 121 }, (_, i) => [i % 11 - 5, Math.floor(i / 11) - 5]).reduce((l, [x, y]) => { const r = Math.round(Math.hypot(x, y)); if (r < 6) l[r] = (l[r] || '') + `M${x * 8 + 48} ${y * 8 + 48}h0`; return l }, [])
/** While something is fetched: rings of points that swell one after the other. It shows only when there is a wait worth showing. */
export const waits = () => raw(`<div class="ld0" data-k="ld0" role="status" aria-label="Loading"><svg viewBox="0 0 96 96" aria-hidden="true">${RINGS.map((d, i) => `<path d="${d}" style="animation-delay:${i * 130}ms"/>`).join('')}</svg></div>`)
/** A dot whose check, or cross, draws itself. */
export const tickd = ok => h`<svg class="okd ${ok ? '' : 'no'}" viewBox="0 0 16 16" role="img" aria-label="${ok ? 'Done' : 'Failed'}"><circle cx="8" cy="8" r="7"/><path pathLength="1" d="${ok ? 'M5 8.3l2.1 2 4-4.3' : 'M8 4.6v4M8 11v.1'}"/></svg>`
/** The one way to see more of something: a whole row to press, with how much is left. */
export const unfold = (id, open, left = '', was = h`data-was=""`) => h`<button type="button" class="unf1" data-act="wide" data-id="${id}" ${was} aria-expanded="${!!open}" data-k="unf${id}">${icon('down')}<span>${open ? 'Show less' : 'Show more'}</span>${!open && left ? h`<span class="num">${left}</span>` : ''}</button>`
/** The small tinted square that opens a card. */
export const tile = (name, tint = '--ink') => h`<span class="tile" style="--tint:var(${tint})">${icon(name)}</span>`
setInterval(() => {
  for (const e of document.querySelectorAll('[data-since]')) {
    const text = e.dataset.style === 'ago' ? ago(+e.dataset.since) : dur(now() - e.dataset.since)
    if (e.textContent !== text) e.textContent = text
  }
}, 1000)

// ---- icons, one stroke weight
const P = {
  antrail: '<circle cx="3.200" cy="12.800" r="1.700"/><path d="M6.100 12.600h.01M8.700 11.600h.01M9.300 9h.01M7.600 7.100h.01M7.300 4.500h.01M9.600 3.200h.01M12.200 3.100h.01" stroke-width="2"/>',
  prompt: '<rect x="2.2" y="3.2" width="11.6" height="9.6" rx="2.2"/><path d="M5 6.4 6.8 8 5 9.600M8.400 9.800h2.600"/>',
  colony: '<circle cx="8" cy="4.700" r="2.500"/><circle cx="4.300" cy="11.200" r="2.500"/><circle cx="11.700" cy="11.200" r="2.500"/>',
  plan: '<path d="M4 3v10M4 5h5M4 11h5"/><circle cx="11" cy="5" r="1.6"/><circle cx="11" cy="11" r="1.6"/>',
  trace: '<path d="M2.5 4h5M5 8h6M8.5 12h5"/>',
  study: '<path d="M3 13V8M8 13V3M13 13V6"/>',
  aside: '<path d="M3 2.500v5.500a2.500 2.500 0 0 0 2.500 2.500H12M9.500 8l2.500 2.500L9.500 13"/>',
  fork: '<circle cx="4.500" cy="3.700" r="1.700"/><circle cx="11.500" cy="3.700" r="1.700"/><circle cx="4.500" cy="12.300" r="1.700"/><path d="M4.500 5.400v5.200M11.500 5.400v.800a2 2 0 0 1-2 2h-3a2 2 0 0 0-2 2"/>',
  again: '<path d="M13 8a5 5 0 1 1-1.500-3.550M13 2.600v2.700h-2.700"/>',
  github: '<path style="fill:currentColor;stroke:none" d="M8 0c4.420 0 8 3.580 8 8a8.013 8.013 0 0 1-5.450 7.590c-.4.080-.55-.17-.55-.38 0-.27.010-1.130.010-2.200 0-.75-.25-1.230-.54-1.480 1.780-.2 3.650-.88 3.650-3.950 0-.88-.31-1.590-.82-2.150.080-.2.360-1.020-.08-2.120 0 0-.67-.22-2.200.82-.64-.18-1.320-.27-2-.27-.68 0-1.360.090-2 .27-1.530-1.030-2.200-.82-2.200-.82-.44 1.100-.16 1.920-.08 2.120-.51.560-.82 1.280-.82 2.150 0 3.060 1.860 3.750 3.640 3.950-.23.2-.44.550-.51 1.070-.46.210-1.610.550-2.330-.66-.15-.24-.6-.83-1.230-.82-.67.010-.27.380.010.530.340.190.730.9.820 1.130.160.450.680 1.310 2.690.940 0 .670.010 1.300.010 1.490 0 .210-.15.450-.55.380A7.995 7.995 0 0 1 0 8c0-4.420 3.580-8 8-8Z"/>',
  write: '<path d="M13.300 8.300v3.700a1.500 1.500 0 0 1-1.500 1.500H4a1.500 1.500 0 0 1-1.500-1.500V4.200A1.500 1.500 0 0 1 4 2.700h3.700M6.600 9.400l.4-2 5.200-5.200a1.130 1.130 0 0 1 1.600 1.600L8.600 9z"/>',
  chip2: '<rect x="4" y="4" width="8" height="8" rx="1.500"/><path d="M6.500 1.800V4M9.500 1.800V4M6.500 12v2.200M9.500 12v2.200M1.800 6.500H4M1.800 9.500H4M12 6.500h2.200M12 9.500h2.200"/>',
  people: '<circle cx="6" cy="5.600" r="2.300"/><path d="M1.800 13c.4-2.500 2-3.800 4.200-3.800s3.800 1.300 4.200 3.800M10.600 3.500a2.200 2.200 0 0 1 0 4.200M12 9.500c1.300.5 2 1.700 2.200 3.500"/>', trash: '<path d="M3 4.500h10M6.300 4.500V3h3.400v1.500M4.300 4.500l.6 8.500h6.200l.6-8.500M6.800 7v3.700M9.200 7v3.700"/>',
  check: '<path d="M3.5 8.5l3 3 6-7"/>', x: '<path d="M4 4l8 8M12 4l-8 8"/>',
  filter: '<path d="M2.500 4h11M4.700 8h6.600M6.700 12h2.600"/>', save: '<path d="M8 2.800v7M5.200 7.200L8 10l2.800-2.800M3 12.900h10"/>',
  warn: '<path d="M8 2.5l6 10.5H2zM8 6.5v3M8 11.3v.2"/>', ask: '<path d="M6 6a2 2 0 1 1 3 1.7c-.7.4-1 .8-1 1.5M8 11.6v.2"/>',
  lock: '<rect x="4" y="7" width="8" height="6" rx="1.5"/><path d="M5.8 7V5.2a2.2 2.2 0 0 1 4.4 0V7"/>',
  eye: '<path d="M1.8 8S4 3.8 8 3.8 14.2 8 14.2 8 12 12.2 8 12.2 1.8 8 1.8 8z"/><circle cx="8" cy="8" r="1.9"/>', wrap: '<path d="M2.5 4h11M2.5 8h8.4a2.1 2.1 0 0 1 0 4.2H8.6M10 10.4l-1.7 1.8L10 14M2.5 12.2h3"/>', tree: '<path d="M3 2.8v8.4a1 1 0 0 0 1 1h4M3 6h5"/><rect x="8.5" y="4.3" width="4.8" height="3.4" rx=".9"/><rect x="8.5" y="10.4" width="4.8" height="3.4" rx=".9"/>', panel: '<rect x="2.3" y="3" width="11.4" height="10" rx="1.8"/><path d="M10 3v10"/>', side: '<rect x="2.3" y="3" width="11.4" height="10" rx="1.8"/><path d="M6 3v10"/>', gate: '<path d="M8 2.3l4.8 1.8v3.6c0 3-2 5-4.8 6-2.8-1-4.8-3-4.8-6V4.1z"/><path d="M5.9 8l1.5 1.5 2.8-3"/>', undo: '<path d="M5.5 4L3 6.5 5.5 9M3.2 6.5h6a3.3 3.3 0 0 1 0 6.6H7"/>', send: '<path d="M8 2h.01M6 4h.01M8 4h.01M10 4h.01M4 6h.01M8 6h.01M12 6h.01M2 8h.01M8 8h.01M14 8h.01M8 10h.01M8 12h.01M8 14h.01" stroke-width="1.75" stroke-linecap="round"/>', copy: '<rect x="5.5" y="5.5" width="7.5" height="7.5" rx="1.6"/><path d="M10.5 3.2H4.6a1.6 1.6 0 0 0-1.6 1.6v5.7"/>', pen: '<path d="M10.6 3.2l2.2 2.2L6 12.2l-2.9.7.7-2.9z"/>', star: '<path d="M4 3h8v10l-4-2.8L4 13z"/>',
  play: '<path d="M5 3.500v9l7.500-4.500z"/>',
  fold1: '<rect x="2.200" y="3" width="11.600" height="10" rx="1.800"/><path d="M9.800 3v10M5 6.200L6.800 8 5 9.800"/>', slim1: '<rect x="2.200" y="3" width="11.600" height="10" rx="1.800"/><path d="M9.800 3v10M6.800 6.200L5 8l1.800 1.800"/>',
  reply: '<path d="M6.500 3.500 2.500 7.300l4 3.800M2.800 7.300h6.400c2.600 0 4.300 1.700 4.300 4.900"/>',
  say1: '<path d="M2.500 6.200h2.300L8.300 3.200v9.600L4.800 9.800H2.500z"/><path d="M10.600 6a2.900 2.900 0 010 4M12.500 4.200a5.400 5.400 0 010 7.600"/>', dl1: '<path d="M8 2.800v7M5 7l3 3 3-3M3 13h10"/>', panel1: '<rect x="2.500" y="3.500" width="11" height="9" rx="1.600"/><path d="M5 8h6M6.500 6.500L5 8l1.500 1.500M9.500 6.500L11 8l-1.500 1.500"/>', screen1: '<rect x="2.200" y="3" width="11.600" height="7.800" rx="1.400"/><path d="M6 13.200h4M8 10.800v2.400"/>', phone1: '<rect x="4.800" y="2.200" width="6.400" height="11.600" rx="1.600"/><path d="M7.300 11.800h1.400"/>', again1: '<path d="M12.800 8a4.800 4.800 0 1 1-1.500-3.500M12.900 2.600v2.700h-2.700"/>',
  aim: '<path d="M7.200 7.200l6.300 2.300-2.700 1.300-1.300 2.700zM2.500 5V3.500a1 1 0 0 1 1-1H5M8.500 2.500h1.500a1 1 0 0 1 1 1V5M2.500 8.500V10a1 1 0 0 0 1 1H5"/>', grow1: '<path d="M6 2.800H3.800a1 1 0 0 0-1 1V6M10 2.800h2.200a1 1 0 0 1 1 1V6M6 13.200H3.800a1 1 0 0 1-1-1V10M10 13.200h2.200a1 1 0 0 0 1-1V10"/>',
  stop: '<rect x="4.5" y="4.5" width="7" height="7" rx="1"/>', plus: '<path d="M8 3.5v9M3.5 8h9"/>', minus: '<path d="M3.5 8h9"/>',
  phone1: '<rect x="4.500" y="1.800" width="7" height="12.400" rx="1.900"/><path d="M7.300 12h1.400"/>', up2: '<path d="M8 13V3.500M3.800 7.500L8 3.300l4.200 4.200"/>',
  back: '<path d="M9.5 3.5L5 8l4.5 4.5"/>', right: '<path d="M6.5 3.5L11 8l-4.5 4.5"/>', down: '<path d="M3.5 6.5L8 11l4.5-4.5"/>',
  file: '<path d="M4.5 2.5h4.5l3 3v8h-7.5zM9 2.5v3h3"/>', skill: '<path d="M8 4.200C6.600 3.100 4.700 2.800 2.500 3v9.200c2.200-.2 4.100.1 5.500 1.200 1.400-1.100 3.300-1.400 5.500-1.200V3c-2.200-.2-4.100.1-5.500 1.200zM8 4.200v9.200"/>', terminal: '<path d="M3 5l3 3-3 3M8 11.5h5"/>',
  model: '<path d="M8 2.5v11M2.5 8h11M4.2 4.2l7.6 7.6M11.8 4.2l-7.6 7.6"/>', sub: '<path d="M4 3v5a3 3 0 0 0 3 3h5M10 9l2 2-2 2"/>',
  film: '<rect x="2.200" y="3.200" width="11.600" height="9.600" rx="1.600"/><path d="M6.700 6v4l3.200-2z"/>', doc: '<path d="M4 2.500h5L12.500 6v7.500H4z"/><path d="M6 8h4.500M6 10.500h4.500"/>', puzzle: '<rect x="2.500" y="2.500" width="4.400" height="4.400" rx="1.100"/><rect x="2.500" y="9.100" width="4.400" height="4.400" rx="1.100"/><rect x="9.100" y="9.100" width="4.400" height="4.400" rx="1.100"/><path d="M11.300 2.300v4.800M8.900 4.700h4.800"/>', globe: '<circle cx="8" cy="8" r="5.6"/><path d="M2.600 8h10.800M8 2.400c2 1.700 2.700 3.600 2.700 5.600s-.7 3.900-2.700 5.600c-2-1.700-2.700-3.600-2.700-5.600s.7-3.900 2.700-5.600"/>',
  mic: '<rect x="6" y="2" width="4" height="7.5" rx="2"/><path d="M3.75 7.75a4.25 4.25 0 0 0 8.5 0M8 12v2"/>', search: '<circle cx="6.75" cy="6.75" r="4"/><path d="M9.6 9.6l3.65 3.65"/>', gear: '<circle cx="8" cy="8" r="2.2"/><path d="M8 2v2M8 12v2M2 8h2M12 8h2M3.8 3.8l1.4 1.4M10.8 10.8l1.4 1.4M12.2 3.8l-1.4 1.4M5.2 10.8l-1.4 1.4"/>',
  list: '<path d="M3 4.5h10M3 8h10M3 11.5h10"/>',
  flow: '<path d="M2.5 8h3.5c2.5 0 2.5-4 5-4h2.5M6 8c2.5 0 2.5 4 5 4h2.5"/><circle cx="13" cy="4" r=".6"/><circle cx="13" cy="12" r=".6"/>',
  log: '<path d="M2 8h2.6l1.7-4.4L9.4 12l1.7-4H14"/>',
  board: '<path d="M2.8 3.5h10.4v9H2.8zM6.3 3.5v9M9.8 3.5v9"/>',
  cursors: '<path d="M2.500 2.500 8.200 5l-2.500.8L4.900 8.300z"/><path d="M8.200 7.200 14 9.700l-2.500.8-.8 2.500z"/><path d="M2.500 10.200 6 11.700l-1.500.5-.5 1.500z"/>',
  flame: '<path d="M2 3h12M2 6.500h8M2 10h5M2 13.500h3"/>',
  graph: '<circle cx="3.900" cy="8" r="2"/><circle cx="12" cy="3.900" r="2"/><circle cx="12" cy="12.100" r="2"/><path d="M5.700 7.100l4.500-2.300M5.700 8.900l4.500 2.300"/>',
  swarm: '<circle cx="5" cy="5" r="1.7"/><circle cx="11.2" cy="4.2" r="1.3"/><circle cx="11.5" cy="10.8" r="1.7"/><circle cx="4.6" cy="11.6" r="1.3"/><circle cx="8.2" cy="8" r="1"/>',
  up1: '<path d="M12.500 13V9.500a2.500 2.500 0 0 0-2.500-2.500H3.500M6.500 4l-3 3 3 3"/>',
  relay: '<path d="M2.500 5.200h11M10.900 2.600l2.600 2.600-2.600 2.600M13.500 10.800h-11M5.100 8.200l-2.600 2.600 2.600 2.600"/>',
  toNote: '<path d="M13.2 7.2V4.400a1.800 1.800 0 0 0-1.800-1.800H4.600a1.800 1.800 0 0 0-1.800 1.800v7.200a1.800 1.800 0 0 0 1.800 1.800h2.800M5.600 5.800h4.800M5.600 8.400h2.200M11.600 9.600v4.400M9.400 11.800h4.400"/>',
  zip: '<path d="M4 2.500h5L12.500 6v7.500H4z"/><path d="M6.200 2.800h1.600M7.800 4.600H6.200M6.200 6.400h1.600M7.800 8.200H6.200M6 10h2v1.700H6z"/>',
  more: '<path d="M3.6 8h.01M8 8h.01M12.4 8h.01" stroke-width="2"/>',
  dots: '<path stroke-width="2.2" d="M3 13h.01M3 9.700h.01M6.300 13h.01M6.300 9.700h.01M6.300 6.400h.01M9.600 13h.01M9.600 9.700h.01M12.900 13h.01M12.900 9.700h.01M12.900 6.400h.01M12.900 3.100h.01"/>',
  tasks: '<path d="M6.5 4h7M6.5 8h7M6.5 12h7M2.5 4l.8.8 1.4-1.500M2.5 8l.8.8 1.4-1.500M2.5 12l.8.8 1.4-1.5"/>',
  you: '<circle cx="8" cy="5.4" r="2.5"/><path d="M3.2 13.200c.5-2.6 2.4-3.9 4.8-3.900s4.3 1.3 4.8 3.9"/>', to: '<path d="M3 8h10M9.5 4.500L13 8l-3.5 3.5"/>', out: '<path d="M5.5 10.500l5-5M6.5 5.500h4v4"/>',
  left: '<path d="M10 3.500L5.500 8l4.500 4.500"/>',
  up: '<path d="M3.500 9.500L8 5l4.500 4.500"/>',
  clip: '<path d="M12.800 7.300l-5 5a3 3 0 0 1-4.300-4.300l5.300-5.200a2 2 0 0 1 2.900 2.900l-5.200 5.100a1 1 0 0 1-1.500-1.400l4.700-4.700"/>',
  pause: '<path d="M6 4.500v7M10 4.500v7"/>', chat: '<path d="M3.5 3.500h9a1 1 0 0 1 1 1v5.500a1 1 0 0 1-1 1H8l-3 2.500V11H3.500a1 1 0 0 1-1-1V4.500a1 1 0 0 1 1-1z"/>',
  key: '<circle cx="5.5" cy="10.5" r="2.7"/><path d="M7.5 8.500l5-5M10.5 5.500l1.8 1.8"/>', git: '<circle cx="4.5" cy="4" r="1.5"/><circle cx="4.5" cy="12" r="1.5"/><circle cx="11.5" cy="6" r="1.5"/><path d="M4.5 5.500v5M11.5 7.500c0 2.5-4 1.8-6.2 3.2"/>',
  shrink: '<path d="M5 3.500l3 3 3-3M5 12.500l3-3 3 3"/>', grow: '<path d="M5 6l3-3 3 3M5 10l3 3 3-3"/>', grid: '<rect x="3" y="3" width="4" height="4" rx=".8"/><rect x="9" y="3" width="4" height="4" rx=".8"/><rect x="3" y="9" width="4" height="4" rx=".8"/><rect x="9" y="9" width="4" height="4" rx=".8"/>',
  repo: '<path d="M8 2.2l5 2.9v5.8l-5 2.9-5-2.9V5.1zM3.2 5.2L8 8l4.8-2.8M8 8v5.6"/>',
  plug: '<path d="M6 2.5v3M10 2.5v3M4.5 5.5h7v2a3.5 3.5 0 0 1-7 0zM8 11v2.5"/>',
  cost: '<circle cx="8" cy="8" r="5.700"/><path d="M9.900 6.200C9.500 5.500 8.800 5.200 8 5.200c-1.100 0-1.900.5-1.900 1.400 0 2 3.900.9 3.900 2.900 0 .9-.9 1.400-2 1.400-.9 0-1.700-.4-2.100-1.100M8 4v8"/>',
  at: '<circle cx="8" cy="8" r="2.500"/><path d="M10.500 5.500v3.300a1.800 1.800 0 0 0 3.500 0V8a6 6 0 1 0-2.300 4.700"/>', code: '<path d="M5.600 4.500L2.200 8l3.400 3.500M10.400 4.500L13.800 8l-3.400 3.500"/>', below: '<rect x="2.300" y="2.800" width="11.400" height="10.400" rx="2"/><path d="M2.300 9.500h11.400"/>', drop: '<path d="M8 2.200c2.300 2.700 4.200 5 4.200 7.300a4.200 4.200 0 0 1-8.400 0C3.800 7.200 5.700 4.900 8 2.200z"/>', apart: '<path d="M8 2.200 13.500 5 8 7.800 2.500 5z"/><path d="M2.500 8 8 10.800 13.500 8M2.500 11 8 13.800 13.500 11"/>', flask: '<path d="M6.300 2.400h3.400M7 2.400v4L3.300 12a1.200 1.200 0 0 0 1 1.900h7.400a1.200 1.200 0 0 0 1-1.900L9 6.400v-4M5 10h6"/>', slash: '<rect x="2.300" y="2.300" width="11.400" height="11.400" rx="3"/><path d="M9.700 5.200L6.300 10.800"/>', full: '<path d="M6 2.800H2.800V6M10 2.800h3.200V6M6 13.200H2.800V10M10 13.200h3.200V10"/>',
  twin: '<rect x="2.500" y="2.500" width="7.500" height="7.500" rx="1.500"/><path d="M13.500 6v5.500a2 2 0 0 1-2 2H6M6.250 4.750v3M4.750 6.250h3"/>', cols: '<rect x="2.500" y="3" width="11" height="10" rx="1.500"/><path d="M8 3v10"/>', rows: '<rect x="2.500" y="3" width="11" height="10" rx="1.500"/><path d="M2.500 8h11"/>', pin: '<path d="M8 10v4M4.500 10h7l-1.500-2.500V3.500h.500v-1h-5v1h.500v4z"/>',
  link: '<path d="M6.800 9.200a2.700 2.700 0 0 0 3.800 0l2-2a2.700 2.700 0 0 0-3.800-3.800l-.8.8M9.200 6.800a2.700 2.700 0 0 0-3.800 0l-2 2a2.700 2.700 0 0 0 3.800 3.800l.8-.8"/>', parts: '<path d="M2.500 4h2.500M2.500 8h2.500M2.500 12h2.500M7.500 4h6M7.500 8h6M7.500 12h4"/>',
  image: '<rect x="2.5" y="3" width="11" height="10" rx="1.8"/><circle cx="5.8" cy="6.2" r="1"/><path d="M3 11.500l3.200-3 2.300 2 2-1.800 2.700 2.500"/>', clock: '<circle cx="8" cy="8" r="5.5"/><path d="M8 5v3l2 1.5"/>', folder: '<path d="M2 5a1 1 0 0 1 1-1h3.2L8 6h5a1 1 0 0 1 1 1v4a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1z"/>',
}
export const icon = n => new Html(`<svg class="i" viewBox="0 0 16 16" aria-hidden="true">${P[n] || ''}</svg>`)

// ---- solid icons, for the places you go to: one full shape, a lighter one behind it, and what is cut out of it
const cut = (id, hole, body) => `<mask id="cut-${id}"><rect width="16" height="16" fill="#fff"/><g fill="none" stroke="#000" stroke-width="1.700" stroke-linecap="round" stroke-linejoin="round">${hole}</g></mask><g mask="url(#cut-${id})">${body}</g>`
const F = {
  home: '<path class="lo" d="M3 7.200v5.300A1.500 1.500 0 0 0 4.500 14h7a1.500 1.500 0 0 0 1.500-1.500V7.200L8 3z"/><path d="M8.700 1.700a1.100 1.100 0 0 0-1.400 0L1.600 6.500a.75.75 0 0 0 1 1.150L8 3.100l5.400 4.550a.75.75 0 0 0 1-1.150zM6.500 14v-3a1.500 1.500 0 0 1 3 0v3z"/>',
  colony: '<circle class="lo" cx="4.200" cy="11.300" r="3"/><circle class="lo" cx="11.800" cy="11.300" r="3"/><circle cx="8" cy="4.500" r="3"/>',
  chat: '<rect class="lo" x="5.400" y="1.700" width="9.200" height="7.600" rx="2.500"/><path d="M3.900 5.300h5.400a2.500 2.500 0 0 1 2.500 2.500v1.900a2.500 2.500 0 0 1-2.500 2.500H6.700l-2.500 2.100a.6.6 0 0 1-1-.5v-1.700a2.500 2.500 0 0 1-1.800-2.400V7.800a2.500 2.500 0 0 1 2.500-2.500z"/>',
  gate: cut('gate', '<path d="M5.700 8l1.700 1.700 3-3.300"/>', '<path d="M7.500 1.500a1.500 1.500 0 0 1 1 0l4 1.450a1.400 1.400 0 0 1 .9 1.300v3.250c0 3.500-2 5.700-4.850 6.900a1.400 1.400 0 0 1-1.100 0C4.600 13.200 2.600 11 2.600 7.500V4.250a1.400 1.400 0 0 1 .9-1.300z"/>'),
  trace: cut('past', '<path d="M8 4.700V8l2.300 1.500"/>', '<circle cx="8" cy="8" r="6.400"/>'),
  plug: cut('agents', '<path d="M4.900 6l2.300 2.100-2.300 2.100M8.800 10.300h2.500"/>', '<rect x="1.500" y="2.300" width="13" height="11.400" rx="3.200"/>'),
  gear: '<path class="lo ln1" d="M2 5h12M2 11h12"/><circle cx="10.600" cy="5" r="2.600"/><circle cx="5.400" cy="11" r="2.600"/>',
  folder: '<path class="lo" d="M1.500 4.300a1.700 1.700 0 0 1 1.700-1.700h2.500c.5 0 .9.2 1.200.5l1.200 1.200h4.700a1.700 1.700 0 0 1 1.700 1.700V9h-13z"/><rect x="1.500" y="6.300" width="13" height="7.200" rx="1.900"/>',
  check: cut('done', '<path d="M5.300 8.200l1.900 1.900 3.500-3.900"/>', '<circle cx="8" cy="8" r="6.400"/>'),
  plus: cut('new', '<path d="M8 5.100v5.800M5.100 8h5.800"/>', '<circle cx="8" cy="8" r="6.400"/>'),
}
// The places in the sidebar: even outlines that say what is there at a glance.
const L = {
  fork: '<circle cx="4.200" cy="3.700" r="1.800"/><circle cx="11.800" cy="3.700" r="1.800"/><circle cx="8" cy="12.300" r="1.800"/><path d="M4.200 5.500v.6A1.900 1.900 0 0 0 6.100 8h3.800a1.900 1.900 0 0 0 1.900-1.900v-.6M8 8v2.500"/>',
  glass: '<circle cx="4.300" cy="10.700" r="2.900"/><circle cx="11.700" cy="10.700" r="2.900"/><path d="M7 9.900c.6-.5 1.400-.5 2 0M1.600 9.600l1.300-5.300a1.500 1.500 0 0 1 2.950.35v3.900M14.400 9.600l-1.300-5.300a1.500 1.500 0 0 0-2.950.35v3.900M5.850 5.600h4.300"/>',
  drop: '<path d="M8 1.800c2.700 2.900 4.500 5.200 4.500 7.800a4.500 4.500 0 0 1-9 0C3.500 7 5.300 4.700 8 1.800z"/><path d="M5.900 9.900a2.200 2.200 0 0 0 1.700 2"/>',
  pulse: '<path d="M1.500 8h2.800l1.900-5 3.400 10 1.900-5h3"/>',
  sliders: '<path d="M2 5h5.900M12.500 5H14M2 11h1.500M8.100 11H14"/><circle cx="10.200" cy="5" r="2.200"/><circle cx="5.800" cy="11" r="2.200"/>',
  view: '<rect x="2" y="2" width="5" height="6.400" rx="1.300"/><rect x="9" y="2" width="5" height="3.600" rx="1.300"/><rect x="2" y="10.400" width="5" height="3.600" rx="1.300"/><rect x="9" y="7.600" width="5" height="6.400" rx="1.300"/>',
  colony: '<circle cx="8" cy="3.900" r="2.100"/><circle cx="3.900" cy="11.700" r="2.100"/><circle cx="12.100" cy="11.700" r="2.100"/><path d="M7 5.800l-2.100 4M9 5.800l2.100 4M6.100 11.700h3.800"/>',
  chat: '<path d="M1.900 8.300a2.200 2.200 0 0 1 2.200-2.200h4.300a2.200 2.200 0 0 1 2.200 2.200v1.600a2.200 2.200 0 0 1-2.200 2.200H6.300L4 13.900v-1.800a2.200 2.200 0 0 1-2.100-2.200z"/><path d="M5.700 3.700a2.200 2.200 0 0 1 2-1.300h4.200a2.200 2.200 0 0 1 2.200 2.200v2a2.200 2.200 0 0 1-1.100 1.900"/>',
  gate: '<path d="M8 1.900l4.900 1.700v3.900c0 3.200-1.900 5.300-4.900 6.600-3-1.300-4.900-3.400-4.900-6.600V3.600z"/><path d="M5.800 7.900l1.600 1.600 2.900-3.100"/>',
  trace: '<path d="M2.700 5.500A6 6 0 1 1 2 8.300"/><path d="M2.300 2.500v3.100h3.100M8 4.900V8l2.200 1.400"/>',
  plug: '<rect x="2.900" y="5" width="10.200" height="8.200" rx="2.500"/><path d="M8 5V2.300M6.200 8.400v1.300M9.800 8.400v1.300M1.200 8.200v1.900M14.800 8.200v1.900"/>',
  gear: '<path d="M6.900 1.900a2.200 2.200 0 0 1 2.200 0l3 1.750a2.200 2.200 0 0 1 1.100 1.900v3.500a2.200 2.200 0 0 1-1.100 1.900l-3 1.750a2.200 2.200 0 0 1-2.200 0l-3-1.750a2.200 2.200 0 0 1-1.100-1.900v-3.500a2.200 2.200 0 0 1 1.100-1.900z" transform="translate(0 .700)"/><circle cx="8" cy="8" r="2"/>',
  folder: '<path d="M2 4.700a1.500 1.500 0 0 1 1.500-1.500h2.300l1.600 1.700h5.100A1.500 1.500 0 0 1 14 6.400v4.900a1.500 1.500 0 0 1-1.500 1.500h-9A1.500 1.500 0 0 1 2 11.300z"/>',
  base: '<ellipse cx="8" cy="4" rx="5.200" ry="2.100"/><path d="M2.800 4v8c0 1.160 2.330 2.100 5.200 2.100s5.200-.94 5.200-2.100V4M2.800 8c0 1.160 2.330 2.100 5.200 2.100s5.200-.94 5.200-2.100"/>',
  skill: '<path d="M8 4.300C6.500 3.200 4.500 2.800 2.200 3v9.300c2.300-.2 4.300.2 5.800 1.300 1.500-1.100 3.500-1.500 5.800-1.300V3c-2.300-.2-4.300.2-5.800 1.300zM8 4.300v9.300"/>',
  memory: '<circle cx="3.900" cy="12.100" r="1.900"/><circle cx="12.300" cy="3.700" r="1.700"/><path d="M8.200 12.100h.01M10.900 10.500h.01M10.300 7.700h.01M7.300 6.700h.01M6 4.100h.01M8.500 2.900h.01" stroke-width="1.900"/>',
  link: '<circle cx="3.600" cy="8" r="1.900"/><circle cx="12.400" cy="3.900" r="1.900"/><circle cx="12.400" cy="12.100" r="1.900"/><path d="M5.400 7.200l5.200-2.500M5.400 8.800l5.200 2.500"/>',
  check: '<circle cx="8" cy="8" r="6"/><path d="M5.500 8.200l1.700 1.700 3.300-3.600"/>',
}
export const solid = n => L[n] ? new Html(`<svg class="i li1" viewBox="0 0 16 16" aria-hidden="true">${L[n]}</svg>`) : new Html(`<svg class="i so" viewBox="0 0 16 16" aria-hidden="true">${F[n]}</svg>`)

/** Flat signs in two tones: one full shape on one light one (.b), both cut from the same sixteen squares. */
export const FLAT = {
  back: '<path d="M7 6h3.500a3.700 3.700 0 0 1 0 7.400H6.200" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" opacity=".42"/><path d="M7.600 2.400v7.200a.9.9 0 0 1-1.460.7L1.700 6.700a.9.9 0 0 1 0-1.400l4.440-3.600a.9.9 0 0 1 1.460.7z" fill="currentColor" stroke="none"/>', seek: '<path class="b" d="M10.300 11.900l1.600-1.600 2.500 2.500a1.130 1.130 0 0 1-1.600 1.600z"/><path fill-rule="evenodd" d="M6.800 1.600a5.200 5.200 0 1 1 0 10.400 5.200 5.200 0 0 1 0-10.400zm0 2.100a3.100 3.100 0 1 0 0 6.200 3.100 3.100 0 0 0 0-6.200z"/>',
  glass: '<path class="b" d="M3.500 1.900h2.400a1.300 1.300 0 0 1 1.300 1.300v3.600a4.400 4.400 0 0 0-5.300.300l.400-4.100a1.200 1.200 0 0 1 1.200-1.100zM12.500 1.900h-2.400a1.300 1.300 0 0 0-1.300 1.300v3.600a4.400 4.400 0 0 1 5.300.300l-.400-4.100a1.200 1.200 0 0 0-1.200-1.100z"/><circle cx="4.400" cy="11" r="3.300"/><circle cx="11.600" cy="11" r="3.300"/>',
  gate: '<path d="M7.600 1.500v13C4.400 13.100 2.500 10.800 2.500 7.500V4.400a1.300 1.300 0 0 1 .850-1.220z"/><path class="b" d="M8.400 1.500v13c3.200-1.400 5.100-3.700 5.100-7V4.400a1.300 1.300 0 0 0-.850-1.220z"/>',
  plug: '<rect class="b" x="7.250" y="1.500" width="1.500" height="2.900" rx=".750"/><rect class="b" x=".700" y="7.700" width="1.500" height="3.600" rx=".750"/><rect class="b" x="13.800" y="7.700" width="1.500" height="3.600" rx=".750"/><path fill-rule="evenodd" d="M5.600 5.100h4.800A2.600 2.600 0 0 1 13 7.700v3.600a2.600 2.600 0 0 1-2.600 2.600H5.600A2.600 2.600 0 0 1 3 11.300V7.700a2.600 2.600 0 0 1 2.600-2.600zM6.100 8.300a1.200 1.200 0 1 0 0 2.400 1.200 1.200 0 0 0 0-2.400zM9.900 8.300a1.200 1.200 0 1 0 0 2.400 1.200 1.200 0 0 0 0-2.400z"/>',
  book: '<path d="M7.600 4.100v10c-1.500-1-3.300-1.400-5-1.400a1.100 1.100 0 0 1-1.100-1.100V3.700a1.100 1.100 0 0 1 1.100-1.100c1.900 0 3.600.500 5 1.500z"/><path class="b" d="M8.400 4.100v10c1.500-1 3.300-1.400 5-1.400a1.100 1.100 0 0 0 1.100-1.100V3.700a1.100 1.100 0 0 0-1.100-1.100c-1.900 0-3.600.500-5 1.500z"/>',
  trail: '<circle cx="11.100" cy="4.900" r="3.300"/><circle class="b" cx="5.600" cy="8.100" r="2.100"/><circle class="b" cx="3.100" cy="12.700" r="1.500"/><circle class="b" cx="8.300" cy="13" r="1.100"/>',
  github: '<path transform="translate(.8 .8) scale(.9)" d="M8 0c4.420 0 8 3.580 8 8a8.013 8.013 0 0 1-5.450 7.590c-.4.080-.55-.17-.55-.38 0-.27.010-1.130.010-2.200 0-.75-.25-1.230-.54-1.480 1.780-.2 3.650-.88 3.650-3.950 0-.88-.31-1.590-.82-2.150.080-.2.360-1.020-.08-2.120 0 0-.67-.22-2.200.82-.64-.18-1.320-.27-2-.27-.68 0-1.360.090-2 .27-1.530-1.030-2.200-.82-2.200-.82-.44 1.100-.16 1.920-.08 2.120-.51.560-.82 1.280-.82 2.150 0 3.060 1.860 3.750 3.640 3.950-.23.2-.44.550-.51 1.070-.46.210-1.610.550-2.330-.66-.15-.24-.6-.83-1.230-.82-.67.010-.27.380.010.530.340.190.730.9.820 1.130.160.450.680 1.310 2.690.940 0 .670.010 1.300.010 1.490 0 .210-.15.450-.55.380A7.995 7.995 0 0 1 0 8c0-4.420 3.580-8 8-8Z"/>',
  pulse: '<rect class="b" x="1.700" y="6" width="3.100" height="5.500" rx="1.300"/><rect x="6.450" y="2" width="3.100" height="12" rx="1.300"/><rect class="b" x="11.200" y="4.500" width="3.100" height="7" rx="1.300"/>',
  sliders: '<path class="b" d="M2.300 4.200h4.600v1.600H2.300a.800.800 0 0 1 0-1.600zM13.700 10.200H8.900v1.600h4.800a.800.800 0 0 0 0-1.600z"/><circle cx="10.600" cy="5" r="2.900"/><circle cx="5.200" cy="11" r="2.900"/>',
  drop: '<path class="b" d="M11.900 1.600c1.200 1.400 2 2.500 2 3.600a2 2 0 0 1-4 0c0-1.100.800-2.200 2-3.600z"/><path d="M6.700 3.400c2.400 2.800 4.300 5.100 4.300 7.300a4.300 4.300 0 0 1-8.600 0c0-2.200 1.900-4.500 4.300-7.300z"/>',
  skill: '<rect class="b" x="5.800" y="1.700" width="8" height="10" rx="1.700"/><rect x="2.200" y="4.300" width="8" height="10" rx="1.700"/>',
  grid: '<rect x="1.800" y="2.400" width="12.400" height="3.500" rx="1.300"/><rect class="b" x="1.800" y="7.100" width="5.600" height="6.500" rx="1.300"/><rect class="b" x="8.600" y="7.100" width="5.600" height="6.500" rx="1.300"/>',
  flask: '<path class="b" d="M5.600 1.600h4.800a.800.800 0 0 1 0 1.600h-.100v2.900l.800 1.300H4.900l.800-1.300V3.200h-.100a.800.800 0 0 1 0-1.600z"/><path d="M4.300 8.400h7.400l2 3.300a1.800 1.800 0 0 1-1.500 2.700H3.800a1.800 1.800 0 0 1-1.500-2.700z"/>',
  chats: '<path class="b" d="M6.400 2.200h6.200a1.800 1.800 0 0 1 1.800 1.800v3.700a1.800 1.800 0 0 1-1.800 1.800h-.300V6.600a2.100 2.100 0 0 0-2.100-2.100H4.600V4a1.800 1.800 0 0 1 1.800-1.800z"/><path d="M3.400 5.900h5.700a1.800 1.800 0 0 1 1.800 1.800v2.800a1.800 1.800 0 0 1-1.800 1.800H6.600l-2.300 1.900a.450.450 0 0 1-.700-.350V12.300h-.200a1.800 1.800 0 0 1-1.800-1.800V7.700a1.800 1.800 0 0 1 1.800-1.800z"/>',
  clock: '<rect x="1.800" y="2.500" width="7.400" height="3" rx="1.500"/><rect class="b" x="5" y="6.500" width="9.200" height="3" rx="1.500"/><rect x="3.200" y="10.500" width="6.200" height="3" rx="1.500"/>',
  folder: '<path class="b" d="M2 4a1.600 1.600 0 0 1 1.600-1.600h2.600c.500 0 .900.200 1.200.500l1 1.100h4A1.600 1.600 0 0 1 14 5.600v.400H2z"/><rect x="1.600" y="7" width="12.800" height="6.800" rx="1.700"/>',
  scene: '<rect class="b" x="1.500" y="2.300" width="13" height="11.400" rx="2.700"/><circle cx="5.300" cy="5.900" r="1.600"/><path d="M1.700 11.800l2.700-2.500a1.500 1.500 0 0 1 2 0l1.300 1.200 2.500-2.900a1.500 1.500 0 0 1 2.300 0l2 2.300V11a2.700 2.700 0 0 1-2.700 2.700H4.200a2.700 2.700 0 0 1-2.500-1.900z"/>',
  paper: '<rect class="b" x="2.800" y="1.700" width="10.400" height="12.600" rx="1.900"/><path d="M5.900 4.700h4.200a.750.750 0 0 1 0 1.500H5.900a.750.750 0 0 1 0-1.500zM5.900 7.500h4.200a.750.750 0 0 1 0 1.500H5.900a.750.750 0 0 1 0-1.500zM5.900 10.300h1.800a.750.750 0 0 1 0 1.500H5.900a.750.750 0 0 1 0-1.500z"/>',
}
export const flat = n => new Html(`<svg class="i fl0" viewBox="0 0 16 16" aria-hidden="true">${FLAT[n]}</svg>`)

export function toast(text, bad, action) {
  const e = document.createElement('div')
  e.className = 'toast' + (bad ? ' bad' : '')
  e.append(Object.assign(document.createElement('span'), { textContent: text }))
  if (action) {
    const b = Object.assign(document.createElement('button'), { textContent: action[0], className: 'link' })
    b.onclick = () => { e.remove(); action[1]() }
    e.append(b)
  }
  for (const o of document.querySelectorAll('.toast')) if (o.textContent === e.textContent) o.remove()      // said once is enough
  document.getElementById('toasts').append(e)
  setTimeout(() => e.remove(), action ? 9000 : bad ? 7000 : 3500)
}
/** A bar made of points: `parts` are [how many, colour name], each point stands for the same amount. */
export function dots(parts, total, cols = 24) {
  const sum = Math.max(total || 0, parts.reduce((a, p) => a + p[0], 0)) || 1
  let left = cols
  const l = parts.filter(p => p[0] > 0).map(([v, c]) => { const n = Math.min(left, Math.max(1, Math.round(v / sum * cols))); left -= n; return [n, c] })
  return h`<span class="dbar" style="--n:${cols}" aria-hidden="true">${l.map(([n, c]) => h`<i style="--k:${n};color:var(--${c})"></i>`)}${left ? h`<i style="--k:${left}" class="nil"></i>` : ''}</span>`
}

const pt = (x, y, k) => `<circle cx="${x}" cy="${y}" r="2.3" class="w${k}"/>`
/** The four ways to do a piece of work, each as a small figure. */
export const WAY = {
  one: `<path d="M9 13h14"/>${pt(6, 13, 1)}${pt(26, 13, 0)}`,
  swarm: `<path d="M16 6 7 19h18zM16 6v0"/>${pt(16, 6, 1)}${pt(7, 19, 2)}${pt(25, 19, 3)}`,
  many: `<path d="M8 5h14M8 13h14M8 21h14"/>${pt(6, 5, 2)}${pt(6, 13, 1)}${pt(6, 21, 3)}${pt(26, 13, 0)}<path d="M24 3l4 4m0-4-4 4M24 19l4 4m0-4-4 4" class="wx"/>`,
  split: `<path d="M8 13h5c4 0 3-8 9-8h2M13 13h11M13 13c4 0 3 8 9 8h2"/><path d="M12 10.5v5" class="wg"/>${pt(6, 13, 1)}${pt(26, 5, 2)}${pt(26, 13, 2)}${pt(26, 21, 2)}`,
}
export const way = k => raw(`<svg class="way1" viewBox="0 0 32 26" aria-hidden="true">${WAY[k]}</svg>`)

/** What an agent wrote for a teammate, without the code word it uses for that. */
/** Words without their Markdown, for places that show one plain line or two: a link keeps its name, not its address. */
export const lean = s => String(s || '').replace(/!?\[([^\]\n]*)\]\((?:<[^>\n]*>|[^()\s]*)\)/g, '$1').replace(/[`*]/g, '').replace(/^#{1,6}\s+/gm, '')
export const plainly = s => String(s || '').replace(/^[\s>*-]*(TEAM NOTE|ASK|REPLY)\b[ \t]*([^:\n]{0,40}?)[ \t]*\**:\**[ \t]*/, (_, k, who) => k === 'TEAM NOTE' ? 'To everyone: ' : `To ${who || 'the team'}: `)
/** The key of a button, written quietly inside it. */
export const hintKey = k => h`<span class="kh1" aria-hidden="true"><b>${k}</b></span>`

/** Lines added and removed; a file that has no lines, such as slides, is just new or changed. */
export const grew = (add, del) => add || del ? h`<span class="pm"><b>+${add}</b>${del ? h` <i>−${del}</i>` : ''}</span>` : h`<span class="pm mute">Changed</span>`

/** The first plain sentences of a report, for a line or two on a card: no tables, code or headings. */
export const brief1 = s => String(s || '').replace(/```[\s\S]*?(```|$)/g, '').split('\n').filter(l => l.trim() && !/^\s*(\||#|---|===)/.test(l)).join(' ').replace(/!?\[([^\]\n]*)\]\((?:<[^>\n]*>|[^()\s]*)\)/g, '$1').replace(/\*\*/g, '')

/** Back to the latest message; seen only while you are further up. */
export const toEnd = () => h`<button type="button" class="end1" data-act="toend" aria-label="Go to the latest message" title="Go to the latest message">${icon('down')}</button>`

/** Folds the side bar away. It stands in the side bar itself; once that is gone, the bar above has one to bring it back (tabs.js). */
export const fold = () => h`<button type="button" class="tool fold1" data-act="slim" aria-label="Hide the sidebar" data-keys="Ctrl B">${icon('side')}</button>`
