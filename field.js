// The ground of the first page: one strict grid of points. Each point's size says how strong the scent is there.
// The scent lies in branching trails that shift slowly, the way a colony's paths do. They pass around the box in the middle.
// The pointer warms the points under it, and every key you press sends a small wave out from the box.
const GAP = 10.5, MOST = 2.5, calm = matchMedia('(prefers-reduced-motion:reduce)'), dark = matchMedia('(prefers-color-scheme:dark)')
const P = new Uint8Array(512); { let s = 7; const p = [...Array(256).keys()]; for (let i = 255; i; i--) { s = s * 16807 % 2147483647; const j = s % (i + 1);[p[i], p[j]] = [p[j], p[i]] } for (let i = 0; i < 512; i++) P[i] = p[i & 255] }
const G = [[1, 1], [-1, 1], [1, -1], [-1, -1], [1.41, 0], [-1.41, 0], [0, 1.41], [0, -1.41]], ease = t => t * t * t * (t * (t * 6 - 15) + 10)
/** Smooth noise between about -1 and 1. The third number moves it: two sheets, one fading into the next. */
function flat(x, y, z) {
  const X = Math.floor(x), Y = Math.floor(y), a = x - X, b = y - Y, u = ease(a), v = ease(b)
  const g = (i, j) => { const q = G[P[P[X + i & 255] + (Y + j & 255) + z & 511] & 7]; return q[0] * (a - i) + q[1] * (b - j) }
  const l = g(0, 0) + (g(1, 0) - g(0, 0)) * u, m = g(0, 1) + (g(1, 1) - g(0, 1)) * u
  return l + (m - l) * v
}
const noise = (x, y, t) => { const z = Math.floor(t), k = ease(t - z), A = flat(x, y, z * 37 & 255), B = flat(x, y, (z + 1) * 37 & 255); return (A * (1 - k) + B * k) / Math.hypot(1 - k, k) }

let turn = 0, base = null, cv, g, W = 0, H = 0, raf = 0, last = 0, ink = '', pts = [], heat, hole, waves = [], mx = -999, my = -999, born = 0
function size() {
  const r = cv.getBoundingClientRect(), k = Math.min(2, devicePixelRatio || 1), w = Math.round(r.width), h = Math.round(r.height)
  const night = (document.documentElement.dataset.theme || (dark.matches ? 'dark' : 'light')) === 'dark'
  ink = night ? '#c9cbd3' : '#17171a'
  const b = document.querySelector('#newbox,.hole')?.getBoundingClientRect(), t = document.querySelector('.hb2')?.getBoundingClientRect()
  hole = b ? [b.left - r.left, (t?.top ?? b.top) - r.top, b.right - r.left, b.bottom - r.top + 46] : null
  if (w === W && h === H && cv.width === Math.round(w * k)) return
  W = w; H = h; cv.width = Math.round(w * k); cv.height = Math.round(h * k); g.setTransform(k, 0, 0, k, 0, 0)
  pts = []; const ox = (w % GAP + GAP) / 2, oy = (h % GAP + GAP) / 2
  for (let y = oy; y < h; y += GAP) for (let x = ox; x < w; x += GAP) pts.push(x, y)
  heat = new Float32Array(pts.length / 2); base = new Float32Array(pts.length / 2); turn = 0
}
/** How strong the scent is at a point: broad trails, and finer ones that branch from them. */
function scent(x, y, t) {
  const a = x / 300, b = y / 300, wx = noise(a * .8 + 9, b * .8, t) * .9, wy = noise(a * .8, b * .8 + 17, t) * .9
  const one = 1 - Math.abs(noise(a + wx, b + wy, t + 3)) * 2.3, two = 1 - Math.abs(noise(a * 2.1 + wy, b * 2.1 + wx, t + 40)) * 2.8
  return Math.max(0, one) ** 2.6 + Math.max(0, two) ** 4 * .5 * Math.max(0, one + .6)
}
function draw(now) {
  const t = now / 14000, by = Array.from({ length: 12 }, () => []), up = Math.min(1, (now - born) / 900)
  // It changes slowly, so a quarter of the points at a time is enough.
  for (let n = turn ? turn & 3 : 0, by1 = turn ? 4 : 1; n < base.length; n += by1) base[n] = scent(pts[n * 2], pts[n * 2 + 1], t)
  turn++
  waves = waves.filter(w => now - w < 1500)
  for (let i = 0, n = 0; i < pts.length; i += 2, n++) {
    const x = pts[i], y = pts[i + 1]
    let v = base[n]
    const d = hole ? Math.hypot(Math.max(hole[0] - x, 0, x - hole[2]), Math.max(hole[1] - y, 0, y - hole[3])) : 400
    v *= Math.min(1, Math.max(0, (d - 22) / 150)) ** 1.15
    const q = (x - mx) ** 2 + (y - my) ** 2
    if (q < 16900) heat[n] = Math.min(1, heat[n] + (1 - q / 16900) ** 2 * .16)
    heat[n] *= .955
    v += heat[n] * .75
    for (const w of waves) { const s = (now - w) / 1000, e = d - s * 420; if (Math.abs(e) < 46) v += (1 - Math.abs(e) / 46) * .34 * (1 - s / 1.5) }
    if (d < 14) continue
    const far = Math.min(1, (d - 14) / 60), r = (.62 + Math.min(1, v) * (MOST - .62)) * far * Math.min(1, Math.max(0, up * 2.2 - Math.min(d, 700) / 580))
    if (r > .25) by[Math.min(11, Math.floor(r / MOST * 12))].push(x, y)
  }
  g.clearRect(0, 0, W, H); g.fillStyle = ink
  by.forEach((l, i) => {
    if (!l.length) return
    const r = (i + .7) / 12 * MOST
    g.globalAlpha = .16 + i / 11 * .52; g.beginPath()
    for (let k = 0; k < l.length; k += 2) { g.moveTo(l[k] + r, l[k + 1]); g.arc(l[k], l[k + 1], r, 0, 6.2832) }
    g.fill()
  })
}
function tick(now) {
  raf = 0
  const el = document.getElementById('field')
  if (!el) { cv = null; return }
  if (el !== cv) { cv = el; g = cv.getContext('2d'); W = 0; born = now - (calm.matches ? 9e3 : 0) }
  if (now - last > 40 || calm.matches) { last = now; size(); draw(now) }
  if (!calm.matches) raf = requestAnimationFrame(tick)
}
/** Called whenever the page is drawn, a moment before its canvas stands there. */
export function field() { if (!raf) raf = requestAnimationFrame(tick) }
const still = () => document.documentElement.toggleAttribute('data-calm', calm.matches)
still(); calm.addEventListener('change', () => { still(); field() })
addEventListener('resize', field)
addEventListener('pointermove', e => { if (!cv) return; const r = cv.getBoundingClientRect(); mx = e.clientX - r.left; my = e.clientY - r.top }, { passive: true })
document.addEventListener('pointerleave', () => { mx = my = -999 })
document.addEventListener('input', e => { if (cv && e.target.id === 'newtext' && performance.now() - (waves.at(-1) || 0) > 170) waves.push(performance.now()) })
