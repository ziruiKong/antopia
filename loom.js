// The threads: drawn by hand so they can carry light, glide to new places and answer the pointer.
const calm = matchMedia('(prefers-reduced-motion:reduce)')
const L = { goal: [], threads: [], hot: null, lit: {}, sig: '', born: 0, last: 0, on: false }
const PAD = 60, SIDE = 160                                     // room around the threads for their glow
const near = (a, b, k) => a + (b - a) * k
const out = x => 1 - (1 - x) ** 4
let probe
/** Theme colours reach the canvas as plain rgb numbers. */
function rgb(name) {
  probe ||= document.body.appendChild(Object.assign(document.createElement('i'), { hidden: true }))
  probe.style.color = `var(${name})`
  return getComputedStyle(probe).color.match(/[\d.]+/g).slice(0, 3).join(' ')
}
const bez = (a, b, u) => { const v = 1 - u; return [3 * v * v * u * .46 + 3 * v * u * u * .54 + u * u * u, a * (v * v * v + 3 * v * v * u) + b * (3 * v * u * u + u * u * u)] }

/** Called after every redraw of the page with where each thread should run. */
export function weave(goal) { L.goal = goal; mount() }
export function mount() {
  const box = document.getElementById('loom')
  if (!box) { L.box = null; return }
  if (L.box !== box) {
    L.box = box; L.c = box.appendChild(document.createElement('canvas')); L.g = L.c.getContext('2d')
    L.threads = []; L.born = performance.now()
  }
  const kept = new Map(L.threads.map(t => [t.k, t]))
  L.threads = L.goal.map((g, i) => { const t = kept.get(g.k); return t ? Object.assign(t, g, { ga: g.a, gb: g.b, a: t.a, b: t.b }) : { ...g, ga: g.a, gb: g.b, seed: (i * .6180339) % 1 } })
  if (!L.on) { L.on = true; requestAnimationFrame(frame) }
}
export const cost = () => L.cost                       // milliseconds the last frame took
addEventListener('mouseover', e => { const x = e.target.closest?.('[data-end]'); L.hot = x ? [x.dataset.end, x.dataset.id] : null })

function frame(t) {
  const started = performance.now()
  const { box, c, g } = L
  if (!box?.isConnected) { L.on = false; return }
  const w = box.clientWidth, h = box.clientHeight, d = Math.min(2, devicePixelRatio || 1)
  const W = Math.round((w + SIDE) * d), H = Math.round((h + 2 * PAD) * d)
  if (c.width !== W || c.height !== H) { c.width = W; c.height = H; c.style.cssText = `width:${w + SIDE}px;height:${h + 2 * PAD}px;top:${-PAD}px` }
  const dark = getComputedStyle(document.documentElement).colorScheme === 'dark' || matchMedia('(prefers-color-scheme:dark)').matches && !document.documentElement.dataset.theme
  const sig = dark + '|' + w
  if (L.sig !== sig || !L.tint) {
    L.sig = sig; L.tint = {}; L.pale = rgb('--thread')
  }
  const col = n => L.tint[n] ||= rgb(n)
  const k = calm.matches ? 1 : 1 - Math.exp(-(Math.min(64, t - L.last || 16)) / 150)
  L.last = t
  g.setTransform(d, 0, 0, d, 0, PAD * d); g.clearRect(0, -PAD, w + SIDE, h + 2 * PAD)
  g.globalCompositeOperation = dark ? 'lighter' : 'source-over'

  // the glow where threads arrive
  const ends = {}
  for (const x of L.threads) { const e = ends[x.to] ||= { lo: 1e9, hi: 0, tint: x.tint }; e.lo = Math.min(e.lo, x.b); e.hi = Math.max(e.hi, x.b) }
  for (const id in ends) {
    const e = ends[id], mid = (e.lo + e.hi) / 2, r = (e.hi - e.lo) / 2 + 50, dim = L.hot && L.hot[0] === 'b' && L.hot[1] !== id ? .3 : 1
    g.save(); g.translate(w, mid); g.scale(Math.min(1.9, (SIDE - 6) / r), 1)
    const rg = g.createRadialGradient(0, 0, 0, 0, 0, r)
    rg.addColorStop(0, `rgb(${col(e.tint)} / ${(dark ? .3 : .13) * dim})`); rg.addColorStop(.45, `rgb(${col(e.tint)} / ${(dark ? .1 : .05) * dim})`); rg.addColorStop(1, `rgb(${col(e.tint)} / 0)`)
    g.fillStyle = rg; g.fillRect(-r, -r, 2 * r, 2 * r); g.restore()
  }

  const fade = {}
  const paint = (n, a) => {
    const key = n + a.toFixed(2)
    if (fade[key]) return fade[key]
    const lg = g.createLinearGradient(0, 0, w, 0)
    lg.addColorStop(0, `rgb(${L.pale} / ${a * .42})`); lg.addColorStop(.3, `rgb(${col(n)} / ${a * .34})`); lg.addColorStop(.72, `rgb(${col(n)} / ${a * .62})`); lg.addColorStop(1, `rgb(${col(n)} / ${a})`)
    return fade[key] = lg
  }
  const age = (t - L.born) / 1000
  // Threads that share both ends are drawn in one stroke, so a full weave costs a few strokes, not hundreds.
  const groups = new Map()
  for (const x of L.threads) {
    x.a = near(x.a, x.ga, k); x.b = near(x.b, x.gb, k)
    const id = x.from + ' ' + x.to
    let q = groups.get(id)
    if (!q) groups.set(id, q = { x, path: new Path2D(), list: [] })
    q.path.moveTo(0, x.a); q.path.bezierCurveTo(w * .46, x.a, w * .54, x.b, w, x.b); q.list.push(x)
  }
  let nth = 0
  for (const [id, { x, path, list }] of groups) {
    const want = !L.hot || (L.hot[0] === 'a' ? x.from : x.to) === L.hot[1] ? 1 : .1
    const lit = L.lit[id] = near(L.lit[id] ?? 1, want, k)
    const shown = calm.matches ? 1 : out(Math.max(0, Math.min(1, (age - nth++ * .07) / 1.2)))
    if (!shown) continue
    g.save()
    if (shown < 1) { g.beginPath(); g.rect(0, -PAD, w * shown, h + 2 * PAD); g.clip() }
    g.lineWidth = 1.15; g.strokeStyle = paint(x.tint, (dark ? .8 : .72) * Math.round(lit * 20) / 20); g.stroke(path)
    // a fine grain that drifts along, as if the threads were moving
    if (lit > .5) { g.setLineDash([2, 5]); g.lineDashOffset = calm.matches ? 0 : -t / 60; g.strokeStyle = paint(x.tint, dark ? .55 : .35); g.stroke(path); g.setLineDash([]) }
    // light runs along the threads whose time is being spent right now
    if (x.live && !calm.matches && shown === 1) for (const y of list) {
      const u = (t / 3600 + y.seed * 7) % 1.5, n = 8, len = .16
      if (u < 1 + len) for (let i = 1; i < n; i++) {
        const p = u - len + len * i / n, q = p + len / n
        if (p < 0 || q > 1) continue
        const A = bez(y.a, y.b, p), B = bez(y.a, y.b, q)
        g.strokeStyle = `rgb(${col(y.tint)} / ${(i / n) ** 2 * lit * (y.seed < .55 ? 1 : .35)})`; g.lineWidth = 1 + i / n * 1.1
        g.beginPath(); g.moveTo(A[0] * w, A[1]); g.lineTo(B[0] * w, B[1]); g.stroke()
      }
    }
    g.restore()
  }
  L.cost = performance.now() - started
  g.globalCompositeOperation = 'source-over'
  if (calm.matches) { L.on = false; return }
  requestAnimationFrame(frame)
}
