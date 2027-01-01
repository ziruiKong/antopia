// One field of points for the opening and the first settings. It is never cut: every figure is a question asked of the same grid ("how
// large is the point here, and is it ink or red?"), and between two figures the points themselves travel to their new places.
const { sin, cos, abs, hypot, atan2, min, max, floor, round, sqrt, PI, exp } = Math
const fr = x => x - floor(x), cl = x => x < 0 ? 0 : x > 1 ? 1 : x, st = (a, b, x) => { x = cl((x - a) / (b - a)); return x * x * (3 - 2 * x) }, mix = (a, b, k) => a + (b - a) * k
const rnd = (x, y) => fr(sin(x * 127.1 + y * 311.7) * 43758.5453)
function noise(x, y) { const a = floor(x), b = floor(y), u = st(0, 1, x - a), v = st(0, 1, y - b); return mix(mix(rnd(a, b), rnd(a + 1, b), u), mix(rnd(a, b + 1), rnd(a + 1, b + 1), u), v) }
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches

/** cv: the canvas over the whole page. word: the name as a picture. edge: where the message box stands, and how round it is. */
export function field(cv, word, edge) {
let raf = 0, SIGNS = []
const gl = cv.getContext('webgl', { antialias: false, powerPreference: 'low-power' })
if (!gl || gl.isContextLost()) return null
let W = 1, H = 1, P = 7.5, COLS = 1, ROWS = 1, OX = 0, OY = 0, DPR = 1, narrow = false
let V = 0, C = 0                                   // the answer of a figure for one point: size and redness, both 0 to 1
let vals = new Float32Array(1), reds = new Float32Array(1), buf = new Float32Array(5), used = 0

// ---- drawing ----
const prog = (() => {
  const make = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); return o }, p = gl.createProgram()
  gl.attachShader(p, make(gl.VERTEX_SHADER, `attribute vec2 at;attribute vec3 how;uniform vec2 size;uniform float dpr;varying vec3 h;varying float r;
    void main(){h=how;r=how.x*dpr;gl_Position=vec4(at.x/size.x*2.-1.,1.-at.y/size.y*2.,0,1);gl_PointSize=r*2.+2.;}`))
  gl.attachShader(p, make(gl.FRAGMENT_SHADER, `precision mediump float;varying vec3 h;varying float r;
    void main(){float d=length(gl_PointCoord-.5)*(r*2.+2.);float a=clamp(r+.5-d,0.,1.)*min(1.,r*1.6)*h.z;gl_FragColor=vec4(mix(vec3(.09,.09,.102),vec3(.878,.078,.176),h.y)*a,a);}`))
  gl.linkProgram(p); gl.useProgram(p); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
  const a = gl.getAttribLocation(p, 'at'), b = gl.getAttribLocation(p, 'how'); gl.enableVertexAttribArray(a); gl.enableVertexAttribArray(b); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 20, 0); gl.vertexAttribPointer(b, 3, gl.FLOAT, false, 20, 8)
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.clearColor(0, 0, 0, 0)
  return { size: gl.getUniformLocation(p, 'size'), dpr: gl.getUniformLocation(p, 'dpr') }
})()
const put = (x, y, r, red, a) => { if ((used + 1) * 5 > buf.length) { const n = new Float32Array(buf.length * 2); n.set(buf); buf = n } const i = used++ * 5; buf[i] = x; buf[i + 1] = y; buf[i + 2] = r; buf[i + 3] = red; buf[i + 4] = a }

// ---- pictures as points ----
const pad = document.createElement('canvas').getContext('2d', { willReadFrequently: true })
/** How much of every cell of a w by h grid the drawing covers. */
function cover(w, h, draw, F = 4, sign = false) {
  if (pad.canvas.width !== w * F || pad.canvas.height !== h * F) { pad.canvas.width = w * F; pad.canvas.height = h * F } else pad.clearRect(0, 0, w * F, h * F)
  pad.save(); pad.scale(F, F); pad.fillStyle = pad.strokeStyle = '#000'; draw(pad); pad.restore()
  const d = pad.getImageData(0, 0, w * F, h * F).data, o = new Float32Array(w * h)
  for (let y = 0; y < h * F; y++) for (let x = 0, i = y * w * F * 4 + 3; x < w * F; x++, i += 4) if (d[i] && !(sign && d[i - 1] + d[i - 2] + d[i - 3] > 720)) o[floor(y / F) * w + floor(x / F)] += d[i]
  for (let i = 0; i < o.length; i++) o[i] /= 255 * F * F
  return o
}

// ---- figures ----
const K = { join: 0, scan: 0, known: 0, past: 1, start: 1, note: 0, open: 0, look: 0, on: Array(9).fill(0), hover: Array(9).fill(0), old: 1, grow: 0, typed: 0, free: 1, load: 0, sweep: 0 }      // what the person chose; the figures follow it
const now = JSON.parse(JSON.stringify(K)), spin = [0, 1.05, 2.1, 3.14, 4.19, 5.24]
let wordBox = { w: 1, h: 1 }
const SHAPE = {
  /** One point, and what comes of it. The front runs outwards over the whole page and leaves the grid behind it. */
  birth: { mid: true, all: true, speed: 1, at(x, y, t) {
    const d = hypot(x, y), one = d < .004 ? st(.1, .7, t) * 2.7 * st(1.75, 1, t) : 0, q = max(0, t - .75), f = q * q * 1.5 + q * .55, w = .09 + f * .07
    V = max(one, q > 0 ? st(0, .25, f - d) * .15 + exp(-(((d - f) / w) ** 2)) * .78 * st(3.2, .6, f) + exp(-(((d - f + .42) / (w * .8)) ** 2)) * .26 * st(2.6, .4, f) : 0); C = one > .16 ? 1 : exp(-(((d - f) / (w * .32)) ** 2)) * st(1.2, .1, f)
  } },
  word: { mid: true, make() { const w = min(W * (narrow ? .84 : .62), 1080) / P | 0, h = Math.ceil(w * 100 / 565.4) + 1; wordBox = { w, h, x: round((COLS - w) / 2), y: round((ROWS - h) / 2) }; this.map = cover(w, h, c => c.drawImage(word, 0, .5, w, w * 100 / 565.4)) },
    cell(i, j, t) { const a = i - wordBox.x, b = j - wordBox.y; V = C = 0; if (a < 0 || b < 0 || a >= wordBox.w || b >= wordBox.h) return; const m = this.map[b * wordBox.w + a]; if (m < .06) return; const s = exp(-((((a + b * .8) / wordBox.w - (t - .1) * 1.15) / .05) ** 2)); V = m ** .6 * (.94 - s * .34); C = s > .45 ? 1 : 0 } },
  /** Sign in: a print. While GitHub is asked, a line reads it. */
  print: { box: [.8, 1.02], at(x, y, t) {
    const e = hypot(x / .74, y / .98); V = C = 0; if (e > 1) return
    const n = noise(x * 2.1 + 3, y * 2.1 + 8) - .5, Y = y + .12, u = hypot(x * 1.1, Y < 0 ? Y * .94 : Y * .5) + n * .13, a = atan2(Y, x)
    const r = sin(u * 56 + a * (u < .2 ? 1 : 0) + sin(t * .6) * .55), gap = st(.24, .3, noise(floor(u * 56 / 6.2832 + .25) * 7.3, a * 2.4 + 20)), edge = st(1, .93, e)
    V = st(-.35, .5, r) * .88 * edge * gap
    const line = -1.1 + fr(t * .62) * 2.2, s = exp(-(((y - line) / .055) ** 2)) * now.scan; V = max(V * (1 - now.scan * .45), s * .8 * edge * (r > -.2 ? 1 : .35)); C = max(s > .3 ? 1 : 0, now.known * st(.2, -.2, abs(u - now.known * 1.3) - .1) * (1 - st(.9, 1, now.known)))
  } },
  /** Permissions: the iris of a camera. Every yes lights its own part of the ring and lets the blades open further. */
  gate: { box: [1.02, 1.02], pre() {
    const n = 8, yes = now.past + now.start + now.note, a = mix(.13 + yes * .085, .68, now.open), rot = -.5 + a * 1.9; this.a = a; this.w = P / U
    this.l = Array.from({ length: n }, (_, k) => { const q = rot + k * 2 * PI / n; return [cos(q), sin(q)] }); this.lit = [1, 1, now.past, now.start, now.note]
  }, at(x, y, t) {
    const d = hypot(x, y), w = this.w; V = C = 0; if (d > 1.01) return
    if (d > .9) { const q = fr(atan2(x, -y) / (2 * PI)) * 5, k = floor(q) % 5, f = q - floor(q); if (f < .035 || f > .965) return; const on = this.lit[k], run = fr(q / 5 - t * .09); V = mix(.2, .8 + .15 * st(.2, 0, run), on); return }
    if (d > .845) return
    const l = this.l, n = l.length; let k = -1, far = 0, top = -9
    for (let i = 0; i < n; i++) { const p = x * l[i][0] + y * l[i][1] - this.a; if (p > top) top = p; if (p < 0) continue; const m = l[(i + 1) % n], q = x * m[0] + y * m[1] - this.a; if (q < 0) { k = i; far = -q } }
    if (k < 0) { if (now.open > .02 && top > -w * 1.5) { V = .9 * now.open; C = 1 } else if (d < .066 * (1 - now.open)) { V = .95; C = 1 } return }
    if (far < w * .8 || top < w * .5) return
    V = mix(.94, .3, st(0, .62, far)) * (1 + .05 * sin(t * 1.2 + k * PI / 4 * 2))
  } },
  /** This computer and the page, and what goes between them once you have said yes. */
  link: { box: [1.14, .8], make() { const w = this.w = round(U * 2.24 / P), h = this.h = round(U * 1.5 / P), k = w / 112; this.map = cover(w, h, c => { c.translate(w / 2, h / 2); c.scale(k, k); c.lineWidth = 2.6; c.lineJoin = 'round'
      c.beginPath(); c.roundRect(-52, -26, 50, 35, 4); c.stroke(); c.fillRect(-33, 9, 12, 8); c.beginPath(); c.roundRect(-40, 17, 26, 3, 1.5); c.fill(); c.globalAlpha = .4; for (const [y, l] of [[-18, 28], [-11, 36], [-4, 20]]) c.fillRect(-45, y, l, 2.4)
      c.globalAlpha = 1; c.beginPath(); c.roundRect(18, -20, 34, 40, 4); c.stroke(); c.fillRect(18, -12, 34, 2.4); c.globalAlpha = .4; for (const y of [-5, 1, 7]) c.fillRect(24, y, 22, 2.4) }) },
    at(x, y, t) {
      const { w, h } = this, k = w / 112, a = round(x * U / P + w / 2), b = round(y * U / P + h / 2), m = a >= 0 && b >= 0 && a < w && b < h ? this.map[b * w + a] : 0; V = C = 0
      if (m > .1) { V = min(.95, m ** .6) * mix(.62, 1, now.join); return }
      const q = (a - w / 2) / k; if (b !== round(h / 2 - 7 * k) || q < 1 || q > 15) return
      const p = fr(q / 15 - t * mix(.55, .9, now.join)), on = max(now.scan, now.join); V = mix(.3, p > .6 ? .95 : .3, on); C = on > .4 && p > .6 ? 1 : 0
    } },
  /** Agents: their own signs in points. Those that work here are joined by a line on which something is always on its way. */
  crew: { box: [1.04, 1.04], make() {
      const l = SIGNS.slice(0, 9), c = this.c = l.length > 4 ? 3 : l.length > 1 ? 2 : 1, s = this.s = c > 2 ? .7 : c > 1 ? .56 : 0; this.n = round(U * (c > 2 ? .44 : c > 1 ? .62 : 1.1) / P); const n = this.n
      this.map = l.map(i => cover(n, n, x => { const k = min(n / i.width, n / i.height); x.drawImage(i, (n - i.width * k) / 2, (n - i.height * k) / 2, i.width * k, i.height * k) }, 4, true))
      this.at0 = l.map((_, i) => [(i % c - (c - 1) / 2) * (c > 2 ? .7 : 1.12), (floor(i / c) - (Math.ceil(l.length / c) - 1) / 2) * (c > 2 ? .7 : 1.12)])
    }, at(x, y, t) {
      V = C = 0; const { n, c } = this, s = now.look ? exp(-(((x + y * .25 - (fr(t * .75) * 2.8 - 1.4)) / .13) ** 2)) * now.look : 0
      for (let k = 0; k < this.at0.length; k++) {
        const [X, Y] = this.at0[k], a = round((x - X) * U / P + n / 2), b = round((y - Y) * U / P + n / 2); if (a < 0 || b < 0 || a >= n || b >= n) continue
        const m = this.map[k][b * n + a]; if (m > .08) { V = m ** .7 * mix(.27, .93, now.on[k] * (1 - now.look * .8)) * (1 + now.hover[k] * .07 * sin(t * 6 - a * .3)); V = max(V, s * .95 * m); C = s > .35 ? 1 : 0 } return
      }
      // between neighbours in a row and in a column
      const d = c > 2 ? .7 : 1.12, w = P / U * .5; for (let k = 0; k < this.at0.length; k++) {
        const [X, Y] = this.at0[k], right = (k + 1) % c && k + 1 < this.at0.length ? k + 1 : -1, down = k + c < this.at0.length ? k + c : -1
        const h = right >= 0 && abs(y - Y) < w && x > X && x < X + d, v = down >= 0 && abs(x - X) < w && y > Y && y < Y + d; if (!h && !v) continue
        const both = now.on[k] * now.on[h ? right : down] * (1 - now.look), p = fr((h ? x - X : y - Y) / d * .5 - t * .22 + k * .5); V = .16 + both * (p > .86 ? .72 : .1); C = p > .86 && both > .5 ? 1 : 0; return
      }
    } },
  /** The project: a folder. One that exists has its pages, and copies of them are taken out and put back; a new one waits for its first. */
  tree: { box: [1.02, .92], pre(dt, t) {
    const w = this.w = round(U * 2.04 / P), h = this.h = round(U * 1.84 / P), k = w / 102, old = now.old, up = st(.1, .9, now.grow), first = 1 - old
    const rise = i => { const p = fr(t / 6.4 + i * .27); return st(.0, .16, p) * st(.62, .46, p) }, open = .5 + .5 * up
    const page = (c, x, y, W, lines, a) => { c.save(); c.globalCompositeOperation = 'destination-out'; c.beginPath(); c.roundRect(x - 1.7, y - 1.7, W + 3.4, 80, 4); c.fill(); c.globalCompositeOperation = 'source-over'; c.globalAlpha = a; c.lineWidth = 1.55; c.beginPath(); c.roundRect(x, y, W, 76, 2.6); c.stroke(); c.globalAlpha = a * .62; c.lineWidth = 1.5
      lines.forEach((l, n) => { c.beginPath(); c.moveTo(x + 6, y + 8 + n * 5.4); c.lineTo(x + 6 + (W - 12) * l, y + 8 + n * 5.4); c.stroke() }); c.restore() }
    const front = c => { c.beginPath(); c.moveTo(-45 - open * 2.4, -5); c.quadraticCurveTo(-45 - open * 2.4, -9, -41, -9); c.lineTo(41, -9); c.quadraticCurveTo(45 + open * 2.4, -9, 45 + open * 2.4, -5); c.lineTo(42, 34); c.quadraticCurveTo(41.5, 38, 37.5, 38); c.lineTo(-37.5, 38); c.quadraticCurveTo(-41.5, 38, -42, 34); c.closePath() }
    const set = c => { c.translate(w / 2, h * .5 + 8.5 * k); c.scale(k, k); c.lineCap = c.lineJoin = 'round' }, rx = mix(-23, -2, old), ry = -27 - up * mix(13 + sin(t * 1.3) * 1.4, 3 + rise(2) * 20, old)
    this.map = cover(w, h, c => { set(c)
      c.globalAlpha = .5; c.beginPath(); c.moveTo(-42, 34); c.lineTo(-42, -25); c.quadraticCurveTo(-42, -29, -38, -29); c.lineTo(-19, -29); c.quadraticCurveTo(-16.5, -29, -15, -27); c.lineTo(-11.5, -22); c.lineTo(38, -22); c.quadraticCurveTo(42, -22, 42, -18); c.lineTo(42, 34); c.fill(); c.globalAlpha = 1
      const gone = first * 46; page(c, -35, -27 - up * (6 + rise(0) * 17) + gone, 44, [.7, 1, .85, .5], .95); page(c, -21, -27 - up * (3 + rise(1) * 21) + gone, 44, [1, .6, .9, .75], .95); page(c, rx, ry, mix(46, 37, old), [], 0); c.save()
      c.globalCompositeOperation = 'destination-out'; front(c); c.lineWidth = 3.4; c.stroke(); c.fill(); c.restore()
      const G = c.createLinearGradient(-20, -9, 8, 38), lo = mix(.13, .34, old); G.addColorStop(0, `rgba(0,0,0,${lo})`); G.addColorStop(1, `rgba(0,0,0,${mix(.42, 1, old)})`); c.fillStyle = G; front(c); c.fill()
      c.globalCompositeOperation = 'destination-out'; c.beginPath(); c.roundRect(-35, 27.4, mix(9, 25, old), 3.4, 1.7); c.fill()
    })
    this.red = cover(w, h, c => { set(c); page(c, rx, ry, mix(46, 37, old), [.8 * old, 1 * old, .65 * old].filter(v => v > .1), 1)
      if (first > .05) { const X = rx + 6.5, Y = ry + 10, n = 33 * now.typed; c.globalAlpha = first; c.lineWidth = 1.8; if (n > .6) { c.beginPath(); c.moveTo(X, Y); c.lineTo(X + n, Y); c.stroke() } if (fr(t * .9) < .58) { c.lineWidth = 2.2; c.beginPath(); c.moveTo(X + n + (n > .6 ? 3 : 0), Y - 4); c.lineTo(X + n + (n > .6 ? 3 : 0), Y + 4); c.stroke() } c.globalAlpha = 1 }
      c.globalCompositeOperation = 'destination-out'; front(c); c.lineWidth = 3.4; c.stroke(); c.fill() })
  }, at(x, y) {
    const { w, h } = this, a = round(x * U / P + w / 2), b = round(y * U / P + h / 2); V = C = 0; if (a < 0 || b < 0 || a >= w || b >= h) return
    const q = this.red[b * w + a], m = this.map[b * w + a]; if (q > .1) { V = min(.95, q ** .6); C = 1 } else if (m > .07) V = min(.95, m ** .62)
  } },
  /** How much on their own: four strands, one for each agent. Apart and halting, woven together, or running free; all of them end at you. */
  orbit: { box: [1.16, .86], ph: 0, pre(dt) {
    const f = now.free; this.m = st(0, 1, f); this.g = st(1, 2, f); this.ph += dt * mix(.5, mix(1.15, 1.9, this.g), this.m); this.w = P / U
  }, at(x, y) {
    V = C = 0; const R = .12, X0 = .98; if ((x - X0) ** 2 + y * y < R * R) { V = .95; C = 1; return } if ((x - X0) ** 2 + y * y < (R + this.w * 1.7) ** 2 || x > X0) return
    const u = (x + 1.14) / (X0 + 1.14); if (u < 0) return
    const { m, g, ph } = this, env = sqrt(max(0, 1 - u ** 5)) * mix(1, st(-.1, .4, u), g * .35), A = mix(.4, .74, g), h = mix(.055, mix(.088, .105, g), m) * mix(.55, 1, env), fade = st(0, .1, u); let top = -9
    for (let i = 0; i < 4; i++) {
      const q = x * mix(3.6, 2.7, g) - ph * 1.5 + i * PI / 2 * mix(1, .62, g), z = cos(q) * m + i * .01, yy = mix((i - 1.5) * .42, A * sin(q) + g * .12 * sin(x * 5 - ph * 2.1 + i), m) * env, k = 1 / sqrt(1 + (A * mix(3.6, 2.7, g) * cos(q) * m * env) ** 2), d = abs(y - yy) * max(k, .42)
      if (d > h + this.w * .9 || z < top) continue
      top = z; if (d > h) { V = 0; continue }
      const p = fr(x * .9 - ph * .32 + i * .37), halt = mix(st(.0, .05, p) * st(.72, .66, p), 1, m), lit = mix(.8, .5 + .42 * (z + 1) / 2, m)
      V = lit * halt * fade * (1 - .3 * m * (d / h) ** 2)
    }
  } },
  /** The last things arrive: a number and a ring. */
  count: { box: [1, 1], n: -1, pre() { const n = floor(now.load * 100 + .5); if (n === this.n && this.u === U) return; this.n = n; this.u = U; const s = this.s = round(U * 1.36 / P); this.map = cover(s, s, c => { c.font = `600 ${s * (n > 99 ? .5 : .62)}px "Segoe UI Variable Display","Segoe UI",sans-serif`; c.textAlign = 'center'; c.textBaseline = 'alphabetic'; c.letterSpacing = '-0.04em'; c.fillText(n, s / 2, s * (n > 99 ? .68 : .72)) }) },
    at(x, y, t) {
      const d = hypot(x, y); V = C = 0
      if (d > .8 && d < .98) { const q = fr(atan2(x, -y) / (2 * PI) + 1), on = q < now.load, tick = fr(q * 60) < .52; if (tick) { V = on ? .84 : .16; C = on && now.load - q < .035 && now.load < .995 ? 1 : 0 } return }
      const a = round(x * U / P + this.s / 2), b = round(y * U / P + this.s / 2); if (a >= 0 && b >= 0 && a < this.s && b < this.s) { const m = this.map[b * this.s + a]; if (m > .1) V = m ** .7 * .95 }
    } },
  /** Everything is here: the ant the program is named after brings the last thing. It walks, stops, feels about, and looks at the pointer. */
  ant: { box: [1.12, .78], ph: 0, look: 0, pre(dt, t) {
    const w = this.w = round(U * 2.2 / P), h = this.h = round(U * 1.6 / P), k = this.k = w / 108, c0 = fr(t / 4.6), pace = st(0, .07, c0) * st(.66, .56, c0), ph = this.ph += dt * pace * 1.15, rest = 1 - pace
    const HX = 20.5, HY = -41 - rest * 1.2 + sin(ph * 4 * PI) * .5, aim = mouse.k > .05 ? max(-.5, min(.42, atan2(mouse.y - CY + U * .22, max(60, mouse.x - CX - U * .42)))) * mouse.k : sin(t * .9) * .05 - rest * .16 * (.5 + .5 * sin(t * 2.1)); this.look += (aim - this.look) * (1 - exp(-dt * 7)); const L = this.look
    const at = (x, y) => [HX + x * cos(L) - y * sin(L), HY + x * sin(L) + y * cos(L)]; this.red = at(15.4, 5.6)
    this.map = cover(w, h, c => {
      c.translate(w / 2 - k * .5, h * .87); c.scale(k, k); c.lineCap = c.lineJoin = 'round'
      const bob = sin(ph * 4 * PI) * .5, line = (l, q) => { c.lineWidth = q; c.beginPath(); l.forEach((p, n) => n ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); c.stroke() }, egg = (x, y, a, b, r = 0) => { c.beginPath(); c.ellipse(x, y, a, b, r, 0, 7); c.fill() }
      const leg = (hx, hy, foot, a, b, off, q) => {                                          // hip, knee held high, foot set down; three feet always stand
        const p = fr(ph + off), g = p < .6 ? .5 - p / .6 : -.5 + st(0, 1, (p - .6) / .4), fx = foot + g * 9, fy = p < .6 ? 0 : -sin((p - .6) / .4 * PI) * 5.5, dx = fx - hx, dy = fy - hy, d = min(hypot(dx, dy), a + b - .1), m = (a * a - b * b + d * d) / (2 * d), n = sqrt(max(0, a * a - m * m)), e = dx < 0 ? 1 : -1, D = hypot(dx, dy)
        const kx = hx + dx / D * m - dy / D * n * e, ky = hy + dy / D * m + dx / D * n * e; line([[hx, hy], [kx, ky]], q * 1.25); line([[kx, ky], [fx - 2.2 * -e * .6, fy - 2.4], [fx - e * 1.6, fy]], q)
      }
      c.globalAlpha = .34; leg(8, -29 + bob, 27, 15, 26, .5, 1.5); leg(3, -27 + bob, -2, 14, 22, 0, 1.5); leg(-3, -26 + bob, -23, 15, 25, .5, 1.5); c.globalAlpha = 1
      c.save(); c.translate(-10, -28.5 + bob); c.rotate(-.02 + sin(t * 1.7) * .025 + rest * .05)            // the hind body: a drop with two rings and light on its back
      const G = c.createLinearGradient(-14, -11, -18, 10); G.addColorStop(0, 'rgba(0,0,0,.26)'); G.addColorStop(.5, 'rgba(0,0,0,.8)'); G.addColorStop(1, '#000'); c.fillStyle = G; c.beginPath(); c.moveTo(0, 1); c.bezierCurveTo(-4, -11, -20, -14, -34, 3); c.bezierCurveTo(-24, 12, -6, 12, 0, 1); c.fill(); c.fillStyle = '#000'
      c.globalCompositeOperation = 'destination-out'; for (const x of [-11.5, -20.5]) { c.lineWidth = 1.7; c.beginPath(); c.moveTo(x + 1.5, -13); c.quadraticCurveTo(x - 3.6, 0, x + 1.5, 13); c.stroke() } c.restore()
      egg(-7.4, -28 + bob, 2.1, 3.9, .15); c.save(); c.translate(3, -30 + bob); c.rotate(-.42); egg(-2, 1, 7, 4); egg(5.4, -.6, 6, 4.9); c.restore(); line([[10, -34 + bob], [HX - 5, HY + 2.5]], 3.4)
      leg(8.5, -30 + bob, 33, 16, 27, 0, 2); leg(3.5, -27.5 + bob, 9, 14, 23, .5, 2); leg(-2.5, -26 + bob, -31, 19, 26, 0, 2)
      c.save(); c.translate(HX, HY); c.rotate(L); c.beginPath(); c.moveTo(-8, -1.5); c.bezierCurveTo(-8.5, -9, 1, -10, 5.5, -5.6); c.bezierCurveTo(9, -2.6, 11.5, 1, 11, 4); c.bezierCurveTo(8, 7.4, -7, 8.5, -8, -1.5); c.fill()
      c.lineWidth = 1.7; c.beginPath(); c.moveTo(9.5, 1.6); c.quadraticCurveTo(14, -.6, 17, 1.6); c.stroke(); c.beginPath(); c.moveTo(8.5, 5.4); c.quadraticCurveTo(11, 10, 15, 10.4); c.stroke()
      const blink = st(.985, .97, fr(t / 3.1)) || .12; c.globalCompositeOperation = 'destination-out'; egg(3.4, -2.4, 1.75, 2.7 * max(.2, blink), .5); c.globalCompositeOperation = 'source-over'
      for (const [o, q, A] of [[1.9, 1.4, .5], [0, 1.7, 1]]) { const f = sin(t * (2.6 + rest * 3) + o * 1.7), g = sin(t * 1.9 + o); c.globalAlpha = A; line([[4 - o, -6.5], [8.5 - o * 1.6 + g * .8, -17 - o * .4], [17 - o + g, -18.5 + f * 2 - o], [26.5 - o * 1.4, -13.5 + f * 4.4 - o * 2.2]], q) } c.restore()
    })
  }, at(x, y) {
    const { w, h, k } = this, g = round(h * .87), a = round(x * U / P + w / 2), b = round(y * U / P + h * .87 - 31 * k), q = b - g - 1; V = C = 0
    if (q === 1 || q === 3) { V = (q === 1 ? .3 : fr(rnd(floor(a + this.ph * 15 * k), 3) * 7) > .72 ? .34 : 0) * st(1.1, .8, abs(x)); return }
    if (a < 0 || b < 0 || a >= w || b >= h) return; if (hypot(a - w / 2 - (this.red[0] - .5) * k, b - h * .87 - this.red[1] * k) < 3.9 * k) { V = .95; C = 1; return }
    const m = this.map[b * w + a]; if (m > .12) V = min(.96, m ** .6)
  } },
  /** The place where the first task is written. The points stand exactly on its edge, and the real one takes over from them. */
  line: { mid: true, make() { const r = this.b = edge(), n = this.n = max(8, round(r.width / P)), m = this.m = max(4, round(r.height / P)); this.i = floor((COLS - n) / 2); this.j = floor((ROWS - m) / 2) },
    X(i) { return this.b.left + (i - this.i) * this.b.width / this.n }, Y(j) { return this.b.top + (j - this.j) * this.b.height / this.m },
    cell(i, j) {
      const { b, n, m } = this, a = i - this.i, c = j - this.j; V = C = 0; if (a < 0 || c < 0 || a > n || c > m) return
      const x = min(a, n - a) * b.width / n, y = min(c, m - c) * b.height / m, R = b.r, q = x < R && y < R ? R - hypot(R - x, R - y) : min(x, y); if (abs(q) < P * .5) V = .42
    } },
  none: { cell() { V = C = 0 } },
}

// ---- the field ----
let U = 300, CX = 0, CY = 0, fig = SHAPE.none, clock = 0, since = 9, fly = null, last = 0, base = 0, baseTo = 0, waves = [], mouse = { x: -999, y: -999, k: 0 }, shown = [0, 0, 0, 0], shownN = 0, busy = null
function size() {
  DPR = min(2, devicePixelRatio || 1); W = cv.clientWidth || innerWidth; H = cv.clientHeight || innerHeight; narrow = W < 900; P = narrow ? 5.4 : max(6.6, min(W / 190, H / 104, 10))
  cv.width = W * DPR; cv.height = H * DPR; gl.viewport(0, 0, cv.width, cv.height); COLS = Math.ceil(W / P) + 1; ROWS = Math.ceil(H / P) + 1; OX = (W - (COLS - 1) * P) / 2; OY = (H - (ROWS - 1) * P) / 2
  vals = new Float32Array(COLS * ROWS); reds = new Float32Array(COLS * ROWS); U = narrow ? min(W * .36, H * .155) : min(W * .235, H * .35); for (const k in SHAPE) SHAPE[k].ready = false; if (fig.make) { fig.make(); fig.ready = true } fly = null
}
function ask(f, t, dt) {
  if (f.make && !f.ready) { f.make(); f.ready = true }
  f.pre?.(dt, t); vals.fill(0); reds.fill(0)
  if (f.mid) { CX = W / 2; CY = H / 2 } else { CX = narrow ? W / 2 : W * .7; CY = narrow ? H * .235 : H * .5 }
  const cx = round((CX - OX) / P), cy = round((CY - OY) / P), big = hypot(W, H) / 2, u = f.all ? big : U
  let a = 0, b = 0, c = COLS - 1, d = ROWS - 1; if (f.box) { a = max(0, cx - Math.ceil(f.box[0] * U / P)); c = min(c, cx + Math.ceil(f.box[0] * U / P)); b = max(0, cy - Math.ceil(f.box[1] * U / P)); d = min(d, cy + Math.ceil(f.box[1] * U / P)) }
  for (let j = b; j <= d; j++) for (let i = a; i <= c; i++) { f.cell ? f.cell(i, j, t) : f.at((i - cx) * P / u, (j - cy) * P / u, t); if (V > .02) { const k = j * COLS + i; vals[k] = V; reds[k] = C } }
}
/** Puts a list of places in strips from left to right, and each strip in order from top to bottom, so that near stays near. */
const PX = k => fig.X ? fig.X(k % COLS) : OX + (k % COLS) * P, PY = k => fig.Y ? fig.Y(floor(k / COLS)) : OY + floor(k / COLS) * P
function strips(l) { l.sort((p, q) => p[0] - q[0]); const n = l.length, k = 44, o = []; for (let i = 0; i < k; i++) o.push(...l.slice(floor(i * n / k), floor((i + 1) * n / k)).sort((p, q) => p[1] - q[1])); return o }
/** To the next figure. The points on the page set out for their new places. */
function morph(name, { time = 1.15, lag = .5, from = null } = {}) {
  const to = SHAPE[name]; if (to === fig && !fly) return Promise.resolve()
  busy?.()
  const A = []; for (let i = 0; i < shownN; i++) { const s = shown[i * 4 + 2]; if (s > .05) A.push([shown[i * 4], shown[i * 4 + 1], s, shown[i * 4 + 3]]) }
  fig = to; clock = 0; since = 0; ask(fig, 0, 0)
  const B = []; for (let k = 0; k < vals.length; k++) if (vals[k] > .05) B.push([PX(k), PY(k), k])
  if (calm || !A.length || !B.length) { fly = null; return Promise.resolve() }
  const a = strips(A), b = strips(B), n = max(a.length, b.length), pts = [], mark = new Uint8Array(vals.length), fx = from?.x ?? CX, fy = from?.y ?? CY, far = hypot(W, H) * .6
  for (let i = 0; i < n; i++) { const p = a[floor(i * a.length / n)], q = b[floor(i * b.length / n)]; mark[q[2]] = 1; pts.push({ x: p[0], y: p[1], s: p[2], c: p[3], X: q[0], Y: q[1], k: q[2], d: (cl(hypot(p[0] - fx, p[1] - fy) / far) * .78 + rnd(i, 5) * .22) * lag, w: (noise(p[0] * .006 + 7, p[1] * .006) - .5) * 2 }) }
  fly = { pts, mark, t: 0, time, end: time + lag }
  return new Promise(ok => { busy = ok })
}
const wave = (x, y, k = 1) => { if (!calm) waves.push({ x, y, t: 0, k }) }
const ease = x => x < .5 ? 8 * x ** 4 : 1 - (-2 * x + 2) ** 4 / 2
function follow(a, b, dt, k = 7) { for (const n in b) if (Array.isArray(b[n])) follow(a[n], b[n], dt, k); else a[n] += (b[n] - a[n]) * (calm ? 1 : 1 - exp(-dt * (n === 'grow' ? 1.9 : n === 'known' ? 3 : n === 'load' ? 9 : k))) }
function frame(ms) {
  const dt = min(.06, (ms - last) / 1000 || .016); last = ms; used = 0; step(dt); draw()
  raf = requestAnimationFrame(frame)
}
function step(dt) {
  follow(now, K, dt); base += (baseTo - base) * (1 - exp(-dt * 2.2)); mouse.k += ((mouse.on ? 1 : 0) - mouse.k) * (1 - exp(-dt * 6)); waves = waves.filter(w => (w.t += dt) < 1.9)
  if (fly) { fly.t += dt; if (fly.t >= fly.end) { fly = null; since = 0; busy?.(); busy = null } } else { since += dt; clock += dt * (calm ? 0 : fig.speed ? fig.speed : st(0, .7, since) * .999 + .001) }
  ask(fig, clock, fly || calm ? 0 : dt)
  if (shown.length < COLS * ROWS * 8) shown = new Float32Array(COLS * ROWS * 2 * 4); shownN = 0
  const keep = (x, y, s, c) => { if ((shownN + 1) * 4 > shown.length) return; const i = shownN++ * 4; shown[i] = x; shown[i + 1] = y; shown[i + 2] = s; shown[i + 3] = c }, R = P * .485
  // the quiet grid itself: hardly there, a little larger under the pointer and where something was just pressed
  if (base > .01) for (let j = 0, k = 0; j < ROWS; j++) for (let i = 0; i < COLS; i++, k++) {
    const x = OX + i * P, y = OY + j * P, side = narrow ? st(H * .5, H * .36, y) : st(W * .4, W * .56, x); let v = .13 * side, m = 0
    if (mouse.k > .02) { const d = hypot(x - mouse.x, y - mouse.y); if (d < 130) m = st(130, 0, d) * .3 * mouse.k * side }
    for (const w of waves) { const f = w.t * 620, d = abs(hypot(x - w.x, y - w.y) - f); if (d < 60) m = max(m, st(60, 0, d) * .42 * w.k * st(1.9, .3, w.t) * max(side, .3)) }
    v = (v + m) * base; if (v > .02 && vals[k] < v) put(x, y, v * R, 0, .2 + m * .9)
  }
  const live = (x, y, s, c) => { if (waves.length) for (const w of waves) { const d = abs(hypot(x - w.x, y - w.y) - w.t * 620); if (d < 70) s = min(1, s * (1 + st(70, 0, d) * .35 * w.k)) } put(x, y, s * R, c, 1); keep(x, y, s, c) }
  if (fly) {
    const t = fly.t; for (const p of fly.pts) { const q = cl((t - p.d) / fly.time), e = ease(q), arc = sin(PI * e), s = mix(p.s, vals[p.k] || 0, e) * (1 - .3 * arc); live(mix(p.x, p.X, e) + arc * p.w * 46, mix(p.y, p.Y, e) - arc * p.w * 30, s, mix(p.c, reds[p.k], e)) }
    const e = cl(t / fly.end) ** 8; if (e > .01) for (let k = 0; k < vals.length; k++) if (vals[k] && !fly.mark[k]) put(PX(k), PY(k), vals[k] * e * R, reds[k], 1)
  } else for (let k = 0; k < vals.length; k++) if (vals[k]) live(PX(k), PY(k), vals[k], reds[k])
}
function draw() { gl.clear(gl.COLOR_BUFFER_BIT); gl.uniform2f(prog.size, W, H); gl.uniform1f(prog.dpr, DPR); gl.bufferData(gl.ARRAY_BUFFER, buf.subarray(0, used * 5), gl.DYNAMIC_DRAW); gl.drawArrays(gl.POINTS, 0, used) }
const move = e => { mouse.x = e.clientX; mouse.y = e.clientY; mouse.on = e.pointerType === 'mouse' }, away = () => { mouse.on = false }
addEventListener('resize', size); addEventListener('pointermove', move); document.addEventListener('pointerleave', away)
size(); raf = requestAnimationFrame(t => { last = t; frame(t) })
return {
  K, now, calm, morph, wave, quiet(v) { baseTo = v },
  signs(l) { SIGNS = l; SHAPE.crew.ready = false; K.on.fill(0) },
  /** Shows a figure at once, at this time of its own. */
  put(name, at = 0, speed) { fly = null; busy?.(); busy = null; fig = SHAPE[name]; if (speed) fig.speed = speed; clock = at; since = 0 },
  at: () => Object.keys(SHAPE).find(k => SHAPE[k] === fig),
  stop() { cancelAnimationFrame(raf); removeEventListener('resize', size); removeEventListener('pointermove', move); document.removeEventListener('pointerleave', away); busy?.(); busy = null; gl.getExtension('WEBGL_lose_context')?.loseContext() },
}
}
