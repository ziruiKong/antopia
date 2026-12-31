// The line between the conversation and the details beside it: press it or pull it, and they slide away or come back.
import { E } from './around.js?v=1afda2896a'

const root = document.documentElement, FAR = 70
const full = () => innerWidth <= 1240 ? 300 : 336
let pull = null
/** The light on the line follows the pointer. */
document.addEventListener('pointermove', e => {
  if (pull) {
    const dx = e.clientX - pull.x
    if (!pull.on && Math.abs(dx) < 5) return
    if (!pull.on) { pull.on = true; document.body.classList.add('pulling') }
    pull.w = Math.max(0, Math.min(full(), pull.from - dx)); root.style.setProperty('--pull', pull.w.toFixed(1)); root.style.setProperty('--full', full())
  }
  const el = pull?.el || e.target.closest?.('.edge')
  if (el) root.style.setProperty('--edgey', `${(e.clientY - el.getBoundingClientRect().top).toFixed(0)}px`)
}, { passive: true })
document.addEventListener('pointerdown', e => {
  const el = e.button === 0 && e.target.closest?.('.edge')
  if (!el) return
  pull = { el, x: e.clientX, from: E.on ? full() : 0, w: 0, on: false }
  el.setPointerCapture(e.pointerId); e.preventDefault()
})
let skip = 0
function drop(e) {
  if (!pull) return
  const p = pull; pull = null
  if (!p.on) return
  skip = e.timeStamp      // the press that ends a pull is no click of its own
  const open = p.w > (E.on ? full() - FAR : FAR)
  if (open !== E.on) p.el.dispatchEvent(new CustomEvent('edge', { bubbles: true }))
  requestAnimationFrame(() => document.body.classList.remove('pulling'))
}
document.addEventListener('pointerup', drop); document.addEventListener('pointercancel', drop)
document.addEventListener('click', e => { if (skip && e.timeStamp - skip < 80 && e.target.closest?.('.edge')) { e.stopPropagation(); e.preventDefault() } }, true)
