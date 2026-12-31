// Now and then a very small ant comes up behind an edge, walks a little way, stops to feel about, and goes down again. One at a time.
// Seen from the side, with a round head and short legs: friendly, and nothing like a spider.
import { ROWS, wave } from './glass.js?v=1fc1f17d13'
import { off } from './noants.js?v=1fc1f17d13'
const W = 34, H = 22
/** Facing right, feet at 0, 0; about 16 long. */
function ant(c, t, walk, seed, look) {
  c.fillStyle = c.strokeStyle = '#1b1916'; c.lineCap = 'round'; c.lineJoin = 'round'
  const bob = Math.abs(Math.sin(walk * 2)) * .35, oval = (x, y, a, b, r = 0) => { c.beginPath(); c.ellipse(x, y - bob, a, b, r, 0, 7); c.fill() }
  for (const [side, w] of [[1, .55], [0, .8]]) {
    c.lineWidth = w; c.globalAlpha = side ? .45 : 1
    for (let i = 0; i < 3; i++) {
      const f = walk + (i + side) * Math.PI, x = -1.6 + i * 1.5, foot = (i - 1) * 2.7 + Math.cos(f) * 1.15, up = Math.max(0, Math.sin(f)) * .9
      c.beginPath(); c.moveTo(x, -3.3 - bob); c.quadraticCurveTo((x + foot) / 2 + (i - 1) * .7, -3.2, foot, -up); c.stroke()
    }
  }
  c.globalAlpha = 1
  oval(-5.1, -4, 3.5, 2.35, -.12); oval(-1, -3.7, 1.15, .95); oval(1, -3.9, 1.6, 1.25)
  const nod = look * .8; oval(4.3, -4.8 - nod * .4, 2.05, 1.85)
  c.fillStyle = '#fff'; oval(4.95, -5.25 - nod * .4, .48, .52)
  c.lineWidth = .6
  for (const k of [0, 1]) { const s = Math.sin(t * (look ? 9 : 5) + k * 1.9) * (look ? 1 : .45); c.beginPath(); c.moveTo(5.1, -6.3 - bob - nod * .4); c.quadraticCurveTo(5.6 + k * .5, -8.6 - nod, 7.6 + k * 1.1 + s * .5, -8.7 - nod + s * .8 + k * .7); c.stroke() }
  if (seed) { c.fillStyle = '#e0142d'; oval(7.6, -4.2, 1.45, 1.45) }
}
/** How much smaller than drawn the page is, within reason. */
const small = () => Math.max(.55, Math.min(1, innerWidth / 1264))
export function ants() {
  if (matchMedia('(prefers-reduced-motion:reduce)').matches) return
  const box = document.createElement('div'), cv = document.createElement('canvas'), c = cv.getContext('2d'), dpr = Math.min(3, (devicePixelRatio || 1) * 1.5)
  box.className = 'ant'; box.style.transformOrigin = `50% ${H - 1}px`; box.setAttribute('aria-hidden', 'true'); cv.width = W * dpr; cv.height = H * dpr; cv.style.cssText = `width:${W}px;height:${H}px;display:block`
  box.append(cv); document.body.append(box); box.hidden = true
  let was = null, mouse = null
  addEventListener('pointermove', e => { mouse = [e.pageX, e.pageY] }, { passive: true })
  const later = s => setTimeout(come, s * 1000)
  function come() {
    if (document.hidden || off()) return later(4)
    const l = [...document.querySelectorAll('[data-perch]')].filter(e => { const r = e.getBoundingClientRect(); return r.width > 150 && r.top > 110 && r.top < innerHeight - 40 }), pick = l.filter(e => e !== was)
    const at = (pick.length ? pick : l)[Math.floor(Math.random() * (pick.length || l.length))]
    if (!at) return later(3)
    was = at
    const wide = at.offsetWidth, rim = Math.max(26, parseFloat(getComputedStyle(at).borderTopLeftRadius) || 0) + 12, room = Math.max(0, wide - rim * 2), way = Math.min(room, 130 + Math.random() * 170), dir = Math.random() < .5 ? 1 : -1
    const from = rim + (dir > 0 ? Math.random() * (room - way) : way + Math.random() * (room - way)), seed = Math.random() < .6, stop = way * (.35 + Math.random() * .3)
    let x = 0, walk = 0, rest = 0, rested = false, up = 0, t0 = performance.now(), last = t0
    box.hidden = false
    const step = now => {
      const dt = Math.min(.05, (now - last) / 1000), t = (now - t0) / 1000; last = now
      const r = at.getBoundingClientRect(), px = r.left + scrollX + from + x * dir, py = r.top + scrollY
      const near = mouse && Math.hypot(mouse[0] - px, mouse[1] - py) < 60
      if (!rested && x >= stop) { rest = 1.5 + Math.random(); rested = true }
      rest = Math.max(0, rest - dt)
      const going = !rest && !near, end = x >= way
      up = Math.max(0, Math.min(1, up + (end ? -dt : dt) * 2.4))
      if (going && up > .6 && !end) { const v = 25 * Math.min(1, (way - x) / 14 + .25); x += v * dt; walk += v * dt * 1.05 }
      box.style.transform = `translate3d(${px - W / 2}px,${py - H + 1}px,0) scale(${small()})`
      cv.style.transform = `translateY(${(1 - up * up * (3 - 2 * up)) * 13}px)`
      c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, W, H); c.translate(W / 2, H - 1); c.scale(dir, 1); ant(c, t, walk, seed, going ? 0 : 1)
      if (end && !up) { box.hidden = true; return later(9 + Math.random() * 9) }
      requestAnimationFrame(step)
    }
    requestAnimationFrame(step)
  }
  later(2.4)
}

/** On the dunes: a few of them, far apart, each on its way across the nearest ridge. */
export function walkers(land) {
  const cv = document.createElement('canvas'), c = cv.getContext('2d'), row = [...ROWS[4]], calm = matchMedia('(prefers-reduced-motion:reduce)').matches
  row[3] += +land.dataset.land; land.append(cv)
  let w = 0, h = 0, d = 1, on = false, raf = 0, last = 0, n = 0, wait = 0
  const l = [], at = x => wave(x / h, row) * h, add = x => { const dir = n % 3 === 1 ? -1 : 1; l.push({ dir, x: x ?? (dir > 0 ? -20 : w + 20), walk: n * 2, seed: n % 2 === 0, stop: 0, next: 5 + Math.random() * 9 }); n++ }
  const size = () => { d = Math.min(2, devicePixelRatio || 1); w = land.clientWidth; h = land.clientHeight; if (!w) return; cv.width = w * d; cv.height = h * d; if (!l.length) { add(w * .16); add(w * .71) } paint(0, 0) }
  function paint(dt, t) {
    c.setTransform(d, 0, 0, d, 0, 0); c.clearRect(0, 0, w, h)
    const k = small()
    for (const a of l) {
      if (a.stop > 0) a.stop -= dt; else if ((a.next -= dt) < 0) { a.stop = 1.4 + Math.random() * 1.6; a.next = 9 + Math.random() * 12 }
      if (a.stop <= 0) { a.x += a.dir * 27 * dt; a.walk += 27 * dt * .72 }
      const x = a.x + scrollX, y = at(x), tilt = -Math.atan2(at(x + 9) - at(x - 9), 18)
      c.save(); c.translate(a.x, h - y + 1); c.rotate(tilt); c.scale(a.dir * 1.45 * k, 1.45 * k); ant(c, t, a.walk, a.seed, a.stop > 0 ? 1 : 0); c.restore()
    }
    for (let i = l.length; i--;) if (l[i].x < -30 || l[i].x > w + 30) l.splice(i, 1)
    if ((wait -= dt) < 0 && l.length < (w < 760 ? 2 : 3)) { add(); wait = 14 + Math.random() * 10 }
  }
  const tick = now => { raf = 0; if (!on) return; const dt = Math.min(.05, (now - (last || now)) / 1000); last = now; paint(dt, now / 1000); raf = requestAnimationFrame(tick) }
  wait = 12; new ResizeObserver(size).observe(land)
  if (!calm) new IntersectionObserver(([e]) => { on = e.isIntersecting; last = 0; if (on && !raf) raf = requestAnimationFrame(tick) }).observe(land)
}
