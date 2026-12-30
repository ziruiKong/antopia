// The agents' own cursors, while they work and only then. Each one is where its agent is: on the desk whose
// screen it writes to, on its row, its card, its place in the graph. It comes out of the place the work was
// given from, moves with every step, and leaves when the work stops: with one press when it is done, quietly when it waits for you.
import { S, all } from './store.js'
import { tint } from './ant.js'
import { money } from './core.js'

const calm = matchMedia('(prefers-reduced-motion:reduce)')
export const H = { on: localStorage.cursors !== '0' }

/** The drawn cursor: an arrow in the agent's colour, and a label with its platform, its name and what it does. */
export const arrow = (name, hue, say = '', cost = '') => `<div class="cur" style="--h:${hue}"><svg viewBox="0 0 20 22"><path d="M3.100 2.700 16.900 9.500c.9.500.8 1.800-.2 2.100l-5.300 1.500-2.900 4.800c-.5.900-1.900.7-2.100-.4L2 3.800c-.1-.8.500-1.400 1.100-1.100z"/></svg><span class="ctag"><span><b>${name}</b><i>${cost}</i></span><small>${say}</small></span></div>`
/** What it has cost so far, for the label. */
export const spent = t => { const v = t.cost || t.est; return v >= .01 ? money(v) : '' }

const layer = Object.assign(document.createElement('div'), { id: 'herd' })
layer.setAttribute('aria-hidden', 'true')
document.body.append(layer)
const cur = new Map()            // task id -> { el, x, y, vx, vy, ... }
let raf = 0, last = 0, mouse = [-999, -999], from = null
addEventListener('pointermove', e => { mouse = [e.clientX, e.clientY] }, { passive: true })
/** Where new work was given: the next cursors come out of there. */
export function origin(el) { const r = el?.getBoundingClientRect?.(); from = r && r.width ? [r.left + r.width / 2, r.top + r.height / 2, performance.now()] : null }

const file = t => (t.doing?.label || '').split(/[\\/]/).at(-1).slice(0, 26)
export const say = t => t.doing?.name ? ({ Read: `Reading ${file(t)}`, Edit: `Editing ${file(t)}`, MultiEdit: `Editing ${file(t)}`, Write: `Writing ${file(t)}`, Bash: 'Running a command', Grep: 'Searching', Glob: 'Searching' }[t.doing.name] || 'Working') : t.verifying ? 'Checking' : 'Thinking'

/** The point on the page that stands for what this agent does right now, or null when it is not in sight. */
function spot(t, main) {
  if (document.querySelector(`.curs1 .cur[data-id="${t.id}"]`)) return null          // already in the open file
  if (main.querySelector('.tm1,.relay,#stage,#tree')) return null      // pages to read, and the graph, which shows the same by itself
  const desk = main.querySelector(`[data-desk="${t.id}"]:not(.free)`)
  let el, end = false
  if (desk) {
    const lines = desk.querySelectorAll('.scr .ln.a, .scr .ln, .scr p, .scr .cmdl, .scr .ls>*')
    el = [...lines].findLast(x => x.textContent.trim()) || desk.querySelector('.scr') || desk; end = el !== desk
  } else {
    const on = location.hash.startsWith('#/task/' + t.id)
    el = on ? [...main.querySelectorAll('.caret,[data-live],.tc')].at(-1) : [...main.querySelectorAll(`a[href^="#/task/${t.id}"],[data-n][data-ant="${t.id}"]`)].find(x => !x.closest('.env1') && x.getBoundingClientRect().width > 60)
    if (!on && el?.classList.contains('li')) { el = el.lastElementChild; end = true }
  }
  if (!el) return null
  let r = el.getBoundingClientRect()
  if (end) { const g = document.createRange(); g.selectNodeContents(el); const l = [...g.getClientRects()].filter(q => q.width > 1).at(-1); if (l) r = { left: l.left, right: Math.min(l.right, r.right), top: l.top, bottom: l.bottom, width: l.width, height: l.height } }
  const m = (desk?.querySelector('.scr') && end ? desk.querySelector('.scr') : main).getBoundingClientRect(), box = main.getBoundingClientRect()
  const x = end ? r.right + 5 : r.left + Math.min(r.width * .62, r.width - 26), y = Math.min(r.top + r.height * (end ? .5 : .62), m.bottom - 14)
  return y < box.top + 6 || y > box.bottom - 12 || x > box.right ? null : [Math.min(x, box.right - 210), Math.max(y, m.top + 8)]
}
function leave(id, c, t) {
  c.gone = true
  if (t) c.el.classList.add('press1')
  if (t) c.el.querySelector('small').textContent = { review: 'Finished', merged: 'Merged', failed: 'Failed', stopped: 'Stopped' }[t.state] || 'Done'
  setTimeout(() => { c.el.classList.add('off1'); setTimeout(() => { c.el.remove(); cur.delete(id) }, 320) }, t ? 1100 : 0)
}
/** Called after every drawing; it starts the movement when somebody works and stops it when nobody does. */
export function herd() {
  const main = document.getElementById('main'), busy = H.on && main ? all().filter(t => t.state === 'running') : []
  for (const [id, c] of cur) if (!c.gone && !busy.some(t => t.id === id)) leave(id, c, H.on && S.tasks[id]?.state !== 'waiting' && S.tasks[id])
  for (const t of busy) {
    let c = cur.get(t.id)
    if (c?.gone) { c.el.remove(); cur.delete(t.id); c = null }
    if (!c) {
      layer.insertAdjacentHTML('beforeend', arrow(t.call, tint(t.call), say(t), spent(t)))
      const g = from && performance.now() - from[2] < 20000 ? from : null
      cur.set(t.id, c = { el: layer.lastElementChild, x: g?.[0], y: g?.[1], vx: 0, vy: 0, k: cur.size * 1.7, t: performance.now() })
      c.el.classList.add('hide1')
    }
    const w = say(t), i = c.el.querySelector('i'), $ = spent(t)
    if (i.textContent !== $) i.textContent = $
    if (c.word !== w) { c.word = w; c.el.querySelector('small').textContent = w; c.t = performance.now() }
  }
  if (cur.size && !raf && !document.hidden) { last = performance.now(); raf = requestAnimationFrame(step) }
}
function step(now) {
  raf = 0
  const main = document.getElementById('main'), dt = Math.min(.032, (now - last) / 1000)
  last = now
  if (!main || !cur.size || document.hidden) return
  for (const [id, c] of cur) {
    const t = S.tasks[id], p = !c.gone && t ? spot(t, main) : c.p
    c.el.classList.toggle('hide1', !p)
    c.p = p
    if (!p) continue
    if (c.x == null) { c.x = p[0]; c.y = p[1] }
    // A page that scrolls takes its cursors along at once; a new line or a new step is a movement.
    const top = main.scrollTop
    if (c.top != null && c.top !== top) c.y -= top - c.top
    c.top = top
    const s = (now - c.t) / 1000, still = calm.matches || c.gone, tx = p[0] + (still ? 0 : Math.sin(s * 1.3 + c.k) * 2.4), ty = p[1] + (still ? 0 : Math.cos(s * 1.7 + c.k) * 1.8)
    if (calm.matches) { c.x = tx; c.y = ty } else { c.vx += ((tx - c.x) * 90 - c.vx * 17) * dt; c.vy += ((ty - c.y) * 90 - c.vy * 17) * dt; c.x += c.vx * dt; c.y += c.vy * dt }
    c.el.style.transform = `translate3d(${c.x.toFixed(1)}px,${c.y.toFixed(1)}px,0)`
    // Your own pointer goes first.
    c.el.classList.toggle('faint1', Math.hypot(mouse[0] - c.x - 60, (mouse[1] - c.y - 20) * 2) < 110)
  }
  raf = requestAnimationFrame(step)
}
document.addEventListener('visibilitychange', () => { if (!document.hidden) herd() })
