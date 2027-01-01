// Two pages side by side. The second one is this same site in a frame without its bars, so anything can stand there:
// a note beside a page of the web, a conversation beside a terminal, a text beside its own structure.
import { h, icon } from './core.js?v=06a6512a7f'
import { changed } from './store.js?v=4742d021c3'

export const PANE = location.pathname === '/pane'
export const SP = { on: null }
if (!PANE) try { SP.on = JSON.parse(localStorage.split || 'null') } catch { }
const keep = () => { SP.on ? localStorage.split = JSON.stringify(SP.on) : localStorage.removeItem('split') }
let from = ''            // where the frame began; it goes on from there by itself
const frame = () => document.getElementById('spf')
/** Puts a page beside the one you are on. `tied`: it follows you from note to note. */
export function beside(hash, down = false, tied = '') { SP.on = { share: 50, ...SP.on, hash, down, tied }; keep(); go(hash); changed() }
const go = hash => { const w = frame()?.contentWindow; if (w && w.location.pathname === '/pane') { if (w.location.hash !== hash) w.location.hash = hash } }
export function shutPane() { SP.on = null; keep(); changed() }
/** The page beside follows the note you open here. */
export function follow(p) { const o = SP.on; if (!o?.tied || !p) return; const to = `#/data/${o.tied}/` + encodeURIComponent(p); if (o.hash !== to) { o.hash = to; keep(); go(to) } }
export const splitPane = name => h`<section class="sp1" data-k="split" aria-label="Beside"><div class="sp-g" data-grip role="separator" aria-label="Width of the two"></div><header><span class="cut">${name}</span><button class="tool" data-act="spflip" aria-label="${SP.on.down ? 'Side by side' : 'One below the other'}" title="${SP.on.down ? 'Side by side' : 'One below the other'}">${icon(SP.on.down ? 'cols' : 'rows')}</button><button class="tool" data-act="spgo" aria-label="Open here" title="Open here">${icon('full')}</button><button class="tool" data-act="spshut" aria-label="Close this side" title="Close this side">${icon('x')}</button></header><iframe id="spf" data-own src="/pane${from ||= SP.on.hash}" title="${name}"></iframe></section>`
export function drawPane() {
  const f = frame(); if (!f) { from = ''; return } if (f._on) return
  f._on = true
  f.addEventListener('load', () => { const w = f.contentWindow; const seen = () => { if (SP.on && w.location.hash.length > 1 && w.location.hash !== SP.on.hash) { SP.on.hash = w.location.hash; if (SP.on.tied && !SP.on.hash.startsWith(`#/data/${SP.on.tied}/`)) SP.on.tied = ''; keep(); changed() } }; w.addEventListener('hashchange', seen); w.addEventListener('pointerdown', () => dispatchEvent(new CustomEvent('unmenu'))) })
}
document.addEventListener('pointerdown', e => {
  const g = e.target.closest?.('[data-grip]'); if (!g) return
  const box = g.closest('.work2'), r = box.getBoundingClientRect(), f = frame(); e.preventDefault(); g.setPointerCapture(e.pointerId); f.style.pointerEvents = 'none'
  const to = e => { const d = SP.on.down, v = d ? (r.bottom - e.clientY) / r.height : (r.right - e.clientX) / r.width; SP.on.share = Math.round(Math.max(.22, Math.min(.78, v)) * 1000) / 10; box.style.setProperty('--sp', SP.on.share + '%') }
  g.addEventListener('pointermove', to); g.addEventListener('pointerup', () => { g.removeEventListener('pointermove', to); f.style.pointerEvents = ''; keep(); changed() }, { once: true })
})
export const SPACT = {
  spflip() { SP.on.down = !SP.on.down; keep(); changed() },
  spshut: shutPane,
  spgo() { const to = SP.on.hash; shutPane(); location.hash = to },
}
