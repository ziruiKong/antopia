// Every dropdown opens the same list, drawn here. The select itself stays in the page: it keeps
// the value, the label and the focus, so screen readers and the code that listens to it are unchanged.
import { WAY, esc, get, icon, popover, post } from './core.js?v=06a6512a7f'
import { S, mark } from './store.js?v=4742d021c3'
import { projects } from './start.js?v=065ec1481f'
import { sigil } from './sigil.js?v=53d131741d'
import { U } from './usage.js?v=339d9f626d'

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
  box.querySelectorAll('.dr')[i]?.scrollIntoView({ block: 'nearest' }); foot()
}
export function shutDrop() {
  if (!box) return
  const b = box; box = null
  sel.removeAttribute('aria-expanded'); sel.closest('.sel')?.removeAttribute('data-open'); sel = null
  b.classList.add('off'); setTimeout(() => b.remove(), 130)
}
// What each choice costs, how fast it was on this computer, and where its maker places it.
let K = null, asked = 0
async function know() {
  const old = Date.now() - asked, thin = !K || box && opts().some(o => o.value && !(o.value in K) && o.value.includes('|') && !o.dataset.logo.startsWith('bot')) || !Object.values(K).some(c => c.pace)
  if (old < (thin ? 4000 : 6e5)) return
  asked = Date.now(); try { K = await get('models') } catch { K ||= {} }
  if (box?.matches('.dg0')) { box.querySelectorAll('.dr').forEach((e, i) => { const m = marks(K[opts()[i]?.value]); e.querySelectorAll('.ml3').forEach((x, k) => { x.outerHTML = bars(m[k]) }) }); foot() }
}
setTimeout(know, 2500)
const step = (v, l) => v == null ? 0 : 1 + l.filter(x => v >= x).length
const marks = c => [c?.pace ? step(c.pace[0], [30, 55, 90, 150]) : 0, c?.place || 0, c?.price ? step(c.price[1], [1, 6, 13, 26]) : 0]
const bars = n => `<span class="ml3" ${n ? '' : 'data-none'}>${[1, 2, 3, 4, 5].map(i => `<i ${i <= n ? 'data-f' : ''}></i>`).join('')}</span>`
const cash = n => '$' + (n < 1 ? n.toFixed(2) : String(n))
const THINK = [['', 'Usual'], ['low', 'Low'], ['medium', 'Medium'], ['high', 'High'], ['xhigh', 'Highest']]
/** One line for each model, under its platform, with the same three measures for all of them. */
function table() {
  const by = new Map(); opts().forEach((o, i) => { const k = o.dataset.logo; by.has(k) ? by.get(k).push([o, i]) : by.set(k, [[o, i]]) })
  const line = ([o, i], lone) => { const own = !o.value.split('|')[1] && o.text === o.dataset.name, m = marks(K?.[o.value])
    return `<div class="dr ml2 ${lone ? 'ml7' : ''}" data-n="${i}" ${o.disabled ? 'data-no' : ''} ${o.selected ? 'data-on' : ''}>${lone ? mark(o.dataset.logo) : ''}<span class="cut">${esc(lone ? o.dataset.name : own ? 'Default' : o.text)}${lone && o.dataset.note ? `<small>${esc(o.dataset.note)}</small>` : ''}</span>${lone && !m.some(Boolean) ? '' : m.map(bars).join('')}${o.selected ? TICK : '<i></i>'}</div>` }
  const on = opts().find(o => o.selected), think = ['claude', 'codex'].includes(on?.dataset.logo) ? on.dataset.logo : '', now = S.settings.effort?.[think] || ''
  return `<div class="ml0"><div class="ml1"><span>Model</span><span>Speed</span><span>Tier</span><span>Cost</span><i></i></div><div class="ml4">${[...by].map(([id, l]) => { const w = U.d?.limits?.[id]?.week
    return l.length < 2 ? line(l[0], true) : `<div class="ml5">${mark(id)}<b>${esc(l[0][0].dataset.name)}</b><small class="num">${esc(l[0][0].dataset.note || (w ? `${Math.round(w.used)}% of the week used` : ''))}</small></div>${l.map(x => line(x)).join('')}` }).join('')}</div>
    ${think ? `<div class="ml8"><span>Thinking</span><div>${THINK.map(([v, w]) => `<button type="button" tabindex="-1" data-think="${v}" data-id="${think}" ${v === now ? 'data-on' : ''}>${w}</button>`).join('')}</div></div>` : ''}<p class="ml6 num"></p></div>`
}
/** Under the list: what the three measures of the lit line stand for. */
function foot() {
  const p = box?.querySelector('.ml6'), o = opts()[at], c = K?.[o?.value]; if (!p) return
  p.textContent = !c ? '' : [c.price ? `${cash(c.price[0])} in, ${cash(c.price[1])} out per M tokens` : 'Price not listed', c.pace ? `${Math.round(c.pace[0])} tokens a second on this computer` : 'Speed not measured yet'].join('   ·   ')
}
function open(el) {
  shutDrop(); sel = el; typed = ''
  box = document.createElement('div')
  const ids = projects().map(([p]) => p)
  const grid = 'grid' in el.dataset
  box.className = grid ? 'drop dg0' : 'drop'; box.setAttribute('aria-hidden', 'true')
  box.innerHTML = grid ? table() : `<div>${opts().map((o, i) => `<div class="dr" data-n="${i}" ${o.disabled ? 'data-no' : ''} ${o.selected ? 'data-on' : ''} ${'cut' in o.dataset ? 'data-cut' : ''}>${o.dataset.lamp ? `<i class="lamp ${o.dataset.lamp}"></i>` : o.dataset.ic ? icon(o.dataset.ic) : o.dataset.way ? `<svg class="way1" viewBox="0 0 32 26" aria-hidden="true">${WAY[o.dataset.way]}</svg>` : o.dataset.logo ? mark(o.dataset.logo) : o.dataset.sig ? sigil(o.dataset.sig, ids, 22) : ''}<span class="cut">${esc(o.text)}${o.dataset.note ? `<small>${esc(o.dataset.note)}</small>` : ''}</span>${o.dataset.num ? `<b class="num">${esc(o.dataset.num)}</b>` : ''}${o.selected ? TICK : ''}</div>`).join('')}</div>`
  document.body.append(box); if (grid) know()
  box.popover = 'manual'; popover(box, 'block').show()             // above a card that lies over the page
  const r = (el.closest('.sel') || el).getBoundingClientRect()
  box.style.minWidth = Math.max(r.width, 150) + 'px'
  const h = box.offsetHeight, w = box.offsetWidth, under = innerHeight - r.bottom - 12, up = h > under && r.top > under
  box.style.maxHeight = Math.min(grid ? 600 : 420, up ? r.top - 12 : under) + 'px'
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
  const d = box && e.target.closest?.('.dr'), k = box && e.target.closest?.('[data-think]')
  if (k) { e.stopPropagation(); k.parentElement.querySelectorAll('button').forEach(x => x.toggleAttribute('data-on', x === k)); return post('settings', { effort: { [k.dataset.id]: k.dataset.think } }).catch(() => { }) }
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
