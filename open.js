// The opening. A ball of fine points turns in the middle; its points fly off and write the first line, one red point falls on the full stop,
// and the laptop opens. It is the animation of the installer, in the page. A wheel, a key or a press takes you straight to the end.
const TAU = Math.PI * 2, k01 = x => Math.max(0, Math.min(1, x)), soft = (a, b, x) => { x = k01((x - a) / (b - a)); return x * x * (3 - 2 * x) }, ease = x => x < .5 ? 4 * x * x * x : 1 - (-2 * x + 2) ** 3 / 2
const VERT = `attribute vec4 a;attribute float q;uniform vec3 S;varying float R,Q,A;void main(){gl_Position=vec4(a.x/S.x*2.-1.,1.-a.y/S.y*2.,0.,1.);R=a.z*S.z;gl_PointSize=R*2.+2.;Q=q;A=a.w;}`
const FRAG = `precision mediump float;varying float R,Q,A;void main(){float d=length(gl_PointCoord-.5)*(R*2.+2.);float c=clamp(R+.5-d,0.,1.)*min(1.,R*1.6)*A;gl_FragColor=vec4(mix(vec3(.106,.098,.086),vec3(.878,.078,.176),Q)*c,c);}`
const root = document.documentElement
/** Where points stand so that they write the line: a fine regular lattice, each point as large as the letter leaves it room. */
function spots(h1) {
  const F = 2, box = h1.getBoundingClientRect(), css = getComputedStyle(h1), c = document.createElement('canvas'), x = c.getContext('2d', { willReadFrequently: true }), pad = 30
  c.width = (box.width + pad * 2) * F; c.height = (box.height + pad * 2) * F; x.scale(F, F); x.translate(pad - box.left, pad - box.top)
  x.font = `${css.fontWeight} ${css.fontSize} ${css.fontFamily}`; x.fillStyle = '#000'; const up = x.measureText('H').fontBoundingBoxAscent, r = document.createRange(); let stop = null
  const walk = document.createTreeWalker(h1, NodeFilter.SHOW_TEXT)
  for (let n; n = walk.nextNode();) { x.font = (s => `${s.fontWeight} ${s.fontSize} ${s.fontFamily}`)(getComputedStyle(n.parentElement)); for (let i = 0; i < n.length; i++) { const ch = n.data[i]; if (!ch.trim()) continue; r.setStart(n, i); r.setEnd(n, i + 1); const b = r.getBoundingClientRect(); x.fillText(ch, b.left, b.top + up); if (ch === '.') { const m = x.measureText('.'); stop = { x: b.left + (m.actualBoundingBoxRight - m.actualBoundingBoxLeft) / 2, y: b.top + up - m.actualBoundingBoxAscent / 2, r: m.actualBoundingBoxAscent / 2 } } } }
  const on = x.getImageData(0, 0, c.width, c.height).data, l = [], z = Math.max(2.05, parseFloat(css.fontSize) / 29), s = z * F, R = [-.36, -.18, 0, .18, .36]
  for (let j = 0, y = 0; y < c.height; j++, y = j * s * .866) for (let i = (j & 1) * s * .5; i < c.width; i += s) {
    let ink = 0; for (const a of R) for (const b of R) ink += on[((y + a * s | 0) * c.width + (i + b * s | 0)) * 4 + 3] || 0
    ink /= 6375; if (ink > .2) l.push([i / F - pad + box.left, y / F - pad + box.top, z * .435 * Math.sqrt(Math.min(1, ink * 1.12))])
  }
  return { l, stop }
}
/** The line in points, drawn where it stands; anew whenever its size changes. */
let drawn = 0, placed = null
export function dotted() {
  const h1 = document.querySelector('.hero h1'), w = h1?.clientWidth; if (!w || w === drawn) return; drawn = w
  placed = spots(h1); const { l } = placed, box = h1.getBoundingClientRect(), side = 6, pad = 30, d = Math.max(2, Math.min(3, devicePixelRatio || 1)), c = h1.querySelector('canvas') || document.createElement('canvas'), x = c.getContext('2d')
  c.setAttribute('aria-hidden', 'true'); c.width = (box.width + side * 2) * d; c.height = (box.height + pad * 2) * d; c.style.cssText = `left:${-side}px;top:${-pad}px;width:${box.width + side * 2}px;height:${box.height + pad * 2}px`
  x.scale(d, d); x.translate(side - box.left, pad - box.top); x.fillStyle = '#1b1916'; x.beginPath(); for (const [a, b, r] of l) { x.moveTo(a + r, b); x.arc(a, b, r, 0, TAU) } x.fill()
  h1.append(c); h1.classList.add('dotted')
}
export async function opening(ready) {
  const end = () => { root.classList.add('opened'); root.classList.remove('opening'); setTimeout(() => ready?.(), 250) }
  const h1 = document.querySelector('.hero h1'); if (!root.classList.contains('opening') || !h1) return ready?.()
  await Promise.race([document.fonts.ready, new Promise(r => setTimeout(r, 1500))])
  const cv = document.createElement('canvas'), gl = cv.getContext('webgl', { antialias: false, premultipliedAlpha: true }); if (!gl) return end()
  const w = root.clientWidth, h = innerHeight, d = Math.min(2, devicePixelRatio || 1); cv.className = 'opener'; cv.setAttribute('aria-hidden', 'true'); cv.width = w * d; cv.height = h * d; document.body.append(cv)
  dotted(); const { l, stop } = placed || spots(h1), N = l.length, Cx = w / 2, Cy = h * .5, Ball = Math.min(w, h) * .165, unit = Ball / 98
  const pr = gl.createProgram(); for (const [k, s] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]]) { const x = gl.createShader(k); gl.shaderSource(x, s); gl.compileShader(x); gl.attachShader(pr, x) }
  gl.bindAttribLocation(pr, 0, 'a'); gl.bindAttribLocation(pr, 1, 'q'); gl.linkProgram(pr); gl.useProgram(pr); gl.viewport(0, 0, cv.width, cv.height); gl.uniform3f(gl.getUniformLocation(pr, 'S'), w, h, d)
  { const e = document.querySelector('.laptop'); e?.style.setProperty('--up', Math.max(0, e.offsetTop + e.offsetHeight - h * .93) + 'px') }
  const MAX = N + 120, D = new Float32Array(MAX * 5); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, D.byteLength, gl.DYNAMIC_DRAW); gl.enableVertexAttribArray(0); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 20, 0); gl.vertexAttribPointer(1, 1, gl.FLOAT, false, 20, 16); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA)
  // the line is written from the left; which point of the ball goes where is left to chance
  l.sort((a, b) => a[0] - b[0]); const left = l[0][0], wide = l[N - 1][0] - left, pick = Uint32Array.from({ length: N }, (_, i) => i); let seed = 7; const dice = () => (seed = seed * 16807 % 2147483647) / 2147483647
  for (let i = N - 1; i > 0; i--) { const j = dice() * (i + 1) | 0;[pick[i], pick[j]] = [pick[j], pick[i]] }
  const B = pick.reduce((o, i, n) => { const y = 1 - 2 * (i + .5) / N, r = Math.sqrt(1 - y * y), a = i * 2.39996323, x = Math.cos(a) * r; o.set([x, y, Math.sin(a) * r, y * 15 + 1.5 * Math.sin(a % TAU * 2 + y * 3) + Math.sin(x * 4) * 1.3, .95 + (l[n][0] - left) / wide * .62 + dice() * .28, .78 + dice() * .22], n * 6); return o }, new Float32Array(N * 6))
  const last = 2.72, over = 3.35; let t0 = 0, skip = 0, lit = false, shown = false, n = 0
  const put = (x, y, r, a, q) => { const k = n++ * 5; D[k] = x; D[k + 1] = y; D[k + 2] = r; D[k + 3] = a; D[k + 4] = q }
  const hurry = () => { skip ||= 1 }; for (const e of ['wheel', 'keydown', 'pointerdown', 'touchstart']) addEventListener(e, hurry, { passive: true, once: true })
  const frame = now => {
    t0 ||= now; let t = (now - t0) / 1000; if (skip === 1) { skip = 2; t0 -= Math.max(0, 2.6 - t) * 1000; t = (now - t0) / 1000 }
    n = 0; const spin = t * .55 + .3 * soft(.6, 2, t) * t, cs = Math.cos(spin), sn = Math.sin(spin), ct = Math.cos(.42), st = Math.sin(.42); let home = 0
    for (let i = 0; i < N; i++) if (t < B[i * 6 + 4]) home++
    const size = Ball * ease(k01(t / .85)) * Math.sqrt(Math.max(.02, home / N)), y0 = scrollY
    for (let i = 0; i < N; i++) {
      const o = i * 6, ux = B[o], uy = B[o + 1], uz = B[o + 2], e0 = k01((t - B[o + 4]) / B[o + 5])
      let x, y, r, a, q = 0
      if (e0 < 1) {
        const X = ux * cs + uz * sn, Z0 = -ux * sn + uz * cs, Y = uy * ct - Z0 * st, Z = uy * st + Z0 * ct, X2 = X * .94 - Y * .34, Y2 = X * .34 + Y * .94, dark = k01(.62 + .52 * (X2 * .55 + Y2 * .62 - Z * .56)), dune = .5 + .5 * Math.sin(B[o + 3] + t * .5), s = e0 ? Ball * .8 : size
        x = Cx + X2 * s; y = Cy + Y2 * s; if (Z > -.06) { r = (.5 + 1.5 * dark * (.45 + .55 * dune)) * unit; a = 1 } else { r = .6 * unit; a = .15 }
        if (e0) { const e = ease(e0), g = l[i], vx = g[0] - x, vy = g[1] - y0 - y, by = Math.sin(e * Math.PI) * .30 * (1 - e * .4); x += vx * e + vy * by; y += vy * e - vx * by; q = soft(0, .16, e0) * soft(1, .8, e0); r = r + (g[2] - r) * e + (1.7 * unit - r) * q * .6; a = Math.min(1, a + e * 2) }
      } else { const g = l[i], z = (t - 2.38 - (g[0] - left) / wide * .5) / .06; x = g[0]; y = g[1] - y0; r = g[2]; a = 1; q = Math.exp(-z * z) }
      put(x, y, r, a * (1 - soft(last + .26, last + .5, t)), q)
    }
    // three small ones go round the ball, each on a way of its own
    const here = soft(.45, .9, t) * soft(1.5, 1.15, t)
    if (here > 0) for (let m = 0; m < 3; m++) { const lean = [.42, -.95, 1.62][m], tip = [.3, .42, .24][m], far = size * [1.19, 1.13, 1.25][m] + 3, head = t * [3.4, -2.9, 2.5][m] + m * 2.2, way = m === 1 ? -1 : 1; for (let i = 26; i >= 0; i--) { const q = head - way * i * .05, X = Math.cos(q) * far, Z = Math.sin(q), Y = Z * far * tip, x = X * Math.cos(lean) - Y * Math.sin(lean), y = X * Math.sin(lean) + Y * Math.cos(lean), z = 1 - i / 27, f = Z >= 0 ? 1 : soft(size * .98, size * 1.05, Math.hypot(x, y)); put(Cx + x, Cy + y, (i ? .4 + 1.3 * z : 3.4) * unit, here * f * (i ? z * z * .8 : 1), m ? 0 : 1) } }
    // the red one in the middle of it is left over, and becomes the full stop
    if (stop) { const u = k01((t - 1.72) / .72), e = ease(u), X = Cx + (stop.x - Cx) * e, Y = Cy + (stop.y - y0 - Cy) * e - Math.sin(u * Math.PI) * h * .1, hop = t > 2.44 ? Math.abs(Math.sin((t - 2.44) * 11)) * Math.exp(-(t - 2.44) * 7) * 20 : 0; put(X, Y - hop, 4.6 * unit * Math.max(soft(.12, 0, t), soft(1.3, 1.6, t)) + (stop.r - 4.6 * unit) * e, 1 - soft(last + .28, over, t), 1) }
    if (!lit && t > 1.35) { lit = true; root.classList.add('opened') }
    if (!shown && t > last) { shown = true; root.classList.add('written') }
    gl.clear(gl.COLOR_BUFFER_BIT); gl.bufferSubData(gl.ARRAY_BUFFER, 0, D.subarray(0, n * 5)); gl.drawArrays(gl.POINTS, 0, n)
    if (t < over) return requestAnimationFrame(frame)
    cv.remove(); gl.getExtension('WEBGL_lose_context')?.loseContext(); for (const e of ['wheel', 'keydown', 'pointerdown', 'touchstart']) removeEventListener(e, hurry); end()
  }
  requestAnimationFrame(frame)
}
