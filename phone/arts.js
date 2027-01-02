// The small moving pictures of Settings, one for each thing, made of fine dots that lie straight on the page. Each is drawn as a plan; a dot is as large as
// the plan is full at its place, so edges come out soft and one picture grows out of the other. A slow light goes over the figure. What is off is pale and rests.
import { h } from './core.js'
import { resting } from './calm.js'

const INK = '#000', ACT = '#f00', { PI, sin, cos, floor, min, max, abs, hypot } = Math
const fr = x => x - floor(x), cl = x => x < 0 ? 0 : x > 1 ? 1 : x, ease = (a, b, x) => { x = cl((x - a) / (b - a)); return x * x * (3 - 2 * x) }, rnd = n => fr(sin(n * 91.7) * 4375.85)
/** The sheet: a few words to draw with. Everything is in points. */
const pen = g => ({
  g, a(v) { g.globalAlpha = v; return this }, c(on) { g.fillStyle = g.strokeStyle = on ? ACT : INK; return this },
  line(...l) { g.beginPath(); g.moveTo(l[0], l[1]); for (let i = 2; i < l.length; i += 2) g.lineTo(l[i], l[i + 1]); g.stroke(); return this }, w(v) { g.lineWidth = v * 1.35 + .55; return this },
  box(x, y, w, k, r = 2) { g.beginPath(); g.roundRect(x, y, w, k, r); g.stroke(); return this }, fill(x, y, w, k, r = 0) { if (k < 2.7) { y -= .5; k += 1; r = max(r, k / 2) } if (w < 2.7) { x -= .45; w += .9; r = max(r, w / 2) } g.beginPath(); g.roundRect(x, y, w, k, r); g.fill(); return this },
  dot(x, y, r) { g.beginPath(); g.arc(x, y, max(0, r * 1.12 + (r > 0 ? .35 : 0)), 0, 7); g.fill(); return this }, ring(x, y, r, a = 0, b = 2 * PI) { g.beginPath(); g.arc(x, y, max(0, r), a, b); g.stroke(); return this },
  say(s, x, y, px, w = 600) { g.font = `${w} ${px}px "Segoe UI Variable Display","Segoe UI","Microsoft YaHei UI",system-ui,sans-serif`; g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.fillText(s, x, y); return this },
  page(x, y, w = 15, k = 19) { g.beginPath(); g.moveTo(x, y); g.lineTo(x + w - 5, y); g.lineTo(x + w, y + 5); g.lineTo(x + w, y + k); g.lineTo(x, y + k); g.closePath(); g.stroke(); return this.line(x + w - 5, y, x + w - 5, y + 5, x + w, y + 5) },
  rows(x, y, l, d = 4, k = 1.4) { l.forEach((n, i) => n > 0 && this.fill(x, y + i * d, n, k, .7)); return this },
  hand(x, y) { g.beginPath(); g.moveTo(x, y); g.lineTo(x + 7.5, y + 7); g.lineTo(x + 4, y + 7.4); g.lineTo(x + 1.6, y + 10.5); g.closePath(); g.fill(); return this },
})
const type = (t, l, per = 14) => { let n = t * per % (l.reduce((a, b) => a + b, 0) + per * 2.2); return l.map(k => { const q = min(k, max(0, n)); n -= k; return q }) }
const wavy = (d, w, c, t, n, f, k = 1) => { const m = floor(n), x = (w - m * 3) / 2; for (let i = 0; i < m; i++) { const v = f(i / m, i); d.fill(x + i * 3, c - v * k, 1.6, v * k * 2, .8) } }

/** (the pen, width, height, seconds, which of several). x is the middle. */
const ART = {
  wave(d, w, k, t) { for (let y = 0; y < k; y++) for (let x = 0; x < w; x++) { const q = hypot(x - w / 2, (y - k / 2) * 1.3), v = sin(q * .42 - t * 2.6) * .5 + .5; const e = v ** 3 * cl(1.25 - q / (w * .56)); if (e > .02) d.a(e).c(v > .97 && q < 14).fill(x, y, 1, 1) } },
  size(d, w, k, t, v) { const px = { '.92': 11, '1': 15, '1.1': 19, '1.22': 23, '12': 9, '13': 12, '13.5': 15, '15': 18, '17': 22 }[v] || 15; d.say('Aa', w / 2, k / 2 + px * .36, px + sin(t * 1.6) * .35).c(1).fill(w / 2 - px * .62, k / 2 + px * .36 + 3, px * 1.24 * ease(0, 1, fr(t / 3) * 2), 1) },
  chatbox(d, w, k, t) { const x = w / 2 - 20, [a] = type(t, [22]); d.box(x, k / 2 - 7, 40, 14, 5).fill(x + 5, k / 2 - 1, a, 1.6, .8).a(t * 2 % 2 < 1 ? 1 : .15).fill(x + 6.5 + a, k / 2 - 3.5, 1.2, 7).a(1).c(1).dot(x + 34, k / 2, 2.4 + (a > 21 ? 1 : 0)) },
  last(d, w, k, t) { const x = w / 2, y = k / 2, a = -t * 1.4; d.w(1.3).ring(x, y, 9.5, -2.2, 3.5).line(x - 9.3, y - 9, x - 6.5, y - 6.2, x - 11, y - 4.8).w(1.5).c(1).line(x, y, x + 6 * cos(a), y + 6 * sin(a)).c(0).line(x, y, x + 3.6 * cos(a / 12 - 1), y + 3.6 * sin(a / 12 - 1)) },
  scout(d, w, k, t) { const x = w / 2, y = k / 2, a = t * 1.3; d.w(1.1).ring(x, y, 11.5); for (let i = 0; i < 9; i++) d.c(1).a(1 - i * .1).w(1.2).line(x, y, x + 8.6 * cos(a - i * .1), y + 8.6 * sin(a - i * .1)); d.c(0).a(1).dot(x, y, 1.5); for (const [r, b] of [[6.6, .7], [7.2, 2.9], [5.8, 4.7]]) { const e = fr((a - b) / 6.283); d.a(.35 + .65 * (1 - e)).dot(x + r * cos(b), y + r * sin(b), 1.2 + (1 - e) * .8) } },
  branch(d, w, k, t, v) { const x = w / 2 - 22, u = fr(t / 4) * 1.15; d.w(1.2).a(.45).line(x, k / 2 + 5, x + 44, k / 2 + 5); d.g.beginPath(); d.g.moveTo(x + 9, k / 2 + 5); d.g.bezierCurveTo(x + 15, k / 2 + 5, x + 13, k / 2 - 6, x + 20, k / 2 - 6); d.g.lineTo(x + 27, k / 2 - 6); if (v !== 'cut') d.g.bezierCurveTo(x + 34, k / 2 - 6, x + 31, k / 2 + 5, x + 37, k / 2 + 5); d.g.stroke(); d.a(1); for (const [a, b] of [[2, 5], [9, 5], [21, -6], [27, -6], [37, 5]]) d.dot(x + a, k / 2 + b, 1.8); const p = cl(u) * 44, y = v === 'main' ? 5 : 5 - 11 * (ease(9, 20, p) - ease(27, 37, p)); d.c(1).dot(x + p, k / 2 + y, 2.6) },
  here(d, w, k, t) { const x = w / 2 - 20, y = k / 2 - 12, u = ease(.2, .55, fr(t / 3.4)) * (1 - ease(.9, 1, fr(t / 3.4))); d.w(.9).box(x, y, 40, 24, 3).line(x, y + 6, x + 40, y + 6).rows(x + 5, y + 11, [11, 8], 5).c(1).a(.3 + .7 * u).fill(x + 36 - 17, y + 10 + 9 * (1 - u), 15, 10 * u + .1, 1.5) },
  out(d, w, k, t) { const x = w / 2 - 15, y = k / 2 - 8, u = fr(t / 2.4), q = ease(0, .7, u) * 10; d.w(1.3).line(x + 14, y, x, y, x, y + 19, x + 21, y + 19, x + 21, y + 9).c(1).a(1 - ease(.75, 1, u)).w(1.6).line(x + 9, y + 10, x + 19 + q, y - q * .8).line(x + 12.5 + q, y - .5 - q * .8, x + 19 + q, y - q * .8, x + 18.5 + q, y + 6.5 - q * .8) },
  hands2(d, w, k, t) { for (let i = 0; i < 2; i++) { const q = t * 1.1 + i * 2.4, x = w / 2 + (i ? 4 : -19) + cos(q) * 3.2, y = k / 2 - 11 + (i ? 3 : 0) + sin(q * 1.6) * 2.4, g = d.g; d.c(i).a(1); g.beginPath(); g.moveTo(x, y); g.lineTo(x + 15, y + 12.6); g.lineTo(x + 8.4, y + 13.4); g.lineTo(x + 4.6, y + 19.4); g.closePath(); g.lineWidth = 1.6; g.fill(); g.stroke() } },
  rise(d, w, k, t) { const x = w / 2, y = k / 2 + 7, u = ease(0, .35, fr(t / 5)) * (1 - ease(.92, 1, fr(t / 5))); d.g.save(); d.g.beginPath(); d.g.rect(0, 0, w, y); d.g.clip(); d.c(1).dot(x, y + 8 - 9 * u, 6.5).w(1.3); for (let i = 0; i < 7; i++) { const a = -PI + .35 + i * .407; d.a(u).line(x + 9.5 * cos(a), y - 1 + 9.5 * sin(a), x + (12 + sin(t * 3 + i)) * cos(a), y - 1 + (12 + sin(t * 3 + i)) * sin(a)) } d.g.restore(); d.c(0).a(1).fill(x - 20, y + 1, 40, 1.3).a(.4).fill(x - 13, y + 4, 26, 1.2) },
  globe(d, w, k, t) { const x = w / 2, y = k / 2; d.w(1.1).ring(x, y, 10.5).a(.5).line(x - 10, y, x + 10, y); for (const q of [-5.5, 5.5]) d.line(x - 8.8, y + q, x + 8.8, y + q); for (let i = 0; i < 3; i++) { const r = cos(fr(t * .18 + i / 3) * PI) * 10.5; d.c(!i).a(i ? .6 : 1); d.g.beginPath(); d.g.ellipse(x, y, abs(r), 10.5, 0, r > 0 ? -PI / 2 : PI / 2, r > 0 ? PI / 2 : PI * 1.5); d.g.stroke() } },
  chrome(d, w, k, t) { const x = w / 2, y = k / 2, a = t * .8; d.w(4.2); for (let i = 0; i < 3; i++) d.a([1, .55, .28][i]).ring(x, y, 8, a + i * 2.094 + .1, a + (i + 1) * 2.094 - .1); d.a(1).c(1).dot(x, y, 3.6) },
  edge(d, w, k, t) { const x = w / 2, y = k / 2; for (let i = 0; i < 46; i++) { const q = i / 46, a = q * 7.4 + t * 1.1, r = 11 - q * 8.5; d.a(1 - q * .55).c(i < 7).dot(x + r * cos(a), y + r * sin(a), 2.5 - q * 1.5) } },
  key(d, w, k, t, v) { const two = v === 'ctrl', u = ease(.3, .38, fr(t / 1.8)) * (1 - ease(.5, .62, fr(t / 1.8))), x = w / 2 + (two ? 10 : 0), y = k / 2 - 8 + u * 2; d.w(1.2); if (two) d.box(w / 2 - 25, y, 21, 16, 4).say('Ctrl', w / 2 - 14.5, y + 11, 8.5); d.box(x - (two ? 10 : 12), y, two ? 24 : 24, 16, 4); const e = x + (two ? 2 : 0); d.c(u > .3).w(1.5).line(e + 5, y + 4.5, e + 5, y + 9, e - 5, y + 9).line(e - 2, y + 6, e - 5, y + 9, e - 2, y + 12).c(0).a(.3 * (1 - u)).fill(w / 2 - (two ? 24 : 11), k / 2 + 10, two ? 47 : 22, 1) },
  chat(d, w, k, t) { const u = fr(t / 4) * 4; d.w(1.2).a(ease(0, .4, u)).fill(w / 2 - 2, k / 2 - 10, 22, 7, 3.5).a(ease(1, 1.3, u)).box(w / 2 - 20, k / 2, 28, 11, 4); if (u > 1.2) { const [a, b] = type(u - 1.2, [20, 13], 22); d.c(1).fill(w / 2 - 16, k / 2 + 3, a, 1.4, .7).fill(w / 2 - 16, k / 2 + 6.5, b, 1.4, .7) } },
  term(d, w, k, t) { const x = w / 2 - 19, y = k / 2 - 9, [a, b] = type(t, [15, 22], 13); d.w(1.6).c(1).line(x, y, x + 4, y + 3.5, x, y + 7).c(0).fill(x + 8, y + 2.5, a, 1.8).a(.5).fill(x, y + 11, b, 1.6).fill(x, y + 15, b * .7, 1.6).a(t * 2 % 2 < 1 ? 1 : 0).fill(x + 9.5 + a, y, 2.5, 7) },
  folder(d, w, k, t) { const x = w / 2 - 14, y = k / 2 - 6, u = fr(t / 3), q = ease(.1, .6, u); d.c(1).a(1 - ease(.55, .7, u)).w(1.1).g.save(); d.g.beginPath(); d.g.rect(0, 0, w, y + 4); d.g.clip(); d.box(x + 9, y - 9 + q * 13, 10, 12, 1.5); d.g.restore(); d.c(0).a(1).w(1.3).line(x, y + 16, x, y - 1, x + 9, y - 1, x + 12, y + 3, x + 28, y + 3, x + 28, y + 16, x, y + 16).a(.28).fill(x + 1, y + 7, 26, 9) },
  past(d, w, k, t) { for (let i = 3; i >= 0; i--) { const q = (i + 1 - fr(t / 2)) / 4, x = w / 2 - 15 + q * 16, y = k / 2 + 4 - q * 9; d.g.save(); d.g.globalCompositeOperation = 'destination-out'; d.a(1).fill(x, y - 6, 19, 14, 2); d.g.restore(); d.a(i ? 1 - q * .75 : 1 - fr(t / 2) * .2).w(1.1).box(x, y - 6, 19, 14, 2).c(!i).rows(x + 3, y - 2.5, [12, 8, 10], 3.2).c(0) } },
  wrap(d, w, k, t) { const u = ease(.15, .5, fr(t / 4)) * (1 - ease(.88, 1, fr(t / 4))), x = w / 2 - 18, y = k / 2 - 6; d.fill(x, y, 30, 1.8).a(1 - u).fill(x + 30, y, 22, 1.8).a(u).c(1).fill(x, y + 6, 22, 1.8).w(1.2).line(x + 36, y + 1, x + 36, y + 7, x + 27, y + 7).line(x + 30, y + 4.5, x + 27, y + 7, x + 30, y + 9.5).c(0).a(1).fill(x, y + 12, 17, 1.8) },
  tongue(d, w, k, t, v) { const u = ease(.4, .6, abs(fr(t / 5) * 2 - 1)); const s = v === 'zh' ? ['文', '中'] : v === 'en' ? ['a', 'A'] : ['中', 'A']; d.a(u).say(s[0], w / 2 - 8, k / 2 + 6, 17).c(1).a(1 - u * .75).say(s[1], w / 2 + 9, k / 2 + 6, 17) },
  style(d, w, k, t, v) { const x = w / 2 - 17, y = k / 2 - 8; if (v === 'short') return d.c(1).fill(x + 8, k / 2 - 1, 18 * ease(0, .5, fr(t / 3) * 2), 2, 1); if (v === 'bold') { for (let i = 0; i < 9; i++) { const a = i * .698 + t * .3, r = 4 + 7 * ease(0, 1, fr(t / 2 + i * .11)); d.c(i % 3 === 0).a(1 - (r - 4) / 9).dot(w / 2 + r * 1.5 * cos(a), k / 2 + r * sin(a), 1.5) } return d.c(0).a(1).dot(w / 2, k / 2, 2.4) } if (v === 'teach') { for (let i = 0; i < 4; i++) { const q = ease(i * .18, i * .18 + .16, fr(t / 4)); d.c(i === 3).a(.15 + .85 * q).fill(x + i * 9, k / 2 + 6 - i * 4.5, 8, 2 + i * 4.5 * 1, .8) } return } const l = type(t, [34, 28, 31, 18], 40); d.rows(x, y, l, 5, 1.6); if (v === 'careful') d.c(1).w(1).dot(x + 36, y - .5, 1.3).dot(x + 31, y + 4.5, 1.3).dot(x + 34, y + 9.5, 1.3) },
  format(d, w, k, t, v) { const s = { md: 'M↓', tex: 'TeX', docx: 'W', pdf: 'PDF', ipynb: '[ ]', html: '</>' }[v]; d.w(1.2).page(w / 2 - 9, k / 2 - 11, 18, 22); s ? d.c(1).say(s, w / 2, k / 2 + 5, s.length > 2 ? 7.5 : 9.5) : d.c(1).rows(w / 2 - 5, k / 2 - 3, type(t, [10, 8, 10], 12), 4) },
  cite(d, w, k, t) { const u = fr(t / 3); d.say('“', w / 2 - 13, k / 2 + 14, 27).say('”', w / 2 + 13, k / 2 + 14, 27).c(1); for (let i = 0; i < 3; i++) d.a(ease(i * .15, i * .15 + .15, u)).dot(w / 2 - 4 + i * 4, k / 2 + 1, 1.3) },
  notes(d, w, k, t) { const x = w / 2, y = k / 2, u = t * .8, a = x + 7 * cos(u), b = y + 3 * sin(u * 1.6); d.w(1.1).page(x - 14, y - 10, 14, 19).rows(x - 11, y - 3, [8, 6, 8], 4).c(1).w(1.5).ring(a + 4, b, 5).line(a + 7.6, b + 3.6, a + 11, b + 7) },
  retry(d, w, k, t) { const x = w / 2, y = k / 2, u = fr(t / 3.4), cut = ease(.15, .25, u) * (1 - ease(.55, .7, u)) * 6; d.w(1.6).line(x - 24, y, x - 4 - cut, y).line(x + 4 + cut, y, x + 24, y).dot(x - 4 - cut, y, 2).dot(x + 4 + cut, y, 2).c(1).a(1 - cut / 6).line(x - 4, y, x + 4, y).a(cut / 6).w(1.2).ring(x, y, 3.5, t * 6, t * 6 + 4) },
  adds(d, w, k, t) { const u = ease(.2, .5, fr(t / 3)) * (1 - ease(.9, 1, fr(t / 3))); for (let i = 0; i < 6; i++) { const x = w / 2 - 13 + i % 3 * 10, y = k / 2 - 9 + floor(i / 3) * 10; i === 4 ? d.c(1).a(u).fill(x - .5, y - 8 * (1 - u) - .5, 8, 8, 2).c(0).a(1) : d.w(1.1).box(x, y, 7, 7, 2) } },
  bell(d, w, k, t) { const a = sin(t * 7) * .22 * (1 - ease(.3, .6, fr(t / 2.4))), g = d.g; g.save(); g.translate(w / 2, k / 2 - 10); g.rotate(a); g.beginPath(); g.moveTo(-8, 16); g.quadraticCurveTo(-6, 13, -6, 8); g.arc(0, 7, 6, PI, 0); g.quadraticCurveTo(6, 13, 8, 16); g.closePath(); g.fill(); g.restore(); d.c(1).dot(w / 2 - sin(a) * 12, k / 2 + 9, 2.2) },
  ping(d, w, k, t) { const u = t * 1.1; d.dot(w / 2, k / 2, 2.4).w(1.4).c(1); for (let i = 0; i < 3; i++) { const q = fr(u + i / 3); d.a(1 - q).ring(w / 2, k / 2, 3 + q * 11, -.7, .7).ring(w / 2, k / 2, 3 + q * 11, PI - .7, PI + .7) } },
  ask(d, w, k, t) { const u = ease(.45, .6, fr(t / 3)) * (1 - ease(.9, 1, fr(t / 3))); d.w(1.2).box(w / 2 - 18, k / 2 - 9, 36, 18, 5).a(1 - u).say('?', w / 2, k / 2 + 5, 14).a(u).c(1).w(2).line(w / 2 - 5, k / 2, w / 2 - 1, k / 2 + 4, w / 2 + 6, k / 2 - 4) },
  check(d, w, k, t) { const u = fr(t / 3), q = ease(.1, .5, u), x = w / 2, y = k / 2; d.w(1.4).ring(x, y, 9.5, -PI / 2, -PI / 2 + 6.29 * ease(0, .35, u)).c(1).w(2.2); const a = min(1, q * 2.4), b = cl((q - .42) / .58); d.line(x - 5, y + .5, x - 5 + 4 * a, y + .5 + 4 * a); if (b) d.line(x - 1, y + 4.5, x - 1 + 6.5 * b, y + 4.5 - 8 * b) },
  cross(d, w, k, t) { const x = w / 2 + sin(t * 30) * (fr(t / 2.5) < .14 ? 1.4 : 0), y = k / 2; d.w(1.4).ring(x, y, 9.5).c(1).w(2.2).line(x - 3.8, y - 3.8, x + 3.8, y + 3.8).line(x + 3.8, y - 3.8, x - 3.8, y + 3.8) },
  remark(d, w, k, t) { const u = ease(.15, .3, fr(t / 3)); d.rows(w / 2 - 21, k / 2 - 7, [19, 14, 17, 10], 4.5, 1.5).c(1).a(u).fill(w / 2 + 3, k / 2 - 9 + (1 - u) * 3, 19, 11, 4).line(w / 2 + 6, k / 2, w / 2 + 2, k / 2 + 4).c(0); if (u > .9) { d.g.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 3; i++) d.dot(w / 2 + 8 + i * 4.5, k / 2 - 3.5, 1 + .6 * sin(t * 6 - i)); d.g.globalCompositeOperation = 'source-over' } },
  speak(d, w, k, t) { const x = w / 2 - 12, y = k / 2; d.fill(x - 4, y - 3, 5, 6).g.beginPath(); d.g.moveTo(x, y - 3); d.g.lineTo(x + 6, y - 8); d.g.lineTo(x + 6, y + 8); d.g.lineTo(x, y + 3); d.g.fill(); d.w(1.5).c(1); for (let i = 0; i < 3; i++) d.a(.25 + .75 * ease(.2, 1, sin(t * 4 - i * .9))).ring(x + 7, y, 4.5 + i * 4.5, -.8, .8) },
  often(d, w, k, t, v) { const n = { often: 9, some: 4, ends: 1 }[v] || 4, x = w / 2 - 22, u = fr(t / 4) * 46; d.a(.3).fill(x, k / 2 - .6, 44, 1.2).a(1); for (let i = 0; i < n; i++) { const q = n === 1 ? 42 : 2 + i * 40 / (n - 1), e = cl(1 - abs(u - q) / 5); d.c(u > q - 1).dot(x + q, k / 2, 1.5 + e * 2.6) } },
  voice(d, w, k, t, v) { const f = { deep: .5, deeper: .7, even: .9, lively: 1.25 }[v] || 1.1; wavy(d, w, k / 2, t, 17, (q, i) => .8 + 8.5 * sin(q * PI) * abs(sin(i * f * .9 + t * 3.1 * f) * .6 + sin(i * .5 - t * 2.2) * .4)); d.c(1).dot(w / 2 + .5, k / 2, 0) },
  pace(d, w, k, t, v) { const s = +v || 1; for (let i = 0; i < 4; i++) { const q = fr(t * .32 * s * s + i / 4), x = w / 2 - 25 + q * 50, e = min(1, q * 6, (1 - q) * 6); d.c(!i).a(e).w(1.8).line(x - 2.5, k / 2 - 5, x + 2.5, k / 2, x - 2.5, k / 2 + 5); if (s > 1) d.a(e * .35).fill(x - 4 - 7 * (s - .8), k / 2 - .6, 7 * (s - .8), 1.2) } },
  quick(d, w, k, t) { const u = fr(t * .9); d.say('中', w / 2 + 5, k / 2 + 6.5, 18).c(1).w(1.3); for (let i = 0; i < 3; i++) { const q = fr(u + i * .33); d.a(1 - q).line(w / 2 - 9 - q * 12, k / 2 - 5 + i * 5, w / 2 - 15 - q * 12, k / 2 - 5 + i * 5) } },
  model(d, w, k, t) { const x = w / 2 - 17, L = [3, 5, 5, 2]; const at = (l, i) => [x + l * 11.3, k / 2 + (i - (L[l] - 1) / 2) * 4.7]; const u = fr(t / 2.2) * 4.2; d.w(.7); for (let l = 0; l < 3; l++) for (let i = 0; i < L[l]; i++) for (let j = 0; j < L[l + 1]; j++) d.a(.12).line(...at(l, i), ...at(l + 1, j)); for (let l = 0; l < 4; l++) for (let i = 0; i < L[l]; i++) { const e = cl(1 - abs(u - l - rnd(l * 9 + i) * .5)); d.a(.45 + .55 * e).c(e > .45).dot(...at(l, i), 1.3 + e * .9) } },
  mic(d, w, k, t) { const x = w / 2, y = k / 2 - 2, v = abs(sin(t * 3.1) * .6 + sin(t * 5.3) * .4); d.w(1.3).box(x - 4, y - 9, 8, 14, 4).ring(x, y, 7.5, .3, PI - .3).line(x, y + 8, x, y + 12).line(x - 4, y + 12, x + 4, y + 12).c(1).fill(x - 2.5, y + 3.5 - 11 * v, 5, 11 * v, 2) },
  ear(d, w, k, t) { for (let i = 0; i < 9; i++) { const q = fr(t * .5 + i / 9), e = 1 - q; d.a(e).fill(w / 2 - 25 + q * 20, k / 2 - 2 - 6 * sin(i * 2.2) * e * .9, 1.6, 4 + 12 * abs(sin(i * 2.2)) * e * .9, .8) } d.a(1).c(1).rows(w / 2 + 2, k / 2 - 6, type(t, [20, 15, 18], 13), 5, 1.7) },
  hold(d, w, k, t) { const u = ease(.2, .28, fr(t / 2.6)) * (1 - ease(.7, .78, fr(t / 2.6))); d.w(1.3).box(w / 2 - 9, k / 2 - 9 + u * 2, 18, 17, 4.5).c(u > .5).dot(w / 2, k / 2 - .5 + u * 2, 2.2 + u); if (u > .5) for (let i = 0; i < 2; i++) { const q = fr(t * 1.2 + i / 2); d.a(1 - q).ring(w / 2, k / 2 + 1.5, 10 + q * 9, -.5, .5).ring(w / 2, k / 2 + 1.5, 10 + q * 9, PI - .5, PI + .5) } },
  pause(d, w, k, t, v) { const gap = { '.5': 7, '.75': 13, '1.3': 22 }[v] || 13, x = w / 2 - gap / 2, u = fr(t / 3); wavyAt(d, x - 2 - 16, k / 2, t); d.a(ease(.35, .5, u)).c(1).w(1.2).line(x + gap + 2, k / 2 - 7, x + gap + 2, k / 2 + 7).a(.5).c(0); for (let q = 2; q < gap; q += 3) d.dot(x + q, k / 2, .7) },
  um(d, w, k, t) { const u = ease(.3, .55, fr(t / 3.4)) * (1 - ease(.92, 1, fr(t / 3.4))); d.fill(w / 2 - 23, k / 2 - 1, 11, 2, 1).fill(w / 2 + 12 - u * 21, k / 2 - 1, 13, 2, 1).a(1 - u).say('um', w / 2, k / 2 + 3, 11).c(1).a(u < .05 || u > .95 ? 0 : 1).w(1.5).line(w / 2 - 9, k / 2 + .5, w / 2 - 9 + 18 * u, k / 2 + .5) },
  newline(d, w, k, t) { const [a, b] = type(t, [26, 17], 15); d.fill(w / 2 - 17, k / 2 - 6, a, 1.9, 1).fill(w / 2 - 17, k / 2 + 5, b, 1.9, 1).c(1).w(1.5).a(a > 25 && b < 16 ? 1 : .25).line(w / 2 + 18, k / 2 - 5, w / 2 + 18, k / 2, w / 2 + 7, k / 2).line(w / 2 + 10, k / 2 - 2.5, w / 2 + 7, k / 2, w / 2 + 10, k / 2 + 2.5) },
  tidy(d, w, k, t) { const u = ease(.2, .5, fr(t / 4)) * (1 - ease(.9, 1, fr(t / 4))); for (let i = 0; i < 44; i++) { const X = w / 2 - 20 + i % 11 * 4, Y = k / 2 - 6 + floor(i / 11) * 4, e = 1 - u; d.c(i % 11 === 10 && u > .9).dot(X + (rnd(i) - .5) * 18 * e, Y + (rnd(i + 99) - .5) * 18 * e, 1.15) } },
  tab(d, w, k, t) { const u = fr(t / 3), a = type(u * 3, [16], 20)[0], e = ease(.55, .68, u); d.fill(w / 2 - 22, k / 2 - 1, a, 2, 1).a(ease(.3, .4, u) * (.35 + .65 * e)).c(e > .5).fill(w / 2 - 4, k / 2 - 1, 25, 2, 1).c(0).a(t * 2 % 2 < 1 ? 1 : 0).fill(w / 2 - 20 + a - 2 + e * 27, k / 2 - 4, 1.2, 8) },
  longer(d, w, k, t) { const l = type(t, [40, 40, 34, 40, 22], 42); d.fill(w / 2 - 20, k / 2 - 10, 13, 1.7, .8).c(1); l.forEach((n, i) => { const o = i ? 0 : 15; d.fill(w / 2 - 20 + o, k / 2 - 10 + i * 4.8, max(0, n - o), 1.7, .8) }) },
  pinyin(d, w, k, t) { const u = fr(t / 3.2), n = floor(cl(u * 2.6) * 4), e = ease(.5, .6, u) * (1 - ease(.94, 1, u)); d.a(1 - e).say('zhong'.slice(0, n + 1), w / 2, k / 2 + 4, 13).a(e).c(1).say('中', w / 2, k / 2 + 8, 22) },
  right(d, w, k, t) { const u = ease(.35, .5, fr(t / 3.4)) * (1 - ease(.93, 1, fr(t / 3.4))); d.say('在', w / 2 - 9, k / 2 + 6, 16).a(1 - u).say('见', w / 2 + 9, k / 2 + 6, 16).a(u).c(1).fill(w / 2 - 17, k / 2 + 10, 34 * u, 1.3) },
  mend(d, w, k, t) { wavy(d, w, k / 2, t, 13, (q, i) => { const bad = i === 6, u = ease(.3, .55, fr(t / 3)) * (1 - ease(.93, 1, fr(t / 3))); d.c(bad); return bad ? 10 - 5 * u : 1.4 + 4.4 * abs(sin(i * 1.1)) }) },
  alone(d, w, k, t) { const x = w / 2, y = k / 2; d.w(1.3).ring(x, y, 11); for (let i = 0; i < 12; i++) { const a = i * .5236 + t * .25; d.a(.5).line(x + 8.2 * cos(a), y + 8.2 * sin(a), x + 9.6 * cos(a), y + 9.6 * sin(a)) } const a = t * .9; d.a(1).c(1).g.beginPath(); d.g.moveTo(x + 6.5 * cos(a), y + 6.5 * sin(a)); d.g.lineTo(x + 2.4 * cos(a + 1.57), y + 2.4 * sin(a + 1.57)); d.g.lineTo(x - 6.5 * cos(a), y - 6.5 * sin(a)); d.g.lineTo(x + 2.4 * cos(a - 1.57), y + 2.4 * sin(a - 1.57)); d.g.fill() },
  fix(d, w, k, t) { const x = w / 2, y = k / 2, a = t * 2; d.w(1.6).ring(x, y, 9, a, a + 2.5).ring(x, y, 9, a + PI, a + PI + 2.5); const good = fr(t / 3) > .5; d.c(1).w(2); good ? d.line(x - 3.5, y, x - .8, y + 2.8, x + 4, y - 2.8) : d.line(x - 2.8, y - 2.8, x + 2.8, y + 2.8).line(x + 2.8, y - 2.8, x - 2.8, y + 2.8) },
  eyes(d, w, k, t) { const q = sin(t * 1.2) * 3, b = fr(t / 3) > .95 ? .1 : 1; for (const s of [-1, 1]) { const x = w / 2 + s * 11; d.c(0).w(1.3).g.beginPath(); d.g.ellipse(x, k / 2, 8, 6.5 * b, 0, 0, 7); d.g.stroke(); if (b === 1) d.c(s > 0).dot(x + q, k / 2, 2.7) } },
  merge(d, w, k, t) { const x = w / 2 - 21, u = fr(t / 2.8); d.w(1.4); for (const s of [-1, 0, 1]) { d.a(.5).g.beginPath(); d.g.moveTo(x, k / 2 + s * 8); d.g.bezierCurveTo(x + 18, k / 2 + s * 8, x + 14, k / 2, x + 28, k / 2); d.g.stroke(); const q = cl(u * 1.5), y = s * 8 * (1 - ease(.25, .95, q)); d.a(1).dot(x + q * 28, k / 2 + y, 1.8) } d.line(x + 28, k / 2, x + 42, k / 2).c(1).dot(x + 28 + 14 * ease(.66, 1, u), k / 2, 3) },
  room(d, w, k, t) { for (let i = 0; i < 5; i++) { const a = i * 1.2566 - 1.57, x = w / 2 + 18 * cos(a), y = k / 2 + 9 * sin(a), on = floor(t * 1.1) % 5 === i; d.a(1).c(0).dot(x, y, 2.4); if (on) { const b = ((i + 2) % 5) * 1.2566 - 1.57, q = ease(.1, .8, fr(t * 1.1)); d.c(1).dot(x + (w / 2 + 18 * cos(b) - x) * q, y + (k / 2 + 9 * sin(b) - y) * q, 1.9) } } },
  pr(d, w, k, t) { const x = w / 2 - 9, u = ease(.1, .6, fr(t / 3)); d.w(1.4).dot(x, k / 2 - 8, 2.4).dot(x, k / 2 + 8, 2.4).line(x, k / 2 - 8, x, k / 2 + 8).dot(x + 18, k / 2 + 8, 2.4).c(1).line(x + 18, k / 2 + 6, x + 18, k / 2 + 6 - 12 * u, x + 18 - 11 * ease(.6, 1, u), k / 2 + 6 - 12 * u).a(ease(.9, 1, u)).line(x + 10, k / 2 - 9.5, x + 6.5, k / 2 - 6, x + 10, k / 2 - 2.5) },
  split(d, w, k, t, v) { const x = w / 2, u = v === 'off' ? 0 : ease(.15, .45, fr(t / 3.6)) * (1 - ease(.9, 1, fr(t / 3.6))), L = [-9, -3, 3, 9]; if (u < .98) d.a(1 - u).fill(x - 9, k / 2 - 9, 18, 18, 3); d.w(1); L.forEach((q, i) => d.a(u).c(i === 3).fill(x + (i % 2 ? 1 : -1) * (4.7 + 7 * u) - 4.2, k / 2 + (i < 2 ? -1 : 1) * (4.7 + 1.8 * u) - 4.2, 8.4, 8.4, 2)); if (v === 'ask' && u > .4) d.c(1).a(u).say('?', x, k / 2 + 4.5, 12) },
  lanes(d, w, k, t, v) { const n = min(7, +v || 7), g = min(6, 22 / n); for (let i = 0; i < n; i++) { const y = k / 2 + (i - (n - 1) / 2) * g, q = fr(t * (.16 + rnd(i) * .14) + rnd(i + 5)); d.a(.25).c(0).fill(w / 2 - 24, y - .5, 48, 1).a(1).c(i === 0).dot(w / 2 - 24 + q * 48, y, min(2, g * .42)) } },
  coin(d, w, k, t, v) { const c = cos(t * 1.5); d.w(1.5).g.beginPath(); d.g.ellipse(w / 2, k / 2, max(1, abs(c) * 10.5), 10.5, 0, 0, 7); d.g.stroke(); if (abs(c) > .45) { d.g.save(); d.g.translate(w / 2, 0); d.g.scale(abs(c), 1); d.c(1).say(+v ? v : '∞', 0, k / 2 + 4.5, +v > 9 ? 12 : 14); d.g.restore() } },
  awake(d, w, k, t) { const x = w / 2, y = k / 2; d.w(1.3).line(x - 10, y + 1, x - 8, y + 11, x + 8, y + 11, x + 10, y + 1, x - 10, y + 1).ring(x + 11, y + 5, 3.2, -1.5, 1.7).c(1).w(1.4); for (let i = 0; i < 3; i++) { d.g.beginPath(); for (let q = 0; q < 9; q++) d.g.lineTo(x - 5 + i * 5 + sin(q * .8 - t * 3 + i) * 1.3, y - 2 - q * 1.1); d.a(.9).g.stroke() } },
  shield(d, w, k, t) { const x = w / 2, y = k / 2, g = d.g, u = fr(t / 3) * 34 - 6; g.beginPath(); g.moveTo(x, y - 11); g.quadraticCurveTo(x + 5, y - 8, x + 9.5, y - 8); g.quadraticCurveTo(x + 10, y + 6, x, y + 11); g.quadraticCurveTo(x - 10, y + 6, x - 9.5, y - 8); g.quadraticCurveTo(x - 5, y - 8, x, y - 11); d.w(1.4); g.stroke(); g.save(); g.clip(); d.a(.22).fill(0, 0, w, k).a(1).c(1).w(2.6).line(x - 17 + u, y + 12, x - 5 + u, y - 12); g.restore() },
  blink(d, w, k, t) { d.fill(w / 2 - 17, k / 2 + 1, 12, 2).fill(w / 2 - 2, k / 2 + 1, 8, 2).c(1).a(t * 1.9 % 2 < 1 ? 1 : 0).fill(w / 2 + 9, k / 2 - 6, 5, 11) },
  still(d, w, k) { d.fill(w / 2 - 17, k / 2 + 1, 12, 2).fill(w / 2 - 2, k / 2 + 1, 8, 2).c(1).fill(w / 2 + 9, k / 2 - 6, 5, 11) },
  picture(d, w, k, t) { const x = w / 2 - 17, y = k / 2 - 10; d.w(1.2).box(x, y, 34, 20, 3).c(1).dot(x + 25, y + 6 + sin(t) * .8, 2.4).c(0).g.save(); d.g.beginPath(); d.g.rect(x + 1, y + 1, 32, 18); d.g.clip(); d.a(.8).g.beginPath(); d.g.moveTo(x, y + 20); d.g.lineTo(x + 10 + sin(t * .6) * 1.5, y + 8); d.g.lineTo(x + 17, y + 16); d.g.lineTo(x + 23, y + 11); d.g.lineTo(x + 34, y + 20); d.g.fill(); d.g.restore() },
  erase(d, w, k, t) { const u = fr(t / 3.4) * 1.25, x = w / 2 - 20 + cl(u) * 40; for (let i = 0; i < 40; i++) { const X = w / 2 - 20 + i % 10 * 4.4, Y = k / 2 - 6 + floor(i / 10) * 4, q = cl((x - X) / 8); d.a(1 - q).dot(X + q * 3, Y - q * 4 * rnd(i), 1.2) } d.a(u < 1 ? 1 : 0).c(1).fill(x, k / 2 - 9, 3.4, 18, 1.4) },
  exports(d, w, k, t) { const u = ease(.1, .6, fr(t / 2.4)); d.w(1.2); for (let i = 0; i < 9; i++) d.a(.4 + .6 * (floor(t * 2) % 9 === i)).fill(w / 2 - 20 + i % 3 * 7, k / 2 - 8 + floor(i / 3) * 6, 5.4, 4.2, 1); d.a(1 - ease(.7, 1, fr(t / 2.4))).c(1).w(1.7).line(w / 2 + 5, k / 2, w / 2 + 10 + 9 * u, k / 2).line(w / 2 + 6 + 9 * u, k / 2 - 4, w / 2 + 10 + 9 * u, k / 2, w / 2 + 6 + 9 * u, k / 2 + 4) },
  days(d, w, k, t) { for (let i = 0; i < 28; i++) { const on = rnd(i + 3) > .45, e = floor(t * 7) % 34 === i; d.c(e).a(on || e ? 1 : .22).dot(w / 2 - 15 + i % 7 * 5, k / 2 - 8 + floor(i / 7) * 5.2, 1.6 + e * .6) } },
  phone(d, w, k, t) { const x = w / 2 + 11, y = k / 2, u = fr(t / 2); d.w(1.2).box(x - 6, y - 10, 12, 20, 3).fill(x - 1.5, y + 7, 3, 1).box(w / 2 - 25, y - 8, 22, 14, 2).fill(w / 2 - 18, y + 8, 8, 1.2).c(1); for (let i = 0; i < 3; i++) { const q = fr(u + i / 3); d.a(sin(q * PI)).dot(w / 2 - 2 + q * 6, y - 1, 1.2) } },
  /** This computer and a phone that finds it: '' reads the code, 'joining' they talk, 'away' nobody answers. */
  reach(d, w, k, t, v) {
    const x = w / 2 - 17, y = k / 2 - 13, px = x + 22, py = y + 6, g = d.g, away = v === 'away', cut = (a, b, c, e, r) => { g.globalCompositeOperation = 'destination-out'; g.globalAlpha = 1; g.beginPath(); g.roundRect(a, b, c, e, r); g.fill(); g.globalCompositeOperation = 'source-over'; d.a(1) }
    d.c(0).a(away ? .35 : 1).w(.45).box(x, y, 29, 20, 2.6).fill(x + 6, y + 24, 10, 1.3, .6).fill(x + 10, y + 20, 2, 4)
    if (v === 'joining') d.rows(x + 4, y + 5, type(t, [13, 9, 11], 12), 4.4, 1.5)
    else if (!away) { for (const [a, b] of [[0, 0], [8, 0], [0, 8]]) { d.fill(x + 4 + a, y + 3.5 + b, 5.6, 5.6, 1.1); cut(x + 5.2 + a, y + 4.7 + b, 3.2, 3.2, .5); d.dot(x + 6.8 + a, y + 6.3 + b, .6) } for (let i = 0; i < 9; i++) if (rnd(i + 5) > .35) d.fill(x + 12 + i % 3 * 2, y + 11.5 + floor(i / 3) * 2, 1.4, 1.4, .3) }
    cut(px - 1.5, py - 1.5, 15, 25, 4)
    d.c(0).w(.45).box(px, py, 12, 22, 2.8).fill(px + 4, py + 18.6, 4, 1, .5).c(1)
    if (v === 'joining') { for (let i = 0; i < 5; i++) { const q = fr(t * .4 + i / 5), e = sin(q * PI), a = 1 - q; d.a(min(1, e * 2)).dot(a * a * (px + 6) + 2 * a * q * (px + 6) + q * q * (x + 13), a * a * (py - 3) + 2 * a * q * (y - 12) + q * q * (y - 2.5), .9) } d.a(1).w(1).line(px + 3.2, py + 10, px + 5.2, py + 12.2, px + 8.8, py + 7.4) }
    else if (away) { d.dot(px + 6, py + 13, .9); for (let i = 1; i < 4; i++) d.a(ease(.1, 1, sin(t * 2 - i * .9) * .5 + .5)).w(.6).ring(px + 6, py + 13, i * 2.5, -PI * .76, -PI * .24) }
    else { const q = .5 - .5 * cos(t * 1.7); d.fill(px + 2, py + 4 + q * 9, 8, 1.3, .6).fill(x + 2.4, y + 3 + q * 13, 17, .9, .4) }
  },
  wifi(d, w, k, t) { const x = w / 2, y = k / 2 + 8, u = t * 1.6; d.dot(x, y, 2).w(2.1); for (let i = 1; i < 4; i++) d.c(i === 3).a(.3 + .7 * ease(.1, 1, sin(u - i * .8))).ring(x, y, i * 5.4, -PI * .76, -PI * .24) },
  touch(d, w, k, t) { const x = w / 2, y = k / 2, u = fr(t / 2.4), q = ease(.15, .45, u); d.w(1.2).box(x - 20, y - 11, 40, 22, 3); const a = x - 9 + 15 * q, b = y + 4 - 8 * q; d.c(1); if (u > .5) d.a(1 - ease(.5, .85, u)).w(1.4).ring(a, b, 2 + 9 * ease(.5, .85, u)); d.a(1).c(0).hand(a, b) },
  /** How long it waits: the ring runs out, or goes round for ever. */
  rest(d, w, k, t, v) { const x = w / 2, y = k / 2, n = 40, never = v === '0', u = never ? 1 : 1 - fr(t / ({ 10: 2, 30: 2.6, 60: 3.2, 300: 4, 600: 5, 1800: 6.5, 3600: 8 }[v] || 5)); for (let i = 0; i < n; i++) { const a = i / n * PI * 2 - PI / 2, on = never || i / n < u, e = never ? .5 + .5 * sin(i * .32 - t * 2.2) : i / n > u - .05 ? 1 : 0; d.c(on).a(on ? 1 : .22).dot(x + 11 * cos(a), y + 11 * sin(a), on ? .85 + e * .55 : .6) } d.c(0).a(1).w(1.3); if (never) for (const s of [-1, 1]) d.ring(x + s * 2.9, y, 2.6, 0, PI * 2); else d.line(x, y, x, y - 6).line(x, y, x + 6 * sin(u * PI * 2), y - 6 * cos(u * PI * 2)) },
  qr(d, w, k, t) { const x = w / 2 - 10.5, y = k / 2 - 10.5; for (let i = 0; i < 49; i++) { const a = i % 7, b = floor(i / 7); if ((a < 3 && b < 3) || (a > 3 && b < 3) || (a < 3 && b > 3)) continue; d.a(rnd(i + floor(t * .8 + rnd(i))) > .5 ? 1 : .1).fill(x + a * 3, y + b * 3, 2.4, 2.4, .6) } d.a(1).w(1.5); for (const [a, b] of [[0, 0], [12.5, 0], [0, 12.5]]) d.box(x + a, y + b, 7.5, 7.5, 2).fill(x + a + 2.6, y + b + 2.6, 2.4, 2.4, .6); d.c(1).a(.9).fill(x - 4, y + (sin(t * 1.7) * .5 + .5) * 20, 29, 1.2) },
  slash(d, w, k, t) { const [a, b] = type(t, [12, 16], 16); d.c(1).w(2.2).line(w / 2 - 17, k / 2 + 7, w / 2 - 11, k / 2 - 7).c(0).fill(w / 2 - 6, k / 2 - 1, a, 2, 1).a(.4).fill(w / 2 + 9, k / 2 - 1, b, 2, 1) },
  rack(d, w, k, t) { for (let i = 0; i < 3; i++) { const x = w / 2 - 33 + i * 24; d.c(0).a(1).w(1.1).box(x, k / 2 - 9, 18, 8, 2).box(x, k / 2 + 1, 18, 8, 2); for (let j = 0; j < 2; j++) { const on = rnd(floor(t * 3 + i * 3 + j) + i) > .5; d.c(on).a(on ? 1 : .4).dot(x + 4, k / 2 - 5 + j * 10, 1.3).c(0).a(.5).fill(x + 8, k / 2 - 5.5 + j * 10, 7, 1) } if (i < 2) { d.a(.4).fill(x + 18.5, k / 2 - .5, 5, 1); d.c(1).a(1).dot(x + 18.5 + fr(t * .8 + i * .5) * 5, k / 2, 1.2) } } },
  cloud(d, w, k, t) { const x = w / 2, y = k / 2 + 3, g = d.g; g.beginPath(); g.arc(x - 8, y, 5.5, PI * .5, PI * 1.45); g.arc(x - 1, y - 4, 7.5, PI * 1.08, PI * 1.85); g.arc(x + 9, y, 5.5, PI * 1.45, PI * .5); g.closePath(); d.w(1.4); g.stroke(); d.a(.2); g.fill(); d.c(1); for (let i = 0; i < 4; i++) { const q = fr(t * .5 + i / 4); d.a(sin(q * PI)).dot(x - 6 + i * 4, y + 11 - q * 13, 1.2) } },
  drop(d, w, k, t) { const u = ease(.3, .42, fr(t / 2.6)) * (1 - ease(.6, .72, fr(t / 2.6))); d.c(1).fill(w / 2 - 17 + u, k / 2 - 8 + u * .6, 34 - u * 2, 13 - u, 6.5).c(0).a(.75).fill(w / 2 - 8, k / 2 + 9.5, 16, 1.6, .8) },
  laptop(d, w, k, t, v) { const x = w / 2, y = k / 2 - 2; d.w(1.5).box(x - 14, y - 10, 28, 18, 2.5).fill(x - 19, y + 9.5, 38, 2.6, 1.3); const l = type(t, [13, 17, 9], 11); d.c(1); l.forEach((n, i) => n > 0 && d.fill(x - 10, y - 5.5 + i * 4.3, n, 1.7, .8)) },
  tower(d, w, k, t, v) { const x = w / 2, y = k / 2; d.w(1.5); for (let i = 0; i < 3; i++) { const Y = y - 11.5 + i * 8; d.c(0).a(1).box(x - 15, Y, 30, 6.4, 2); for (let j = 0; j < 3; j++) { const on = rnd(floor(t * 2.2 + j * .4 + i) + i * 7 + j) > .4; d.c(1).a(on ? 1 : .25).dot(x - 10.5 + j * 3.4, Y + 3.2, 1.1) } d.c(0).a(.6).fill(x + 2, Y + 2.5, 9, 1.3, .6) } },
  slot(d, w, k, t) { const x = w / 2, y = k / 2, u = .5 + .5 * sin(t * 1.8); d.w(1.4); for (let i = 0; i < 20; i++) d.a(.35 + .5 * (.5 + .5 * sin(i * .63 - t * 2.4))).ring(x, y, 11.5, i * .314, i * .314 + .17); d.c(1).a(1).fill(x - 5.5 - u * .6, y - 1.1, 11 + u * 1.2, 2.2, 1.1).fill(x - 1.1, y - 5.5 - u * .6, 2.2, 11 + u * 1.2, 1.1) },
  plug(d, w, k, t) { const u = ease(.2, .5, fr(t / 3)) * (1 - ease(.9, 1, fr(t / 3))), a = w / 2 - 9 + u * 5, b = w / 2 + 9 - u * 2; d.w(1.6).line(0, k / 2, a - 6, k / 2).fill(a - 6, k / 2 - 6, 8, 12, 3).line(a + 2, k / 2 - 3, a + 6, k / 2 - 3).line(a + 2, k / 2 + 3, a + 6, k / 2 + 3).box(b, k / 2 - 6, 8, 12, 3).line(b + 8, k / 2, w, k / 2); if (u > .9) { d.c(1); for (let i = 0; i < 5; i++) d.dot(b + 9 + fr(t * .7 + i / 5) * (w / 2 - 17), k / 2, 1.7) } },
  bars(d, w, k, t) { const n = floor(w / 5); for (let i = 0; i < n; i++) { const v = 3 + 17 * (.5 + .5 * sin(i * .55 + sin(t * .5) + t * .35)) * (.55 + .45 * rnd(i)); d.c(i === n - 1).fill(i * 5 + 1, k - 3 - v, 3, v, 1) } },
  who(d, w, k, t) { const n = 5; for (let i = 0; i < n; i++) { const x = w / 2 + (i - 2) * 12, y = k / 2 + sin(t * 2 - i * .8) * 1.6, on = floor(t * .9) % n === i; d.c(on).w(1.2); on ? d.dot(x, y, 4.8) : d.ring(x, y, 4.2) } },
  keys(d, w, k, t) { const c = floor((w - 4) / 10); for (let i = 0; i < c * 2; i++) { const on = rnd(floor(t * 3) + 1) * c * 2 | 0; d.w(1).c(on === i).a(on === i ? 1 : .55); (on === i ? d.fill : d.box).call(d, 3 + i % c * 10 + (i >= c ? 3 : 0), k / 2 - 9 + floor(i / c) * 10, 7.5, 7.5, 2) } },
}
function wavyAt(d, x, c, t) { for (let i = 0; i < 6; i++) { const v = 2 + 6 * abs(sin(i * 1.3 + t * 3)); d.fill(x + i * 3, c - v, 1.6, v * 2, .8) } }

/** A picture for Settings. `on` false: it rests and lies low. */
export const art = (name, arg = '', on = true, tint = '') => h`<canvas class="art" data-art="${name}" data-arg="${arg}" ${on ? '' : 'data-off'} ${tint ? h`style="accent-color:${tint}"` : ''} aria-hidden="true"></canvas>`
export const hasArt = k => k in ART

ART.talk = ART.remark
/** What belongs together has one colour. */
const TONE = { dusk: '#4038f0', sea: '#0086d1', moss: '#00995a', plum: '#9a1ff0', ember: '#ff4310', sky: '#0b57ff' }
const OF = Object.fromEntries(Object.entries({
  dusk: 'wave size hands2 tongue style format cite notes past', sea: 'chatbox last scout branch wifi phone touch rest qr cloud picture globe plug reach', moss: 'talk adds retry fix eyes merge room pr split lanes who awake alone coin check laptop tower',
  plum: 'speak often voice pace quick model mic ear hold pause um newline tidy', ember: 'rise bell ping ask cross remark tab longer pinyin right mend erase shield', sky: 'here out edge chrome key chat term folder wrap blink still exports days slash keys bars slot',
}).flatMap(([k, l]) => l.split(' ').map(a => [a, k])))
const tones = new Map(), one = document.createElement('canvas').getContext('2d', { willReadFrequently: true })
const rgb = c => { let v = tones.get(c); if (!v) { one.clearRect(0, 0, 1, 1); one.fillStyle = c; one.fillRect(0, 0, 1, 1); v = [...one.getImageData(0, 0, 1, 1).data].slice(0, 3); tones.set(c, v) } return v }
const blend = (a, b, k) => `rgb(${a.map((e, i) => Math.round(e + (b[i] - e) * k))})`
/** The two colours of a picture: its body and what matters in it. */
function pair(el, css, off) {
  const text = rgb(css.color), dark = text[1] > 128, ground = dark ? [30, 30, 29] : [255, 255, 255], own = rgb(el.dataset.art === 'drop' ? css.accentColor : TONE[OF[el.dataset.art] || 'dusk']), act = dark ? own.map(e => e + (255 - e) * .22) : own
  return off ? [blend(text, ground, .4), blend(act, ground, .12)] : [blend(text, act, .04), blend(act, ground, 0)]
}

/** Pictures that go over the whole width by themselves. */
const WIDE = new Set(['wave', 'keys', 'bars']), fits = new Map(), test = Object.assign(document.createElement('canvas'), { width: 3, height: 3 }).getContext('2d', { willReadFrequently: true })
function fit(name, arg, N, w, k) {
  if (name === 'size') arg = +arg > 5 ? '17' : '1.22'; else if (name === 'pause') arg = '1.3'; else if (name === 'split') arg = 'auto'
  const key = name + '|' + arg + '|' + w + '|' + k; if (fits.has(key)) return fits.get(key)
  const W = Math.round(N * 2), K = 84; test.canvas.width = W; test.canvas.height = K; test.lineCap = test.lineJoin = 'round'
  for (let i = 0; i < 16; i++) { test.globalCompositeOperation = 'source-over'; test.setTransform(2, 0, 0, 2, 0, 15); test.globalAlpha = 1; test.lineWidth = 1.9; test.fillStyle = test.strokeStyle = INK; ART[name]?.(pen(test), N, 27, .2 + i * .41, arg) }
  const d = test.getImageData(0, 0, W, K).data; let a = W, b = 0, c = K, e = 0
  for (let y = 0; y < K; y++) for (let x = 0; x < W; x++) if (d[(y * W + x) * 4 + 3] > 90) { a = min(a, x); b = max(b, x); c = min(c, y); e = max(e, y) }
  if (b <= a) return [k / 27, 0, 0]
  const g = [a, b + 1].map(v => v / 2), h = [c, e + 1].map(v => (v - 15) / 2), big = min(k * .71 / (h[1] - h[0]), w * .84 / (g[1] - g[0]), k / 27 * 2.3), v = [big, w / 2 - big * (g[0] + g[1]) / 2, k * .53 - big * (h[0] + h[1]) / 2]
  fits.set(key, v); return v
}

// ---- keeps them going: only those in sight, and only while they have something to say
const all = new Map(), seen = new IntersectionObserver(l => { for (const e of l) { const x = all.get(e.target); if (x) { x.near = e.isIntersecting; if (x.near) x.fresh = performance.now() } } go() }, { rootMargin: '40px' })
const sized = new ResizeObserver(l => { for (const e of l) { const x = all.get(e.target); if (x) x.fresh = performance.now() } go() })
const still = matchMedia('(prefers-reduced-motion: reduce)')
let run = 0, was = 0, slow = 0
function paint(el, x, now) {
  const cw = el.clientWidth, ch = el.clientHeight; if (cw < 12 || ch < 12) return false
  const z = min(3, devicePixelRatio || 1), P = max(2.3, min(3.6, min(ch, cw) / 46)), name = el.dataset.art + '|' + el.dataset.arg, off = 'off' in el.dataset, w = Math.round(cw / P), k = Math.round(ch / P), css = getComputedStyle(el), skin = css.color + css.accentColor
  if (x.w !== w || x.k !== k || x.z !== z) {
    Object.assign(x, { w, k, z, v: new Float32Array(w * k), c: new Float32Array(w * k) })
    x.s = Object.assign(document.createElement('canvas'), { width: w, height: k }); x.g = x.s.getContext('2d', { willReadFrequently: true }); el.width = Math.round(cw * z); el.height = Math.round(ch * z); x.o = el.getContext('2d'); x.fresh = now
  }
  if (x.name !== name || x.off !== off || x.skin !== skin) { x.name = name; x.off = off; x.skin = skin; x.fresh = now }
  const pick = el.closest('.vzk1,.ac0 button'), moves = !still.matches && (x.hot || !off && (!pick || pick.matches('[aria-checked=true],:has(:checked)'))), dt = min(.1, (now - (x.last || now)) / 1000); x.last = now
  if (!moves && now - x.fresh > 1500) return false
  x.t ??= 1.3; if (moves) x.t += dt
  const ease1 = still.matches ? 1 : 1 - Math.exp(-dt * 11 - .02), g = x.g
  g.globalCompositeOperation = 'source-over'; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, w, k); g.globalAlpha = 1; g.lineCap = g.lineJoin = 'round'; g.fillStyle = g.strokeStyle = INK
  const wide = WIDE.has(el.dataset.art), N = wide ? 27 * w / k : max(64, 27 * w / k), [big, X, Y] = wide ? [k / 27, 0, 0] : fit(el.dataset.art, el.dataset.arg, N, w, k)
  g.setTransform(big, 0, 0, big, X, Y); g.lineWidth = 1.9; ART[el.dataset.art]?.(pen(g), N, 27, still.matches ? 1.6 : x.t, el.dataset.arg); g.globalAlpha = 1
  const d = g.getImageData(0, 0, w, k).data, { v, c, o } = x, W = el.width / w, H = el.height / k, R = min(W, H) * .64, l = [new Path2D(), new Path2D()]; let left = 0
  for (let j = 0, i = 0; j < k; j++) for (let n = 0; n < w; n++, i++) {
    const a = d[i * 4 + 3] / 255, e = a - v[i]; v[i] += e * ease1; if (abs(e) > left) left = abs(e); if (a > .05) c[i] += (d[i * 4] / 255 - c[i]) * (v[i] < .1 ? 1 : ease1)
    if (v[i] < .04) continue
    const light = .92 + .08 * sin(n * .1 + j * .14 - x.t * 1.6), r = R * Math.sqrt(min(1, v[i])) * (off ? .84 : light), q = l[c[i] > .5 ? 1 : 0], X1 = (n + .5) * W, Y1 = (j + .5) * H
    q.moveTo(X1 + r, Y1); q.arc(X1, Y1, r, 0, 7)
  }
  const two = pair(el, css, off); o.clearRect(0, 0, el.width, el.height); for (let i = 0; i < 2; i++) { o.fillStyle = two[i]; o.fill(l[i]) }
  return moves || left > .01
}
function go() { if (!run) run = requestAnimationFrame(step) }
function step(now) {
  run = 0; if (now - was < (slow > 9 ? 31 : 15)) return go(); was = now
  let more = false; const t = performance.now()
  for (const [el, x] of all) { if (!el.isConnected) { seen.unobserve(el); sized.unobserve(el); all.delete(el); continue } if (x.near) more = paint(el, x, now) || more }
  slow += (performance.now() - t - slow) * .1
  if (more && !resting()) go(); else if (more) setTimeout(go, 400)
}
export const pace = () => slow
/** Called after each drawing of the page. */
export function arts() {
  for (const el of document.querySelectorAll('canvas.art')) if (!all.has(el)) { all.set(el, {}); seen.observe(el); sized.observe(el) }
  if (all.size) { for (const x of all.values()) x.fresh = max(x.fresh || 0, performance.now() - 1200); go() }
}
let hot = null
document.addEventListener('pointermove', e => {
  const el = e.target.closest?.('.vzk1,.vzt0,.vzp0,.vzm,.ac0 button')?.querySelector('canvas.art'), x = el && all.get(el)
  if (hot && hot !== x) { hot.hot = false; hot = null } if (!x) return
  hot = x; x.hot = true; go()
}, { passive: true })
document.addEventListener('pointerleave', () => { if (hot) { hot.hot = false; hot = null } })
addEventListener('focus', go)
