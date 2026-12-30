// The line to the program on this computer is broken: a strip of points stops at the words. The ant is not laid over it: where it walks,
// the strip's own points grow, and sink back behind it. When the line holds again, the gap fills from both sides and it runs across.
import { NAME, h } from './core.js'
import { S, changed } from './store.js'

const L = { t: 0, was: false, back: false, tried: 0 }
export function lost() {
  if (S.lost && !L.was) Object.assign(L, { was: true, back: false, t: performance.now() })
  if (!S.lost && L.was) {
    L.was = false; L.tried = 0
    // A short break was never shown, so its end isn't either.
    if (performance.now() - L.t > 1500) { L.back = true; setTimeout(() => { L.back = false; changed() }, 1900) }
  }
  if (!S.lost && !L.back) return ''
  if (!raf) raf = requestAnimationFrame(tick)
  return h`<div class="gap0 ${L.back ? 'whole' : ''}" role="status" data-k="gap"><div class="gap1"><canvas id="gapdots" data-own data-k="gd" aria-hidden="true"></canvas>
    ${L.back || L.tried ? h`<span class="gap3" id="gapsay" data-k="gs"><b>${L.back ? 'Connected' : `Starting ${NAME}`}</b></span>` : h`<button class="gap3" id="gapsay" data-k="gb" data-act="restart"><span>Connection lost</span><b>Start ${NAME}</b></button>`}</div></div>`
}
const G = 5, ROWS = 7, still = matchMedia('(prefers-reduced-motion:reduce)')
let raf = 0, x = 0, way = 1, last = 0, wide = 0, shut = 0, hot = 0
/** How much of the ant is at a point; `u` runs along it with the head in front, `v` across it, both counted in points. */
function body(u, v, t) {
  const blob = (a, r, q) => 1 - ((u - a) / r) ** 2 - (v / q) ** 2
  let k = Math.max(blob(-3.1, 2.3, 1.75), blob(0, 1.3, .95), blob(2.5, 1.35, 1.25))
  k = k > 0 ? Math.min(1, .55 + k) : 0
  const side = Math.abs(v)
  for (const [a, lean, n] of [[-.9, -.75, 0], [.1, 0, 1], [1, .75, 2]]) {        // six legs, three on the ground at a time
    const step = Math.sin(t / 62 + (n + (v > 0 ? 1 : 0)) * Math.PI) * .55, d = Math.abs(u - a - (lean + step) * (side - .6) * .55)
    if (side > .7 && side < 3.3) k = Math.max(k, .5 * (1 - d / .62))
  }
  const f = Math.abs(side - .5 - (u - 3.4) * .5); if (u > 3.4 && u < 5.8) k = Math.max(k, .42 * (1 - f / .6))
  return k
}
function tick(now) {
  raf = 0
  const c = document.getElementById('gapdots'), say = document.getElementById('gapsay')
  if (!c || !say) { x = 0; way = 1; shut = 0; return }
  const r = c.getBoundingClientRect(), w = r.width, H = r.height, k = Math.min(2, devicePixelRatio || 1), dt = Math.min(50, now - last || 16); last = now
  if (!H) { raf = requestAnimationFrame(tick); return }
  if (c.width !== Math.round(w * k) || c.height !== Math.round(H * k)) { c.width = Math.round(w * k); c.height = Math.round(H * k) }
  const g = c.getContext('2d'), s = say.getBoundingClientRect(), mid = s.left - r.left + s.width / 2
  // The gap follows the width of the words; it closes when the line holds.
  wide += ((L.back ? 0 : s.width / 2 + 26) - wide) * (wide ? 1 - Math.exp(-dt / 130) : 1)
  shut = L.back ? Math.min(1, shut + dt / 420) : 0
  hot += ((say.matches(':hover,:focus-visible') || L.tried ? 1 : 0) - hot) * (1 - Math.exp(-dt / 110))
  const edge = mid - wide - 34
  if (L.back) { way = 1; x = Math.max(x, edge - 60) + dt * .85 } else { if (hot > .5) way = 1; x += way * dt * (.075 + hot * .16); if (x > edge) { x = edge; way = -1 } if (x < 40) { x = 40; way = 1 } }
  say.style.opacity = L.back ? 1 - shut : ''
  g.setTransform(k, 0, 0, k, 0, 0); g.clearRect(0, 0, w, H); g.fillStyle = getComputedStyle(c).color
  const top = (H - (ROWS - 1) * G) / 2, by = new Map()
  for (let i = 0, px = (w % G) / 2; px < w; px += G, i++) {
    const far = Math.abs(px - mid) - wide, open = Math.min(1, Math.max(0, far / 60)), rim = Math.min(1, px / 70, (w - px) / 70)
    if (open <= 0 && !L.back) continue
    for (let j = 0; j < ROWS; j++) {
      const v = j - (ROWS - 1) / 2, a = Math.abs(px - x) < 44 ? body((px - x) / G * way, v, still.matches ? 0 : now) : 0
      const flow = .5 + .5 * Math.sin(px / 34 - now / 420 * (px < mid ? 1 : -1) + Math.abs(v) * .5), near = hot * Math.exp(-Math.max(0, far) / 150), base = (.55 + flow * .42 + near * (.5 + flow * .7)) * (L.back ? Math.max(open, shut) : open) * rim
      const q = Math.round(Math.max(base, a * 2.35) * 5) / 5, o = Math.round((a > .05 ? .35 + a * .6 : .2 + flow * .16 + near * .4) * 10) / 10
      if (q > .1) { const key = o; (by.get(key) || by.set(key, []).get(key)).push(px, top + j * G, q) }
    }
  }
  for (const [o, l] of by) { g.globalAlpha = o; g.beginPath(); for (let i = 0; i < l.length; i += 3) { g.moveTo(l[i] + l[i + 2], l[i + 1]); g.arc(l[i], l[i + 1], l[i + 2], 0, 6.2832) } g.fill() }
  if (!still.matches || L.back) raf = requestAnimationFrame(tick)
}
export const LOSTACT = {
  restart() {
    location.href = 'antopia:start'; L.tried = Date.now(); const me = L.tried; changed()
    // Nothing came of it: the button is there again.
    setTimeout(() => { if (L.tried === me && S.lost) { L.tried = 0; changed() } }, 20000)
  }
}
