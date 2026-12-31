// The sounds as pictures, in points: rain that lands and spreads, a lightning, waves that roll in, a stream, wind over grass, a bird,
// a night with crickets, a fire, a train, a singing bowl, soft noise, a deep hum.
// Each is a light for every point of the grid, 0 to 1 and more, and a colour. `loud` is how strong the weather is.
const hash = (a, b = 0) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s) }
const frac = v => v - Math.floor(v), clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, bell = v => Math.exp(-v * v), mix = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k)
const min1 = v => Math.min(1, v), smooth = (a, b, v) => { const k = clamp((v - a) / (b - a)); return k * k * (3 - 2 * k) }

const SCENE = {
  rain(w, h, t, loud) {
    const ground = h * .8, n = Math.round(w * (.3 + loud * .75) + 5), light = new Float32Array(w * h), sky = [92, 124, 158], pool = [70, 132, 190]
    for (let i = 0; i < n; i++) {
      const p = t * (.72 + hash(i) * .5) + hash(i, 3) * 9, k = frac(p), c = Math.floor(p), near = hash(i, c + 5), land = ground + near * (h - ground) * .8, x0 = hash(i, c) * (w + 8) - 2, long = 2 + near * h * .16
      if (k < .62) {
        const y = k / .62 * (land + long) - long * .2, x = x0 - (land - y) * -.1
        for (let s = 0; s < long; s++) { const yy = Math.round(y - s), xx = Math.round(x - s * .1); if (yy >= 0 && yy < land && xx >= 0 && xx < w) light[yy * w + xx] = Math.max(light[yy * w + xx], (.35 + near * .75) * (1 - s / long)) }
      } else {
        const q = (k - .62) / .38, r = q * w * (.035 + near * .075) + .4, fade = (1 - q) ** 1.4
        for (let y = Math.max(0, Math.floor(land - r * .4 - 3)); y < Math.min(h, land + r * .4 + 2); y++) for (let x = Math.max(0, Math.floor(x0 - r - 2)); x < Math.min(w, x0 + r + 2); x++) light[y * w + x] += fade * bell((Math.hypot(x - x0, (y - land) * 2.6) - r) / .75) * (.5 + near * .6)
        if (q < .45) for (const d of [-1, 1]) { const xx = Math.round(x0 + d * q * 7), yy = Math.round(land - Math.sin(q / .45 * Math.PI) * h * .055); if (xx >= 0 && xx < w && yy >= 0) light[yy * w + xx] = Math.max(light[yy * w + xx], .7) }
      }
    }
    return (x, y) => { const g = smooth(ground - 2, h, y); return [clamp(light[y * w + x] + g * (.13 + .07 * Math.sin(x * .3 + t + y))), mix(sky, pool, g)] }
  },
  waves(w, h, t, loud) {
    const far = [150, 188, 206], near = [28, 112, 158], foam = [120, 190, 214], tall = h * (.045 + loud * .1), sun = [w * .74, h * .25, h * .15]
    const at = (j, x) => { const u = x / w * 6.283, a = t * (.42 + j * .13); return h * (.42 + j * .155) - tall * (.55 + j * .28) * (Math.sin(u * (1.5 - j * .16) - a + j * 2) + .42 * Math.sin(u * (2.7 - j * .2) - a * 1.5 + j)) }
    const rows = [0, 1, 2, 3].map(j => Float32Array.from({ length: w }, (_, x) => at(j, x)))
    return (x, y) => {
      let j = -1
      for (let k = 0; k < 4; k++) if (y >= rows[k][x]) j = k
      if (j < 0) { const d = Math.hypot(x - sun[0], y - sun[1]) - sun[2]; return [d < 0 ? .72 : .07, d < 0 ? [240, 170, 108] : far] }
      const d = y - rows[j][x], up = j ? rows[j][Math.max(0, x - 1)] - rows[j][Math.min(w - 1, x + 1)] : 0
      const crest = bell(d / (1 + j * .35)) * (.62 + .5 * clamp(-up)), spray = d < 5 && hash(x, y + Math.floor(t * 4) * 7) > .8 ? .3 : 0, body = (.24 + j * .13) * (1 - .55 * smooth(0, h * .22, d)) + .1 * Math.sin(x * .5 - t * 1.6 + y * 1.4 + j)
      return [clamp(crest + body + spray, .05), mix(mix(far, near, j / 3), foam, crest * .7)]
    }
  },
  wind(w, h, t, loud) {
    const grass = new Float32Array(w * h), air = [128, 160, 160], leaf = [88, 148, 96], gust = x => (.35 + .65 * smooth(-.4, 1, Math.sin(x / w * 5 - t * 1.7) + .5 * Math.sin(x / w * 11 - t * 2.6))) * (.35 + loud)
    for (let i = 0; i < w * .75; i++) {
      const x0 = i / .75 + hash(i) * 1.2, long = h * (.17 + hash(i, 2) * .24), lean = gust(x0) * long * .85 + Math.sin(t * 5 + i) * .25
      for (let s = 0; s <= long; s += .6) { const k = s / long, x = Math.round(x0 + lean * k * k), y = Math.round(h - 1 - s * (1 - .16 * k * gust(x0))); if (x >= 0 && x < w && y >= 0) grass[y * w + x] = Math.max(grass[y * w + x], .34 + .66 * k) }
    }
    const lines = Array.from({ length: 9 }, (_, i) => ({ y: h * (.07 + i * .083), s: .1 + hash(i, 1) * .13 + loud * .08, o: hash(i, 4), a: h * (.025 + hash(i, 6) * .05), f: 3 + hash(i, 7) * 4, l: .2 + hash(i, 8) * .26 }))
    return (x, y) => {
      const g = grass[y * w + x]
      if (g) return [g, mix(leaf, [150, 186, 120], g - .34)]
      let v = 0
      for (const l of lines) { const d = y - l.y - l.a * Math.sin(x / w * l.f + t * .6 + l.o * 9); if (Math.abs(d) > 2.5) continue; const p = frac(t * l.s + l.o - x / w * .62) / l.l; if (p < 1) v = Math.max(v, bell(d / .72) * Math.sin(p * Math.PI) ** .7 * (1 - p * .35)) }
      return [clamp(v * (.45 + loud * .6) + .05), air]
    }
  },
  storm(w, h, t, loud) {
    const rain = SCENE.rain(w, h, t * 1.25, min1(loud + .25)), beat = t * .32, n = Math.floor(beat), k = frac(beat), flash = k < .5 ? Math.exp(-k * 13) + (k > .1 ? .7 * Math.exp(-(k - .1) * 16) : 0) : 0, path = []
    let x = w * (.22 + hash(n, 1) * .56)
    for (let y = 0; y < h * .8; y++) { path[y] = x; x += (hash(n, y >> 1) - .5) * 3.4 }
    const cloud = (x, y) => clamp(1.15 - y / (h * (.2 + .09 * Math.sin(x / w * 9 + t * .3) + .06 * Math.sin(x / w * 23 - t * .4))))
    return (x, y) => { const [v, c] = rain(x, y), q = cloud(x, y), b = flash && y < h * .8 ? bell((x - path[y]) / .85) * flash * 1.3 : 0; return b > .12 ? [clamp(b), mix([120, 122, 190], [236, 168, 52], clamp(b))] : [clamp(Math.max(v * .8, q * .8) + flash * .16), mix(c, [84, 88, 124], q)] }
  },
  stream(w, h, t, loud) {
    const stones = [[.24, .62, .12], [.6, .4, .095], [.82, .72, .13], [.46, .86, .075]].map(([x, y, r]) => [x * w, y * h, r * w]), deep = [44, 128, 150], light = [142, 210, 206], stone = [128, 122, 116]
    return (x, y) => {
      let bend = 0, near = 9
      for (const [a, b, r] of stones) { const dx = x - a, dy = (y - b) * 1.35, d = Math.hypot(dx, dy) / r; if (d < 1) return [clamp(.42 + .5 * (-dx - dy) / r * .7), stone]; near = Math.min(near, d); if (dx > -r) bend += dy / r * Math.exp(-((d - 1) ** 2) * .8) * (dx > 0 ? 1.4 : .9) }
      const bank = h * (.13 + .05 * Math.sin(x / w * 7)); if (y < bank) return [.3 + .3 * hash(x, y), [116, 158, 92]]
      const v = Math.sin(y * .95 + bend * 2.2 + .9 * Math.sin(x * .13 - t * 2.4) + .4 * Math.sin(x * .31 - t * 4)), run = .5 + .5 * Math.sin(x * .24 - t * (4 + loud * 3) + y * .7 + bend), foam = near < 1.35 ? .5 * (1.35 - near) / .35 * (.4 + .6 * hash(x, y + Math.floor(t * 6))) : 0
      return [clamp(.16 + .62 * Math.max(0, v) * run + foam * 1.3), mix(deep, light, clamp(v * run + foam))]
    }
  },
  birds(w, h, t, loud) {
    const cx = w * .4, cy = h * .47, u = h * .023, look = Math.sin(t * .9) > .2 ? 1 : 0, sing = Math.max(0, Math.sin(t * 1.35)) ** .5 * (Math.sin(t * 1.35) > 0 ? 1 : 0), hop = Math.abs(Math.sin(t * 5)) * sing * .8
    const inE = (x, y, a, b, rx, ry, tip = 0) => { const dx = x - a, dy = y - b, p = dx * Math.cos(tip) + dy * Math.sin(tip), q = dy * Math.cos(tip) - dx * Math.sin(tip); return 1 - Math.hypot(p / rx, q / ry) }
    const by = cy - hop, hx = cx + 9.5 * u, hy = by - 9 * u - look * u, mouth = [hx + 7.2 * u, hy + .6 * u]
    return (x, y) => {
      const bough = h * .815 + Math.sin(x / w * 5) * h * .02, leafy = Math.max(...[[.08, .74, .07], [.17, .9, .06], [.7, .74, .075], [.8, .9, .07], [.93, .77, .08]].map(([a, b, r]) => inE(x, y, a * w, b * h, r * w, r * w * .5, Math.sin(a * 40) * .6 + Math.sin(t + a * 9) * .1)))
      if (inE(x, y, hx + 2.6 * u, hy - 1.4 * u, 1.35 * u, 1.35 * u) > 0) return [1, [26, 26, 32]]
      const head = inE(x, y, hx, hy, 6.6 * u, 6 * u), beak = x > hx + 5.5 * u && x < hx + 10.5 * u && Math.abs(Math.abs(y - hy - .8 * u) - sing * 1.5 * u) < (hx + 10.5 * u - x) * .3
      if (head > 0) return [.6 + .4 * head, [64, 128, 206]]
      if (beak) return [1, [236, 154, 40]]
      const wing = inE(x, y, cx - 3 * u, by - .6 * u, 8.5 * u, 4.6 * u, .5), body = inE(x, y, cx, by, 11.5 * u, 8.6 * u, -.32)
      if (body > 0) return wing > 0 ? [.75 + .25 * wing, [38, 92, 172]] : [.6 + .4 * body, y > by + 1.5 * u && x > cx - 4 * u ? [240, 146, 92] : [64, 128, 206]]
      if (inE(x, y, cx - 15 * u, by + 5.5 * u, 9 * u, 2.1 * u, -.42) > 0) return [.85, [38, 92, 172]]
      if (y > by + 7 * u && y < bough && (Math.abs(x - cx - u) < .7 || Math.abs(x - cx - 4 * u) < .7)) return [.8, [150, 96, 60]]
      if (leafy > 0) return [.5 + .5 * leafy, [104, 164, 84]]
      if (Math.abs(y - bough) < 1.3) return [.8, [150, 108, 76]]
      let v = 0
      if (sing) { const dx = x - mouth[0], dy = y - mouth[1], d = Math.hypot(dx, dy); if (dx > 0 && Math.abs(dy) < dx * .85) v = bell((frac(d / (7 * u) - t * 1.6) - .5) * 5) * sing * Math.max(0, 1 - d / (w * .4)) * (.5 + loud) }
      return [clamp(.05 + v), [240, 160, 70]]
    }
  },
  night(w, h, t, loud) {
    const mx = w * .76, my = h * .26, mr = h * .16, blades = new Float32Array(w * h), sky = [96, 108, 164]
    for (let i = 0; i < w * .6; i++) { const x0 = i / .6 + hash(i) * 1.5, long = h * (.12 + hash(i, 3) * .22), lean = (hash(i, 5) - .5) * 9 + Math.sin(t * .8 + i) * .5; for (let s = 0; s < long; s += .6) { const k = s / long, x = Math.round(x0 + lean * k * k), y = Math.round(h - 1 - s); if (x >= 0 && x < w && y >= 0) blades[y * w + x] = .35 + .45 * k } }
    const flies = Array.from({ length: 7 }, (_, i) => [w * (hash(i, 1) + .07 * Math.sin(t * .5 + i * 2)), h * (.45 + hash(i, 2) * .36 + .05 * Math.sin(t * .7 + i)), Math.max(0, Math.sin(t * 1.3 + i * 1.9)) ** 2])
    const chirp = [[.2, .8, 0], [.62, .88, 1.1]].map(([a, b, o]) => { const k = frac(t * .77 + o); return [a * w, b * h, k * w * .24, k < .7 ? (1 - k / .7) * (.4 + loud) : 0] })
    return (x, y) => {
      let glow = 0; for (const [a, b, v] of flies) glow = Math.max(glow, v * bell(Math.hypot(x - a, y - b) / 1.5))
      if (glow > .15) return [clamp(glow * 1.2), [230, 184, 40]]
      const m = Math.hypot(x - mx, y - my), bite = Math.hypot(x - mx + mr * .5, y - my - mr * -.22)
      if (m < mr && bite > mr * .86) return [.95, [236, 190, 92]]
      const g = blades[y * w + x]; if (g) return [g, [66, 116, 104]]
      let v = 0; for (const [a, b, r, s] of chirp) if (s) v = Math.max(v, s * bell((Math.hypot(x - a, y - b) - r) / 1.1))
      const star = hash(x * 3, y * 7) > .985 && y < h * .7 ? .45 + .45 * Math.sin(t * 2 + x) : 0
      return [clamp(Math.max(v * .8, star, .1 + .1 * (1 - y / h))), sky]
    }
  },
  fire(w, h, t, loud) {
    const cx = w / 2, base = h * .84, tall = h * (.62 + loud * .2), noise = (x, y) => { const i = Math.floor(x), j = Math.floor(y), a = x - i, b = y - j, p = a * a * (3 - 2 * a), q = b * b * (3 - 2 * b); return (hash(i, j) * (1 - p) + hash(i + 1, j) * p) * (1 - q) + (hash(i, j + 1) * (1 - p) + hash(i + 1, j + 1) * p) * q }
    const sparks = Array.from({ length: 12 }, (_, i) => { const p = t * (.35 + hash(i) * .4) + hash(i, 2) * 5, k = frac(p), c = Math.floor(p); return [cx + (hash(i, c) - .5) * w * .22 + Math.sin(k * 7 + i) * w * .03 * (1 + k * 2), base - h * .12 - k * h * .74, 1 - k] })
    return (x, y) => {
      for (const [a, b, v] of sparks) if (Math.abs(x - a) < .8 && Math.abs(y - b) < .8) return [v, [244, 150, 40]]
      for (const [s, o] of [[1, 0], [-1, 1.5]]) { const d = Math.abs(y - base - s * (x - cx) * .11 - o), l = Math.abs(x - cx) / (w * .24); if (d < h * .042 && l < 1) return [.75 + .2 * hash(x, y), l > .9 ? [214, 164, 116] : mix([132, 84, 60], [236, 108, 44], .5 * noise(x * .3, t * 1.5 + s))] }
      const up = (base - y) / tall; if (up < -.05) return [clamp(.5 * (1 - Math.abs(x - cx) / (w * .36)) * (1 - (y - base) / (h * .16)) * (.6 + .4 * Math.sin(t * 5))), [244, 176, 110]]
      const sway = (noise(y * .11 + t * 3.2, 3) - .5) * w * .13 * up, side = Math.abs(x - cx - sway) / (w * .19 * (1 - up * .86) * (1 + .3 * Math.sin(up * 4)) + .01), v = 1.12 - side * .75 - up * .62 + (noise(x * .2, y * .16 + t * 5.4) - .5) * 1.1
      return v < .28 ? [clamp(.05 + .16 * (1 - Math.hypot(x - cx, y - base) / (w * .5))), [244, 176, 110]] : [clamp(.45 + v * .6), v > .86 ? [255, 206, 92] : v > .58 ? [246, 150, 48] : [228, 86, 44]]
    }
  },
  train(w, h, t, loud) {
    const pace = 1 + loud * .5, hill = (x, s, a, f) => a * h + h * .1 * Math.sin((x + t * s) * f) + h * .05 * Math.sin((x + t * s) * f * 2.3 + 1), rail = h * .9, top = h * .52, bob = Math.abs(Math.sin(t * 4)) > .93 ? 1 : 0, long = w * .44, gap = 2
    return (x, y) => {
      if (y > rail) { const s = y - rail; return s < 1.2 ? [.9, [96, 98, 110]] : [frac((x + t * 34 * pace) / 7) < .45 && s < 4 ? .75 : .1, [150, 120, 96]] }
      const yy = y - bob, q = x + w * .2, car = ((q % (long + gap)) + long + gap) % (long + gap)
      if (yy > top && yy < h * .84 && car < long && !(yy < top + 2 && (car < 2 || car > long - 2))) {
        const k = (yy - top) / (h * .32), win = car % (long / 4), inn = k > .2 && k < .56 && win > 2 && win < long / 4 - 1
        return inn ? [.85, mix([255, 214, 130], [255, 236, 190], .5 + .5 * Math.sin((x + t * 20) * .3))] : k > .66 && k < .76 ? [1, [255, 248, 236]] : [.88 - k * .2, [204, 78, 62]]
      }
      if (y >= h * .84) { const m = (car % (long / 2)) - long / 4, d = Math.min(Math.hypot(Math.abs(m) - 4, y - h * .87)); return d < 2.4 ? [.95, d < 1 ? [170, 172, 184] : [54, 56, 66]] : [.05, [120, 120, 120]] }
      const n = hill(x, 9 * pace, .44, .09), f = hill(x, 3 * pace, .32, .055), sun = Math.hypot(x - w * .72, y - h * .2) - h * .1
      return y > n ? [.62, [120, 160, 104]] : y > f ? [.42, [150, 184, 176]] : sun < 0 ? [.9, [244, 176, 88]] : [.07, [150, 180, 206]]
    }
  },
  bowls(w, h, t, loud) {
    const cx = w * .5, cy = h * .56, rx = w * .2, ry = h * .075, deep = h * .29, k = frac(t / 5), hit = Math.exp(-k * 3.2), gold = [214, 158, 62], dark = [146, 92, 36], tone = [120, 104, 190], arm = k > .9 ? (k - .9) * 10 : Math.max(0, 1 - k * 9)
    return (x, y) => {
      const dx = (x - cx) / (rx + .5 * hit * Math.sin(t * 34)), up = (y - cy) / ry, rim = Math.hypot(dx, up)
      if (Math.abs(rim - 1) < .17) return [1, up > 0 ? [240, 196, 104] : gold]
      if (rim < 1) return [.55 + .2 * -up, dark]
      const v = (y - cy) / deep; if (v > 0 && v < 1 && Math.abs(dx) < Math.sqrt(1 - v * v * .82)) { const s = dx * .8 + v * .4; return [clamp(.95 - .4 * Math.abs(s + .35)), mix(gold, s < -.2 && s > -.55 ? [255, 226, 160] : dark, clamp(Math.abs(s)))] }
      if (y > cy + deep * .98 && y < cy + deep * 1.24 && Math.abs(x - cx) < rx * (.82 - (y - cy - deep) / deep * .3)) return [.8, [176, 74, 84]]
      const sx = cx + rx * 1.06 + (1 - arm) * w * .09, sy = cy - h * .02 - (1 - arm) * h * .1, u = ((x - sx) * .8 - (y - sy) * .6), q = (x - sx) * .6 + (y - sy) * .8
      if (u > 0 && u < h * .42 && Math.abs(q) < (u < h * .13 ? 2.1 : .95)) return [.95, u < h * .13 ? [176, 74, 84] : [160, 112, 72]]
      const d = Math.hypot((x - cx) / 1.25, y - cy); let v1 = 0; for (const o of [0, .12, .24, .36]) { const r = (k - o) * w * .62; if (r > 0) v1 = Math.max(v1, bell((d - r - rx * .5) / 1.3) * Math.max(0, 1 - (k - o) * 1.5) * (1 - o)) }
      return [clamp(.05 + v1 * (.45 + loud * .5)), tone]
    }
  },
  soft(w, h, t, loud) {
    const ink = [96, 98, 108], cool = [120, 132, 168], a = Math.floor(t * 7), k = smooth(0, 1, frac(t * 7)), cx = (w - 1) / 2, cy = (h - 1) / 2
    return (x, y) => { const n = hash(x + a * 17, y + a * 5) * (1 - k) + hash(x + a * 17 + 17, y + a * 5 + 5) * k, far = Math.hypot((x - cx) / cx, (y - cy) / cy), swell = .5 + .5 * Math.sin(far * 5 - t * 1.3); return [clamp((n ** 2.1 * (.6 + loud * .8) + swell * .1) * (1.12 - far * .6), .04), mix(ink, cool, n)] }
  },
  deep(w, h, t, loud) {
    const cx = (w - 1) / 2, cy = h * .52, core = h * (.19 + .025 * Math.sin(t * .9)), hot = [232, 128, 92], cold = [112, 92, 178]
    return (x, y) => {
      const dx = x - cx, dy = y - cy, r = Math.hypot(dx, dy), k = r / (w * .56)
      if (r < core) { const z = Math.sqrt(1 - (r / core) ** 2), lit = clamp(.35 + .75 * (z * .55 - dx / core * .38 - dy / core * .5)); return [clamp(lit + .08 * Math.sin(dy * 1.4 + t * 1.2)), mix(cold, hot, lit)] }
      const wave = .5 + .5 * Math.sin((r - core) * (.62 - k * .16) - t * 2.1 + .35 * Math.sin(Math.atan2(dy, dx) * 3 + t * .5))
      return [clamp(wave ** 2.4 * (1 - k) ** 1.15 * (.55 + loud * .85), .04), mix(hot, cold, clamp(k * 1.7))]
    }
  }
}
const quiet = matchMedia('(prefers-reduced-motion: reduce)')
let raf = 0, last = 0, level = () => .5
function draw(c, t) {
  const g = c.getContext('2d'), big = c.dataset.big, dpr = Math.min(3, devicePixelRatio || 1), W = c.clientWidth, H = c.clientHeight, step = big ? 2.7 : 1.9
  if (!W) return
  if (c.width !== Math.round(W * dpr)) { c.width = Math.round(W * dpr); c.height = Math.round(H * dpr) }
  const w = Math.floor(W / step), h = Math.floor(H / step), f = SCENE[c.dataset.wx](w, h, t, level()), ox = (W - w * step) / 2 + step / 2, oy = (H - h * step) / 2 + step / 2
  g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H)
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const [v, [r, a, b]] = f(x, y), s = step * (.24 + .24 * v)
    g.fillStyle = `rgba(${r | 0},${a | 0},${b | 0},${(.16 + .84 * v).toFixed(2)})`
    g.beginPath(); g.arc(ox + x * step, oy + y * step, s, 0, 6.3); g.fill()
  }
}
function frame(now) {
  const l = document.querySelectorAll('canvas[data-wx]'); raf = 0
  if (!l.length) return
  if (now - last > 30) { last = now; for (const c of l) { const on = c.dataset.big || c.closest('button')?.matches('[aria-pressed=true],:hover'); if (on || !c.dataset.lit) { draw(c, now / 1000 + 40); c.dataset.lit = 1 } } }
  if (!quiet.matches) raf = requestAnimationFrame(frame)
}
/** Starts the pictures that are on the page, and ends by itself when none is left. */
export const weather = loud => { level = loud; if (!raf) raf = requestAnimationFrame(frame) }
