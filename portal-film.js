// Small films printed in fine points. Each one is drawn as an ordinary picture, one pixel a point, then every pixel is printed as a dot of its strength.
// The films measure in units of 4 px (U); points stand P px apart. A picture with data-big is the same film, enlarged to its height.
const INK = '#2f2b24', calm = matchMedia('(prefers-reduced-motion:reduce)').matches
const k01 = x => Math.max(0, Math.min(1, x)), S = (a, b, x) => { x = k01((x - a) / (b - a)); return x * x * (3 - 2 * x) }, mix = (a, b, k) => a + (b - a) * k, TAU = Math.PI * 2
const out = (a, b, x) => 1 - (1 - k01((x - a) / (b - a))) ** 3

// ---- the agents' marks, as black shapes
const MARK = {}
const load = n => new Promise(done => {
  const i = new Image(); i.onerror = done; i.src = `logos/${n}.svg`
  i.onload = () => {
    const c = document.createElement('canvas'), x = c.getContext('2d', { willReadFrequently: true }); c.width = c.height = 96; x.drawImage(i, 0, 0, 96, 96)
    const d = x.getImageData(0, 0, 96, 96), p = d.data; for (let k = 0; k < p.length; k += 4) { if (Math.min(p[k], p[k + 1], p[k + 2]) > 232) p[k + 3] = 0; p[k] = p[k + 1] = p[k + 2] = 0 }
    x.putImageData(d, 0, 0); MARK[n] = c; done()
  }
})
const kit = g => {
  const o = {
    ink: (a = 1) => { g.globalAlpha = a; g.fillStyle = g.strokeStyle = '#000' }, red: (a = 1) => { g.globalAlpha = a; g.fillStyle = g.strokeStyle = '#f00' },
    box: (x, y, w, h, r = 2, fill) => { g.beginPath(); g.roundRect(x, y, Math.max(0, w), Math.max(0, h), r); fill ? g.fill() : g.stroke() },
    clear: (x, y, w, h, r = 2) => { g.save(); g.globalAlpha = 1; g.globalCompositeOperation = 'destination-out'; g.beginPath(); g.roundRect(x, y, w, h, r); g.fill(); g.restore() },
    bar: (x, y, w, h = 1.6) => { if (w > .2) g.fillRect(x, y, w, h) },
    dot: (x, y, r) => { g.beginPath(); g.arc(x, y, Math.max(0, r), 0, TAU); g.fill() }, ring: (x, y, r) => { g.beginPath(); g.arc(x, y, Math.max(0, r), 0, TAU); g.stroke() },
    mark: (n, x, y, s, a = 1) => { if (!MARK[n]) return; g.globalAlpha = a; g.drawImage(MARK[n], x - s / 2, y - s / 2, s, s) },
    tick: (x, y, s, k = 1) => { const a = [[-.5, 0], [-.12, .38], [.55, -.42]]; g.beginPath(); g.moveTo(x + a[0][0] * s, y + a[0][1] * s); const m = Math.min(1, k * 3), n = k01(k * 1.5 - .5); g.lineTo(x + mix(a[0][0], a[1][0], m) * s, y + mix(a[0][1], a[1][1], m) * s); if (n) g.lineTo(x + mix(a[1][0], a[2][0], n) * s, y + mix(a[1][1], a[2][1], n) * s); g.stroke() },
    hand: (x, y, s = 1) => { g.beginPath(); for (const [a, b] of [[0, 0], [0, 9], [2.2, 7], [3.8, 10.6], [5.4, 9.9], [3.9, 6.4], [6.8, 6.2]]) g.lineTo(x + a * s, y + b * s); g.closePath(); g.fill() },
    curve: (x0, y0, x1, y1, from = 0, to = 1) => { g.beginPath(); for (let i = 0; i <= 24; i++) { const k = mix(from, to, i / 24), [x, y] = o.on(x0, y0, x1, y1, k); i ? g.lineTo(x, y) : g.moveTo(x, y) } g.stroke() },
    on: (x0, y0, x1, y1, k) => [mix(x0, x1, k), mix(y0, y1, S(.12, .88, k))],
  }
  return o
}
/** Lines of a file, written up to share k of their length. Every line: [indent, length]. */
const CODE = [[0, .62], [.1, .78], [.1, .5], [.2, .66], [.2, .36], [.1, .58], [0, .3], [0, .7], [.1, .46]]

const FILM = {
  // a sentence is typed and sent; it becomes three sheets, and each goes to an agent that starts writing in its own copy
  split: { long: 9, draw(g, t, w, h, o) {
    const gone = 1 - S(8.3, 8.9, t), bw = Math.round(w * .28), bh = 27, y0 = Math.round((h - bh) / 2) + .5, x1 = bw + 3, lx = w * .55, rows = [.17, .5, .83].map(k => Math.round(h * k)), names = ['claude', 'codex', 'deepseek']
    o.ink(.95); o.box(2.5, y0, bw, bh, 4); const typed = t < 8.3 ? t : 0, c = [.78, .9, .52].map((l, i) => k01((typed - .2 - i * .5) / .5) * l * (bw - 10)); c.forEach((l, i) => o.bar(7, y0 + 5 + i * 4.4, l))
    if (t < 2 && t % .5 < .3) { const i = Math.min(2, Math.max(0, Math.floor((t - .2) / .5))); o.bar(8 + c[i], y0 + 4 + i * 4.4, 1.2, 3.6) }
    const press = S(1.8, 1.95, t) - S(2, 2.3, t); t > 1.7 && t < 2.6 ? o.red() : o.ink(); o.dot(bw - 3, y0 + bh - 6, 3.1 - press)
    rows.forEach((y, i) => {
      const a = 2.1 + i * .55, k = S(a, a + 1.15, t), work = k01((t - a - 1.3) / (2.9 + i * .3)), x2 = lx + 11, W = w - 3 - x2
      o.ink(.3); o.curve(x1, h / 2, lx - 9, y); o.ink(.85 * gone); if (k > 0) o.curve(x1, h / 2, lx - 9, y, Math.max(0, k - .4) * (k < 1 ? 1 : 0), k)
      o.mark(names[i], lx, y, 14 + 2.4 * Math.exp(-(((t - a - 1.2) / .16) ** 2)), mix(.42, 1, k * gone))
      if (k > 0 && k < 1) { const [x, yy] = o.on(x1, h / 2, lx - 9, y, k); o.clear(x - 6, yy - 5, 12, 10); o.red(); o.box(x - 5, yy - 4, 10, 8, 1.5); o.bar(x - 3, yy - 2, 6, 1.2); o.bar(x - 3, yy + .8, 4, 1.2) }
      if (k === 1) {
        o.ink(.5 * gone); o.box(Math.round(x2) + .5, y - 6.5, Math.round(W * out(a + 1.15, a + 1.6, t)) - 1, 13, 2.5); o.ink(gone)
        const n = 3, f = work * n; for (let j = 0; j < n; j++) { const l = CODE[(i * 3 + j) % 9], q = k01(f - j); o.bar(x2 + 4 + l[0] * W * .5, y - 4 + j * 3.4, q * l[1] * (W - 9), 1.7); if (q > 0 && q < 1) { o.red(gone); o.bar(x2 + 5 + l[0] * W * .5 + q * l[1] * (W - 9), y - 4.6 + j * 3.4, 1.3, 2.9); o.ink(gone) } }
      }
    })
  } },
  // three messages about one shared thing, the red word: a question, an answer, a nod
  talk: { long: 9.5, draw(g, t, w, h, o) {
    const fade = 1 - S(8.8, 9.4, t), rows = [9.5, 27.5, 45.5].map(y => Math.round(y * h / 55) + .5), L = 9, R = w - 9, msg = [[0, .3, .60, [[0, .46], [.5, .26, 1], [.8, .2]], [[0, .7]]], [1, 2.7, .66, [[0, .2], [.24, .26, 1], [.54, .42]], [[0, .52]]], [0, 5.4, .30, null, null]]
    msg.forEach(([side, a, size, l1, l2], i) => {
      const y = rows[i], on = S(a, a + .3, t) * fade, open = out(a + 1, a + 1.45, t), full = Math.round(w * size), bw = mix(17, full, open), bh = 14, x = side ? R - 11 - bw : L + 11, who = side ? 'deepseek' : 'claude'; if (!on) return
      o.mark(who, side ? R : L, y, 13 * (.7 + .3 * out(a, a + .35, t)), on); o.ink(on); o.box(Math.round(x) + .5, y - bh / 2, Math.round(bw), bh, 5)
      if (open < .3) for (let d = 0; d < 3; d++) o.dot(x + 5 + d * 3.8, y - 1.3 * Math.max(0, Math.sin((t - a) * 9 - d * .9)), 1.25)
      else if (l1) { const s = k01((t - a - 1.3) / 1), W = full - 10, X = side ? R - 11 - full + 5 : x + 5; [[l1, -3.6, 0], [l2, 1.4, .5]].forEach(([ln, dy, wait]) => { for (const [p, l, red] of ln) { const q = k01((k01((s - wait) * 2) - p) / l); red ? o.red(on) : o.ink(on); o.bar(X + p * W, y + dy, q * l * W, 2.1) } }) }
      else { o.red(on); g.lineWidth = 1.7; o.tick(x + 9.5, y, 7, S(a + 1.2, a + 1.7, t)); g.lineWidth = 1; o.ink(on); o.bar(x + 18, y - 1, S(a + 1.4, a + 1.9, t) * (full - 24), 2.1) }
    })
  } },
  // four at work; one stops with a question, a hand answers it, and it goes on. The others never stopped
  ask: { long: 9, draw(g, t, w, h, o) {
    const names = ['claude', 'gemini', 'codex', 'deepseek'], fade = 1 - S(8.4, 8.9, t), x0 = 15, W = w - x0 - 4, stop = 1.7, go = 5.1
    names.forEach((n, i) => {
      const y = Math.round(h * (.12 + i * .253)), me = i === 1, p = me ? (t < stop ? t * .2 : t < go ? stop * .2 : Math.min(1, stop * .2 + (t - go) * .26)) : k01((t + i * .35) * [.135, 0, .121, .13][i]), wait = me && t > stop && t < go
      o.mark(n, 6, y, 10.5, .4 + .6 * fade); o.ink(.3); o.bar(x0, y - .6, W, 1.2); o.ink(fade); g.beginPath(); g.roundRect(x0, y - 2.4, Math.max(1, p * W), 4.8, 2.4); g.save(); g.clip(); for (let k = -1; k < W / 5; k++) { g.globalAlpha = fade * (wait ? .55 : .62 + .38 * Math.sin(k * 1.1 - (wait ? 0 : t * 5))); g.fillRect(x0 + k * 5, y - 2.4, 5, 4.8) } g.restore()
      if (p >= 1) { o.ink(fade); o.clear(x0 + W - 8, y - 5, 10, 10, 5); g.lineWidth = 1.5; o.tick(x0 + W - 3, y, 6); g.lineWidth = 1 } if (wait) { o.red(); o.dot(x0 + p * W, y, 2.8 + .7 * Math.sin(t * 6)) }
    })
    const pop = out(stop + .3, stop + .75, t) * (1 - S(go - .3, go, t)); if (pop > .02) {
      const bw = Math.round((w - 30) * mix(.7, 1, pop)), bh = Math.round(27 * mix(.6, 1, pop)), x = Math.round(w * .57 - bw / 2) + .5, y = Math.min(Math.round(h * .375 + 5), Math.floor(h - 30)) + .5; o.clear(x - 2, y - 2, bw + 4, bh + 4, 5); o.red(pop); o.box(x, y, bw, bh, 4)
      if (pop > .8) { o.ink(); const s = k01((t - stop - .8) / .7); o.bar(x + 5, y + 5, k01(s * 2) * (bw - 15), 2); o.bar(x + 5, y + 9.4, k01(s * 2 - 1) * (bw - 26), 2)
        const half = (bw - 13) / 2, hit = t > 4.35 && t < 4.6; o.ink(hit ? .55 : 1); o.box(x + 5, y + 15.5, half, 8, 2.5, true); o.clear(x + 5 + half * .28, y + 18.6, half * .44, 1.8, 0); o.ink(.8); o.box(x + 8.5 + half, y + 15.5, half - 1, 8, 2.5); o.bar(x + 8 + half * 1.28, y + 18.6, half * .44, 1.8)
        const m = S(3, 4.2, t), X = mix(w + 4, x + 5 + half * .62, m), Y = mix(h + 2, y + 18, m) + (hit ? .8 : 0); if (m > 0) { g.save(); g.globalCompositeOperation = 'destination-out'; g.globalAlpha = 1; o.hand(X - .9, Y - 1.5, .98); g.restore(); o.ink(); o.hand(X, Y, .72) } }
    }
  } },
  // another platform's agent reads the file through a lens, stops at the wrong line, has it written again, and the tests pass one by one
  check: { long: 9.5, draw(g, t, w, h, o) {
    const fade = 1 - S(8.9, 9.4, t), dw = Math.round(w * .62), n = 9, step = (h - 9) / n, bad = 5, X = 8, W = dw - 12, y = i => 5.6 + i * step, fix = k01((t - 4.1) / .8)
    o.ink(.6); o.box(2.5, 1.5, dw, h - 3, 3)
    const text = (grow = 1.8) => CODE.forEach(([a, l], i) => { const wrong = i === bad && t > 3 && t < 4.1; wrong ? o.red() : o.ink(.9); const long = i === bad ? (t < 3.7 ? l * .8 : t < 4.1 ? l * .8 * (1 - S(3.7, 4.05, t)) : l * 1.15 * fix) : l; o.bar(X + a * W, y(i), long * W, grow); if (i === bad && fix > 0 && fix < 1) { o.red(); o.bar(X + a * W + long * W + 1, y(i) - .8, 1.4, 3.4) } })
    text()
    const at = t < 3 ? mix(-1, bad, S(.2, 2.7, t)) : t < 5 ? bad : mix(bad, n + .4, S(5, 6.1, t)), lx = X + W * .5 + 5 * Math.sin(t * 1.5) * (t > 3 && t < 5 ? .2 : 1), ly = y(at) + 1, r = 8.6
    if (at > -.9 && t < 6.1) { o.clear(lx - r, ly - r, r * 2, r * 2, r); g.save(); g.beginPath(); g.arc(lx, ly, r, 0, TAU); g.clip(); g.translate(lx, ly); g.scale(1.75, 1.75); g.translate(-lx, -ly); text(1.9); g.restore(); t > 3 && t < 4.1 ? o.red() : o.ink(); g.lineWidth = 1.6; o.ring(lx, ly, r); g.lineWidth = 2.6; g.beginPath(); g.moveTo(lx + r * .72, ly + r * .72); g.lineTo(lx + r * 1.3, ly + r * 1.3); g.stroke(); g.lineWidth = 1 }
    const cx = dw + (w - dw) / 2 + 1; o.mark('gemini', cx, 10, 15 + (t < 6.1 ? .8 * Math.sin(t * 4) : 0), 1)
    for (let i = 0; i < 4; i++) { const yy = 23.5 + i * (h - 29) / 3.2, k = S(6.2 + i * .42, 6.5 + i * .42, t) * fade, x = dw + 9.5; o.ink(.55); o.ring(x, yy, 3); o.bar(x + 6.5, yy - .9, w - x - 9, 1.8); if (k) { o.ink(k); o.dot(x, yy, 3.4 * k); o.bar(x + 6.5, yy - .9, (w - x - 9) * k, 1.8) } }
  } },
  // ---- the news
  // the installer lands, a window opens out of it, and later one press brings the newer version
  window: { long: 8.5, draw(g, t, w, h, o) {
    const fade = 1 - S(7.9, 8.4, t), cx = w / 2, W = Math.min(64, w - 6), H = h - 5, k = out(1.35, 2, t), y = mix(-8, h / 2, S(.1, 1, t))
    if (k < .5) { o.ink(1 - k * 2); g.lineWidth = 2.4; g.beginPath(); g.moveTo(cx, y - 7); g.lineTo(cx, y + 4); g.moveTo(cx - 5, y - 1); g.lineTo(cx, y + 4); g.lineTo(cx + 5, y - 1); g.stroke(); g.beginPath(); g.moveTo(cx - 9, h / 2 + 5); g.lineTo(cx - 9, h / 2 + 10); g.lineTo(cx + 9, h / 2 + 10); g.lineTo(cx + 9, h / 2 + 5); g.stroke(); g.lineWidth = 1; return }
    const ww = Math.round(W * k), hh = Math.round(H * k), x = Math.round(cx - ww / 2) + .5, y0 = Math.round(h / 2 - hh / 2) + .5; o.ink(fade); o.box(x, y0, ww, hh, 4); if (k < .97) return
    for (let i = 0; i < 3; i++) o.dot(x + 5 + i * 4, y0 + 4.4, 1.2); o.ink(.5 * fade); o.bar(x, y0 + 8.4, ww, 1); o.bar(x + 17, y0 + 9, 1, hh - 9); o.ink(fade)
    const swap = S(5.7, 6.5, t), cut = x + 18 + (ww - 18) * swap
    for (const now of [0, 1]) { g.save(); g.beginPath(); now ? g.rect(x, y0, cut - x, hh) : g.rect(cut, y0, ww, hh); g.clip(); for (let i = 0; i < 5; i++) { const q = now ? 1 : k01((t - 2.1 - i * .3) / .5); o.ink(fade); o.bar(x + 4, y0 + 13 + i * 5, 9 * q, 1.8); if (now) { o.box(x + 22 + (i % 3) * 13.2, y0 + 13 + (i > 2 ? 12 : 0), 11 * (i < 5 ? 1 : 0), 9.5, 1.5, i === 0) } else o.bar(x + 22, y0 + 13 + i * 5, [30, 36, 22, 33, 17][i] * q, 1.8) } g.restore() }
    if (swap > 0 && swap < 1) { o.red(); o.bar(cut, y0 + 9, 1.6, hh - 9) }
    const b = out(4.3, 4.6, t) * (1 - S(6.4, 6.7, t)); if (b) { const X = x + ww - 6, Y = y0 + 4.6; o.red(b); o.dot(X, Y, 3.2 * b + (t > 5.4 && t < 5.7 ? 1.4 : 0)) }
  } },
  // two eyes go down the list; the line that matters turns red and is brought to you
  scout: { long: 8, draw(g, t, w, h, o) {
    const fade = 1 - S(7.4, 7.9, t), n = 5, L = Math.round(w * .46), y = i => 4.5 + i * (h - 9) / (n - 1), hit = 3, at = t < 2.6 ? mix(0, hit, S(.3, 2.3, t)) : hit, found = t > 2.6
    for (let i = 0; i < n; i++) { const me = i === hit && found; me ? o.red(fade) : o.ink(fade * (found ? .45 : .9)); o.box(2.5, y(i) - 3, 8, 6, 1.5); g.beginPath(); g.moveTo(3, y(i) - 2.4); g.lineTo(6.5, y(i) + .6); g.lineTo(10, y(i) - 2.4); g.stroke(); o.bar(14, y(i) - 2.4, [.7, .5, .8, .62, .46][i] * (L - 14), 1.7); o.bar(14, y(i) + 1, [.5, .72, .4, .8, .6][i] * (L - 14), 1.3) }
    const px = mix(L + 11, L + 11, 0), py = y(at), up = S(2.8, 3.4, t), ex = px + 1, ey = mix(py, h - 9, up); o.clear(ex - 9, ey - 6, 19, 12, 5); o.ink(); g.lineWidth = 1.7; o.ring(ex - 4.6, ey, 4); o.ring(ex + 4.6, ey, 4); g.lineWidth = 1; const look = found ? [1.3, -.9] : [-1.4, 0]; if (t % 3.4 > .14) { o.dot(ex - 4.6 + look[0], ey + look[1], 1.5); o.dot(ex + 4.6 + look[0], ey + look[1], 1.5) }
    const k = out(3.3, 3.8, t); if (k) { const bw = w - L - 6, X = L + 3.5, bh = 22 * k; o.ink(fade); o.box(X, 2.5, bw * k, bh, 4); if (k > .95) { const q = k01((t - 3.9) / 1.3); o.red(fade); o.bar(X + 5, 8, k01(q * 3) * bw * .42, 2); o.ink(fade); o.bar(X + 5, 12.6, k01(q * 3 - 1) * (bw - 10), 2); o.bar(X + 5, 17.2, k01(q * 3 - 2) * (bw - 18), 2) } }
  } },
  // a question reaches the phone; one tap, and the work on the big screen goes on
  phone: { long: 8, draw(g, t, w, h, o) {
    const fade = 1 - S(7.4, 7.9, t), W = Math.round(w * .56), pw = 20, X = Math.round(w - pw - 3) + .5, go = t > 4.5, H = h - 9
    o.ink(fade); o.box(3.5, 2.5, W - 4, H, 3); o.bar(0, H + 4, W + 3, 2); const p = go ? k01(.4 + (t - 4.5) * .3) : Math.min(.4, t * .3)
    for (let i = 0; i < 4; i++) { const y = 9 + i * (H - 9) / 3.6, q = i === 1 ? p : k01(t * [.17, 0, .13, .15][i] + .2); o.ink(.32 * fade); o.bar(8, y - .6, W - 13, 1.2); i === 1 && !go && t > 1.3 ? o.red(fade) : o.ink(fade); o.bar(8, y - 1.7, (W - 13) * q, 3.4) }
    o.ink(); o.clear(X - 1, 1, pw + 2, h - 2, 5); o.box(X, 1.5, pw, h - 4, 5); o.ink(.8); o.bar(X + pw / 2 - 2.5, 4.2, 5, 1.2)
    const send = S(1.4, 2.1, t), back = S(3.9, 4.5, t), fly = (k, from, to) => { if (k > 0 && k < 1) for (let i = 0; i < 4; i++) { const q = k - i * .11; if (q > 0) { o.red(1 - i * .24); o.dot(mix(from, to, q), h * .36 - Math.sin(q * Math.PI) * 7, 2 - i * .35) } } }; fly(send, W, X); fly(back, X, W)
    const on = out(2.1, 2.4, t) * (1 - S(4, 4.3, t)); if (on) { o.red(on); o.bar(X + 4, 11, 12, 1.8); o.bar(X + 4, 14.6, 8, 1.8); const tap = t > 3.5 && t < 3.8; o.ink(on); o.box(X + 3.5, h - 18, pw - 7, 6.5, 2.5, true); o.box(X + 3.5, h - 10, pw - 7, 5, 2.2); if (tap) { o.red(.9); o.ring(X + pw / 2, h - 14.6, 3 + (t - 3.5) * 16) } }
    if (t > 4.3) { o.ink(fade); g.lineWidth = 1.8; o.tick(X + pw / 2, h / 2, 8, S(4.3, 4.8, t)); g.lineWidth = 1 }
  } },
  // its hand fills in a form and presses the button; yours goes about its own business outside
  desk: { long: 8, draw(g, t, w, h, o) {
    const fade = 1 - S(7.4, 7.9, t), W = Math.round(w * .66), F = [[8, 13], [8, 21.5]], len = W - 15, stops = [[W * .55, h + 4], [26, 15], [26, 23.5], [W - 13, h - 9], [W - 13, h - 9]], at = [0, .9, 2.4, 3.9, 9]
    o.ink(fade); o.box(2.5, 1.5, W, h - 4, 4); for (let i = 0; i < 3; i++) o.dot(7.5 + i * 4, 5.8, 1.1)
    F.forEach(([x, y], i) => { o.ink(.6 * fade); o.box(x - .5, y - 2.5, len, 6.4, 1.5); o.ink(fade); o.bar(x + 2.5, y - .2, k01((t - 1 - i * 1.5) / 1) * len * [.7, .5][i], 1.8) })
    const hit = t > 4.1 && t < 4.4, done = t > 4.3; done ? o.red(fade) : o.ink(fade); o.box(W - 20, h - 12, 18, 7, 2.5, true); if (done) { o.red(fade); g.lineWidth = 1.7; o.tick(12, h - 8, 7, S(4.5, 5, t)); g.lineWidth = 1; o.ink(fade); o.bar(19, h - 9, S(4.7, 5.2, t) * (W - 44), 1.8) }
    let i = 0; while (t > at[i + 1]) i++; const k = S(at[i], Math.min(at[i + 1], at[i] + .85), t), x = mix(stops[i][0], stops[i + 1]?.[0] ?? 0, k), y = mix(stops[i][1], stops[i + 1]?.[1] ?? 0, k) + (hit ? .8 : 0); g.save(); g.globalCompositeOperation = 'destination-out'; g.globalAlpha = 1; o.hand(x - .9, y - 1.4, .98); g.restore(); o.ink(); o.hand(x, y, .74); const my = Math.min(y + 11.5, h - 5.5), mx = x + 11.5; o.clear(mx - 5.5, my - 5.5, 11, 11, 5); o.mark('codex', mx, my, 9.5)
    o.ink(.75); o.hand(w - 15 + 7 * Math.sin(t * .9), h * .42 + 9 * Math.sin(t * 1.3 + 1), .86)
  } },
  // a page is turned, a sheet is taken out, and all three have it
  skills: { long: 7.5, draw(g, t, w, h, o) {
    const cx = Math.round(w * .34), bw = 23, y0 = 6, bh = h - 13, fade = 1 - S(6.9, 7.4, t), names = ['claude', 'gemini', 'deepseek'], leaf = x => { g.beginPath(); g.moveTo(cx, y0 + 2.5); g.quadraticCurveTo(cx + x * .5, y0 - 2.5, cx + x, y0); g.lineTo(cx + x, y0 + bh); g.quadraticCurveTo(cx + x * .5, y0 + bh - 2.5, cx, y0 + bh + 2.5); g.closePath() }
    o.ink(); leaf(-bw); g.stroke(); leaf(bw); g.stroke(); const lines = (x, a = 1) => { for (let i = 0; i < 5; i++) { o.ink(a); o.bar(x > 0 ? cx + 4 : cx + x + 4, y0 + 5 + i * 4.7, (Math.abs(x) - 8) * [.9, .7, 1, .6, .8][i], 1.6) } }; lines(-bw, .85); lines(bw, .85)
    const p = S(.4, 1.5, t); if (p > 0 && p < 1) { const x = bw * Math.cos(p * Math.PI); g.save(); g.globalCompositeOperation = 'destination-out'; g.globalAlpha = 1; leaf(x); g.fill(); g.restore(); o.ink(); leaf(x); g.stroke(); if (Math.abs(x) > 12) lines(x, .7) }
    names.forEach((n, i) => { const y = h * (.18 + i * .32), a = 1.8 + i * .35, k = S(a, a + 1, t), x = mix(cx + bw / 2, w - 24, k), yy = mix(h / 2, y, k); o.mark(n, w - 9, y, 11 + 2 * Math.exp(-(((t - a - 1.05) / .15) ** 2)), mix(.35, 1, k * fade)); if (k > 0) { o.clear(x - 5, yy - 5, 11, 10, 1); (k < 1 ? o.red() : o.ink(fade)); o.box(x - 4, yy - 4.5, 9, 9, 1.2); o.bar(x - 2, yy - 2, 5, 1.2); o.bar(x - 2, yy + .8, 3.4, 1.2) } })
  } },
  // letters are typed and turn into characters; the rest of the sentence waits in grey, and one key takes it
  pinyin: { long: 7.5, draw(g, t, w, h, o) {
    const fade = 1 - S(6.9, 7.4, t), s = Math.min(w / 4.9, h * .42), x = (w - s * 4.15) / 2, y = h * .36, turn = S(1.75, 2, t), take = S(4.5, 4.8, t); g.textBaseline = 'middle'; g.font = `600 ${s * .78}px system-ui,sans-serif`
    const typed = 'nihao'.slice(0, Math.floor(k01((t - .2) / 1.1) * 5.99)); if (turn < 1) { o.ink(1 - turn); g.fillText(typed, x, y); if (t % .6 < .4) o.bar(x + g.measureText(typed).width + 1, y - s * .4, 1.2, s * .8) }
    g.font = `600 ${s}px system-ui,"Microsoft YaHei","PingFang SC",sans-serif`; if (turn > 0) { o.ink(turn * fade); g.fillText('你好', x, y) } const more = S(2.9, 3.3, t); if (more) { o.ink(mix(.34 * more, 1, take) * fade); g.fillText('世界', x + s * 2.1, y) }
    const kw = 21, kh = 11, kx = Math.round(w / 2 - kw / 2) + .5, hit = t > 4.3 && t < 4.7, ky = Math.round(h - 14) + .5 + (hit ? 1 : 0); hit ? o.red() : o.ink(.85); o.box(kx, ky, kw, kh, 3, hit); g.font = '700 7px system-ui,sans-serif'; g.textAlign = 'center'; if (hit) g.globalCompositeOperation = 'destination-out'; g.fillText('Tab', kx + kw / 2, ky + kh / 2 + .6); g.globalCompositeOperation = 'source-over'; g.textAlign = 'left'
  } },
  // three agents, three kinds of work, two ends: everything that was done runs through in streams, and one of them is red
  stream: { long: 8, draw(g, t, w, h, o) {
    const fade = 1 - S(7.4, 7.9, t), names = ['claude', 'codex', 'gemini'], a = [.18, .5, .82].map(k => h * k), m = [.14, .38, .62, .86].map(k => h * k), e = [.3, .8].map(k => h * k), x0 = 14, x1 = w * .55, x2 = w - 13
    const way = [[0, 0, 0, 5], [0, 1, 0, 3.4], [1, 1, 0, 4], [1, 2, 1, 2.2], [2, 2, 0, 3], [2, 3, 0, 4.6]], go = S(.3, 2.6, t)
    way.forEach(([p, q, r, wide], i) => { const bad = r === 1; g.lineCap = 'butt'; g.lineWidth = wide; bad ? o.red(.34 * fade) : o.ink(.26 * fade); o.curve(x0, a[p], x1 - 2, m[q], 0, k01(go * 2)); if (go > .5) o.curve(x1 + 2, m[q], x2 - 4, e[r], 0, k01(go * 2 - 1)); g.lineWidth = 1; g.lineCap = 'round'
      if (t > 1.5) for (let k = 0; k < 4; k++) { const u = ((t * .34 + k / 4 + i * .13) % 1) * 2, [x, y] = u < 1 ? o.on(x0, a[p], x1 - 2, m[q], u) : o.on(x1 + 2, m[q], x2 - 4, e[r], u - 1); bad ? o.red(fade) : o.ink(fade); o.dot(x, y, .6 + wide * .24) } })
    names.forEach((n, i) => o.mark(n, 7, a[i], 11, fade)); m.forEach(y => { o.ink(k01(go * 2) * fade); o.box(x1 - 2, y - 4.5, 4, 9, 1.2, true) }); g.lineWidth = 1.8; o.ink(fade); if (go > .9) { o.tick(x2 + 3, e[0], 8, S(2.4, 2.9, t)); o.red(fade); const k = S(2.6, 3, t) * 3; g.beginPath(); g.moveTo(x2 + 3 - k, e[1] - k); g.lineTo(x2 + 3 + k, e[1] + k); g.moveTo(x2 + 3 + k, e[1] - k); g.lineTo(x2 + 3 - k, e[1] + k); g.stroke() } g.lineWidth = 1
  } },
  // a page of text; a file of small walkers follows the sentence that an answer once used
  trail: { long: 8, draw(g, t, w, h, o) {
    const fade = 1 - S(7.4, 7.9, t), W = w - 8, n = 8, y = i => 12.5 + i * (h - 17) / (n - 1), X = 8, L = W - 8, len = [.86, .94, .6, .9, .97, .42, .88, .7]; o.ink(.7); o.box(3.5, 1.5, W, h - 3, 3); o.bar(3.5, 7.6, W, .9); for (let i = 0; i < 3; i++) o.dot(7.5 + i * 3.4, 4.7, 1)
    const from = [3, .34], path = [[3, .34, .9], [4, 0, .97], [5, 0, .42]], all = path.reduce((s, p) => s + p[2] - p[1], 0), q = S(.5, 3.4, t) * all; let run = 0
    for (let i = 0; i < n; i++) { const p = path.find(p => p[0] === i); o.ink((p ? .8 : .42) * fade); o.bar(X, y(i), (p && p[1] ? p[1] - .03 : p ? 0 : len[i]) * L, 1.7); if (p) { const d = k01((q - run) / (p[2] - p[1])) * (p[2] - p[1]); o.ink(.8 * fade); o.bar(X + (p[1] + d) * L, y(i), (p[2] - p[1] - d) * L, 1.7); o.red(fade); o.bar(X + p[1] * L, y(i) - .5, d * L, 2.6); run += p[2] - p[1] } }
    const at = s => { let r = s; for (const p of path) { const l = p[2] - p[1]; if (r <= l) return [X + (p[1] + r) * L, y(p[0]) - 3.4]; r -= l } return null }
    for (let k = 0; k < 9; k++) { const s = (t - .5) * .5 - k * .17; if (s < 0) continue; const p = at(s % (all + .25)); if (!p) continue; const b = Math.sin(t * 16 + k) * .25; o.clear(p[0] - 4, p[1] - 1.6, 7.6, 3.4, 1); o.ink(fade); o.dot(p[0] - 2.3, p[1] + b, 1.25); o.dot(p[0], p[1], .9); o.dot(p[0] + 1.9, p[1] + b, 1.1) }
  } },
  // the button is pressed, and the voice is there already
  speak: { long: 6.5, draw(g, t, w, h, o) {
    const fade = 1 - S(5.9, 6.4, t), y = h / 2, r = Math.min(10, h * .2), cx = r + 5, hit = t > .9 && t < 1.25, on = t > .95; hit ? o.red() : o.ink(fade); o.dot(cx, y, r - (hit ? .8 : 0)); g.globalCompositeOperation = 'destination-out'; g.globalAlpha = 1; g.beginPath(); if (on) { g.rect(cx - 3.4, y - 4, 2.5, 8); g.rect(cx + .9, y - 4, 2.5, 8) } else { g.moveTo(cx - 2.6, y - 4.4); g.lineTo(cx + 4.6, y); g.lineTo(cx - 2.6, y + 4.4) } g.fill(); g.globalCompositeOperation = 'source-over'
    const x0 = cx + r + 5, n = Math.floor((w - x0 - 3) / 3.6); for (let i = 0; i < n; i++) { const k = on ? S(0, .28, t - .97 - i * .012) : 0, e = .25 + .75 * Math.abs(Math.sin(i * .62 + 1) * Math.sin(i * .21 + .4)), a = mix(1.2, (h - 12) * e * (.5 + .5 * Math.abs(Math.sin(t * 5.2 + i * .9))), k * fade), past = i / n < (t - .97) / 4.9; past && on ? o.red(fade) : o.ink(on ? fade : .4); g.beginPath(); g.roundRect(x0 + i * 3.6, y - a / 2, 2, a, 1); g.fill() }
  } },
  // a conversation; from its third message a second one goes another way, and both come to an end of their own
  fork: { long: 8, draw(g, t, w, h, o) {
    const fade = 1 - S(7.4, 7.9, t), y = h / 2, ya = h * .24, yb = h * .76, x = [7, 21, 35].map(v => v * w / 82), fx = x[2], ex = w - 10, step = (ex - fx) / 4; o.ink(.4 * fade); o.bar(x[0], y - .6, (fx - x[0]) * k01(t / 1), 1.2)
    x.forEach((v, i) => { const k = out(i * .4, i * .4 + .3, t); o.clear(v - 4, y - 4, 8, 8, 4); o.ink(fade); o.dot(v, y, 3.3 * k) }); const pick = S(1.5, 1.8, t) * (1 - S(2.2, 2.6, t)); if (pick) { o.red(pick); g.lineWidth = 1.4; o.ring(fx, y, 4 + 2.6 * pick); g.lineWidth = 1 }
    ;[[ya, 1.9, 0], [yb, 2.3, 1]].forEach(([yy, a, red]) => { const k = S(a, a + .8, t); red ? o.red(.5 * fade) : o.ink(.4 * fade); if (k) o.curve(fx + 4, y, fx + step * 1.2, yy, 0, k); const go = S(a + .8, a + 3, t); if (go) o.bar(fx + step * 1.2, yy - .6, (ex - fx - step * 1.2) * go, 1.2); red ? o.red(fade) : o.ink(fade); for (let i = 0; i < 4; i++) { const p = out(a + .8 + i * .7, a + 1.1 + i * .7, t), X = fx + step * (1.2 + i * .93); if (!p) continue; o.clear(X - 4, yy - 4, 8, 8, 4); red ? o.red(fade) : o.ink(fade); i === 3 ? (g.lineWidth = 1.9, o.tick(X, yy, 8, p), g.lineWidth = 1) : o.dot(X, yy, 2.6 * p) } })
  } },
  // a finger on the phone moves the hand on the screen; between them goes only a closed box
  relay: { long: 8, draw(g, t, w, h, o) {
    const fade = 1 - S(7.4, 7.9, t), pw = 19, ph = Math.min(h - 5, 42), py = Math.round((h - ph) / 2) + .5, sw = Math.round(w * .44), sh = Math.round(sw * .66), sx = Math.round(w - sw - 2) + .5, sy = Math.round((h - sh) / 2) - 2.5, cx = (pw + 3 + sx) / 2, lag = .55
    o.ink(fade); o.box(2.5, py, pw, ph, 4); o.bar(pw / 2, py + 2.4, 5, 1.1); o.box(sx, sy, sw, sh, 3); o.bar(sx + sw / 2 - 2, sy + sh, 4, 4); o.bar(sx + sw / 2 - 7, sy + sh + 4, 14, 1.6)
    const way = s => [.5 + .33 * Math.sin(s * 1.25), .5 + .3 * Math.sin(s * 2.1 + .8)], [a, b] = way(t), [c, d] = way(Math.max(0, t - lag)); for (let i = 1; i < 7; i++) { const [p, q] = way(t - i * .07); o.red((.5 - i * .07) * fade); o.dot(5 + p * (pw - 5), py + 7 + q * (ph - 12), 1.5) } o.red(fade); o.dot(5 + a * (pw - 5), py + 7 + b * (ph - 12), 2.5)
    o.ink(.5 * fade); for (let i = 0; i < 3; i++) o.bar(sx + 4, sy + 5 + i * 4.4, sw * [.5, .34, .42][i], 1.5); const hx = sx + 3 + c * (sw - 12), hy = sy + 3 + d * (sh - 12); g.save(); g.globalCompositeOperation = 'destination-out'; g.globalAlpha = 1; o.hand(hx - .9, hy - 1.4, .98); g.restore(); o.ink(fade); o.hand(hx, hy, .74)
    const x0 = pw + 6, x1 = sx - 4, wide = x1 - x0; o.ink(.3 * fade); o.bar(x0, h / 2 - .5, wide, 1); for (let i = 0; i < 2; i++) { const k = (t * .8 + i / 2) % 1, X = x0 + 2 + k * (wide - 4); if (wide > 8) { o.clear(X - 4, h / 2 - 5, 8, 9.5, 1); o.ink(fade * Math.min(1, 5 * k, 5 - 5 * k)); o.box(X - 2.7, h / 2 - 1.4, 5.4, 4.6, .8, true); g.beginPath(); g.arc(X, h / 2 - 1.4, 1.8, Math.PI, 0); g.stroke() } }
  } },
  // three branches flow into one line, one after another; the project gets its pieces in that order
  join: { long: 9, draw(g, t, w, h, o) {
    const fade = 1 - S(8.4, 8.9, t), names = ['claude', 'codex', 'deepseek'], my = Math.round(h / 2), nodes = [.40, .50, .60].map(k => w * k), s = 25, X = Math.round(w - s - 3) + .5, Y = Math.round(my - s / 2) + .5, order = [1, 0, 2]
    o.ink(.45); o.bar(13, my - .6, X - 15, 1.2); o.ink(.8); o.box(X, Y, s, s, 3)
    names.forEach((n, i) => {
      const y = i === 1 ? my : i ? h - 8 : 8, turn = order.indexOf(i), a = .5 + turn * 2.1, nx = nodes[turn], k = S(a, a + 1.1, t), k2 = S(a + 1.1, a + 1.75, t), hit = t - a - 1.1
      o.ink(.45); if (i !== 1) o.curve(13, y, nx, my); o.ink(fade); g.lineWidth = 1.8; if (k > 0) i === 1 ? (g.beginPath(), g.moveTo(13, my), g.lineTo(mix(13, nx, k), my), g.stroke()) : o.curve(13, y, nx, my, 0, k); if (k2 > 0) { g.beginPath(); g.moveTo(nx, my); g.lineTo(mix(nx, X - 2, k2), my); g.stroke() } g.lineWidth = 1
      o.mark(n, 6, y, 11.5, 1); o.clear(nx - 3, my - 3, 6, 6, 3); o.ink(k === 1 ? fade : .6); k === 1 && fade > .5 ? o.dot(nx, my, 2.7) : o.ring(nx, my, 2); if (hit > 0 && hit < .6) { o.red(1 - hit / .6); o.ring(nx, my, 3 + hit * 12) }
      if (k > 0 && k2 < 1) { const [px, py] = k < 1 ? (i === 1 ? [mix(13, nx, k), my] : o.on(13, y, nx, my, k)) : [mix(nx, X - 4, k2), my]; o.clear(px - 4, py - 4, 8, 8, 2); o.red(); o.box(px - 2.8, py - 2.8, 5.6, 5.6, 1, true) }
      const got = out(a + 1.7, a + 2.1, t), Yp = Y + 3 + turn * 6.9; if (got > 0) { t - a < 2.3 ? o.red(fade) : o.ink(fade); for (let c = 0; c < 4; c++) { const q = k01(got * 4 - c); if (q) o.box(X + 3 + c * 5.1, Yp, 3.9 * q, 5.2, .8, true) } }
    })
    const done = S(7, 7.3, t) * (1 - S(8.1, 8.4, t)); if (done) { o.red(done); g.lineWidth = 1.6; o.box(X, Y, s, s, 3); g.lineWidth = 1 }
  } },
}

const LV = 24
function print(cv, { long, draw: film }) {
  const c = cv.getContext('2d'), low = document.createElement('canvas'), g = low.getContext('2d', { willReadFrequently: true }), o = kit(g); let w = 0, h = 0, n = 0, m = 0, ox = 0, oy = 0, on = false, raf = 0, from = 0, dots, D = 1, last = 0
  const still = long * .62; let P = 3, U = 4
  const size = () => {
    const d = Math.min(2, devicePixelRatio || 1); w = cv.clientWidth; h = cv.clientHeight; if (!w) return; const s = parseFloat(getComputedStyle(document.documentElement).fontSize) / 100; U = 4 * s; P = 3 * s; if ('big' in cv.dataset) { U = Math.max(U, h / 46); P = (U / s > 7 ? 5 : U / s > 5 ? 4 : 3) * s } cv.width = w * d; cv.height = h * d; c.setTransform(d, 0, 0, d, 0, 0)
    // Every point is a copy of one of these. Thousands of circles drawn anew in each frame made the page hesitate while it scrolled.
    D = d; dots = document.createElement('canvas'); dots.width = LV * 8 * d; dots.height = 16 * d; const q = dots.getContext('2d'); q.scale(d, d)
    for (const [j, colour] of [INK, '#e0142d'].entries()) for (let i = 0; i < LV; i++) { q.fillStyle = colour; q.beginPath(); q.arc(i * 8 + 4, j * 8 + 4, (.42 + (i + .5) / LV * .98) * P / 3, 0, TAU); q.fill() }
    n = low.width = Math.floor(w / P); m = low.height = Math.floor(h / P); ox = (w - (n - 1) * P) / 2; oy = (h - (m - 1) * P) / 2; cv.style.backgroundImage = 'radial-gradient(circle,#e9e4dd .4px,transparent .8px)'; cv.style.backgroundSize = `${P}px ${P}px`; cv.style.backgroundPosition = `${ox - P / 2}px ${oy - P / 2}px`; show(calm || !from ? still : (performance.now() - from) / 1000 % long)
  }
  function show(t) {
    if (!n) return; g.clearRect(0, 0, n, m); g.lineWidth = 1; g.lineCap = g.lineJoin = 'round'; g.imageSmoothingQuality = 'high'; g.save(); g.scale(U / P, U / P); film(g, t, w / U, h / U, o); g.restore(); g.globalAlpha = 1
    const p = g.getImageData(0, 0, n, m).data; c.clearRect(0, 0, w, h)
    for (let i = 0, k = 0; i < p.length; i += 4, k++) { const a = p[i + 3]; if (a < 16) continue; c.drawImage(dots, (a * LV >> 8) * 8 * D, p[i] > 110 ? 8 * D : 0, 8 * D, 8 * D, ox + (k % n) * P - 4, oy + Math.floor(k / n) * P - 4, 8, 8) }
  }
  const tick = now => { raf = 0; if (!on) return; from ||= now; if (now - last > 30) { last = now; show((now - from) / 1000 % long) } raf = requestAnimationFrame(tick) }
  new ResizeObserver(size).observe(cv); if (calm) return
  new IntersectionObserver(([e]) => { if (on === e.isIntersecting) return; on = e.isIntersecting; if (on) from = 0; if (on && !raf) raf = requestAnimationFrame(tick) }, { threshold: .3 }).observe(cv)
  cv.show = t => { on = false; show(t) }
}
export const cards = l => Promise.all(['claude', 'codex', 'deepseek', 'gemini'].map(load)).then(() => l.forEach(cv => print(cv, FILM[cv.dataset.dots])))
