// The line to the program on this computer is broken: a strip of points stops at the words. The ant is not laid over it: where it walks,
// the strip's own points grow, and sink back behind it. When the line holds again, the gap fills from both sides and it runs across.
import { NAME, h, raw } from './core.js?v=06a6512a7f'
import { S, changed } from './store.js?v=4742d021c3'

const TURN = raw('<svg class="gap4" viewBox="0 0 20 20" aria-hidden="true"><path d="M16.2 8.2A6.6 6.6 0 0 0 4.4 6.4M3.8 11.8a6.6 6.6 0 0 0 11.8 1.8M4.2 2.9v3.7h3.7M15.8 17.1v-3.7h-3.7"/></svg>')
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
    ${L.back ? h`<span class="gap3" id="gapsay" data-k="gs"><b>Connected</b></span>` : h`<button class="gap3 ${L.tried ? 'on' : ''}" id="gapsay" data-k="gb" data-act="restart" title="Restart ${NAME}" aria-label="${L.tried ? 'Starting' : 'Restart'} ${NAME}" ${L.tried ? 'disabled' : ''}><span>${L.tried ? 'Starting' : 'Connection lost'}</span>${TURN}</button>`}</div></div>`
}
const G = 2.3, ROWS = 21, BIG = 1.2, still = matchMedia('(prefers-reduced-motion:reduce)')
let raf = 0, x = 0, way = 1, last = 0, wide = 0, shut = 0, hot = 0
const rod = (x, y, a, b, c, d) => { const X = c - a, Y = d - b, k = Math.min(1, Math.max(0, ((x - a) * X + (y - b) * Y) / (X * X + Y * Y))); return Math.hypot(x - a - X * k, y - b - Y * k) }
const STEP = 4.4, FOOT = 8
/** The ant from the side; `u` runs along it with the head in front, `v` down to the ground at FOOT. `p` counts its steps by the way it has gone, so a foot that stands does not slide. */
function limbs(p) {
  const l = []
  for (let n = 0; n < 6; n++) {
    const i = n % 3, a = [-1.2, .5, 2][i], out = [-6.6, -.6, 5.6][i], q = ((p + i * .5 + (n > 2 ? .5 : 0)) % 1 + 1) % 1, up = q > .6 ? Math.sin((q - .6) / .4 * Math.PI) : 0
    const go = (q < .6 ? .5 - q / .6 : (q - .6) / .4 - .5) * STEP
    l.push([a, .3, a + [-3.9, -1.2, 3.3][i] + go * .35, [.6, 2.2, 1.5][i] - up, a + out + go, FOOT - up * 2, n > 2 ? .55 : .95])
  }
  return l
}
function body(u, v, l, sway) {
  const blob = (a, b, r, q, t = 0) => { const c = Math.cos(t), s = Math.sin(t), x = u - a, y = v - b, X = (x * c + y * s) / r; return 1.04 - Math.hypot(X, (y * c - x * s) / (r > 4 ? q * (1 + .16 * X) : q)) }
  let k = Math.max(blob(-9.1, -2 + sway, 4.7, 3.1, .12), blob(-3.35, -.4, .62, 1.25), blob(-1, -.35, 1.7, 1), blob(1.5, -1, 1.9, 1.45, -.15), blob(6, -2.5 - sway, 2.25, 1.95, .25))
  k = k > 0 ? Math.min(1, .45 + k * 4) : 0
  if (k > .9 && u < -6 && Math.abs(((u + 40 + (v + 2) ** 2 * .09) % 2.5) - 1.25) < .3) k = .42      // the rings of its hind part
  if (Math.hypot(u - 6.9, v + 3.1 + sway) < .5) k = .15                                                // its eye
  const thin = (d, m, w) => { k = Math.max(k, m * Math.min(1, 1.45 - d / w)) }
  thin(rod(u, v, 3.2, -1.3, 4.2, -1.9), .8, .42)
  for (const [a, b, c, d, e, f, m] of l) thin(Math.min(rod(u, v, a, b, c, d), rod(u, v, c, d, e, f)), m, .45)
  thin(Math.min(rod(u, v, 7, -4.1, 8.6, -7.6 + sway), rod(u, v, 8.6, -7.6 + sway, 12.6, -5.6 + sway * 2.4)), .9, .42); thin(rod(u, v, 7.9, -1.6, 9.3, -.6), .9, .45)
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
  const edge = mid - wide - 52
  if (L.back) { way = 1; x = Math.max(x, edge - 60) + dt * .85 } else { if (hot > .5) way = 1; x += way * dt * (.075 + hot * .16); if (x > edge) { x = edge; way = -1 } if (x < 56) { x = 56; way = 1 } }
  const l = limbs(still.matches ? .2 : x * way / G / BIG / STEP * .6), sway = still.matches ? 0 : Math.sin(now / 260) * .35
  say.style.opacity = L.back ? 1 - shut : ''
  g.setTransform(k, 0, 0, k, 0, 0); g.clearRect(0, 0, w, H); g.fillStyle = getComputedStyle(c).color
  const top = (H - (ROWS - 1) * G) / 2, by = new Map()
  for (let i = 0, px = (w % G) / 2; px < w; px += G, i++) {
    const far = Math.abs(px - mid) - wide, open = Math.min(1, Math.max(0, far / 60)), rim = Math.min(1, px / 70, (w - px) / 70)
    if (open <= 0 && !L.back) continue
    for (let j = 0; j < ROWS; j++) {
      const v = j - (ROWS - 1) / 2, a = Math.abs(px - x) < 46 ? Math.max(0, body((px - x) / G / BIG * way, v / BIG, l, sway)) : 0
      const flow = .5 + .5 * Math.sin(px / 34 - now / 420 * (px < mid ? 1 : -1) + Math.abs(v) * .5), near = hot * Math.exp(-Math.max(0, far) / 150), base = (.55 + flow * .42 + near * (.5 + flow * .7)) * (L.back ? Math.max(open, shut) : open) * rim
      const q = Math.round(Math.max(base * .42, a * 1.22) * 10) / 10, o = Math.round((a > .05 ? .35 + a * .6 : .2 + flow * .16 + near * .4) * 10) / 10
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
