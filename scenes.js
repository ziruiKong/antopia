// Shown while a picture is being made: a field of points in which one scene turns into the next.
// Every scene answers one question for a point: how large is it now, and where between the scene's
// two colours does it lie. The change from one scene to the next runs across the field as a wave.
import { paced, resting } from './calm.js?v=f19b84f326'
const { sin, cos, abs, hypot, atan2, min, max, floor, sqrt, PI, exp } = Math
const fr = x => x - floor(x), cl = x => x < 0 ? 0 : x > 1 ? 1 : x, st = (a, b, x) => { x = cl((x - a) / (b - a)); return x * x * (3 - 2 * x) }
const rnd = (x, y) => fr(sin(x * 127.1 + y * 311.7) * 43758.5453)
function noise(x, y) {
  const a = floor(x), b = floor(y), u = st(0, 1, x - a), v = st(0, 1, y - b), m = (p, q, k) => p + (q - p) * k
  return m(m(rnd(a, b), rnd(a + 1, b), u), m(rnd(a, b + 1), rnd(a + 1, b + 1), u), v)
}
const land = (x, y) => noise(x, y) * .6 + noise(x * 2.1 + 5, y * 2.1) * .28 + noise(x * 4.3, y * 4.3 + 9) * .12
let V = 0, C = 0        // what the last question gave: size, and place between the two colours

/** A ring in space, turning, with light on it. Its points are laid down once a frame, the nearest one wins. */
function ring(w, h, t, B) {
  const { v, c, z } = B, A = t * .9, D = t * .55, a = sin(A), b = cos(A), e = sin(D), g = cos(D), k = min(w, h) * .98, fine = min(1, 66 / min(w, h))
  v.fill(0); z.fill(0)
  const N = floor(6.283 / (.014 * fine)); if (B.N !== N) { B.N = N; B.m = Float32Array.from({ length: N }, (_, l) => cos(l / N * 2 * PI)); B.n = Float32Array.from({ length: N }, (_, l) => sin(l / N * 2 * PI)) }
  for (let i = 0; i < 6.283; i += .03 * fine) for (let y1 = 0, p = cos(i), q = sin(i); y1 < N; y1++) {
    const j = y1 / N * 6.283, m = B.m[y1], n = B.n[y1], o = 2 + p, x = o * (g * m + a * e * n) - q * b * e, y = o * (e * m - a * g * n) + q * b * g, d = 1 / (5.4 + b * o * n + q * a)
    const X = (w / 2 + k * d * x * .84) | 0, Y = (h / 2 - k * d * y * .84) | 0, at = Y * w + X
    if (X < 0 || Y < 0 || X >= w || Y >= h || d <= z[at]) continue
    const l = m * p * e - b * p * n - a * q + g * (b * q - p * a * n)
    z[at] = d; v[at] = .05 + max(0, l) ** 1.5 * .62; c[at] = fr(j / 6.283 * 5 + i / 6.283 * 2) < .5 ? 0 : 1
  }
}
/** Ants on their paths. Three parts and a thread-thin waist, bent feelers, six legs that all start at the middle part. */
function walk(w, h, t, B) {
  const { v, c } = B, big = min(w, h) > 78, u = min(w, h * 1.5) / (big ? 9 : 6.6)
  v.fill(0); c.fill(0)
  const put = (i, j, m, k) => { if (i < 0 || j < 0 || i >= w || j >= h) return; const at = j * w + i; if (m > v[at]) { v[at] = m; c[at] = k } }
  const line = (x, y, X, Y, m) => { const n = max(abs(X - x), abs(Y - y)) | 0; for (let q = 0; q <= n; q++) put(Math.round(x + (X - x) * q / (n || 1)), Math.round(y + (Y - y) * q / (n || 1)), m, 0) }
  const way = (l, p) => [p * w * 1.36 - w * .18, ([big ? .14 : .28, big ? .85 : .74][l] + sin(p * 5 + l * 2.4) * (big ? .03 : .07)) * h]
  for (let l = 0; l < 2; l++) {
    for (let n = 0; n < w * 1.36; n += 4) { const [x, y] = way(l, n / (w * 1.36)); put(x | 0, y | 0, .06, 1) }
    for (let n = 0; n < 3; n++) {
      const go = l ? -1 : 1, p = fr(n / 3 + l * .17 + go * t * .042), [x, y] = way(l, p), [X, Y] = way(l, p + go * .01), a = atan2(Y - y, X - x), e = cos(a), f = sin(a)
      const at = (q, r) => [x + (q * e - r * f) * u, y + (q * f + r * e) * u], link = (q, r, Q, R, m) => line(...at(q, r), ...at(Q, R), m)
      const egg = (q, r, A, D, k, bands) => { const [cx, cy] = at(q, r), R = max(A, D) * u + 1; for (let j = floor(cy - R); j <= cy + R; j++) for (let i = floor(cx - R); i <= cx + R; i++) { const dx = (i - cx) / u, dy = (j - cy) / u, P = dx * e + dy * f, Q = dy * e - dx * f, d = hypot(P / A, Q / D); if (d < 1.06) put(i, j, bands && fr(P / A * 1.9 + .2) < .2 ? .34 : cl((1.06 - d) * 5 + .35), k) } }
      for (const o of [1, -1]) {
        const s = k => sin(t * 9 + n * 2 + k * PI + (o > 0 ? PI : 0)) * .1
        for (const [q, Q, R, Z, F, k] of [[.12, .27, .27, .52, .46, 0], [.01, .02, .33, -.04, .62, 1], [-.1, -.27, .3, -.62, .56, 2]]) { link(q, o * .07, Q + s(k) * .5, o * R, .5); link(Q + s(k) * .5, o * R, Z + s(k), o * F, .3) }
        const m = sin(t * 5 + n + o) * .05; link(.5, o * .08, .68, o * .27 + m, .42); link(.68, o * .27 + m, 1.02, o * .2 + m * 2, .3); link(.57, o * .07, .7, o * .015, .4)
      }
      egg(-.64, 0, .36, .235, 0, true); egg(-.235, 0, .05, .055, 0); egg(-.06, 0, .15, .085, 0); egg(.1, 0, .12, .11, 0); egg(.43, 0, .17, .165, 0)
      if ((n + l) % 3 === 1) egg(.9, 0, .15, .25, 1)
    }
  }
}
let Z = [0, 0, .9, .45]        // where the box stands and how far it reaches, in the units of a scene
/** What goes on behind the box where work is given. Each fills the whole page and leaves the middle alone. */
const S = [
  { hue: ['#4f9a68', '#c58a4e'], at(x, y, t) {          // what a leafcutter leaves: veins, and round pieces cut out one after the other
    const a = x * .9 + y * .42 + 9, b = y * .9 - x * .42, o = abs(b + .04 * sin(a * 2)), q = (a - o * .85 + .03 * sin(o * 9)) * 2.6, d = abs(fr(q) - .5) * 2, n = floor(q), z = b > 0 ? 1 : 0
    V = o < .022 ? .95 : max(st(.8, 1, d) * (.75 - o * .22), st(.86, 1, abs(fr(o * 7 + .3 * sin(a * 7 + n)) - .5) * 2) * .24, .05); C = .12 + .2 * noise(x * 2, y * 2 + t * .05)
    const G = .56, X = x / G + 40, Y = y / G + 40, i = floor(X), j = floor(Y); let best = 9
    for (let u = -1; u < 2; u++) for (let v = -1; v < 2; v++) {
      const k = rnd(i + u, j + v), g = rnd(j + v, i + u + 7); if (k < .3) continue
      const T = fr(t * .045 + k * 5 + g), dx = X - (i + u + .5 + (g - .5) * .34), dy = Y - (j + v + .5 + (k - .65) * .5), r = hypot(dx, dy) / (.36 + g * .1), e = fr(atan2(dy, dx) / 6.2832 + g)
      if (r > 1.16) continue
      const cut = cl(T / .4), gone = st(.42, .5, T) * (1 - st(.9, 1, T)), rim = max(0, 1 - abs(r - 1) * 9)
      if (r < 1 && gone > 0) V *= 1 - gone
      if (e < cut && rim > 0 && r < best) { best = r; V = max(V, rim * (.95 - .5 * st(.5, .95, T)) * (1 - st(.9, 1, T))); C = 1 }
    }
  } },
  { hue: ['#c2874c', '#a3a9b8'], at(x, y, t) {          // the hill: grains carried out of the ground and dropped around the opening
    let d = 9, m = 0
    for (let i = 0; i < 4; i++) { const u = [-1.42, 1.5, .62, -.5][i] - x, v = [-.52, .5, -1.02, 1.04][i] - y, e = hypot(u, v) / [1, 1.12, .8, .85][i] + .03 * noise(x * 5 + i, y * 5); if (e < d) { d = e; m = i } }
    const q = d * 15 - t * .16, n = floor(q), R = n + t * .16, w = max(6, floor(R * 3.4)), X = [-1.42, 1.5, .62, -.5][m], Y = [-.52, .5, -1.02, 1.04][m], a = (atan2(y - Y, x - X) / 6.2832 + .5) * w + rnd(n, m), k = rnd(floor(a) % w, n + m * 31), g = rnd(n, floor(a) % w + 5)
    const p = hypot((fr(q) - .5) * 2, (fr(a) - .5) * 2), rise = st(.1, .2, d), heap = rise * exp(-max(0, d - .24) * 1.9)
    V = d < .1 ? 0 : k < .25 + heap * .72 ? cl((1.12 - p) * 2.2) * (.2 + heap * .8) * (.55 + .45 * g) : .04; C = cl(g * .5 + d * .7 - .15)
  } },
  { hue: ['#d9a038', '#e2775a'], at(x, y, t) {          // honeydew: drops that swell, run into each other and part again
    let f = 0, gx = 0, gy = 0
    for (let i = 0; i < 11; i++) {
      const a = i * 2.4 + t * .035 * (i & 1 ? 1 : -1), r = .75 + .09 * i, px = cos(a) * r * 1.35 + .1 * sin(t * .3 + i * 2), py = sin(a) * r * .92 + .1 * cos(t * .27 + i * 3), s = .036 + .034 * rnd(i, 4) * (1.3 + .5 * sin(t * .35 + i * 1.7)), dx = x - px, dy = y - py, e = dx * dx + dy * dy + .002
      f += s / e; gx -= dx * s / (e * e); gy -= dy * s / (e * e)
    }
    if (f < 1) { V = st(.55, 1, f) * .16; C = 0; return }
    const l = hypot(gx, gy) + .001, h = sqrt(cl((f - 1) * .55)), nx = -gx / l * (1 - h), ny = -gy / l * (1 - h), light = cl(.5 - nx * .55 - ny * .75), spot = st(.075, .0, hypot(nx + .42, ny + .5) - .1)
    V = max(.16 + (1 - h) ** 2 * .5 + (1 - light) * .34, st(1.16, 1, f) * .9); if (spot > .4) V = .02; C = cl(1 - light + .15)
  } },
  { hue: ['#7a6fc6', '#d98a6a'], at(x, y, t) {          // a living bridge: strands that hold each other, and the load that passes through them
    const Y = y - Z[1], up = Y > 0 ? 1 : -1, o = abs(Y) + .018 * sin(x * 2 + t * .5), sag = .14 + (Z[3] - .08) * cos(min(1.5, abs(x) * .82)) - .1 * st(1.4, 2.2, abs(x)), D = (o - sag) / (.13 + .03 * x * x), l = floor(D), s = x * (1 + .05 * x * x) * 3.7 + (l & 1) * .5 + up * .3
    if (D < 0 || D > 8) { V = 0; C = 0; return }
    const e = D - l, z = abs(fr(s) - .5) * 2, strand = st(.13, .03, min(e, 1 - e)), link = st(.15, .03, abs(z - e) / 1.6), knot = st(.26, .1, hypot(min(e, 1 - e), (e < .5 ? z : 1 - z) * .55))
    const load = exp(-(((fr(x * .3 - t * .055 * up + l * .06) - .5) * 5.5) ** 2)); V = max(strand * .55, link * .42, knot * .85) * (.38 + load * .85); C = cl(load * 1.1 - .05)
  } },
  { hue: ['#5d8fcb', '#c178b4'], at(x, y, t) {          // wings, shed after the flight, coming down slowly
    V = 0; C = 0
    for (let l = 0; l < 2; l++) {
      const G = l ? 1.02 : .72, X = (x + .06 * sin(t * .3 + y * 2)) / G + 30 + l * .37, i = floor(X), Y = (y - t * (l ? .05 : .03)) / G + 60 + rnd(i, l) * .9, j = floor(Y), k = rnd(i + l * 9, j + 200); if (k < .16) continue
      const a = k * 6.283 + sin(t * .33 + k * 30) * .3, dx = (X - i - .5) * G, dy = (Y - j - .5) * G, e = cos(a), f = sin(a), L = G * .92, flat = .72 + .28 * sin(t * .5 + k * 20), P = (dx * e + dy * f) / L + .5, Q = (dy * e - dx * f) / (L * flat)
      if (P < 0 || P > 1) continue
      const top = -.17 * sin(PI * P ** .8) ** .7, low = .25 * sin(PI * P ** 1.5) ** .85; if (Q < top || Q > low) continue
      const w = .011, vein = c => abs(Q - c), rim = min(Q - top, (low - Q) * .9), v1 = vein(top * .52 + .01), v2 = P < .82 ? vein(.02 + .1 * P * P) : 9, v3 = P > .18 && P < .74 ? vein((P - .18) * .32) : 9, x1 = Q > top * .5 && Q < .02 + .1 * P * P ? min(abs(P - .46 - Q * .4), abs(P - .66 + Q * .3)) : 9, x2 = Q > .02 + .1 * P * P && Q < (P - .18) * .32 ? abs(P - .55 - Q * .3) : 9
      const line = min(rim, v1, v2, v3, x1, x2), m = (line < w * (l ? 1 : 1.3) ? .85 : .13 + .16 * (.5 + .5 * sin(P * 9 + Q * 14 - t * .7 + k * 9))) * (l ? 1 : .6)
      if (m > V) { V = m; C = cl(.5 + .5 * sin(P * 5 + Q * 9 - t * .4 + k * 9)) }
    }
  } },
  { hue: ['#3f7fd6', '#2fae9f'], at(x, y, t) {          // trails that part before the box and join again behind it, with those who walk them
    const X = (x - Z[0]) / (Z[2] * 1.12), Y = (y - Z[1]) / (Z[3] * 1.5), r = X * X + Y * Y + .001; V = 0; C = 0
    if (r < 1) return
    const q = Y * (1 - 1 / r) * 7.5 + sin(x * 1.1 + t * .16) * .35, l = floor(q), d = abs(q - l - .5) * 2, on = st(.62, .04, d), run = X * (1 + 1 / r), g = rnd(l, 3)
    const p = fr(run * .42 - t * (.09 + g * .09) * (l & 1 ? 1 : -1) + g * 7), w = l & 1 ? p : 1 - p
    V = on * (.1 + st(.35, 1, w) ** 3 * .9 + .12 * g); C = cl(g * .7 + .5 * w - .2)
  } },
  { hue: ['#d9785a', '#d8a63e'], at(x, y, t) {          // the ground, drawn in lines of equal height, slowly rising
    const n = noise(x * 1.15 + 3 + t * .05, y * 1.15 + 8) * .72 + noise(x * 2.6 + t * .04, y * 2.6 - t * .05 + 20) * .28, q = n * 11 - t * .22, d = fr(q), m = floor(q)
    V = st(.0, .34, d) * st(1, .34, d) ; V = V ** 2.2 * (((m % 4) + 4) % 4 === 0 ? 1 : .42) * (.35 + n * .9); C = cl(n * 1.7 - .35)
  } },
  { hue: ['#7d6bd0', '#5a94dc'], at(x, y, t) {          // silk of the weaver ants: threads over and under, and light that wanders across
    const a = x * .94 - y * .34, b = x * .34 + y * .94, n = 11.5, u = a * n + sin(b * 1.7 + t * .3) * .5, v = b * n + sin(a * 1.5 - t * .26) * .5, i = floor(u), j = floor(v), p = abs(u - i - .5) * 2, q = abs(v - j - .5) * 2
    const top = (i + j) & 1, d = top ? p : q, e = top ? q : p, l = st(.15, .95, .5 + .5 * sin(a * 1.25 + b * .7 - t * .5 + sin(b * 1.3 + t * .2)))
    V = d < .82 ? (1 - d * d * .9) * (.55 + .45 * (1 - e * e)) * (.07 + l * .7) : 0; C = top ? .1 + l * .25 : .75 + l * .25
  } },
  { hue: ['#2c9c93', '#8fb550'], at(x, y, t) {          // signals: what three of them tap into the ground meets and crosses
    V = 0; C = 0; let g = 0
    for (let i = 0; i < 3; i++) {
      const o = t * .05 + i * 2.094 + .5, d = hypot(x - cos(o) * 1.7, y - sin(o) * 1.0), q = d * 3.4 - t * .34 + i * .33, l = 1 - abs(fr(q) - .5) * 2, a = exp(-d * .8) * (.45 + .55 * sin(floor(q) * 2.4 + i) ** 2)
      const m = l ** 5 * a * 1.5; V += m; g += m * i / 2
    }
    C = V > .001 ? cl(g / V) : 0; V = min(1, V)
  } },
  { hue: ['#c96a94', '#dd9a5c'], at(x, y, t) {          // the garden: seeds set one after the other by the golden angle, opening outwards
    const X = x - Z[0], Y = y - Z[1], r = hypot(X, Y) * 1.06, a = atan2(Y, X) + t * .035, l = Math.log(r + .05) * 7.2 - t * .3, p = 21 * a + l * 2.9, q = 34 * a - l * 4.7, m = cos(p) * .5 + cos(q) * .5
    const wave = .5 + .5 * sin(r * 5.4 - t * .8); V = st(-.25, .95, m) ** 1.4 * (.2 + wave * .8); C = cl(wave * .8 + .1)
  } },
  { hue: ['#4b7ccf', '#9a7fd1'], at(x, y, t) {          // chambers of a nest, which shift as they are dug
    const X = x * 2.1 + 9, Y = y * 2.1 + 9, i = floor(X), j = floor(Y); let a = 9, b = 9, k = 0
    for (let n = -1; n < 2; n++) for (let m = -1; m < 2; m++) { const g = rnd(i + n, j + m), o = rnd(j + m, i + n + 5), dx = i + n + .5 + .38 * sin(t * .3 + g * 6.3) - X, dy = j + m + .5 + .38 * cos(t * .26 + o * 6.3) - Y, d = dx * dx + dy * dy; if (d < a) { b = a; a = d; k = g } else if (d < b) b = d }
    const e = sqrt(b) - sqrt(a), breath = .5 + .5 * sin(t * .6 + k * 9); V = e < .1 ? 0 : st(.1, .2, e) * st(.95, .1, e) * (.2 + .75 * breath); C = k
  } },
]
/** Letting go: a hand opens, what it held lands on an ant and takes the ant's colour, and the ant walks off with it by itself. */
const rod = (x, y, a, b, c, d) => { const X = c - a, Y = d - b, k = cl(((x - a) * X + (y - b) * Y) / (X * X + Y * Y || 1)); return hypot(x - a - X * k, y - b - Y * k) }
const PASS = { hue: ['#ff7a1a', '#2f6fed'], at(x, y, t, A) {
  const T = fr((t - .3) / 5.2) * 5.2, side = max(1.05, A * .85) + .75, drop = st(1.5, 1.85, T) ** 2, open = st(1.25, 1.6, T) * (1 - st(3.7, 4.2, T)), up = st(1.9, 2.8, T) * (1 - st(3.7, 4.7, T)) * 1.25
  V = 0; C = 0
  const put = (d, r, v, c) => { const m = cl((r - d) * 16 + .5) * v; if (m > V) { V = m; C = c } }
  // the hand, from the upper left
  const p = y + up, q = x + up * .5, o = (a, b) => a + (b - a) * open
  put(rod(q, p, -1.25, -1.02, -.52, -.62), .15, .8, 0); put(rod(q, p, -.5, -.62, -.24, -.52), .2, .9, 0)
  put(rod(q, p, -.2, -.64, o(.12, .2), o(-.7, -.76)), .085, 1, 0); put(rod(q, p, o(.12, .2), o(-.7, -.76), o(.3, .5), o(-.42, -.66)), .075, 1, 0)
  put(rod(q, p, -.24, -.42, o(-.1, -.2), o(-.27, -.2)), .08, 1, 0)
  // two ants: the one that takes it, and the next one
  for (const [ax, on] of [[st(1.9, 4.6, T) ** 1.4 * side, true], [-side * (1 - st(2.6, 5, T)), false]]) {
    const X = x - ax, going = on ? T > 1.95 && T < 4.6 : T > 2.6 && T < 4.95, s = going ? t * 11 : 0, dip = on ? sin(cl((T - 1.82) / .3) * PI) * .05 : 0, Y = y - dip
    if (abs(X) > .75) continue
    for (let i = 0; i < 3; i++) for (const f of [0, 1]) { const w = going ? sin(s + i * 2.1 + f * PI) * .09 : 0, k = (i - 1) * .2 + (f ? .04 : -.04); put(rod(X, Y, .04 + (i - 1) * .06, .42, .04 + k * 1.1, .36), .022, .4, 1); put(rod(X, y, .04 + k * 1.1, .36 + dip, .04 + k * 1.9 + w, .68 - (going ? max(0, cos(s + i * 2.1 + f * PI)) * .05 : 0)), .024, .45, 1) }
    put(rod(X, Y, .33, .28, .42, .13), .024, .5, 1); put(rod(X, Y, .42, .13, .58, .17 + sin(t * 6) * .02), .024, .5, 1)
    const e = (a, b, u, v) => hypot((X - a) / u, (Y - b) / v)
    put((e(-.36, .37, .23, .155) - 1) * .15, 0, fr((X + .02) * 9) < .28 ? .5 : 1, 1); put((e(-.1, .42, .05, .05) - 1) * .05, 0, .8, 1); put((e(.05, .4, .13, .085) - 1) * .085, 0, 1, 1); put((e(.28, .35, .125, .11) - 1) * .11, 0, 1, 1)
    if (on && T > 1.5 && T < 4.75) put(hypot(X - .08, y - dip - (-.36 + drop * .53)), .14, 1, st(1.6, 1.95, T))
  }
  if (T <= 1.5 || T > 3.7) put(hypot(q - .1, p + .36), .14, 1, 0)
  if (abs(y - .74) < .02 && !V) { V = .05; C = 1 }
} }
/** Rockets that burst, each at a place of its own. */
function burst(w, h, t, B) {
  const { v, c } = B, u = min(w, h * 1.5)
  v.fill(0); c.fill(0)
  const put = (x, y, m, k) => { x = Math.round(x); y = Math.round(y); if (x < 0 || y < 0 || x >= w || y >= h) return; const at = y * w + x; if (m > v[at]) { v[at] = m; c[at] = k } }
  for (let k = 0; k < 5; k++) {
    const T = t * .34 + k * .2, n = floor(T), f = T - n, X = (.14 + .72 * rnd(n + 3, k + 1)) * w, Y = (.2 + .34 * rnd(k + 2, n + 5)) * h
    if (f < .24) { const q = f / .24, y = h - (h - Y) * (1 - (1 - q) ** 2); for (let i = 0; i < 9; i++) put(X + sin(i * .7 + t * 9) * .4, y + i, (1 - i / 9) * .9, 1); continue }
    const p = (f - .24) / .76, R = u * (.25 + .15 * rnd(n, k)), fade = (1 - p) ** .5
    for (let i = 0; i < 150; i++) {
      const a = i * 2.39996, z = sqrt((i + .5) / 150), far = i % 3 ? z : 1
      for (let j = 0; j < 12; j++) { const q = max(0, p - j * .016), d = (1 - exp(-4.2 * q)) * R * far; put(X + cos(a) * d, Y + sin(a) * d + q * q * u * .1, min(1, fade * (1.15 - j / 12)), i % 3 ? 0 : 1) }
    }
    if (p < .1) for (let j = -3; j <= 3; j++) for (let i = -3; i <= 3; i++) if (hypot(i, j) < 3.4) put(X + i, Y + j, 1 - p * 6, 1)
  }
}
const egg = (x, y, cx, cy, a, A, D) => { const dx = x - cx, dy = y - cy, e = cos(a), f = sin(a); return hypot((dx * e + dy * f) / A, (dy * e - dx * f) / D) }
// What is seen while a picture is being made. The first page has the scenes above, and none of these.
const MOON = { t: null, l: new Float64Array(135) }, HILL = { t: null, at: new Map }
const MAKE = [
  { hue: ['#20242e', '#ff2f6e'], at(x, y, t) {          // the blades of a lens, opening and closing on the light behind them
    const r = hypot(x, y), a = atan2(y, x), o = .16 + .2 * (1 + sin(t * 1.25)), n = PI / 4, turn = o * 1.5 + t * .1
    V = 0; C = 0
    if (r > .735) { if (r < .8) V = fr((a - t * .12) / PI * 24) < .5 ? .95 : .3; return }
    let d = -9; for (let k = 0; k < 8; k++) d = max(d, cos(a - k * n - turn) * r)
    if (d < o) { C = 1; V = cl(.25 + (1 - r / (o * 1.08)) * .9 + .16 * sin(r * 30 - t * 7)); return }
    const s = fr((a - turn + Math.acos(min(1, o / r))) / n); V = .1 + s ** 1.6 * .85
  } },
  { hue: ['#ff2f62', '#ffb21a'], at(x, y, t) {          // a flower that opens, one ring of petals after the other
    const r = hypot(x, y), a = atan2(y, x), g = .5 - .5 * cos(t * .95); V = 0; C = 0
    for (let i = 0; i < 5; i++) {
      const n = 5 + i, R = (.16 + i * .15) * (.35 + .65 * st(i * .13, .5 + i * .12, g)), q = abs(sin((a + i * .7 + t * (i % 2 ? .1 : -.1)) * n / 2)), E = R * (.5 + .5 * q ** .55)
      if (r < E) { const l = r / E; V = .16 + l ** 2.2 * .84 - (q < .24 ? .13 : 0); C = i % 2 ? .55 : 0; if (r < .085) { V = 1; C = 1 } return }
    }
  } },
  { hue: ['#2b2fd6', '#12c4f2'], at(x, y, t) {          // a butterfly
    const beat = .3 + .7 * abs(cos(t * 2.3)), Y = y + sin(t * 4.6) * .035, X = abs(x) / beat; V = 0; C = 0
    if (egg(abs(x), Y, 0, .04, 0, .032, .3) < 1 || hypot(x, Y + .3) < .05) { V = 1; return }
    const f = abs(abs(x) - (-Y - .32) * .42); if (Y < -.32 && Y > -.66 && f < .014) { V = .7; return }
    const p = egg(X, Y, .5, -.27, -.62, .53, .3), q = egg(X, Y, .37, .32, .72, .4, .25), d = min(p, q)
    if (d > 1) return
    const vein = abs(sin(atan2(Y - .02, X) * 7)) < .16
    if (d > .8) { V = 1; C = 0; if (fr(atan2(Y, X) * 5) < .3 && d > .86 && d < .95) { C = 1; V = .5 } } else { V = vein ? .3 : .55 + .4 * d; C = 1 }
    if (egg(X, Y, .7, -.42, 0, .085, .085) < 1 || egg(X, Y, .47, .4, 0, .065, .065) < 1) { V = 1; C = 0 }
  } },
  { hue: ['#7c35f2', '#ff6fb5'], at(x, y, t) {          // jellyfish, rising with every beat
    V = 0; C = 0
    for (let k = 0; k < 3; k++) {
      const z = [1, .5, .38][k], T = t + k * 1.7, p = 1 + .13 * sin(T * 3.1), X = (x - [0, -.92, .95][k]) / z, Y = (y - [-.2, .12, -.28][k] - sin(T * 3.1 - .9) * .05) / z
      const d = hypot(X / (.47 * p), Y / (.42 / p))
      if (Y < .07 && d < 1) { V = .18 + d ** 3 * .8 + (abs(sin(X / p * 13)) < .3 ? .16 : 0); C = cl(.25 + Y * 1.4 + .45); if (Y > .015) { V = .95; C = 1 } return }
      if (Y > 0 && Y < 1.05) for (let i = -3; i <= 3; i++) { const m = i * .125 * p + sin(Y * 6.5 - T * 3.1 + i * .9) * .09 * Y; if (abs(X - m) < (i % 2 ? .014 : .034) + .006 / z) { V = max(V, (1 - Y / 1.05) * (i % 2 ? .65 : .95)); C = i % 2 ? 0 : 1 } }
    }
    if (!V) { const i = floor(x * 9), s = rnd(i, 4); if (s > .55 && hypot(fr(x * 9) - .5, (fr(y * .6 + t * (.1 + s * .12) + s * 7) - .5) * 15) < .22) { V = .45; C = .5 } }
  } },
  { hue: ['#ff3a2a', '#ffb914'], lay: burst },
  { hue: ['#22386f', '#ffab17'], at(x, y, t) {          // a town at night, whose windows light up
    V = 0; C = 0; const G = .56
    const m = hypot(x - .72, y + .5); if (m < .17 && hypot(x - .79, y + .54) > .15) { V = .95; C = 1; return }
    const up = y > G ? 2 * G - y : y, wet = y > G ? .42 : 1, X = y > G ? x + sin(y * 46 + t * 4) * .018 : x
    for (let i = 2; i >= 0; i--) {
      const s = [.34, .27, .2][i], q = X / s + t * (.05 + i * .035) + i * 7, n = floor(q), f = q - n, H = G - (.2 + rnd(n, i + 1) * (.95 - i * .2)) * st(0, 1, .5 + .5 * sin(t * .5 + rnd(n, 9) * 6) + .55)
      if (f < .07 || up < H) { if (abs(f - .53) < .05 && up < H && up > H - .1 && rnd(n, 3) > .6) { V = .7 * wet; return } continue }
      const a = floor((f - .07) / .93 * (i ? 4 : 6)), b = floor((up - H) * 15), fx = fr((f - .07) / .93 * (i ? 4 : 6)), fy = fr((up - H) * 15)
      const on = fx > .25 && fx < .8 && fy > .25 && rnd(a + n * 9, b + i * 31 + floor(t * .4 + rnd(a, b + n) * 9)) > .52
      V = (on ? .95 : .2 + i * .2) * wet; C = on ? 1 : 0; return
    }
    if (rnd(floor(x * 30), floor(y * 30)) > .982 && y < G) V = .25 + .2 * sin(t * 3 + x * 60)
  } },
  { hue: ['#0a9d8f', '#ff4f2e'], at(x, y, t) {          // two paints, stirred into each other
    const r = hypot(x, y), a = 1.5 * exp(-r * 1.3) * sin(t * .5), X = x * cos(a) - y * sin(a), Y = x * sin(a) + y * cos(a)
    const p = noise(X * 1.7 + t * .22, Y * 1.7), q = noise(X * 1.7 + 5, Y * 1.7 - t * .22), n = noise(X * 1.3 + p * 2.7, Y * 1.3 + q * 2.7 + t * .12), l = sin(n * 25 + p * 4)
    V = st(-.75, .8, l) * .92; C = st(.46, .54, q * .55 + n * .45)
  } },
  { hue: ['#ff5316', '#1c2029'], at(x, y, t) {          // two carp going round
    const T = t * .75, r = hypot(x, y * 1.16); let a = atan2(y * 1.16, x); V = 0; C = 0
    for (let k = 0; k < 2; k++) {
      const s = ((T + k * PI - a) % (2 * PI) + 2 * PI) % (2 * PI), l = s * .5, R = .56 + sin(s * 3.1 - t * 5) * .03 * s, d = r - R          // l runs from the nose to the tail
      if (l > 1.02) continue
      const W = l < .74 ? .165 * sin(PI * min(1, (l + .012) / .8) ** .62) ** .8 : .035 + (l - .74) * .62, e = abs(d) / W
      const fin = (l > .2 && l < .36 && abs(d) < .15 + (l - .2) * .95 || l > .5 && l < .6 && abs(d) < .09 + (l - .5) * .8) && e >= 1
      if (e >= 1 && !fin || l > .92 && abs(d) < (l - .92) * 1.1) continue
      V = fin || l > .74 ? .3 + .38 * abs(sin((fin ? abs(d) + l : d) * 46)) : 1 - e ** 3 * .4; C = k
      if (!fin && l < .72 && noise(l * 7 + k * 5.3, d * 7 + 3) > .55) { C = 1 - k; V = .95 }
      if (abs(l - .1) < .02 && abs(abs(d) - .07) < .022) { V = 1; C = 1 - k }
      return
    }
    for (let k = 0; k < 3; k++) { const f = fr(t * .22 + k / 3), d = abs(hypot(x - [.95, -1, .1][k], (y - [-.5, .45, 0][k]) * 1.2) - f * .5); if (d < .02) { V = .5 * (1 - f); C = 1 } }
  } },
  { hue: ['#15171c', '#ff4d1c'], lay: walk },
  // the seven that used to be behind the box where work is given
  { pace: .6, hue: ['#2f6fed', '#12c2b0'], at(x, y, t) {          // a planet with land and sea, and what circles it
    const r = hypot(x, y) / .78; V = 0; C = 0
    if (r < 1) {
      const z = sqrt(1 - r * r), a = x / .78, b = y / .78, u = a * cos(t * .5) + z * sin(t * .5), w = z * cos(t * .5) - a * sin(t * .5), g = land(u * 2.1 + 7, b * 2.1 + w * 1.7 + 3), l = cl(.06 + (-a * .55 - b * .6 + z * .6) * .98) ** 1.25
      V = g > .5 ? .07 + l * .93 : .035 + l * .3; C = g > .5 ? 1 : 0
    }
    if (MOON.t !== t) {                                 // where the three moons and their tails are: once a frame, not once a point
      MOON.t = t; let n = 0
      for (let i = 0; i < 3; i++) for (let k = 0; k < 9; k++) { const p = t * (1.1 - i * .22) + i * 2.1 - k * .075, q = (i - 1) * .5, R = 1.02 + i * .17, X = cos(p) * R, Y = sin(p) * R * .3; MOON.l.set([X * cos(q) - Y * sin(q), X * sin(q) + Y * cos(q), (.055 - k * .004) ** 2, 1 - k * .1, sin(p) > 0 ? 1 : 0], n); n += 5 }
    }
    for (let l = MOON.l, n = 0; n < 135; n += 5) { const X = x - l[n], Y = y - l[n + 1]; if (X * X + Y * Y < l[n + 2] && (l[n + 4] || r > 1)) { V = max(V, l[n + 3]); C = .5 } }
  } },
  { pace: .6, hue: ['#ff4d1c', '#ffb21a'], lay: ring },
  { pace: .6, hue: ['#0f6fe0', '#ff6a3d'], at(x, y, t) {          // the sea at evening
    const H = -.12; C = 0; V = 0
    const r = hypot(x, y - H + .06) / .5
    if (y < H) { if (r < 1) { V = fr((y - t * .05) * 9) < .16 + (y - H + .56) * .5 && y > H - .3 ? 0 : .95 - r * .25; C = 1 } else { V = rnd(floor(x * 26), floor(y * 26)) > .985 ? .3 + .25 * sin(t * 3 + x * 40) : 0 } return }
    const z = .32 / (y - H + .035), X = x * z * 1.5, w = sin(X * 2.2 + t * 1.3) * .5 + sin(z * 5.2 + t * 2.6 + sin(X * 1.1)) * .8 + noise(X * 2 + t * .6, z * 3 + t) * .9
    V = cl(.18 + w * .36) * min(1, .4 + (y - H) * 1.3); if (abs(x) < .1 + (y - H) * .36 && w > .25) { C = 1; V = min(1, V + .34) }
  } },
  { pace: .6, hue: ['#7a3cf0', '#ff5fa8'], at(x, y, t) {          // a galaxy
    const Y = y * 1.62 - x * .3, r = hypot(x, Y), a = atan2(Y, x), arm = cos(2 * (a - 3.1 * Math.log(r + .12) - t * .55)), core = exp(-r * r * 17)
    V = cl(core * 1.3 + st(.05, .95, arm) * exp(-r * 1.35) * (.62 + .55 * rnd(floor(r * 34), floor((a - t * .22) * 13))) * st(1.35, .8, r))
    if (V < .06) V = rnd(floor(x * 25), floor(y * 25) + 7) > .982 ? .22 + .2 * sin(t * 2.4 + x * 50) : 0
    C = cl(core * 1.4 + .75 - r)
  } },
  { pace: .6, hue: ['#0aa06e', '#b6d61a'], at(x, y, t) {          // the galleries of a nest, flown through
    const q = x - sin(t * .7) * .32, p = y - cos(t * .53) * .22, r = hypot(q, p) + .001, a = atan2(p, q), d = .52 / r + t * 1.7, k = a / PI * 6 + sin(d * .35) * 1.4 + t * .24
    const on = (floor(d) + floor(k)) & 1, e = min(fr(d), 1 - fr(d)) * 2
    V = st(.05, .85, r) * (on ? .4 + e * .55 : .1); C = on ? cl(1.1 - r) : 1
  } },
  { pace: .6, hue: ['#e0246a', '#2f6fed'], at(x, y, t) {          // two strands wound round each other
    const u = x * 3.1 + t * 1.5, a = sin(u) * .56, b = -a, z = cos(u), w = .085; V = 0
    const f = fr(u / PI * 2.5), on = f < .24 && y > min(a, b) && y < max(a, b)
    if (on) { V = .34 + .2 * abs(z); C = cl((y - a) / (b - a)) }
    const p = abs(y - a), q = abs(y - b), A = p < w * (1 + z * .45), B = q < w * (1 - z * .45)
    if (A && (!B || z > 0)) { V = .55 + z * .42; C = 0 } else if (B) { V = .55 - z * .42; C = 1 }
  } },
  { hue: ['#ff7a1a', '#12a5e0'], at(x, y, t) {          // mountains a picture is made of, laid down line by line
    const s = fr(t * .13), edge = -1.05 + s * 2.5; V = 0; C = 1
    if (HILL.t !== t) { HILL.t = t; HILL.at.clear() }    // a ridge is the same for the whole column
    let m = HILL.at.get(x); if (!m) HILL.at.set(x, m = [0, 1, 2].map(i => .62 + i * .17 - land(x * (1.5 + i * .5) + i * 9 + t * .06, i * 3) * (.95 - i * .12)))
    const sun = hypot(x - .62, y + .5)
    if (sun < .24) { V = .95; C = 0 } else if (sun < .24 + fr(t * .5) * .3 && sun > .2 + fr(t * .5) * .3) { V = .4 * (1 - fr(t * .5)); C = 0 }
    for (let i = 0; i < 3; i++) if (y > m[i]) { V = .3 + i * .22 + (y - m[i] < .06 ? .25 : 0); C = 1 - i * .16; if (i === 2) C = .1 }
    if (y > edge) V *= .12; if (abs(y - edge) < .035) { V = 1; C = 0 }
  } },
]
const rgb = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16))
for (const s of [...S, ...MAKE, PASS]) s.hue = s.hue.map(rgb)
const TURN = 1.5

/** Many thousand round points in one stroke. The card holds two pictures of them, each point one colour and one weight, and
    glides between the two by itself; it also makes room for the box, the pointer and the waves. Null where the browser can't. */
function points(el) {
  const g = el.getContext('webgl', { alpha: true, antialias: false, premultipliedAlpha: true, powerPreference: 'low-power' })
  if (!g || g.isContextLost()) return null
  const part = (kind, s) => { const o = g.createShader(kind); g.shaderSource(o, s); g.compileShader(o); return o }, P = g.createProgram()
  g.attachShader(P, part(g.VERTEX_SHADER, `attribute vec2 p;attribute vec4 a,b;uniform vec3 s;uniform vec4 hole;uniform vec2 m;uniform vec4 wave;uniform vec3 base;uniform float f,gap;varying vec4 k;varying float r;
    void main(){vec2 q=p,o=p-m;float far=length(max(max(hole.xy-p,p-hole.zw),0.)),v=mix(a.a,b.a,f),l=length(o);vec3 c=mix(a.rgb,b.rgb,f);
    if(l<90.){float e=(1.-l/90.)*(1.-l/90.);q+=o/(l+1.)*e*7.;v=max(v,e*.25);}
    for(int i=0;i<4;i++){float w=wave[i],e=abs(far-w*420.);if(w>0.&&e<46.)v+=(1.-e/46.)*.3*(1.-w/1.5);}
    v=min(1.,v);float edge=smoothstep(14.,210.,far),on=step(.03,v),h=far<14.?0.:mix(.09*edge,edge*(.16+.42*v),on),y=dot(c,vec3(.3,.59,.11));
    r=(h<.012?0.:mix(.55,.55+gap*.34*pow(max(v,.001),.8),on))*s.z;k=vec4(mix(base,mix(vec3(y),c,.66),on),h<.012?0.:h);
    gl_Position=h<.012?vec4(9.):vec4(q.x/s.x*2.-1.,1.-q.y/s.y*2.,0.,1.);gl_PointSize=r*2.+2.;}`))
  g.attachShader(P, part(g.FRAGMENT_SHADER, 'precision mediump float;varying vec4 k;varying float r;void main(){float d=length(gl_PointCoord-.5)*(r*2.+2.);gl_FragColor=vec4(k.rgb*k.a,k.a)*clamp(r-d+.5,0.,1.);}'))
  g.linkProgram(P); if (!g.getProgramParameter(P, g.LINK_STATUS)) return null
  g.useProgram(P); g.enable(g.BLEND); g.blendFunc(g.ONE, g.ONE_MINUS_SRC_ALPHA)
  const U = n => g.getUniformLocation(P, n), u = Object.fromEntries(['s', 'hole', 'm', 'wave', 'base', 'f', 'gap'].map(n => [n, U(n)])), L = n => { const l = g.getAttribLocation(P, n); g.enableVertexAttribArray(l); return l }, at = [L('p'), L('a'), L('b')]
  const place = g.createBuffer(); let two = [g.createBuffer(), g.createBuffer()], n = 0
  const put = (i, D) => { g.bindBuffer(g.ARRAY_BUFFER, two[i]); g.bufferData(g.ARRAY_BUFFER, D, g.DYNAMIC_DRAW) }
  return {
    lay(xy) { n = xy.length / 2; g.bindBuffer(g.ARRAY_BUFFER, place); g.bufferData(g.ARRAY_BUFFER, xy, g.STATIC_DRAW) }, put, next(D) { two = [two[1], two[0]]; put(1, D) },
    draw(o) {
      g.viewport(0, 0, el.width, el.height); g.clear(g.COLOR_BUFFER_BIT)
      g.bindBuffer(g.ARRAY_BUFFER, place); g.vertexAttribPointer(at[0], 2, g.FLOAT, false, 0, 0)
      for (const i of [0, 1]) { g.bindBuffer(g.ARRAY_BUFFER, two[i]); g.vertexAttribPointer(at[i + 1], 4, g.UNSIGNED_BYTE, true, 0, 0) }
      g.uniform3f(u.s, o.W, o.H, o.ratio); g.uniform4fv(u.hole, o.hole || [-9e3, -9e3, -9e3, -9e3]); g.uniform2f(u.m, o.mx, o.my); g.uniform4fv(u.wave, o.waves); g.uniform3fv(u.base, o.base); g.uniform1f(u.f, o.f); g.uniform1f(u.gap, o.step)
      g.drawArrays(g.POINTS, 0, n)
    },
  }
}

function start(el) {
  const g = el.getContext('2d'), still = matchMedia('(prefers-reduced-motion:reduce)').matches, first = +el.dataset.n || 0, only = el.dataset.only && PASS, home = 'home' in el.dataset, L = home ? S : MAKE,
     STAY = home ? 9 : 5.2
  let w = 0, h = 0, step = 7, ratio = 1, W = 0, H = 0, ground = '', a, b, mx = -9, my = -9, press = 0, t0 = performance.now(), last = 0
  const set = () => ({ v: new Float32Array(w * h), c: new Float32Array(w * h), z: new Float32Array(w * h) })
  function size() {
    W = el.clientWidth; H = el.clientHeight; ratio = devicePixelRatio || 1
    step = home ? 9.5 : only ? 3.2 : W > 400 ? 5 : 4.4; w = max(8, floor(W / step)); h = max(8, floor(H / step)); el.width = Math.round(W * ratio); el.height = Math.round(H * ratio); a = set(); b = set(); ground = getComputedStyle(el).color
  }
  let hole = null, waves = []
  function space() {
    const r = el.getBoundingClientRect(), b = document.querySelector('#newbox,.hole')?.getBoundingClientRect(), low = document.querySelector('.hp0')?.getBoundingClientRect().bottom, t = document.querySelector('.hb2')?.getBoundingClientRect()
    hole = b ? [b.left - r.left, (t?.top ?? b.top) - r.top, b.right - r.left, (low || b.bottom + 16) - r.top + 30] : null
    waves = waves.filter(z => performance.now() - z < 1500)
  }
  if (home) document.addEventListener('input', e => { if (e.target.id === 'newtext' && performance.now() - (waves.at(-1) || 0) > 170) waves.push(performance.now()) })
  function fill(s, t, B) {
    if (s.lay) return s.lay(w, h, t, B)
    const k = 2.1 / min(w, h * 1.25), A = w / h
    for (let j = 0, i = 0; j < h; j++) for (let n = 0; n < w; n++, i++) { s.at((n - w / 2 + .5) * k, (j - h / 2 + .5) * k, t, A); B.v[i] = V; B.c[i] = C }
  }
  function draw(now) {
    if (!el.isConnected) return
    if (!still) requestAnimationFrame(draw)
    if (now - last < (home ? 28 : 15) || resting() && W) return
    last = now; paced(now)
    if (el.clientWidth !== W || el.clientHeight !== H || (devicePixelRatio || 1) !== ratio || el.width !== Math.round(W * ratio)) size()
    if (!W) return
    if (home) space()
    const t = max(0, now - t0) / 1000 + 1.2, round = floor((t - 1.2) / STAY), in_ = (t - 1.2) - round * STAY, p = still || !round && in_ < TURN ? 2 : in_ / TURN
    const s = only || L[(round + first) % L.length], o = L[(round + first + L.length - 1) % L.length], turn = !only && p < 1.6 && round > 0
    fill(s, t * (home ? .6 : s.pace || 1), a); if (turn) fill(o, t * (home ? .6 : o.pace || 1), b)
    g.setTransform(ratio, 0, 0, ratio, 0, 0); g.clearRect(0, 0, W, H)
    const ox = (W - w * step) / 2 + step / 2, oy = (H - h * step) / 2 + step / 2, [A, B] = s.hue, [D, E] = o.hue, way = round % 3
    press *= .93
    for (let j = 0, i = 0; j < h; j++) for (let n = 0; n < w; n++, i++) {
      let v = a.v[i], c = a.c[i], R = A[0] + (B[0] - A[0]) * c, G = A[1] + (B[1] - A[1]) * c, L = A[2] + (B[2] - A[2]) * c, x = ox + n * step, y = oy + j * step
      const u = n / w - .5, q = j / h - .5
      if (turn) {
        const far = way === 0 ? hypot(u, q) * 1.4 : way === 1 ? (u + q + 1) / 2 : abs(u) + rnd(n, 3) * .3, m = st(0, .22, p - far * 1.15), f = m * (1 - m) * 4, k = b.c[i]
        v = b.v[i] * (1 - m) + v * m + f * .5
        R = (D[0] + (E[0] - D[0]) * k) * (1 - m) + R * m; G = (D[1] + (E[1] - D[1]) * k) * (1 - m) + G * m; L = (D[2] + (E[2] - D[2]) * k) * (1 - m) + L * m
        x += u * f * 26; y += q * f * 26
      }
      const dx = x - mx, dy = y - my, d = dx * dx + dy * dy
      if (d < 6400) { const f = (1 - sqrt(d) / 80) ** 2, l = sqrt(d) + 1; x += dx / l * f * (9 + press * 26); y += dy / l * f * (9 + press * 26); v = max(v, f * .3) }
      let edge = home ? 1 : st(.5, .36, abs(u)) * st(.5, .36, abs(q))
      if (home) {                   // it stays clear of the box in the middle, and every key you press runs out through it
        const d = hole ? hypot(max(hole[0] - x, 0, x - hole[2]), max(hole[1] - y, 0, y - hole[3])) : 400
        if (d < 12) continue
        edge = st(12, 130, d) * .86; for (const z of waves) { const s = (now - z) / 1000, e = abs(d - s * 420); if (e < 46) v += (1 - e / 46) * .4 * (1 - s / 1.5) }
      }
      v = min(1, v)
      if (v < .035) { if (edge > .05) { g.globalAlpha = .16 * edge; g.fillStyle = ground; g.fillRect(x - .7, y - .7, 1.4, 1.4) } continue }
      const r = step * .53 * sqrt(v); g.globalAlpha = edge * (.35 + .65 * min(1, v * 1.5)); g.fillStyle = `rgb(${R | 0},${G | 0},${L | 0})`
      if (r < 1.1) g.fillRect(x - r, y - r, r * 2, r * 2); else { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill() }
    }
    g.globalAlpha = 1
  }
  if (home) { addEventListener('pointermove', e => { const r = el.getBoundingClientRect(); mx = e.clientX - r.left; my = e.clientY - r.top }, { passive: true }) }
  else el.onpointermove = e => { const r = el.getBoundingClientRect(); mx = e.clientX - r.left; my = e.clientY - r.top }
  el.onpointerleave = () => { mx = my = -9e3 }
  el.onpointerdown = () => { press = 1 }
  mx = my = -9e3
  el.jump = s => { t0 = performance.now() - s * 1000 }
  requestAnimationFrame(draw)
}
/** The same scenes behind the box where work is given: many small points in quiet colours. A picture is worked out a slice at a
    time, some five a second, and the graphics card glides from one to the next. That is what keeps it even and leaves the page free. */
function backdrop(el, card) {
  const still = matchMedia('(prefers-reduced-motion:reduce)').matches, first = +el.dataset.n || 0, STAY = 9, GAP = 190
  let W = 0, H = 0, w = 0, h = 0, step = 6, ratio = 1, base = [0, 0, 0], keys = null, t0 = performance.now(), last = 0, mx = -9e3, my = -9e3, hole = null, waves = []
  const key = at => { const e = max(0, at - t0) / 1000, round = floor(e / STAY), turn = round > 0 && e - round * STAY < TURN * 1.6; return { at, t: e + 1.2, round, s: S[(round + first) % S.length], o: S[(round + first + S.length - 1) % S.length], turn, m: (e - round * STAY) / TURN, done: 0, D: new Uint8Array(w * h * 4) } }
  function slice(q, from, to) {
    const k = 2.1 / min(w, h * 1.25), D = q.D, A_ = w / h, way = q.round % 3, [A, B] = q.s.hue, [E, F] = q.o.hue, hide = hole && [hole[0] / step + 2, hole[1] / step + 2, hole[2] / step - 3, hole[3] / step - 3]
    if (hole) Z = [((hole[0] + hole[2]) / 2 / step - w / 2) * k, ((hole[1] + hole[3]) / 2 / step - h / 2) * k, (hole[2] - hole[0]) / 2 / step * k, (hole[3] - hole[1]) / 2 / step * k]
    for (let j = floor(h * from), i = j * w * 4; j < floor(h * to); j++) for (let n = 0; n < w; n++, i += 4) {
      if (hide && n > hide[0] && n < hide[2] && j > hide[1] && j < hide[3]) { D[i + 3] = 0; continue }       // behind the box nothing is seen
      const X = (n - w / 2 + .5) * k, Y = (j - h / 2 + .5) * k
      q.s.at(X, Y, q.t, A_); let v = V, c = C, r = A[0] + (B[0] - A[0]) * c, g = A[1] + (B[1] - A[1]) * c, b = A[2] + (B[2] - A[2]) * c
      if (q.turn) {
        const u = n / w - .5, e = j / h - .5, d = way === 0 ? hypot(u, e) * 1.4 : way === 1 ? (u + e + 1) / 2 : abs(u) + rnd(n, 3) * .3, m = st(0, .3, q.m - d * 1.1)
        q.o.at(X, Y, q.t, A_); c = C; v = V * (1 - m) + v * m + m * (1 - m) * .64
        r = (E[0] + (F[0] - E[0]) * c) * (1 - m) + r * m; g = (E[1] + (F[1] - E[1]) * c) * (1 - m) + g * m; b = (E[2] + (F[2] - E[2]) * c) * (1 - m) + b * m
      }
      D[i] = r; D[i + 1] = g; D[i + 2] = b; D[i + 3] = v <= 0 ? 0 : v >= 1 ? 255 : v * 255
    }
  }
  const work = (q, to) => { if (to > q.done) { slice(q, q.done, to); q.done = to } }
  const begin = now => { keys = [key(now - GAP), key(now), key(now + GAP)]; work(keys[0], 1); work(keys[1], 1); card.put(0, keys[0].D); card.put(1, keys[1].D) }
  function place() {
    const box = el.getBoundingClientRect(), b = document.querySelector('#newbox,.hole')?.getBoundingClientRect(), low = document.querySelector('.hp0')?.getBoundingClientRect().bottom, up = document.querySelector('.hb2')?.getBoundingClientRect()
    hole = b ? [b.left - box.left, (up?.top ?? b.top) - box.top, b.right - box.left, (low || b.bottom + 16) - box.top + 30] : null
  }
  function size(now) {
    W = el.clientWidth; H = el.clientHeight; ratio = devicePixelRatio || 1; step = W > 700 ? 6 : 5; w = max(8, floor(W / step)); h = max(8, floor(H / step))
    el.width = Math.round(W * ratio); el.height = Math.round(H * ratio); base = (getComputedStyle(el).color.match(/[\d.]+/g) || [0, 0, 0]).slice(0, 3).map(x => x / 255)
    const ox = (W - w * step) / 2 + step / 2, oy = (H - h * step) / 2 + step / 2, xy = new Float32Array(w * h * 2)
    for (let j = 0, i = 0; j < h; j++) for (let n = 0; n < w; n++) { xy[i++] = ox + n * step; xy[i++] = oy + j * step }
    card.lay(xy); if (W) { place(); begin(now) }
  }
  document.addEventListener('input', e => { if (e.target.id === 'newtext' && performance.now() - (waves.at(-1) || 0) > 170) waves.push(performance.now()) })
  addEventListener('pointermove', e => { const r = el.getBoundingClientRect(); mx = e.clientX - r.left; my = e.clientY - r.top }, { passive: true })
  function draw(now) {
    if (!el.isConnected) return
    if (!still) requestAnimationFrame(draw)
    if (now - last < 28 || resting() && W && el.clientWidth === W && el.clientHeight === H) return
    last = now; paced(now)
    if (el.clientWidth !== W || el.clientHeight !== H || (devicePixelRatio || 1) !== ratio) size(now)
    if (!W) return
    place(); waves = waves.filter(z => now - z < 1500).slice(-4)
    if (now - keys[1].at > 3 * GAP) begin(now)
    while (now >= keys[1].at + GAP) { work(keys[2], 1); card.next(keys[2].D); const old = keys[0]; keys = [keys[1], keys[2], { ...key(keys[2].at + GAP), D: old.D }] }
    const f = (now - keys[1].at) / GAP; work(keys[2], min(1, f * 1.1 + .1))
    card.draw({ W, H, ratio, hole, mx, my, base, f, step, waves: [0, 1, 2, 3].map(i => waves[i] ? (now - waves[i]) / 1000 : 0) })
  }
  el.jump = s => { t0 = performance.now() - s * 1000; keys = null; W = 0 }
  requestAnimationFrame(draw)
}
export function scenes() { for (const el of document.querySelectorAll('canvas.scene9')) if (!el.ready) { el.ready = true; const home = 'home' in el.dataset, paint = home && points(el)
  if (paint) { backdrop(el, paint); continue }
  let to = el                                        // a canvas the graphics card has had once gives no pen any more: a new one takes its place
  if (home) { to = el.cloneNode(); to.ready = true; el.replaceWith(to) }
  start(to)
} }
const less = matchMedia('(prefers-reduced-motion:reduce)'), still1 = () => document.documentElement.toggleAttribute('data-calm', less.matches)
still1(); less.addEventListener('change', still1)
/** One of the scenes, small and still, for the choice of backgrounds. */
export function small(c, n) { const d = devicePixelRatio || 1, P = 2.6 * d, w = c.width = c.clientWidth * d, h = c.height = c.clientHeight * d, g = c.getContext('2d'), s = S[n % S.length], k = 2.1 / min(w / P, h / P * 1.25), a = s.hue.map(x => typeof x === 'string' ? [1, 3, 5].map(i => parseInt(x.slice(i, i + 2), 16)) : x); Z = [0, 0, .001, .001]
  for (let y = P / 2; y < h; y += P) for (let x = P / 2; x < w; x += P) { s.at((x - w / 2) / P * k, (y - h / 2) / P * k, 6, w / h); if (V < .03) continue; g.fillStyle = `rgb(${a[0].map((v, i) => v + (a[1][i] - v) * C).join()})`; g.globalAlpha = .6 + .4 * min(1, V); g.beginPath(); g.arc(x, y, P * .54 * sqrt(min(1, V * 1.3)), 0, 7); g.fill() } }
