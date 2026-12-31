// Sounds to work by, made the way they come about: drops that ring, bubbles that rise, a sea that breaks and draws back.
// Each is a bed without a seam and, for some, single things (a thunder, a bird) that come now and then. Worked out once, beside the page.
function make(name, R) {
  let s = 7; for (const c of name) s = s * 31 + c.charCodeAt(0) >>> 0
  const rnd = () => (s = s + 0x6D2B79F5 | 0, ((t => { t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return (t ^ t >>> 14) >>> 0 })(s)) / 4294967296)
  const T = 6.283185307, r = () => rnd() * 2 - 1, span = (a, b) => a + rnd() * (b - a), pow = (a, b) => a * (b / a) ** rnd()
  const blank = sec => [new Float32Array(sec * R | 0), new Float32Array(sec * R | 0)]
  const pink = n => { const a = new Float32Array(n); let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0; for (let i = 0; i < n; i++) { const w = r(); b0 = .99886 * b0 + w * .0555179; b1 = .99332 * b1 + w * .0750759; b2 = .969 * b2 + w * .153852; b3 = .8665 * b3 + w * .3104856; b4 = .55 * b4 + w * .5329522; b5 = -.7616 * b5 - w * .016898; a[i] = (b0 + b1 + b2 + b3 + b4 + b5 + w * .5362) * .11 } return a }
  const brown = n => { const a = new Float32Array(n); let v = 0; for (let i = 0; i < n; i++) { v = v * .9985 + r() * .018; a[i] = v } return filt(filt(a, 'high', 52, .7), 'high', 38, .7) }       // what no speaker can give is left out
  /** A filter whose pitch may wander: `f` and `q` are numbers or functions of the time in seconds. */
  const filt = (a, type, f, q = .7) => {
    let x = 0, y = 0; const go = typeof f === 'function'; let g = 0, k = 1 / q, d = 0
    for (let i = 0; i < a.length; i++) {
      if (!(i & 63) && (go || !i)) { g = Math.tan(Math.PI * Math.min(.45, (go ? f(i / R) : f) / R)); d = 1 / (1 + g * (g + k)) }
      const v3 = a[i] - y, v1 = d * (x + g * v3), v2 = y + g * v1; x = 2 * v1 - x; y = 2 * v2 - y
      a[i] = type === 'low' ? v2 : type === 'high' ? a[i] - k * v1 - v2 : v1 * k
    }
    return a
  }
  const shape = (a, f) => { let g = 0, to = f(0); for (let i = 0; i < a.length; i++) { if (!(i & 63)) { g = to; to = f((i + 64) / R) } a[i] *= g + (to - g) * (i & 63) / 64 } return a }
  /** Slow and never the same twice, yet the same at both ends of the loop. */
  const drift = (sec, ...per) => { const l = per.map(n => [n, rnd() * T, span(.6, 1)]), z = l.reduce((a, x) => a + x[2], 0); return t => l.reduce((a, [n, p, v]) => a + v * Math.sin(T * n * t / sec + p), 0) / z }
  /** Noise for both ears, with the end faded into the beginning. `f` works on three seconds more than are kept. */
  const bed = (sec, f, to, v = 1) => { const n = to[0].length, x = 3 * R; for (let c = 0; c < 2; c++) { const a = f(n + x, c); for (let i = 0; i < n; i++) to[c][i] += v * (i < x ? a[i] * Math.sqrt(i / x) + a[n + i] * Math.sqrt(1 - i / x) : a[i]) } return to }
  /** One ringing thing, set down anywhere; what runs over the end comes in at the start. */
  const ring = (to, at, f, tau, v, pan = r() * .8, rise = 0, atk = .0006) => {
    const n = to[0].length, len = Math.min(n, tau * 7 * R | 0), l = v * Math.sqrt((1 - pan) / 2), m = v * Math.sqrt((1 + pan) / 2), p0 = rnd() * T; let p = p0, e = 1; const k = Math.exp(-1 / (tau * R)), up = atk * R
    for (let i = 0, j = at * R | 0; i < len; i++, j++) { const u = Math.sin(p) * e * (i < up ? i / up : 1); p += T * f * (1 + rise * i / (tau * R)) / R; e *= k; const q = j % n; to[0][q] += u * l; to[1][q] += u * m }
  }
  const room = (a, wet = .25, size = 1, damp = .45) => {      // a small, soft echo of the place
    const n = a[0].length, src = a.map(x => x.slice())
    for (let c = 0; c < 2; c++) for (const [j, d] of [1557, 1617, 1491, 1422, 1277].entries()) {
      const len = d * size * R / 44100 + c * 23 + j | 0, b = new Float32Array(len); let q = 0, lp = 0
      for (let turn = 0; turn < 2; turn++) for (let i = 0; i < n; i++) { const y = b[q]; lp = y * (1 - damp) + lp * damp; b[q] = src[c][i] * .6 + src[1 - c][i] * .2 + lp * .8; if (++q === len) q = 0; if (turn) a[c][i] += y * wet * .32 }
    }
    return a
  }
  const each = (a, f) => { for (const x of a) f(x); return a }
  const SOUND = {
    rain() {
      const a = blank(24), d = drift(24, 1, 2, 3)
      bed(24, n => filt(filt(pink(n), 'high', 320, .6), 'low', t => 4300 + 700 * d(t), .5), a, .5)
      bed(24, n => filt(brown(n), 'low', 230, .5), a, .3)
      for (let i = 0; i < 24 * 420; i++) ring(a, rnd() * 24, pow(1300, 5600), span(.0014, .005), .02 + .22 * rnd() ** 7)
      for (let i = 0; i < 24 * 17; i++) ring(a, rnd() * 24, pow(420, 1250), span(.007, .022), .03 + .17 * rnd() ** 4, undefined, .35)
      return { bed: room(a, .2, 1, .6) }
    },
    storm() {
      const a = blank(24), d = drift(24, 1, 2, 5)
      bed(24, n => shape(filt(filt(pink(n), 'high', 180, .6), 'low', t => 3000 + 900 * d(t), .5), t => .8 + .2 * d(t)), a, .72)
      bed(24, n => filt(brown(n), 'low', 170, .5), a, .5)
      for (let i = 0; i < 24 * 260; i++) ring(a, rnd() * 24, pow(700, 3400), span(.002, .008), .02 + .16 * rnd() ** 6)
      const hits = [0, 1, 2, 3].map(() => {
        const sec = span(8, 11), b = blank(sec), l = Array.from({ length: 7 }, (_, i) => [i ? span(.2, 4.6) : .15, span(.35, 1) / (1 + i * .16), span(.5, 1.7)])
        for (let c = 0; c < 2; c++) {
          const x = brown(b[0].length), y = pink(b[0].length), env = t => l.reduce((v, [at, g, tau]) => v + (t > at ? g * Math.min(1, (t - at) / .09) * Math.exp(-(t - at) / tau) : 0), 0) * Math.min(1, (sec - t) / 1.5)
          filt(x, 'low', t => 90 + 260 * Math.exp(-t / 1.6), .7); filt(y, 'low', t => 120 + 800 * Math.exp(-t / .7), .6)
          shape(x, env); shape(y, env); for (let i = 0; i < x.length; i++) b[c][i] = x[i] * 6 + y[i] * 1.5
        }
        return room(b, .5, 1.9, .7)
      })
      return { bed: room(a, .22, 1.3, .6), hits, every: [16, 48], first: 5, v: .85 }
    },
    waves() {
      const sec = 38, a = blank(sec), l = [[0, 9.2, 1], [8.7, 10.4, .72], [18.4, 9.6, .95], [27.6, 10.4, .82]]
      // u: where in its life a wave is. It swells, breaks, and runs back over the sand.
      const wave = (t, f) => l.reduce((v, [at, long, g]) => v + [0, sec, -sec].reduce((w, o) => { const u = (t - at + o) / long; return w + (u > -.25 && u < 1.15 ? g * f(u) : 0) }, 0), 0)
      const swell = t => wave(t, u => u < .32 ? Math.exp(-(((u - .32) / .2) ** 2)) : Math.exp(-(u - .32) / .2)), wash = t => wave(t, u => u < .36 ? Math.exp(-(((u - .36) / .07) ** 2)) : Math.exp(-(u - .36) / .24) * Math.max(0, Math.min(1, (1.15 - u) * 4)))
      bed(sec, n => { const x = pink(n); return shape(filt(x, 'low', t => 260 + 1500 * swell(t % sec), .5), t => .16 + swell(t % sec)) }, a, .95)
      bed(sec, (n, c) => { const x = filt(pink(n), 'high', 700, .6); return shape(filt(x, 'low', t => 1500 + 3600 * wash((t + c * .16) % sec), .5), t => .02 + wash((t + c * .16) % sec)) }, a, .62)
      bed(sec, n => filt(brown(n), 'low', 120, .5), a, .35)
      for (let i = 0; i < 5200; i++) { const t = rnd() * sec; if (rnd() < wash(t)) ring(a, t, pow(1500, 5200), span(.001, .004), .012 + .05 * rnd() ** 3) }
      return { bed: room(a, .2, 1.7, .6) }
    },
    stream() {
      const a = blank(22), d = drift(22, 1, 3, 4)
      bed(22, n => shape(filt(filt(pink(n), 'high', 260, .6), 'low', 1900, .5), t => .8 + .2 * d(t)), a, .3)
      for (let i = 0; i < 22 * 95; i++) { const f = pow(330, 2300); ring(a, rnd() * 22, f, Math.min(.05, 13 / f) * span(.7, 1.5), (.02 + .17 * rnd() ** 3.4) * (600 / f) ** .3, undefined, span(.03, .22), .003) }
      for (let i = 0; i < 22 * 5; i++) { const f = pow(190, 420); ring(a, rnd() * 22, f, span(.03, .06), span(.05, .16), undefined, span(.1, .3), .006) }
      return { bed: room(a, .25, 1.1, .5) }
    },
    wind() {
      const a = blank(34), g = drift(34, 1, 2, 3, 5), k = drift(34, 2, 5, 7), force = t => .5 + .5 * g(t)
      bed(34, (n, c) => shape(filt(pink(n), 'band', t => 250 + 330 * force(t + c * .5) + 60 * k(t), .8), t => .16 + .95 * force(t + c * .5) ** 1.5), a, 1.15)
      bed(34, (n, c) => shape(filt(pink(n), 'band', t => 620 + 420 * force(t + c * .3), 3.2), t => .22 * force(t + c * .3) ** 2.6), a, .7)
      bed(34, n => filt(brown(n), 'low', 160, .5), a, .42)
      bed(34, (n, c) => shape(filt(filt(pink(n), 'high', 1900, .6), 'low', 4600, .5), t => .5 * force(t - .7 + c * .2) ** 3 * (.8 + .2 * k(t * 3))), a, .55)     // leaves
      return { bed: room(a, .2, 1.8, .6) }
    },
    birds() {
      const a = blank(30), g = drift(30, 1, 2, 3)
      bed(30, (n, c) => shape(filt(filt(pink(n), 'high', 500, .6), 'low', 2600, .5), t => .5 + .4 * g(t + c)), a, .16); bed(30, n => filt(brown(n), 'low', 260, .5), a, .16)
      const KIN = [{ f: 3300, n: [3, 6], gap: [.11, .16], d: [.05, .08], k: [-.18, .12] }, { f: 2500, n: [2, 3], gap: [.24, .34], d: [.14, .24], k: [-.12, .2] }, { f: 4100, n: [6, 11], gap: [.06, .08], d: [.028, .045], k: [.1, .3] }, { f: 1900, n: [2, 4], gap: [.3, .42], d: [.18, .28], k: [-.08, -.02] }, { f: 2900, n: [4, 7], gap: [.13, .22], d: [.06, .13], k: [-.3, .34] }]
      const hits = Array.from({ length: 12 }, (_, i) => {
        const q = KIN[i % KIN.length], b = blank(3.2), pan = r() * .85, far = span(.35, 1), base = q.f * span(.92, 1.08); let at = .05
        for (let j = 0, n = Math.round(span(...q.n)); j < n && at < 2; j++) {
          const d = span(...q.d), k = span(...q.k), f0 = base * (1 + .07 * r()), warble = span(0, .02), len = d * R | 0, i0 = at * R | 0; let p = 0
          for (let m = 0; m < len; m++) { const u = m / len, f = f0 * (1 + k * (u - .5) + warble * Math.sin(T * 32 * m / R)); p += T * f / R; const v = Math.sin(Math.PI * u) ** 1.4 * far * .3 * (Math.sin(p) + .1 * Math.sin(2 * p)); b[0][i0 + m] += v * Math.sqrt((1 - pan) / 2); b[1][i0 + m] += v * Math.sqrt((1 + pan) / 2) }
          at += span(...q.gap)
        }
        each(b, x => filt(x, 'low', 3000 + 3500 * far, .6)); return room(b, .9, 1.7, .45)
      })
      return { bed: room(a, .3, 1.8, .6), hits, every: [.8, 5.5], first: .6, v: .6 }
    },
    night() {
      const a = blank(26), g = drift(26, 1, 2)
      bed(26, n => shape(filt(pink(n), 'low', 700, .5), t => .7 + .3 * g(t)), a, .2); bed(26, n => filt(brown(n), 'low', 180, .5), a, .2)
      for (const [f, per, n, v, pan] of [[3350, 1.3, 3, .05, -.6], [3620, 1.625, 4, .034, .55], [3120, 2.166, 3, .042, .15], [3840, .867, 2, .016, -.2], [3480, 1.857, 4, .02, .85]]) {
        const turns = Math.round(26 / per), off = rnd() * per
        for (let i = 0; i < turns; i++) { if (rnd() < .12) continue; for (let j = 0; j < n; j++) { const at = off + i * 26 / turns + j * .043 + span(0, .004), len = .031 * R | 0; let p = 0; for (let m = 0, q = at * R | 0; m < len; m++, q++) { p += T * f * (1 - .012 * m / len) / R; const u = Math.sin(p) * Math.sin(Math.PI * m / len) ** 1.2 * v * (.8 + .2 * j / n); a[0][q % a[0].length] += u * Math.sqrt((1 - pan) / 2); a[1][q % a[0].length] += u * Math.sqrt((1 + pan) / 2) } } }
      }
      return { bed: room(a, .7, 1.9, .5) }
    },
    fire() {
      const a = blank(28), g = drift(28, 2, 5, 9, 13)
      bed(28, (n, c) => shape(filt(brown(n), 'low', t => 330 + 130 * g(t), .6), t => .75 + .25 * g(t + c * .2)), a, 1.1)
      bed(28, (n, c) => shape(filt(pink(n), 'band', 700, .5), t => .5 + .5 * g(t * 1 + c * .3)), a, .13)
      for (let i = 0; i < 75; i++) { let t = rnd() * 28; const pan = r() * .7, n = 1 + rnd() ** 2 * 13; for (let j = 0; j < n; j++) { const v = .035 + .4 * rnd() ** 4; ring(a, t, pow(900, 4200), span(.0008, .003), v, pan); ring(a, t, pow(280, 900), span(.002, .007), v * .8, pan); t += pow(.008, .16) } }
      for (let i = 0; i < 9; i++) { const t = rnd() * 28, pan = r() * .5; ring(a, t, pow(160, 330), .022, .34, pan); ring(a, t, pow(900, 1700), .004, .3, pan) }
      return { bed: room(a, .3, .8, .6) }
    },
    train() {
      const per = 1.56, sec = per * 16, a = blank(sec), g = drift(sec, 1, 2, 3)
      bed(sec, n => shape(filt(brown(n), 'low', 210, .7), t => .85 + .15 * g(t)), a, 1.05); bed(sec, n => filt(filt(pink(n), 'high', 200, .6), 'low', t => 760 + 160 * g(t), .5), a, .26)
      for (let i = 0; i < 16; i++) for (const [o, v] of [[0, 1], [.17, .8], [.74, .62], [.91, .5]]) { const at = i * per + o + span(0, .008), w = v * span(1, 1.3), pan = (o < .5 ? -.2 : .22); ring(a, at, 74, .06, .32 * w, pan, -.25, .004); ring(a, at, 172, .032, .16 * w, pan, -.1, .003); ring(a, at, 560, .011, .07 * w, pan, 0, .002) }
      return { bed: room(a, .3, .9, .7) }
    },
    bowls() {
      const a = blank(30); bed(30, n => filt(brown(n), 'low', 150, .5), a, .1)
      const hits = [130.81, 146.83, 174.61, 196, 220, 261.63].map((f, i) => { const b = blank(15); for (const [k, v, tau] of [[1, .34, 5], [1.004, .26, 4.6], [2.71, .13, 2.6], [2.717, .09, 2.5], [5.15, .035, 1.2], [8.3, .012, .5]]) ring(b, .02, f * k, tau * .42, v, (i % 2 ? .35 : -.35) * (k > 2 ? -1 : 1), 0, .012); each(b, x => shape(x, t => Math.min(1, (15 - t) / 3))); return room(b, .6, 1.9, .6) })
      return { bed: a, hits, every: [5.5, 11], first: .1, v: .6 }
    },
    soft() { const a = blank(26), g = drift(26, 1, 2); bed(26, n => filt(filt(pink(n), 'low', t => 3000 + 300 * g(t), .5), 'high', 60, .6), a, .9); return { bed: a } },
    deep() { const a = blank(26), g = drift(26, 1, 2, 3); bed(26, (n, c) => shape(filt(brown(n), 'low', 380, .5), t => .92 + .08 * g(t + c)), a, 1); bed(26, n => filt(pink(n), 'low', 520, .5), a, .22); return { bed: a } }
  }
  const o = SOUND[name]()
  // Equally loud to the ear, whatever it is made of: deep notes count for less.
  let sum = 0; const heard = o.hits && name !== 'storm' ? o.hits : [o.bed]
  for (const p of heard) for (const x of p) { const y = filt(filt(x.slice(), 'high', 260, .6), 'low', 7000, .6); let q = 0; for (let i = 0; i < y.length; i++) q += y[i] * y[i]; sum += q / y.length }
  let k = .055 / Math.sqrt(sum / heard.length / 2), top = 0, all = 0
  for (const x of o.bed) for (let i = 0; i < x.length; i++) { top = Math.max(top, Math.abs(x[i])); all += x[i] * x[i] / x.length / 2 }
  if (o.hits) for (const p of o.hits) for (const x of p) for (let i = 0; i < x.length; i++) top = Math.max(top, Math.abs(x[i]) * o.v)
  k = Math.min(k, .8 / top, .16 / Math.sqrt(all))
  for (const p of [o.bed, ...o.hits || []]) for (const x of p) for (let i = 0; i < x.length; i++) x[i] *= k
  return o
}
const had = {}, wait = {}
let man, asked = 0
if (typeof document === 'undefined') onmessage = e => { const [i, n, r] = e.data; try { const o = make(n, r); postMessage([i, o], [o.bed, ...o.hits || []].flat().map(x => x.buffer)) } catch (x) { postMessage([i, 0, String(x)]) } }
/** The same, worked out beside the page so that nothing stands still. Where a page may have no helper, it does it itself. */
export function sound(name, rate) {
  return had[name] ||= new Promise((yes, no) => {
    const id = ++asked, alone = () => setTimeout(() => { try { yes(make(name, rate)) } catch (e) { delete had[name]; no(e) } })
    if (man === null) return alone()
    if (!man) try {
      man = new Worker(import.meta.url, { type: 'module' })
      man.onmessage = e => { const [i, o, bad] = e.data, w = wait[i]; delete wait[i]; if (o) w.yes(o); else { delete had[w.name]; w.no(Error(bad)) } }
      man.onerror = () => { man = null; for (const i in wait) { wait[i].alone(); delete wait[i] } }
    } catch { man = null; return alone() }
    wait[id] = { name, yes, no, alone }; man.postMessage([id, name, rate])
  })
}
