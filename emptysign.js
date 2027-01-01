// The small picture above the words of an empty place: a wave on a grid, or GitHub's mark as a solid thing made of fine points.
const COLS = 49, ROWS = 19, GAP = 7
const DRAW = {
  wave: { f: (x, y, t) => { const c = 9 + Math.sin(x * .26 + t * 1.3) * 4.6 * Math.sin((x + 1) / 50 * Math.PI), d = Math.abs(y - c); return d < .8 ? 1 : d < 2 ? .28 : 0 } },
}
export const signOf = k => /^hub|repo|git/.test(k) ? 'git' : 'wave'
// GitHub's mark, as thick as a coin. Every point of its face and of its edges, in a space from -1 to 1.
const MARK = 'M8 0c4.420 0 8 3.580 8 8a8.013 8.013 0 0 1-5.450 7.590c-.4.080-.55-.17-.55-.38 0-.27.010-1.130.010-2.200 0-.75-.25-1.230-.54-1.480 1.780-.2 3.650-.88 3.650-3.950 0-.88-.31-1.590-.82-2.150.080-.2.360-1.020-.08-2.120 0 0-.67-.22-2.200.82-.64-.18-1.320-.27-2-.27-.68 0-1.360.090-2 .27-1.530-1.030-2.200-.82-2.200-.82-.44 1.100-.16 1.920-.08 2.120-.51.560-.82 1.280-.82 2.150 0 3.060 1.860 3.750 3.640 3.950-.23.2-.44.550-.51 1.070-.46.210-1.610.550-2.330-.66-.15-.24-.6-.83-1.230-.82-.67.010-.27.380.010.530.340.190.730.9.820 1.130.160.450.680 1.310 2.690.940 0 .670.010 1.300.010 1.490 0 .210-.15.450-.55.380A7.995 7.995 0 0 1 0 8c0-4.420 3.580-8 8-8Z', W3 = 300, H3 = 250, FINE = 78, THICK = .2
let solid1
function solid() {
  if (solid1) return solid1
  const c = document.createElement('canvas'), k = 4; c.width = c.height = FINE * k
  const g = c.getContext('2d', { willReadFrequently: true }); g.scale(FINE * k / 16, FINE * k / 16); g.fill(new Path2D(MARK))
  const d = g.getImageData(0, 0, FINE * k, FINE * k).data, on = (x, y) => x >= 0 && y >= 0 && x < FINE && y < FINE && d[((y * k + 2) * FINE * k + x * k + 2) * 4 + 3] > 127
  const face = [], edge = []
  for (let y = 0; y < FINE; y++) for (let x = 0; x < FINE; x++) if (on(x, y)) {
    const p = [(x + .5) / FINE * 2 - 1, (y + .5) / FINE * 2 - 1]
    face.push(p); if (!on(x - 1, y) || !on(x + 1, y) || !on(x, y - 1) || !on(x, y + 1)) edge.push(p)
  }
  return solid1 = { face, edge }
}
function mark3(g, t, ink) {
  const { face, edge } = solid(), a = Math.sin(t * .55) * .62, b = -.1 + Math.sin(t * .37) * .1, ca = Math.cos(a), sa = Math.sin(a), cb = Math.cos(b), sb = Math.sin(b), R = 108, wave = t * .55 % 2.6 * 2.2 - 2.6
  const at = (x, y, z, r) => { const X = x * ca + z * sa, Z = z * ca - x * sa, Y = y * cb - Z * sb, D = 3.6 / (3.6 - (y * sb + Z * cb)), px = W3 / 2 + X * R * D, py = H3 / 2 + Y * R * D; g.moveTo(px + r * D, py); g.arc(px, py, r * D, 0, 6.3) }
  const all = (fill, al, f) => { g.globalAlpha = al; g.fillStyle = fill; g.beginPath(); f(); g.fill() }
  for (let i = 0; i < 8; i++) all(ink, .16 + i * .05, () => { const z = THICK * (i / 8 * 2 - 1); for (const [x, y] of edge) at(x, y, z, .72) })
  const lit = [], heat = ([x, y]) => { const d = Math.abs(x + y * .5 - wave); return d < .3 ? 1 - d / .3 : 0 }
  all(ink, 1, () => { for (const p of face) { const n = heat(p); if (n > .15) lit.push([p, n]); else at(p[0], p[1], THICK, 1.02) } })
  for (const [lo, c] of [[.15, '#7d3a1c'], [.45, '#c4541d'], [.72, '#f0641e']]) all(c, 1, () => { for (const [p, n] of lit) if (n > lo && n <= (lo === .15 ? .45 : lo === .45 ? .72 : 2)) at(p[0], p[1], THICK, 1.02 + n * .28) })
}
/** The ground below and the sky above it: a few rows of points that rise and fall towards the horizon. They keep away from words and buttons. */
function sea(c, t) {
  const w = c.clientWidth, ht = c.clientHeight, s = Math.min(1.5, devicePixelRatio || 1)
  if (!w || !ht) return
  if (c.width !== Math.round(w * s) || c.height !== Math.round(ht * s)) { c.width = Math.round(w * s); c.height = Math.round(ht * s) }
  const g = c.getContext('2d'), ink = getComputedStyle(c).color, ROW = 22, sets = {}, box = c.nextElementSibling, top = box ? box.offsetTop - 26 : ht * .3, end = box ? box.offsetTop + box.offsetHeight + 30 : ht * .7, half = 300
  g.setTransform(s, 0, 0, s, 0, 0); g.clearRect(0, 0, w, ht)
  for (const up of [1, -1]) for (let r = 0; r < ROW; r++) {
    const z = 1 + (ROW - 1 - r + (t * .3 * up % 1 + 1) % 1) * .13, near = 1 / z, gap = 30 * near * Math.max(1, w / 1500), cols = Math.ceil(w / 2 / gap) + 1
    const base = ht * .5 + up * ht * .56 * near, fade = Math.min(1, Math.max(0, (near - .34) / .5)) * (up > 0 ? 1 : .6)
    if (fade < .02) continue
    for (let i = -cols; i <= cols; i++) {
      const X = i * .13, Z = z * 1.9, v = Math.sin(Math.hypot(X, Z - 3.6) * 3.4 - t * 1.1) * .6 + Math.sin(X * 1.5 + t * .45) * .25 + Math.sin(Z * 2.2 + X * .8 - t * .4) * .25
      const x = w / 2 + i * gap, y = base - v * 17 * near * up
      if (y < -4 || y > ht + 4) continue
      // How far a point is from the words in the middle, and from the tabs at the top.
      const dx = Math.max(0, Math.abs(x - w / 2) - half), dy = Math.max(0, top - y, y - end), clear = Math.min(1, Math.hypot(dx, dy) / 70), high = Math.max(0, v * .5 + .5)
      const q = Math.min(6, Math.round(fade * clear * (y < 84 ? Math.max(0, (Math.abs(x - w / 2) < w / 2 - 230 ? 1 : 0)) : 1) * (.1 + high * high * .55) * 9)), hot = v > .84 && up > 0 && q > 2
      if (q < 1) continue
      const l = sets[hot ? 'h' : q] ||= []; l.push(x, y, (.7 + high * 1.5) * (.45 + near * .75))
    }
  }
  for (const k in sets) { const l = sets[k]; g.globalAlpha = k === 'h' ? .7 : k / 9; g.fillStyle = k === 'h' ? '#f0641e' : ink; g.beginPath(); for (let i = 0; i < l.length; i += 3) { g.moveTo(l[i] + l[i + 2], l[i + 1]); g.arc(l[i], l[i + 1], l[i + 2], 0, 6.3) } g.fill() }
}
// The web: a globe of points that turns, with what is on its way from place to place.
let ball1
const ball = () => ball1 ||= (() => { const l = []; for (let i = 0; i <= 12; i++) { const a = (i / 12 - .5) * Math.PI, n = Math.round(150 * Math.cos(a)) || 1; for (let j = 0; j < n; j++) l.push([Math.cos(a) * Math.cos(j / n * 6.2832), Math.sin(a), Math.cos(a) * Math.sin(j / n * 6.2832)]) } for (let j = 0; j < 12; j++) for (let i = 1; i < 74; i++) { const a = (i / 74 - .5) * Math.PI, b = j / 12 * 6.2832; l.push([Math.cos(a) * Math.cos(b), Math.sin(a), Math.cos(a) * Math.sin(b)]) } return l })()
const WAYS = [[.3, .5, 2.1, -.3], [1.6, -.5, 3.4, .35], [3.0, .25, 4.6, .6], [4.4, -.2, 5.9, .4], [5.4, .7, 7.0, -.1]].map(([a, b, c, d]) => [[Math.cos(b) * Math.cos(a), Math.sin(b), Math.cos(b) * Math.sin(a)], [Math.cos(d) * Math.cos(c), Math.sin(d), Math.cos(d) * Math.sin(c)]])
function globe3(g, t, ink) {
  const a = t * .22, ca = Math.cos(a), sa = Math.sin(a), cb = Math.cos(.38), sb = Math.sin(.38), R = 100, sets = {}
  const at = ([x, y, z], up = 1) => { const X = x * ca + z * sa, Z = z * ca - x * sa; return [W3 / 2 + X * R * up, H3 / 2 + (y * cb - Z * sb) * R * up, y * sb + Z * cb] }
  for (const p of ball()) { const [x, y, z] = at(p), k = z < 0 ? 1 : 2 + Math.min(3, Math.floor(z * 4)); (sets[k] ||= []).push(x, y) }
  const put = (l, r) => { g.beginPath(); for (let i = 0; i < l.length; i += 2) { g.moveTo(l[i] + r, l[i + 1]); g.arc(l[i], l[i + 1], r, 0, 6.3) } g.fill() }
  g.fillStyle = ink
  for (const k in sets) { g.globalAlpha = [0, .1, .4, .58, .76, .92][k]; put(sets[k], k < 2 ? .7 : .75 + k * .09) }
  g.fillStyle = '#f0641e'
  WAYS.forEach(([p, q], i) => {
    const w = Math.acos(Math.max(-1, Math.min(1, p[0] * q[0] + p[1] * q[1] + p[2] * q[2]))), head = (t * .28 + i * .37) % 1.5
    for (let j = 0; j <= 46; j++) {
      const s = j / 46, back = head - s
      if (back < 0 || back > .5) continue
      const m = Math.sin((1 - s) * w) / Math.sin(w), n = Math.sin(s * w) / Math.sin(w), [x, y, z] = at([0, 1, 2].map(e => p[e] * m + q[e] * n), 1 + Math.sin(s * Math.PI) * .22)
      if (z < -.1) continue
      g.globalAlpha = 1 - back / .5; put([x, y], back < .025 ? 2.4 : 1.3)
    }
  })
}
const jobs = new Map()
let run = 0
function draw(c, kind, t) {
  if (kind === 'sea') return sea(c, t)
  const g = c.getContext('2d'), git = kind === 'git' || kind === 'web', w = git ? W3 : COLS * GAP, ht = git ? H3 : ROWS * GAP, k = c.width / w, ink = getComputedStyle(c).color
  g.setTransform(k, 0, 0, k, 0, 0); g.clearRect(0, 0, w, ht)
  if (kind === 'web') return globe3(g, t, ink)
  if (git) return mark3(g, t, ink)
  for (let x = 0; x < COLS; x++) for (let y = 0; y < ROWS; y++) { const v = DRAW.wave.f(x, y, t); if (v) { g.globalAlpha = v; g.fillStyle = ink; g.beginPath(); g.arc((x + .5) * GAP, (y + .5) * GAP, v > .5 ? 2.2 : 1.3, 0, 7); g.fill() } }
}
function step(now) {
  run = 0
  for (const [c, o] of jobs) { if (!c.isConnected) { jobs.delete(c); continue } if (now - o.last > 33) { o.last = now; draw(c, o.kind, now / 1000) } }
  if (jobs.size && localStorage.calm !== '1' && !matchMedia('(prefers-reduced-motion:reduce)').matches) run = requestAnimationFrame(step)
}
export function emptySigns() {
  for (const c of document.querySelectorAll('canvas.vo7')) if (!jobs.has(c)) { const s = Math.max(1.5, Math.min(2, devicePixelRatio || 1)), git = c.dataset.kind === 'git' || c.dataset.kind === 'web'; c.width = (git ? W3 : COLS * GAP) * s; c.height = (git ? H3 : ROWS * GAP) * s; jobs.set(c, { kind: c.dataset.kind, last: 0 }); draw(c, c.dataset.kind, 1.4) }
  for (const c of document.querySelectorAll('canvas.vo8')) if (!jobs.has(c)) { jobs.set(c, { kind: 'sea', last: 0 }); draw(c, 'sea', 1.4) }
  if (jobs.size && !run) run = requestAnimationFrame(step)
}
