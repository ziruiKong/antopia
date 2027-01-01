// Every dropdown opens the same list, drawn here. The select itself stays in the page: it keeps
// the value, the label and the focus, so screen readers and the code that listens to it are unchanged.
import { WAY, esc, icon, popover } from './core.js?v=d3e30099f3'
import { mark } from './store.js?v=7a4e8536ff'
import { projects } from './start.js?v=16f55e1c10'
import { sigil } from './sigil.js?v=9e8d544068'

// A frame round the field is for the keyboard; after a click it would only stay behind.
document.addEventListener('pointerdown', () => { document.documentElement.dataset.tap = '' }, true)
document.addEventListener('keydown', () => { delete document.documentElement.dataset.tap }, true)

// A tick made of points, like everything else that is drawn here.
const TICK = `<svg class="tick9" viewBox="0 0 18 14" aria-hidden="true">${[[2, 7], [5, 10], [8, 7], [11, 4], [14, 1.6]].map(([x, y]) => `<circle cx="${x + 1}" cy="${y + .6}" r="1.55"/>`).join('')}</svg>`

let box = null, sel = null, at = -1, typed = '', since = 0
const opts = () => [...sel.options].filter(o => !o.hidden)
const lit = i => {
  at = i
  box.querySelectorAll('.dr').forEach((e, k) => e.toggleAttribute('data-at', k === i))
  box.children[0].children[i]?.scrollIntoView({ block: 'nearest' })
}
export function shutDrop() {
  if (!box) return
  const b = box; box = null
  sel.removeAttribute('aria-expanded'); sel.closest('.sel')?.removeAttribute('data-open'); sel = null
  b.classList.add('off'); setTimeout(() => b.remove(), 130)
}
function open(el) {
  shutDrop(); sel = el; typed = ''
  box = document.createElement('div')
  const ids = projects().map(([p]) => p)
  box.className = 'drop'; box.setAttribute('aria-hidden', 'true')
  box.innerHTML = `<div>${opts().map((o, i) => `<div class="dr" data-n="${i}" ${o.disabled ? 'data-no' : ''} ${o.selected ? 'data-on' : ''} ${'cut' in o.dataset ? 'data-cut' : ''}>${o.dataset.lamp ? `<i class="lamp ${o.dataset.lamp}"></i>` : o.dataset.ic ? icon(o.dataset.ic) : o.dataset.way ? `<svg class="way1" viewBox="0 0 32 26" aria-hidden="true">${WAY[o.dataset.way]}</svg>` : o.dataset.logo ? mark(o.dataset.logo) : o.dataset.sig ? sigil(o.dataset.sig, ids, 22) : ''}<span class="cut">${esc(o.text)}${o.dataset.note ? `<small>${esc(o.dataset.note)}</small>` : ''}</span>${o.dataset.num ? `<b class="num">${esc(o.dataset.num)}</b>` : ''}${o.selected ? TICK : ''}</div>`).join('')}</div>`
  document.body.append(box)
  box.popover = 'manual'; popover(box, 'block').show()             // above a card that lies over the page
  const r = (el.closest('.sel') || el).getBoundingClientRect()
  box.style.minWidth = Math.max(r.width, 150) + 'px'
  const h = box.offsetHeight, w = box.offsetWidth, under = innerHeight - r.bottom - 12, up = h > under && r.top > under
  box.style.maxHeight = Math.min(420, up ? r.top - 12 : under) + 'px'
  box.style.left = Math.max(8, Math.min(r.left, innerWidth - w - 8)) + 'px'
  if (up) box.style.bottom = innerHeight - r.top + 4 + 'px'; else box.style.top = r.bottom + 4 + 'px'
  box.dataset.up = up ? 1 : 0
  el.setAttribute('aria-expanded', 'true'); el.closest('.sel')?.setAttribute('data-open', '')
  lit(Math.max(0, opts().findIndex(o => o.selected)))
}
function take(i) {
  const el = sel, o = opts()[i]
  if (!o || o.disabled) return
  shutDrop()
  if (o.selected) return
  o.selected = true
  el.dispatchEvent(new Event('change', { bubbles: true }))
}
document.addEventListener('pointerdown', e => {
  if (box?.contains(e.target)) return e.preventDefault()
  const el = e.target.closest?.('.sel')?.querySelector('select') || e.target.closest?.('select')
  if (!el || e.button) return shutDrop()
  e.preventDefault()
  const again = sel === el
  el.focus({ preventScroll: true })
  again ? shutDrop() : open(el)
}, true)
// The browser's own list opens on mousedown, so that is held back too.
document.addEventListener('mousedown', e => { if (e.target.closest?.('.sel,.drop')) e.preventDefault() }, true)
// Nor may a tap or a click on the label hand it to the browser.
document.addEventListener('touchstart', e => { if (e.cancelable && e.target.closest?.('.sel')) e.preventDefault() }, { capture: true, passive: false })
document.addEventListener('click', e => {
  if (e.target.closest?.('label.sel')) e.preventDefault()
  const d = box && e.target.closest?.('.dr')
  if (d && box.contains(d)) { e.stopPropagation(); take(+d.dataset.n) }
}, true)
document.addEventListener('pointermove', e => { const d = box && e.target.closest?.('.dr'); if (d && +d.dataset.n !== at) lit(+d.dataset.n) }, { passive: true })
document.addEventListener('keydown', e => {
  const el = e.target
  if (el.nodeName !== 'SELECT') return
  const k = e.key, stop = () => { e.preventDefault(); e.stopPropagation() }
  if (!box) { if (['Enter', ' ', 'ArrowDown', 'ArrowUp', 'F4'].includes(k)) { stop(); open(el) } return }
  const n = opts().length
  if (k === 'Escape') { stop(); shutDrop() } else if (k === 'Tab') shutDrop()
  else if (k === 'Enter' || k === ' ') { stop(); take(at) }
  else if (k === 'ArrowDown') { stop(); lit(Math.min(n - 1, at + 1)) } else if (k === 'ArrowUp') { stop(); lit(Math.max(0, at - 1)) }
  else if (k === 'Home') { stop(); lit(0) } else if (k === 'End') { stop(); lit(n - 1) }
  else if (k.length === 1 && !e.ctrlKey && !e.metaKey) {
    stop()
    typed = performance.now() - since > 700 ? k : typed + k; since = performance.now()
    const i = opts().findIndex(o => o.text.toLowerCase().startsWith(typed.toLowerCase()))
    if (i >= 0) lit(i)
  }
}, true)
document.addEventListener('scroll', e => { if (box && !box.contains(e.target)) shutDrop() }, { capture: true, passive: true })
document.addEventListener('focusout', e => { if (e.target === sel) shutDrop() })
addEventListener('resize', shutDrop)
