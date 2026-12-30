// The front page: the landscape, the dots that tell one task, and a window of the product in every section.
import { h } from './core.js'
import { ant } from './ant.js'
import { antsign } from './sign.js'
import { wordmark } from './logo.js'
import { dune } from './dune.js'
import { flock, LAST } from './flock.js'
import { frames } from './frames.js'

const $ = id => document.getElementById(id), all = s => [...document.querySelectorAll(s)]
for (const l of all('.land')) dune(l, l.dataset.look.split(',').map(Number))
frames(all('.win'))


// Which picture the dots are in: each step's middle, as it passes the middle of the screen.
const steps = all('.steps>div')
flock($('flock'), () => {
  const narrow = innerWidth < 900, mid = innerHeight * (narrow ? .78 : .5), at = steps.map(s => { const r = s.getBoundingClientRect(); return r.top + r.height / 2 })
  if (at[0] >= mid) return 0
  for (let i = 1; i < at.length; i++) if (at[i] >= mid) { const f = (mid - at[i - 1]) / (at[i] - at[i - 1]); return i - 1 + Math.max(0, Math.min(1, (f - .3) / .5)) }
  return LAST
})
const near = new IntersectionObserver(l => { for (const e of l) e.target.classList.toggle('on', e.isIntersecting) }, { rootMargin: '-38% 0px -38%' })
steps.forEach(s => near.observe(s))

$('logo').innerHTML = $('mark2').innerHTML = String(h`${antsign}${wordmark}`)
const links = all('.nav nav a'), seen = new IntersectionObserver(l => { for (const e of l) if (e.isIntersecting) for (const a of links) a.toggleAttribute('data-on', a.hash === '#' + e.target.id) }, { rootMargin: '-45% 0px -50%' })
for (const s of all('main>section')) seen.observe(s)
// Packed into one file (pack.py) there is no app to open.
if (globalThis.TOURPAGE) document.querySelector('.nav a.go').remove()
