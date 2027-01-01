// A web of things drawn in points: every thing a small round of dots, every link a dotted line. It moves only until it has found its shape.
const INK = 'light-dark(#17171a,#ececef)', TONE = ['#d9552f', '#4766d6', '#23936c', '#b07d1e', '#8659c4', '#c2447f', '#2b8aa8']
const stamps = new Map()
/** A round made of dots, drawn once for each size and colour. */
function stamp(r, tone, full, k) {
  const key = [r, tone, full, k].join()
  if (stamps.has(key)) return stamps.get(key)
  if (stamps.size > 600) stamps.clear()
  const gap = r < 5 ? 2.4 : 3, c = document.createElement('canvas'), w = Math.ceil((r + 3) * 2); c.width = c.height = Math.ceil(w * k)
  const g = c.getContext('2d'); g.scale(k, k); g.translate(w / 2, w / 2); g.fillStyle = tone; g.beginPath()
  const n = Math.ceil(r / gap)
  for (let y = -n; y <= n; y++) for (let x = -n; x <= n; x++) {
    const d = Math.hypot(x, y) * gap; if (d > r + .2) continue
    const s = gap * (full ? .47 : .3 + .16 * (1 - d / (r + 1)))
    g.moveTo(x * gap + s, y * gap); g.arc(x * gap, y * gap, s, 0, 6.29)
  }
  g.fill(); c.w = w; stamps.set(key, c); return c
}
/** `on` = { open(id, event), pick(id) }. The canvas keeps what is drawn on it, so call it as often as you like. */
export function net(el, key, data, on) {
  const had = el._net
  if (had) { had.on = on; if (had.key === key) return had; had.set(key, data()); return had }
  const N = el._net = { on, key: '', nodes: [], links: [], z: 1, x: 0, y: 0, hot: null, held: null, heat: 0, frame: 0, words: '' }
  const g = el.getContext('2d'); let W = 0, H = 0, k = 1, ink = '#17171a', faint = 0, down = null, moved = false, fitted = false
  const by = new Map(), still = matchMedia('(prefers-reduced-motion:reduce)').matches
  const wake = () => { if (!N.frame) N.frame = requestAnimationFrame(tick) }
  const size = () => { const r = el.getBoundingClientRect(); if (!r.width) return; W = r.width; H = r.height; k = Math.min(2, devicePixelRatio || 1); el.width = Math.round(W * k); el.height = Math.round(H * k); if (!fitted) fit(); wake() }
  const radius = n => Math.min(16, 3.4 + Math.sqrt(n.n) * 1.9) * (n.big || 1)
  function fit() {
    if (!N.nodes.length || !W) return
    let a = 1e9, b = 1e9, c = -1e9, d = -1e9
    for (const n of N.nodes) { a = Math.min(a, n.x); b = Math.min(b, n.y); c = Math.max(c, n.x); d = Math.max(d, n.y) }
    N.z = Math.min(1.7, Math.max(.12, Math.min(W / (c - a + 90), H / (d - b + 84)))); N.x = (a + c) / 2; N.y = (b + d) / 2
  }
  N.fit = () => { fit(); wake() }
  N.find = s => { N.words = s.trim().toLowerCase(); wake() }
  N.set = (id, d) => {
    const old = new Map(N.nodes.map(n => [n.id, n])); N.key = id; by.clear()
    N.nodes = d.nodes.map((n, i) => { const o = old.get(n.id), a = i * 2.39996, r = 9 * Math.sqrt(i + 1); return { ...n, n: 0, x: o ? o.x : Math.cos(a) * r, y: o ? o.y : Math.sin(a) * r, vx: 0, vy: 0, near: new Set() } })
    for (const n of N.nodes) by.set(n.id, n)
    N.links = d.links.map(([a, b, soft]) => ({ a: by.get(a), b: by.get(b), soft })).filter(l => l.a && l.b && l.a !== l.b)
    for (const { a, b } of N.links) { a.n++; b.n++; a.near.add(b); b.near.add(a) }
    for (const n of N.nodes) n.r = radius(n)
    N.hot = null; N.heat = old.size ? .5 : 1; fitted = old.size > 0 && fitted
    if (still || N.nodes.length > 900) { for (let i = 0; i < (N.nodes.length > 900 ? 90 : 220); i++) step(); N.heat = 0 } else if (!old.size) for (let i = 0; i < 24; i++) step()
    if (!fitted) fit(); wake()
  }
  /** One step towards rest: links pull, neighbours push, the middle holds all. */
  function step() {
    const cell = 110, grid = new Map(), h = N.heat
    for (const n of N.nodes) { const q = Math.floor(n.x / cell) + ':' + Math.floor(n.y / cell); let l = grid.get(q); if (!l) grid.set(q, l = []); l.push(n) }
    for (const n of N.nodes) {
      const cx = Math.floor(n.x / cell), cy = Math.floor(n.y / cell)
      for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) for (const m of grid.get((cx + i) + ':' + (cy + j)) || []) {
        if (m === n) continue
        let dx = n.x - m.x, dy = n.y - m.y, d = dx * dx + dy * dy; if (d > cell * cell * 1.6) continue
        if (d < .01) { dx = n.id < m.id ? .1 : -.1; dy = .1; d = .02 }
        const f = Math.min(5, (150 + (n.r + m.r) * 13) / d) * h; n.vx += dx * f * .5; n.vy += dy * f * .5
      }
      const pull = n.n ? .006 : .011; n.vx -= n.x * pull * h; n.vy -= n.y * pull * h
    }
    for (const { a, b } of N.links) {
      const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1, f = (d - 46 - a.r - b.r) / d * .13 * h, wa = b.n / (a.n + b.n), wb = 1 - wa
      a.vx += dx * f * wa * 1.4; a.vy += dy * f * wa * 1.4; b.vx -= dx * f * wb * 1.4; b.vy -= dy * f * wb * 1.4
    }
    for (const n of N.nodes) { if (n === N.held) { n.vx = n.vy = 0; continue } n.vx *= .72; n.vy *= .72; const v = Math.hypot(n.vx, n.vy), s = v > 14 ? 14 / v : 1; n.x += n.vx * s; n.y += n.vy * s }
    N.heat *= .985
  }
  function tick(t) {
    N.frame = 0
    if (!el.isConnected) return
    if (N.heat > .02) { step(); if (N.nodes.length < 350) step(); if (!fitted) fit() } else if (!fitted && N.nodes.length) fitted = true
    draw(t)
    if (N.heat > .02 || N.hot && !still || Math.abs(faint - (N.hot || N.words ? 1 : 0)) > .02) wake()
  }
  const hits = n => N.words && n.name.toLowerCase().includes(N.words)
  function draw(t) {
    ink = getComputedStyle(el).color; faint += ((N.hot || N.words ? 1 : 0) - faint) * .22
    g.setTransform(k, 0, 0, k, 0, 0); g.clearRect(0, 0, W, H)
    const X = n => (n.x - N.x) * N.z + W / 2, Y = n => (n.y - N.y) * N.z + H / 2, hot = N.hot, many = N.links.length > 1600
    g.lineCap = 'round'; g.strokeStyle = ink; g.lineWidth = many ? .5 : 1.25; g.setLineDash(many ? [] : [0, 4.4]); g.globalAlpha = (many ? .16 : .34) * (1 - faint * .6)
    g.beginPath()
    for (const { a, b } of N.links) { if (hot && (a === hot || b === hot)) continue; g.moveTo(X(a), Y(a)); g.lineTo(X(b), Y(b)) }
    g.stroke()
    if (hot) { g.globalAlpha = 1; g.strokeStyle = TONE[0]; g.lineWidth = 2; g.setLineDash([0, 5]); for (const { a, b } of N.links) { if (a !== hot && b !== hot) continue; g.lineDashOffset = still ? 0 : (a === hot ? -1 : 1) * t / 55; g.beginPath(); g.moveTo(X(a), Y(a)); g.lineTo(X(b), Y(b)); g.stroke() } g.lineDashOffset = 0 }
    g.setLineDash([])
    const zoom = Math.max(.55, Math.min(1.5, Math.sqrt(N.z)))
    for (const n of N.nodes) {
      const x = X(n), y = Y(n); if (x < -30 || y < -30 || x > W + 30 || y > H + 30) continue
      const lit = !hot && !N.words || n === hot || hot?.near.has(n) || hits(n), c = stamp(Math.round(n.r * zoom * 2) / 2, n.on ? TONE[0] : n.tone != null ? TONE[n.tone % TONE.length] : ink, n.on || n === hot, k)
      g.globalAlpha = lit ? n.ghost ? .4 : 1 : 1 - faint * .84; g.drawImage(c, x - c.w / 2, y - c.w / 2, c.w, c.w)
    }
    g.font = `500 ${el.dataset.small != null ? 11.5 : 12}px ${getComputedStyle(el).fontFamily}`; g.textAlign = 'center'; g.fillStyle = ink
    // Names stand where there is room for them, the most linked first.
    const taken = []
    for (const n of [...N.nodes].sort((a, b) => (b === hot) - (a === hot) || !!b.on - !!a.on || (hot ? hot.near.has(b) - hot.near.has(a) : 0) || b.n - a.n).slice(0, 260)) {
      const lit = !hot && !N.words || n === hot || hot?.near.has(n) || hits(n); if (!lit) continue
      const x = X(n), y = Y(n) + n.r * zoom + 14, s = n.name.length > 26 ? n.name.slice(0, 25) + '…' : n.name, w = g.measureText(s).width / 2 + 5
      if (x < -60 || y < -10 || x > W + 60 || y > H + 20) continue
      if (n !== hot && taken.some(b => x + w > b[0] && x - w < b[1] && y + 3 > b[2] && y - 12 < b[3])) continue
      taken.push([x - w, x + w, y - 12, y + 3]); g.globalAlpha = n.ghost ? .5 : .86; g.fillText(s, x, y)
    }
    g.globalAlpha = 1
  }
  const at = e => { const r = el.getBoundingClientRect(); return [(e.clientX - r.left - W / 2) / N.z + N.x, (e.clientY - r.top - H / 2) / N.z + N.y] }
  const over = e => { const [x, y] = at(e); let best = null, d = 1e9; for (const n of N.nodes) { const q = Math.hypot(n.x - x, n.y - y) - n.r; if (q < d && q < 9 / N.z) { d = q; best = n } } return best }
  el.onpointermove = e => {
    if (down) {
      if (!moved && Math.hypot(e.clientX - down.x, e.clientY - down.y) < 4) return
      moved = true; fitted = true
      if (N.held) { [N.held.x, N.held.y] = at(e); N.heat = Math.max(N.heat, .35) } else { N.x = down.cx - (e.clientX - down.x) / N.z; N.y = down.cy - (e.clientY - down.y) / N.z }
      return wake()
    }
    const n = over(e); if (n !== N.hot) { N.hot = n; el.style.cursor = n ? 'pointer' : ''; el.title = n && n.says || ''; wake() }
  }
  el.onpointerleave = () => { if (!down && N.hot) { N.hot = null; wake() } }
  el.onpointerdown = e => { if (e.button) return; el.setPointerCapture(e.pointerId); down = { x: e.clientX, y: e.clientY, cx: N.x, cy: N.y }; moved = false; N.held = over(e) }
  el.onpointerup = e => { const n = N.held; down = N.held = null; if (!moved && n) N.on.open(n.id, e); else if (!moved) N.on.open(null, e) }
  el.onpointercancel = () => { down = N.held = null }
  el.ondblclick = e => { if (!over(e)) N.fit() }
  el.addEventListener('wheel', e => { e.preventDefault(); const [x, y] = at(e), z = Math.min(4, Math.max(.08, N.z * Math.exp(-e.deltaY * (e.ctrlKey ? .008 : .0013)))); N.x = x - (x - N.x) * N.z / z; N.y = y - (y - N.y) * N.z / z; N.z = z; fitted = true; wake() }, { passive: false })
  new ResizeObserver(size).observe(el); N.set(key, data()); size()
  return N
}
