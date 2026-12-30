// The ant on the first page. It is drawn the way the still one is, as points of a dot matrix that light up
// where its body is, but it walks: the points stay where they are and the ant moves over them.
// It minds the page. It follows what you type along the top of the box, goes to stand over the control you
// point at, looks at the pointer, runs when it is startled, and carries your words in when you send them.
import { parts } from './ant.js'

const NAME = 'Formica', PITCH = 2.7, R = 1.22, SIZE = 45
const calm = matchMedia('(prefers-reduced-motion:reduce)'), dark = matchMedia('(prefers-color-scheme:dark)')
const p = parts(NAME), b = p.b
const top = Math.min(...p.feel.map(l => l[3])), low = p.gy + b.back[1], K = SIZE / (low - top), MID = (top + low) / 2
const legs = Array.from({ length: p.legs.length / 2 }, (_, i) => ({ hip: p.legs[i * 2], shin: p.legs[i * 2 + 1], side: i < p.legs.length / 4 ? -1 : 1, n: i % 3 }))
const seg = (x, y, ax, ay, bx, by) => { const dx = bx - ax, dy = by - ay, t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1))); return Math.hypot(x - ax - t * dx, y - ay - t * dy) }
const soft = d => Math.max(0, Math.min(1, d)), turn = a => Math.atan2(Math.sin(a), Math.cos(a)), rnd = (a, z) => a + Math.random() * (z - a)

const A = { x: 0, y: 0, dir: -Math.PI / 2, v: 0, step: 0, look: 0, path: [], face: null, mode: 'home', rest: 0, typed: 0, text: '', fade: 1, box: null }
const M = { x: -999, y: -999, t: 0, fast: 0 }
let cv, g, W = 0, H = 0, last = 0, raf = 0, colors = null, seen = 0

/** Where things are, measured from the page the ant walks on. */
function map() {
  const o = cv.getBoundingClientRect(), at = el => { const r = el?.getBoundingClientRect(); return r && r.width ? { l: r.left - o.left, t: r.top - o.top, r: r.right - o.left, b: r.bottom - o.top, x: (r.left + r.right) / 2 - o.left, y: (r.top + r.bottom) / 2 - o.top } : null }
  return { o, nest: at(document.getElementById('nest')), word: at(document.querySelector('.hb2 .word1')), box: at(document.getElementById('newbox')), at }
}
/** Where the text you are writing has got to. */
const ruler = document.createElement('div')
function caret(el, m) {
  const cs = getComputedStyle(el), r = m.at(el)
  ruler.style.cssText = `position:fixed;left:-9999px;top:0;visibility:hidden;white-space:pre-wrap;overflow-wrap:break-word;box-sizing:border-box;width:${el.clientWidth}px;padding:${cs.padding};font:${cs.font};letter-spacing:${cs.letterSpacing}`
  ruler.textContent = el.value.slice(0, el.selectionStart)
  const s = ruler.appendChild(document.createElement('span')); s.textContent = '\u200b'
  document.body.append(ruler)
  const x = s.offsetLeft; ruler.remove()
  return r.l + Math.min(x, el.clientWidth - 8)
}

/** Decide where to be. Called a few times a second, not on every frame. */
function mind(t) {
  const m = map()
  if (!m.nest || !m.box) return
  if (!A.box) { A.x = m.nest.x; A.y = m.nest.y; A.rest = t + 2600 }
  // When the page is laid out anew, the ant goes with it.
  else if (A.mode === 'home' && !A.path.length) { A.x = m.nest.x; A.y = m.nest.y }
  A.box = m.box
  const edge = m.box.t - SIZE / 2 - 1, el = document.getElementById('newtext'), clampX = x => Math.max(m.box.l + 20, Math.min(m.box.r - 20, x))
  if (el && el.value !== A.text) { if (A.text != null && el.value) A.typed = t; A.text = el.value }
  const over = document.querySelector('.hb3 :is(label.sel,button,.hb4):hover'), busy = document.querySelector('#newbox .btn.go .spin')
  if (t < A.run) return
  if (busy) {
    const s = m.at(busy.parentElement)
    if (A.mode !== 'in') { A.mode = 'in'; A.path = [[clampX(s.x), edge], [s.x, s.y, 1]]; A.face = null }
    return
  }
  if (A.mode === 'in') { A.mode = 'home'; A.fade = 1; A.x = m.nest.x; A.y = m.nest.y; A.path = [] }
  const want = over && m.at(over) ? clampX(m.at(over).x) : el && document.activeElement === el && t - A.typed < 5000 && el.value ? clampX(caret(el, m)) : null
  if (want != null) {
    const end = A.path.at(-1), from = end ? end[0] : A.x
    if (A.mode !== 'edge' || Math.abs(from - want) > (A.path.length ? 6 : 24)) {
      // From its place it first comes down beside the name, then goes along the box.
      A.path = A.mode === 'edge' || A.y > edge - 14 ? [[want, edge]] : [[A.x, Math.min(edge, A.y + 34)], [want, edge]]
      A.mode = 'edge'
    }
    A.face = Math.PI / 2; A.rest = t + 6000
    return
  }
  if (A.mode === 'edge') { A.mode = 'home'; A.path = [[m.nest.x, edge], [m.nest.x, m.nest.y]]; A.face = -Math.PI / 2; A.rest = t + rnd(9000, 15000); return }
  // Left alone, it takes a walk now and then: around the name, or along the box and back.
  if (!A.path.length && t > A.rest && m.word) {
    const up = m.word.t - SIZE / 2 - 2, r = m.word.r + 26, w = Math.min(m.box.r - 30, m.nest.x + rnd(180, 420))
    A.path = Math.random() < .6 ? [[m.nest.x + 22, up], [m.word.x, up - 3], [r, up + 6], [r + 4, m.word.y], [r - 8, edge], [m.word.x, edge], [m.nest.x + 8, edge], [m.nest.x, m.nest.y]]
      : [[m.nest.x, edge], [w, edge], [w + 4, edge - 8], [w - 30, edge], [m.nest.x, edge], [m.nest.x, m.nest.y]]
    A.face = -Math.PI / 2; A.rest = t + rnd(16000, 28000)
  }
}
/** Something came too close: away from it, then back to where it was. */
function start1(t) {
  if (t < A.run || A.mode === 'in' || !A.box) return
  const m = map(), a = Math.atan2(A.y - M.y, A.x - M.x) + rnd(-.5, .5), far = [90, 130, 170].map(d => [A.x + Math.cos(a) * d, A.y + Math.sin(a) * d])
  const edge = m.box.t - SIZE / 2 - 1, to = far.map(([x, y]) => [Math.max(30, Math.min(W - 30, x)), Math.max(30, Math.min(edge, y))])[1]
  A.run = t + 1500; A.mode = 'home'; A.path = [to, [m.nest.x, m.nest.y]]; A.face = -Math.PI / 2; A.rest = t + 9000
}

function move(dt, t) {
  const go = A.path[0]
  let want = A.face, speed = 0
  if (go) {
    const dx = go[0] - A.x, dy = go[1] - A.y, d = Math.hypot(dx, dy), lastOne = A.path.length === 1
    want = Math.atan2(dy, dx)
    if (d < (lastOne ? 1.6 : 9)) { A.path.shift(); if (lastOne) { A.x = go[0]; A.y = go[1] } if (go[2]) A.fade = 0 }
    const off = Math.abs(turn(want - A.dir)), fast = t < A.run ? 330 : A.mode === 'in' ? 300 : A.mode === 'edge' ? Math.min(260, 90 + d) : 62
    speed = fast * Math.max(.08, Math.cos(Math.min(off, 1.5))) * (lastOne ? Math.min(1, d / 14 + .18) : 1)
    if (go[2] && d < 40) A.fade = Math.max(0, d / 40)
    if (d < 5 && lastOne) { A.x += dx * .3; A.y += dy * .3; speed = 0 }
  }
  A.v += (speed - A.v) * Math.min(1, dt * 11)
  if (want != null) { const off = turn(want - A.dir), most = (go ? 4.2 + A.v / 40 : 5) * dt; A.dir = turn(A.dir + Math.max(-most, Math.min(most, off))) }
  A.x += Math.cos(A.dir) * A.v * dt; A.y += Math.sin(A.dir) * A.v * dt
  A.step += (A.v * dt + (go || Math.abs(turn((want ?? A.dir) - A.dir)) < .05 ? 0 : 26 * dt)) / 15 * Math.PI * 2
  // Its feelers reach for the pointer when that is near, and otherwise feel about.
  const near = Math.hypot(M.x - A.x, M.y - A.y), aim = near < 280 ? turn(Math.atan2(M.y - A.y, M.x - A.x) - A.dir) : 0
  A.look += (Math.max(-.75, Math.min(.75, aim)) - A.look) * Math.min(1, dt * 7)
}

function draw(t) {
  const k = devicePixelRatio || 1
  g.setTransform(k, 0, 0, k, 0, 0); g.clearRect(0, 0, W, H)
  if (A.fade <= 0 || !A.box) return
  const c = Math.cos(A.dir), s = Math.sin(A.dir), gait = Math.min(1, A.v / 34), u = PITCH / K, reach = SIZE * .62
  // This moment's legs and feelers, in the ant's own measure: three legs go forward while three hold.
  const lines = []
  for (const l of legs) {
    const w = A.step + ((l.n + (l.side > 0 ? 1 : 0)) % 2 ? Math.PI : 0), f = Math.sin(w) * 4.6 * gait, up = Math.max(0, Math.cos(w)) * 1.6 * gait
    const [ax, ay, kx, ky] = l.hip, [, , fx, fy] = l.shin
    lines.push([ax, ay, kx - l.side * up, ky + f * .45], [kx - l.side * up, ky + f * .45, fx - l.side * up * 1.4, fy + f])
  }
  for (const [i, l] of p.feel.entries()) {
    const sway = Math.sin(t / 210 + i * 1.9) * 1.1 + Math.sin(t / 530 + i) * .8, tip = i % 2, lx = A.look * 6
    lines.push(tip ? [l[0] + lx * .5, l[1], l[2] + lx + sway, l[3] + Math.abs(lx) * .3] : [l[0], l[1], l[2] + lx * .5, l[3]])
  }
  for (const l of p.jaws) lines.push(l)
  const body = (x, y, cy, w, h) => 1 - Math.hypot(x / w, (y - cy) / h)
  const lit = [new Path2D(), new Path2D(), new Path2D(), new Path2D()]
  for (let gy = Math.floor((A.y - reach) / PITCH); gy * PITCH < A.y + reach; gy++) for (let gx = Math.floor((A.x - reach) / PITCH); gx * PITCH < A.x + reach; gx++) {
    const px = gx * PITCH, py = gy * PITCH, dx = (px - A.x) / K, dy = (py - A.y) / K, x = -dx * s + dy * c, y = -(dx * c + dy * s) + MID
    const [hw, hh] = b.head, [mw, mh] = b.mid, [gw, gh] = b.back, hx = x - A.look * Math.max(0, (p.hy - y) / hh + 1) * 1.1
    let v = soft(Math.max(body(hx, y, p.hy, hw + u * .5, hh + u * .5), body(x, y, p.my, Math.max(mw, u * .7) + u * .5, mh + u * .5)) * 3.2), way = 0
    const back = soft(body(x, y, p.gy, gw + u * .5, gh + u * .5) * 3.2)
    if (back > v) { v = back; way = Math.round((y - p.gy) / (u * 1.15) + 40) % 2 ? 1 : 2 }
    if (v < .55) {
      const d = Math.min(seg(x, y, ...p.waist) - u * .1, ...lines.map(l => seg(x, y, ...l))), n = soft(1.25 - d / (u * .62)) * .74
      if (n > v) { v = n; way = 3 }
    }
    if (v > .14) { const r = R * (way === 2 ? .62 : .42 + .58 * v); lit[way].moveTo(px + r, py); lit[way].arc(px, py, r, 0, 7) }
  }
  const [front, rear] = colors
  g.fillStyle = front; g.globalAlpha = A.fade; g.fill(lit[0]); g.globalAlpha = .8 * A.fade; g.fill(lit[3])
  g.fillStyle = rear; g.globalAlpha = A.fade; g.fill(lit[1]); g.globalAlpha = .4 * A.fade; g.fill(lit[2]); g.globalAlpha = 1
}

function size() {
  const r = cv.parentElement.getBoundingClientRect(), k = devicePixelRatio || 1
  if (Math.round(r.width) !== W || Math.round(r.height) !== H || cv.width !== Math.round(W * k)) { W = Math.round(r.width); H = Math.round(r.height); cv.width = Math.round(W * k); cv.height = Math.round(H * k); A.box = null; A.path = []; A.mode = 'home'; A.fade = 1 }
  const d = getComputedStyle(cv).colorScheme.includes('dark') && !getComputedStyle(cv).colorScheme.includes('light') || (document.documentElement.dataset.theme || (dark.matches ? 'dark' : 'light')) === 'dark'
  colors = d ? ['#f0688b', '#a9adb8'] : ['#d11f4f', '#3c3f4a']
}
function tick(now) {
  raf = 0
  const el = document.getElementById('crawl')
  if (!el) { cv = null; last = 0; Object.assign(A, { box: null, path: [], mode: 'home', fade: 1, run: 0, face: null, dir: -Math.PI / 2 }); return }
  if (el !== cv) { cv = el; g = cv.getContext('2d'); W = 0; A.text = null; A.run = 0 }
  if (now - seen > 120) { size(); mind(now); seen = now }
  const dt = Math.min(.05, (now - (last || now)) / 1000); last = now
  move(dt, now); draw(now)
  raf = requestAnimationFrame(tick)
}
/** Called whenever the page is drawn; starts the ant when its canvas is there. */
export function crawl() { if (!raf && !calm.matches && document.getElementById('crawl')) raf = requestAnimationFrame(tick) }
const still = () => document.documentElement.toggleAttribute('data-calm', calm.matches)
still(); calm.addEventListener('change', () => { still(); crawl() })

addEventListener('pointermove', e => {
  if (!cv) return
  const o = cv.getBoundingClientRect(), x = e.clientX - o.left, y = e.clientY - o.top, dt = Math.max(1, e.timeStamp - M.t), v = Math.hypot(x - M.x, y - M.y) / dt
  Object.assign(M, { x, y, t: e.timeStamp })
  if (v > 1.7 && dt < 80 && Math.hypot(x - A.x, y - A.y) < 34) start1(performance.now())
})
addEventListener('pointerdown', e => {
  if (!cv || e.target.closest?.('button,label,textarea,select,a')) return
  const o = cv.getBoundingClientRect()
  if (Math.hypot(e.clientX - o.left - A.x, e.clientY - o.top - A.y) < 30) start1(performance.now())
})
