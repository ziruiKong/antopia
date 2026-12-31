// An agent's mark as a solid thing made of points: it has a thickness, turns a little and floats over a ground
// that ripples below it. Everything stands on one grid, like the other pictures of the site.
import { LOGOS, ONE } from './store.js?v=dd5ed42e60'

const W = 240, H = 192, C = 3, NX = W / C, NY = H / C, SIDE = 84, DEEP = 7, { sin, cos, max, min, round, hypot, exp, PI } = Math
const still = matchMedia('(prefers-reduced-motion: reduce)')
const kept = new Map()

/** The mark as points on its front, and those on its rim, each with its colour. */
function shape(id, word) {
  const key = id + word
  if (kept.has(key)) return kept.get(key)
  const o = { front: [], rim: [] }; kept.set(key, o)
  const cv = document.createElement('canvas'), g = cv.getContext('2d', { willReadFrequently: true }); cv.width = cv.height = SIDE
  // A white tile below a mark is not part of it.
  const read = () => {
    const d = g.getImageData(0, 0, SIDE, SIDE).data, on = (x, y) => x >= 0 && y >= 0 && x < SIDE && y < SIDE && d[(y * SIDE + x) * 4 + 3] > 110 && min(d[(y * SIDE + x) * 4], d[(y * SIDE + x) * 4 + 1], d[(y * SIDE + x) * 4 + 2]) < 236
    for (let y = 0; y < SIDE; y++) for (let x = 0; x < SIDE; x++) if (on(x, y)) {
      const k = (y * SIDE + x) * 4, ink = !LOGOS.includes(id) || ONE.includes(id) ? null : [d[k], d[k + 1], d[k + 2]], p = [x - SIDE / 2 + .5, y - SIDE / 2 + .5, ink]
      o.front.push(p); if (!on(x - 1, y) || !on(x + 1, y) || !on(x, y - 1) || !on(x, y + 1)) o.rim.push(p)
    }
  }
  if (LOGOS.includes(id)) {
    const im = new Image(); im.onload = () => { const r = min(SIDE / im.width, SIDE / im.height) || 1, w = (im.width || SIDE) * r, h = (im.height || SIDE) * r; g.drawImage(im, (SIDE - w) / 2, (SIDE - h) / 2, w, h); read() }
    im.src = globalThis.LOGO?.[id] || `logos/${id}.svg`
  } else { g.font = '800 58px system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(word, SIDE / 2, SIDE / 2 + 3); read() }
  return o
}

const zed = new Float32Array(NX * NY), hue = new Array(NX * NY), lit = new Float32Array(NX * NY)
function draw(el, t) {
  const r = devicePixelRatio || 1, g = el.getContext('2d'), s = shape(el.dataset.id, el.dataset.word), st = el.dataset.st, quiet = st === 'queued' || st === 'stopped', live = st === 'running'
  if (el.width !== round(W * r)) { el.width = round(W * r); el.height = round(H * r) }
  const own = getComputedStyle(el).color.match(/[\d.]+/g).map(Number), ink = own.slice(0, 3)
  g.setTransform(r, 0, 0, r, 0, 0); g.clearRect(0, 0, W, H)
  // the ground: rings that run outwards, seen from a low angle
  const gx = W / 2, gy = 156, up = quiet ? 0 : 3 * sin(t * 1.5), dot = (x, y, q) => { g.beginPath(); g.arc(x, y, q, 0, 7); g.fill() }
  g.fillStyle = `rgb(${ink})`
  for (let j = 34; j < NY; j++) for (let i = 0; i < NX; i++) {
    const x = (i + .5) * C, y = (j + .5) * C, e = hypot((x - gx) / 108, (y - gy) / 36); if (e > 1) continue
    const wave = quiet ? .35 : .5 + .5 * cos(e * 17 - t * (live ? 4.6 : 2)), under = exp(-((e / .3) ** 2)) * (.7 - up * .03)
    const q = min(1.3, (.28 + .9 * wave) * (1 - e) ** .8 + under); if (q < .26) continue
    g.globalAlpha = (.2 + .5 * wave) * (1 - e * .7) * (quiet ? .5 : 1); dot(x, y, q)
  }
  // the mark: front, rim and back on the same grid, the nearest point wins
  zed.fill(-1e9)
  const a = quiet ? -.35 : .5 * sin(t * (live ? 1.5 : .75)) - .1, ca = cos(a), sa = sin(a), tilt = .14, ct = cos(tilt), sn = sin(tilt), big = 1.32, cy = 68 + up
  const put = (x, y, z, c, l) => {
    const X = x * ca + z * sa, Z = z * ca - x * sa, Y = y * ct - Z * sn, D = Z * ct + y * sn, i = (gx + X * big) / C | 0, j = (cy + Y * big) / C | 0
    if (i < 0 || j < 0 || i >= NX || j >= NY) return; const k = j * NX + i; if (D > zed[k]) { zed[k] = D; hue[k] = c; lit[k] = l }
  }
  for (const [x, y, c] of s.front) { put(x, y, DEEP, c, 1); if (ca < .2) put(x, y, -DEEP, c, .8) }
  for (const [x, y, c] of s.rim) for (let z = -DEEP; z < DEEP - 1; z += 1.2) put(x, y, z, c, .7 + .014 * z)
  g.globalAlpha = quiet ? .45 : 1
  for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) {
    const k = j * NX + i; if (zed[k] < -1e8) continue
    const l = lit[k], c = hue[k] || ink, sheen = l === 1 && !quiet ? exp(-(((i - j * .5 - ((t * 20) % 170 - 30)) / 4.4) ** 2)) * .4 : 0, m = l === 1 ? 1 : l
    // the rim is darker than the front; a black mark has a paler rim instead, so that its depth can be seen
    const dark = c[0] + c[1] + c[2] < 190, v = c.map(n => round(l === 1 ? n + (255 - n) * sheen : dark ? n + (255 - n) * .5 : n * m))
    g.fillStyle = `rgb(${v})`; dot((i + .5) * C, (j + .5) * C, l === 1 ? 1.34 : 1.12)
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
