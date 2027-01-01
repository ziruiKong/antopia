// One task, told by about three thousand dots. As you scroll they leave one picture and settle into the next:
// a single ant, three agents, their talk, the one that stops for you, the check, and three lines that end in one.
import { points } from './ant.js?v=f1c65bae9c'

const N = 3200, TAU = Math.PI * 2, WHO = ['Atta', 'Lasius', 'Messor'], HUE = [['#d6401a', '#f0764f'], ['#1d5fe6', '#7aa5ff'], ['#c98208', '#f0ad2e']]
const ease = t => t < 0 ? 0 : t > 1 ? 1 : t * t * (3 - 2 * t), rnd = i => { const v = Math.sin(i * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v) }
/** An ant as a cloud of `n` points around (cx, cy); colour 0-2 is an agent, 3 ink, 4 faint. */
function ant(name, cx, cy, size, n, c, fine = 45) {
  const p = points(name, fine).filter(q => q.l < 3), k = size / fine
  return Array.from({ length: n }, (_, i) => { const q = p[Math.floor(i * p.length / n)]; return [cx + q.x * k, cy + q.y * k, k * [.46, .44, .36][q.l], c] })
}
const curve = (a, b, bow, t) => { const mx = (a[0] + b[0]) / 2 + (b[1] - a[1]) * bow, my = (a[1] + b[1]) / 2 - (b[0] - a[0]) * bow, u = 1 - t; return [u * u * a[0] + 2 * u * t * mx + t * t * b[0], u * u * a[1] + 2 * u * t * my + t * t * b[1]] }
const AT = [[-.50, -.30], [.50, -.30], [0, .46]]
/** Each picture: N entries of [x, y, radius, colour, kind]. The stage is 2 wide and 2 high, the middle is 0, 0. */
function pictures() {
  const third = Math.floor(N / 3), one = ant('Formica', 0, 0, 1.75, N, 3, 61)
  const three = WHO.flatMap((w, k) => ant(w, ...AT[k], .84, k < 2 ? third : N - 2 * third, k))
  const small = 760, wire = N - 3 * small
  const talk = [...WHO.flatMap((w, k) => ant(w, ...AT[k], .60, small, k)), ...Array.from({ length: wire }, (_, i) => { const e = i % 3, f = [[0, 1], [1, 2], [2, 0]][e], t = rnd(i); return [f[0], f[1], .0052, f[0], 'wire', t, (rnd(i + 9) - .5) * .05] })]
  const ring = 620, ask = [...ant('Lasius', 0, 0, 1.02, 1700, 1, 51), ...ant('Atta', -.80, .66, .34, 300, 0, 29), ...ant('Messor', .80, .66, .34, 300, 2, 29), ...Array.from({ length: N - 2300 }, (_, i) => i < ring ? [Math.cos(i / ring * TAU) * .80, Math.sin(i / ring * TAU) * .80, .0078, 5, 'ring', i / ring] : [Math.cos(rnd(i) * TAU) * (.86 + rnd(i + 3) * .10), Math.sin(rnd(i) * TAU) * (.86 + rnd(i + 3) * .10), .0036, 4])]
  // The check: a tick made of two strokes, with the two agents who made and read the work.
  const tick = N - 1000, stroke = Array.from({ length: tick }, (_, i) => { const t = i / tick * 1.52, w = ((i * 7) % 9 - 4) * .021, a = t < .5; return a ? [-.46 + t * .72 + w * .7, .02 + t * .72 - w * .7, .0098, 6] : [-.10 + (t - .5) * .66 + w * .7, .38 - (t - .5) * .86 + w * .7, .0098, 6] })
  const check = [...ant('Atta', -.74, -.55, .46, 500, 0, 31), ...ant('Lasius', .74, .60, .46, 500, 1, 31), ...stroke]
  const merge = Array.from({ length: N }, (_, i) => { const k = i % 4; if (k === 3) return [-1.15 + rnd(i) * 2.3, 0 + (Math.floor(rnd(i + 5) * 5) - 2) * .020, .0072, 3, 'main', rnd(i)]; const t = rnd(i), s = ease((t - .12) / .66), y0 = [-.62, .0, .62][k] * 1; return [-1.05 + t * 1.55, (k === 1 ? -.30 : y0) * (1 - s) + (Math.floor(rnd(i + 5) * 5) - 2) * .019, .0070, k, 'lane', t] })
  return [one, three, talk, ask, check, merge]
}
export const LAST = 5

/** Draws into `cv`; `where()` gives the picture wanted, 0 to LAST, as a number that may lie between two. */
export function flock(cv, where) {
  const g = cv.getContext('2d'), P = pictures(), calm = matchMedia('(prefers-reduced-motion:reduce)'), late = Float32Array.from({ length: N }, (_, i) => rnd(i + 77)), bend = Float32Array.from({ length: N }, (_, i) => (rnd(i + 31) - .5) * .5)
  const mix = Uint16Array.from({ length: N }, (_, i) => i).sort((a, b) => rnd(a) - rnd(b)), push = new Float32Array(N * 2)
  let w = 0, h = 0, s = 1, on = false, raf = 0, last = 0, t = 0, now = null, m = [9, 9], ink = '#000', faint = '#999', dark = false
  const size = () => { const d = Math.min(2, devicePixelRatio || 1); w = cv.clientWidth; h = cv.clientHeight; cv.width = w * d; cv.height = h * d; g.setTransform(d, 0, 0, d, 0, 0); s = Math.min(w, h) / 2 * .96; look(); draw() }
  const look = () => { const c = getComputedStyle(cv); ink = c.color; faint = c.borderColor; dark = getComputedStyle(cv).getPropertyValue('--dark').trim() === '1' }
  function spot(q, i, out) {
    if (q[4] === 'wire') { const tt = (q[5] + t * .16) % 1, [x, y] = curve(AT[q[0]], AT[q[1]], -.22, .16 + tt * .68); out[0] = x + q[6] * Math.sin(tt * Math.PI) * .5; out[1] = y + q[6] * Math.sin(tt * Math.PI) * .5; out[2] = q[2] * (.55 + 1.2 * Math.max(0, Math.sin((tt * 3 + q[0] * .4) * TAU))); return }
    if (q[4] === 'ring') { const a = q[5] * TAU + t * .22, on1 = Math.sin(q[5] * TAU * 12) > -.25; out[0] = Math.cos(a) * .80; out[1] = Math.sin(a) * .80; out[2] = on1 ? q[2] : .0014; return }
    if (q[4] === 'lane' || q[4] === 'main') { const tt = (q[5] + t * .055) % 1; if (q[4] === 'main') { out[0] = -1.15 + tt * 2.3; out[1] = q[1] } else { const z = ease((tt - .12) / .66), row = q[1] - ([-.62, -.30, .62][q[3]] * (1 - ease((q[5] - .12) / .66))); out[0] = -1.15 + tt * 1.75; out[1] = [-.62, -.30, .62][q[3]] * (1 - z) + row } out[2] = q[2] * Math.min(1, Math.min(tt, 1 - tt) * 12); return }
    out[0] = q[0]; out[1] = q[1] + Math.sin(t * .9 + q[0] * 3) * .006; out[2] = q[2]
  }
  const A = [0, 0, 0], B = [0, 0, 0]
  function draw() {
    if (now == null) now = where()
    const k = Math.max(0, Math.min(LAST - 1e-4, now)), n = Math.floor(k), f = k - n, by = {}
    const tone = [...HUE.map(x => x[dark ? 1 : 0]), ink, faint, dark ? '#ff8a5c' : '#e8532b', dark ? '#4ccb94' : '#14915a']
    g.clearRect(0, 0, w, h)
    for (let i = 0; i < N; i++) {
      const a = P[n][i], b = P[n + 1][mix[(i + n * 611) % N]] || P[n + 1][i], a1 = n ? P[n][mix[(i + (n - 1) * 611) % N]] : a
      spot(a1, i, A); const e = ease((f * 1.5 - late[i] * .5)); let x = A[0], y = A[1], r = A[2], c = a1[3] < 0 ? 0 : a1[4] === 'wire' ? a1[0] : a1[3]
      if (e > 0) { spot(b, i, B); const dx = B[0] - x, dy = B[1] - y, arc = Math.sin(e * Math.PI) * bend[i]; x += dx * e - dy * arc; y += dy * e + dx * arc; r += (B[2] - r) * e; if (e > .5) c = b[4] === 'wire' ? b[0] : b[3] }
      const ox = x - m[0], oy = y - m[1], q = ox * ox + oy * oy, z = i * 2; let tx = 0, ty = 0
      if (q < .05) { const l = Math.sqrt(q) || .01, pw = (1 - l / .2236) * .11; tx = ox / l * pw; ty = oy / l * pw }
      push[z] += (tx - push[z]) * .16; push[z + 1] += (ty - push[z + 1]) * .16
      ;(by[c] ||= []).push(x + push[z], y + push[z + 1], r)
    }
    for (const c in by) { g.fillStyle = tone[c]; g.beginPath(); const l = by[c]; for (let i = 0; i < l.length; i += 3) { const x = w / 2 + l[i] * s, y = h / 2 + l[i + 1] * s, r = Math.max(.35, l[i + 2] * s); g.moveTo(x + r, y); g.arc(x, y, r, 0, TAU) } g.fill() }
  }
  const tick = n => { raf = 0; if (!on) return; const dt = Math.min(.05, (n - (last || n)) / 1000); last = n; t += dt; now += (where() - now) * Math.min(1, dt * 7); draw(); raf = requestAnimationFrame(tick) }
  cv.parentElement.addEventListener('pointermove', e => { const r = cv.getBoundingClientRect(); m = [(e.clientX - r.left - w / 2) / s, (e.clientY - r.top - h / 2) / s] })
  cv.parentElement.addEventListener('pointerleave', () => { m = [9, 9] })
  new ResizeObserver(size).observe(cv); new MutationObserver(() => { look(); draw() }).observe(document.documentElement, { attributes: true }); matchMedia('(prefers-color-scheme:dark)').addEventListener('change', () => { look(); draw() }); size()
  if (calm.matches) addEventListener('scroll', () => { now = Math.round(where()); draw() }, { passive: true })
  else new IntersectionObserver(([e]) => { on = e.isIntersecting; last = 0; if (on && !raf) raf = requestAnimationFrame(tick) }, { rootMargin: '100px' }).observe(cv)
}
