// In ANTOPIA's own window on Windows the pages of the built-in browser are real ones (win/Web.cs). They lie above this page,
// exactly where #wbox leaves room. This tells the window where that is, and what of ANTOPIA stands over it and has to stay free.
import { own } from './own.js?v=dc93a5fbdb'
import { post } from './core.js?v=06a6512a7f'
import { S, changed } from './store.js?v=4742d021c3'

const host = own ? window.chrome.webview : null, say = m => host.postMessage(m)
let can = false, asking = 0, failed = 0, lost = false, heard = {}
/** The pages are real ones, and this is the window that has them. */
export const real = t => !!(can && S.www?.real && t && !t.who)
/** They are in ANTOPIA's window, and this is another browser. */
export const away = t => !!(S.www?.real && !can && t && !t.who)
/** The window is about to take the pages. */
export const coming = () => !!asking
export const toPage = () => say('page')
/** What the pointer and the keys do there. */
export const hearPage = o => { heard = o }

/** The window takes the pages over, the first time one is looked at. True once it has them. */
export function take() {
  if (!can || S.www?.real || failed > 2) return Promise.resolve(!!S.www?.real && can)
  lost = false
  return asking ||= (async () => {
    try {
      const { key } = await post('www', { do: 'window' }); if (key) say('pages ' + key)
      for (let i = 0; i < 80 && !lost && !S.www?.real; i++) await new Promise(r => setTimeout(r, 100))
    } catch { /* the picture of it goes on */ }
    if (S.www?.real) failed = 0; else failed++
    asking = 0; changed(); return !!S.www?.real
  })()
}

// ---- where it lies
const OVER = '.wbm,.wb-over,#wkcard,#toasts>*,#tip:not([hidden]),#keytip,#antcard,.drop,.mn,.link1,.talk1', NOT = '.wk-w,.wb-pick'
let box = null, target = '', last = null, spots = [], looked = 0, cover = null, pic = false, since = 0, glass = 0
const meets = (a, b) => a.width > 0 && a.height > 0 && a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top
/** Whatever else is over it is found by looking: at its edges, where menus come in, and here and there in the middle. */
function probe(b) {
  const at = [], X = Math.max(36, b.width / 24), Y = Math.max(36, b.height / 14), found = new Set()
  for (let x = b.left + 8; x < b.right; x += X) at.push([x, b.top + 5], [x, b.top + 44], [x, b.bottom - 5])
  for (let y = b.top + 8; y < b.bottom; y += Y) at.push([b.left + 5, y], [b.right - 5, y], [b.left + b.width * .33, y], [b.left + b.width * .5, y], [b.left + b.width * .67, y])
  for (const [x, y] of at) {
    let e = document.elementFromPoint(x, y), best = null
    if (!e || box.contains(e) || e.contains(box) || e.closest(NOT)) continue
    for (; e && !e.contains(box); e = e.parentElement) { const r = e.getBoundingClientRect(); if (x >= r.left && x <= r.right && y >= r.top && y <= r.bottom && getComputedStyle(e).pointerEvents !== 'none') best = e }
    if (best) found.add(best)
  }
  return [...found]
}
const px = v => Math.round(v * devicePixelRatio)
function lay() {
  if (!box) return
  requestAnimationFrame(lay)
  if (!box.isConnected) return put('')
  const b = box.getBoundingClientRect(), now = performance.now()
  if (now - looked > 90) { looked = now; spots = probe(b) }
  const over = new Set([...document.querySelectorAll(OVER), ...spots].filter(e => e.isConnected && !e.closest(NOT))), holes = []
  let whole = null
  for (const e of over) {
    const r = e.getBoundingClientRect(); if (!meets(r, b) || getComputedStyle(e).visibility === 'hidden') continue
    if (r.left <= b.left + 2 && r.right >= b.right - 2 && r.top <= b.top + 2 && r.bottom >= b.bottom - 2) { whole = e; break }
    if (!e.dataset.over) e.dataset.over = 1                     // its shadow cannot fall on the page: a thin edge instead
    holes.push([r.left, r.top, r.width, r.height, Math.min(parseFloat(getComputedStyle(e).borderTopLeftRadius) || 0, r.width / 2, r.height / 2)].map(px).join(' '))
  }
  // something lies over all of it: its picture stays, and the page itself steps back
  if (whole) { if (!cover) { cover = whole; pic = false; since = now; say('shot') } if (pic || now - since > 300) put(''); return }
  // a sheet of glass needs something behind it: the picture of the page, a new one every second
  const clear = [...over].some(e => e.matches('.vpn-menu'))
  if (clear && now - glass > 1000) { glass = now; say('shot') }
  if (cover || glass && !clear) { cover = null; glass = 0; const b0 = box; setTimeout(() => { if (!cover && !glass) b0.style.backgroundImage = '' }, 400) }
  const s = box.closest('.sheet,.stage,main') || box, c = s.getBoundingClientRect(), round = parseFloat(getComputedStyle(s).borderBottomRightRadius) || 0
  put([target, [b.left, b.top, b.width, b.height].map(px).join(' '), [c.left, c.top, c.width, c.height, round].map(px).join(' '), ...holes].join('|'))
}
const put = m => { if (m !== last) { last = m; say('lay ' + m) } }
export function place(b, t) {
  const first = !box
  if (b !== box) { cover = null; spots = []; looked = 0 }
  box = b; target = t || ''
  if (!b) { if (last) put(''); return }
  if (first) lay()
}

// ---- what it tells
let down = null, before = null
if (host) host.addEventListener('message', e => {
  const m = String(e.data), [k, a, b, c] = m.split(' ')
  if (k === 'pages') { can = true; last = null; if (a === 'off') lost = true; changed(); return }
  if (k === 'pic') { if ((cover || glass) && box && a === target) { box.style.background = `url(${m.slice(5 + a.length)}) 0 0/100% 100%`; pic = true } return }
  if (k === 'key') return heard.key?.({ ctrl: a[0] === '1', shift: a[1] === '1', key: b })
  if (k !== 'at' || !box) return
  if (!a) { down = null; return heard.out?.() }
  const p = { x: Math.round(a / devicePixelRatio), y: Math.round(b / devicePixelRatio) }, press = c === '1', r = box.getBoundingClientRect()
  const tell = type => box.dispatchEvent(new PointerEvent(type, { bubbles: true, button: 0, buttons: press ? 1 : 0, clientX: r.left + p.x, clientY: r.top + p.y }))
  if (press && !down) { const t = performance.now(); down = { ...p, t, twice: before && t - before.t < 450 && Math.hypot(p.x - before.x, p.y - before.y) < 5 }; before = down; tell('pointerdown'); return heard.press?.(p) }
  if (!press && down) { const marked = down.twice || Math.hypot(p.x - down.x, p.y - down.y) > 8; down = null; tell('pointerup'); return marked && heard.marked?.(p) }
  if (!press) heard.move?.(p)
})
