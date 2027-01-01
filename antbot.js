// The ant bots, drawn fine: a small scene of shapes on a field of 100 by 100, then read off point by point
// on a panel of 64 by 64. Light comes from the upper left. draw(genus) gives the drawing;
// draw(genus, 32) a plainer one for about 28 to 60 px, and below that it is only the face.
const INK2 = '#221a1c', SKIN = '#ffe2bd'
const rgb = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)), hex = a => '#' + a.map(v => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, '0')).join('')
const mixc = (a, b, t) => { const x = rgb(a), y = rgb(b); return hex(x.map((v, i) => v + (y[i] - v) * t)) }
const TONES = {}, tones = c => TONES[c] ||= [mixc(c, '#fff6de', .62), mixc(c, '#fff0cf', .28), c, mixc(c, '#2c1440', .24), mixc(c, '#23103a', .46)]

// ---- shapes. Each answers a point with a tone from 0 (lightest) to 4 (its dark rim), or nothing.
const U = 100 / 64
const box = (pts, m = 0) => { const x = pts.map(p => p[0]), y = pts.map(p => p[1]); return [Math.min(...x) - m, Math.min(...y) - m, Math.max(...x) + m, Math.max(...y) + m] }
const E = (cx, cy, rx, ry, c, o = {}) => ({ c, o, b: [cx - rx, cy - ry, cx + rx, cy + ry], at(x, y) {
  const k = o.k || 2, dx = (x - cx) / rx, dy = (y - cy) / ry, d = (Math.abs(dx) ** k + Math.abs(dy) ** k) ** (1 / k)
  if (d > 1 || o.top !== undefined && y > o.top || o.under !== undefined && y < o.under) return
  if (o.flat) return 2
  const l = -(dx * .52 + dy * .8), edge = (1 - d) * Math.min(rx, ry)
  if (edge < U * .95 && l < .5 && !o.soft) return 4
  if (o.shine !== 0 && Math.hypot((dx + .42) * 1, (dy + .52) * 1.5) < (o.shine || .2)) return 0
  return l > .5 ? 1 : l < -.48 ? 3 : 2
} })
const near = (x, y, [ax, ay], [bx, by]) => { const dx = bx - ax, dy = by - ay, t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1))); return Math.hypot(x - ax - t * dx, y - ay - t * dy) }
const L = (pts, w, c, o = {}) => ({ c, o, b: box(pts, w / 2), at(x, y) { let d = 99, low = 0; for (let i = 1; i < pts.length; i++) { const e = near(x, y, pts[i - 1], pts[i]); if (e < d) d = e } if (d <= w / 2) return o.tone ?? (w > 4.4 && near(x + .9, y + 1.1, pts[0], pts[1]) > w / 2 - .4 ? 3 : 2) } })
const G = (pts, c, o = {}) => ({ c, o, b: box(pts), at(x, y) {
  let on = false, d = 99
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) { const [ax, ay] = pts[i], [bx, by] = pts[j]; if (ay > y !== by > y && x < (bx - ax) * (y - ay) / (by - ay) + ax) on = !on; d = Math.min(d, near(x, y, pts[i], pts[j])) }
  if (!on) return
  if (o.flat) return 2
  return d < U * .8 ? (o.rim ?? 4) : o.split !== undefined && x > o.split ? 3 : 2
} })
/** A leaf from its stem to its tip, with a rib and veins. */
const leaf = (x0, y0, x1, y1, w, c) => { const n = Math.hypot(x1 - x0, y1 - y0), ux = (x1 - x0) / n, uy = (y1 - y0) / n; return { c, o: {}, at(x, y) { const u = ((x - x0) * ux + (y - y0) * uy) / n, v = (x - x0) * -uy + (y - y0) * ux; if (u < 0 || u > 1) return; const h = w * Math.sin(Math.PI * u ** .8), a = Math.abs(v); if (a > h) return; if (h - a < U * .7) return 4; if (a < 1) return 3; if (((u * n - a * .8) % 8.6 + 8.6) % 8.6 < 1.9) return 3; return v < 0 ? 1 : 2 } } }
const drop = (cx, base, w, h, c, lean = 0) => ({ c, o: {}, at(x, y) { const u = (base - y) / h; if (u < 0 || u > 1) return; const m = cx + lean * u * u * h * .4, r = w * Math.sqrt(Math.sin(Math.PI * Math.min(1, u * .82 + .2))) * (1 - u) ** .55; const a = Math.abs(x - m); if (a > r) return; return r - a < U * .7 && u > .08 ? 3 : 2 } })
const tear = (cx, cy, c) => ({ c, o: {}, at(x, y) { const a = Math.abs(x - cx), b = y - cy; if (Math.hypot(a, b) < 3) return x < cx - .6 && b > -1 ? 1 : 2; return b < 0 && b > -6 && a < (b + 6) * .46 ? 2 : undefined } })
const heart = (cx, cy, s, c) => ({ c, o: {}, at(x, y) { const a = (x - cx) / s, b = -(y - cy) / s, f = (a * a + b * b - 1) ** 3 - a * a * b ** 3; if (f > 0) return; if (Math.hypot(a + .48, b - .5) < .24) return 0; return f > -.13 && (a > 0 || b < 0) ? 4 : a + -b > .55 ? 3 : 2 } })
const ring = (cx, cy, r, w, c, from = -7, to = 7) => ({ c, o: {}, at(x, y) { const a = Math.atan2(y - cy, x - cx); return Math.abs(Math.hypot(x - cx, y - cy) - r) < w / 2 && a > from && a < to ? 2 : undefined } })
const both2 = f => [-1, 1].flatMap(s => f(s, x => 50 + s * x))
const flower = (x, y, r, c, m = '#f8c133') => [...[0, 1, 2, 3, 4].map(i => E(x + Math.sin(i * 1.2566) * r, y - Math.cos(i * 1.2566) * r, r * .82, r * .82, c, { shine: 0 })), E(x, y, r * .62, r * .62, m, { shine: 0 })]
const star = (x, y, r, c) => G([...Array(10)].map((_, i) => { const a = i * Math.PI / 5, q = i % 2 ? r * .45 : r; return [x + Math.sin(a) * q, y - Math.cos(a) * q] }), c, { rim: 2 })

// ---- what they wear and hold. The head reaches from 20 to 62, a hand is at 77, 68.
const Y = '#f7bf2b', R = '#e3203a', GR = '#5cb338', BR = '#8a5a30', SI = '#c9d0da', SKY = '#58b9f2', WH = '#ebeff6'
const WEARS = {
  leaf: () => [L([[24, 24], [17, 29]], 2.6, '#3f8a2a'), leaf(23, 25, 84, 6, 15, GR)],
  flower: () => [leaf(66, 24, 82, 22, 4, GR), ...flower(66, 17, 5.6, '#ff8fb4')],
  wheat: () => [L([[82, 96], [81, 40]], 2.4, '#c08a3c'), ...[0, 1, 2, 3].flatMap(i => [E(77.6, 48 - i * 6, 3, 4.2, Y, { shine: 0 }), E(85, 46 - i * 6, 3, 4.2, Y, { shine: 0 })]), E(81.4, 22, 3, 5, Y, { shine: 0 })],
  roof: () => [G([[50, 2], [79, 27], [21, 27]], '#9c6a38'), ...[...Array(11)].map((_, i) => L([[50 + (i - 5) * .8, 4], [23 + i * 5.4, 28]], 1.5, i % 3 ? '#d39a52' : '#6d4522')), L([[50, 6], [45, 0]], 2, '#6d4522'), L([[50, 6], [56, 1]], 2, '#6d4522'), leaf(57, 22, 66, 12, 3.6, GR)],
  butterfly: () => [E(40, 9, 9, 8, SKY), E(60, 9, 9, 8, SKY), E(42.5, 18, 6, 5, '#3f8fe6'), E(57.5, 18, 6, 5, '#3f8fe6'), E(38, 8, 2.8, 2.8, WH, { flat: 1 }), E(62, 8, 2.8, 2.8, WH, { flat: 1 }), L([[50, 6], [50, 22]], 3, INK2), L([[50, 6], [46, 0]], 1.6, INK2), L([[50, 6], [54, 0]], 1.6, INK2)],
  helmet: (a, z) => [E(50, 30, 29, 22, mixc(a, '#5d7a3a', .75), { top: 27 }), L([[20, 28], [80, 28]], 4.6, mixc(a, '#4a642e', .8), { tone: 3 }), star(50, 18, 6.5, Y)],
  sprout: () => [L([[50, 24], [50, 14]], 2.6, '#3f8a2a'), leaf(50, 15, 29, 5, 7, GR), leaf(50, 15, 72, 4, 7.5, '#7cc944')],
  scarf: () => [E(50, 63, 17, 4.6, WH, { shine: 0, soft: 1 }), G([[58, 63], [66, 63], [68, 80], [60, 81]], WH, { rim: 3 }), L([[60, 77], [68, 76]], 1.6, SKY)],
  needle: () => [L([[70, 80], [90, 46]], 3, '#93a0b3'), L([[73, 74], [87, 50]], 1.3, WH), L([[88.6, 49], [94, 55], [94, 62], [88, 68], [88, 75], [94, 80], [92, 87]], 1.9, R)],
  coconut: () => [E(50, 27, 28, 22, '#7b4d2a', { top: 25 }), ...[33, 41, 58, 66].map((x, i) => L([[x, 12 + i % 2 * 3], [x - 3, 22]], 1.4, '#a8753f')), E(46, 13, 1.9, 2.3, INK2, { flat: 1 }), E(54, 13, 1.9, 2.3, INK2, { flat: 1 }), E(50, 18, 1.9, 2.3, INK2, { flat: 1 }), L([[21, 26], [79, 26]], 4.4, WH, { tone: 2 }), L([[21, 28.6], [79, 28.6]], 1.4, '#cfd6e0')],
  lamp: () => [L([[25, 28], [50, 23], [75, 28]], 4, '#2b2f3c'), E(50, 20, 8.4, 8.4, SI), E(50, 20, 5.4, 5.4, '#ffe88a', { shine: .34 }), ...[-1, 0, 1].map(i => L([[50 + i * 9, 9 - (i ? 0 : 2)], [50 + i * 13, 4 - (i ? 0 : 3)]], 1.8, Y))],
  goggles: a => [E(50, 34, 30, 22, mixc(a, '#6b3a1c', .7), { top: 28 }), L([[21, 29], [79, 29]], 3.4, '#4a2a18'), ...both2((s, X) => [E(X(11), 22, 10, 7.6, SI), E(X(11), 22, 7, 5, SKY, { shine: .36 })]), L([[47, 22], [53, 22]], 3, SI)],
  umbrella: () => [{ c: Y, o: {}, at: (x, y) => { const d = ((x - 50) / 43) ** 2 + ((y - 27) / 23) ** 2, low = 23 + 3.6 * Math.abs(Math.sin((x - 7) / 86 * Math.PI * 5)), k = (x - 50) / (y - 2), rib = [-2.05, -.62, .62, 2.05].some(v => Math.abs(k - v) < (Math.abs(v) > 1 ? .13 : .075)); if (d > 1 || y > low) return; if (low - y < U || d > .955 && y > 6) return 4; if (rib) return 3; return k < -.62 && k > -2.05 ? 1 : Math.abs(k) < .62 ? 2 : k > 2.05 ? 3 : k < -2.05 ? 2 : 1 } }, E(50, 3, 2.2, 2.8, R, { flat: 1 }), ...[[8, 40], [92, 44], [90, 26], [10, 58]].map(([x, y]) => tear(x, y, SKY))],
  hardhat: () => [E(50, 28, 28, 22, Y, { top: 24 }), L([[50, 6], [50, 24]], 6, '#ffd75e', { tone: 1 }), L([[41, 9], [38, 24]], 1.6, '#d9921a'), L([[59, 9], [62, 24]], 1.6, '#d9921a'), L([[17, 26], [83, 26]], 5, Y, { tone: 3 }), L([[18, 25], [82, 25]], 2, Y)],
  hammer: () => [L([[80, 88], [80, 56]], 4, '#b97c40'), G([[73, 47], [87, 47], [87, 57], [73, 57]], SI), G([[87, 49], [97, 51], [97, 53.4], [87, 55]], '#a9b3c2')],
  flame: () => [drop(50, 29, 20, 31, '#ee3f22'), drop(36, 28, 8, 19, '#ee3f22', -.6), drop(65, 28, 8, 21, '#ee3f22', .6), drop(50, 29, 14, 22, '#ff8a24'), drop(50, 29, 8, 14, '#ffd23f')],
  heart: () => [L([[50, 24], [50, 18]], 2.4, '#4a4e5c'), heart(50, 13.4, 10.4, '#f0304e')],
  crown: () => [G([[28, 26], [25, 6], [38, 16], [50, 2], [62, 16], [75, 6], [72, 26]], Y, { split: 58 }), L([[28, 24], [72, 24]], 3, '#d9921a'), ...[[25, 6], [50, 2.6], [75, 6]].map(([x, y]) => E(x, y, 2.7, 2.7, '#ffe38a', { flat: 1 })), E(50, 18, 3.4, 4, R, { shine: .3 }), E(37, 20, 2.2, 2.6, SKY, { flat: 1 }), E(63, 20, 2.2, 2.6, GR, { flat: 1 })],
  bolt: () => [G([[56, 0], [40, 14], [48, 15], [43, 27], [62, 11], [53, 10]], Y, { rim: 3 })],
  band: () => [L([[24, 32], [36, 27.4], [50, 26], [64, 27.4], [76, 32]], 4.8, R, { tone: 2 }), G([[24, 30], [6, 24], [9, 33]], R, { rim: 3 }), G([[24, 32], [8, 42], [17, 43]], R, { rim: 3 })],
  foil: () => [L([[80, 68], [90, 12]], 3, '#a3b2c8'), E(79.4, 69, 6, 3.6, Y), L([[78, 72], [77, 80]], 3.4, '#6b3a1c')],
  waves: () => [ring(50, 23, 19.5, 3, SKY, -2.42, -.72), ring(50, 23, 12.4, 3, SKY, -2.42, -.72), E(50, 19, 3.6, 3.6, '#2f8be0', { shine: .4 })],
  shield: () => [G([[58, 62], [78, 57], [97, 62], [96, 80], [78, 97], [60, 80]], SI, { split: 78 }), G([[64, 67], [78, 63], [91, 67], [90, 78], [78, 90], [66, 78]], '#5c7fd0', { split: 78, rim: 3 }), star(78, 75, 7, Y)],
  cap: () => [G([[28, 27], [31, 9], [50, 5], [69, 9], [72, 27]], WH, { rim: 3 }), L([[29, 25], [71, 25]], 2.6, '#cfd9e6'), G([[47, 10], [53, 10], [53, 14], [57, 14], [57, 19], [53, 19], [53, 23], [47, 23], [47, 19], [43, 19], [43, 14], [47, 14]], '#35a852', { flat: 1 })],
  flask: () => [G([[77, 54], [85, 54], [85, 63], [92, 78], [70, 78], [77, 63]], '#dff1f7', { rim: 3 }), G([[76, 68], [86, 68], [90.4, 76.6], [71.6, 76.6]], '#41c08c', { flat: 1 }), L([[76, 54], [86, 54]], 3, BR), E(80, 72, 1.3, 1.3, WH, { flat: 1 }), E(84, 74, 1.1, 1.1, WH, { flat: 1 })],
  crest: a => [...[[28, 21, 8, 10], [38.6, 15, 9, 13], [50, 13, 10, 15], [61.4, 15, 9, 13], [72, 21, 8, 10]].map(([x, y, w, h]) => G([[x - w * .7, y + 3], [x + (x - 50) * .16, y - h + 2], [x + w * .7, y + 3]], Y, { split: x }))],
  gloves: () => both2((s, X) => [E(X(33), 69, 11, 10, R, { shine: .24 }), E(X(24.6), 72, 5, 5.6, R, { shine: 0 }), L([[X(24), 78], [X(32), 80]], 4.4, WH, { tone: 2 })]),
  bundle: () => [L([[70, 92], [86, 28]], 3, BR), E(86, 27, 11, 10, R), ...[[81, 23], [89, 22], [85, 29], [92, 30], [79, 31]].map(([x, y]) => E(x, y, 1.6, 1.6, WH, { flat: 1 })), G([[82, 18], [78, 10], [86, 15], [94, 10], [90, 18]], R, { rim: 3 })],
  ball: () => [E(84, 87, 11, 11, WH, { shine: 0 }), { c: INK2, o: { flat: 1 }, at: (x, y) => { const a = x - 84, b = y - 87, d = Math.hypot(a, b); if (d > 10.4) return; const t = Math.atan2(a, -b), near5 = Math.abs(((t / 1.2566 + 100.5) % 1) - .5); return d < 3.8 - near5 * 1.2 || d > 7.8 && near5 < .24 ? 2 : undefined } }],
  mushroom: () => [G([[83, 97], [84, 80], [91, 80], [93, 97]], '#fff0d8', { rim: 3 }), E(87, 80, 12, 13, R, { top: 82 }), ...[[82, 74], [90, 71], [93, 78], [86, 79]].map(([x, y]) => E(x, y, 2, 1.8, WH, { flat: 1 }))],
  nightcap: (a, z) => [G([[24, 27], [32, 12], [48, 3], [66, 4], [84, 20], [80, 24], [70, 16], [74, 27]], z, { split: 64 }), L([[36, 14], [44, 26]], 2.4, Y), L([[52, 6], [62, 26]], 2.4, Y), L([[22, 27], [76, 27]], 5.6, WH, { tone: 2 }), E(83, 25, 5.6, 5.6, WH, { shine: 0 }), { c: Y, o: {}, at: (x, y) => { const d = Math.hypot(x - 12, y - 14); return d < 8 && Math.hypot(x - 16, y - 11.4) > 6.8 ? (d > 7 ? 3 : 2) : undefined } }, star(24, 6, 2.8, Y)],
  sun: () => [E(85, 13, 7.4, 7.4, Y), ...[...Array(8)].map((_, i) => L([[85 + Math.cos(i * .785) * 9.8, 13 + Math.sin(i * .785) * 9.8], [85 + Math.cos(i * .785) * 13, 13 + Math.sin(i * .785) * 13]], 1.9, '#f08a24'))],
  feather: () => [E(50, 26, 24, 19, GR, { top: 22 }), G([[14, 27], [27, 21], [73, 21], [88, 26], [70, 29], [30, 30]], '#478f2c'), L([[27, 21.4], [73, 21.4]], 3, '#7a4a24'), leaf(66, 21, 86, 0, 5.4, R)],
  dipper: () => [L([[80, 86], [80, 62]], 2.6, BR), E(80, 54, 6, 8, '#c98a3a', { shine: 0 }), ...[49, 54, 59].map(y => L([[75, y], [85, y]], 1.6, '#8a5a30')), drop(80, 74, 2.6, 7, Y)],
  acorn: () => [E(50, 77, 8.6, 9.6, '#d08a3e'), E(50, 71, 10, 5.4, '#7a4a24', { shine: 0 }), L([[50, 67], [52, 63]], 2, '#7a4a24')],
  lens: () => [L([[80, 72], [77, 88]], 3.6, BR), ring(82, 60, 9.4, 3.2, '#4a4e5c'), E(82, 60, 7.8, 7.8, '#cfeefc', { shine: .3, soft: 1 })],
  plaster: () => [L([[62, 27], [72, 33]], 5.4, '#ffd3a8'), L([[66, 29], [68, 31]], 3, '#f0ab74')],
}
// front colour, back colour, build
const FINE = {
  atta: ['#e4552d', '#f7a154', { on: ['leaf'], mouth: 'open' }], lasius: ['#3373ea', '#62bdf3', { on: ['flower'] }], messor: ['#c07d1e', '#f3b63c', { on: ['wheat'], hand: 1, mouth: 'open' }],
  formica: ['#df3259', '#f58aa0', { on: ['roof'] }], myrmica: ['#d5488f', '#f7a4cb', { on: ['butterfly'], mouth: 'open' }], eciton: ['#7d4ce2', '#b69cf8', { on: ['helmet'], jaw: 1, mouth: 'line' }],
  pheidole: ['#159c91', '#58d2c1', { head: 'huge', front: ['acorn'], on: ['plaster'], jaw: 1, mouth: 'open' }], oecophylla: ['#33a04d', '#aed544', { on: ['sprout', 'needle'], body: ['scarf'], hand: 1 }],
  tapinoma: ['#6a7d96', '#b0c1d4', { on: ['coconut'], mouth: '' }], ponera: ['#4055c4', '#8b9af5', { on: ['lamp'], soil: 1, mouth: 'line' }], dorylus: ['#b23030', '#ef7a70', { on: ['goggles'], eyes: 'shut' }],
  cataulacus: ['#626775', '#a0a6b5', { on: ['umbrella'], mouth: '' }], camponotus: ['#3c404c', '#dda24c', { on: ['hardhat', 'hammer'], hand: 1 }], solenopsis: ['#ef5a2a', '#9a3822', { on: ['flame'], eyes: 'keen', mouth: 'open' }],
  crematogaster: ['#bd6c32', '#5a5f70', { on: ['heart'], mouth: 'open' }], polyrhachis: ['#434755', '#e6b62c', { on: ['crown'], spines: 1, mouth: '' }], myrmecia: ['#ea6d32', '#474b58', { eyes: 'side', jaw: 1, on: ['lens'], hand: 1, mouth: 'line' }],
  odontomachus: ['#a04a24', '#e08048', { on: ['bolt'], jaw: 2, eyes: 'keen', noarms: 1 }], harpegnathos: ['#f0a92f', '#ad5522', { on: ['band', 'foil'], hand: 1, eyes: 'keen' }], pogonomyrmex: ['#cf4d30', '#f2966e', { on: ['waves'], mouth: 'open' }],
  cephalotes: ['#464b58', '#b0b8c6', { head: 'flat', on: ['shield'], mouth: 'line' }], acromyrmex: ['#ad672e', '#e5ab6c', { on: ['cap', 'flask'], hand: 1 }], dinoponera: ['#3650ac', '#7b94e4', { on: ['crest'], head: 'huge', mouth: 'fang' }],
  paraponera: ['#87384f', '#cc7188', { on: ['gloves', 'plaster'], eyes: 'keen', mouth: 'line', noarms: 1 }], dolichoderus: ['#9c3893', '#f4c83a', { on: ['bundle'], hand: 1 }], linepithema: ['#a98362', '#8fd0f5', { on: ['ball'], shirt: 1, mouth: 'open' }],
  gigantiops: ['#1b956f', '#f2d163', { eyes: 'huge', mouth: 'small' }], strumigenys: ['#e29a28', '#fad98a', { head: 'small', jaw: 1, on: ['mushroom'] }], neivamyrmex: ['#bf2c70', '#8250c0', { on: ['nightcap'], eyes: 'shut', mouth: 'small' }],
  cataglyphis: ['#8c9bb1', '#dfbc60', { eyes: 'shades', on: ['sun'], mouth: 'smirk' }], myrmecocystus: ['#a05e16', '#fbb91c', { head: 'small', jar: 1, on: ['dipper'], hand: 1, mouth: 'open' }], daceton: ['#d2a21a', '#7f9e30', { on: ['feather'] }],
}
const FREE = [['#1c8bc4', '#74ccec'], ['#c4531c', '#f5b070'], ['#55891a', '#a8d650'], ['#9040d8', '#d3a5fb'], ['#b52c6c', '#ff9cbc'], ['#0f8780', '#fbbd3c'], ['#4557b8', '#ff8c70']]
const seed2 = s => { let x = 2166136261; for (const c of s) x = Math.imul(x ^ c.codePointAt(0), 16777619) >>> 0; return () => { x = Math.imul(x ^ x >>> 13, 1540483477) >>> 0; return x / 4294967296 } }
export function look(full) {
  const k = full.toLowerCase().replace(/ \d+$/, '')
  if (Object.hasOwn(FINE, k)) return FINE[k]
  const r = seed2(k), of = l => l[Math.floor(r() * l.length)]
  const l = [...of(FREE), { on: of([['flower'], ['sprout'], ['plaster'], ['band'], ['waves'], [], [], ['cap'], ['hardhat']]), head: of(['', '', 'huge', 'small']), eyes: of(['', '', 'side', 'keen']), mouth: of(['', 'open', '', 'line', 'small']) }]
  if (l[2].head === 'small') l[2].eyes = ''
  return l
}

export function scene(full, n = 64) {
  const [a, z, b] = look(full), s = [], add = (...l) => s.push(...l.flat()), wear = n => WEARS[n](a, z)
  const H = { huge: [50, 38, 32, 24], small: [50, 45, 22, 17.5], flat: [50, 43, 38, 17] }[b.head] || [50, 41, 27.5, 21], [hx, hy, hw, hh] = H, F = { huge: [23.5, 14], small: [16.5, 11.5], flat: [29, 11] }[b.head] || [20.5, 13.4]
  const leg = mixc(a, '#23103a', .16), top = hy - hh
  // hind legs, back end, middle
  add(both2((q, X) => [L([[X(10), 78], [X(21), 85], [X(20), 95]], 4, leg), E(X(21.4), 96, 4.6, 2.8, leg, { shine: 0 }), L([[X(8), 71], [X(23), 73], [X(29), 82]], 3.8, leg), E(X(29.6), 83, 3, 3, leg, { shine: 0 })]))
  if (b.jar) add(E(50, 79, 28, 20, '#f2a91c', { shine: 0 }), E(50, 79, 25.6, 17.8, '#ffeeb8', { flat: 1 }), { c: '#f7a81a', o: {}, at: (x, y) => { const d = ((x - 50) / 25.6) ** 2 + ((y - 79) / 17.8) ** 2, t = 74.5 + Math.sin(x * .3) * 1.5; return d < 1 && y > t ? (y - t < 2 ? 1 : x + y * 1.2 > 164 ? 3 : 2) : undefined } }, E(33.6, 78, 2.6, 6, '#fff9e2', { flat: 1 }), E(37, 87.4, 1.8, 1.8, '#fff9e2', { flat: 1 }), E(58, 84, 1.7, 1.7, '#ffd778', { flat: 1 }), E(63, 90, 1.3, 1.3, '#ffd778', { flat: 1 }))
  else {
    add(E(50, 82, 19, 15.6, z, { shine: .18 }))
    const band = (y, c) => ({ c, o: {}, at: (x, v) => { const d = ((x - 50) / 17.2) ** 2 + ((v - 82) / 14) ** 2; return d < 1 && Math.abs(v - y - ((x - 50) / 17) ** 2 * -3.4) < 1.25 ? (x > 58 ? 3 : 2) : undefined } })
    if (b.shirt) add([73, 82, 91].map(y => ({ c: WH, o: {}, at: (x, v) => ((x - 50) / 17.4) ** 2 + ((v - 82) / 14.2) ** 2 < 1 && Math.abs(v - y) < 2.3 ? 2 : undefined })))
    else add(band(80, mixc(z, '#2c1440', .2)), band(87, mixc(z, '#2c1440', .2)), band(93.4, mixc(z, '#2c1440', .2)))
  }
  add(E(50, 66, 11.6, 8.6, a, { shine: 0 }))
  if (b.spines) add(both2((q, X) => [G([[X(8), 62], [X(24), 55], [X(10), 68]], z, { rim: 3 }), G([[X(8), 68], [X(24), 67], [X(9), 73]], z, { rim: 3 })]))
  for (const n of b.body || []) add(wear(n))
  // feelers in segments
  const fx = b.head === 'flat' ? 24 : b.head === 'huge' ? 17 : 14
  const feel = both2((q, X) => [L([[X(fx), top + 4], [X(fx + 6), top - 7 < 9 ? 9 : top - 7]], 3, a, { tone: 3 }), L([[X(fx + 6), top - 7 < 9 ? 9 : top - 7], [X(fx + 16), top - 12 < 5 ? 5 : top - 12]], 2.8, a, { tone: 2 }), E(X(fx + 6), top - 7 < 9 ? 9 : top - 7, 2, 2, a, { flat: 1 }), E(X(fx + 17), top - 12 < 5 ? 5 : top - 12, 3.9, 3.7, mixc(a, '#fff0cf', .16), { shine: .42, soft: 1 })])
  add(feel)
  // jaws sit under the chin
  const low = hy + hh, J = '#4b2a22'
  if (b.jaw > 1) add(both2((q, X) => [L([[X(10), low - 3], [X(24), low + 1], [X(30), low + 9], [X(24), low + 15], [X(17), low + 13]], 4.4, J), ...[[27.4, 6], [25, 12]].map(([x, y]) => L([[X(x), low + y], [X(x - 5), low + y - .5]], 1.8, J))]))
  add(E(hx, hy, hw, hh, a, { k: 2.35, shine: .15 }))
  // the face, shaded under the brow
  const fy = hy + (b.head === 'flat' ? 2.4 : 4), [fw, fh] = F
  add({ c: SKIN, o: {}, at: (x, y) => { const d = (Math.abs((x - 50) / fw) ** 2.7 + Math.abs((y - fy) / fh) ** 2.7) ** (1 / 2.7); return d < 1 ? (Math.abs((x - 50) / fw) ** 2.7 + Math.abs((y - fy - 2.6) / fh) ** 2.7 > 1 && y < fy ? 5 : 2) : undefined } })
  // eyes sit exactly on the points, so that both come out the same
  const u = 100 / n, on = v => (Math.round(v / u - .5) + .5) * u, ex = on(b.head === 'huge' ? 12 : b.head === 'small' ? 7.6 : b.head === 'flat' ? 14 : 9.8), ey = on(fy + .2), K = (o = {}) => ({ flat: 1, eye: 1, ey, k: 2.6, ...o })
  const lid = (x, y, w, up) => L([[x - w, y], [x - w * .4, y + up], [x + w * .4, y + up], [x + w, y]], 2.2, INK2, { tone: 2 })
  if (b.eyes === 'shut') add(both2((q, X) => [lid(X(ex), ey + .6, 4.8, 2.6), L([[X(ex + 4.6), ey + 1], [X(ex + 7), ey - .6]], 1.4, INK2)]))
  else if (b.eyes === 'shades') add(L([[29, ey - 5], [71, ey - 5]], 3, INK2), both2((q, X) => [E(X(10.4), ey - 1.2, 8.8, 6.6, '#2a2430', { k: 3, flat: 1 }), L([[X(10.4) - 5, ey + 1], [X(10.4) - 1, ey - 5]], 1.8, '#8fa6c8'), L([[X(10.4) - 1, ey + 2], [X(10.4) + 2.6, ey - 4]], 1.3, '#5c6a88')]))
  else {
    const big = b.eyes === 'huge', rx = big ? 8.4 : 5.5, ry = big ? 9.4 : 6.9, sx = b.eyes === 'side' ? u : 0
    add(both2((q, X) => { const x = X(big ? on(10.6) : ex); return [
      ...(sx || big ? [E(x, ey, rx + 1.6, ry + 1, INK2, K({ k: big ? 2.1 : 2.5 })), E(x, ey, rx, big ? ry - .5 : ry - .6, '#ffffff', K({ k: big ? 2.1 : 2.5 }))] : []),
      E(x + sx, ey, big ? 6.4 : rx - sx * .5, big ? 7.4 : ry - (sx ? 1.2 : 0), INK2, K()), ...(n < 48 && !big ? [] : [E(x + sx, ey + ry * .5, rx * .62, ry * .34, mixc(a, '#3a2030', .3), K({ k: 2 }))]),
      ...(n < 48 ? [E(x + sx - u, ey - u, u * .6, u * .6, '#ffffff', K())] : [E(x + sx - u * (big ? 1 : .5), ey - u * (big ? 2 : 1.5), big ? 2.5 : 1.5, big ? 2.7 : 1.5, '#ffffff', K()), E(x + sx + u, ey + u * 2, 1, 1, '#ffffff', K())])] }))
    if (b.eyes === 'keen') add(both2((q, X) => [L([[X(ex - 5), ey - 6], [X(ex + 5), ey - 9]], 2.4, mixc(a, '#23103a', .45))]))
  }
  if (b.eyes !== 'shades') add(both2((q, X) => [E(X(b.eyes === 'huge' ? 19 : ex + (b.head === 'small' ? 5 : 6.4)), ey + (b.eyes === 'huge' ? 9 : 6.8), 3.2, 1.9, '#ff9c92', { flat: 1 })]))
  const my = ey + (b.eyes === 'huge' ? 9.4 : 6)
  add({ open: [E(50, my - .4, 4.5, 5, '#8c2433', { flat: 1, under: my - .6 }), E(50, my + 3.2, 2.5, 1.5, '#ff8a86', { flat: 1 })], line: [L([[47, my + .8], [53, my + .8]], 1.5, '#8c4a3c')], small: [E(50, my + 1, 1.5, 1.4, '#8c4a3c', { flat: 1 })], smirk: [L([[46.6, my + 1.4], [51, my + 1.6], [54, my - .6]], 1.6, '#8c4a3c')], fang: [L([[45, my], [47.6, my + 1.4], [52.4, my + 1.4], [55, my]], 1.6, '#8c4a3c'), G([[46.6, my + 1], [50, my + 1], [48.3, my + 5]], '#ffffff', { flat: 1 })] }[b.mouth] || [L([[45.8, my - .4], [48, my + 1.8], [52, my + 1.8], [54.2, my - .4]], 1.7, '#8c4a3c')])
  // arms in front, with what they hold
  for (const n of b.front || []) add(wear(n))
  const hold = (b.on || []).filter(n => ['wheat', 'needle', 'hammer', 'foil', 'flask', 'bundle', 'dipper', 'lens', 'shield', 'gloves'].includes(n)), hats = (b.on || []).filter(n => !hold.includes(n))
  for (const n of hats) add(wear(n))
  if (b.soil) add({ c: '#8a5c38', o: {}, at: (x, y) => { const t = 74 + ((x - 50) / 47) ** 2 * 22 + Math.sin(x * .55) * 1.1; return y < t || Math.abs(x - 50) > 48 ? undefined : y - t < 2.2 ? 1 : Math.sin(x * 1.7) + Math.cos(y * 2.3 + x * .6) > 1.25 ? 3 : y > 92 ? 3 : 2 } }, E(26, 88, 4, 2.8, '#b9a48c'), E(70, 91, 5, 3.2, '#a8927a'), E(58, 82, 2.4, 1.8, '#c9b59c', { shine: 0 }), leaf(82, 88, 90, 72, 3, GR), leaf(82, 88, 77, 74, 2.8, '#7cc944'), both2((q, X) => [E(X(15), 74.4, 4.4, 3.4, leg)]))
  for (const n of hold) add(wear(n))
  if (!b.soil && !b.noarms) add(both2((q, X) => q > 0 && b.hand ? [L([[X(9), 65], [X(19), 70], [X(28), 68]], 4, leg), E(X(29.4), 68, 4, 3.8, a, { shine: 0 })] : b.front ? [L([[X(9), 65], [X(17), 71], [X(10), 76]], 4, leg), E(X(9), 76, 3.4, 3.2, a, { shine: 0 })] : [L([[X(9), 65], [X(20), 67], [X(25), 61]], 4, leg), E(X(25.6), 60, 3.7, 3.5, a, { shine: 0 })]))
  if (b.jaw === 1) add(both2((q, X) => [L([[X(12), low - 4], [X(12.6), low + 1.6], [X(8.6), low + 5], [X(4), low + 5.4]], 3.2, J, { tone: 2 })]))
  return s
}
/** The points as rows of [colour, is it part of a blinking eye]. */
export function panel(full, n = 64) {
  const s = scene(full, n), out = []
  for (let j = 0; j < n; j++) { const row = []; for (let i = 0; i < n; i++) { const x = (i + .5) * 100 / n, y = (j + .5) * 100 / n; let c, e
    for (let k = s.length - 1; k >= 0; k--) { const b = s[k].b; if (b && (x < b[0] || x > b[2] || y < b[1] || y > b[3])) continue; const t = s[k].at(x, y); if (t === undefined) continue; if (s[k].o.off) { c = undefined; break } c = t === 5 ? '#f3c796' : s[k].o.flat ? s[k].c : tones(s[k].c)[t]; e = s[k].o.eye && (Math.abs(y - s[k].o.ey) > 60 / n || s[k].c === '#ffffff'); break }
    row.push(c && [c, e]) } out.push(row) }
  return out
}
/** `solid` closes the gaps between the points: for sizes where a point is only a pixel or two. */
export function draw(full, n = 64, solid) {
  if (n < 28) return face(full)
  const p = panel(full, n), [a, z] = look(full), g = []
  for (let j = 0; j < n; j += 4) { const by = {}; for (let v = j; v < Math.min(n, j + 4); v++) p[v].forEach((q, i) => { if (q) (by[(q[1] ? 'e' : '') + q[0]] ||= []).push(`M${i},${v}h0`) }); const ks = Object.keys(by); if (ks.length) g.push(`<g style="--r:${j / 3.4 | 0}">${ks.map(k => `<path ${k[0] === 'e' ? 'class="e" ' : ''}style="stroke:${k.replace(/^e/, '')}${solid ? ';stroke-width:1.04' : ''}" d="${by[k].join('')}"/>`).join('')}</g>`) }
  return `<svg class="antsvg" style="--a:${a};--g:${z}${solid ? ';stroke-linecap:square' : ''}" viewBox="-1 -1 ${n + 1} ${n + 1}" aria-hidden="true">${g.join('')}</svg>`
}

const FACE = ['x.........x', '.x.......x.', '..xxxxxxx..', '.xxxxxxxxx.', 'xxxxxxxxxxx', 'xxwwwwwwwxx', 'xwwkwwwkwwx', 'xwwkwwwkwwx', 'xxwwwwwwwxx', '.xxxxxxxxx.', '...zzzzz...']
/** Only the face, 11 points each way and without gaps, for places under about 28 px. */
export function face(full) {
  const [a, z] = look(full), C = { x: a, z, w: SKIN, k: INK2 }
  return `<svg class="antsvg" style="--a:${a};--g:${z};stroke-linecap:square" viewBox="-1 -1 12 12" aria-hidden="true">${FACE.map((r, j) => { const by = {}; [...r].forEach((c, i) => c !== '.' && (by[c] ||= []).push(`M${i},${j}h0`)); return `<g style="--r:${j}">${Object.entries(by).map(([c, d]) => `<path style="stroke:${C[c]};stroke-width:1.02" d="${d.join('')}"/>`).join('')}</g>` }).join('')}</svg>`
}
