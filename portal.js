// The front page. The windows run the real interface on a recorded practice run (app/tour.html).
import { glass } from './glass.js?v=d179e0c61f'
import { ants, walkers } from './ants.js?v=e0640ddf88'
import { bar as head } from './bar.js?v=b456610d2f'
import { list, tile } from './news.js?v=55804f151c'
import { off } from './noants.js?v=4e0e736f74'
import { opening, dotted } from './open.js?v=16a19d26bc'
import { cards } from './portal-film.js?v=58afd5c18e'
const $ = id => document.getElementById(id), all = s => [...document.querySelectorAll(s)], calm = matchMedia('(prefers-reduced-motion:reduce)').matches
$('newest').innerHTML = list().slice(0, 3).map(n => tile(n, 'w2')).join('')

// The water is lively beside the first and the last words and nearly still between them, where there is something to read.
glass($('glass'), () => { const top = 1 - Math.min(1, scrollY / innerHeight), end = $('get').getBoundingClientRect().top < innerHeight * .9; return Math.max(.30, top * .62, end ? .5 : 0) })
all('.land').forEach(walkers); ants(); cards(all('[data-dots]'))

// One window, five views of the product.
const tourPage = new URL('./tour.html?v=9ebbb987c8', location.href)
const win = $('window'), tabs = all('[role=tab]'), drop = document.querySelector('.drop'), bar = drop.parentElement
let at = -1, auto = !calm, seen = false
const W = 1280, H = 835, held = (v, a, b) => Math.min(b, Math.max(a, v))
// The window shows the whole interface, or goes near to where something happens: [x, y, how near, how long it takes].
const place = (f, ms = 0) => { const s = win.clientWidth / W, [x, y, k] = f.near || [W / 2, H / 2, 1]; f.style.transition = ms ? `opacity .45s,transform ${ms}ms cubic-bezier(.6,0,.2,1)` : ''; if (ms) { f.style.willChange = 'transform'; clearTimeout(f.rest); f.rest = setTimeout(() => { f.style.willChange = '' }, ms + 60) } f.style.transform = `translate(${s * held(W / 2 - x * k, W - W * k, 0)}px,${s * held(H / 2 - y * k, H - H * k, 0)}px) scale(${s * k})` }
const fit = () => { for (const f of win.querySelectorAll('iframe')) { f.style.width = W + 'px'; f.style.height = H + 'px'; place(f) } }
function open(i) {
  const b = tabs[i]; if (b.frame && !b.frame.ran) return b.frame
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
function front(f) { setTimeout(() => { win.style.backgroundImage = 'none' }, 600); for (const x of win.querySelectorAll('iframe')) { x.classList.toggle('on', x === f); if (x !== f) setTimeout(() => { if (x.classList.contains('on') || x === tabs[at]?.frame) return; x.remove(); for (const b of tabs) if (b.frame === x) b.frame = null }, 700) } }
function show(i) {
  drop.className = 'drop' + (at < 0 ? '' : i > at ? ' to-r' : ' to-l'); at = i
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
  if (Array.isArray(d.near)) { f.near = d.near; place(f, d.near[3]) }
  if (d.done) { f.act = 0; if (auto && b === tabs[at]) show((at + 1) % tabs.length) }
  if (typeof e.data?.wheel === 'number') scrollBy({ top: e.data.wheel, behavior: 'instant' })
})
addEventListener('blur', () => { if (win.contains(document.activeElement)) mine() })      // a click into the window
// The wheel passes over the window without asking it. The first press opens it, and is passed on.
win.addEventListener('click', e => {
  const f = tabs[at]?.frame; if (e.target !== win || !f?.ready) return
  mine(); win.classList.add('in'); const r = f.getBoundingClientRect(), k = W / r.width
  f.contentWindow.postMessage({ press: [(e.clientX - r.left) * k, (e.clientY - r.top) * k] }, '*')
})
win.addEventListener('pointerleave', e => { if (e.pointerType !== 'touch') win.classList.remove('in') })
addEventListener('pointerdown', e => { if (!win.contains(e.target)) win.classList.remove('in') }, { passive: true })
new ResizeObserver(() => { fit(); if (at >= 0) { thumb(); bringTab('instant') } }).observe(win)
new IntersectionObserver(([e]) => { if (e.isIntersecting === seen) return; seen = e.isIntersecting; tell(); clock() }, { threshold: .25 }).observe(win)
// The demo starts after the opening; until then the screen shows the picture it begins with.
if (document.documentElement.classList.contains('opening')) { tabs[0].setAttribute('aria-selected', true); thumb(); opening(() => at < 0 && show(0)) } else show(0)
addEventListener('ants', () => { for (const b of tabs) { b.frame?.remove(); b.frame = null } show(at) })
document.fonts?.ready.then(() => { thumb(); dotted(); new ResizeObserver(() => dotted()).observe(document.querySelector('.hero h1')) })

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
