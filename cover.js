// A cover for each skill, printed in points: the pattern and its turn come from the name, the colour from its kind. The same name always gives the same picture.
import { h } from './core.js?v=6fda234961'
import { KIND, kindOf } from './emblem.js?v=96ca7635f2'

const seedOf = s => { let a = 2166136261; for (const c of s) a = Math.imul(a ^ c.charCodeAt(0), 16777619); a ^= a >>> 15; a = Math.imul(a, 2246822507); return (a ^ a >>> 13) >>> 0 }
const rnd = a => () => { a = a + 0x6d2b79f5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 }
const clamp = x => Math.max(0, Math.min(1, x)), wave = x => .5 + .5 * Math.sin(x)
/** Each takes a place, with 0,0 in the middle and 1 at the short side's edge, and says how large the point there is. */
const MADE = [
  r => { const cx = r() * 1.6 - .8, cy = r() * 1.2 - .6, f = 9 + r() * 7; return (x, y) => wave(Math.hypot(x - cx, y - cy) * f) ** 1.6 },
  r => { const a = .5 + r() * .5, f = 13 + r() * 6; return (x, y) => wave(Math.hypot(x - a, y) * f) * wave(Math.hypot(x + a, y) * f) * 1.25 },
  r => { const t = r() * 6.28, lx = Math.cos(t) * .6, ly = Math.sin(t) * .6; return (x, y) => { const d = Math.hypot(x, y) / .8; if (d > 1) return clamp(.16 - (d - 1) * .3); const z = Math.sqrt(1 - d * d); return clamp(1.02 - .95 * Math.max(0, (x * lx + y * ly) / .8 + z * .8)) } },
  r => { const t = r() * 3.14, f = 5 + r() * 4, b = 1 + r() * 2.4; return (x, y) => { const u = x * Math.cos(t) + y * Math.sin(t), v = y * Math.cos(t) - x * Math.sin(t); return wave(u * f + Math.sin(v * b * 2) * 1.5) ** 1.5 } },
  r => { const n = 2 + (r() * 4 | 0), w = 7 + r() * 5; return (x, y) => wave(Math.atan2(y, x) * n + Math.hypot(x, y) * w) ** 1.4 * clamp(Math.hypot(x, y) * 2.4) },
  r => { const p = Array.from({ length: 4 }, () => [r() * 2.2 - 1.1, r() * 1.4 - .7, .05 + r() * .09]); return (x, y) => { const s = p.reduce((a, [q, w, k]) => a + k / ((x - q) ** 2 + (y - w) ** 2 + .02), 0); return s > 1.05 ? 1 : clamp(s * .62 - .12) } },
  r => { const k = 2 + (r() * 2 | 0), q = r() * 6; return (x, y) => { const u = Math.floor((x + 3) * k), v = Math.floor((y + 3) * k), fx = (x + 3) * k - u, fy = (y + 3) * k - v, m = (seedOf(u + ',' + v + q) % 4); return clamp([fx, fy, 1 - fx, 1 - fy][m] * 1.1 - .04) } },
  r => { const n = 3 + (r() * 3 | 0), t = r() * 6.28; return (x, y) => { const d = Math.hypot(x, y), a = Math.atan2(y, x) + t, e = .42 + .3 * Math.cos(a * n); return d < e ? clamp(1.05 - d * .5) : clamp(.42 - (d - e) * 1.3) } },
]
const drawn = new WeakMap()
function draw([el, b]) {
  if (!b.width) return
  const k = Math.min(2, devicePixelRatio || 1), key = [el.dataset.cov, el.dataset.c, b.width | 0, b.height | 0, k].join('|'); if (drawn.get(el) === key) return
  drawn.set(el, key); el.width = b.width * k; el.height = b.height * k
  const s = seedOf(el.dataset.cov), r = rnd(s), at = MADE[s % MADE.length](r), gap = b.height < 80 ? 4 : 6.5, nx = Math.round(b.width / gap), ny = Math.round(b.height / gap), g = el.getContext('2d'), dx = b.width / nx, dy = b.height / ny, half = Math.min(b.width, b.height) / 2
  g.scale(k, k); g.fillStyle = el.dataset.c; g.beginPath()
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const x = (i + .5) * dx, y = (j + .5) * dy, v = clamp(at((x - b.width / 2) / half, (y - b.height / 2) / half)), q = (.09 + .42 * v) * Math.min(dx, dy); if (v > .03) { g.moveTo(x + q, y); g.arc(x, y, q, 0, 6.2832) } }
  g.fill()
}
let on = 0
/** Prints what is not printed yet, once the page stands. All are measured first: a canvas that gets its size makes the page lay out anew. */
export function covers() { on ||= requestAnimationFrame(() => { on = 0; [...document.querySelectorAll('canvas[data-cov]')].map(el => [el, el.getBoundingClientRect()]).forEach(draw) }) }
addEventListener('resize', covers)
export const cover = x => { covers(); return h`<canvas class="cov" data-cov="${x.name}" data-c="${KIND[kindOf(x)][1]}" aria-hidden="true"></canvas>` }
