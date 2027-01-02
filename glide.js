// The wheel has some weight: the page runs on after it and comes softly to rest. Keys, touch, the scroll bar and links go their own way and always win.
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches, most = () => document.documentElement.scrollHeight - innerHeight
let goal = null, pos = 0, set = 0, then = 0
function step(ms) {
  if (goal === null) return
  if (Math.abs(scrollY - set) > 2) { goal = null; return }        // something else has moved the page
  const dt = Math.min(.05, (ms - then) / 1000 || .016); then = ms; pos += (goal - pos) * (1 - Math.exp(-dt * 7.7))
  const end = Math.abs(goal - pos) < .4; if (end) pos = goal
  scrollTo({ top: pos, behavior: 'instant' }); set = scrollY; if (end) goal = null; else requestAnimationFrame(step)
}
export function push(d) {
  if (calm) return scrollBy({ top: d, behavior: 'instant' })
  if (goal === null) { pos = goal = set = scrollY; then = performance.now(); requestAnimationFrame(step) }
  goal = Math.max(0, Math.min(most(), goal + d * .9))
}
const inner = e => { for (let n = e.target; n instanceof Element && n !== document.body; n = n.parentElement) if (n.scrollHeight > n.clientHeight + 1 && /auto|scroll/.test(getComputedStyle(n).overflowY)) return true }
if (!calm) addEventListener('wheel', e => {
  if (e.defaultPrevented || e.ctrlKey || e.shiftKey || Math.abs(e.deltaX) > Math.abs(e.deltaY) || inner(e)) return
  e.preventDefault(); push(e.deltaY * (e.deltaMode === 1 ? 32 : e.deltaMode === 2 ? innerHeight : 1))
}, { passive: false })
