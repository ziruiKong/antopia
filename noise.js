// Sounds to work by, made on this computer (sounds.js): no recordings, nothing to fetch. They sink while the voice speaks.
import { h, raw, toast } from './core.js?v=bcac9351b3'
import { changed } from './store.js?v=bcac9351b3'
import { weather } from './weather.js?v=bcac9351b3'
import { sound } from './sounds.js?v=bcac9351b3'

const KINDS = [['rain', 'Rain'], ['storm', 'Thunder'], ['waves', 'Waves'], ['stream', 'Stream'], ['wind', 'Wind'], ['birds', 'Birds'], ['night', 'Crickets'], ['fire', 'Fire'], ['train', 'Train'], ['bowls', 'Bowls'], ['soft', 'Soft noise'], ['deep', 'Deep noise']]
const N = { on: false, open: false, wait: '' }
let ctx, out, low, now1 = null
const kind = () => KINDS.some(k => k[0] === localStorage.noise) ? localStorage.noise : 'rain', loud = () => +(localStorage.noisevol ?? 45) / 100, power = () => loud() ** 1.7 * 3.2
const buf = l => { const b = ctx.createBuffer(l.length, l[0].length, ctx.sampleRate); l.forEach((x, c) => b.copyToChannel(x, c)); return b }
const ramp = (g, v, s) => { const t = ctx.currentTime; g.gain.cancelScheduledValues(t); g.gain.setTargetAtTime(v, t, s / 3) }
function quiet() {
  const old = now1; now1 = out = null
  if (!old) return
  clearTimeout(old.next); ramp(old.to, 0, 1.2); setTimeout(() => { for (const n of old.on) try { n.stop() } catch { /* it had ended */ } old.to.disconnect() }, 2200)
}
async function play() {
  if (!ctx) {
    ctx = new AudioContext(); low = ctx.createGain()
    // Nothing jumps out: a thunder is held down a little.
    const hold = ctx.createDynamicsCompressor(); hold.threshold.value = -14; hold.ratio.value = 4; hold.attack.value = .012; hold.release.value = .4; low.connect(hold).connect(ctx.destination)
  }
  ctx.resume(); N.on = true
  const k = kind(); N.wait = k
  let o; try { o = await sound(k, ctx.sampleRate) } catch { if (N.wait === k) { N.on = N.open = false; N.wait = ''; toast('This browser could not make the sound', true); changed() } return }
  if (N.wait !== k || !N.on) return
  N.wait = ''; quiet()
  const to = ctx.createGain(), me = now1 = { to, on: new Set(), next: 0 }; to.gain.value = 0; to.connect(low); out = to
  o.ready ??= { bed: buf(o.bed), hits: (o.hits || []).map(buf) }
  const go = (b, loop, v = 1) => { const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = b; s.loop = loop; g.gain.value = v; s.connect(g).connect(to); s.onended = () => { me.on.delete(s); g.disconnect() }; if (!loop) s.playbackRate.value = k === 'bowls' ? 1 : .94 + Math.random() * .12; s.start(0, loop ? Math.random() * b.duration : 0); me.on.add(s) }
  go(o.ready.bed, true); ramp(to, power(), 2); changed()
  let last = -1
  if (o.hits) { const again = () => { if (now1 !== me) return; let i; do i = Math.random() * o.hits.length | 0; while (i === last && o.hits.length > 1); last = i; go(o.ready.hits[i], false, o.v * (.55 + Math.random() * .45)); me.next = setTimeout(again, 1000 * (o.every[0] + Math.random() ** 1.4 * (o.every[1] - o.every[0]))) }; me.next = setTimeout(again, o.first * 1000) }
}
const stop = () => { quiet(); N.on = false; N.wait = '' }
export const duck = on => { if (low) ramp(low, on ? .22 : 1, on ? .5 : 2) }

const dots = raw(`<svg class="i nz1" viewBox="0 0 18 18" aria-hidden="true">${[2, 4, 3, 4, 2].map((n, x) => `<g style="--i:${x}">${Array.from({ length: n }, (_, k) => `<circle cx="${x * 3.5 + 2}" cy="${9 + (k - (n - 1) / 2) * 3.4}" r="1.15"/>`).join('')}</g>`).join('')}</svg>`)
/** At the bottom of the side menu: a press starts and stops it. */
export const noise = () => h`<div class="nz ${N.on ? 'on' : ''}" data-k="nz"><button class="nz0" data-act="noise" aria-pressed="${N.on}" aria-label="Background sound" title="${N.on ? 'Stop the sound' : 'Background sound'}">${dots}</button>
  ${N.on && N.open ? h`<div class="nz2" role="group" aria-label="Background sound"><canvas class="nz3" data-own data-big="1" data-wx="${kind()}" data-k="big${kind()}" aria-hidden="true"></canvas><div class="nz5">${KINDS.map(([k, w]) => h`<button data-act="noisepick" data-v="${k}" data-k="${k}" aria-pressed="${k === kind()}"><canvas class="nz4" data-own data-wx="${k}" aria-hidden="true"></canvas><span>${w}</span></button>`)}</div><input type="range" min="5" max="100" value="${Math.round(loud() * 100)}" data-noise aria-label="How loud"></div>` : ''}</div>`
document.addEventListener('input', e => { if (e.target.matches?.('[data-noise]')) { localStorage.noisevol = e.target.value; if (out) ramp(out, power(), .15) } })
document.addEventListener('pointerdown', e => { if (N.open && !e.target.closest('.nz')) { N.open = false; changed() } })
document.addEventListener('pointerover', e => { if (N.on && !N.open && e.pointerType !== 'touch' && e.target.closest?.('.nz0')) { N.open = true; show() } })
const show = () => { changed(); if (N.open) for (const ms of [0, 60, 250]) setTimeout(() => weather(loud), ms) }
export const NOISE = {
  noise() { N.on ? (stop(), N.open = false) : (play(), N.open = true); show() },
  noisepick(e, d) { if (d.v === kind() && out) return; localStorage.noise = d.v; play(); show() }
}
