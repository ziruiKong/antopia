// Each agent as its own ant, a solid thing made of points in the colour of its platform: it turns a little, walks while
// it works, and stands over a ground that ripples below it. Everything stands on one grid, like the other pictures of the site.
import { LOGOS, ONE } from './store.js?v=1afda2896a'
import { build } from './ant.js?v=1afda2896a'

const W = 240, H = 192, C = 2.4, NX = W / C, NY = H / C, { sin, cos, max, min, round, hypot, exp, PI } = Math
const still = matchMedia('(prefers-reduced-motion: reduce)')
const kept = new Map()

/** The colour of the platform the ant works on, taken from its mark. */
function coat(id) {
  if (kept.has(id)) return kept.get(id)
  kept.set(id, null)
  if (!LOGOS.includes(id) || ONE.includes(id)) return null
  const im = new Image(), cv = document.createElement('canvas'), g = cv.getContext('2d', { willReadFrequently: true }); cv.width = cv.height = 48
  im.onload = () => {
    g.drawImage(im, 0, 0, 48, 48); const d = g.getImageData(0, 0, 48, 48).data, c = [0, 0, 0]; let all = 0
    for (let k = 0; k < d.length; k += 4) { const hi = max(d[k], d[k + 1], d[k + 2]), w = d[k + 3] > 110 ? ((hi - min(d[k], d[k + 1], d[k + 2])) / (hi || 1)) ** 2 : 0; all += w; for (const i of [0, 1, 2]) c[i] += d[k + i] * w }
    if (all > 20) kept.set(id, c.map(v => v / all))
  }
  im.src = globalThis.LOGO?.[id] || `logos/${id}.svg`; return null
}
/** An ant from the side, round and solid: head, middle, waist and back end as this kind has them (ant.js), a little friendlier than life.
 * Points on the skin: place, which way it faces, what it is part of. x goes forward, y down, z towards you. */
const bodies = new Map()
function body(call) {
  if (bodies.has(call)) return bodies.get(call)
  const b = build(call), p = [], mean = (v, a, c) => min(c, max(a, v)), G = 2.399963
  const egg = (x, y, rx, ry, rz, tip, part, f) => { const n = round(34 * (rx * ry + rx * rz + ry * rz) / 3); for (let i = 0; i < n; i++) { const u = 1 - 2 * (i + .5) / n, q = Math.sqrt(1 - u * u), v = i * G, nx = u, ny = q * cos(v), nz = q * sin(v), X = nx * rx, Y = ny * ry, l = hypot(nx / rx, ny / ry, nz / rz); p.push([x + X * cos(tip) - Y * sin(tip), y + X * sin(tip) + Y * cos(tip), nz * rz, (nx / rx * cos(tip) - ny / ry * sin(tip)) / l, (nx / rx * sin(tip) + ny / ry * cos(tip)) / l, nz / rz / l, f ? f(nx, ny, nz) : part]) } }
  const hw = mean(b.head[0], 4.6, 8.6) * 1.55, hh = mean(b.head[1], 4.8, 7.4) * 1.5, mw = 8 + mean(b.mid[1], 3.2, 7) * .9, mh = 5 + mean(b.mid[0], 1.8, 5) * .8, gw = 7 + mean(b.back[1], 4.4, 9) * 1.35, gh = 5.5 + mean(b.back[0], 3.8, 8) * 1.1, pat = b.back[2]
  const hx = mw + hw * .78, hy = -8, gx = -mw - gw * .82 - 3, gy = -2
  egg(0, 0, mw, mh, mh * .9, -.12, 0)
  egg(-mw - 1.6, 2, 3, 3.4, 2.8, 0, 0); if (b.nodes) egg(-mw + .6, .6, 3, 3.6, 2.8, 0, 0)
  egg(gx, gy, gw, gh, gh * .92, .16, 1, (x, y) => pat === 'bands' ? (sin(x * 9.5) > .42 ? 2 : 1) : pat === 'ring' ? (hypot(x + .1, y + .15) > .42 && hypot(x + .1, y + .15) < .66 ? 2 : 1) : pat === 'sting' ? (x < -.62 ? 2 : 1) : 1)
  egg(hx, hy, hw, hh, hh * .95, .1, 0)
  // two eyes, large and dark, with a light in each
  for (const s of [-1, 1]) for (let i = 0; i < 260; i++) { const q = Math.sqrt((i + .5) / 260), v = i * G, X = q * cos(v) * 2.9, Y = q * sin(v) * 3.5; p.push([hx + hw * .36 + X, hy - hh * .16 + Y, s * (hh * .86 + 1.1 * (1 - q * q)), 0, 0, s, X > -.3 && X < 1.5 && Y < -.6 && Y > -2.3 ? 4 : 3]) }
  for (let i = 0; i < mean(b.spines, 0, 3); i++) for (let k = 0; k < 9; k++) p.push([-mw * .5 + i * 4 - k * .16, -mh * .9 - k * .55, 0, 0, -1, 0, 0])
  const o = { p, gw, foot: 0, hx, hy, hw, hh, mw, mh, long: b.feel === 'none' ? 0 : b.feel === 'short' ? .72 : b.feel === 'long' ? 1.25 : 1, jaw: mean(b.jaw, 0, 6), reach: mean(b.legs[0], 7.5, 15), pose: b.legs[1], left: gx - gw, right: hx + hw }
  o.mid = (o.left + o.right) / 2; o.size = min(1.7, 150 / (o.right - o.left + 8)); bodies.set(call, o); return o
}
/** What moves: the legs, three and three, the feelers, the jaws. */
function limbs(o, t, live, quiet) {
  const l = [], tube = (a, b, r0, r1) => { const n = max(2, round(hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) / .42)); for (let i = 0; i <= n; i++) { const k = i / n, r = r0 + (r1 - r0) * k; for (let v = 0; v < 6.2; v += .8) l.push([a[0] + (b[0] - a[0]) * k + r * cos(v) * .8, a[1] + (b[1] - a[1]) * k + r * cos(v) * .55, a[2] + (b[2] - a[2]) * k + r * sin(v), cos(v), .15, sin(v), 0]) } }
  const go = live ? 6.4 : 1.1, wide = live ? 3.6 : .35, high = o.pose === 'tall' ? 3.5 : o.pose === 'wide' ? .5 : 1.8, ground = 21
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) {
    const w = quiet ? 0 : t * go + ((i + (s > 0)) % 2 ? PI : 0), step = cos(w) * wide, lift = max(0, sin(w)) * wide * .8, hip = [(i - 1) * o.mw * .56, o.mh * .55, s * o.mh * .55], foot = [(i - 1) * (o.mw * .7 + o.reach * .62) + step + 1, ground - lift, s * (o.mh + 6.5)]
    const knee = [hip[0] * .5 + foot[0] * .5 + (i - 1) * 1.6, 3.5 - high - lift * .4, s * (o.mh + 4.6)]
    tube(hip, knee, 1.75, 1.45); tube(knee, foot, 1.45, .95); tube(foot, [foot[0] + 2.2, ground + .4 - lift, foot[2]], 1, .8)
  }
  if (o.long) for (const s of [-1, 1]) { const w = quiet ? 0 : sin(t * 2.1 + s) * 1.6, a = [o.hx + o.hw * .5, o.hy - o.hh * .72, s * 2.6], e = [a[0] + 4.5 * o.long, a[1] - 7.5 * o.long + w * .3, s * 5]; tube(a, e, 1.15, 1); tube(e, [e[0] + 7.5 * o.long, e[1] - 1.6 + w, s * 6.4], 1, 1.25) }
  if (o.jaw) for (const s of [-1, 1]) { const a = [o.hx + o.hw * .86, o.hy + o.hh * .42, s * 2.6]; tube(a, [a[0] + 1.8 + o.jaw * .62, a[1] + 1.5, s * (1.5 + (quiet ? 0 : .5 + .5 * sin(t * 2.6)))], 1.35, .8) }
  return l
}

const zed = new Float32Array(NX * NY), hue = new Uint8Array(NX * NY), lit = new Float32Array(NX * NY)
function draw(el, t) {
  const r = devicePixelRatio || 1, g = el.getContext('2d'), s = body(el.dataset.call), st = el.dataset.st, quiet = st === 'queued' || st === 'stopped', live = st === 'running'
  if (el.width !== round(W * r)) { el.width = round(W * r); el.height = round(H * r) }
  const own = getComputedStyle(el).color.match(/[\d.]+/g).map(Number), ink = own.slice(0, 3)
  g.setTransform(r, 0, 0, r, 0, 0); g.clearRect(0, 0, W, H)
  // the ground: rings that run outwards, seen from a low angle
  const gx = W / 2, gy = 156, dot = (x, y, q) => { g.beginPath(); g.arc(x, y, q, 0, 7); g.fill() }
  g.fillStyle = `rgb(${ink})`
  for (let j = 42; j < NY; j++) for (let i = 0; i < NX; i++) {
    const x = (i + .5) * C, y = (j + .5) * C, e = hypot((x - gx) / 108, (y - gy) / 36); if (e > 1) continue
    const wave = quiet ? .35 : .5 + .5 * cos(e * 17 - t * (live ? 4.6 : 2)), under = exp(-((e / .3) ** 2)) * .6
    const q = min(1.3, (.28 + .9 * wave) * (1 - e) ** .8 + under); if (q < .26) continue
    g.globalAlpha = (.2 + .5 * wave) * (1 - e * .7) * (quiet ? .5 : 1); dot(x, y, q * .85)
  }
  // the ant: every point of its skin on the same grid, the nearest wins, and the light falls from the upper left
  zed.fill(-1e9)
  const base = coat(el.dataset.id) || (max(...ink) < 140 ? [58, 60, 70] : [196, 198, 206]), pale = base.map(c => c + (255 - c) * .5), deep = base.map(c => c * .62)
  const a = quiet ? .45 : .62 * sin(t * (live ? .9 : .6)) + .12, ca = cos(a), sa = sin(a), tilt = .16, ct = cos(tilt), sn = sin(tilt), big = s.size * 1.1, cy = 154 - 23 * s.size * 1.1 + (quiet ? 0 : (live ? .8 * sin(t * 12.8) : 1.3 * sin(t * 1.5)))
  for (const [x0, y, z, nx, ny, nz, part] of [...s.p, ...limbs(s, t, live, quiet)]) {
    const x = x0 - s.mid, X = x * ca + z * sa, Z = z * ca - x * sa, Y = y * ct + Z * sn, D = Z * ct - y * sn, NX1 = nx * ca + nz * sa, NZ = nz * ca - nx * sa, i = (gx + X * big) / C | 0, j = (cy + Y * big) / C | 0
    if (i < 0 || j < 0 || i >= NX || j >= NY) continue; const k = j * NX + i, front = D + (part > 2 ? 1.2 : 0); if (front > zed[k]) { zed[k] = front; hue[k] = part; lit[k] = max(0, -NX1 * .42 - ny * .66 + NZ * .62) }
  }
  g.globalAlpha = quiet ? .45 : 1
  for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) {
    const k = j * NX + i; if (zed[k] < -1e8) continue
    const part = hue[k], l = lit[k]
    const v = part === 3 ? [24, 24, 30] : part === 4 ? [255, 255, 255] : (part === 2 ? pale : base).map((c, m) => { const q = l < .55 ? deep[m] * (part === 2 ? 1.35 : 1) + (c - deep[m] * (part === 2 ? 1.35 : 1)) * l / .55 : c + (255 - c) * (l - .55) * .85; return round(min(255, q)) })
    g.fillStyle = `rgb(${v})`; dot((i + .5) * C, (j + .5) * C, part > 2 ? 1.42 : 1.02 + .36 * min(1, l + .25))
  }
  g.globalAlpha = 1
}

let going = 0
const seen = new Set(), eye = new IntersectionObserver(l => { for (const x of l) x.isIntersecting ? seen.add(x.target) : seen.delete(x.target); go() })
function frame(ms) {
  going = 0
  for (const el of seen) el.isConnected ? draw(el, still.matches ? 1.2 : ms / 1000) : (seen.delete(el), eye.unobserve(el))
  if (seen.size) still.matches ? setTimeout(go, 500) : go()
}
const go = () => { going ||= seen.size ? requestAnimationFrame(frame) : 0 }
/** Bring every mark on the page to life. Safe to call after each change of the page. */
export const solids = () => document.querySelectorAll('canvas.sol1:not([data-lit])').forEach(el => { el.dataset.lit = ''; eye.observe(el) })
