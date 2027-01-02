// The six roles, the picture of dots that stands for each, and what a page needs to draw them.
export const calm = matchMedia('(prefers-reduced-motion:reduce)').matches
/** Draws `f` on every frame while `el` is on the screen; once only where motion is not wanted. */
export function play(el, f) {
  let on = false
  const go = t => { if (!on) return; f(t); if (!calm) requestAnimationFrame(go) }
  new IntersectionObserver(([e]) => { const was = on; on = e.isIntersecting; if (on && !was) requestAnimationFrame(go) }).observe(el)
  addEventListener('resize', () => on && requestAnimationFrame(f))
}
/** Fits a canvas to its place. Returns the width, the height and whether it changed. */
export function fit(el, most = 2) { const d = Math.min(most, devicePixelRatio || 1), w = el.clientWidth, H = el.clientHeight, W = Math.round(w * d), V = Math.round(H * d), n = el.width !== W || el.height !== V; if (n) { el.width = W; el.height = V } return [w, H, d, n] }

export const ROLES = [
  ['Agent engineer', 'Connect new agents, and decide how they split a job.', ['Python', 'ACP and MCP', 'Debugging']],
  ['Interaction engineer', 'Decide what people see, and when an agent asks them.', ['Figma', 'Front end', 'User research']],
  ['Hardware engineer', 'Give agents sensors, motors and a safe way to move.', ['C or C++', 'ESP32, STM32', 'Schematics']],
  ['Industrial solutions', 'Bring agents into factories, from first visit to daily use.', ['MES, ERP, PLC', 'Process analysis', 'Site visits']],
  ['Business', 'Work out who needs this, and what it should cost.', ['Market research', 'Excel', 'Proposals']],
  ['Community', 'Bring early users together, and keep them talking.', ['Writing', 'Events', 'Chinese, English']],
]

// One question for each role, next to the two that everyone answers.
export const ASK = [
  'Tell us about a program you wrote that had to deal with something unreliable. How did you handle it?',
  'Pick an interface you use every day. What would you change first, and how would you test it?',
  'Tell us about something you built that moves or senses. What went wrong on the way?',
  'Describe a process you have seen up close. Where would an agent help, and where should it stay out?',
  'Who would pay for a place where several agents work together, and why?',
  'Tell us about a group you kept going. What made people come back?',
]

const { sin, cos, abs, hypot, max, min, PI, floor, atan2, exp } = Math, cl = x => x < 0 ? 0 : x > 1 ? 1 : x
const K = 13, disc = (x, y, a, b, r) => cl((r - hypot(x - a, y - b)) * K + .5), ring = (x, y, a, b, r, w) => cl((w - abs(hypot(x - a, y - b) - r)) * K + .5)
const seg = (x, y, a, b, c, d, w) => { const e = c - a, f = d - b, k = cl(((x - a) * e + (y - b) * f) / (e * e + f * f)); return cl((w - hypot(x - a - e * k, y - b - f * k)) * K + .5) }
const rect = (x, y, a, b, c, d) => cl(min(x - a, c - x, y - b, d - y) * K + .5)
const gear = (x, y, a, b, r, n, turn) => { const d = hypot(x - a, y - b), t = atan2(y - b, x - a) + turn; return cl((r + .075 * cl(cos(t * n) * 2.4 + .5) - d) * K + .5) * cl((d - r * .36) * K + .5) }
const HUB = [...Array(6)].map((_, i) => [cos(i * PI / 3 + .52) * 1.25, sin(i * PI / 3 + .52) * .68])
/** What stands at one dot, from 0 to 1, black and red. x runs from -2 to 2 or so, y from -1 to 1, t in seconds. */
const PICS = [
  (x, y, t) => { let k = disc(x, y, 0, 0, .26), r = 0; HUB.forEach(([a, b], i) => { k = max(k, seg(x, y, 0, 0, a, b, .012) * .5, disc(x, y, a, b, .135)); const q = (t * .55 + i * .37) % 2, p = q > 1 ? 2 - q : q; r = max(r, disc(x, y, a * p, b * p, .075)) }); return [k * (1 - r), r] },
  (x, y, t) => { const a = sin(t * .7) * .62, b = cos(t * .9) * .3
    const win = max(rect(x, y, -1.45, -.8, 1.45, .8) - rect(x, y, -1.39, -.74, 1.39, .74), rect(x, y, -1.45, -.6, 1.45, -.55), disc(x, y, -1.28, -.68, .035), disc(x, y, -1.16, -.68, .035), rect(x, y, -1.25, -.38, -.5, -.28) * .55, rect(x, y, -1.25, -.14, -.7, -.04) * .4, rect(x, y, .62, .38, 1.24, .6) * .45)
    const q = (t * .9) % 1.4, u = x - a, v = y - b, cur = v > 0 && u > -.02 ? max(cl(min(u + .02, .5 - v - u * .42 + .06, v - u * .95 + .02) * K + .5), seg(u, v, .12, .3, .25, .58, .05)) : 0, r = max(cur, ring(x, y, a, b, q * .5, .02) * cl(1.2 - q)); return [win * (1 - r), r] },
  (x, y, t) => { let k = max(rect(x, y, -.46, -.46, .46, .46) - rect(x, y, -.36, -.36, .36, .36), rect(x, y, -.2, -.2, .2, .2) * (.55 + .45 * sin(t * 3))), r = 0
    for (let i = 0; i < 5; i++) { const p = -.36 + i * .18; for (const s of [-1, 1]) { const bend = p * 2.1; k = max(k, seg(x, y, s * .5, p, s * .86, p, .016) * .8, seg(x, y, s * .86, p, s * 1.16, bend, .016) * .8, seg(x, y, s * 1.16, bend, s * 1.7, bend, .016) * .8, disc(x, y, s * 1.74, bend, .05)); const q = (t * .5 + i * .23 + (s > 0 ? .5 : 0)) % 1, a = .5 + q * 1.2, b = a < .86 ? p : a < 1.16 ? p + (bend - p) * (a - .86) / .3 : bend; r = max(r, disc(x, y, s * a, b, .055)) } }
    return [k * (1 - r), r] },
  (x, y, t) => { const a = t * .5; return [max(gear(x, y, -.62, -.08, .62, 14, a), gear(x, y, 1.13, .42, .36, 8, -a * 1.75 + .1)), gear(x, y, .56, -.42, .44, 10, -a * 1.4 + .32)] },
  (x, y, t) => { const i = floor((x + 1.7) / .26), c = -1.7 + i * .26 + .13, up = .2 + i * .085 + .13 * sin(t * 1.1 + i * .8), k = i >= 0 && i < 13 ? rect(x, y, c - .085, .82 - up, c + .085, .82) : 0
    const ln = q => .12 - (q + 1.7) * .33 + .11 * sin(t * 1.1 + q * 2.6), on = x > -1.6 && x < 1.62, e = (t * .35) % 1 * 3.2 - 1.6, r = max(on ? cl((.03 - abs(y - ln(x))) * K + .5) : 0, disc(x, y, e, ln(e), .08)); return [k * .8 * (1 - r), r] },
  (x, y, t) => { let k = 0, r = 0; for (let i = 0; i < 9; i++) { const back = i % 2, a = -1.6 + i * .4, b = (back ? -.12 : .2) + .05 * abs(sin(t * 2.2 + i * 1.3)), body = max(disc(x, y, a, b, .125), y > b + .16 ? cl((.22 - hypot(x - a, (y - b - .4) * .9)) * K + .5) : 0, y > b + .4 ? rect(x, y, a - .21, b + .4, a + .21, 1.1) : 0) * (back ? .5 : 1); if (i === 4) r = max(r, body); else k = max(k, body) }
    for (let i = 0; i < 3; i++) { const q = (t * .45 + i / 3) % 1; r = max(r, y < .02 ? ring(x, y, 0, .2, .2 + q * .95, .018) * (1 - q) : 0) } return [k * (1 - r), r] },
]

/** Draws the picture of role `which()` in canvas `el`; when it changes, one turns into the other. */
export function picture(el, which, inks = ['#d3d3d8', '#17171a', '#e0243f']) {
  const pc = el.getContext('2d')
let cols = 0, rows = 0, now1 = new Float32Array(0), now2 = now1, px = -999, py = -999
el.onpointermove = e => { px = e.offsetX; py = e.offsetY }; el.onpointerleave = () => { px = py = -999 }
play(el, time => {
  const [w, H, d] = fit(el), cell = w < 480 ? 6 : 7.5, C = floor(w / cell), R = floor(H / cell), t = calm ? 2.2 : time / 1000, f = PICS[which()], r0 = cell * .47
  if (C !== cols || R !== rows) { cols = C; rows = R; now1 = new Float32Array(C * R); now2 = new Float32Array(C * R) }
  pc.setTransform(d, 0, 0, d, 0, 0); pc.clearRect(0, 0, w, H)
  const ox = (w - (C - 1) * cell) / 2, oy = (H - (R - 1) * cell) / 2, sc = min(H / 2.08, w / 3.7), dots = [[], [], []], ease = calm ? 1 : .16
  for (let j = 0; j < R; j++) for (let i = 0; i < C; i++) {
    const n = j * C + i, X = ox + i * cell, Y = oy + j * cell, [k, r] = f((X - w / 2) / sc, (Y - H / 2) / sc, t)
    now1[n] += (k - now1[n]) * ease; now2[n] += (r - now2[n]) * ease
    const g = exp(-((X - px) ** 2 + (Y - py) ** 2) / 3200) * .5
    if (now2[n] > .1) dots[2].push(X, Y, r0 * min(1, now2[n] + g * .4)); else if (now1[n] > .1) dots[1].push(X, Y, r0 * min(1, now1[n] + g * .4)); else dots[0].push(X, Y, .75 + g * 2.6)
  }
  dots.forEach((l, i) => { pc.fillStyle = inks[i]; pc.beginPath(); for (let n = 0; n < l.length; n += 3) { pc.moveTo(l[n] + l[n + 2], l[n + 1]); pc.arc(l[n], l[n + 1], l[n + 2], 0, 6.2832) } pc.fill() })
})
}
