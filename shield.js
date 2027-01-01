// The shield of the VPN, drawn in points as print does it: a picture made only of how large each point is. Light falls on it
// from the upper left, a groove runs inside its rim, and the sign in the middle says how things stand. When that changes,
// every point grows or shrinks to its new size. <dot-shield mode="off|connecting|on|paused">
const W = 78, H = 90, GAP = 2.6, still = matchMedia('(prefers-reduced-motion: reduce)')
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), ease = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t) }
const line = []
{ // the outline, as a polygon: a raised middle, straight shoulders, and a point below
  const top = [], right = []
  for (let i = 0; i <= 24; i++) { const u = i / 24; top.push([W / 2 + u * (W / 2 - 1.5), 1.5 + 9.5 * (1 - Math.cos(u * Math.PI)) / 2]) }
  for (let i = 1; i <= 40; i++) { const v = i / 40, t = clamp((v - .36) / .64); right.push([W / 2 + (W / 2 - 1.5) * (1 - t ** 2.15), 11 + v * (H - 12.5)]) }
  const half = [...top, ...right]; line.push(...half, ...half.slice(1, -1).reverse().map(([x, y]) => [W - x, y]))
}
const seg = (px, py, [ax, ay], [bx, by]) => { const dx = bx - ax, dy = by - ay, t = clamp(((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy || 1)); return Math.hypot(px - ax - t * dx, py - ay - t * dy) }
function depth(x, y) {
  let d = 1e9, inside = false
  line.forEach((a, i) => { const b = line[(i + 1) % line.length]; d = Math.min(d, seg(x, y, a, b)); if (a[1] > y !== b[1] > y && x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0]) inside = !inside })
  return inside ? d : -d
}
/** How far a place is from the sign; below nothing it lies in it. */
const SIGN = {
  on: (x, y) => Math.min(seg(x, y, [26, 42], [35.5, 52]), seg(x, y, [35.5, 52], [53.5, 31])) - 3.5,
  paused: (x, y) => Math.min(seg(x, y, [39, 27], [39, 44]) - 3.5, Math.hypot(x - 39, y - 56) - 3.9),
  off: (x, y) => Math.min(Math.hypot(x - 39, y - 36) - 7.4, Math.max(Math.abs(x - 39) - 2.6 - (y - 40) * .17, 40 - y, y - 57)),
  connecting: () => 99,
}
const P = []
for (let r = 0, y = 2; y < H; y += GAP * .87, r++) for (let x = (r % 2 ? GAP / 2 : 0) + .6; x < W; x += GAP) {
  const d = depth(x, y); if (d < .7) continue
  const e = .6, nx = depth(x + e, y) - depth(x - e, y), ny = depth(x, y + e) - depth(x, y - e), n = Math.hypot(nx, ny) || 1, lit = (nx + ny * 1.2) / n / 1.56   // 1 where the rim looks to the light
  const rim = 1 - ease(4.2, 5.6, d), groove = ease(4.2, 5.4, d) * (1 - ease(7, 8.4, d)), slope = (x / W + y / H) / 2
  const plate = .3 + .42 * slope ** 1.25 + .16 * ease(39, 40, x) * (1 - slope)                                                                              // its right half lies a little in shade
  const body = rim * (.84 - .24 * lit) + groove * .2 + (1 - rim - groove) * plate
  P.push({ x, y, d, body, far: Math.hypot(x - 39, y - 42), to: Object.fromEntries(Object.entries(SIGN).map(([k, f]) => { const s = f(x, y); return [k, d < 7 ? body : s < 0 ? 1 : body * ease(0, 4.6, s)] })) })
}

class DotShield extends HTMLElement {
  static observedAttributes = ['mode']
  connectedCallback() {
    this.at ||= P.map(() => 0); this.born = performance.now()
    if (!this.c) { this.c = this.appendChild(document.createElement('canvas')); this.c.width = W * 3; this.c.height = H * 3 }
    this.run()
  }
  disconnectedCallback() { cancelAnimationFrame(this.raf); this.raf = 0 }
  attributeChangedCallback(k, a, b) { if (a !== b) { this.born = performance.now(); this.run() } }
  run() { if (this.isConnected && !this.raf) { this.seen = 0; this.raf = requestAnimationFrame(t => this.draw(t)) } }
  draw(now) {
    const g = this.c.getContext('2d'), m = SIGN[this.getAttribute('mode')] ? this.getAttribute('mode') : 'off', t = (now - this.born) / 1000, calm = still.matches, k = calm ? 1 : 1 - Math.exp(-(now - (this.last || now - 16)) / 110)
    this.last = now
    if (now - this.seen > 400) { this.seen = now; this.ink = getComputedStyle(this).color }
    g.setTransform(3, 0, 0, 3, 0, 0); g.clearRect(0, 0, W, H); g.fillStyle = this.ink; g.beginPath()
    let moved = 0
    P.forEach((p, i) => {
      let to = p.to[m]
      if (!calm && m === 'connecting') { const w = (p.far - t * 34) / 46 % 1; to = p.d < 4.6 ? p.body : p.body * .42 + .62 * Math.exp(-(((w + 1.5) % 1 - .5) ** 2) * 60) }        // rings go out from the middle
      if (!calm && m === 'on') { const b = p.x + p.y * .8 - ((t % 5.2) * 130 - 30), s = Math.exp(-b * b / 90); to += (to > .95 ? -.3 : .42) * s }                                  // and a light runs over it now and then
      const had = this.at[i], s = this.at[i] = had + (to - had) * (t * 1000 > p.far * 5 || calm ? k : 0)
      if (Math.abs(to - s) > .004) moved++
      const r = 1.42 * Math.sqrt(clamp(s, 0, 1.06)); if (r < .16) return
      g.moveTo(p.x + r, p.y); g.arc(p.x, p.y, r, 0, 7)
    })
    g.fill()
    this.raf = !calm && (moved || m === 'connecting' || m === 'on' || t < .6) ? requestAnimationFrame(t => this.draw(t)) : 0
  }
}
if (!customElements.get('dot-shield')) customElements.define('dot-shield', DotShield)
