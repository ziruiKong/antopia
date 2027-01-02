// The front page. The windows run the real interface on a recorded practice run (app/tour.html).
import { glass } from './glass.js?v=fc46382995'
import { ants, walkers } from './ants.js?v=cc1dfdd37d'
import { bar as head } from './bar.js?v=552cf48067'
import { list, tile } from './news.js?v=ca44fcac33'
import { off } from './noants.js?v=4e0e736f74'
import { opening, dotted } from './open.js?v=16a19d26bc'
import { cards } from './portal-film.js?v=48a4430826'
const $ = id => document.getElementById(id), all = s => [...document.querySelectorAll(s)], calm = matchMedia('(prefers-reduced-motion:reduce)').matches
$('newest').innerHTML = list().slice(0, 3).map(n => tile(n, 'w2')).join('')

// The water is lively beside the first and the last words and nearly still between them, where there is something to read.
glass($('glass'), () => { const top = 1 - Math.min(1, scrollY / innerHeight), end = $('get').getBoundingClientRect().top < innerHeight * .9; return Math.max(.30, top * .62, end ? .5 : 0) })
all('.land').forEach(walkers); ants(); cards(all('[data-dots]'))

// One window, five views of the product.
const tourPage = new URL('./tour.html?v=a9e5b16e45', location.href)
const win = $('window'), tabs = all('[role=tab]'), drop = document.querySelector('.drop'), bar = drop.parentElement
const pocket = matchMedia('(max-width:480px),(max-width:600px) and (min-height:501px),(max-height:500px) and (min-width:481px) and (max-width:1100px)')      // on a phone the views are pictures of the phone's own page
const PICS = ['./small/1.webp?v=5ead20648a', './small/2.webp?v=d55465887f', './small/3.webp?v=f0a73655f6', './small/4.webp?v=39e8a73b9f', './small/5.webp?v=a8ff696be0']
let at = -1, auto = !calm, seen = false
const W = 1280, H = 835, fit = () => { const room = win.clientWidth; for (const f of win.querySelectorAll('iframe')) Object.assign(f.style, { width: W + 'px', height: H + 'px', transform: `scale(${room / W})` }) }
function open(i) {
  const b = tabs[i]
  if (pocket.matches) {
    if (b.frame) return b.frame
    const f = b.frame = new Image(780, 1688); f.alt = b.querySelector('.little')?.textContent || b.textContent; f.onload = () => { f.ready = true; f.act = 5200; if (b === tabs[at]) { front(f); clock() } }; f.src = PICS[i]; win.append(f); return f
  }
  if (b.frame && !b.frame.ran) return b.frame
  if (b.frame) { b.frame.old = true; b.frame.contentWindow.postMessage({ seen: false }, '*') }      // it has been played: a new one comes, and takes its place once it is there
  const f = b.frame = document.createElement('iframe'); f.title = b.dataset.title; f.src = tourPage.href + '&' + b.dataset.go + (calm ? '' : '&act=' + b.dataset.play) + (off() ? '&ants=0' : ''); f.tabIndex = -1
  f.sandbox = 'allow-scripts allow-popups allow-popups-to-escape-sandbox'       // a process of its own: however much it has to do, this page goes on smoothly
  win.append(f); fit(); return f
}
function thumb() { const b = tabs[Math.max(0, at)], l = b.offsetLeft, r = bar.clientWidth - l - b.offsetWidth; drop.style.setProperty('--l', l + 'px'); drop.style.setProperty('--r', r + 'px') }
function bringTab(behavior) {
  if (bar.scrollWidth <= bar.clientWidth) return
  const b = tabs[at], left = b.offsetLeft - (bar.clientWidth - b.offsetWidth) / 2
  bar.scrollTo({ left, behavior })
}
const tell = () => tabs.forEach((b, i) => b.frame?.contentWindow?.postMessage({ seen: seen && i === at }, '*'))
function front(f) { if (pocket.matches) return win.querySelectorAll('img').forEach(x => x.classList.toggle('on', x === f)); setTimeout(() => { win.style.backgroundImage = 'none' }, 600); for (const x of win.querySelectorAll('iframe')) { x.classList.toggle('on', x === f); if (x !== f) setTimeout(() => { if (x.classList.contains('on') || x === tabs[at]?.frame) return; x.remove(); for (const b of tabs) if (b.frame === x) b.frame = null }, 700) } }
function show(i) {
  drop.className = 'drop' + (at < 0 ? '' : i > at ? ' to-r' : ' to-l'); at = i; void drop.offsetWidth
  tabs.forEach((b, j) => { b.setAttribute('aria-selected', j === i); b.tabIndex = j === i ? 0 : -1 })
  const f = open(i); if (f.ready) front(f)
  thumb(); bringTab(calm ? 'instant' : 'smooth'); tell(); clock()
}
// It turns the pages by itself until somebody takes over: each page says how long it plays, and when it has ended.
function clock() { const f = tabs[at]?.frame, on = auto && f?.ready && f.act; drop.classList.toggle('run', !!on); drop.classList.toggle('still', !seen); if (on) drop.style.setProperty('--turn', f.act + 'ms') }
const mine = () => { auto = false; clock() }
tabs.forEach((b, i) => { b.onclick = () => { mine(); show(i) } })
bar.addEventListener('keydown', e => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (!d) return; e.preventDefault(); mine(); show((at + d + tabs.length) % tabs.length); tabs[at].focus() })
addEventListener('message', e => {
  const b = tabs.find(b => b.frame?.contentWindow === e.source); if (!b) return
  const d = e.data || {}, f = b.frame
  if (d.tour) { f.ready = true; if (b === tabs[at]) { front(f); clock() } tell() }
  if (d.act) { f.ran = true; f.act = d.act; clock() }
  if (d.done) { f.act = 0; if (auto && b === tabs[at]) show((at + 1) % tabs.length) }
  if (typeof e.data?.wheel === 'number') scrollBy({ top: e.data.wheel, behavior: 'instant' })
})
addEventListener('blur', () => { if (win.contains(document.activeElement)) mine() })      // a click into the window
// The wheel passes over the window without asking it. The first press opens it, and is passed on.
win.addEventListener('click', e => {
  const f = tabs[at]?.frame; if (pocket.matches || e.target !== win || !f?.ready) return
  mine(); win.classList.add('in'); const r = f.getBoundingClientRect(), k = W / r.width
  f.contentWindow.postMessage({ press: [(e.clientX - r.left) * k, (e.clientY - r.top) * k] }, '*')
})
win.addEventListener('pointerleave', e => { if (e.pointerType !== 'touch') win.classList.remove('in') })
addEventListener('pointerdown', e => { if (!win.contains(e.target)) win.classList.remove('in') }, { passive: true })
const cut = () => { const l = bar.parentElement.classList; l.toggle('cut', bar.scrollWidth - bar.clientWidth - bar.scrollLeft > 4); l.toggle('past', bar.scrollLeft > 4) }       // there is more to the right, to the left
bar.addEventListener('scroll', cut, { passive: true }); new ResizeObserver(cut).observe(bar)
drop.addEventListener('animationend', e => { if (pocket.matches && auto && e.animationName === 'run') show((at + 1) % tabs.length) })
{ let x = 0, y = 0
  win.addEventListener('touchstart', e => { x = e.touches[0].clientX; y = e.touches[0].clientY }, { passive: true })
  win.addEventListener('touchend', e => { const dx = e.changedTouches[0].clientX - x, dy = e.changedTouches[0].clientY - y; if (pocket.matches && Math.abs(dx) > 40 && Math.abs(dx) > 1.5 * Math.abs(dy)) { mine(); show((at + (dx < 0 ? 1 : -1) + tabs.length) % tabs.length) } }, { passive: true }) }
pocket.addEventListener('change', () => { for (const b of tabs) { b.frame?.remove(); b.frame = null } win.style.backgroundImage = ''; if (at >= 0) show(at) })
new ResizeObserver(() => { fit(); if (at >= 0) { thumb(); bringTab('instant') } }).observe(win)
new IntersectionObserver(([e]) => { if (e.isIntersecting === seen) return; seen = e.isIntersecting; tell(); clock() }, { threshold: .25 }).observe(win)
// The demo starts after the opening; until then the screen shows the picture it begins with.
if (document.documentElement.classList.contains('opening')) { tabs[0].setAttribute('aria-selected', true); thumb(); opening(() => at < 0 && show(0)) } else show(0)
addEventListener('ants', () => { for (const b of tabs) { b.frame?.remove(); b.frame = null } show(at) })
document.fonts?.ready.then(() => { thumb(); cut(); dotted(); new ResizeObserver(() => dotted()).observe(document.querySelector('.hero h1')) })

const turn = (i, now) => { mine(); show(i); scrollTo({ top: bar.getBoundingClientRect().top + scrollY - 84, behavior: now || calm ? 'instant' : 'smooth' }) }
head(turn)
// Links within the page go there and leave the address as it was, so that it always opens at the top.
addEventListener('click', e => {
  const a = e.target.closest?.('a[href^="#"]'), to = a && $(a.hash.slice(1)); if (!to || e.ctrlKey || e.metaKey || e.shiftKey) return
  e.preventDefault(); a.hash === '#top' ? scrollTo({ top: 0 }) : to.scrollIntoView(); to.tabIndex = -1; to.focus({ preventScroll: true })
})
if (globalThis.GOTO) document.fonts.ready.then(() => $(GOTO)?.scrollIntoView({ behavior: 'instant' }))
const asked = new URLSearchParams(location.search).get('view'); if (/^\d+$/.test(asked || '') && +asked < tabs.length) document.fonts.ready.then(() => turn(+asked, true))

// The belt of schools runs in a ring: copies follow the first, enough for the widest screen.
{ const ring = document.querySelector('.belt ul'); for (let i = 0; i < 2; i++) { const again = ring.cloneNode(true); again.ariaHidden = 'true'; ring.after(again) } }
