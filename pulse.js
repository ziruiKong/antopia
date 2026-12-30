// The ant in the browser's tab shows what is going on, so you can see it from another tab:
// a band runs along it while agents work, it breathes in orange when someone waits for you, and
// fills up in green when something is finished.
import { ant } from './ant.js'
import { S, all } from './store.js'

const N = 64, STEP = 3.7
let dots = null, last = null, link = null, beat = 0
function read() {
  const d = document.createElement('div'); d.innerHTML = String(ant('Formica', 15))
  return [...d.querySelectorAll('g')].flatMap(g => [...g.querySelectorAll('path')].flatMap(p => [...p.getAttribute('d').matchAll(/M(\d+),(\d+)/g)].map(m => [+m[1], +m[2], p.classList.contains('g')])))
}
/** What matters most now: someone waits for you, someone works, something is finished, or nothing. */
export function mood() {
  const n = s => all().some(t => t.state === s)
  return n('waiting') || n('failed') ? 'ask' : n('running') ? 'live' : n('review') ? 'done' : ''
}
const INK = { ask: ['#e07a12', '#8a4a08'], done: ['#1f9d5c', '#0f5a35'], live: ['#d11f4f', '#3c3f4a'], '': ['#d11f4f', '#3c3f4a'] }
/** The ant's own points tell the state: a band runs along it, it breathes, or it fills up row by row. */
function paint(m, k) {
  dots ||= read()
  const cv = document.createElement('canvas'), c = cv.getContext('2d'); cv.width = cv.height = N
  c.fillStyle = '#fff'; c.beginPath(); c.roundRect(0, 0, N, N, 15); c.fill()
  const at = k % 19, breath = .5 + .5 * Math.cos(k / 12 * Math.PI * 2)
  for (const [x, y, g] of dots) {
    let a = 1, r = 1.72, ink = INK[m]
    if (m === 'live') { const near = Math.max(0, 1 - Math.abs(y - at) / 3.4); a = .34 + near * .66; r += near * .35 }
    else if (m === 'ask') { a = .42 + breath * .58; r = 1.5 + breath * .55 }
    else if (m === 'done' && y > k) { a = .22; ink = INK[''] }
    c.globalAlpha = a; c.fillStyle = ink[g ? 1 : 0]
    c.beginPath(); c.arc(N / 2 + (x - 7) * STEP, N / 2 + (y - 6.6) * STEP, r, 0, 7); c.fill()
  }
  return cv.toDataURL('image/png')
}
export function pulse() {
  link ||= document.querySelector('link[rel=icon]')
  const m = mood(), calm = matchMedia('(prefers-reduced-motion:reduce)').matches
  if (m !== last) beat = 0
  else if (calm || !m || m === 'done' && beat > 16) return
  last = m
  if (S.ready !== false) link.href = calm ? paint(m === 'done' ? m : '', 99) : paint(m, beat)
  // A hidden tab only gets a tick a second, so there it takes bigger steps.
  beat += document.hidden ? 4 : 1
}
setInterval(pulse, 260)
