// The pictures behind the chat box: six small stories and twelve landscapes, all drawn from numbers, no image is loaded.
// GROUNDS lists them. ground(canvas, options) runs one of them, thumb(canvas, id) draws a small still one for the picker.

// The brushes: everything in the scenes is painted by these, from seeds. No pictures are loaded.
const W = 1500, H = 1000, { sin, cos, abs, hypot, min, max, floor, ceil, PI, pow, sqrt, exp } = Math
const cl = x => x < 0 ? 0 : x > 1 ? 1 : x, st = (a, b, x) => { x = cl((x - a) / (b - a)); return x * x * (3 - 2 * x) }, mix = (a, b, k) => a + (b - a) * k
const seeded = s => () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 }
const hash = (x, s = 0) => { const v = sin(x * 127.1 + s * 311.7) * 43758.5453; return v - floor(v) }
const n1 = (x, s) => { const i = floor(x), f = x - i, u = f * f * (3 - 2 * f); return mix(hash(i, s), hash(i + 1, s), u) }
const fbm = (x, s, o = 4) => { let v = 0, a = .5; for (let i = 0; i < o; i++) { v += a * n1(x, s + i); x *= 2.07; a *= .5 } return v }
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), C = (h, a = 1) => `rgba(${rgb(h).join()},${a})`
const blend = (a, b, k) => { a = rgb(a); b = rgb(b); return '#' + a.map((v, i) => Math.round(mix(v, b[i], cl(k))).toString(16).padStart(2, '0')).join('') }
const sheet = (w = W, h = H) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c }

function sky(g, stops, y0 = 0, y1 = H) { const a = g.createLinearGradient(0, y0, 0, y1); stops.forEach(([p, c]) => a.addColorStop(p, c)); g.fillStyle = a; g.fillRect(-50, y0, W + 100, y1 - y0) }
function glow(g, x, y, r, c, a = 1, ry = r) { g.save(); g.translate(x, y); g.scale(1, ry / r); const q = g.createRadialGradient(0, 0, 0, 0, 0, r); q.addColorStop(0, C(c, a)); q.addColorStop(.35, C(c, a * .45)); q.addColorStop(.7, C(c, a * .1)); q.addColorStop(1, C(c, 0)); g.fillStyle = q; g.fillRect(-r, -r, 2 * r, 2 * r); g.restore() }
function poly(g, p, c) { g.fillStyle = c; g.beginPath(); p.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath(); g.fill() }
function line(g, p, c, w = 2) { g.strokeStyle = c; g.lineWidth = w; g.lineCap = g.lineJoin = 'round'; g.beginPath(); p.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.stroke() }
const dot = (g, x, y, r, c) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill() }
const oval = (g, x, y, a, b, c, t = 0) => { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, a, b, t, 0, 7); g.fill() }
/** A range of hills: colour at the crest running into mist at the foot. */
function ridge(g, f, top, foot, deep = 200) {
  let hi = H; for (let x = -20; x <= W + 20; x += 20) hi = min(hi, f(x))
  const a = g.createLinearGradient(0, hi, 0, hi + deep); a.addColorStop(0, top); a.addColorStop(1, foot); g.fillStyle = a; g.beginPath(); g.moveTo(-20, H); for (let x = -20; x <= W + 20; x += 3) g.lineTo(x, f(x)); g.lineTo(W + 20, H); g.fill()
}
function mist(g, r, y, h, c, a, n = 26) { for (let i = 0; i < n; i++) glow(g, r() * W * 1.2 - 150, y + (r() - .5) * h, 140 + r() * 260, c, a * (.4 + r() * .6), 12 + r() * h * .4) }
/** A bank of cloud: many soft puffs, lit from below or above. */
function cloud(g, r, x, y, w, h, body, lit, a = .5, up = 1) {
  for (let i = 0; i < 46; i++) { const u = r() * 2 - 1, k = sqrt(1 - u * u), s = (.18 + r() * .3) * h * 1.5, py = y - r() * h * k * .8; glow(g, x + u * w, py, s * 2.1, body, a * .32, s) }
  for (let i = 0; i < 26; i++) { const u = r() * 2 - 1, k = sqrt(1 - u * u), s = (.12 + r() * .2) * h * 1.4; glow(g, x + u * w * .95, y - (up > 0 ? .1 : .75) * h * k, s * 2.4, lit, a * .3, s * .7) }
}
/** A bare tree, branch after branch, down to twigs that are hardly there. */
function tree(g, r, x, y, len, ang, w, o) {
  const bend = (r() - .5) * .3, n = 5, p = [[x, y]]; let a = ang
  for (let i = 0; i < n; i++) { a += bend / n + (r() - .5) * .1; x += cos(a) * len / n; y += sin(a) * len / n; p.push([x, y]) }
  const k = cl(1 - (w - .5) / o.w); g.globalAlpha = mix(1, o.fade ?? .6, k); line(g, p, blend(o.bark, o.twig, k * k), max(.7, w))
  if (o.snow && w > 2.5) { g.globalAlpha = .8; line(g, p.map(([a, b]) => [a - w * .32, b - w * .2]), o.snow, w * .34) }
  g.globalAlpha = 1
  if (w < .75 || len < 9) { if (o.leaf && r() < (o.many ?? .7)) for (let i = 0; i < (o.each ?? 2); i++) { g.globalAlpha = o.la ?? .7; dot(g, x + (r() - .5) * 16, y + (r() - .5) * 14, (o.ls ?? 3) * (.5 + r()), o.leaf[floor(r() * o.leaf.length)]) } g.globalAlpha = 1; return }
  const kids = r() < .28 ? 3 : 2
  for (let i = 0; i < kids; i++) tree(g, r, x, y, len * (.68 + r() * .2), a + (i - (kids - 1) / 2) * (o.open ?? .62) + (r() - .5) * .34 + (o.lift ?? -.04) * cos(a), w * (.58 + r() * .14), o)
  if (w > 2 && r() < .7) { const q = p[2 + floor(r() * 3)]; tree(g, r, q[0], q[1], len * .55, a + (r() < .5 ? -1 : 1) * (.7 + r() * .4), w * .4, o) }
}
function pine(g, r, x, y, h, c, snow, lean = 0) {
  const n = max(5, floor(h / 13)), w = h * .23; line(g, [[x, y], [x + lean, y - h * .9]], c, h * .025)
  for (let i = 0; i < n; i++) {
    const k = i / n, cy = y - h * .1 - k * h * .82, s = w * (1 - k) * (.85 + r() * .3) + 2, d = h / n * 1.7, cx = x + lean * k, p = [[cx, cy - d]]
    for (let j = 0; j <= 6; j++) p.push([cx + s * (1 - j / 3), cy + (j % 2 ? -d * .22 : 0) + abs(1 - j / 3) * d * .18]); poly(g, p, blend(c, '#ffffff', r() * .05))
    if (snow) { g.globalAlpha = .9; poly(g, [[cx, cy - d], [cx - s * .9, cy - d * .02], [cx - s * .4, cy - d * .26], [cx - s * .1, cy - d * .1], [cx + s * .25, cy - d * .34]], snow); g.globalAlpha = 1 }
  }
}
/** Someone seen from the side. h is the height; step is the phase of the walk, null for standing. */
function person(g, x, y, h, o = {}) {
  g.save(); g.translate(x, y); g.scale(h / 100 * (o.dir ?? 1), h / 100); const s = o.step == null ? 0 : sin(o.step), b = o.step == null ? 0 : abs(cos(o.step)) * 1.6; g.translate(0, -b)
  const coat = o.coat ?? '#3d4a66', leg = o.leg ?? '#2c3347', skin = o.skin ?? '#f0c6a4', hair = o.hair ?? '#2a2630'
  line(g, [[-2, -42], [-3 - s * 7, -20], [-4 - s * 15, 0]], leg, 9); line(g, [[2, -42], [3 + s * 7, -20], [3 + s * 15, 0]], leg, 9)
  poly(g, [[-10, -78], [9, -79], [14, -(o.long ?? 34)], [-14, -(o.long ?? 34)]], coat); oval(g, 0, -76, 11, 7, coat)
  const arm = o.arm ?? [6 + s * 9, -44]; line(g, [[1, -72], [arm[0] * .5 + 2, (arm[1] - 72) / 2], arm], blend(coat, '#000000', .16), 7); dot(g, arm[0], arm[1], 3.6, skin)
  dot(g, 1.5, -90, 9.5, skin); g.fillStyle = hair; g.beginPath(); g.arc(.2, -91.5, 10.4, PI * .62, PI * 1.9); g.fill()
  if (o.bun) dot(g, -9, -97, 5, hair)
  if (o.tail) line(g, [[-8, -92], [-13, -80], [-11, -68]], hair, 5)
  if (o.hat) { oval(g, 0, -98, 12, 7, o.hat); dot(g, 0, -104, 3.5, o.hat) }
  if (o.cone) poly(g, [[0, -112], [23, -93], [-23, -93]], o.cone)
  if (o.scarf) { line(g, [[-7, -80], [8, -80]], o.scarf, 6); line(g, [[-6, -80], [-15 - s * 2, -70 + sin((o.t ?? 0) * 3) * 2]], o.scarf, 5) }
  g.restore()
}
function dog(g, x, y, s, c, t, o = {}) {
  g.save(); g.translate(x, y); g.scale(s * (o.dir ?? 1), s); const w = o.step == null ? 0 : sin(o.step)
  for (const [a, k] of [[-9, 1], [-6, -1], [8, -1], [11, 1]]) line(g, [[a, -12], [a + w * k * 5, 0]], blend(c, '#000000', k > 0 ? 0 : .2), 3.6)
  oval(g, 1, -16, 14, 7, c); line(g, [[11, -19], [16, -26]], c, 8); oval(g, 18, -28, 6.5, 5.5, c); oval(g, 23.5, -26.5, 4, 2.8, blend(c, '#ffffff', .3)); poly(g, [[13, -31], [17, -40], [19, -31]], blend(c, '#000000', .25))
  line(g, [[-12, -18], [-18, -25], [-19 + sin(t * 9) * (o.wag ?? 3), -32]], c, 4); g.restore()
}
function cat(g, x, y, s, c, t, o = {}) {
  g.save(); g.translate(x, y); g.scale(s * (o.dir ?? 1), s)
  if (o.step == null) { oval(g, 0, -9, 7.5, 9.5, c); oval(g, 3, -5, 7, 5, c); line(g, [[-5, -2], [-13, -1], [-16, -6 + sin(t * 1.6) * 2]], c, 3.4); dot(g, 3, -21, 6.4, c); poly(g, [[-2.5, -24], [-1.5, -31], [2.5, -26.5]], c); poly(g, [[4, -26.5], [8, -31], [8.6, -23.5]], c); oval(g, 4, -8, 3, 5, '#fff6ea') }
  else { const w = sin(o.step); for (const [a, k] of [[-7, 1], [-5, -1], [6, -1], [8, 1]]) line(g, [[a, -8], [a + w * k * 4, 0]], c, 2.8); oval(g, 0, -11, 11, 5.2, c); dot(g, 11, -16, 5.4, c); poly(g, [[7, -19], [8, -25], [11, -20.5]], c); poly(g, [[12, -20.5], [15, -25], [16, -18]], c); line(g, [[-10, -12], [-16, -19], [-15 + sin(t * 2) * 2, -27]], c, 3) }
  g.restore()
}
/** A crown of leaves: dark first, then the middle, then the light on the side the sun is. */
function crown(g, r, x, y, w, h, dark, mid, lit, side = -1, n = 46) {
  const c = Array.from({ length: n }, () => { const a = r() * 6.283, k = sqrt(r()) * .82; return [x + cos(a) * k * w, y + sin(a) * k * h, (.2 + r() * .17) * min(w, h)] })
  for (const [col, dx, dy, m, sp, al] of [[dark, 0, 0, 70, 1, .9], [mid, .16, -.2, 30, .8, .8], [lit, .34, -.42, 20, .55, .8]]) for (const [cx, cy, s] of c) { const up = cl(.75 - (cy - y) / h * .5 + side * (cx - x) / w * .35); for (let i = 0; i < m * (col === lit ? up : 1); i++) { const a = r() * 6.283, k = pow(r(), .6) * sp; g.globalAlpha = al; dot(g, cx + side * dx * s + cos(a) * k * s * 1.15, cy + dy * s + sin(a) * k * s, 1.8 + r() * 2.8, blend(col, r() < .5 ? dark : lit, r() * .25)) } }
  g.globalAlpha = 1
}
/** A bird on the wing, far off. */
const bird = (g, x, y, s, t, c, w = 2) => { const f = sin(t) * s * .55; line(g, [[x - s, y - f], [x - s * .4, y - f * .35 - s * .12], [x, y], [x + s * .4, y - f * .35 - s * .12], [x + s, y - f]], c, w) }
/** What is above the line, upside down in the water below it. */
function mirror(g, c, y, a, h = H - y) { g.save(); g.globalAlpha = a; g.beginPath(); g.rect(-20, y, W + 40, h); g.clip(); g.translate(0, 2 * y); g.scale(1, -1); g.drawImage(c, 0, 0); g.restore() }
const puff = (g, x, y, t, c, o = {}) => { for (let i = 0; i < (o.n ?? 12); i++) { const k = (i / (o.n ?? 12) + t * (o.v ?? .05)) % 1, d = (o.h ?? 130) * k; glow(g, x + (o.wind ?? 50) * k * k + sin(k * 7 + i) * 6 * k, y - d, (o.s ?? 9) + k * (o.grow ?? 30), c, (o.a ?? .5) * sin(PI * pow(k, .5)) ) } }

// Prints a scene in fine points: a soft wash of it underneath, and one round point for every step on top, larger where there is something to see.
function printer(el) {
  const g = el.getContext('webgl', { antialias: false, preserveDrawingBuffer: true }), part = (k, s) => { const o = g.createShader(k); g.shaderSource(o, s); g.compileShader(o); if (!g.getShaderParameter(o, g.COMPILE_STATUS)) throw g.getShaderInfoLog(o); return o }, P = g.createProgram()
  g.attachShader(P, part(g.VERTEX_SHADER, 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}'))
  g.attachShader(P, part(g.FRAGMENT_SHADER, `precision highp float;uniform sampler2D a,b;uniform vec2 size,grid;uniform float step_;uniform vec3 paper;uniform vec4 hole;uniform float veil,wash,full,plain;
    void main(){vec2 q=vec2(gl_FragCoord.x,size.y-gl_FragCoord.y),c=floor(q/step_),f=(fract(q/step_)-.5);vec3 s=texture2D(a,(c+.5)/grid).rgb,w=texture2D(b,q/step_/grid).rgb;
    vec2 m=(c+.5)*step_;float far=length(max(max(hole.xy-m,m-hole.zw),0.))/size.y,v=veil*(1.-smoothstep(0.,.11,far));
    // 3: the scene has answered itself, its alpha is the size of the point
    if(plain>2.5){vec4 z=texture2D(a,(c+.5)/grid);float r=.48*sqrt(z.a)*(1.-.7*v);gl_FragColor=vec4(mix(paper,mix(z.rgb,paper,v*.35),clamp((r-length(f))*step_+.5,0.,1.)*step(.004,z.a)),1.);return;}
    // plain: nothing but separate round points on one flat colour. Size carries the light, colour the colour. 1 = light ground, 2 = dark ground
    if(plain>.5){bool dk=plain>1.5;float l=dot(s,vec3(.3,.59,.11)),n=dk?pow(clamp(l*1.25,0.,1.),.62):pow(clamp((1.-l)*1.2,0.,1.),.8),r=mix(dk?.05:.07,.465,n)*(1.-.72*v);
      vec3 i=clamp(mix(vec3(l),s,1.35)*(dk?1.3:.9)+(dk?.03:0.),0.,1.);gl_FragColor=vec4(mix(paper,mix(i,paper,v*.45),clamp((r-length(f))*step_+.5,0.,1.)),1.);return;}
    vec3 bg=mix(w,paper,wash);float k=abs(dot(s-bg,vec3(.3,.59,.11)))+.5*length(s-bg);vec3 ink=clamp(s+(s-bg)*.3,0.,1.);
    float r=mix(.3,full,smoothstep(.0,.2,k))*(1.-.45*v);ink=mix(ink,paper,v*.62);bg=mix(bg,paper,v*.72);
    gl_FragColor=vec4(mix(bg,ink,clamp((r-length(f))*step_+.5,0.,1.)),1.);}`))
  g.linkProgram(P); g.useProgram(P); g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer()); g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), g.STATIC_DRAW); g.enableVertexAttribArray(0); g.bindAttribLocation(P, 0, 'p'); g.vertexAttribPointer(g.getAttribLocation(P, 'p'), 2, g.FLOAT, false, 0, 0)
  const tex = f => { const t = g.createTexture(); g.bindTexture(g.TEXTURE_2D, t); for (const k of [g.TEXTURE_WRAP_S, g.TEXTURE_WRAP_T]) g.texParameteri(g.TEXTURE_2D, k, g.CLAMP_TO_EDGE); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, f); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MAG_FILTER, f); return t }, A = tex(g.NEAREST), B = tex(g.LINEAR), u = n => g.getUniformLocation(P, n)
  return (fine, soft, o) => {
    g.viewport(0, 0, el.width, el.height); g.activeTexture(g.TEXTURE0); g.bindTexture(g.TEXTURE_2D, A); g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, fine); g.activeTexture(g.TEXTURE1); g.bindTexture(g.TEXTURE_2D, B); g.texImage2D(g.TEXTURE_2D, 0, g.RGB, g.RGB, g.UNSIGNED_BYTE, soft)
    g.uniform1i(u('a'), 0); g.uniform1i(u('b'), 1); g.uniform2f(u('size'), el.width, el.height); g.uniform2f(u('grid'), fine.width, fine.height); g.uniform1f(u('step_'), o.step); g.uniform3fv(u('paper'), rgb(o.paper).map(v => v / 255)); g.uniform4fv(u('hole'), o.hole); g.uniform1f(u('veil'), o.veil); g.uniform1f(u('wash'), o.wash); g.uniform1f(u('full'), .52); g.uniform1f(u('plain'), o.plain); g.drawArrays(g.TRIANGLES, 0, 3)
  }
}
/** A scene that is asked point by point. */
function points(el, s, box, print, { ratio, step, w, h }) {
  const k = max(w / W, h / H), ox = (w - W * k) / 2, oy = h - H * k, work = sheet(w, h), g = work.getContext('2d'), img = g.createImageData(w, h), d = img.data, n = w * h, still = new Float32Array(n).fill(-1), X = Float32Array.from({ length: w }, (_, i) => (i + .5 - ox) / k), Y = Float32Array.from({ length: h }, (_, j) => (j + .5 - oy) / k), ink = s.hues.map(rgb), put = (q, v, c) => { c = min(ink.length - 1, max(0, c)); const a = ink[floor(c)], b = ink[ceil(c)], e = c - floor(c); d[q] = a[0] + (b[0] - a[0]) * e; d[q + 1] = a[1] + (b[1] - a[1]) * e; d[q + 2] = a[2] + (b[2] - a[2]) * e; d[q + 3] = 255 * min(1, max(0, v)) }
  for (let j = 0, i = 0; j < h; j++) for (let x = 0; x < w; x++, i++) if (s.land(X[x], Y[j])) { still[i] = s.V; put(i * 4, s.V, s.C) }
  const spot = () => { const r = el.getBoundingClientRect(), b = box?.getBoundingClientRect(); return b ? [b.left - r.left, b.top - r.top, b.right - r.left, b.bottom - r.top].map(v => v * ratio) : [-9e5, -9e5, -8e5, -8e5] }, P = rgb(s.paper)
  // these scenes move slowly: while they run, every other row is asked on every other frame, which halves the work
  let was = -9, odd = 0; const draw = t => {
    const all = abs(t - was) > .2; was = t; odd ^= 1
    for (let j = 0; j < h; j++) if (all || (j & 1) === odd) for (let x = 0, i = j * w; x < w; x++, i++) { let v = still[i]; if (v < 0) { s.air(X[x], Y[j], t); v = s.V; put(i * 4, v, s.C) } if (s.haze) d[i * 4 + 3] = 255 * max(0, min(1, v * (1 - s.haze(X[x], Y[j], t)))) }
    g.setTransform(1, 0, 0, 1, 0, 0); g.putImageData(img, 0, 0); if (s.over) { g.setTransform(k, 0, 0, k, ox, oy); g.save(); s.over(g, t); g.restore() } print(work, work, { step, paper: s.paper, hole: spot(), veil: s.veil, wash: 0, plain: 3 })
  }
  draw.ink = (e, now) => inkOn(g, e, el.getBoundingClientRect(), ratio / step, w, h, now, (q, i) => { const a = q[i + 3] / 255 * .72 * (1 - .7 * s.veil) ** 2; return [0, 1, 2].map(j => q[i + j] * a + P[j] * (1 - a)) }, draw); return draw
}
// The colour that reads best on what is behind an element right now: near black, or white. It changes only when the other one is clearly better, so it never flickers.
function inkOn(g, e, r, k, w, h, now, seen, out) {
  const lin = v => (v /= 255) <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4, a = e.getBoundingClientRect(), x = max(0, floor((a.left - r.left) * k)), y = max(0, floor((a.top - r.top) * k)), d = g.getImageData(x, y, max(1, min(w - x, ceil(a.width * k))), max(1, min(h - y, ceil(a.height * k)))).data
  let L = 0; for (let i = 0; i < d.length; i += 4) { const c = seen(d, i); L += .2126 * lin(c[0]) + .7152 * lin(c[1]) + .0722 * lin(c[2]) } L /= d.length / 4
  const white = 1.05 / (L + .05), black = (L + .05) / .0595, one = white > black * (now === 'white' ? .8 : now ? 1.25 : 1) ? 'white' : 'black'; out.contrast = one === 'white' ? white : black; return one
}
/** Puts scene s into the canvas el. Returns draw(seconds). `holes` is the box that has to stay readable. */
function stage(el, s, box) {
  const print = el.print ||= printer(el), ratio = devicePixelRatio || 1, cw = el.clientWidth, ch = el.clientHeight, STEP = s.plain ? (cw > 700 ? 6 : 3) : cw > 700 ? 3 : 2.5
  el.width = Math.round(cw * ratio); el.height = Math.round(ch * ratio); const step = STEP * ratio, w = Math.ceil(el.width / step), h = Math.ceil(el.height / step)
  if (s.air) return points(el, s, box, print, { ratio, step, w, h })
  if (!s.back) { s.back = sheet(); s.front = sheet(); s.paint(s.back.getContext('2d'), s.front.getContext('2d'), s.back) }
  const k = max(w / W, h / H), ox = (w - W * k) / 2, oy = h - H * k                // it fills the page, and stands on the lower edge
  const small = c => { let a = c; while (a.width * .5 > W * k) { const b = sheet(a.width / 2, a.height / 2), g = b.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(a, 0, 0, b.width, b.height); a = b } const b = sheet(w, h), g = b.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(a, ox, oy, W * k, H * k); return b }
  const back = small(s.back), front = small(s.front), work = sheet(w, h), g = work.getContext('2d'), soft = sheet(Math.ceil(w / 5), Math.ceil(h / 5)), q = soft.getContext('2d')
  const spot = () => { const r = el.getBoundingClientRect(), b = box?.getBoundingClientRect(); return b ? [b.left - r.left, b.top - r.top, b.right - r.left, b.bottom - r.top].map(v => v * ratio) : [-9e5, -9e5, -8e5, -8e5] }
  const draw = t => {
    g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.drawImage(back, 0, 0); g.setTransform(k, 0, 0, k, ox, oy); g.save(); s.mid(g, t); g.restore()
    g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(front, 0, 0); g.setTransform(k, 0, 0, k, ox, oy); g.save(); s.top(g, t); g.restore()
    q.filter = 'blur(1.2px)'; q.drawImage(work, 0, 0, soft.width, soft.height); print(work, soft, { step, paper: s.paper, hole: spot(), veil: s.veil ?? .8, wash: s.wash ?? .46, plain: s.plain ?? 0 })
  }
  const P = rgb(s.paper), v = .67 * (s.veil ?? .8); draw.ink = (e, now) => inkOn(g, e, el.getBoundingClientRect(), ratio / step, w, h, now, (q, i) => [0, 1, 2].map(j => q[i + j] * (1 - v) + P[j] * v), draw)
  return draw
}

// Each scene is one small story of 44 seconds. paint() lays down what stands still, mid() what moves behind the foreground, top() what moves before it.
const LONG = 44, STORIES = [], ease = (a, b, t) => st(a, b, t), at = t => ((t % LONG) + LONG) % LONG

// 1. Someone waits at a small station in the snow with a dog. The train stands between you and them; when it has gone, there are two of them.
STORIES.push({ id: 'train', en: 'The last train home', paper: '#eef0f8', still: 9.5, paint(b, f) {
  const r = seeded(11)
  sky(b, [[0, '#a9b9e2'], [.3, '#c3cdec'], [.52, '#e0daee'], [.66, '#f7dcd4'], [.76, '#ffd2b0']], 0, H); glow(b, 340, 735, 560, '#ffc08a', .75, 210); glow(b, 340, 735, 200, '#fff0d2', .8, 90)
  cloud(b, r, 260, 560, 420, 34, '#f2c6c8', '#fff0e2', .5); cloud(b, r, 1180, 430, 330, 26, '#d2cfea', '#fbe8ea', .4)
  ridge(b, x => 640 - 90 * fbm(x / 260, 3) + 30, '#b3bce0', '#dcd8ee', 130); ridge(b, x => 690 - 80 * fbm(x / 170 + 9, 5), '#9aa8d4', '#d4d5ec', 110)
  for (let i = 0; i < 150; i++) { const x = r() * W, h = 26 + r() * 42; pine(b, r, x, 742 + r() * 6, h, blend('#8194c6', '#a9b6dc', r()), '#dfe6f8') }
  mist(b, r, 738, 40, '#eee6f2', .5)
  // the frosted wood behind the line
  for (let i = 0; i < 34; i++) { const x = i * 46 + r() * 30 - 20, far = r(); if (x > 985 && x < 1330) continue; tree(b, r, x, 752, 48 + 30 * r(), -PI / 2 + (r() - .5) * .2, 4.2, { w: 4.2, bark: blend('#6577ab', '#93a3cf', far), twig: '#eef3ff', fade: .55, open: .56, leaf: ['#f2f6ff', '#dfe8fb'], ls: 3, la: .4 }) }
  b.fillStyle = '#e6eaf8'; b.fillRect(-20, 744, W + 40, 300)
  // the station
  const X = 1120, Y = 752; b.fillStyle = '#d3daf0'; b.fillRect(930, Y - 8, 430, 14); b.fillStyle = '#8b97bd'; b.fillRect(930, Y + 4, 430, 5)
  glow(b, 1210, 700, 170, '#ffb765', .55, 120)
  poly(b, [[1170, Y - 8], [1170, 655], [1310, 655], [1310, Y - 8]], '#8a5a4c'); for (let i = 0; i < 9; i++) line(b, [[1170, 664 + i * 10], [1310, 664 + i * 10]], '#744a42', 1.6)
  poly(b, [[1140, 662], [1180, 612], [1300, 612], [1340, 662]], '#5d4a5e'); poly(b, [[1136, 656], [1176, 600], [1304, 600], [1344, 656], [1318, 650], [1270, 655], [1220, 648], [1170, 654]], '#f8faff')
  b.fillStyle = '#6b4b4c'; b.fillRect(1276, 585, 13, 30); b.fillStyle = '#f8faff'; b.fillRect(1274, 581, 17, 6)
  for (const x of [1186, 1262]) { b.fillStyle = '#ffdc8a'; b.fillRect(x, 675, 34, 32); line(b, [[x + 17, 675], [x + 17, 707]], '#744a42', 2.4); line(b, [[x, 691], [x + 34, 691]], '#744a42', 2.4) } b.fillStyle = '#ffcb70'; b.fillRect(1228, 672, 26, 72); glow(b, 1240, 748, 120, '#ffcf88', .7, 20)
  line(b, [[975, Y - 8], [975, 640], [992, 632]], '#4b5680', 4); dot(b, 996, 637, 6, '#fff3cf'); glow(b, 996, 640, 95, '#ffd68e', .85); glow(b, 996, 746, 80, '#ffdca0', .7, 14)
  // the track
  for (let x = -20; x < W + 20; x += 13) { b.fillStyle = '#a5b0d2'; b.fillRect(x, 771, 8, 4) } line(b, [[-20, 769], [W + 20, 769]], '#6e7aa6', 2.6); line(b, [[-20, 777], [W + 20, 777]], '#7f8bb5', 2.4)
  // the foreground: a slope of snow, blue in the hollows
  const g = f, lie = x => 800 + 46 * sin(x / 260 + .6) + 26 * fbm(x / 120, 8)
  ridge(g, lie, '#f4f6fd', '#c5cfec', 210); for (let i = 0; i < 46; i++) { const x = r() * W, y = 850 + r() * 150; glow(g, x, y, 90 + r() * 120, r() < .5 ? '#aebce4' : '#ffffff', .34, 7 + r() * 9) } glow(g, 380, 860, 420, '#ffd6b6', .42, 60); glow(g, 1180, 836, 260, '#ffd9a2', .5, 32)
  for (let i = 0; i < 24; i++) { const k = i / 24, x = 1040 - 420 * k + 40 * sin(k * 5), y = lie(x) + 20 + 150 * k; oval(g, x + (i % 2 ? 7 : -7) * (1 + k), y, 4 + 5 * k, 2 + 2 * k, '#9fb0dd') }
  // what was built while waiting
  const sx = 905, sy = 868; oval(g, sx + 26, sy + 4, 44, 8, '#a9b8e0'); dot(g, sx, sy - 22, 27, '#ffffff'); dot(g, sx, sy - 61, 19, '#ffffff'); glow(g, sx - 9, sy - 20, 26, '#b9c6ea', .7); dot(g, sx, sy - 88, 13, '#ffffff'); dot(g, sx - 9, sy - 62, 7, '#d3dcf3')
  line(g, [[sx - 13, sy - 76], [sx + 13, sy - 76]], '#d8433b', 8); line(g, [[sx + 10, sy - 74], [sx + 18, sy - 52]], '#d8433b', 7); dot(g, sx + 4, sy - 91, 2.4, '#2c3350'); line(g, [[sx + 9, sy - 88], [sx + 21, sy - 86]], '#ec8537', 4); line(g, [[sx - 16, sy - 64], [sx - 40, sy - 82]], '#5b5570', 3); line(g, [[sx + 16, sy - 64], [sx + 40, sy - 78]], '#5b5570', 3); oval(g, sx, sy - 101, 14, 4, '#4a557e'); g.fillStyle = '#4a557e'; g.fillRect(sx - 9, sy - 117, 18, 16)
  for (let i = 0; i < 14; i++) { const x = 1090 + i * 34, y = lie(x) + 20 + i * 2; line(g, [[x, y + 8], [x, y - 30]], '#6d6c8e', 5); oval(g, x, y - 32, 5, 3.4, '#ffffff') } line(g, Array.from({ length: 14 }, (_, i) => [1090 + i * 34, lie(1090 + i * 34) + i * 2]), '#7d7c9d', 3.4)
  const o = { bark: '#4d5b8d', twig: '#e9efff', snow: '#f7f9ff', fade: .7, open: .58, leaf: ['#ffffff', '#e6edfd', '#cfdaf5'], ls: 3.2, la: .55, each: 3 }
  tree(g, r, 92, 905, 205, -1.52, 24, { ...o, w: 24 }); tree(g, r, 255, 850, 138, -1.66, 13, { ...o, w: 13, bark: '#6272a6' }); tree(g, r, 1428, 930, 215, -1.64, 24, { ...o, w: 24 }); tree(g, r, -30, 800, 150, -1.2, 14, { ...o, w: 14, bark: '#6272a6' })
}, mid(g, t) {
  t = at(t); const Y = 745, two = t > 17, go = ease(29, 44, t) * 330, come = t < 4 ? (1 - t / 4) * -0 : 0, a = two ? go : come
  const walk = two && t > 29 ? t * 7 : null, X = 1062 + a
  if (two) { person(g, X + 30, Y, 70, { coat: '#b5483f', hair: '#3a2a2c', long: 26, tail: 1, step: walk, arm: walk ? [-12, -46] : [-12, -50], dir: walk ? 1 : -1, t }); g.fillStyle = '#8a5a3c'; g.fillRect(X + 47, Y - 24, 19, 21); line(g, [[X + 52, Y - 24], [X + 56, Y - 29], [X + 61, Y - 24]], '#5e3d2b', 2) }
  person(g, X, Y, 74, { coat: '#33456f', scarf: '#e7a83e', hat: '#c9553f', step: walk == null ? null : walk + 1.4, t }); dog(g, X - 34 + (two ? sin(t * 1.4) * 5 : 0), Y, 1.05, '#b9793f', t, { step: walk && walk * 1.5, wag: two ? 7 : 1.6 })
  // the train: in from the left, a stop, and on
  const head = t < 15 ? mix(-60, 1420, 1 - pow(1 - cl((t - 1) / 13), 2.1)) : 1420 + 1750 * pow(cl((t - 20) / 11), 2.2), y = 772
  if (t > 1 && t < 31.5) {
    glow(g, head - 620, y + 16, 760, '#ffc777', .42, 26)
    for (let i = 0; i < 6; i++) { const w = i ? 226 : 205, x = head - 205 - i * 234; if (x > W + 30 || x < -280) continue
      const c = '#3f7059', d = '#28493f'; g.fillStyle = '#343c5c'; g.fillRect(x + 6, y - 15, w - 12, 9); for (const k of [26, 46, w - 46, w - 26]) dot(g, x + k, y - 6, 7.4, '#2c3350')
      g.fillStyle = c; g.beginPath(); i ? g.roundRect(x, y - 104, w, 90, [9, 9, 3, 3]) : g.roundRect(x, y - 104, w, 90, [9, 34, 6, 3]); g.fill(); g.fillStyle = d; g.fillRect(x, y - 34, w, 20); g.fillStyle = '#e8c456'; g.fillRect(x, y - 42, w, 4); g.fillRect(x, y - 88, w, 2.6)
      g.fillStyle = '#f5f8ff'; g.beginPath(); g.roundRect(x + 2, y - 110, w - (i ? 4 : 26), 9, 5); g.fill()
      if (i) { for (let k = 0; k < 7; k++) { const u = x + 19 + k * 28; g.fillStyle = hash(i * 9 + k) < .12 ? '#c99a5e' : '#ffe09a'; g.fillRect(u, y - 82, 20, 27); if (hash(i * 5 + k, 2) < .55) { dot(g, u + 10, y - 66, 5, '#7c4f3a'); g.fillStyle = '#7c4f3a'; g.fillRect(u + 3, y - 61, 14, 6) } } line(g, [[x + w, y - 90], [x + w + 8, y - 90]], d, 3); line(g, [[x + w + 1, y - 26], [x + w + 8, y - 26]], d, 5) }
      else { g.fillStyle = '#cfe4ef'; g.beginPath(); g.roundRect(x + w - 47, y - 84, 32, 23, [3, 12, 3, 3]); g.fill(); for (let k = 0; k < 4; k++) { g.fillStyle = '#28493f'; g.fillRect(x + 22 + k * 30, y - 80, 20, 16) } dot(g, x + w - 7, y - 50, 5.5, '#fffbe6'); glow(g, x + w + 60, y - 42, 190, '#fff0b8', .7, 46) }
    }
  }
}, top(g, t) { snow(g, t, 210, '#ffffff', 1) } })

function snow(g, t, n, c, far) { for (let i = 0; i < n; i++) { const d = .35 + hash(i, 1) * .9, y = (hash(i, 2) * 1100 + t * 34 * d) % 1060 - 30, x = (hash(i, 3) * 1700 + sin(t * .5 + i) * 26 * d + t * 9 * d) % 1640 - 70; dot(g, x, y, 1.3 + d * 2.1, C(c, .5 + .4 * d)) } }

// 2. A raft between the limestone hills before sunrise. The heron on its post leaves as it passes, and comes back.
STORIES.push({ id: 'raft', en: 'Before the river wakes', paper: '#f4f1e8', still: 21, paint(b, f) {
  const r = seeded(7), Y = 745
  sky(b, [[0, '#b8d3d0'], [.28, '#d6e2d6'], [.5, '#f3e6d2'], [.68, '#fbd9bd'], [.76, '#fbcfae']], 0, H); dot(b, 400, 628, 40, '#fff8ea'); glow(b, 400, 628, 430, '#ffd9a8', .8, 300)
  cloud(b, r, 1080, 190, 420, 30, '#dbe5dc', '#fdf0e0', .5); cloud(b, r, 220, 250, 300, 22, '#dfe4d8', '#fff2e2', .5)
  const karst = (seed, n, hi, wide, c, foot, deep) => { const q = seeded(seed), p = []; for (let i = 0; i < n; i++) p.push([(i + .5 + (q() - .5) * .8) * W / n, hi * (.45 + q() * .6), wide * (.7 + q() * .7)]); ridge(b, x => { let h = 0; for (const [a, t, w] of p) { const d = abs(x - a) / w; h = max(h, t * pow(max(0, 1 - pow(d, 2.5)), .62)) } return Y - 12 - h - 13 * fbm(x / 24, seed) - 5 * fbm(x / 7, seed + 4) }, c, foot, deep) }
  karst(3, 11, 300, 95, '#b7cdc8', '#f3e3d0', 280); mist(b, r, 690, 70, '#fbeedd', .5); karst(8, 8, 245, 98, '#8fb3ac', '#eee2cf', 245); mist(b, r, 716, 50, '#fdf0df', .5)
  const near = (x0, hi, w, s) => { const q = seeded(s), fn = x => { const d = abs(x - x0) / w; return Y + 6 - hi * pow(max(0, 1 - pow(d, 2.7)), .6) - (d < 1 ? 16 * fbm(x / 26, s) : 0) }; b.save(); b.beginPath(); b.moveTo(x0 - w, Y + 4); for (let x = x0 - w; x <= x0 + w; x += 3) b.lineTo(x, fn(x)); b.lineTo(x0 + w, Y + 4); b.clip(); const a = b.createLinearGradient(0, Y - hi, 0, Y + 4); a.addColorStop(0, '#4f8078'); a.addColorStop(.7, '#86aa9c'); a.addColorStop(1, '#d9dcc9'); b.fillStyle = a; b.fillRect(x0 - w, 0, 2 * w, H)
    for (let i = 0; i < 1500; i++) { const x = x0 + (q() * 2 - 1) * w, y = fn(x) + pow(q(), 1.4) * hi; b.globalAlpha = .5 * (1 - (y - Y + hi) / hi * .7); dot(b, x, y, 2 + q() * 3.4, blend(['#437269', '#6b9a86', '#5b8b7c'][floor(q() * 3)], '#ead9b4', cl((x0 - x) / w * .5) * (q() < .5 ? 1 : .3))) } for (let i = 0; i < 22; i++) { const x = x0 + (q() * 2 - 1) * w * .8, y = fn(x) + q() * hi * .6; b.globalAlpha = .35; line(b, [[x, y], [x + (q() - .5) * 9, y + 20 + q() * 50]], '#e9dfc9', 3 + q() * 4) } b.globalAlpha = 1; b.restore() }
  near(1330, 420, 150, 21); near(1140, 250, 112, 31); near(70, 330, 150, 41)
  for (let i = 0; i < 40; i++) { const x = r() < .5 ? r() * 330 : 1000 + r() * 500; dot(b, x, Y - 2 - r() * 7, 7 + r() * 8, blend('#55826f', '#86a88a', r())) } mist(b, r, 738, 26, '#fff2e2', .6, 20)
  const copy = sheet(); copy.getContext('2d').drawImage(b.canvas, 0, 0); const wa = b.createLinearGradient(0, Y, 0, H); wa.addColorStop(0, '#fbdcc2'); wa.addColorStop(.5, '#cfdccf'); wa.addColorStop(1, '#8fb4b0'); b.fillStyle = wa; b.fillRect(-20, Y, W + 40, H - Y)
  for (let y = Y; y < H; y += 3) { b.save(); b.globalAlpha = .62 * (1 - (y - Y) / 420); b.beginPath(); b.rect(0, y, W, 3); b.clip(); b.translate(sin(y * .33) * (1 + (y - Y) * .022) * 2.4, 2 * Y); b.scale(1, -1); b.drawImage(copy, 0, 0); b.restore() }
  for (let i = 0; i < 60; i++) { const y = Y + 8 + pow(r(), 1.5) * 240, k = (y - Y) / 250; line(b, [[r() * W, y]].flatMap(([x]) => [[x, y], [x + 40 + r() * 120 * (.4 + k), y]]), r() < .5 ? C('#ffffff', .35) : C('#6d9a98', .28), 1.5 + k * 2) } mist(b, r, Y + 6, 20, '#fff4e6', .6, 16)
  // the near bank: posts, reeds and a bough of bamboo
  const g = f; for (const [x, y, h] of [[1290, 925, 92], [1318, 938, 66], [1262, 940, 48]]) { line(g, [[x, y], [x, y - h]], '#4e5c55', 11); oval(g, x, y - h, 5.5, 2.6, '#9a9d86'); line(g, [[x, y + 2], [x + 2, y + h * .5]], C('#4e5c55', .3), 9) }
  for (const [x0, n, s] of [[60, 120, 1], [1440, 90, .9], [230, 40, .6]]) for (let i = 0; i < n; i++) { const x = x0 + (r() + r() - 1) * 190 * s, h = (90 + r() * 170) * s, l = (r() - .5) * 90, c = blend('#3d6a5b', '#a9b67c', r()); line(g, [[x, H + 10], [x + l * .3, H - h * .55], [x + l, H - h]], c, 2.6 + r() * 2); if (r() < .25) oval(g, x + l, H - h, 3.6, 13, '#a67c52', .2 + l / 200) }
  const bam = (x, y, a, n) => { for (let i = 0; i < n; i++) { const k = i / n, px = x + cos(a) * k * 420, py = y + sin(a) * k * 420 + k * k * 70; for (let j = 0; j < 2; j++) { const q = a + (r() - .5) * 1.5 + .7, s = 44 + r() * 44; g.save(); g.translate(px, py); g.rotate(q); g.globalAlpha = .9; g.fillStyle = blend('#3f705a', '#8fae78', r()); g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(s * .35, -11, s, 0); g.quadraticCurveTo(s * .35, 11, 0, 0); g.fill(); g.restore() } } line(g, Array.from({ length: 12 }, (_, i) => { const k = i / 11; return [x + cos(a) * k * 420, y + sin(a) * k * 420 + k * k * 70] }), '#5f7f5b', 3.4) }
  bam(-30, 30, .22, 34); bam(-20, 130, .5, 24); bam(40, -20, .5, 26)
}, mid(g, t) {
  t = at(t); const x = mix(-170, 1680, t / LONG), y = 856 + sin(t * 1.1) * 1.6, push = sin(t * 1.25)
  for (const [m, a] of [[-1, .3], [1, 1]]) { g.save(); g.globalAlpha = a; g.translate(x, y); g.scale(1, m); if (m < 0) g.translate(0, -12)
    line(g, [[-120, -2], [-96, 3], [96, 3], [124, -9]], '#8a7a4e', 8); line(g, [[-118, -6], [98, -2], [122, -13]], '#c2ae72', 3.4); for (const k of [-74, -20, 40, 82]) line(g, [[k, -5], [k, 5]], '#6a5a3c', 3)
    line(g, [[-86 - push * 20, 42], [-34 + push * 14, -140]], '#8c8a5a', 3.6); person(g, -48, -3, 92, { coat: '#3f6475', leg: '#39454d', cone: '#d9b36c', hair: '#c9c4ba', arm: [14 + push * 7, -56], long: 36 })
    line(g, [[62, -4], [62, -56], [80, -60]], '#6a5a3c', 3.4); g.fillStyle = '#ffcb6b'; g.beginPath(); g.roundRect(73, -57, 15, 20, 5); g.fill(); line(g, [[73, -57], [88, -57]], '#7a4a32', 3)
    oval(g, 22, -12, 15, 9, '#a8783f'); line(g, [[10, -16], [34, -16]], '#7d5630', 3); oval(g, 104, -19, 5, 10, '#37423f', .2); line(g, [[105, -27], [103, -36], [111, -38]], '#37423f', 4); g.restore() }
  glow(g, x + 80, y - 47, 130, '#ffc46a', .8); glow(g, x + 82, y + 50, 46, '#ffd083', .6, 74)
  for (let i = 0; i < 7; i++) { const w = 26 + i * 24; g.globalAlpha = .5 * (1 - i / 7); line(g, [[x - 130 - i * 46, y + 7 + i * 3], [x - 130 - i * 46 + w * .8, y + 7 + i * 3]], '#ffffff', 2.4) } g.globalAlpha = 1
  for (let i = 0; i < 5; i++) bird(g, 520 + i * 34 + t * 9, 190 + abs(i - 2) * 17 - t * 1.2, 11, t * 4 + i, '#6c8c88', 2.4)
}, top(g, t) {
  t = at(t); const k = cl((t - 25) / 13), up = k > 0 && k < 1, a = k * 2 * PI, x = 1290 - sin(a) * 300 * (k < .5 ? 1 : .8), y = 833 - (1 - cos(a)) * 175
  if (!up) { line(g, [[1286, 833], [1287, 806]], '#5a625c', 2.4); line(g, [[1293, 833], [1291, 806]], '#5a625c', 2.4); oval(g, 1287, 796, 19, 10, '#fbfaf4', -.5); line(g, [[1276, 790], [1266, 773], [1275, 757], [1268, 748]], '#fbfaf4', 6); dot(g, 1269, 747, 5, '#fbfaf4'); line(g, [[1266, 747], [1246, 752]], '#d99a3c', 3) }
  else { const d = cos(a) > 0 === k < .5 ? -1 : 1, w = sin(t * 7); g.save(); g.translate(x, y); g.scale(k < .5 ? -1 : 1, 1); oval(g, 0, 0, 20, 7, '#fbfaf4'); line(g, [[-18, 2], [-44, 7]], '#5a625c', 2.4); line(g, [[16, -2], [27, -7], [35, -3]], '#fbfaf4', 6); line(g, [[36, -3], [50, 0]], '#d99a3c', 3); poly(g, [[-10, -2], [-26, -34 * w - 6], [-4, -46 * w - 5], [11, -2]], '#ffffff'); g.restore() }
  for (let i = 0; i < 9; i++) glow(g, (hash(i) * 1800 + t * (6 + 5 * hash(i, 2)) * (i % 2 ? 1 : -1) + 3600) % 1800 - 150, 735 + hash(i, 4) * 120, 260, '#fff6ea', .33, 20)
} })

// 3. Two on a bicycle on the dyke between the fields. The house sees them coming and puts its lights on.
STORIES.push({ id: 'field', en: 'The long way home', paper: '#fbf3ea', still: 20, paint(b, f) {
  const r = seeded(29), Y = 735
  sky(b, [[0, '#a8c3dc'], [.25, '#cfd5df'], [.45, '#f0d9d0'], [.62, '#fbcdae'], [.74, '#fdd79a']], 0, H); glow(b, 300, 700, 560, '#ffbe7c', .8, 260); dot(b, 300, 664, 33, '#fff6dc'); glow(b, 300, 664, 110, '#fff0c2', .9)
  cloud(b, r, 1130, 230, 330, 92, '#e7c3c8', '#ffe9d8', .8); cloud(b, r, 1300, 300, 240, 60, '#dcb7c4', '#ffdcc4', .7); cloud(b, r, 190, 160, 260, 50, '#dccbd4', '#fff0e4', .7); cloud(b, r, 560, 110, 210, 26, '#dbd0da', '#fff2e8', .5); for (let i = 0; i < 7; i++) cloud(b, r, r() * W, 480 + r() * 130, 170 + r() * 160, 10, '#f3b9a6', '#ffe4c4', .5)
  ridge(b, x => 665 - 110 * fbm(x / 240, 14) + 30, '#a9a8c6', '#f3cdb6', 130); ridge(b, x => 712 - 110 * fbm(x / 190 + 4, 17) + 30, '#8697a8', '#dcc3a8', 110); mist(b, r, 712, 30, '#ffe3c0', .6)
  for (let i = 0; i < 130; i++) { const x = r() * W; dot(b, x, Y - 1 - r() * 9, 5 + r() * 12, blend('#6f8a6e', '#b0a86c', r())) }
  // fields: strips that run to the horizon, lit from the left
  b.fillStyle = '#d8bd62'; b.fillRect(-20, Y, W + 40, H)
  const vx = 420; for (let i = -26; i < 40; i++) { const a = vx + i * 30, c = blend('#9fae55', '#e9c266', hash(i, 5)); poly(b, [[a, Y], [a + 27, Y], [vx + (i + .9) * 200, H], [vx + i * 200, H]], c) } for (const [y, c] of [[752, '#8e9a52'], [778, '#a79d4e'], [822, '#8f9549']]) line(b, [[-20, y], [W + 20, y - 5]], c, 3 + (y - Y) * .05)
  for (let i = 0; i < 6000; i++) { const k = pow(r(), .7), y = Y + k * 190, x = r() * W, h = 3 + k * 15; line(b, [[x, y], [x + 1 + k * 4, y - h]], C(['#f6dc8a', '#b9a848', '#8f9a4b', '#ffeaa8'][floor(r() * 4)], .7), .8 + k * 1.5) } glow(b, 300, 760, 620, '#ffe0a0', .5, 60)
  // poles and wires
  for (let i = 0; i < 6; i++) { const k = pow(.66, i), x = 1470 - (1 - k) * 1060, h = 330 * k; line(b, [[x, Y + 46 * k], [x, Y + 46 * k - h]], '#77707a', 7 * k); line(b, [[x - 32 * k, Y + 46 * k - h * .93], [x + 32 * k, Y + 46 * k - h * .93]], '#77707a', 5 * k); if (i) { const p = pow(.66, i - 1), x1 = 1470 - (1 - p) * 1060; for (const s of [-30, 30]) line(b, Array.from({ length: 9 }, (_, j) => { const q = j / 8; return [mix(x + s * k, x1 + s * p, q), mix(Y + 46 * k - h * .93, Y + 46 * p - 330 * p * .93, q) + sin(q * PI) * 20 * k] }), C('#77707a', .75), 1.6) } }
  // the house under its old tree
  const X = 1190, B = 790; tree(b, r, 1345, B + 6, 96, -1.6, 17, { w: 17, bark: '#6b5548', twig: '#8b7350', open: .74, }); crown(b, r, 1385, 545, 140, 118, '#3f6050', '#6f8c56', '#cdb968', -1, 60); crown(b, r, 1268, 590, 74, 58, '#436552', '#78925a', '#d8bf70', -1, 26); crown(b, r, 1462, 640, 74, 60, '#3f6050', '#6f8c56', '#c2b364', -1, 24)
  const house = (x, w, h, y) => { poly(b, [[x, y], [x, y - h], [x + w, y - h], [x + w, y]], '#f7ece0'); const a = b.createLinearGradient(x, 0, x + w, 0); a.addColorStop(0, C('#ffd9a6', .5)); a.addColorStop(1, C('#a89bb0', .35)); b.fillStyle = a; b.fillRect(x, y - h, w, h); poly(b, [[x - 7, y - h], [x + 16, y - h - 34], [x + w - 16, y - h - 34], [x + w + 7, y - h]], '#555a6c'); for (let i = 0; i < w / 9; i++) line(b, [[x + 16 + i * 8.4, y - h - 33], [x - 3 + i * 9.6, y - h - 1]], '#474b5d', 1.4); line(b, [[x + 12, y - h - 35], [x + w - 12, y - h - 35]], '#3b3f50', 5) }
  house(X + 80, 96, 62, B - 4); house(X - 56, 150, 84, B); for (const x of [X - 62, X + 92]) { poly(b, [[x, B], [x, B - 112], [x + 9, B - 122], [x + 16, B - 112], [x + 16, B]], '#f3e6d9'); line(b, [[x - 4, B - 111], [x + 8, B - 124], [x + 20, B - 111]], '#3b3f50', 6) }
  b.fillStyle = '#7d5a48'; b.fillRect(X + 4, B - 56, 30, 56); for (const x of [X - 34, X + 52]) { b.fillStyle = '#8c8796'; b.fillRect(x, B - 58, 25, 24) } b.fillStyle = '#8c8796'; b.fillRect(X + 118, B - 48, 24, 20); b.fillStyle = '#5b5665'; b.fillRect(X + 70, B - 140, 12, 28)
  for (let i = 0; i < 26; i++) dot(b, X - 90 + i * 11 + r() * 5, B - 1 - r() * 5, 5 + r() * 5, blend('#6f8a4e', '#a3a452', r()))
  // the dyke they ride on, and the grass before it
  const g = f; ridge(g, x => 868 - 8 * sin(x / 330), '#e9cf9c', '#b49a5a', 30); for (let i = 0; i < 260; i++) { const x = r() * W; line(g, [[x, 874 - 8 * sin(x / 330)], [x + (r() - .5) * 8, 862 - r() * 9 - 8 * sin(x / 330)]], blend('#8c9a4c', '#d9b866', r()), 2) }
  g.fillStyle = '#9b9a4c'; g.fillRect(-20, 890, W + 40, 120); for (let i = 0; i < 4200; i++) { const k = r(), y = 888 + k * 125, x = r() * W, h = 24 + k * 46, l = 4 + r() * 16; line(g, [[x, y], [x + l * .3, y - h * .6], [x + l, y - h]], C(['#7f8c42', '#c9ae54', '#e8cc76', '#6a7a3e', '#a8a24a'][floor(r() * 5)], .85), 2 + k * 1.6); if (r() < .24) oval(g, x + l + 2, y - h + 3, 3, 9, r() < .5 ? '#f3d27c' : '#dba94e', -.5) }
  for (const [x, s] of [[120, 1], [1400, .9]]) for (let i = 0; i < 16; i++) { const q = x + (r() - .5) * 170, h = (130 + r() * 90) * s, l = 26 + r() * 30; line(g, [[q, H], [q + l * .3, H - h * .6], [q + l, H - h]], '#a58c56', 2.8); for (let j = 0; j < 16; j++) { const k = j / 16; line(g, [[q + l + k * 12, H - h - 26 + k * 40], [q + l + k * 12 + 5 + 7 * sin(k * PI), H - h - 20 + k * 42]], C(j % 3 ? '#fbe7c6' : '#d9b98a', .85), 2.2) } }
}, mid(g, t) {
  t = at(t); for (const [x, y, w, h, a] of [[1156, 732, 25, 24, 27], [1242, 732, 25, 24, 28.6], [1194, 734, 30, 56, 30.2], [1308, 742, 24, 20, 31.6]]) { const k = ease(a, a + .7, t) * (1 - ease(42.5, 44, t)); if (k > 0) { g.globalAlpha = k; g.fillStyle = '#ffd77c'; g.fillRect(x, y, w, h); if (h < 30) line(g, [[x + w / 2, y], [x + w / 2, y + h]], '#8a5a44', 2); g.globalAlpha = 1; glow(g, x + w / 2, y + h / 2, 74, '#ffc566', .65 * k) } }
  const o = ease(30.6, 31.6, t) * (1 - ease(42.5, 44, t)); if (o > 0) { g.globalAlpha = o; person(g, 1209, 792, 50, { coat: '#7a5a78', hair: '#d8d4d2', bun: 1, dir: -1, arm: [13, -74 - sin(t * 6) * 5] }); g.globalAlpha = 1 }
  puff(g, 1266, 646, t, '#fff3ea', { h: 190, wind: 90, a: .42 }); for (let i = 0; i < 9; i++) { const x = (t * 74 + i * 190) % 1750 - 120; glow(g, x, 765 + i % 4 * 24, 130, '#fff3b8', .3, 8 + i % 4 * 3) }
  for (let i = 0; i < 4; i++) bird(g, 1010 - i * 42 - t * 13, 395 + abs(i - 1.4) * 15 + t, 13, t * 3 + i * .8, '#fffdf6', 3.4)
}, top(g, t) {
  t = at(t); const x = mix(-130, 1185, cl(t / 36)) + 300 * cl((t - 36) / 8), y = 866 - 8 * sin(x / 330), s = 1.16, a = x / 17, k = g; g.save(); g.translate(x, y); g.scale(s, s)
  for (const w of [-36, 36]) { g.strokeStyle = '#3c4156'; g.lineWidth = 3.6; g.beginPath(); g.arc(w, -19, 18, 0, 7); g.stroke(); for (let i = 0; i < 3; i++) { const q = a + i * PI / 3; line(g, [[w - cos(q) * 17, -19 - sin(q) * 17], [w + cos(q) * 17, -19 + sin(q) * 17]], C('#3c4156', .5), 1.3) } }
  const pd = [cos(a * .6) * 8, sin(a * .6) * 8]; line(g, [[-36, -19], [-4, -18], [24, -50], [-14, -48], [-36, -19]], '#2f6f74', 4); line(g, [[-4, -18], [-16, -54]], '#2f6f74', 4); line(g, [[36, -19], [23, -58], [14, -62]], '#3c4156', 4); line(g, [[-25, -56], [-8, -56]], '#4a3a36', 6); line(g, [[-54, -44], [-26, -46]], '#3c4156', 4)
  line(g, [[-14, -58], [8, -42], [-4 + pd[0], -14 + pd[1]]], '#39466a', 9); line(g, [[-14, -58], [5, -40], [-4 - pd[0], -14 - pd[1]]], '#2d3855', 8); poly(g, [[-23, -56], [-5, -56], [6, -92], [-9, -96]], '#e9e3d6'); line(g, [[-1, -88], [8, -72], [17, -62]], '#d8d0c0', 6); dot(g, 4, -104, 9.5, '#eebf98'); g.fillStyle = '#2f2a30'; g.beginPath(); g.arc(3, -106, 10, PI * .75, PI * 1.95); g.fill()
  line(g, [[-44, -48], [-34, -34], [-36, -24]], '#4c5a78', 6); poly(g, [[-52, -46], [-35, -46], [-33, -72], [-47, -73]], '#d95f45'); dot(g, -38, -80, 8.4, '#f0c6a4'); g.fillStyle = '#3a2c2a'; g.beginPath(); g.arc(-39.5, -81.5, 9, PI * .6, PI * 1.95); g.fill(); line(g, [[-49, -82], [-58, -74 + sin(t * 8) * 2]], '#3a2c2a', 4); g.fillStyle = '#4f86a8'; g.fillRect(-62, -70, 11, 18)
  line(g, [[-37, -66], [-28, -84], [-27, -118]], '#f0c6a4', 3.4); line(g, [[-28, -84], [-26, -124]], '#8a6a4a', 2.6); for (let i = 0; i < 4; i++) { const q = t * 5 + i * PI / 2; poly(g, [[-26, -124], [-26 + cos(q) * 17, -124 + sin(q) * 17], [-26 + cos(q + .8) * 11, -124 + sin(q + .8) * 11]], i % 2 ? '#e8483a' : '#ffd05c') } g.restore()
  for (let i = 0; i < 26; i++) { const q = (hash(i, 8) + t * .022 * (1 + hash(i, 9))) % 1; dot(g, q * 1700 - 80, 800 + hash(i, 6) * 170 + sin(t + i) * 12, 2.2, C('#fff6d8', .85)) }
} })

// 4. Rain over a canal town. A cat sits at the foot of the bridge; the umbrella stops beside it, and the two go in together.
const deck = x => x < 470 || x > 1130 ? 824 : 824 - 92 * pow(sin(PI * (x - 470) / 660), .85)
STORIES.push({ id: 'rain', en: 'Room for two', paper: '#eef2ee', still: 22.5, paint(b, f) {
  const r = seeded(41); sky(b, [[0, '#a9bfc2'], [.35, '#c8d6d2'], [.62, '#e6e6da'], [.8, '#f2e4cf']], 0, H)
  cloud(b, r, 300, 150, 460, 60, '#9db3b8', '#dfe8e4', .6); cloud(b, r, 1150, 210, 460, 70, '#a5babd', '#e6ece6', .6); cloud(b, r, 760, 330, 560, 40, '#b9cac8', '#eef0e8', .5)
  ridge(b, x => 655 - 130 * fbm(x / 250, 61) + 30, '#9fb8b6', '#dfe3d8', 130); ridge(b, x => 700 - 120 * fbm(x / 170, 64) + 30, '#86a5a0', '#dbe0d2', 110); mist(b, r, 720, 50, '#eef0e6', .6)
  const home = (g, x, y, w, h, o = {}) => { const a = o.far ?? 0, m = c => blend(c, '#dfe4dc', a); g.fillStyle = m('#f3f1e9'); g.fillRect(x, y - h, w, h); const s = g.createLinearGradient(0, y - h, 0, y); s.addColorStop(0, C('#8fa2a4', .42)); s.addColorStop(.35, C('#8fa2a4', .05)); s.addColorStop(1, C('#7e9390', .35)); g.fillStyle = s; g.fillRect(x, y - h, w, h); const t = h * .36; poly(g, [[x - 9, y - h + 3], [x + 10, y - h - t], [x + w - 10, y - h - t], [x + w + 9, y - h + 3]], m('#4b5760')); for (let i = 0; i < w / 7; i++) line(g, [[x + 10 + i * 7 * (1 - 20 / w), y - h - t + 2], [x - 6 + i * 7 * (1 + 12 / w), y - h + 1]], m(i % 2 ? '#3c4750' : '#5d6a72'), 1.5); line(g, [[x + 4, y - h - t - 1], [x + w - 4, y - h - t - 1]], m('#333c45'), 5); line(g, [[x + 4, y - h - t - 1], [x - 2, y - h - t - 8]], m('#333c45'), 4); line(g, [[x + w - 4, y - h - t - 1], [x + w + 2, y - h - t - 8]], m('#333c45'), 4)
    for (let i = 0; i < (o.win ?? 2); i++) { const q = x + w * (i + .5) / (o.win ?? 2) - 9, lit = o.lit?.includes(i); if (lit) glow(g, q + 9, y - h * .55, 50, '#ffc069', .5); g.fillStyle = lit ? '#ffd58a' : m('#73828a'); g.fillRect(q, y - h * .7, 18, 24); line(g, [[q + 9, y - h * .7], [q + 9, y - h * .7 + 24]], m('#5c4a42'), 1.8); line(g, [[q, y - h * .7 + 12], [q + 18, y - h * .7 + 12]], m('#5c4a42'), 1.8) } }
  for (let i = 0; i < 13; i++) home(b, 360 + i * 62 + r() * 14, 800 - r() * 12, 62 + r() * 24, 44 + r() * 32, { far: .5, win: 2, lit: r() < .35 ? [floor(r() * 2)] : [] }); for (const x of [388, 424, 462, 1000]) crown(b, r, x, 806, 26, 20, '#6f9080', '#8dab8c', '#bccaa0', -1, 10); mist(b, r, 800, 34, '#eaeee6', .55, 20)
  home(b, 1010, 818, 130, 96, { far: .22, lit: [1] }); home(b, 1135, 824, 150, 128, { far: .08, lit: [0] }); home(b, 1280, 826, 170, 166, { lit: [1], win: 3 }); home(b, 1430, 826, 140, 120, { win: 2 })
  // the noodle shop
  home(b, -40, 826, 130, 190, { win: 2 }); glow(b, 205, 760, 330, '#ffbd68', .5, 150); home(b, 88, 826, 246, 156, { win: 0 })
  b.fillStyle = '#5b3f34'; b.fillRect(104, 716, 214, 110); b.fillStyle = '#ffd68c'; b.fillRect(112, 724, 92, 62); b.fillRect(218, 724, 90, 102); glow(b, 262, 770, 120, '#fff0c4', .8); for (const x of [143, 174]) line(b, [[x, 724], [x, 786]], '#6b4636', 3); line(b, [[112, 752], [204, 752]], '#6b4636', 3); b.fillStyle = '#7b5442'; b.fillRect(104, 786, 106, 40)
  for (const [x, h] of [[126, 15], [158, 22], [188, 13]]) { b.fillStyle = '#a5663f'; b.fillRect(x - 8, 786 - h, 15, h) } for (let i = 0; i < 4; i++) { b.fillStyle = i % 2 ? '#35587a' : '#2f4f70'; b.fillRect(219 + i * 22.5, 722, 21, 36); dot(b, 229 + i * 22.5, 740, 5, '#f5efe0') }
  poly(b, [[84, 712], [98, 690], [326, 690], [342, 712]], '#3f4a53'); for (let i = 0; i < 34; i++) line(b, [[99 + i * 6.8, 691], [86 + i * 7.6, 711]], '#55626b', 1.3)
  // bank, bridge, water
  const top = '#b9bfb4', wall = '#8e9a94'; b.fillStyle = top; b.fillRect(-20, 822, 520, 12); b.fillRect(1110, 822, 430, 12); b.fillStyle = wall; b.fillRect(-20, 832, 500, 34); b.fillRect(1120, 832, 420, 34)
  b.save(); b.beginPath(); b.moveTo(440, 870); b.lineTo(452, 826); for (let x = 470; x <= 1130; x += 4) b.lineTo(x, deck(x)); b.lineTo(1148, 826); b.lineTo(1160, 870); b.closePath(); b.moveTo(914, 870); b.arc(800, 870, 114, 0, PI, true); b.closePath(); b.clip('evenodd'); const a = b.createLinearGradient(0, 730, 0, 870); a.addColorStop(0, '#b4b8ac'); a.addColorStop(1, '#73837d'); b.fillStyle = a; b.fillRect(430, 720, 740, 160)
  for (let j = 0; j < 10; j++) for (let i = 0; i < 22; i++) { const x = 440 + i * 34 + (j % 2) * 17, y = 736 + j * 14; b.fillStyle = C(blend('#6f7f7a', '#e2e0d0', r()), .32); b.fillRect(x, y, 32, 12) } for (let i = 0; i < 26; i++) dot(b, 450 + r() * 700, 800 + r() * 70, 4 + r() * 8, C('#7c9a72', .4)); b.restore()
  b.strokeStyle = '#dcdccd'; b.lineWidth = 11; b.beginPath(); b.arc(800, 870, 120, PI, 0); b.stroke(); b.strokeStyle = '#78867f'; b.lineWidth = 2; b.beginPath(); b.arc(800, 870, 114, PI, 0); b.stroke()
  b.fillStyle = '#b6cac4'; b.fillRect(-20, 866, W + 40, 140); const copy = sheet(); copy.getContext('2d').drawImage(b.canvas, 0, 0); for (let y = 866; y < H; y += 3) { b.save(); b.globalAlpha = .5 * (1 - (y - 866) / 190); b.beginPath(); b.rect(-20, y, W + 40, 3); b.clip(); b.translate(sin(y * .41) * (2 + (y - 866) * .05), 2 * 866); b.scale(1, -1); b.drawImage(copy, 0, 0); b.restore() } glow(b, 215, 900, 170, '#ffc678', .6, 70); for (let i = 0; i < 50; i++) { const x = r() * W, y = 872 + r() * 126; line(b, [[x, y], [x + 30 + r() * 90, y]], C(r() < .6 ? '#ffffff' : '#6f9490', .32), 2) }
  // the boat with the black roof
  const q = b; oval(q, 1210, 908, 110, 6, C('#4f6b68', .4)); poly(q, [[1092, 884], [1326, 880], [1298, 908], [1122, 908]], '#4d4a48'); line(q, [[1088, 882], [1122, 888], [1298, 886], [1332, 876]], '#7a7068', 5); q.fillStyle = '#35393d'; q.beginPath(); q.moveTo(1142, 888); q.quadraticCurveTo(1146, 846, 1206, 846); q.quadraticCurveTo(1262, 846, 1268, 888); q.fill(); for (let i = 0; i < 7; i++) line(q, [[1156 + i * 17, 886], [1158 + i * 16, 850 + abs(i - 3) * 2]], '#555b60', 1.8); glow(q, 1278, 866, 50, '#ffc873', .8); dot(q, 1278, 866, 6, '#ffe2a0')
  // willow in front
  const g = f; for (const [x0, y0, n, L] of [[1540, -60, 30, 560], [1330, -80, 20, 360], [-60, -60, 15, 420], [90, -90, 11, 240]]) for (let i = 0; i < n; i++) { const x = x0 + (r() - .5) * 250, l = L * (.45 + r() * .6), s = (r() - .3) * 50, c = blend('#7f9f73', '#c3cf95', r()); line(g, [[x, y0], [x - s * .3, y0 + l * .5], [x - s, y0 + l]], C('#7d9468', .8), 1.5); for (let k = .12; k < 1; k += .03) { const px = x - s * k * k, py = y0 + l * k, d = r() < .5 ? -1 : 1; line(g, [[px, py], [px + d * (3 + r() * 4), py + 11 + r() * 7]], C(c, .9), 2.6) } }
}, mid(g, t) {
  t = at(t); const out = ease(42.6, 44, t), fade = 1 - ease(37, 38.4, t), x = t < 20 ? mix(1560, 566, t / 20) : t < 26 ? 566 : mix(566, 262, cl((t - 26) / 11)), moving = t < 20 || t > 26
  for (const [lx, ly, p] of [[96, 742, 0], [330, 742, 1.4]]) { const s = sin(t * 1.1 + p) * 2.4; line(g, [[lx, ly - 30], [lx + s, ly - 14]], '#5b3f34', 2); glow(g, lx + s, ly, 84, '#ff9a5c', .6); oval(g, lx + s, ly, 13, 15, '#e0492f'); oval(g, lx + s, ly, 6, 14, '#ff8a52'); line(g, [[lx + s - 7, ly - 15], [lx + s + 7, ly - 15]], '#e9bf63', 4); line(g, [[lx + s, ly + 16], [lx + s, ly + 28]], '#e9bf63', 2.4) }
  puff(g, 166, 712, t, '#ffffff', { h: 100, wind: 40, a: .5, n: 9 })
  if (t > 38) { g.globalAlpha = ease(38, 39.4, t) * (1 - out); cat(g, 160, 786, 1, '#5e4636', t); person(g, 262, 824, 72, { coat: '#54707a', dir: -1, tail: 1 }); g.globalAlpha = 1 }
  if (t > 26) { if (fade > 0) { g.globalAlpha = fade; cat(g, x - 42, deck(x - 42), 1.1, '#d98b45', t, { dir: -1, step: t * 9 }); g.globalAlpha = 1 } } else cat(g, 522, deck(522), 1.15, '#d98b45', t, { dir: t > 17 ? 1 : -1 }); if (out > 0) { g.globalAlpha = out; cat(g, 522, deck(522), 1.15, '#d98b45', t, { dir: -1 }); g.globalAlpha = 1 }
  if (fade > 0) { const y = deck(x), low = t > 20.5 && t < 25.6 ? min(1, (t - 20.5), (25.6 - t) * 1.4) : 0, ux = x - 8 - low * 12, uy = y - 92 + low * 5; g.globalAlpha = fade; person(g, x, y, 74, { coat: '#54707a', leg: '#37424a', dir: -1, tail: 1, long: 26, step: moving ? t * 6.6 : null, arm: [8, -58], t }); line(g, [[x - 7, y - 42], [ux, uy - 12]], '#6b4a38', 2.6)
    g.save(); g.translate(ux, uy); g.rotate(-.06 - low * .22); g.fillStyle = '#d8402f'; g.beginPath(); g.moveTo(-46, 8); g.quadraticCurveTo(-32, -26, 0, -28); g.quadraticCurveTo(32, -26, 46, 8); for (let i = 0; i < 4; i++) g.quadraticCurveTo(46 - i * 23 - 11.5, 1, 46 - (i + 1) * 23, 8); g.fill(); g.fillStyle = C('#ff8f66', .8); g.beginPath(); g.moveTo(-40, 1); g.quadraticCurveTo(-28, -22, -2, -26); g.quadraticCurveTo(-16, -12, -19, 2); g.fill(); for (const k of [-23, 0, 23]) line(g, [[0, -28], [k * .8, -12], [k, 5]], '#a52c22', 1.4); line(g, [[0, -28], [0, -35]], '#6b4a38', 3); g.restore(); g.globalAlpha = 1 }
  for (let i = 0; i < 5; i++) { const k = ((t * .5 + hash(i, 3)) % 1); dot(g, 92 + i * 60, 714 + k * k * 108, 1.8, C('#ffffff', .8)) }
}, top(g, t) {
  for (let i = 0; i < 46; i++) { const k = (t * .55 + hash(i, 1)) % 1, n = floor(t * .55 + hash(i, 1)), x = hash(i, n + 2) * 1560 - 30, y = 876 + hash(i, n + 5) * 116; g.strokeStyle = C('#ffffff', .75 * (1 - k)); g.lineWidth = 2; g.beginPath(); g.ellipse(x, y, 3 + k * 20, 1 + k * 5, 0, 0, 7); g.stroke() }
  for (let i = 0; i < 300; i++) { const d = .5 + hash(i, 1) * .8, y = (hash(i, 2) * 1100 + t * 520 * d) % 1080 - 50, x = (hash(i, 3) * 1650 - t * 60 * d + 1e5) % 1650 - 70; line(g, [[x, y], [x - 4 * d, y + 30 * d]], C(i % 4 ? '#ffffff' : '#7d979c', .24 + .2 * d), 1.5) }
} })

// 5. A boat comes in at dusk. The light on the headland finds it, and somebody is at the end of the pier.
STORIES.push({ id: 'light', en: 'The light is on', paper: '#f6eeee', still: 23.5, paint(b, f) {
  const r = seeded(53), Y = 712; sky(b, [[0, '#8ea7dc'], [.25, '#b7b8e2'], [.45, '#e3bfd6'], [.6, '#fbbfae'], [.71, '#ffdba3']], 0, H); glow(b, 470, 705, 620, '#ffd08a', .85, 210); dot(b, 470, 690, 30, '#fff7e0'); glow(b, 470, 690, 120, '#fff0c8', .9)
  cloud(b, r, 200, 210, 340, 84, '#b3a6d2', '#ffd9d2', .9); cloud(b, r, 90, 330, 260, 60, '#c3a2c6', '#ffcdbb', .8); cloud(b, r, 820, 130, 360, 46, '#b9b1da', '#fbd9da', .7); for (let i = 0; i < 10; i++) cloud(b, r, r() * W, 470 + r() * 180, 200 + r() * 180, 9, '#d995a6', '#ffe0b4', .6)
  ridge(b, x => x < 760 ? 712 - 46 * fbm(x / 130, 71) * st(760, 420, x) + 2 : 800, '#a99ac6', '#d9a9b4', 50)
  const w = b.createLinearGradient(0, Y, 0, H); w.addColorStop(0, '#f6c6a8'); w.addColorStop(.22, '#c9a9c6'); w.addColorStop(.6, '#8593c8'); w.addColorStop(1, '#6679b2'); b.fillStyle = w; b.fillRect(-20, Y, W + 40, H)
  for (let i = 0; i < 1500; i++) { const k = pow(r(), 1.5), y = Y + 3 + k * 285, x = r() * W, l = 8 + k * 60, near = exp(-pow((x - 470) / (70 + k * 260), 2)); b.globalAlpha = .25 + .4 * r(); line(b, [[x, y], [x + l * .5, y - k * 3], [x + l, y]], r() < near ? '#fff0c4' : r() < .5 ? '#a7aee0' : '#6473b0', 1.4 + k * 2.2) } b.globalAlpha = 1
  // headland
  const top = x => x < 1040 ? 900 : mix(850, 694, st(1050, 1215, x)) - 10 * fbm(x / 40, 77); b.fillStyle = '#7b6f92'; b.beginPath(); b.moveTo(1030, 872); for (let x = 1040; x <= W + 20; x += 4) b.lineTo(x, top(x)); b.lineTo(W + 20, 900); for (let x = W + 20; x > 1030; x -= 14) b.lineTo(x, 872 + 12 * fbm(x / 22, 81)); b.fill()
  b.save(); b.clip(); for (let i = 0; i < 420; i++) { const x = 1040 + r() * 480, y = top(x) + 8 + r() * 180, s = 7 + r() * 20; poly(b, [[x, y], [x + s, y - s * .4], [x + s * 1.3, y + s * .5], [x + s * .3, y + s * .9]], C(['#5f567c', '#95839f', '#c79aa0', '#6e648a', '#e8b7a4'][floor(r() * 5)], .55)) } for (let i = 0; i < 1100; i++) { const x = 1050 + r() * 460, y = top(x) + pow(r(), 2) * 40; line(b, [[x, y + 4], [x + (r() - .5) * 6, y - 5 - r() * 4]], ['#7f9a72', '#a9ab72', '#5e7f6b', '#d8bd84'][floor(r() * 4)], 2) } b.restore()
  for (let i = 0; i < 60; i++) { const x = 1030 + r() * 480; oval(b, x, 880 + r() * 12, 10 + r() * 22, 3, C('#ffffff', .5)) }
  // cottage
  poly(b, [[1172, 712], [1172, 672], [1246, 672], [1246, 712]], '#f7ebe2'); poly(b, [[1164, 674], [1182, 644], [1236, 644], [1254, 674]], '#8a5664'); b.fillStyle = '#8a5664'; b.fillRect(1222, 630, 10, 20); for (const x of [1182, 1218]) { b.fillStyle = '#ffd98a'; b.fillRect(x, 681, 17, 16); glow(b, x + 8, 690, 44, '#ffc76e', .7) }
  for (let i = 0; i < 9; i++) line(b, [[1262 + i * 27, 706], [1262 + i * 27, 688]], '#f5e9e4', 4); line(b, [[1262, 694], [1500, 694]], '#f5e9e4', 3)
  // lighthouse
  const X = 1362, lo = 700, hi = 300; poly(b, [[X - 41, lo], [X - 25, hi], [X + 25, hi], [X + 41, lo]], '#fbf3ec'); const half = y => mix(41, 25, (lo - y) / (lo - hi)); for (const [a, c] of [[620, 548], [474, 408], [348, 308]]) poly(b, [[X - half(a), a], [X - half(c), c], [X + half(c), c], [X + half(a), a]], '#d8574a'); const sh = b.createLinearGradient(X - 40, 0, X + 40, 0); sh.addColorStop(0, C('#ffd9a8', .5)); sh.addColorStop(.35, C('#ffffff', 0)); sh.addColorStop(1, C('#5b5a92', .55)); b.save(); b.beginPath(); b.moveTo(X - 41, lo); b.lineTo(X - 25, hi); b.lineTo(X + 25, hi); b.lineTo(X + 41, lo); b.clip(); b.fillStyle = sh; b.fillRect(X - 50, hi, 100, lo - hi); b.restore()
  for (const y of [590, 510, 440, 376]) { b.fillStyle = '#4d4f7c'; b.beginPath(); b.roundRect(X - 6, y, 11, 18, 5); b.fill() } b.fillStyle = '#4a4c74'; b.fillRect(X - 36, hi - 8, 72, 10); for (let i = 0; i < 8; i++) line(b, [[X - 34 + i * 9.7, hi - 8], [X - 34 + i * 9.7, hi - 26]], '#4a4c74', 2); line(b, [[X - 35, hi - 26], [X + 35, hi - 26]], '#4a4c74', 2.6); b.fillStyle = '#fff0b4'; b.fillRect(X - 17, hi - 50, 34, 42); for (const k of [-17, 0, 17]) line(b, [[X + k, hi - 50], [X + k, hi - 8]], '#4a4c74', 3); poly(b, [[X - 24, hi - 50], [X, hi - 80], [X + 24, hi - 50]], '#c24a44'); line(b, [[X, hi - 80], [X, hi - 94]], '#4a4c74', 3)
  // the pier
  b.fillStyle = '#8b6b62'; b.fillRect(880, 842, 200, 9); b.fillStyle = '#c79a80'; b.fillRect(880, 839, 200, 5); for (let i = 0; i < 8; i++) { const x = 890 + i * 26; line(b, [[x, 842], [x, 886]], '#6a5260', 6); line(b, [[x, 890], [x + 3, 925]], C('#6a5260', .3), 5) } for (const x of [884, 950]) { line(b, [[x, 842], [x, 822]], '#6a5260', 7) }
  // the near shore: grass, lupins and a bench
  const g = f, lie = x => 1010 - 190 * st(560, -60, x) - 12 * fbm(x / 60, 91); g.fillStyle = '#6f8a72'; g.beginPath(); g.moveTo(-20, H + 10); for (let x = -20; x < 640; x += 5) g.lineTo(x, lie(x)); g.lineTo(640, H + 10); g.fill(); line(g, [[120, 884], [120, 838]], '#7c5a52', 7); line(g, [[206, 890], [206, 846]], '#7c5a52', 7); for (const y of [812, 826]) line(g, [[108, y], [220, y + 6]], '#a8796a', 7); line(g, [[104, 846], [222, 852]], '#b98a76', 9); line(g, [[116, 846], [114, 806]], '#7c5a52', 5); line(g, [[212, 850], [212, 812]], '#7c5a52', 5)
  for (let i = 0; i < 1700; i++) { const x = r() * 620 - 20, y = lie(x) + r() * 150, h = 12 + r() * 26; line(g, [[x, y + 6], [x + 3, y - h * .5], [x + 5 + r() * 9, y - h]], C(['#5f7f6c', '#8ba07a', '#d3b988', '#466a62', '#a9ab7c'][floor(r() * 5)], .9), 2.2) } for (let i = 0; i < 46; i++) { const x = r() * 520 - 10, y = lie(x) + 20 + r() * 110, h = 34 + r() * 42, c = ['#9a86d2', '#e39ab8', '#f6e3ec', '#7e78c8'][floor(r() * 4)]; line(g, [[x, y], [x + 2, y - h]], '#5f7f6c', 2.4); for (let k = 0; k < 9; k++) for (const d of [-1, 1]) dot(g, x + 2 + d * (1 + 4.4 * (1 - k / 10)), y - h * .45 - k * h * .07, 3.2 * (1 - k / 14), c) }
}, mid(g, t) {
  t = at(t); const X = 1362, y = 271, a = t * 2 * PI / 11, out = 1 - ease(42.6, 44, t) + ease(1, 0, t) * 0, k = cl(t / 33), e = 1 - pow(1 - k, 1.6), x = mix(90, 818, e), by = mix(738, 866, pow(e, 1.35)), s = mix(.42, 1.12, e) * 1.15, bob = sin(t * 1.3) * .03
  glow(g, X, y, 120, '#fff2bc', .95); for (const d of [0, PI]) { const c = cos(a + d), q = sin(a + d), L = 1350 * abs(c), wd = 46 + 70 * (1 - abs(c)); if (q < -.94) continue; const gr = g.createLinearGradient(X, 0, X + Math.sign(c) * max(60, L), 0); gr.addColorStop(0, C('#fff6cf', .72)); gr.addColorStop(.45, C('#fff3cc', .24)); gr.addColorStop(1, C('#fff3cc', 0)); g.fillStyle = gr; g.beginPath(); g.moveTo(X, y - 8); g.lineTo(X + Math.sign(c) * max(60, L), y - wd + 90 * q * .6); g.lineTo(X + Math.sign(c) * max(60, L), y + wd + 90 * q * .6); g.lineTo(X, y + 8); g.fill(); if (q > .97) glow(g, X, y, 330, '#fff6d2', (q - .97) * 26) }
  g.globalAlpha = min(1, t / 1.2) * out; glow(g, x + 42 * s, by - 24 * s, 80 * s, '#ffd484', .9); for (const m of [-1, 1]) { g.save(); g.translate(x, by); g.scale(s, s * m); if (m < 0) { g.globalAlpha *= .28; g.translate(0, -12) } g.rotate(bob); poly(g, [[-52, -14], [50, -16], [36, 6], [-38, 6]], '#f7efe8'); poly(g, [[-46, -3], [43, -4], [36, 6], [-38, 6]], '#3f6a8c'); line(g, [[2, -14], [2, -132]], '#7a5850', 3.6); const fl = k < 1 ? 1 : 1 - .0; poly(g, [[6, -128], [9, -22], [54 * fl, -26], [36 * fl, -78]], '#f5d9b4'); poly(g, [[-1, -124], [-3, -24], [-42, -24], [-22, -74]], '#e0674f'); line(g, [[2, -132], [14, -128 + sin(t * 5) * 2]], '#e0674f', 4); g.restore() } person(g, x - 30 * s, by - 10 * s, 42 * s, { coat: '#e8b040', hat: '#3f6a8c' }); dot(g, x + 46 * s, by - 24 * s, 4.4 * s, '#fff0c4'); g.globalAlpha = 1
  const wave = t > 20 && t < 42; glow(g, 927, 815, 76, '#ffce7c', .9); person(g, 912, 838, 66, { coat: '#463c78', leg: '#2e2c52', hair: '#3a2a30', dir: -1, tail: 1, long: 24, arm: wave ? [16 + sin(t * 6) * 6, -112] : [11, -48] }); line(g, [[918, 802], [926, 812]], '#4a4c74', 2); dot(g, 927, 815, 5.4, '#fff2c4'); glow(g, 920, 842, 90, '#ffd694', .6, 14); glow(g, 920, 880, 40, '#ffce8a', .5, 50)
  for (let i = 0; i < 6; i++) { const q = t * .22 + i * 1.05; bird(g, 1130 + cos(q) * (150 + i * 16), 480 + sin(q) * 54 - i * 12, 13 - i, t * 5 + i * 2, '#ffffff', 3) }
}, top(g, t) { for (let i = 0; i < 90; i++) { const k = .5 + .5 * sin(t * 1.7 + i * 2.4), y = 720 + hash(i, 2) * 240, s = (y - 712) / 260; if (k > .5) { const x = 470 + (hash(i, 1) - .5) * (150 + s * 620); if (y > 830 + 160 * (1 - st(560, -60, x)) && x < 560) continue; line(g, [[x, y], [x + 8 + 26 * s, y]], C('#fff3cf', (k - .5) * 1.5), 2 + s * 1.6) } } } })

// 6. A tent by a mountain lake. A star falls, and one of the two points at it.
STORIES.push({ id: 'stars', dark: 1, en: 'Did you see that?', paper: '#1b2848', veil: .62, still: 9.1, paint(b, f) {
  const r = seeded(67), Y = 772; sky(b, [[0, '#141f45'], [.3, '#22376a'], [.52, '#3b5a8c'], [.66, '#7489a8'], [.76, '#e5ab86']], 0, H)
  for (let i = 0; i < 260; i++) { const k = r(), d = (r() + r() + r() - 1.5) * 190; glow(b, 260 + k * 1000 + d * .55, 640 - k * 700 + d, 40 + r() * 90, ['#7f93d0', '#b79bd0', '#5f84c4', '#d9b6c8'][floor(r() * 4)], .11 + r() * .1) } for (let i = 0; i < 60; i++) { const k = r(), d = (r() - .5) * 90; glow(b, 290 + k * 1000 + d, 620 - k * 690 + d, 30 + r() * 50, '#1a2850', .22) }
  for (let i = 0; i < 1500; i++) { const band = r() < .6, k = r(), d = (r() + r() + r() - 1.5) * 200, x = band ? 260 + k * 1000 + d * .55 : r() * W, y = band ? 640 - k * 700 + d : pow(r(), 1.2) * 690; if (y < 0 || y > 690) continue; const s = pow(r(), 7); dot(b, x, y, 1.1 + s * 3.2, C(['#ffffff', '#dfe9ff', '#ffe9cc'][floor(r() * 3)], .35 + s * .65)); if (s > .8) glow(b, x, y, 20, '#dfe9ff', .6) }
  glow(b, 420, 760, 760, '#ffb98a', .5, 120)
  const mount = (base, hi, sc, s, c, foot, snowline) => { const F = x => base - hi * pow(fbm(x / sc, s, 5), 1.5) * 1.9; ridge(b, F, c, foot, hi); for (let x = -10; x < W; x += 3) { const y = F(x), d = F(x + 6) - y; if (y < snowline) { const len = (snowline - y) * (.3 + .8 * fbm(x / 13, s + 3)); for (let q = 0; q < len; q += 3) { const n = fbm((x - q * .55) / 21 + 40, s + 6) + fbm((x + q * .8) / 9, s + 9) * .35 - q / len * .12 - (d > 0 ? .1 : -.05), k = st(.5, .66, n); b.fillStyle = C(blend('#7f93c4', '#f6ebee', k), .92 * (1 - pow(q / len, 5))); b.fillRect(x, y + q, 3.4, 3.4) } } } }
  mount(760, 330, 330, 101, '#4d628f', '#93a0b6', 590); mist(b, r, 745, 40, '#c9b6bb', .4); mount(776, 190, 210, 108, '#33486f', '#5c6f8c', 0); for (let i = 0; i < 190; i++) { const x = r() * W; pine(b, r, x, Y + 3, 20 + r() * 38, blend('#1f3353', '#36506f', r())) }
  const copy = sheet(); copy.getContext('2d').drawImage(b.canvas, 0, 0); for (let y = Y; y < 880; y += 3) { b.save(); b.beginPath(); b.rect(0, y, W, 3); b.clip(); b.fillStyle = '#34507c'; b.fillRect(0, y, W, 3); b.globalAlpha = .82; b.translate(sin(y * .5) * (1 + (y - Y) * .03), 2 * Y); b.scale(1, -1); b.drawImage(copy, 0, 0); b.restore() } for (let i = 0; i < 40; i++) { const x = r() * W, y = Y + 6 + r() * 90; line(b, [[x, y], [x + 40 + r() * 100, y]], C('#c6d2ec', .25), 2) }
  const g = b, lie = x => 866 + 12 * sin(x / 210) - 16 * fbm(x / 90, 121); ridge(g, lie, '#2c4a55', '#15263a', 130); for (let i = 0; i < 3600; i++) { const x = r() * W, k = r(), y = lie(x) + 4 + k * 140, h = 7 + k * 20, d = exp(-pow(hypot(x - 470, (y - 905) * 2.4) / 190, 2)); line(g, [[x, y], [x + 3, y - h]], C(blend(['#2f5158', '#3e6660', '#22404e', '#4d7469'][floor(r() * 4)], '#f0a75c', d * .8), .8), 2) }
  // tent
  const X = 285, B = 905; glow(g, X, B - 40, 260, '#ffae5c', .6, 130); poly(g, [[X - 112, B], [X - 6, B - 122], [X + 62, B + 6]], '#f0954a'); poly(g, [[X - 6, B - 122], [X + 62, B + 6], [X + 118, B - 14], [X + 46, B - 116]], '#c56a3c'); glow(g, X - 24, B - 34, 84, '#fff0ba', .95, 60); poly(g, [[X - 6, B - 122], [X - 30, B + 2], [X + 20, B + 4]], '#ffe7a6'); line(g, [[X - 6, B - 122], [X - 30, B + 2]], '#a9552f', 2.6); line(g, [[X - 6, B - 122], [X + 20, B + 4]], '#a9552f', 2.6); line(g, [[X - 112, B], [X - 6, B - 122], [X + 46, B - 116], [X + 118, B - 14]], '#ffcf8c', 2.4); line(g, [[X - 6, B - 122], [X - 158, B + 4]], '#8b8a92', 1.4); line(g, [[X + 46, B - 116], [X + 168, B - 10]], '#8b8a92', 1.4)
  for (const [x, a] of [[460, .25], [486, -.3], [472, 0]]) line(g, [[x - 20, 918 + a * 10], [x + 24, 918 - a * 10]], '#6b4536', 7); for (let i = 0; i < 9; i++) oval(g, 436 + i * 9.5, 925 + sin(i) * 3, 6, 4, '#68707f')
  line(g, [[556, 918], [652, 914]], '#5b4138', 15); oval(g, 653, 914, 5, 8, '#b98c66')
  const h = f; for (const [x, y, s] of [[60, 960, 560], [-10, 1000, 430], [150, 985, 300], [1440, 985, 760], [1340, 1000, 500], [1510, 1000, 560], [1255, 1000, 260]]) pine(h, r, x, y, s, blend('#122339', '#1d3549', r())); ridge(h, x => 968 + 20 * sin(x / 170) - 14 * fbm(x / 40, 131) + 26 * st(1000, 760, abs(x - 620) + 400), '#14273a', '#0e1c2e', 60); for (let i = 0; i < 500; i++) { const x = r() * W, y = 975 + r() * 30; line(h, [[x, y + 10], [x + (r() - .5) * 14, y - 12 - r() * 26]], C(['#1d3a48', '#2a4c55', '#12283a'][floor(r() * 3)], .9), 2.4) }
}, mid(g, t) {
  t = at(t); const fl = .8 + .2 * sin(t * 9) * sin(t * 5.3); glow(g, 472, 895, 230, '#ff9c48', .5 * fl, 120); for (let i = 0; i < 6; i++) { const q = t * (3 + i * .6) + i * 2, hh = (32 + 20 * sin(q)) * (1 - abs(i - 2.5) * .17); poly(g, [[458 + i * 5 - 7, 915], [458 + i * 5 + sin(q * 1.3) * 5, 915 - hh - 12], [458 + i * 5 + 8, 915]], i % 2 ? '#ffe28a' : '#ff8f3c') } glow(g, 472, 900, 50, '#fff0b0', .8 * fl)
  for (let i = 0; i < 14; i++) { const k = (t * .3 + hash(i, 4)) % 1; dot(g, 472 + sin(k * 9 + i) * 15 + k * 22, 890 - k * 170, 2 * (1 - k) + .6, C('#ffc46c', 1 - k)) }
  const S = [[7.8, 9.6], [29, 30.7]], see = S.some(([a]) => t > a + .5 && t < a + 4); const sit = (x, c, o) => { g.save(); g.translate(x, 912); line(g, [[2, -8], [-20, -12], [-25, 8]], '#26324e', 10); poly(g, [[-9, -4], [11, -4], [9, -42], [-8, -43]], c); oval(g, 0, -41, 10, 6, c); line(g, o.up ? [[-3, -38], [-16, -56], [-30, -78]] : [[-3, -36], [-13, -24], [-22, -17]], blend(c, '#000000', .15), 6); dot(g, -1 - (o.up || o.look ? 1 : 0), -55, 9, '#e9b88e'); g.fillStyle = o.hair; g.beginPath(); g.arc(.6, -56.5, 9.8, -PI * .75, PI * .5); g.fill(); if (o.tail) line(g, [[9, -58], [13, -46], [11, -36]], o.hair, 5); line(g, [[-9, -4], [-8, -40]], C('#ffb765', .8), 3); g.restore() }
  sit(584, '#c65c4a', { hair: '#3a2a2c', tail: 1, up: see }); sit(626, '#4f7ba0', { hair: '#2c2a34', look: see }); g.fillStyle = '#e9dcc4'; g.fillRect(606, 903, 7, 8); puff(g, 609, 900, t, '#ffffff', { h: 26, wind: 8, s: 3, grow: 6, a: .4, n: 5 })
  S.forEach(([a, b], i) => { const k = (t - a) / (b - a); if (k > 0 && k < 1) { const x = mix([1120, 930][i], [660, 420][i], k), y = mix([40, 30][i], [205, 190][i], k), al = sin(PI * k); for (let j = 0; j < 30; j++) { const q = j / 30; dot(g, x + q * 190, y - q * 68, 4 * (1 - q) + .5, C('#fffbe8', al * (1 - q))) } glow(g, x, y, 42, '#ffffff', al) } })
  for (let i = 0; i < 24; i++) { const x = hash(i, 11) * W, y = hash(i, 12) * 420, k = pow(.5 + .5 * sin(t * (.8 + hash(i, 13)) + i * 3), 4); glow(g, x, y, 15, '#ffffff', k); dot(g, x, y, 2.4 * k, '#ffffff') }
}, top(g, t) { for (let i = 0; i < 30; i++) { const x = 700 + hash(i, 1) * 760 + sin(t * .5 + i) * 30, y = 850 + hash(i, 2) * 110 + sin(t * .7 + i * 2) * 16, k = pow(.5 + .5 * sin(t * 1.3 + i * 2.2), 3); glow(g, x, y, 22, '#ffe27c', .9 * k); dot(g, x, y, 2.6 * k, '#fffbd0') } } })

// The great landscapes, drawn again with nothing but points. As in the app's own scenes, a scene answers two questions for each point:
// how large is it (V), and where does it lie in the scene's row of colours (C). land() is asked once, air() on every frame, haze() thins the points out.
;(() => {
  const fr = x => x - floor(x), at = (a, b, x) => { x = min(1, max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x) }, rnd = (x, y) => fr(sin(x * 127.1 + y * 311.7) * 43758.5453), atan = Math.atan2, TAU = PI * 2
  const noise = (x, y) => { const a = floor(x), b = floor(y), u = at(0, 1, x - a), v = at(0, 1, y - b), p = rnd(a, b), q = rnd(a, b + 1); return (p + (rnd(a + 1, b) - p) * u) * (1 - v) + (q + (rnd(a + 1, b + 1) - q) * u) * v }, soft = (x, y) => noise(x, y) * .65 + noise(x * 2.2 + 7, y * 2.2) * .35
  const line = p => x => { let i = 1; while (i < p.length - 1 && p[i][0] < x) i++; const a = p[i - 1], b = p[i]; return a[1] + (b[1] - a[1]) * min(1, max(0, (x - a[0]) / (b[0] - a[0]))) }
  const fold = (x, d, s) => { const n = noise(x / 74 + d / 210 + s, d / 150 + s), m = noise(x / 46 - d / 120 + s, d / 90); return at(.4, .6, n * .62 + m * .38) }   // the lit and the dark side of a spur
  const clouds = (x, y, t, k = .5) => at(k, k + .2, soft(x / 250 - t * .035, y / 78 + 3)), geese = (g, t, y0, c) => { const p = fr(t / 62 + .1), x = -150 + p * (W + 320), y = y0 - p * 60; for (let i = 0; i < 7; i++) { const s = i % 2 ? 1 : -1, n = ceil(i / 2), X = x - n * 40, Y = y + s * n * 17, f = sin(t * 4 + i * .8) * 9; for (const q of [-2, -1, 0, 1, 2]) dot(g, X + q * 7.6, Y - abs(q) * f * .5, 3.2, c) } }
  // mountains as a child would fold them from paper: every summit has a bright side and a dark side, the edge between them runs down unevenly
  const peaks = (list, seed) => (x, y) => { let d = -1e9, k = 0; list.forEach((p, i) => { const e = y - p[1] - abs(x - p[0]) * p[2]; if (e > d) { d = e; k = i } }); d -= 5 * noise(x / 17, seed); if (d < 0) return null; const p = list[k], h = y - p[1], u = x - p[0], w = min(1, h / 190), edge = h * .22 * (rnd(k, seed) - .5) + w * (15 * sin(h / 34 + k * 2) + 8 * sin(h / 13 + k)); return { d, h, dark: u > edge, rib: fr((u - edge) / (26 + h * .2) + .12 * sin(h / 24)), k } }
  // table mountains: a steep dark wall, a pale slope, and again, always along the outline
  const mesa = (f, s) => (x, y) => { const d = y - f(x) - 4 * noise(x / 13, s); if (d < 0) return 0; if (d < 9) return .1; const q = fr(d / 78), wall = q < .46; return wall ? (fr(x / 23 + .3 * noise(x / 40, s + d / 200)) < .3 ? .62 : .95) : .24 + .22 * at(.46, 1, q) }
  const side = x => at(400, 620, abs(x - 750))                    // the box stands in the middle of the page: what is tall rises beside it, what is low lies under it
  let V = 0, C = 0; const put = (v, c) => { V = v; C = c; return true }
  const add = (id, zh, en, tell, paper, hues, o) => STORIES.push({ id, zh, en, tell, paper, hues, kind: 1, veil: .62, still: 14, plain: 3, get V() { return V }, get C() { return C }, ...o })
  const LIGHT = '#fbfaf7'

  { const P = peaks([[40, 560, .8], [172, 430, 1.15], [335, 640, .8], [500, 675, .8], [690, 645, .75], [850, 690, .8], [1000, 655, .8], [1150, 610, .9], [1322, 350, 1.15], [1462, 560, .9]], 2), r = line([[0, 640], [150, 600], [260, 545], [330, 585], [420, 560], [500, 628], [610, 590], [700, 455], [742, 500], [800, 560], [860, 520], [930, 590], [1010, 548], [1120, 622], [1260, 600], [1380, 660], [1500, 630]])
    add('teton', '', 'Autumn under the Tetons', '', LIGHT, ['#3f86c9', '#4c5f8f', '#d99a2b', '#5f7d3a'], {
      land(x, y) { const top = r(x), i = floor(x / 30), c = (i + .5) * 30, h = 46 + 44 * rnd(i, 2), tree = 862 - h + abs(x - c) * h / 17
        if (y > 945) return put(.2 + .42 * at(.45, .7, noise(x / 130, y / 9)), 2 + .5 * noise(x / 90, y / 20)); if (y > min(tree, 885 + 14 * noise(x / 40, 4))) return put(y > 885 ? .62 : .92, rnd(i, 9) < .56 ? 2 : 3)
        const f = P(x, y); if (f) return f.dark ? put(f.rib < .2 ? .5 : .9, 1) : put(f.d < 8 ? .8 : f.rib < .17 ? .62 : .2 + .2 * at(60, 260, f.h), 1) },
      air(x, y, t) { put((.16 + .4 * at(620, 0, y)) * (1 - clouds(x, y, t)) + .035, 0) }, over(g, t) { geese(g, t, 300, '#3d4560') } }) }

  { const A = mesa(line([[0, 470], [205, 470], [250, 600], [430, 690], [520, 650], [640, 650], [690, 710], [900, 715], [1130, 690], [1215, 560], [1250, 430], [1405, 430], [1440, 540], [1500, 560]]), 3), B = mesa(line([[0, 740], [70, 650], [290, 650], [350, 760], [610, 820], [690, 720], [720, 672], [870, 672], [905, 730], [970, 815], [1180, 790], [1260, 660], [1500, 660]]), 8), D = mesa(line([[0, 870], [300, 910], [430, 835], [560, 835], [640, 925], [900, 945], [1010, 855], [1190, 855], [1260, 920], [1500, 880]]), 5)
    add('canyon', '', 'A sea of cloud, Grand Canyon', '', LIGHT, ['#8c3b2f', '#d9673a', '#a493c4', '#6f9fce'], {
      land(x, y) { let v; if (v = D(x, y)) return put(v, .1); if (v = B(x, y)) return put(v * .95, 1); if (v = A(x, y)) return put(v * .62, 2) },
      air(x, y, t) { put(.05 + .3 * at(520, 0, y) * (1 - clouds(x, y, t, .46)), 3) }, haze: (x, y, t) => at(.5, .64, soft(x / 330 - t * .045, y / 74 + t * .01)) * at(610, 740, y) * .97, over(g, t) { geese(g, t + 16, 300, '#5b4a52') } }) }

  { const sunX = 180, sunY = 470, far = line([[0, 540], [240, 480], [430, 560], [620, 520], [760, 575], [930, 515], [1100, 560], [1500, 480]]), left = line([[0, 500], [180, 540], [420, 700], [640, 850], [820, 1000], [1500, 1300]]), right = line([[0, 1400], [420, 1000], [700, 880], [960, 740], [1180, 610], [1360, 520], [1500, 470]])
    add('valley', '', 'Evening in the valley', '', LIGHT, ['#f0a03c', '#e9743f', '#9bb07a', '#3f6b4d'], {
      land(x, y) { const i = floor(x / 24), c = (i + .5) * 24, h = 40 + 40 * rnd(i, 5), e = right(c) + 26 - h + abs(x - c) * h / 13; if (y > min(e, right(x) + 30)) return put(y < right(x) + 34 ? .95 : .3 + .6 * fold(x, y * .7, 2), 3); const l = left(x) + 6 * noise(x / 18, 3); if (y > l) return put(.38 + .5 * fold(x, y - l, 8), 2.75) },
      air(x, y, t) { const d = hypot(x - sunX, y - sunY), a = atan(y - sunY, x - sunX), ray = at(.3, .8, noise(a * 9 + 40, t * .11)) * at(1300, 120, d); if (y > far(x)) return void put(.14 + .2 * noise(x / 60, y / 40) + ray * .5, ray > .35 ? .5 : 2); if (d < 92) return void put(.95, d / 130); put(.05 + ray * .52, min(1, d / 700)) }, over(g, t) { geese(g, t + 30, 290, '#4a5a48') } }) }

  { const far = peaks([[30, 600, .9], [178, 420, .95], [450, 640, .75], [745, 632, .62], [1010, 655, .7], [1322, 335, .95], [1480, 560, .9]], 4), near = peaks([[60, 790, .55], [350, 800, .62], [660, 880, .6], [1010, 820, .58], [1330, 760, .6]], 9)
    add('denali', '', 'The last light on Denali', '', LIGHT, ['#f2906f', '#d279a8', '#5a6fb4', '#2e3f78'], {
      land(x, y) { const n = near(x, y); if (n) return n.dark ? put(n.rib < .18 ? .5 : .93, 3) : put(n.rib < .16 ? .6 : .2, 2.5); const f = far(x, y); if (f) return f.dark ? put(f.rib < .2 ? .4 : .8, 2) : put(f.rib < .18 ? .85 : .52, at(20, 300, f.h) * 1.1) },
      air(x, y, t) { put(.05 + .22 * at(560, 0, y) + .18 * at(.5, .75, soft(x / 420 - t * .03, y / 34)), .9 + .9 * at(560, 60, y)) }, over(g, t) { for (const [X, Y] of [[178, 420], [1322, 335]]) for (let i = 0; i < 26; i++) { const p = fr(t / (4 + 3 * rnd(i, 2)) + rnd(i, X)); dot(g, X + p * 110, Y - 4 - 34 * sin(p * 2.2) * rnd(i, 4), 4.6 * (1 - p), '#e9926f') } } }) }

  { const r = line([[0, 660], [160, 615], [330, 680], [560, 705], [700, 668], [770, 648], [850, 682], [1050, 705], [1250, 672], [1400, 640], [1500, 660]]), sx = 1328
    add('pond', '', 'Evening pond, Yellowstone', '', LIGHT, ['#f5b23f', '#ee6b4d', '#b4528f', '#43355c'], {
      land(x, y) { if (y > r(x) && y < 755 + 8 * noise(x / 50, 4)) return put(.9 - .3 * at(690, 750, y), 3) },
      air(x, y, t) { if (y < 740) { const b = at(.42, .7, soft(x / 340 - t * .03, y / 40)), d = hypot(x - sx, (y - 590) * 1.06); return void (d < 84 ? put(.95, .25) : put(.06 + .62 * b * at(0, 480, y + 130), 2.2 - 2 * at(160, 660, y))) } const q = (y - 755) / 245, w = at(.48, .62, noise(x / (70 + 70 * q) + sin(t * .3 + y / 30) * .3, y / (7 + 9 * q) - t * .5)), sun = at(150 + 90 * q, 20, abs(x - sx + 16 * sin(y / 13 + t * 1.4))); put(max(w * (.3 + .35 * (1 - q)), sun * w * .98), sun > .3 ? .2 : .6 + 1.8 * q) },
      over(g, t) { for (let i = 0; i < 64; i++) { const a = i % 2 ? rnd(i, 1) ** 1.5 * 430 : W - rnd(i, 1) ** 1.5 * 430, h = 90 + 170 * rnd(i, 2), s = 16 * sin(t * .8 + i * .4 + a / 200); for (let y = 0; y < h; y += 7.6) dot(g, a + s * (y / h) ** 2 + (rnd(i, 4) - .5) * y * .22, H - y, y > h - 34 && i % 3 === 0 ? 5 : 3.2, '#43355c') } } }) }

  { const A = mesa(line([[0, 560], [200, 560], [228, 640], [330, 650], [372, 770], [700, 850], [1500, 1000]]), 4), B = mesa(line([[0, 930], [520, 860], [700, 800], [900, 770], [1060, 730], [1180, 720], [1232, 660], [1274, 650], [1304, 560], [1344, 560], [1376, 650], [1500, 670]]), 9), mx = 1324
    add('moon', '', 'Moonrise, Grand Canyon', '', LIGHT, ['#f2a03d', '#cf5f3c', '#7a78bd', '#3d3a66'], {
      still: 40, land(x, y) { let v; if (v = A(x, y)) return put(v, 1); if (v = B(x, y)) return put(v, 2.6 + .4 * at(600, 900, y)) },
      air(x, y, t) { const p = fr(t / 88), e = min(1, p * 1.7), my = 700 - 410 * (1 - (1 - e) ** 1.7), d = hypot(x - mx, y - my), z = at(1, .92, p) * at(0, .02, p); if (d < 92) return void put(z * (.95 - .34 * at(.55, .68, noise((x - mx) / 27 + 9, (y - my) / 27 + 4))), 0); const ring = at(700, 110, d) * z; put(.05 + .3 * at(700, 40, y) * (1 - ring * .6) + ring * .26 * (.5 + .5 * sin(d / 20 - t * .6)), 2 - 1.9 * at(.55, .9, ring)) } }) }

  { const cx = 330, cy = 790
    add('prism', '', 'Grand Prismatic Spring', '', LIGHT, ['#2b5fc4', '#2aa6b5', '#7fb75a', '#f0c23c', '#ee8434', '#b9522f'], {
      land: () => 0, air(x, y, t) { const a = atan(y - cy, x - cx), d = hypot((x - cx) * .9, (y - cy) * 1.12) * (1 + .13 * (noise(a * 2.2 + 9, 2) - .5)), n = d / 88; if (n < 5) return void put(.34 + .5 * (.5 + .5 * sin(d / 13 - t * 1.1)) + .1 * noise(x / 40, y / 40), n); const k = noise(a * 26 + 50 + .5 * sin(d / 90), d / 700), v = at(.52, .72, k) * at(1500, 380, d); put(.05 + v * (.5 + .4 * sin(d / 30 - t * .9 + k * 9)), 4.3 + .7 * at(450, 900, d)) },
      haze: (x, y, t) => at(.56, .78, soft(x / 260 - t * .05, y / 170 - t * .03)) * .7 }) }

  { const far = peaks([[40, 600, .8], [172, 450, 1.1], [330, 665, .8], [470, 690, .8], [620, 655, .8], [780, 680, .8], [930, 650, .8], [1080, 680, .8], [1180, 600, 1], [1322, 360, 1.1], [1462, 570, .9]], 6), mid = line([[680, 1010], [740, 1060], [800, 900], [850, 700], [900, 560], [1000, 330]]), wide = line([[680, 14], [760, 30], [850, 58], [1000, 140]])
    add('snake', '', 'The Tetons and the Snake River', '', LIGHT, ['#1d1d1f', '#77767a'], {
      kind: 2, land(x, y) { if (y > 750) { y = 680 + (y - 750) * 1.28; const c = mid(y) + 30 * sin(y / 31), w = wide(y); if (abs(x - c) < w) return; const row = floor(sqrt(y - 680) * 1.15), top = 680 + (row / 1.15) ** 2, hi = ((row + 1) / 1.15) ** 2 - (row / 1.15) ** 2, q = (y - top) / hi, g = 16 + hi * .9, i = floor(x / g + rnd(row, 3)), u = abs(fr(x / g + rnd(row, 3)) - .5), tree = rnd(i, row) < .15 + .7 * at(.38, .6, noise(x / 210 + 4, y / 90)) && u < .06 + .4 * q && abs(x - c) > w + 14; return put(tree ? .97 : .3, 0) } const f = far(x, y); if (f) return f.dark ? put(f.rib < .2 ? .5 : .93, 0) : put(f.d < 8 ? .85 : f.rib < .17 ? .7 : .1 + .3 * at(40, 240, f.h), 0) },
      air(x, y, t) { if (y > 750) { y = 680 + (y - 750) * 1.28; const c = mid(y) + 30 * sin(y / 31), u = (x - c) / wide(y); return void put(.05 + .42 * at(.62, .8, noise(u * 3 + 9, y / 13 - t * 1.1)), 1) } const k = soft(x / 330 - t * .028, y / 90 + 1); put(.05 + .7 * at(.42, .72, k) * at(700, 120, y), at(.75, .5, k)) } }) }

  add('earthrise', '', 'Earthrise', '', '#0b0d15', ['#3f7fe0', '#dfeaff', '#4fae86', '#b9b6ae'], {
    kind: 2, veil: .4, still: 40, land(x, y) { const e = 850 + 70 * (x / W) + 9 * noise(x / 60, 3), d = y - e; if (d > 0) { let v = .3 + .45 * at(.3, .7, soft(x / 90, d / 26)) + .15 * at(26, 0, d); for (let i = 0; i < 9; i++) { const q = hypot((x - rnd(i, 1) * W) / (30 + 50 * rnd(i, 3)), (d - 20 - 110 * rnd(i, 2)) / (9 + 15 * rnd(i, 3))); if (q < 1) v = .12; else if (q < 1.35) v = .9 } return put(v, 3) } },
    air(x, y, t) { const p = fr(t / 66), e = min(1, p / .72), cy = 1010 - 670 * (1 - (1 - e) ** 1.8), dx = (x - 1318) / 96, dy = (y - cy) / 96, q = hypot(dx, dy), z = at(1, .94, p); if (q < 1) { const s = Math.asin(max(-1, min(1, dx / max(.05, sqrt(1 - dy * dy))))), lit = at(-.28, .3, -dy * .86 + dx * .24 + sqrt(1 - q * q) * .2), u = s * 1.5 + t * .05, c = soft(u * 2 + 4, dy * 3.4), g = soft(u * 1.5 + 30, dy * 2.2 + 8); return void put(z * lit * (c > .56 ? .96 : .62), c > .56 ? 1 : g > .55 ? 2 : 0) } if (q < 1.2) return void put(z * .16 * at(1.2, 1, q), 0); const k = rnd(floor(x / 9), floor(y / 9)); put(k > .988 ? .2 + .5 * (.5 + .5 * sin(t * (.6 + k * 40 % 1) + k * 900)) : 0, 1) } })

  { const edge = (x, t) => 715 - 215 * side(x) + 110 * (noise(x / 260 + 3, 1) - .5) + 60 * (noise(x / 80, 5) - .5) + 12 * sin(x / 90 + t * .2)
    add('cliffs', '', 'Cosmic Cliffs', '', '#0c1020', ['#3a64c8', '#f2b25c', '#e0693a', '#8b3550'], {
      kind: 2, veil: .5, land: () => 0, air(x, y, t) { const d = y - edge(x, t); if (d < 0) { const k = rnd(floor(x / 9), floor(y / 9)); return void (k > .984 ? put(.25 + .6 * (.5 + .5 * sin(t * (.5 + k * 70 % 1) + k * 700)), .95) : put(.05 + .24 * at(-260, 0, d) + .1 * at(.5, .8, noise(x / 130, y / 200)), 0)) } const n = soft(x / 150 + .4 * sin(d / 80 + t * .1), d / 74 - t * .03); put(max(at(34, 0, d) * .95, .14 + .76 * at(.36, .68, n)), 1 + min(2, d / 170 + n * .5)) },
      over(g, t) { for (const [x, y, s, k] of [[250, 210, 62, 1], [1330, 330, 74, 2.2], [1190, 130, 44, 3.9], [150, 400, 36, 5], [420, 860, 50, .4], [1120, 900, 42, 2.9]]) { const a = s * (.72 + .28 * sin(t * .8 + k)); for (let q = -a; q <= a; q += 7.6) { const z = 4.6 * (1 - abs(q) / a) + .8; dot(g, x + q, y, z, '#fff4dc'); dot(g, x, y + q, z, '#fff4dc') } } } }) }

  { const shape = (x, y) => { const c = 750, a = abs(x - c) + 10 * (noise(y / 60, x > c ? 2 : 7) - .5) * 2, inn = y > 380 ? 585 - 26 * at(700, 380, y) : 585 * sqrt(max(0, 1 - ((380 - y) / 285) ** 2)), out = y > 300 ? 725 - 20 * sin(y / 120) : 725 * max(0, 1 - ((300 - y) / 292) ** 2.6) ** .5; return a > inn && a < out }, floorY = line([[0, 880], [200, 865], [420, 905], [760, 930], [1080, 900], [1300, 862], [1500, 885]]), far = line([[0, 820], [300, 800], [520, 765], [600, 800], [820, 755], [960, 805], [1200, 785], [1500, 820]])
    add('arch', '', 'Sunset through the arch', '', LIGHT, ['#f4b13e', '#ea7440', '#b8452f', '#7d86b8'], {
      land(x, y) { const b = fr((y + 16 * noise(x / 90, 3) + abs(x - 750) * .12) / 38); if (shape(x, y) && y < floorY(x) + 20) return put((b < .32 ? .95 : .5) * (x > 750 ? .75 : 1), 1.3 + .7 * (b < .32 ? 1 : .2)); if (y > floorY(x)) return put(.3 + .6 * at(.4, .65, noise(x / 120, y / 12)), 1.6 + .4 * noise(x / 60, 2)) },
      air(x, y, t) { const p = fr(t / 80 + .42), sy = 640 + 240 * p, z = at(0, .06, p) * at(1, .92, p), d = hypot(x - 980, y - sy); if (y > far(x)) return void put(.3 + .2 * at(.5, .7, noise(x / 50, y / 20)), 3); if (d < 84) return void put(.95 * z, .1); const sky = at(.48, .68, soft(x / 300 - t * .05, y / 44)) * at(600, 200, y) * .42, sun = .34 * z * at(620, 90, d) * (.5 + .5 * sin(d / 19 - t * .7)); put(.05 + max(sky, sun), sun > sky ? .25 + .7 * at(100, 600, d) : 1) }, over(g, t) { geese(g, t + 24, 300, '#8a4a3a') } }) }

  { const rows = [[560, 62, 4, .55, 2.6], [690, 92, 17, .95, 1]]
    add('bryce', '', 'Snow on the hoodoos', '', LIGHT, ['#f0a24a', '#e0673a', '#9a3d32', '#9fb0dc'], {
      land(x, y) { for (let j = 1; j >= 0; j--) { const [top, w, s, a, c0] = rows[j], i = floor(x / w), c = (i + .5) * w, T = top + (j ? 75 : 120) - (j ? 130 : 190) * side(c) - 110 * rnd(i, s), d = y - T, u = (x - c) / w * 2; if (d < 0) continue; const k = d / (w * .42), lobe = .5 + .5 * sin(k * 2.6 + rnd(i, 7) * 6), half = (k < 1.1 ? .5 * sqrt(max(0, min(1, k))) + .08 : .36 + .2 * lobe) + at(3, 9, k) * .5; if (abs(u) > half) { if (k > 7) return put(.1, 2); continue } if (k < .42) return put(d < 7 ? .7 : .2, 3); return put(a * (u > .04 ? 1 : .6) * (lobe < .25 ? .7 : 1), j ? (u > .04 ? 1.9 : 1) : u > .04 ? .6 : .2) } },
      air(x, y, t) { const b = at(200, 640, y); put(.05 + .36 * (b > .4 ? b * (.65 + .35 * sin(x / 260 + y / 60 + t * .2)) : .6 * at(.46, .7, soft(x / 360 - t * .03, y / 46))), b > .4 ? .1 : 3) }, over(g, t) { for (let i = 0; i < 110; i++) { const p = fr(t / (15 + 8 * rnd(i, 2)) + rnd(i, 1)), x = rnd(i, 3) * W + 26 * sin(t * .5 + i), y = p * (H + 30) - 15; dot(g, x, y, 3.4 + 2 * rnd(i, 4), y > 620 ? '#ffffff' : '#8ea4d8') } } }) }
})()

export const GROUNDS = STORIES.map(({ id, en, paper, kind = 0 }) => ({ id, name: en, light: rgb(paper).reduce((a, v) => a + v) > 720, group: ['Stories', 'Landscapes', 'After famous photographs'][kind] }))
/** Runs one picture on a canvas that fills its parent.
    box: the element in the middle, the points thin out around it. ink: elements that stand straight on the picture, each gets --on, white or near black.
    quiet(): true while nothing should move. frame(now): told of every frame drawn. still: no movement at all, one good moment is shown. */
export function ground(el, { id, box = null, ink = [], quiet = () => false, frame = () => { }, still = matchMedia('(prefers-reduced-motion:reduce)').matches }) {
  let s, draw, t0 = 0, last = 0, beat = 0, gone = false, wait, tones = new Map(), held = null
  const tone = () => { api.contrast = 99; for (const e of ink) { if (!e.isConnected) continue; const k = draw.ink(e, tones.get(e)); tones.set(e, k); e.style.setProperty('--on', k === 'white' ? '#fff' : '#1b1916'); api.contrast = min(api.contrast, draw.contrast) } }
  const time = now => held ?? (still ? s.still : (now - t0) / 1000 + s.still)
  const lay = () => { if (gone || !el.clientWidth) return; draw = stage(el, s, box); draw(time(performance.now())); tone() }
  const go = now => { if (gone) return; if (!el.isConnected) return api.stop(); requestAnimationFrame(go); if (still || held !== null || !draw || now - last < 30 || quiet()) return; if (now - last > 400 && last) t0 += now - last - 33; last = now; draw(time(now)); if (!(++beat % 30)) tone(); frame(now) }
  const api = { contrast: 99, show(id) { const old = s; s = STORIES.find(x => x.id === id) || STORIES[0]; if (old && old !== s) old.back = old.front = null; tones.clear(); t0 = performance.now(); last = 0; lay() }, at(t) { held = t; draw(t); tone() }, stop() { gone = true; clearTimeout(wait); eye.disconnect(); el.getContext('webgl')?.getExtension('WEBGL_lose_context')?.loseContext() } }
  const eye = new ResizeObserver(() => { clearTimeout(wait); wait = setTimeout(lay, 90) }); eye.observe(el); api.show(id); requestAnimationFrame(go); return api
}
// A browser keeps only 16 drawing canvases alive, so the small pictures share one, and each is copied from it.
let press
export function thumb(c, id) {
  const s = STORIES.find(x => x.id === id), had = s.back; if (!press) { press = document.createElement('canvas'); press.style.cssText = 'position:fixed;left:0;top:0;visibility:hidden;pointer-events:none;z-index:-1'; document.body.append(press) }
  press.style.width = c.clientWidth + 'px'; press.style.height = c.clientHeight + 'px'; stage(press, s, null)(s.still); c.width = press.width; c.height = press.height; c.getContext('2d').drawImage(press, 0, 0); if (!had) s.back = s.front = null
}
