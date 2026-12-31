// The front page. The windows run the real interface on a recorded practice run (app/tour.html).
import { glass } from './glass.js?v=84b3e4f361'
import { ants, walkers } from './ants.js?v=84b3e4f361'
import { bar as head } from './bar.js?v=84b3e4f361'
import { list, tile } from './news.js?v=84b3e4f361'
import { off } from './noants.js?v=84b3e4f361'
import { tray } from './portal-scenes.js?v=84b3e4f361'
import { cards } from './portal-film.js?v=84b3e4f361'
const $ = id => document.getElementById(id), all = s => [...document.querySelectorAll(s)], calm = matchMedia('(prefers-reduced-motion:reduce)').matches
$('newest').innerHTML = list().slice(0, 3).map(n => tile(n, 'w2')).join('')
$('logos').innerHTML = [['claude', 'Claude Code'], ['codex', 'Codex'], ['deepseek', 'DeepSeek'], ['gemini', 'Gemini'], ['cursor', 'Cursor'], ['copilot', 'Copilot'], ['grok', 'Grok'], ['kimi', 'Kimi'], ['qwen', 'Qwen'], ['opencode', 'OpenCode'], ['antigravity', 'Antigravity'], ['vibe', 'Mistral Vibe'], ['goose', 'goose']].map(([f, n]) => `<li><img src="logos/${f}.svg" alt="" width="23" height="23">${n}</li>`).join('')

// The water is lively beside the first and the last words and nearly still between them, where there is something to read.
glass($('glass'), () => { const top = 1 - Math.min(1, scrollY / innerHeight), end = $('get').getBoundingClientRect().top < innerHeight * .9; return Math.max(.30, top * .62, end ? .5 : 0) })
all('.land').forEach(walkers); ants(); cards(all('[data-dots]')); tray($('tray'), $('merge'), $('state'))

// One window, five views of the product.
const win = $('window'), tabs = all('[role=tab]'), drop = document.querySelector('.drop'), bar = drop.parentElement
let at = -1, auto = !calm, seen = false, timer = 0
const W = 1280, H = 770, fit = () => { const room = win.clientWidth; for (const f of win.querySelectorAll('iframe')) Object.assign(f.style, { width: W + 'px', height: H + 'px', transform: `scale(${room / W})` }) }
function open(i) {
  const b = tabs[i]; if (b.frame) return b.frame
  const f = b.frame = document.createElement('iframe'); f.title = b.dataset.title; f.src = 'tour.html?' + b.dataset.go + (off() ? '&ants=0' : ''); f.tabIndex = -1; win.append(f); fit(); return f
}
function thumb() { const b = tabs[at], l = b.offsetLeft, r = bar.clientWidth - l - b.offsetWidth; drop.style.setProperty('--l', l + 'px'); drop.style.setProperty('--r', r + 'px') }
const tell = () => tabs.forEach((b, i) => b.frame?.contentWindow?.postMessage({ seen: seen && i === at }, '*'))
function show(i) {
  drop.className = 'drop' + (at < 0 ? '' : i > at ? ' to-r' : ' to-l'); at = i
  tabs.forEach((b, j) => { b.setAttribute('aria-selected', j === i); b.tabIndex = j === i ? 0 : -1 })
  const f = open(i); if (f.ready) for (const b of tabs) b.frame?.classList.toggle('on', b.frame === f)
  thumb(); tell(); clock()
}
// It turns the pages by itself until somebody takes over.
function clock() { clearTimeout(timer); drop.classList.remove('run'); if (!auto || !seen || !tabs[at]?.frame?.ready) return; void drop.offsetWidth; drop.classList.add('run'); timer = setTimeout(() => show((at + 1) % tabs.length), 11000) }
const mine = () => { auto = false; clock() }
tabs.forEach((b, i) => { b.onclick = () => { mine(); show(i) } })
bar.addEventListener('keydown', e => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (!d) return; e.preventDefault(); mine(); show((at + d + tabs.length) % tabs.length); tabs[at].focus() })
addEventListener('message', e => {
  const b = tabs.find(b => b.frame?.contentWindow === e.source); if (!b) return
  if (e.data?.tour) { b.frame.ready = true; if (b === tabs[at]) { for (const x of tabs) x.frame?.classList.toggle('on', x === b); clock() } tell() }
  if (typeof e.data?.wheel === 'number') scrollBy({ top: e.data.wheel, behavior: 'instant' })
})
addEventListener('blur', () => { if (win.contains(document.activeElement)) mine() })      // a click into the window
new ResizeObserver(() => { fit(); if (at >= 0) thumb() }).observe(win)
new IntersectionObserver(([e]) => { if (e.isIntersecting === seen) return; seen = e.isIntersecting; tell(); clock() }, { threshold: .25 }).observe(win)
show(0)
addEventListener('ants', () => { for (const b of tabs) { b.frame?.remove(); b.frame = null } show(at) })
document.fonts?.ready.then(thumb)

const turn = (i, now) => { mine(); show(i); scrollTo({ top: bar.getBoundingClientRect().top + scrollY - 84, behavior: now || calm ? 'instant' : 'smooth' }) }
head(turn)
const asked = new URLSearchParams(location.search).get('view'); if (/^[0-4]$/.test(asked || '')) document.fonts.ready.then(() => turn(+asked, true))

// The belt of schools runs in a ring: copies follow the first, enough for the widest screen.
{ const ring = document.querySelector('.belt ul'); for (let i = 0; i < 2; i++) { const again = ring.cloneNode(true); again.ariaHidden = 'true'; ring.after(again) } }
