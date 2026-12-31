// The ant in the browser's tab shows what is going on, so you can see it from another tab: it is
// orange when someone waits for you and green when something is finished.
import { ant } from './ant.js?v=1b6b0837d3'
import { S, all } from './store.js?v=1b6b0837d3'

const N = 64, STEP = 3.7
let dots = null, last = null, link = null
function read() {
  const d = document.createElement('div'); d.innerHTML = String(ant('Formica', 15))
  return [...d.querySelectorAll('g')].flatMap(g => [...g.querySelectorAll('path')].flatMap(p => [...p.getAttribute('d').matchAll(/M(\d+),(\d+)/g)].map(m => [+m[1], +m[2], p.classList.contains('g')])))
}
/** What matters most now: someone waits for you, someone works, something is finished, or nothing. */
export function mood() {
  const n = s => all().some(t => t.state === s)
  return n('waiting') || n('failed') ? 'ask' : n('running') ? 'live' : n('review') ? 'done' : ''
}
const INK = { ask: ['#e07a12', '#8a4a08'], done: ['#1f9d5c', '#0f5a35'], live: ['#000', '#000'], '': ['#000', '#000'] }
/** The ant in a colour for the state. It stands still. */
function paint(m) {
  dots ||= read()
  const cv = document.createElement('canvas'), c = cv.getContext('2d'); cv.width = cv.height = N
  c.fillStyle = '#fff'; c.beginPath(); c.roundRect(0, 0, N, N, 15); c.fill()
  for (const [x, y, g] of dots) {
    c.fillStyle = INK[m][g ? 1 : 0]
    c.beginPath(); c.arc(N / 2 + (x - 7) * STEP, N / 2 + (y - 6.6) * STEP, 1.72, 0, 7); c.fill()
  }
  return cv.toDataURL('image/png')
}
export function pulse() {
  link ||= document.querySelector('link[rel=icon]')
  const m = mood()
  if (m === last || S.ready === false) return
  last = m
  link.href = paint(m)
}
setInterval(pulse, 1000)
