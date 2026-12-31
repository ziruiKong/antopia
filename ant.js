// Each agent is an ant, shown the way a dot-matrix panel would: a fixed grid of points, some of
// them lit. Its build follows the genus it is named after, drawn a little stronger than life so
// that no two look alike: head, jaws, waist, back end, legs and its two colours are its own.
// A name of your own gets a build and colours of its own too, the same every time.
import { h, raw } from './core.js?v=1fc1f17d13'
import { genus } from './genus.js?v=1fc1f17d13'

// head [half width, half height, shape]  middle [w, h]  back [w, h, pattern]  legs [reach, pose]  jaws  feelers  colours [front, back]
const BUILD = {
  atta: { head: [8.4, 6, 'heart'], mid: [3, 4.6], back: [5.2, 4.6, 'solid'], legs: [12, 'wide'], jaw: 3, feel: 'elbow', spines: 3, hue: ['#d6401a', '#f08a3c'] },
  lasius: { head: [4.6, 4.4, 'round'], mid: [2.6, 4.2], back: [6.6, 7.6, 'ring'], legs: [10.5, 'even'], jaw: 1, feel: 'elbow', spines: 0, hue: ['#1d5fe6', '#23a7e0'] },
  messor: { head: [7.4, 6.6, 'round'], mid: [2.6, 4.2], back: [6.2, 7, 'bands'], legs: [10, 'even'], jaw: 2, feel: 'short', spines: 0, hue: ['#9a5b00', '#eaa21a'] },
  formica: { head: [4.6, 5, 'tri'], mid: [2.4, 5.4], back: [5.8, 8, 'bands'], legs: [14.5, 'tall'], jaw: 1.4, feel: 'elbow', spines: 0, hue: ['#d11f4f', '#3c3f4a'] },
  myrmica: { head: [4.4, 5, 'square'], mid: [2.2, 4.6], back: [4.4, 6.4, 'sting'], legs: [9.5, 'bent'], jaw: 1.4, feel: 'elbow', spines: 1, nodes: 2, hue: ['#c0267e', '#f07ab8'] },
  eciton: { head: [6.8, 5, 'square'], mid: [2.4, 5.4], back: [3.8, 6, 'solid'], legs: [14.5, 'wide'], jaw: 8, feel: 'short', spines: 0, hue: ['#6d35de', '#a987f5'] },
  pheidole: { head: [9.4, 8.4, 'heart'], mid: [2.2, 3.4], back: [4, 4.2, 'solid'], legs: [8.5, 'bent'], jaw: 2, feel: 'short', spines: 0, hue: ['#0b8074', '#36c3b0'] },
  oecophylla: { head: [4, 4.6, 'tri'], mid: [1.6, 7.4], back: [3.6, 5, 'solid'], legs: [16, 'tall'], jaw: 2.4, feel: 'long', spines: 0, hue: ['#25883a', '#8fc31f'] },
  tapinoma: { head: [4.6, 4.2, 'round'], mid: [2.8, 3.2], back: [6, 5.4, 'solid'], legs: [8, 'even'], jaw: 0, feel: 'short', spines: 0, hue: ['#5b6b80', '#9db0c6'] },
  ponera: { head: [4, 5.6, 'square'], mid: [3.2, 5.4], back: [3.8, 8.4, 'sting'], legs: [8, 'bent'], jaw: 1.4, feel: 'elbow', spines: 0, hue: ['#27389b', '#6f7ff0'] },
  dorylus: { head: [6.4, 6.4, 'square'], mid: [3.6, 5.4], back: [4.8, 9, 'bands'], legs: [9, 'even'], jaw: 4.4, feel: 'none', spines: 0, hue: ['#8f1d1d', '#e4574f'] },
  cataulacus: { head: [7, 4.8, 'square'], mid: [6, 4.8], back: [7.6, 6.6, 'ring'], legs: [6.5, 'even'], jaw: 0, feel: 'short', spines: 2, hue: ['#4a4d57', '#e0b400'] },
  camponotus: { head: [6.6, 6.2, 'heart'], mid: [2.8, 6.2], back: [6.8, 8.6, 'bands'], legs: [12.5, 'wide'], jaw: 1.6, feel: 'elbow', spines: 0, hue: ['#15171c', '#c98a2b'] },
  solenopsis: { head: [4, 4.4, 'tri'], mid: [2.4, 3.4], back: [6.6, 7, 'ring'], legs: [8, 'bent'], jaw: 1, feel: 'short', spines: 0, nodes: 2, hue: ['#e8481c', '#5a1a10'] },
  crematogaster: { head: [5.6, 4.6, 'round'], mid: [2.6, 3.8], back: [7.6, 5, 'sting'], legs: [9, 'bent'], jaw: 0, feel: 'elbow', spines: 1, nodes: 2, hue: ['#a8541f', '#2b2f3a'] },
  polyrhachis: { head: [4.6, 5.2, 'round'], mid: [4.4, 5.4], back: [7.2, 6.4, 'solid'], legs: [13.5, 'tall'], jaw: 0, feel: 'long', spines: 3, hue: ['#23252c', '#d9a514'] },
  myrmecia: { head: [6, 5.4, 'square'], mid: [2.2, 6.6], back: [4.8, 7.6, 'sting'], legs: [15, 'wide'], jaw: 7, feel: 'long', spines: 0, nodes: 2, hue: ['#e0561f', '#1d1f26'] },
  odontomachus: { head: [4.6, 7.4, 'heart'], mid: [1.8, 6.4], back: [4.4, 6.8, 'sting'], legs: [13, 'even'], jaw: 6, feel: 'elbow', spines: 0, hue: ['#7a2f12', '#c65a2a'] },
  harpegnathos: { head: [5.2, 6.4, 'tri'], mid: [2.8, 6], back: [4.4, 9, 'bands'], legs: [14, 'tall'], jaw: 8, feel: 'long', spines: 0, hue: ['#e79b1e', '#8a3b12'] },
  pogonomyrmex: { head: [7.6, 6.2, 'square'], mid: [3.2, 4.6], back: [5.8, 6.2, 'solid'], legs: [11, 'even'], jaw: 1.6, feel: 'short', spines: 1, nodes: 2, hue: ['#b8321a', '#e3714a'] },
  cephalotes: { head: [9.2, 5.4, 'round'], mid: [7, 4], back: [6.6, 7.6, 'ring'], legs: [8, 'bent'], jaw: 0, feel: 'none', spines: 3, hue: ['#1c1e24', '#9aa3b2'] },
  acromyrmex: { head: [7.6, 5.4, 'heart'], mid: [3.8, 5.4], back: [4.4, 4.4, 'bands'], legs: [13, 'bent'], jaw: 2.4, feel: 'elbow', spines: 4, hue: ['#8c4a1c', '#d08a4a'] },
  dinoponera: { head: [6.2, 6.6, 'square'], mid: [4, 7], back: [5.4, 8.8, 'sting'], legs: [15, 'even'], jaw: 3.6, feel: 'elbow', spines: 0, hue: ['#101a3a', '#4a62b8'] },
  paraponera: { head: [6.8, 5.6, 'heart'], mid: [3.6, 6.4], back: [6.4, 7.4, 'bands'], legs: [13.5, 'bent'], jaw: 3, feel: 'long', spines: 1, hue: ['#5a1f2e', '#a8485a'] },
  dolichoderus: { head: [5, 5, 'round'], mid: [3.4, 4.6], back: [7.4, 6, 'ring'], legs: [9.5, 'even'], jaw: 0, feel: 'elbow', spines: 1, hue: ['#7b1f6a', '#f2c230'] },
  linepithema: { head: [3.8, 4.8, 'tri'], mid: [1.8, 4.6], back: [3.8, 6.2, 'solid'], legs: [11, 'tall'], jaw: 0, feel: 'long', spines: 0, hue: ['#8a6a4f', '#c7a98a'] },
  gigantiops: { head: [7.8, 5, 'round'], mid: [1.8, 6.2], back: [5, 6, 'bands'], legs: [16, 'tall'], jaw: 0, feel: 'short', spines: 0, hue: ['#0e6b52', '#e8c34a'] },
  strumigenys: { head: [6.4, 7.6, 'heart'], mid: [1.8, 3.4], back: [4.4, 4.8, 'ring'], legs: [7.5, 'bent'], jaw: 4.4, feel: 'none', spines: 1, nodes: 2, hue: ['#c77a12', '#f4c66a'] },
  neivamyrmex: { head: [4.4, 6, 'round'], mid: [2, 6.6], back: [3.6, 8.6, 'bands'], legs: [11.5, 'wide'], jaw: 2.4, feel: 'none', spines: 0, nodes: 2, hue: ['#a01458', '#5c2a8a'] },
  cataglyphis: { head: [5.2, 5.4, 'square'], mid: [2, 5.8], back: [5.4, 4.6, 'solid'], legs: [16, 'wide'], jaw: 1, feel: 'long', spines: 0, hue: ['#6f7d92', '#c9a24a'] },
  myrmecocystus: { head: [4, 4, 'round'], mid: [1.8, 3.4], back: [9, 9, 'ring'], legs: [9.5, 'wide'], jaw: 0, feel: 'elbow', spines: 0, hue: ['#7a3d08', '#f5a800'] },
  daceton: { head: [8.6, 7, 'tri'], mid: [2.4, 5.6], back: [4.6, 5.6, 'ring'], legs: [14, 'wide'], jaw: 5, feel: 'elbow', spines: 4, nodes: 2, hue: ['#b58900', '#5f7a12'] },
}
const HUES = [['#0f7fb8', '#5cc4ea'], ['#b3420e', '#f2a65a'], ['#417505', '#9ed13c'], ['#8a2be2', '#d29bff'], ['#a11a5b', '#ff8fb3'], ['#00716b', '#ffb020'], ['#3949ab', '#ff7a59']]
export function build(name) {
  const k = genus(name).toLowerCase().replace(/ \d+$/, '')
  if (BUILD[k]) return BUILD[k]
  let x = 2166136261
  for (const c of k) x = Math.imul(x ^ c.codePointAt(0), 16777619) >>> 0
  const r = () => { x = Math.imul(x ^ x >>> 13, 1540483477) >>> 0; return x % 1000 / 1000 }, v = (a, b) => a + (b - a) * r(), of = l => l[Math.floor(r() * l.length)]
  return { head: [v(4, 9), v(4.2, 7.6), of(['round', 'square', 'heart', 'tri'])], mid: [v(1.6, 4.4), v(3.4, 6.8)], back: [v(3.8, 7.4), v(4.4, 8.4), of(['solid', 'ring', 'bands', 'sting'])], legs: [v(8, 15.5), of(['even', 'wide', 'tall', 'bent'])], jaw: v(0, 6), feel: of(['elbow', 'short', 'long']), spines: Math.floor(v(0, 3)), nodes: r() > .7 ? 2 : 1, hue: of(HUES) }
}
/** A number that follows from a name, the same every time. */
export const build1 = name => { let x = 2166136261; for (const c of name.toLowerCase()) x = Math.imul(x ^ c.codePointAt(0), 16777619) >>> 0; return (x ^ x >>> 11) >>> 0 }
/** The colour that stands for an agent wherever it shows up. */
export const tint = name => build(name).hue[0]

const seg = (px, py, [ax, ay, bx, by]) => { const dx = bx - ax, dy = by - ay, t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy || 1))); return Math.hypot(px - ax - t * dx, py - ay - t * dy) }
const both = f => [-1, 1].flatMap(f)
//             each leg: where it starts, how high its knee, where its foot
const POSE = { even: [[-.5, -4, -7.5], [0, 0, 1], [.6, 4, 8.5]], wide: [[-.6, -6, -12], [0, -1.5, 2], [.6, 5, 13]], tall: [[-.6, -8, -10], [0, -5, 3], [.6, 1, 13]], bent: [[-.6, -5, -4], [0, -2.5, 4], [.6, 3, 11]] }
export function parts(name) {
  const b = build(name), [hw, hh] = b.head, [mw, mh] = b.mid, [gw, gh] = b.back, [reach, pose] = b.legs, neck = .9, waist = b.nodes > 1 ? 3.6 : 2.2
  const hy = -(hh + mh + gh), my = hy + hh + neck + mh, gy = my + mh + waist + gh, up = hy - hh * .8
  return {
    b, hy, my, gy,
    legs: both(s => POSE[pose].flatMap(([at, knee, foot]) => { const x = s * mw * .7, y = my + at * mh, kx = s * (mw + reach * .52), ky = y + knee; return [[x, y, kx, ky], [kx, ky, s * (mw + reach), y + foot]] })),
    feel: b.feel === 'none' ? [] : both(s => { const x = s * hw * .4, e = b.feel === 'long' ? [5, 5, 8, 12] : b.feel === 'short' ? [3, 3, 4.4, 5] : [4.6, 2.6, 5.4, 9]; return [[x, up, x + s * e[0], up - e[1]], [x + s * e[0], up - e[1], x + s * e[2], up - e[3]]] }),
    jaws: b.jaw ? both(s => [[s * hw * .6, hy - hh * .8, s * (hw * .6 + b.jaw * .22), hy - hh - b.jaw * .55], [s * (hw * .6 + b.jaw * .22), hy - hh - b.jaw * .55, s * 1, hy - hh - b.jaw]]) : [],
    spines: Array.from({ length: b.spines }, (_, i) => both(s => [[s * mw * .8, my - mh * .5 + i * mh * .5, s * (mw + 3), my - mh * .5 + i * mh * .5 + 1]])).flat(),
    waist: [0, hy, 0, gy], nodes: b.nodes > 1 ? [my + mh + .9, my + mh + 2.7] : [],
  }
}
/** How bright a point is, and whether it wears the front colour (0) or the back one (1). */
function at(p, x, y, u) {
  const { b } = p, ex = (cx, cy, w, h, k = 2) => (Math.abs((x - cx) / w) ** k + Math.abs((y - cy) / h) ** k) ** (1 / k)
  const [hw, hh, shape] = b.head, [gw, gh, pat] = b.back, dy = (y - p.hy) / hh
  let d = shape === 'square' ? ex(0, p.hy, hw, hh, 4.5) : shape === 'tri' ? ex(0, p.hy, hw * (1 + .32 * dy), hh, 2.4) : ex(0, p.hy, hw, hh, 2.3)
  if (shape === 'heart' && dy > .3 && Math.abs(x) < hw * .24) d = 2
  if (d < 1.04) return [d < .76 ? 0 : 1, 0]
  d = ex(0, p.my, Math.max(b.mid[0], u * .6), b.mid[1], 2.4)
  if (d < 1.04) return [d < .7 ? 0 : 1, 0]
  const gy = (y - p.gy) / gh; d = pat === 'sting' ? ex(0, p.gy, gw * (gy > 0 ? 1 - .75 * gy : 1), gh, 2) : ex(0, p.gy, gw, gh, 2.1)
  if (d < 1.04) return pat === 'ring' ? [d > .62 ? 0 : 3, 1] : pat === 'bands' ? [Math.round((y - p.gy) / u + 40) % 2 ? 3 : 0, 1] : [d < .74 ? 0 : 1, 1]
  if (p.nodes.some(n => Math.hypot(x, y - n) < u * .62)) return [0, 1]
  if (seg(x, y, p.waist) < u * .5) return [1, 0]
  if ([...p.jaws, ...p.spines].some(s => seg(x, y, s) < u * .54)) return [1, 0]
  if ([...p.legs, ...p.feel].some(s => seg(x, y, s) < u * .55)) return [2, 0]
}
/** The lit points alone, for drawing on a canvas: { x, y, l: how bright (0 most), g: back colour }, centred, one apart. */
export function points(name, n = 19) {
  const p = parts(name), m = (n - 1) / 2, lines = [...p.legs, ...p.feel, ...p.jaws], ys = [...lines.flatMap(l => [l[1], l[3]]), p.gy + p.b.back[1], p.hy - p.b.head[1]]
  const lo = Math.min(...ys), hi = Math.max(...ys), u = Math.max(hi - lo, 2 * Math.max(...lines.map(l => Math.abs(l[2])), p.b.head[0])) / (n - 1.2), mid = (lo + hi) / 2, out = []
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const v = at(p, (i - m) * u, (j - m) * u + mid, u); if (v) out.push({ x: i - m, y: j - m, l: v[0], g: v[1] }) }
  return out
}
/** Without ants an agent has a badge: a plain figure in two rings, in the colours it has anyway. */
const RIM = [(x, y) => Math.hypot(x, y), (x, y) => (Math.abs(x) + Math.abs(y)) * .86, (x, y) => Math.max(Math.abs(x), Math.abs(y)) * 1.14, (x, y) => (x ** 4 + y ** 4) ** .25 * 1.08]
const badge = name => { const k = build1(name), rim = RIM[k % 4], core = RIM[(k >>> 3) % 4]; return (x, y) => { const d = rim(x, y), c = core(x, y); return c < .42 ? [c < .28 ? 0 : 1, 1] : d > .66 && d < .97 ? [d < .84 ? 0 : 1, 0] : null } }
const kept = new Map()
/** The panel: `n` points each way. Bright inside the body, less at its rim, least at legs and feelers. */
export function ant(name, n = 19) {
  const id = name + n, plain = globalThis.NOANTS && badge(name)
  if (kept.has(id)) return kept.get(id)
  const p = parts(name), m = (n - 1) / 2, rows = [], off = [], lines = [...p.legs, ...p.feel, ...p.jaws]
  const ys = [...lines.flatMap(l => [l[1], l[3]]), p.gy + p.b.back[1], p.hy - p.b.head[1]], lo = Math.min(...ys), hi = Math.max(...ys), wide = Math.max(...lines.map(l => Math.abs(l[2])), p.b.head[0]), u = Math.max(hi - lo, wide * 2) / (n - 1.2), mid = (lo + hi) / 2
  for (let j = 0; j < n; j++) {
    const lit = {}
    for (let i = 0; i < n; i++) {
      const v = plain ? plain((i - m) / m, (j - m) / m) : at(p, (i - m) * u, (j - m) * u + mid, u)
      v ? (lit[`d${v[0]}${v[1] ? ' g' : ''}`] ||= []).push(`M${i},${j}h0`) : off.push(`M${i},${j}h0`)
    }
    const ks = Object.keys(lit)
    if (ks.length) rows.push(`<g style="--r:${j}">${ks.map(k => `<path class="${k}" d="${lit[k].join('')}"/>`).join('')}</g>`)
  }
  const [a, g] = p.b.hue, out = h`<svg class="antsvg" style="--a:${a};--g:${g}" viewBox="-1 -1 ${n + 1} ${n + 1}" aria-hidden="true">${raw(`${rows.join('')}`)}</svg>`
  kept.set(id, out)
  return out
}
