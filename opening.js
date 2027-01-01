// The opening: the name comes out of one point, and the points become the edge of the message box. In full on the first visit
// (welcome.js), short on the first one of each day, not at all after that or for people who want no motion.
import { WORD } from './logo.js?v=b824ffa4f6'
import { field } from './field.js?v=c42f75dcb0'

const root = document.documentElement
export const picture = src => new Promise(ok => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = src })
const word = picture('data:image/svg+xml;charset=utf-8,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="565.4" height="100" viewBox="0 0 565.4 100">${WORD}</svg>`))
const box = () => document.querySelector('#newbox .hbw')
/** The edge of the message box as it stands on the page below. */
const edge = () => { const el = box(), r = el?.getBoundingClientRect() || { left: innerWidth / 2 - 300, top: innerHeight / 2 - 60, width: 600, height: 120 }; return { left: r.left, top: r.top, width: r.width, height: r.height, r: el ? parseFloat(getComputedStyle(el).borderTopLeftRadius) || 0 : 24 } }
const sleep = s => new Promise(r => setTimeout(r, s * 1000))
const until = async (f, secs) => { for (let i = 0; i < secs * 30 && !f(); i++) await sleep(1 / 30); return f() }
export const start = async canvas => { const w = await word; return w && field(canvas, w, edge) }

/** From one point to the name. `hurry` ends the waits. */
export async function film(F, short, hurry) {
  F.put('birth', short ? .7 : 0, short ? 1.7 : 1)
  await Promise.race([sleep(short ? .3 : 2.35), hurry])
  await F.morph('word', { time: short ? .5 : 1.15, lag: short ? .15 : .45 })
  await Promise.race([sleep(short ? .35 : 1.7), hurry])
}
/** Hides what stands round the message box until the points have arrived. The page itself is there and does not move. */
export const hush = () => root.classList.add('op', 'op0', 'opx')
/** Into the program. The points fly to the edge of the real box, it appears in the same place, and you can type. */
export async function land(F, layer, { quick, from } = {}) {
  if (!await until(box, 8)) { root.classList.remove('op', 'op0', 'opx'); layer.remove(); return F.stop() }
  await sleep(.05)                                          // the page has its final place
  F.quiet(0)
  const flown = F.morph('line', { from, time: quick ? .55 : 1.2, lag: quick ? .15 : .45 })
  await sleep(quick ? .42 : 1.1)
  layer.classList.add('off'); root.classList.remove('op0')
  if (!box()?.contains(document.activeElement)) document.getElementById('newtext')?.focus({ preventScroll: true })
  await flown
  layer.classList.add('out'); root.classList.remove('op')
  await sleep(.6)
  root.classList.remove('opx'); layer.remove(); F.stop()
}

const today = () => new Date().toDateString()
export const opened = () => { localStorage.opened = today() }
/** The first time a day the page opens on a new chat. After the first settings on the public page, it goes on from their last picture. */
export async function everyday() {
  const on = sessionStorage.land; delete sessionStorage.land
  if (globalThis.WHOLE || window.top !== window || document.hidden || localStorage.met !== '1' || !['', '#', '#/'].includes(location.hash) || !on && localStorage.opened === today() || matchMedia('(prefers-reduced-motion:reduce)').matches) return
  opened(); hush()
  const layer = Object.assign(document.createElement('div'), { id: 'op' }), c = document.createElement('canvas'); layer.append(c); document.body.append(layer)
  let go; const hurry = new Promise(r => { go = r })
  layer.addEventListener('pointerdown', go); addEventListener('keydown', go, { once: true, capture: true })
  const F = await start(c)
  if (!F) { root.classList.remove('op', 'op0', 'opx'); return layer.remove() }
  addEventListener('hashchange', () => { if (!layer.isConnected) return; root.classList.remove('op', 'op0', 'opx'); layer.remove(); F.stop(); go() }, { once: true })      // you went on to another page, so there is no box to form
  if (on) F.put('ant', 1); else await film(F, true, hurry)
  await land(F, layer, { quick: !on })
}
