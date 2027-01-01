// Every dropdown opens the same list, drawn here. The select itself stays in the page: it keeps
// the value, the label and the focus, so screen readers and the code that listens to it are unchanged.
import { WAY, esc, icon, popover } from './core.js?v=6fda234961'
import { mark } from './store.js?v=c024a580d3'
import { projects } from './start.js?v=c224f4dcdf'
import { sigil } from './sigil.js?v=724d59e705'
import { U } from './usage.js?v=f6687e34e9'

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
  box.querySelectorAll('.dr')[i]?.scrollIntoView({ block: 'nearest' })
}
export function shutDrop() {
  if (!box) return
  const b = box; box = null
  sel.removeAttribute('aria-expanded'); sel.closest('.sel')?.removeAttribute('data-open'); sel = null
  b.classList.add('off'); setTimeout(() => b.remove(), 130)
}
/** A row for each platform and a square for each of its models: the number of the version, then its name. */
function squares() {
  const by = new Map(); opts().forEach((o, i) => { const k = o.dataset.logo; by.has(k) ? by.get(k).push([o, i]) : by.set(k, [[o, i]]) })
  const wide = [...by.values()].some(l => l.length > 1)
  return `<div class="dg1 ${wide ? '' : 'slim'}">${[...by].map(([id, l]) => { const o = l[0][0], w = l.length > 1 ? U.d?.limits?.[id]?.week : null, one = l.length < 2
    const cell = ([o, i]) => { const own = !o.value.slice(id.length + 1) && o.text === o.dataset.name, full = own ? 'Default' : o.text, v = /\bV?(\d+(?:\.\d+)*)/i.exec(full), n = full.replace(v?.[0] || '', '').replace(/^(GPT|DeepSeek)[-\s]*/i, '').replace(/\s+/g, ' ').trim()
      return `<div class="dr dg4" data-n="${i}" ${o.disabled ? 'data-no' : ''} ${o.selected ? 'data-on' : ''} title="${esc(own ? 'The model it uses by itself' : o.text)}"><small class="num">${v ? v[1] : own ? '' : 'Latest'}</small><b class="cut">${esc(n || full)}</b></div>` }
    return one ? `<div class="dr dg2 dg5" data-n="${l[0][1]}" ${o.selected ? 'data-on' : ''}>${mark(id)}<span class="cut">${esc(o.dataset.name)}${o.dataset.note ? `<small>${esc(o.dataset.note)}</small>` : ''}</span>${o.selected ? TICK : ''}</div>`
      : `<div class="dg2">${mark(id)}<span class="cut">${esc(o.dataset.name)}<small>${o.dataset.note ? esc(o.dataset.note) : w ? `${Math.round(w.used)}% of the week used` : ''}</small></span></div><div class="dg3">${l.map(cell).join('')}</div>` }).join('')}</div>`
}
function open(el) {
  shutDrop(); sel = el; typed = ''
  box = document.createElement('div')
  const ids = projects().map(([p]) => p)
  const grid = 'grid' in el.dataset
  box.className = grid ? 'drop dg0' : 'drop'; box.setAttribute('aria-hidden', 'true')
  box.innerHTML = grid ? squares() : `<div>${opts().map((o, i) => `<div class="dr" data-n="${i}" ${o.disabled ? 'data-no' : ''} ${o.selected ? 'data-on' : ''} ${'cut' in o.dataset ? 'data-cut' : ''}>${o.dataset.lamp ? `<i class="lamp ${o.dataset.lamp}"></i>` : o.dataset.ic ? icon(o.dataset.ic) : o.dataset.way ? `<svg class="way1" viewBox="0 0 32 26" aria-hidden="true">${WAY[o.dataset.way]}</svg>` : o.dataset.logo ? mark(o.dataset.logo) : o.dataset.sig ? sigil(o.dataset.sig, ids, 22) : ''}<span class="cut">${esc(o.text)}${o.dataset.note ? `<small>${esc(o.dataset.note)}</small>` : ''}</span>${o.dataset.num ? `<b class="num">${esc(o.dataset.num)}</b>` : ''}${o.selected ? TICK : ''}</div>`).join('')}</div>`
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
/** The square next to the lit one in the direction of an arrow key. */
function beside(k) {
  const l = [...box.querySelectorAll('.dr')], n = l.length
  if (k === 'ArrowLeft' || k === 'ArrowRight') return Math.max(0, Math.min(n - 1, at + (k === 'ArrowRight' ? 1 : -1)))
  const r = l[at]?.getBoundingClientRect(), down = k === 'ArrowDown'
  if (!r) return 0
  const way = l.map((e, i) => [e.getBoundingClientRect(), i]).filter(([q]) => down ? q.top >= r.bottom - 1 : q.bottom <= r.top + 1)
  return way.sort(([a], [b]) => Math.abs(a.top - r.top) - Math.abs(b.top - r.top) || Math.abs(a.left - r.left) - Math.abs(b.left - r.left))[0]?.[1] ?? at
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
  else if (box.matches('.dg0') && k.startsWith('Arrow')) { stop(); lit(beside(k)) }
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
