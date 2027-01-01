// Everything that was done, as the trails it left: one thread for each thing. It sets out from the agent that did it, carries a mark on the
// day it was done and leads on to the project it belongs to. Like a scent, a trail is strong while it is fresh and grows fainter with time.
const still = matchMedia('(prefers-reduced-motion:reduce)'), RED = '#d8321f', day = 86400, STEP = 5
const lane = n => n.sort === 'agents' || n.sort === 'projects', ease = x => x * x * x * (x * (x * 6 - 15) + 10), hold = (a, x, b) => Math.max(a, Math.min(b, x))
/** The mark of each kind, drawn round 0,0. The same shapes stand beside the kinds' names. */
export const SHAPE = {
  chats: r => `M${r} 0A${r} ${r} 0 1 1 ${-r} 0A${r} ${r} 0 1 1 ${r} 0Z`, tasks: r => `M${r} 0A${r} ${r} 0 1 1 ${-r} 0A${r} ${r} 0 1 1 ${r} 0Z`,
  memory: r => `M0 ${-1.5 * r}C${.5 * r} ${-.7 * r} ${r} ${-.3 * r} ${r} ${.25 * r}A${r} ${r} 0 1 1 ${-r} ${.25 * r}C${-r} ${-.3 * r} ${-.5 * r} ${-.7 * r} 0 ${-1.5 * r}Z`,
  notes: r => `M${-r * .9} ${-r * .9}H${r * .9}V${r * .9}H${-r * .9}Z`, tables: r => `M${-r} ${-r}H${-.2 * r}V${-.2 * r}H${-r}ZM${.2 * r} ${-r}H${r}V${-.2 * r}H${.2 * r}ZM${-r} ${.2 * r}H${-.2 * r}V${r}H${-r}ZM${.2 * r} ${.2 * r}H${r}V${r}H${.2 * r}Z`,
  papers: r => `M0 ${-1.25 * r}L${1.25 * r} 0L0 ${1.25 * r}L${-1.25 * r} 0Z`, pages: r => `M${-r} ${-r}L${1.1 * r} 0L${-r} ${r}Z`,
}
export const HOLLOW = new Set(['chats', 'papers'])
const paths = new Map(), shape = (k, r) => { const id = k + r; if (!paths.has(id)) paths.set(id, new Path2D((SHAPE[k] || SHAPE.notes)(r))); return paths.get(id) }

export function trails(el, key, data, on) {
  const had = el._trails
  if (had) { had.on = on; if (had.key !== key) had.set(key, data()); return had }
  const N = el._trails = { on, key: '', nodes: [], rows: [], lanes: [], words: '', hot: null, at: '', until: Infinity, off: new Set(), pad: 0, x0: 0, x1: 0, most: 0 }, g = el.getContext('2d'), base = document.createElement('canvas'), b = base.getContext('2d')
  let W = 0, H = 0, k = 1, ink = '#17171a', ground = '#fff', frame = 0, last = 0, seen = true, dirty = true, room = '', times = [], lit = null, dim = 0
  const by = new Map(), wake = () => { if (!frame) frame = requestAnimationFrame(tick) }, stir = () => { dirty = true; wake() }
  N.find = s => { s = (s || '').trim().toLowerCase(); if (s !== N.words) { N.words = s; choose() } }
  N.show = (until, off) => { N.until = until ?? Infinity; const o = [...off || []].join(); if (o !== [...N.off].join()) { N.off = new Set(off); arrange() } stir() }
  N.mark = id => { if (N.at !== (id || '')) { N.at = id || ''; choose() } }
  /** All of one day. */
  N.day = t => { if (N.span !== t) { N.span = t; choose() } }
  N.point = id => { const n = by.get(id) || null; if (n !== N.hot) { N.hot = n; choose(); N.on.hot?.(n) } }
  N.set = (id, d) => {
    const old = new Map(N.nodes.map(n => [n.id, n])), first = !old.size; N.key = id; by.clear()
    N.nodes = d.nodes.map(n => ({ ...n, near: new Set(), vis: old.get(n.id)?.vis ?? 0, late: first ? 0 : 1 })); for (const n of N.nodes) by.set(n.id, n)
    for (const [p, q] of d.links) { const x = by.get(p), y = by.get(q); if (x && y && x !== y) { x.near.add(y); y.near.add(x) } }
    N.hot = null; lit = null; arrange(); choose(); wake()
  }
  /** What is meant now: the thing under the pointer, else the chosen one, else what the words find. With an agent or a project, all its trails. */
  function choose() {
    const at = N.hot || by.get(N.at)
    lit = at ? new Set(lane(at) ? [at, ...at.near] : [at, ...[...at.near].filter(lane)]) : N.words ? new Set(N.nodes.filter(n => (n.name + ' ' + (n.says || '')).toLowerCase().includes(N.words))) : N.span ? new Set(N.nodes.filter(n => n.t >= N.span && n.t < N.span + day)) : null
    stir()
  }
  // ---- days are not equally full: a day takes the more room the more was done on it
  const where = t => { if (!times.length) return 1; const a = times[0], z = times.at(-1); let lo = 0, hi = times.length; while (lo < hi) { const m = lo + hi >> 1; if (times[m] < t) lo = m + 1; else hi = m } const p = times[lo - 1] ?? a, q = times[lo] ?? z, i = lo ? lo - 1 + (q > p ? hold(0, (t - p) / (q - p), 1) : 0) : 0; return hold(0, .3 * (z > a ? (t - a) / (z - a) : 1) + .7 * i / Math.max(1, times.length - 1), 1) }
  N.x = t => N.x0 + (N.x1 - N.x0) * where(t)
  N.time = x => { let a = (times[0] ?? Date.now() / 1000) - day, z = Date.now() / 1000; for (let i = 0; i < 40; i++) { const m = (a + z) / 2; if (N.x(m) < x) a = m; else z = m } return (a + z) / 2 }
  N.first = () => times[0]
  N.count = of => { let n = 0; for (const r of N.rows) if ((!r.n.t || r.n.t <= N.until) && (!of || r.from === of || r.to === of)) n++; return n }
  function arrange() {
    if (!W) return
    const w = W - N.pad, small = w < 620, top = small ? 104 : 126, foot = 72, h = Math.max(60, H - top - foot), L = small ? 46 : 176, R = small ? 16 : 206
    const home = n => { const l = [...n.near]; return { from: l.find(x => x.sort === 'agents'), to: l.find(x => x.sort === 'projects') } }
    let l = N.nodes.filter(n => !lane(n) && !N.off.has(n.sort)).sort((a, c) => (c.t || 0) - (a.t || 0)); N.all = l.length; l = l.slice(0, Math.floor(h / 2.6))
    times = l.map(n => n.t).filter(Boolean).sort((a, c) => a - c)
    N.x0 = L + (w - L - R) * (small ? .16 : .17); N.x1 = w - R - (w - L - R) * (small ? .1 : .25)
    const bands = new Map(); for (const n of l) { const { from, to } = home(n), id = from?.id || ''; if (!bands.has(id)) bands.set(id, { from, l: [] }); bands.get(id).l.push({ n, to }) }
    const B = [...bands.values()].sort((a, c) => !a.from - !c.from || c.l.length - a.l.length), gap = Math.min(30, h * .2 / Math.max(1, B.length - 1)), s = Math.min(20, (h - gap * (B.length - 1)) / Math.max(1, l.length)), full = s * l.length + gap * (B.length - 1)
    let y = top + Math.max(0, (h - full) / 2); N.rows = []; N.lanes = []
    const ends = new Map()
    for (const a of B) {
      const y0 = y, m = a.l.length; a.l.sort((p, q) => (p.n.t || 0) - (q.n.t || 0))
      a.l.forEach((r, i) => { const o = { n: r.n, to: r.to, from: a.from, i, m, y: y0 + (i + .5) * s, mid: y0 + m * s / 2, tall: m * s }; N.rows.push(o); if (r.to) { if (!ends.has(r.to)) ends.set(r.to, []); ends.get(r.to).push(o) } })
      y += m * s + gap
      if (a.from) N.lanes.push({ n: a.from, side: 0, x: L, y: y0 + m * s / 2, c: m })
    }
    // the names on either side keep clear of each other
    const clear = (v, need) => { v.sort((p, q) => p.y - q.y); for (let t = 0; t < 60; t++) for (let i = 1; i < v.length; i++) { const d = need - (v[i].y - v[i - 1].y); if (d > 0) { v[i - 1].y -= d / 2; v[i].y += d / 2 } } for (const p of v) p.y = hold(top - 6, p.y, H - foot + 4) }
    const left = N.lanes, right = [...ends].sort((p, q) => q[1].length - p[1].length).slice(0, Math.floor(h / 34)).map(([n, r]) => ({ n, side: 1, x: w - R, y: r.reduce((q, o) => q + o.y, 0) / r.length, c: r.length, r })); clear(left, 40); clear(right, 46)
    if (right.length > 2) { const a = Math.min(right[0].y, top + h * .1), z = Math.max(right.at(-1).y, top + h * .9); right.forEach((p, i) => { p.y = p.y * .35 + (a + (z - a) * i / (right.length - 1)) * .65 }) }
    for (const p of right) { p.r.sort((a, c) => a.y - c.y); p.r.forEach((o, i) => { o.end = p; o.slot = i - (p.r.length - 1) / 2 }) }
    N.lanes = [...left, ...right]; const start = new Map(left.map(p => [p.n, p])), fine = Math.min(.8, s * .3)
    // ---- the way of every thread, one point each few pixels
    const now = Date.now() / 1000
    for (const o of N.rows) {
      const a = start.get(o.from), e = o.end, bx = o.n.t ? N.x(o.n.t) : N.x0 + (N.x1 - N.x0) * (o.i + .5) / o.m, xa = a ? L : bx, xz = e ? w - R : bx, ph = o.mid * .011
      const wave = x => Math.sin(x * .0062 + ph + o.y * .0045) * Math.min(13, 3 + o.tall * .05) + Math.sin(x * .0137 - ph * 2 + o.y * .009) * Math.min(4, 1 + o.tall * .014)
      const row = x => o.y + wave(x), n = Math.max(1, Math.ceil((xz - xa) / STEP)), P = new Float32Array((n + 1) * 2), open = N.x0 - L + (N.x1 - N.x0) * .24
      for (let i = 0; i <= n; i++) {
        const x = xa + (xz - xa) * i / n; let q = row(x)
        if (a && x < L + open) q = a.y + (o.i - (o.m - 1) / 2) * fine + (q - a.y - (o.i - (o.m - 1) / 2) * fine) * ease(hold(0, (x - L) / open, 1))
        if (e && x > bx) q += (e.y + o.slot * 1.05 - q) * ease(hold(0, (x - bx) / (xz - bx), 1))
        P[i * 2] = x; P[i * 2 + 1] = q
      }
      o.P = P; o.bx = bx; o.f = xz > xa ? (bx - xa) / (xz - xa) : 0; o.by = a || e ? at(P, bx) : row(bx); o.fresh = o.n.t ? Math.exp(-Math.max(0, now - o.n.t) / day / 9) : .5; o.d = (xa - L) * .35 + o.i * 2
    }
    dirty = true; const id = [w, H, N.lanes.map(p => p.n.id + Math.round(p.y) + p.c)].join('|'); if (id !== room) { room = id; N.on.laid?.() }
  }
  const at = (P, x) => { const n = P.length / 2 - 1, d = n ? (P[n * 2] - P[0]) / n : 1, i = hold(0, (x - P[0]) / (d || 1), n), j = Math.min(n, Math.floor(i)), q = Math.min(n, j + 1); return P[j * 2 + 1] + (P[q * 2 + 1] - P[j * 2 + 1]) * (i - j) }
  /** One thread: fine at both ends and fuller where its mark is. */
  function thread(c, o, alpha, colour, more = 0) {
    const { P, bx } = o, n = P.length / 2, much = Math.floor(n * o.n.vis); if (much < 2) return
    const w = .5 + .55 * o.fresh + more, run = (i0, i1) => { c.beginPath(); for (let i = i0; i < i1; i++) { const d = (P[i * 2] - bx) / 34, t = (w + (1.1 + o.fresh) * Math.exp(-d * d)) / 2; c[i === i0 ? 'moveTo' : 'lineTo'](P[i * 2], P[i * 2 + 1] - t) } for (let i = i1 - 1; i >= i0; i--) { const d = (P[i * 2] - bx) / 34, t = (w + (1.1 + o.fresh) * Math.exp(-d * d)) / 2; c.lineTo(P[i * 2], P[i * 2 + 1] + t) } c.fill() }
    c.fillStyle = colour; c.globalAlpha = alpha; run(0, much)
  }
  const mark = (c, o, colour, more = 0) => { const v = hold(0, (o.n.vis - o.f * .95) * 20, 1); if (v <= 0) return; const r = (o.n.sort === 'chats' ? 2.5 : 3.1) + more, p = shape(o.n.sort, r); c.save(); c.translate(o.bx, o.by); c.scale(v, v); c.globalAlpha = 1; if (HOLLOW.has(o.n.sort)) { c.fillStyle = ground; c.fill(p); c.strokeStyle = colour; c.lineWidth = 1.15; c.globalAlpha = .42 + .58 * o.fresh; c.stroke(p) } else { c.fillStyle = ground; c.fill(shape(o.n.sort, r + 1.3)); c.fillStyle = colour; c.globalAlpha = .55 + .45 * o.fresh; c.fill(p) } c.restore() }
  function still_() {
    b.setTransform(k, 0, 0, k, 0, 0); b.clearRect(0, 0, W, H)
    for (const o of N.rows) thread(b, o, .15 + .6 * o.fresh, ink)
    for (const o of N.rows) mark(b, o, o.n.live ? RED : ink)
  }
  function tick(t) {
    frame = 0; if (!el.isConnected || document.hidden || !seen || !W) return
    const d = Math.min(50, t - last || 16); last = t; let go = false
    for (const o of N.rows) {
      const n = o.n, to = !n.t || n.t <= N.until ? 1 : 0; if (n.vis === to) continue
      if (n.late < 1 && to) { n.late += d / (200 + o.d * 1.6); go = true; continue }
      n.vis = still.matches ? to : to ? Math.min(1, n.vis + d / 620) : Math.max(0, n.vis - d / 260); dirty = go = true
    }
    const want = lit ? 1 : 0; if (dim !== want) { dim = still.matches ? want : want ? Math.min(1, dim + d / 130) : Math.max(0, dim - d / 180); go = true }
    if (dirty) { still_(); dirty = false }
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, el.width, el.height); g.globalAlpha = 1 - .8 * dim; g.drawImage(base, 0, 0); g.setTransform(k, 0, 0, k, 0, 0)
    const one = N.hot && !lane(N.hot) ? N.hot : !N.hot && by.get(N.at) && !lane(by.get(N.at)) ? by.get(N.at) : null
    if (lit) for (const o of N.rows) if (lit.has(o.n) && o.n.vis > 0) { const red = o.n === one; thread(g, o, dim * (red ? 1 : .35 + .55 * o.fresh), red ? RED : ink, red ? .7 : .2); mark(g, o, red || o.n.live ? RED : ink, red ? 1.6 : .3) }
    // the time above the scale
    const cut = N.until < Infinity ? N.x(N.until) : 0, line = (x, y, c, a) => { g.globalAlpha = a; g.fillStyle = c; g.fillRect(Math.round(x * k) / k, y, 1, H - y) }
    if (cut) line(cut, 92, RED, .9)
    const o1 = one && N.rows.find(o => o.n === one); if (o1) line(o1.bx, o1.by + 7, RED, .45 * dim)
    // what is fresh still moves: a short dash runs from the agent to its mark; what is being worked on goes round
    if (!still.matches) { let n = 0; for (let i = N.rows.length - 1; i >= 0; i--) { const o = N.rows[i]; if (!o.n.live && (o.fresh < .8 || n++ > 13) || o.n.vis < 1 || lit && !lit.has(o.n) || !o.from) continue; const a = o.P[0], q = (t / (5200 + (o.i * 977) % 3800) + (o.i * .381) % 1) % 1, x = a + (o.bx - a) * q; g.fillStyle = o.n.live ? RED : ink; for (let j = 0; j < 5; j++) { const X = x - j * 2.6; if (X < a) break; g.globalAlpha = (1 - j / 5) * Math.min(1, (1 - q) * 8, q * 8) * .95; g.beginPath(); g.arc(X, at(o.P, X), 1.5 - j * .18, 0, 6.29); g.fill() } go = true } }
    g.globalAlpha = 1; if (go) frame = requestAnimationFrame(tick)
  }
  const over = e => { const r = el.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top; let best = null, d = 9; for (const o of N.rows) { if (o.n.vis < .9) continue; const q = Math.hypot(o.bx - x, o.by - y) - 5; if (q < d) { d = q; best = o.n } } if (best) return best; d = 6; for (const o of N.rows) { const n = o.P.length; if (o.n.vis < .9 || x < o.P[0] || x > o.P[n - 2]) continue; const q = Math.abs(at(o.P, x) - y); if (q < d) { d = q; best = o.n } } return best }
  el.onpointermove = e => { const n = over(e); if (n !== N.hot) { N.hot = n; el.style.cursor = n ? 'pointer' : ''; choose(); N.on.hot?.(n) } }
  el.onpointerleave = () => { if (N.hot) { N.hot = null; choose(); N.on.hot?.(null) } }
  el.onclick = e => { const n = over(e); N.on.open(n ? n.id : '', e) }
  const size = () => { const r = el.getBoundingClientRect(); if (!r.width) return; W = r.width; H = r.height; k = Math.min(2.5, devicePixelRatio || 1); for (const c of [el, base]) { c.width = Math.round(W * k); c.height = Math.round(H * k) } const c = document.createElement('i'); c.style.cssText = 'display:none;color:var(--ink);background:var(--sheet)'; el.parentNode.append(c); const s = getComputedStyle(c); ink = s.color; ground = s.backgroundColor; c.remove(); arrange(); N.on.sized?.(); stir() }
  N.room = p => { if (N.pad !== p) { N.pad = p; arrange(); stir() } }
  new MutationObserver(() => el.isConnected && size()).observe(document.documentElement, { attributeFilter: ['data-theme'] }); new ResizeObserver(size).observe(el); new IntersectionObserver(l => { seen = l.at(-1).isIntersecting; if (seen) wake() }).observe(el); document.addEventListener('visibilitychange', () => el.isConnected && wake())
  N.set(key, data()); size(); return N
}
