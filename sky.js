// Everything there is as one sky of points, in depth: what many things hang on is a globe of dots, everything else a star near it.
// Trails lead from one to another, and something is always on its way along them.
const TONE = ['#d9552f', '#4766d6', '#23936c', '#b07d1e', '#8659c4', '#c2447f', '#2b8aa8', '#8a8f98']
const still = matchMedia('(prefers-reduced-motion:reduce)')
/** Points spread evenly over a globe. */
const globes = new Map()
const globe = n => { if (!globes.has(n)) globes.set(n, Array.from({ length: n }, (_, i) => { const y = 1 - 2 * (i + .5) / n, r = Math.sqrt(1 - y * y), a = i * 2.39996; return [Math.cos(a) * r, y, Math.sin(a) * r] })); return globes.get(n) }
const seed = s => { let h = 7; for (let i = 0; i < s.length; i++) h = h * 31 + s.charCodeAt(i) | 0; return (h >>> 0) / 4294967296 }

export function sky(el, key, data, on) {
  const had = el._sky
  if (had) { had.on = on; if (had.key !== key) had.set(key, data()); return had }
  const N = el._sky = { on, key: '', nodes: [], links: [], words: '', hot: null, until: Infinity, off: new Set(), pad: 0, now: 0 }, g = el.getContext('2d')
  let W = 0, H = 0, k = 1, yaw = 0, tip = 0, zoom = 1, down = null, moved = false, last = 0, drawn = 0, frame = 0, seen = true, ink = '#17171a', ground = '#fff', room = ''
  const by = new Map(), wake = () => { if (!frame) frame = requestAnimationFrame(tick) }
  N.find = s => { N.words = (s || '').trim().toLowerCase(); wake() }
  /** Only what was there by then, and only the kinds that are wanted. */
  N.show = (until, off) => { N.until = until ?? Infinity; N.off = off || new Set(); wake() }
  N.mark = id => { const had = N.nodes.find(n => n.on), n = by.get(id); if (had === n) return; if (had) had.on = false; if (n) n.on = true; wake() }
  N.set = (id, d) => {
    N.key = id; by.clear()
    const old = new Map(N.nodes.map(n => [n.id, n]))
    N.nodes = d.nodes.map(n => { const o = old.get(n.id); return { ...n, n: 0, near: new Set(), x: o ? o.x : 0, y: o ? o.y : 0, z: o ? o.z : 0, u: o ? o.u : .4, was: !!o, own: seed(n.id), vis: o ? o.vis : 0 } })
    for (const n of N.nodes) by.set(n.id, n)
    N.links = d.links.map(([a, b]) => ({ a: by.get(a), b: by.get(b) })).filter(l => l.a && l.b && l.a !== l.b)
    for (const l of N.links) { l.a.n++; l.b.n++; l.a.near.add(l.b); l.b.near.add(l.a) }
    for (const n of N.nodes) { n.hub = n.n > 3 || !!n.big; n.r = n.hub ? Math.min(30, 11 + Math.sqrt(n.n) * 2) : 2.1 + Math.min(1.6, n.n * .4) }
    families(); room = ''; arrange(); N.hot = null; wake()
  }
  /** Everything belongs to one globe, the smallest it hangs on; what hangs on none keeps company with its own kind. */
  function families() {
    const fam = new Map(), join = (key, n) => { if (!fam.has(key)) fam.set(key, { key, hub: key.near ? key : null, l: [] }); if (key !== n) { n.home = key.near ? key : null; fam.get(key).l.push(n) } }
    for (const n of N.nodes) if (n.hub) join(n, n)
    let left = N.nodes.filter(n => !n.hub)
    for (let go = 0; go < 4 && left.length; go++) left = left.filter(n => { const h = [...n.near].map(m => m.hub ? m : m.home).filter(Boolean).sort((a, b) => a.n - b.n)[0]; if (h) join(h, n); return !h })
    for (const n of left) join('*' + n.sort, n)
    for (const f of fam.values()) f.l.sort((a, b) => (b.t || 0) - (a.t || 0))
    N.fams = [...fam.values()]
    // Between globes runs one trail for all that they share.
    const t = new Map()
    for (const { a, b } of N.links) { const p = a.hub ? a : a.home, q = b.hub ? b : b.home; if (!p || !q || p === q) continue; const [x, y] = p.id < q.id ? [p, q] : [q, p], id = x.id + '|' + y.id, l = t.get(id) || { a: x, b: y, n: 0, at: seed(id), pace: .04 + .05 * seed(y.id + x.id) }; l.n++; t.set(id, l) }
    N.trunks = [...t.values()]
  }
  /** The families lie side by side, none on another, and fill the room there is. */
  function arrange() {
    const w = W - (N.pad || 0), h = H, small = W < 520; if (!W || !N.fams) return; const key = [w, h].join(); if (key === room) return; room = key
    const lone = N.fams.some(f => f.hub) ? N.fams.filter(f => !f.hub) : [], l = N.fams.filter(f => !lone.includes(f)), mx = small ? 14 : 44, top = small ? 44 : 62, foot = small ? 70 : 92, bw = w - mx * 2, bh = h - top - foot, shape = Math.max(.4, Math.min(3, bw / bh))
    for (const f of N.fams) f.c = (f.hub ? f.hub.r + (f.l.length ? 13 : 0) : 6) + 7.4 * Math.sqrt(f.l.length) + 13
    for (const f of N.fams) f.set = 0
    const o = [...l].sort((a, b) => b.c - a.c), of = new Map(l.filter(f => f.hub).map(f => [f.hub, f]))
    o.forEach((f, i) => { const a = i * 2.39996, r = i ? 46 * Math.sqrt(i) : 0; f.x = Math.cos(a) * r * Math.sqrt(shape); f.y = Math.sin(a) * r / Math.sqrt(shape) })
    for (let s = 0; s < 420; s++) {
      const q = 1 - s / 420
      for (const { a, b, n } of N.trunks) { const p = of.get(a), r = of.get(b), f = .006 * Math.min(4, Math.sqrt(n)) * q, dx = (r.x - p.x) * f, dy = (r.y - p.y) * f; p.x += dx; p.y += dy; r.x -= dx; r.y -= dy }
      for (const f of l) { f.x -= f.x * .012 * q; f.y -= f.y * .012 * q * shape }
      for (let i = 0; i < l.length; i++) for (let j = i + 1; j < l.length; j++) { const a = l[i], b = l[j]; let dx = b.x - a.x, dy = b.y - a.y; const d = Math.hypot(dx, dy) || (dx = .5, dy = .3, .6), want = a.c + b.c + 12; if (d < want) { const p = (want - d) / d * .5; a.x -= dx * p; a.y -= dy * p; b.x += dx * p; b.y += dy * p } }
    }
    const box = q => [Math.min(...l.map(f => f[q] - f.c)), Math.max(...l.map(f => f[q] + f.c))], [x0, x1] = box('x'), [y0, y1] = box('y')
    const u = Math.min(2.5, bw / (x1 - x0), bh / (y1 - y0)), my = (top - foot) / 2
    for (const f of l) { f.x = (f.x - (x0 + x1) / 2) * u; f.y = (f.y - (y0 + y1) / 2) * u; f.c *= u; f.set = 1 }
    // Room that is left goes between them.
    const wide = (q, half) => Math.min(1.9, ...l.filter(f => Math.abs(f[q]) > 4).map(f => Math.max(1, (half - f.c) / Math.abs(f[q])))), sx = l.length > 1 ? wide('x', bw / 2) : 1, sy = l.length > 1 ? wide('y', bh / 2) : 1
    for (const f of l) { f.x *= Number.isFinite(sx) ? sx : 1; f.y *= Number.isFinite(sy) ? sy : 1 }
    let grow = 2.6 / u
    for (const a of l) { grow = Math.min(grow, (bw / 2 - Math.abs(a.x)) / a.c, (bh / 2 - Math.abs(a.y)) / a.c); for (const b of l) if (a !== b) grow = Math.min(grow, Math.hypot(a.x - b.x, a.y - b.y) / (a.c + b.c)) }
    const U = u * Math.max(1, grow)
    // What hangs on nothing goes where there is most room left.
    for (const f of lone) { let best = -1e9; const c = f.c * U / u * .8; f.x = f.y = 0; for (let i = 0; i <= 24; i++) for (let j = 0; j <= 12; j++) { const x = (i / 24 - .5) * (bw - c * 2 * u), y = (j / 12 - .5) * (bh - c * 2 * u), d = Math.min(...N.fams.filter(b => b.set).map(b => Math.hypot(b.x - x, b.y - y) - b.c * U / u)) - Math.hypot(x / bw, y / bh) * 60; if (d > best) { best = d; f.x = x; f.y = y } } f.set = 1; f.c *= u }
    for (const f of N.fams) {
      const x = f.x, y = f.y + my, z = (seed(typeof f.key === 'string' ? f.key : f.key.id) - .5) * 150, r0 = f.hub ? f.hub.r + 11 + 9 / U : 6
      const set = (n, a, b, c) => { n.tx = a; n.ty = b; n.tz = c; n.tu = U; if (!n.was) { n.was = true; n.x = a * .7; n.y = b * .7; n.z = c } }
      if (f.hub) set(f.hub, x, y, z)
      f.l.forEach((n, i) => { const r = Math.sqrt(r0 * r0 + 55 * (i + .5)) * U, a = i * 2.39996 + (f.hub ? f.hub.own * 6 : 0); set(n, x + Math.cos(a) * r, y + Math.sin(a) * r, z + 26 * Math.cos(r / (f.c * U / u || 1) * 1.6)) })
    }
    wake()
  }
  const hits = n => N.words && (n.name + ' ' + (n.says || '')).toLowerCase().includes(N.words)
  function tick(t) {
    frame = 0; if (!el.isConnected || document.hidden || !seen) return
    if (t - drawn > (down || N.move ? 14 : 30)) { const d = Math.min(60, t - last || 16); last = t; drawn = t; draw(t, d) }
    if (!still.matches || down || N.move) frame = requestAnimationFrame(tick)
  }
  function draw(t, dt) {
    if (!W) return
    N.now += (N.pad - N.now) * .12
    arrange(); N.move = false
    for (const n of N.nodes) { const q = still.matches ? 1 : Math.min(1, dt * .006); for (const [a, b] of [['x', 'tx'], ['y', 'ty'], ['z', 'tz'], ['u', 'tu']]) { const d = n[b] - n[a]; if (Math.abs(d) > .02) { n[a] += d * q; if (Math.abs(d) > .6) N.move = true } } }
    // It sways and never turns its back: what you read stays where it was.
    const sway = still.matches ? 0 : 1, ya = yaw + Math.sin(t / 7000) * .13 * sway, ti = tip + Math.cos(t / 9000) * .07 * sway, cy = Math.cos(ya), sy = Math.sin(ya), ct = Math.cos(ti), st = Math.sin(ti), far = 1300, hot = N.hot, cx = (W - N.now) / 2, mid = H / 2
    const put = (x, y, z) => { const a = x * cy - z * sy, b = x * sy + z * cy, c = y * ct - b * st, e = y * st + b * ct, p = far / Math.max(200, far + e); return [cx + a * p * zoom, mid + c * p * zoom, e, p * zoom] }
    g.setTransform(k, 0, 0, k, 0, 0); g.clearRect(0, 0, W, H)
    for (const n of N.nodes) { const there = (n.t || 0) <= N.until && !N.off.has(n.sort); n.vis += ((there ? 1 : 0) - n.vis) * (still.matches ? 1 : Math.min(1, dt * .007)); const q = put(n.x, n.y, n.z); n.sx = q[0]; n.sy = q[1]; n.sz = q[2]; n.p = q[3]; n.near01 = Math.max(0, Math.min(1, .62 - q[2] / 420)); n.lit = !hot && !N.words || n === hot || !!hot?.near.has(n) || !!hits(n) }
    // the trails, and what travels on them
    const trail = (l, lit, warm, thick, runs) => {
      const { a, b } = l, d = Math.hypot(b.sx - a.sx, b.sy - a.sy), vis = Math.min(a.vis, b.vis); if (d < 4 || vis < .03) return
      const n = Math.min(120, Math.floor(d / 5.5)), z = (a.near01 + b.near01) / 2, mx = (a.sx + b.sx) / 2 + (cx - (a.sx + b.sx) / 2) * -.12, my = (a.sy + b.sy) / 2 + (mid - (a.sy + b.sy) / 2) * -.12
      const on = q => { const w = 1 - q; return [w * w * a.sx + 2 * w * q * mx + q * q * b.sx, w * w * a.sy + 2 * w * q * my + q * q * b.sy] }
      g.fillStyle = warm ? TONE[0] : ink; g.globalAlpha = (lit ? warm ? .6 : runs ? .34 : .16 : .05) * vis
      for (let i = 1; i < n; i++) { const [x, y] = on(i / n); g.fillRect(x - thick / 2, y - thick / 2, thick, thick) }
      if (!runs || !lit || still.matches) return
      const head = (l.at + t / 1000 * l.pace) % 1; g.fillStyle = b.hue || TONE[b.tone ?? 7] || ink
      for (let i = 0; i < 7; i++) { const q = head - i * 6 / d; if (q < 0) break; const [x, y] = on(q), s = 3 - i * .3; g.globalAlpha = (.4 + .55 * z) * (1 - i / 7.5) * vis; g.fillRect(x - s / 2, y - s / 2, s, s) }
    }
    const at = hot || N.nodes.find(n => n.on)
    for (const l of N.trunks) trail(l, hot ? l.a === hot || l.b === hot : l.a.lit && l.b.lit, hot && (l.a === hot || l.b === hot), Math.min(2.2, 1 + l.n * .05), true)
    if (at) for (const l of N.links) if (l.a === at || l.b === at) trail(l, true, true, 1.1)
    // far ones first
    const l = [...N.nodes].sort((a, b) => b.sz - a.sz)
    for (const n of l) {
      const tone = n.hue || (n.tone == null ? ink : TONE[n.tone % 8]), a = (n.lit ? 1 : .16) * n.vis, r = n.r * n.u * (.3 + .7 * n.vis) * n.p * (n.hub ? 1 : .86)
      if (n.vis < .02) continue
      g.fillStyle = tone
      if (n.hub) {
        const w = n.own * 6 + t * .00022 * (n.own > .5 ? 1 : -1), c = Math.cos(w), s = Math.sin(w), dots = globe(Math.round(Math.min(900, 90 + r * r * .34)))
        g.fillStyle = ground; g.globalAlpha = .86 * n.vis; g.beginPath(); g.arc(n.sx, n.sy, r + 1, 0, 6.29); g.fill(); g.fillStyle = tone
        for (const [x, y, z] of dots) { const u = x * c - z * s, v = x * s + z * c, f = .5 - v / 2, q = .8 + 1.4 * f; g.globalAlpha = a * (.12 + .88 * f) * (.6 + .4 * n.near01); g.fillRect(n.sx + u * r - q / 2, n.sy + y * r - q / 2, q, q) }
      } else {
        g.globalAlpha = a * (.6 + .4 * n.near01) * (n.ghost ? .45 : 1); const q = r * .8, e = Math.max(1, q * .82)
        g.fillRect(n.sx - e / 2, n.sy - e / 2, e, e); for (const [x, y] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) g.fillRect(n.sx + x * (e + .8) - e / 2, n.sy + y * (e + .8) - e / 2, e, e)
      }
      if (n.on) { g.strokeStyle = TONE[0]; g.lineWidth = 1.4; g.setLineDash([1.5, 3.5]); g.lineDashOffset = -t / 90; g.globalAlpha = 1; g.beginPath(); g.arc(n.sx, n.sy, r + 7, 0, 6.29); g.stroke(); g.setLineDash([]) }
    }
    // names: what is chosen, then globes from near to far, then what is close, where there is room
    const face = getComputedStyle(el).fontFamily; g.textAlign = 'center'; g.fillStyle = ink
    const taken = [], most = hot || N.words ? 24 : W > 520 ? 30 : 8
    let put1 = 0
    for (const n of l.sort((a, b) => (b === hot) - (a === hot) || !!b.on - !!a.on || (hot ? hot.near.has(b) - hot.near.has(a) : 0) || b.hub - a.hub || b.near01 + b.n * .02 - a.near01 - a.n * .02)) {
      if (put1 >= most) break
      if (!n.lit || n.vis < .5 || !n.hub && !n.on && n !== hot && !N.words && !(at && at.near.has(n) && at.near.size < 9)) continue
      g.font = (n.hub ? '600 13px ' : '500 12.5px ') + face
      const m = W < 520 ? 20 : 28, s = n.name.length > m ? n.name.slice(0, m - 1) + '…' : n.name, w = g.measureText(s).width / 2 + 5, y = n.sy + n.r * n.u * n.p + (n.on ? 23 : 17), x = Math.max(w, Math.min(W - w, n.sx))
      if (n.sx < 0 || n.sx > W || y < 12 || y > H - 4 || n !== hot && taken.some(b => x + w > b[0] && x - w < b[1] && y + 4 > b[2] && y - 12 < b[3])) continue
      taken.push([x - w, x + w, y - 12, y + 4]); put1++
      g.globalAlpha = .9; g.lineWidth = 4; g.lineJoin = 'round'; g.strokeStyle = ground; g.strokeText(s, x, y); g.globalAlpha = 1; g.fillText(s, x, y)
    }
    g.globalAlpha = 1
  }
  const over = e => { const r = el.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top; let best = null, d = 10; for (const n of N.nodes) { if (n.vis < .4) continue; const q = Math.hypot(n.sx - x, n.sy - y) - n.r * n.u * n.p; if (q < d) { d = q; best = n } } return best }
  el.onpointermove = e => {
    if (down) { if (!moved && Math.hypot(e.clientX - down.x, e.clientY - down.y) < 4) return; moved = true; yaw = Math.max(-1, Math.min(1, down.yaw - (e.clientX - down.x) * .004)); tip = Math.max(-.9, Math.min(.9, down.tip + (e.clientY - down.y) * .004)); return wake() }
    const n = over(e); if (n !== N.hot) { N.hot = n; el.style.cursor = n ? 'pointer' : 'grab'; el.title = n ? [n.name, n.says].filter(Boolean).join('\n') : ''; wake() }
  }
  el.onpointerleave = () => { if (!down) { N.hot = null; wake() } }
  el.onpointerdown = e => { if (e.button) return; el.setPointerCapture(e.pointerId); down = { x: e.clientX, y: e.clientY, yaw, tip, n: over(e) }; moved = false }
  el.onpointerup = e => { const n = down?.n; down = null; if (!moved && n) N.on.open(n.id, e); wake() }
  el.onpointercancel = () => { down = null }
  el.ondblclick = e => { if (!over(e)) { zoom = 1; tip = yaw = 0; wake() } }
  el.addEventListener('wheel', e => { e.preventDefault(); zoom = Math.min(5, Math.max(.5, zoom * Math.exp(-e.deltaY * (e.ctrlKey ? .008 : .0012)))); wake() }, { passive: false })
  const size = () => { const r = el.getBoundingClientRect(); if (!r.width) return; W = r.width; H = r.height; k = Math.min(2, devicePixelRatio || 1); el.width = Math.round(W * k); el.height = Math.round(H * k); const c = document.createElement('i'); c.style.cssText = 'display:none;color:var(--ink);background:var(--sheet)'; el.parentNode.append(c); const s = getComputedStyle(c); ink = s.color; ground = s.backgroundColor; c.remove(); draw(performance.now(), 16); wake() }
  new ResizeObserver(size).observe(el); new IntersectionObserver(l => { seen = l.at(-1).isIntersecting; if (seen) wake() }).observe(el); document.addEventListener('visibilitychange', () => el.isConnected && wake())
  N.set(key, data()); size(); return N
}
