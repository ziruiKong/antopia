// Two small moves that CSS alone can't make: a label that rolls to its next text while
// its box glides to the new width, and tooltips. The first is adapted from affectUI's
// Thinking Loader (MIT License, Copyright (c) 2026 Florian Höller); see licenses.txt.

// Its width is worked out from the letters: asking the page for it would lay out the whole conversation twice.
const pen = document.createElement('canvas').getContext('2d')
function wide(el, text) { const s = getComputedStyle(el); pen.font = s.font; pen.letterSpacing = s.letterSpacing === 'normal' ? '0px' : s.letterSpacing; return Math.ceil(pen.measureText(text).width) + 2 }
export function rolls() {
  for (const box of document.querySelectorAll('.tl2')) {
    const text = box.dataset.say
    if (box.said === text) continue
    const first = box.said === undefined, was = box.lastElementChild
    box.said = text
    box.liveKey = true                                       // keeps the width when the page is patched
    const next = Object.assign(document.createElement('span'), { textContent: text })
    next.dataset.text = text
    box.replaceChildren(...(was ? [was] : []), next)
    if (was) { was.className = 'go'; was.addEventListener('animationend', () => was.remove(), { once: true }) }
    if (!first) next.className = 'to'
    const full = wide(next, text)
    if (first) box.style.transition = 'none'
    box.style.width = full + 'px'
    if (first) requestAnimationFrame(() => requestAnimationFrame(() => { box.style.transition = '' }))
  }
}

// A scrollbar is a thin line that shows while you scroll and then fades. It widens when the
// pointer comes to the edge, and can be dragged. Scrolling itself stays the browser's own.
const bars = matchMedia('(forced-colors: active)').matches ? [] : [0, 1].map(i => document.body.appendChild(Object.assign(document.createElement('div'), { className: 'thumb ' + 'yx'[i] })))
const BARE = '.wbm,.bk2,.drop,.mn,.br-g,.tx-sug,[role=menu],[role=listbox]'     // small sheets roll without one
const last = new WeakMap()
let touched = 0, drag = null
for (const e of ['wheel', 'touchmove', 'keydown']) addEventListener(e, () => { touched = performance.now() }, { passive: true, capture: true })
function put(el, i, near) {
  const b = bars[i], y = !i, full = y ? el.scrollHeight : el.scrollWidth, see = y ? el.clientHeight : el.clientWidth
  if (!b || full <= see + 1 || el.closest(BARE) || !/auto|scroll/.test(getComputedStyle(el)[y ? 'overflowY' : 'overflowX'])) return false
  const r = el.getBoundingClientRect(), pad = 7, track = see - 2 * pad, len = Math.max(26, track * see / full), at = pad + (y ? el.scrollTop : el.scrollLeft) / (full - see) * (track - len)
  Object.assign(b, { el, room: (track - len) / (full - see) })
  b.style[y ? 'height' : 'width'] = len + 'px'
  b.style.transform = y ? `translate(${r.right - 12}px,${r.top + at}px)` : `translate(${r.left + at}px,${r.bottom - 12}px)`
  b.classList.toggle('near', !!near); b.classList.add('show')
  clearTimeout(b.off)
  if (!near) b.off = setTimeout(() => b.classList.remove('show', 'near'), 750)
  return true
}
document.addEventListener('scroll', e => {
  const el = e.target === document ? document.documentElement : e.target, [y, x] = last.get(el) || [0, 0]
  last.set(el, [el.scrollTop, el.scrollLeft])
  if (drag || performance.now() - touched > 900) { if (drag) put(el, drag.i, true); return }     // moved by the page, not by you
  if (el.scrollTop !== y) put(el, 0)
  if (el.scrollLeft !== x) put(el, 1)
}, { capture: true, passive: true })
let held = null
document.addEventListener('pointermove', e => {
  if (drag) { drag.el[drag.i ? 'scrollLeft' : 'scrollTop'] = drag.from + ((drag.i ? e.clientX : e.clientY) - drag.at) / drag.room; return }
  if (e.pointerType === 'touch' || e.target.classList?.contains('thumb')) return
  let hit = null
  for (let el = e.target; el instanceof Element && !hit; el = el.parentElement) {
    if (el.scrollHeight <= el.clientHeight + 1 && el.scrollWidth <= el.clientWidth + 1) continue
    const r = el.getBoundingClientRect()
    if (r.right - e.clientX < 14 && put(el, 0, true)) hit = 0; else if (r.bottom - e.clientY < 12 && el.clientHeight > 40 && put(el, 1, true)) hit = 1
  }
  if (held !== null && held !== hit) bars[held].off = setTimeout((b => () => b.classList.remove('show', 'near'))(bars[held]), 350)
  held = hit
}, { passive: true })
bars.forEach((b, i) => {
  b.addEventListener('pointerdown', e => { e.preventDefault(); b.setPointerCapture(e.pointerId); drag = { i, el: b.el, room: b.room, at: i ? e.clientX : e.clientY, from: i ? b.el.scrollLeft : b.el.scrollTop }; b.classList.add('held') })
  for (const k of ['pointerup', 'pointercancel']) b.addEventListener(k, () => { drag = null; b.classList.remove('held'); b.off = setTimeout(() => b.classList.remove('show', 'near'), 500) })
})
