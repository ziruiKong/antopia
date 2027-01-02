// The front page: a trip at night, from the sea to a boat and back to the shore.
import { voyage } from './voyage.js'
import { bar as head } from './bar.js?v=567b066e8d'
import { list, refresh, tile } from './news.js'
import { cards } from './portal-film.js?v=03470352cb'
import { drift, gather, reveal } from './reveal.js'
import { slip } from './inner.js'
import './glide.js'
const $ = id => document.getElementById(id), all = s => [...document.querySelectorAll(s)], calm = matchMedia('(prefers-reduced-motion:reduce)').matches
const newest = () => { $('newest').innerHTML = list().slice(0, 3).map(n => tile(n, 'w2')).join('') }
newest()

cards(all('[data-dots]'))
reveal([['.cards article,.news .chip,.tile,.faq .list,.get li,.belt,.foot', 'block']])
gather('main h2:not(.folk h2)')
drift('.cards .ui,.tile')
refresh().then(n => { if (n) { const unseen = !!document.querySelector('#newest .wait'); newest(); cards(all('#newest [data-dots]')); if (unseen) reveal([['#newest .tile', 'block']]) } })

head()
// Links within the page go there and leave the address as it was, so that it always opens at the top.
addEventListener('click', e => {
  const a = e.target.closest?.('a[href^="#"]'), to = a && $(a.hash.slice(1)); if (!to || e.ctrlKey || e.metaKey || e.shiftKey) return
  e.preventDefault(); a.hash === '#top' ? scrollTo({ top: 0 }) : to.scrollIntoView(); to.tabIndex = -1; to.focus({ preventScroll: true })
})
if (globalThis.GOTO) document.fonts.ready.then(() => $(GOTO)?.scrollIntoView({ behavior: 'instant' }))

// The belt of schools runs in a ring: copies follow the first, enough for the widest screen.
{ const ring = document.querySelector('.belt ul'); for (let i = 0; i < 2; i++) { const again = ring.cloneNode(true); again.ariaHidden = 'true'; ring.after(again) } }

// ---- the sea. The lamps belong to the first screen; the water stays behind the whole page.
const root = document.documentElement, away = () => scrollY / innerHeight
// Where on the page the eye is on board, where it leaves the boat for the shore (behind the cards, as they are read), and where the page ends.
const marks = { board: 1, leave: 2, land: 3, near: 4, end: 5 }, measure = () => { const at = q => document.querySelector(q).getBoundingClientRect(), y = scrollY, h = innerHeight, m = marks; m.board = (at('.fresh h2').top + y) / h - .68; m.land = (at('.news h2').top + y) / h - .45; m.leave = Math.max(m.board + .3, m.land - 1.2); m.near = (at('.faq').top + y) / h - .6; m.end = Math.max(m.near + .2, document.documentElement.scrollHeight / h - 1.05) }
new ResizeObserver(measure).observe(document.body); addEventListener('resize', measure); measure()
const trip = voyage($('sea'), { away, marks }), box = document.querySelector('.load'), num = box.querySelector('output')
const arrive = enter => { const ok = trip?.go(enter); root.classList.toggle('plain', !ok); root.classList.remove('opening'); root.classList.add('arrived'); setTimeout(() => root.classList.add('settled'), enter ? 3600 : 0); box.remove() }
if (!trip || !root.classList.contains('opening')) { const wait = () => trip && trip.ready() < 1 ? setTimeout(wait, 30) : arrive(false); wait() } else {
  // The ring of the mark fills point by point with what is really ready: type, drawing programs, the page's script.
  const svg = box.querySelector('svg'), k = 50 / 1.24; svg.innerHTML = Array.from({ length: 8 }, (_, i) => `<circle cx="${Math.sin(i / 8 * Math.PI * 2) * k}" cy="${-Math.cos(i / 8 * Math.PI * 2) * k}" r="${.24 * k}"/>`).join('')
  const dots = [...svg.children], t0 = performance.now(); let type = 0, shown = 0, quick = false; document.fonts.ready.then(() => { type = 1 })
  const hurry = () => { quick = true; trip.hurry() }; for (const e of ['wheel', 'keydown', 'pointerdown', 'touchstart']) addEventListener(e, hurry, { passive: true, once: true })
  const count = () => {
    const ms = performance.now() - t0, real = ms > 9000 ? 1 : (trip.ready() * 3 + type) / 4; shown = Math.max(shown, Math.min(real, quick ? 1 : ms / 1700)); num.value = Math.round(shown * 100)
    dots.forEach((d, i) => { d.style.opacity = .14 + .86 * Math.max(0, Math.min(1, shown * 8 - i)) }); if (shown < 1) return requestAnimationFrame(count)
    setTimeout(() => { arrive(true); if (quick) trip.hurry() }, quick ? 0 : 160)
  }; count()
}
slip()
globalThis.trip = trip
