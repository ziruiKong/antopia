// What lies behind the box where work is given: the moving points as before, or one of the pictures in grounds.js, which are
// only loaded once one is chosen or the choice is opened. Kept in this browser as localStorage.ground.
import { h, icon } from './core.js?v=06a6512a7f'
import { changed } from './store.js?v=4742d021c3'
import { paced, resting } from './calm.js?v=f19b84f326'
import { small } from './scenes.js?v=c33a67f2ec'

export const B5 = { open: false }
let lib, run, shown, loading
const kept = () => { try { return localStorage.ground || 'default' } catch { return 'default' } }
const load = () => loading ||= import('./grounds.js?v=a06f1ba9c1').then(m => { lib = m; changed() }, () => { loading = null })
const dark = () => matchMedia('(prefers-color-scheme:dark)').matches, tone = () => document.documentElement.dataset.theme || (dark() ? 'dark' : 'light')
export const pictured = () => kept() !== 'default'

/** The canvas of the page. Another one for a picture, as a canvas keeps the pen it was first given. */
export const back = () => pictured() ? h`<canvas class="fld ground9" data-own data-k="gnd" aria-hidden="true"></canvas>` : h`<canvas id="field" class="fld scene9" data-home data-own data-k="fld" aria-hidden="true"></canvas>`

export function choice() {
  const at = kept(), one = (id, name) => h`<button type="button" role="radio" data-act="backto" data-id="${id}" data-k="${id}" aria-checked="${id === at}" aria-label="${name}"><canvas data-own data-small="${id}"></canvas></button>`
  const set = (name, list) => h`<section data-k="${name}"><h2>${name}</h2><div class="bk3" role="radiogroup" aria-label="${name}">${list.map(g => one(g.id, g.name))}</div></section>`
  return h`<button type="button" class="tool bk1" data-k="bk1" data-act="backs" aria-label="Change background" title="Change background" aria-expanded="${B5.open}">${icon('image')}</button>
    ${B5.open ? h`<div class="bk2" role="dialog" aria-label="Background" data-k="bk2">${set('Default', [{ id: 'default', name: 'Default' }])}${lib ? [...new Set(lib.GROUNDS.map(g => g.group))].map(n => set(n, lib.GROUNDS.filter(g => g.group === n))) : ''}</div>` : ''}`
}

// The box, with the name above it and the figures below it, is one thing for the picture: its points thin out around it.
const middle = { getBoundingClientRect() {
  const l = [...document.querySelectorAll('.page.dash>.hb2,.page.dash #newbox,.page.dash .hole')].map(e => e.getBoundingClientRect()).filter(r => r.width)
  if (!l.length) return { left: -9e5, top: -9e5, right: -8e5, bottom: -8e5 }
  return { left: Math.min(...l.map(r => r.left)), top: Math.min(...l.map(r => r.top)), right: Math.max(...l.map(r => r.right)), bottom: Math.max(...l.map(r => r.bottom)) }
} }
const name = { isConnected: true, getBoundingClientRect: () => (document.querySelector('.page.dash>.hb2 svg') || document.body).getBoundingClientRect(),
  style: { setProperty: (k, v) => document.documentElement.style.setProperty(k, v) } }

/** After every drawing of the page. */
export function grounds() {
  const el = document.querySelector('canvas.ground9'), id = kept()
  if (!el) { run?.stop(); run = shown = null } else if (!lib) load()
  else {
    const g = lib.GROUNDS.find(g => g.id === id)
    if (!g) { try { delete localStorage.ground } catch { /* shut off */ } return changed() }
    el.classList.toggle('tinted', g.light && tone() === 'warm')
    if (shown !== el) { run?.stop(); shown = el; run = lib.ground(el, { id, box: middle, ink: [name], quiet: resting, frame: paced }); run.id = id }
    else if (run.id !== id) { run.id = id; run.show(id) }
  }
  if (B5.open) { load(); little() }
}
// The small pictures follow one at a time, so that the sheet is there at once.
let busy = false, turn = 0, clock = 0
function little() {
  const first = document.querySelector('[data-small=default]')
  if (first && !clock) { const go = () => { const c = document.querySelector('[data-small=default]'); if (!c) { clock = 0; return } small(c, turn++); clock = matchMedia('(prefers-reduced-motion:reduce)').matches ? 1 : setTimeout(go, 1600) }; clock = setTimeout(go) }
  if (busy || !lib) return
  const next = () => { const c = [...document.querySelectorAll('[data-small]:not([data-small=default])')].find(c => !c.made); if (!c) { busy = false; return } c.made = true; lib.thumb(c, c.dataset.small); setTimeout(next, 16) }
  busy = true; setTimeout(next, 60)
}

const shut = () => { if (B5.open) { B5.open = false; changed() } }
document.addEventListener('pointerdown', e => { if (B5.open && !e.target.closest?.('.bk1,.bk2')) shut() }, true)
document.addEventListener('keydown', e => {
  if (!B5.open) return
  if (e.key === 'Escape') { e.stopPropagation(); shut(); return document.querySelector('.bk1')?.focus() }
  const d = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: 3, ArrowUp: -3 }[e.key], l = [...document.querySelectorAll('.bk2 [role=radio]')], i = l.indexOf(document.activeElement)
  if (d && i >= 0) { e.preventDefault(); l[Math.max(0, Math.min(l.length - 1, i + d))].focus() }
}, true)
export const BACKACT = {
  backs() { B5.open = !B5.open; changed() },
  backto(e, { id }) { try { if (id === 'default') delete localStorage.ground; else localStorage.ground = id } catch { /* not kept then */ } changed() },
}
