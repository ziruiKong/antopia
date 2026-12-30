// The sheet beside the first steps: one strict grid of points, on which the program types what it is about to do and an ant walks.
// No point ever leaves its place. The ant is worked out anew for each frame, legs and all, and only decides how large each point is.
// It goes where the pointer is, by itself otherwise; the characters it has walked over stay lit for a while, as a trail does.
const FONT = '000000000000005F00000007000700147F147F14242A7F2A12231308646236495620500008070300001C2241000041221C002A1C7F1C2A08083E080800807030000808080808000060600020100804023E5149453E00427F40007249494946' +
  '2141494D331814127F1027454545393C4A49493141211109073649494936464949291E0000140000004034000000081422411414141414004122140802015909063E415D594E7C1211127C7F494949363E414141227F4141413E7F49494941' +
  '7F090909013E414151737F0808087F00417F41002040413F017F081422417F404040407F021C027F7F0408107F3E4141413E7F090909063E4151215E7F09192946264949493203017F01033F4040403F1F2040201F3F4038403F6314081463' +
  '03047804036159494D43007F4141410204081020004141417F04020102044040404040000307080020545478407F284444383844444428384444287F385454541800087E090218A4A49C787F0804047800447D40002040403D007F10284400' +
  '00417F40007C047804787C080404783844444438FC1824241818242418FC7C08040408485454542404043F44243C4040207C1C2040201C3C4030403C44281028444C9090907C4464544C440008364100000077000000413608000201020402'
const glyph = c => { const i = (c.charCodeAt(0) - 32) * 10; return i < 0 || i >= FONT.length ? null : [0, 1, 2, 3, 4].map(k => parseInt(FONT.substr(i + k * 2, 2), 16)) }


const { cos, sin, hypot, min, max, floor, ceil, sqrt, abs, exp, atan2, PI } = Math
const HIP = [[.24, .09], [.13, .1], [.02, .09]], FOOT = [[.76, .66], [.02, .9], [-.7, .84]], BEND = [.13, .1, .15], STEP = .4
const smooth = u => u * u * (3 - 2 * u), turnTo = a => atan2(sin(a), cos(a))
export function sheet(el) {
  const c = el.getContext('2d'), back = document.createElement('canvas'), b = back.getContext('2d'), still = matchMedia('(prefers-reduced-motion:reduce)').matches
  let lines = [], raf = 0, cols = 0, rows = 0, k = 5, w = 0, h = 0, s = 40, ratio = 1, dark = [], halo = [], trail = [], marks = [], typed = 0, then = 0, night = false
  const ant = { x: 0, y: 0, a: -.7, tail: -.7, v: 0, phase: 0, feet: null, from: [], goal: null, rest: 0 }, mouse = { x: 0, y: 0, on: false }, waves = []
  const place = (x, y, a = ant.a) => [ant.x + (x * cos(a) - y * sin(a)) * s, ant.y + (x * sin(a) + y * cos(a)) * s]
  const legs = [0, 1, 2].flatMap(i => [1, -1].map(q => ({ i, q, group: (i + (q > 0 ? 0 : 1)) % 2 })))

  function size() {
    const r = el.getBoundingClientRect(), was = [cols, rows]
    if (!r.width) return
    ratio = min(2, devicePixelRatio || 1); w = r.width; h = r.height
    for (const x of [el, back]) { x.width = w * ratio; x.height = h * ratio }
    c.setTransform(ratio, 0, 0, ratio, 0, 0); b.setTransform(ratio, 0, 0, ratio, 0, 0)
    k = w > 900 ? 4.8 : 4.2; cols = floor(w / k); rows = floor(h / k); s = min(w * .15, h * .135) / k
    dark = new Float32Array(cols * rows); halo = new Uint8Array(cols * rows); trail = new Float32Array(cols * rows)
    ant.x = was[0] ? ant.x / was[0] * cols : cols * .5; ant.y = was[1] ? ant.y / was[1] * rows : rows * .56; ant.feet = null
    type(true)
  }
  /** Sets the text into the grid that is twice as fine as the ant's. */
  let spots = [], done = 0
  function type(again) {
    night = document.documentElement.dataset.theme === 'dark' || document.documentElement.dataset.theme === 'auto' && matchMedia('(prefers-color-scheme:dark)').matches
    const wide = floor((cols * 2 - 20) / 6), all = floor((rows * 2 - 14) / 12), top = floor((rows * 2 - all * 12) / 2) + 2
    spots = []
    for (let i = 0; i < min(all, lines.length); i++) for (let n = 0; n < min(wide, lines[i].length); n++) if (lines[i][n] !== ' ') spots.push([lines[i][n], 10 + n * 6, top + i * 12, lines[i][0] === '>'])
    marks = []; done = 0; b.clearRect(0, 0, w, h)
    if (!again) typed = 0
    set()
  }
  function set() {
    const f = k / 2, until = still ? spots.length : min(spots.length, floor(typed))
    for (const hot of [false, true]) {
      b.fillStyle = hot ? '#3f74ea' : night ? '#4a4f5c' : '#b3b9c6'; b.beginPath()
      for (let i = done; i < until; i++) {
        const [ch, x0, y0, on] = spots[i]
        if (on !== hot) continue
        glyph(ch)?.forEach((bits, gx) => { for (let gy = 0; gy < 8; gy++) if (bits >> gy & 1) { const x = x0 + gx, y = y0 + gy; if ((y >> 1) >= rows || (x >> 1) >= cols) continue; marks.push(x, y, (y >> 1) * cols + (x >> 1), on ? 1 : 0); b.moveTo((x + .5) * f + f * .43, (y + .5) * f); b.arc((x + .5) * f, (y + .5) * f, f * (on ? .5 : .42), 0, 6.2832) } })
      }
      b.fill()
    }
    done = until
  }
  // ---- the ant
  function walk(dt, t) {
    const m = s * 1.05
    if (mouse.on) ant.goal = [mouse.x, mouse.y]
    else if (!ant.goal || hypot(ant.goal[0] - ant.x, ant.goal[1] - ant.y) < s * .7) { if (t > ant.rest) { if (ant.goal) ant.rest = t + 500 + Math.random() * 1400; ant.goal = ant.goal && t < ant.rest ? null : [m + Math.random() * (cols - 2 * m), m + Math.random() * (rows - 2 * m)] } }
    let far = 0, off = 0
    if (ant.goal) { const [hx, hy] = place(.75, 0), dx = ant.goal[0] - hx, dy = ant.goal[1] - hy; far = hypot(dx, dy) / s; off = turnTo(atan2(ant.goal[1] - ant.y, ant.goal[0] - ant.x) - ant.a) }
    const want = far > .16 ? min(1.5, .35 + far * .55) * max(0, cos(off)) ** 2 : 0
    ant.v += (want - ant.v) * min(1, dt * 5)
    const spin = far > .16 ? max(-2.6, min(2.6, off * 3)) * dt : 0
    ant.a += spin; ant.tail += turnTo(ant.a - ant.tail) * min(1, dt * 4)
    ant.x += cos(ant.a) * ant.v * s * dt; ant.y += sin(ant.a) * ant.v * s * dt
    ant.x = max(s * .5, min(cols - s * .5, ant.x)); ant.y = max(s * .5, min(rows - s * .5, ant.y))
    const rest = legs.map(l => place(FOOT[l.i][0], FOOT[l.i][1] * l.q))
    ant.feet ||= rest.map(p => [...p]); if (!ant.from.length) ant.from = ant.feet.map(p => [...p])
    // three legs stand while the other three step
    const half = floor(ant.phase * 2) % 2, u0 = ant.phase * 2 % 1, gone = (ant.v * dt + abs(spin) * .55) / (2 * STEP)
    ant.phase += max(gone, u0 > .03 ? dt * .9 : 0)
    const now = floor(ant.phase * 2) % 2, u = ant.phase * 2 % 1
    if (now !== half) legs.forEach((l, i) => { if (l.group === now) ant.from[i] = [...ant.feet[i]] })
    legs.forEach((l, i) => {
      if (l.group !== now) return
      const lead = min(STEP / 2, ant.v * .2) * s, e = smooth(min(1, u * 1.15)), tx = rest[i][0] + cos(ant.a) * lead, ty = rest[i][1] + sin(ant.a) * lead
      ant.feet[i] = [ant.from[i][0] + (tx - ant.from[i][0]) * e, ant.from[i][1] + (ty - ant.from[i][1]) * e]
    })
  }
  function limb(ax, ay, bx, by, r0, r1) {
    r0 = max(.72, r0); r1 = max(.66, r1)
    const r = max(r0, r1) + 1, vx = bx - ax, vy = by - ay, l = vx * vx + vy * vy || 1
    for (let y = max(0, floor(min(ay, by) - r)); y <= min(rows - 1, ceil(max(ay, by) + r)); y++) for (let x = max(0, floor(min(ax, bx) - r)); x <= min(cols - 1, ceil(max(ax, bx) + r)); x++) {
      const q = max(0, min(1, ((x - ax) * vx + (y - ay) * vy) / l)), g = hypot(x - ax - vx * q, y - ay - vy * q) / (r0 + (r1 - r0) * q)
      if (g < 1) { const i = y * cols + x; dark[i] = max(dark[i], .84 - .3 * (1 - g)) }
    }
  }
  function lump(cx, cy, ra, rb, a, rings) {
    const r = ra + 1, co = cos(a), si = sin(a), lx = co * -.5 + si * -.55, ly = si * .5 - co * .55
    for (let y = max(0, floor(cy - r)); y <= min(rows - 1, ceil(cy + r)); y++) for (let x = max(0, floor(cx - r)); x <= min(cols - 1, ceil(cx + r)); x++) {
      const X = x - cx, Y = y - cy, p = (X * co + Y * si) / ra, q = (Y * co - X * si) / rb, d = p * p + q * q
      if (d >= 1) continue
      const lit = max(0, p * lx + q * ly + sqrt(1 - d) * .67), ring = rings && abs((p + 1.02 + .16 * q * q) * 2.6 % 1 - .5) > .42 ? .32 : 0
      dark[y * cols + x] = max(.03, min(1, 1.06 - .98 * lit ** 1.25 + ring))
    }
  }
  function shape(t) {
    dark.fill(0)
    legs.forEach((l, i) => {
      const [hx, hy] = place(HIP[l.i][0], HIP[l.i][1] * l.q), [fx, fy] = ant.feet[i], dx = fx - hx, dy = fy - hy, n = hypot(dx, dy) || 1, [sx, sy] = [cos(ant.a) * (l.i === 1 ? 1 : 0) - sin(ant.a) * l.q * (l.i === 1 ? 0 : 1), sin(ant.a) * (l.i === 1 ? 1 : 0) + cos(ant.a) * l.q * (l.i === 1 ? 0 : 1)]
      const g = (-dy * sx + dx * sy) < 0 ? -1 : 1, px = -dy / n * g * BEND[l.i] * s, py = dx / n * g * BEND[l.i] * s, up = l.group === floor(ant.phase * 2) % 2 ? 1 + .5 * sin(ant.phase * 2 % 1 * PI) : 1
      const K = [hx + dx * .42 + px * up, hy + dy * .42 + py * up], A = [hx + dx * .8 + px * .45 * up, hy + dy * .8 + py * .45 * up]
      limb(hx, hy, ...K, .036 * s, .032 * s); limb(...K, ...A, .032 * s, .022 * s); limb(...A, fx, fy, .022 * s, .017 * s)
    })
    const near = mouse.on ? .5 : 1
    for (const q of [1, -1]) { const w1 = sin(t / 230 + q) * .035 * near, w2 = sin(t / 170 + q * 2) * .085 * near, e = place(.8 + w1, .27 * q), p = place(1.14, .2 * q + w2 * 1.4); limb(...place(.62, .07 * q), ...e, .018 * s, .02 * s); limb(...e, ...p, .02 * s, .024 * s); limb(...place(.66, .06 * q), ...place(.785, (.055 + abs(sin(t / 900)) * .02) * q), .028 * s, .024 * s) }
    const g = place(-.16, 0), tail = [g[0] - cos(ant.tail) * .44 * s, g[1] - sin(ant.tail) * .44 * s], puff = 1 + sin(t / 620) * .018
    lump(...tail, .41 * s * puff, .285 * s * puff, ant.tail, 1); lump(...place(-.135, 0), .062 * s, .062 * s, ant.a); lump(...place(.06, 0), .17 * s, .098 * s, ant.a); lump(...place(.245, 0), .135 * s, .118 * s, ant.a); lump(...place(.52, 0), .17 * s, .165 * s, ant.a)
    for (const q of [1, -1]) { const [x, y] = place(.56, .125 * q); lumpEye(x, y) }
  }
  function lumpEye(cx, cy) { const r = max(1, .042 * s); for (let y = max(0, floor(cy - r)); y <= min(rows - 1, cy + r); y++) for (let x = max(0, floor(cx - r)); x <= min(cols - 1, cx + r); x++) if (hypot(x - cx, y - cy) < r) dark[y * cols + x] = 1 }
  // ---- a frame
  function frame(t) {
    const dt = min(.05, (t - then) / 1000 || 0); then = t
    if (!cols) { raf = requestAnimationFrame(frame); return }
    if (!still) { typed += dt * (typed < 24 ? 26 : 620); set() }
    walk(still ? 0 : dt, t); shape(t)
    const fade = exp(-dt / 3.2)
    halo.fill(0)
    for (let y = 2; y < rows - 2; y++) for (let x = 2; x < cols - 2; x++) { const i = y * cols + x; trail[i] *= fade; if (dark[i] > .02) { trail[i] = 1; for (let j = -2; j < 3; j++) for (let n = -2; n < 3; n++) halo[i + j * cols + n] = 1 } }
    c.clearRect(0, 0, w, h); c.drawImage(back, 0, 0, w, h)
    for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) if (halo[y * cols + x]) { let e = x; while (e < cols && halo[y * cols + e]) e++; c.clearRect(x * k, y * k, (e - x) * k, k + .5); x = e }
    // the trail, the light around the pointer, and the rings of a click
    for (let i = waves.length - 1; i >= 0; i--) if ((waves[i][2] += dt * 85) > cols + rows) waves.splice(i, 1)
    const f = k / 2, level = [[], [], []]
    for (let i = 0; i < marks.length; i += 4) {
      const at = marks[i + 2]
      if (halo[at]) continue
      let v = trail[at]
      const x = marks[i] / 2, y = marks[i + 1] / 2
      if (mouse.on) v = max(v, 1.25 - hypot(x - mouse.x, y - mouse.y) / 13)
      for (const o of waves) v = max(v, 1 - abs(hypot(x - o[0], y - o[1]) - o[2]) / 5)
      if (v > .08) level[v > .62 ? 2 : v > .3 ? 1 : 0].push(x, y)
    }
    level.forEach((l, n) => { c.globalAlpha = [.35, .7, 1][n]; c.fillStyle = '#3f74ea'; c.beginPath(); for (let i = 0; i < l.length; i += 2) { const x = (l[i] * 2 + .5) * f, y = (l[i + 1] * 2 + .5) * f, r = f * [.44, .5, .58][n]; c.moveTo(x + r, y); c.arc(x, y, r, 0, 6.2832) } c.fill() })
    c.globalAlpha = 1; c.fillStyle = night ? '#eceef3' : '#15161a'; c.beginPath()
    for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) { const d = dark[y * cols + x]; if (d > .02) { const r = k * .47 * sqrt(d); c.moveTo((x + .5) * k + r, (y + .5) * k); c.arc((x + .5) * k, (y + .5) * k, r, 0, 6.2832) } }
    c.fill()
    // the cursor behind the last character typed
    const last = spots[max(0, done - 1)]
    if (last && (done < spots.length || t % 1000 < 560)) { c.fillStyle = '#3f74ea'; c.beginPath(); for (let y = 0; y < 7; y++) for (let x = 0; x < 5; x++) { const X = (last[1] + 7 + x + .5) * f, Y = (last[2] + y + .5) * f; if (!halo[((last[2] + y) >> 1) * cols + ((last[1] + 7 + x) >> 1)]) { c.moveTo(X + f * .5, Y); c.arc(X, Y, f * .5, 0, 6.2832) } } c.fill() }
    if (!still) raf = requestAnimationFrame(frame)
  }
  const at = e => { const r = el.getBoundingClientRect(); mouse.x = (e.clientX - r.left) / k; mouse.y = (e.clientY - r.top) / k; mouse.on = true }
  el.onpointermove = at; el.onpointerdown = e => { at(e); waves.push([mouse.x, mouse.y, 0]) }; el.onpointerleave = () => { mouse.on = false; ant.goal = null; ant.rest = 0 }
  size(); addEventListener('resize', size); raf = requestAnimationFrame(frame)
  return {
    say(l) { if (l.join('\n') === lines.join('\n')) return; lines = l; type(); if (still) { cancelAnimationFrame(raf); raf = requestAnimationFrame(frame) } },
    stop() { cancelAnimationFrame(raf); removeEventListener('resize', size) },
  }
}
