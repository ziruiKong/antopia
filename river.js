// The first page of Pheromones: the trails, what one of them is and hangs on, and under them the scale of time, which can be drawn back and let run.
import { h, icon } from './core.js?v=06a6512a7f'
import { S, agent, changed, mark } from './store.js?v=4742d021c3'
import { HOLLOW, SHAPE } from './trails.js?v=7e1cd92aff'

export const O = { at: '', off: new Set(JSON.parse(localStorage.skyoff || '[]')), cut: 1, run: 0, day: 0, month: 0 }
const SORT = [['chats', 'Conversations'], ['tasks', 'Tasks'], ['memory', 'Remembered'], ['notes', 'Notes'], ['papers', 'Papers'], ['pages', 'Open pages'], ['tables', 'Tables']]
const $ = id => document.getElementById(id), day = 86400
let N = null, seen = null
const when = t => new Date(t * 1000).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: new Date(t * 1000).getFullYear() === new Date().getFullYear() ? undefined : 'numeric' })
export function pick(id) { O.at = O.at === id ? '' : id || ''; seen = null; if (N) N.hot = null; N?.mark(O.at); changed() }

const word = n => ({ chats: 'Conversation', tasks: 'Task', memory: 'Remembered', notes: 'Note', papers: 'Paper', projects: 'Project', pages: 'Open page', tables: 'Table', agents: n.id === '*you:' ? '' : 'Agent' })[n.sort] || ''
const sign = k => k === 'projects' ? icon('folder') : h`<svg class="tr-s" viewBox="-5 -5 10 10" aria-hidden="true"><path d="${(SHAPE[k] || SHAPE.notes)(3)}" ${HOLLOW.has(k) ? h`fill="none" stroke="currentColor" stroke-width="1.3"` : h`fill="currentColor"`}/></svg>`
const face = n => n.sort === 'agents' ? n.id === '*you:' ? '' : mark(n.id.slice(7)) : sign(n.sort)
const row = n => h`<button data-act="skyat" data-id="${n.id}" data-k="${n.id}">${face(n)}<span class="cut">${n.name}</span>${n.t ? h`<small class="num">${when(n.t)}</small>` : ''}</button>`
function about() {
  const n = N?.nodes.find(x => x.id === O.at); if (!n) return ''
  const near = [...n.near].sort((a, b) => (b.sort === 'agents') - (a.sort === 'agents') || (b.sort === 'projects') - (a.sort === 'projects') || (b.t || 0) - (a.t || 0)), fact = n.sort === 'memory' && (S.notes || []).find(x => '*memory:' + x.id === n.id)
  return h`<aside class="sk-a" data-k="a${n.id}"><header>${n.by ? mark(n.by) : face(n)}<small>${[word(n), n.by && agent(n.by).name, n.t && when(n.t)].filter(Boolean).join(', ')}</small><button class="tool" data-act="skyat" data-id="" aria-label="Close" title="Close">${icon('x')}</button></header>
    <h2>${n.name}</h2>${fact ? h`<p>${fact.text}</p>` : n.sort === 'notes' && n.says ? h`<p>${n.says}</p>` : ''}
    ${/^\*(you|place):/.test(n.id) ? '' : h`<button class="btn go" data-act="vopen" data-id="${n.id}">Open</button>`}
    ${near.length ? h`<div class="sk-n">${near.slice(0, 60).map(row)}</div>` : ''}</aside>`
}
export function river() {
  const many = {}; for (const n of N?.nodes || []) many[n.sort] = (many[n.sort] || 0) + 1
  const have = SORT.filter(([k]) => many[k])
  return h`<canvas id="vweb" data-own data-k="sky" role="img" aria-label="Everything you and your agents did and kept, by who did it, when, and for which project"></canvas>
    <div class="tr-h" data-k="h" id="trhead" data-own></div>
    ${have.length > 1 ? h`<div class="sk-l" data-k="l">${have.map(([k, w]) => h`<button data-act="skysort" data-v="${k}" data-k="${k}" aria-pressed="${!O.off.has(k)}">${sign(k)}${w}<small class="num">${many[k]}</small></button>`)}</div>` : ''}
    ${(N?.lanes || []).map(p => h`<button class="tr-n ${p.side ? 'to' : ''}" data-act="skyat" data-id="${p.n.id}" data-trail="${p.n.id}" data-k="n${p.n.id}" aria-pressed="${O.at === p.n.id}" title="${p.n.name}" style="left:${Math.round(p.x)}px;top:${Math.round(p.y)}px">${p.side ? '' : face(p.n)}<span class="cut">${p.n.name}</span><small class="num">${p.c}</small></button>`)}
    ${about()}
    <div class="sk-r" data-k="r"><button class="tool" data-act="skyrun" aria-label="${O.run ? 'Stop' : 'Watch it grow'}" title="${O.run ? 'Stop' : 'Watch it grow'}">${icon(O.run ? 'pause' : 'play')}</button></div>
    <canvas id="skyriver" data-own data-k="t" role="slider" tabindex="0" aria-label="Time" aria-valuemin="0" aria-valuemax="100"></canvas>`
}
/** The large line above: how many trails there are by then, or what the pointer is on. */
function head() {
  const el = $('trhead'); if (!el || !N) return
  const n = seen, c = O.day && !n ? N.rows.filter(r => r.n.t >= O.day && r.n.t < O.day + day).length : N.count(), b = n ? n.name : N.rows.length ? String(c) : 'Nothing yet', s = !N.rows.length ? 'What you and your agents do leaves its trail here' : n ? [word(n), n.by && agent(n.by).name, n.t && when(n.t)].filter(Boolean).join(', ') : O.day ? (c === 1 ? 'trail' : 'trails') + ' on ' + when(O.day) : O.cut > .995 ? N.all > c ? 'newest trails of ' + N.all : c === 1 ? 'trail' : 'trails' : (c === 1 ? 'trail' : 'trails') + ' by ' + when(at())
  const id = b + '|' + s; if (el._id === id) return; el._id = id; const box = document.createElement('div'); if (n) box.className = 'one'; el.replaceChildren(box); box.append(Object.assign(document.createElement('b'), { textContent: b }), Object.assign(document.createElement('span'), { textContent: s }))
}
const at = () => N.time(N.x0 + (N.x1 - N.x0) * O.cut)
/** Days along the scale. Where much was done they lie further apart. */
function scale() {
  const el = $('skyriver'); if (!el || !N) return
  const r = el.getBoundingClientRect(); if (!r.width) return
  const k = Math.min(2.5, devicePixelRatio || 1), W = r.width, H = r.height, g = el.getContext('2d'), s = getComputedStyle(el), ink = s.color
  if (el.width !== Math.round(W * k) || el.height !== Math.round(H * k)) { el.width = Math.round(W * k); el.height = Math.round(H * k) }
  g.setTransform(k, 0, 0, k, 0, 0); g.clearRect(0, 0, W, H); if (!N.first()) return
  const X = N.x0 + (N.x1 - N.x0) * O.cut, px = x => Math.round(x * k) / k, bar = (x, h, a, c = ink) => { g.globalAlpha = a; g.fillStyle = c; g.fillRect(px(x), 0, 1 / Math.min(k, 1.5), h) }
  const d0 = new Date(N.first() * 1000); d0.setHours(0, 0, 0, 0); let was = -9
  for (let d = new Date(d0); d.getTime() < Date.now(); d.setDate(d.getDate() + 1)) { const x = N.x(d.getTime() / 1000); if (x - was < 3) continue; was = x; bar(x, d.getDate() === 1 ? 9 : 5, x <= X ? .34 : .14) }
  g.font = '500 11.5px ' + s.fontFamily; g.textAlign = 'center'; g.textBaseline = 'alphabetic'
  const put = (x, t, a, c = ink, w = 500) => { g.font = `${w} 11.5px ${s.fontFamily}`; g.globalAlpha = a; g.fillStyle = c; g.fillText(t, x, 26) }
  const now = O.cut > .995; put(Math.min(W - 30, X), now ? 'Now' : when(at()), 1, '#d8321f', 600)
  let left = W - 24
  for (let x = N.x1; x >= N.x0 - 1; x -= 20) { const d = new Date(N.time(x) * 1000); d.setHours(0, 0, 0, 0); const t = d.getTime() / 1000, q = Math.max(N.x0, N.x(t)); if (q > left || Math.abs(q - X) < 54) continue; left = q - 58; put(q, when(t).replace(/ \d{4}$/, ''), .5) }
  g.globalAlpha = 1; g.fillStyle = '#d8321f'; g.fillRect(px(X) - .5, 0, 2, 9); g.beginPath(); g.arc(px(X) + .5, 3, 4, 0, 6.29); g.fill()
  el.setAttribute('aria-valuenow', Math.round(O.cut * 100)); el.setAttribute('aria-valuetext', now ? 'Now' : when(at()))
}
const cut = v => { O.cut = Math.max(0, Math.min(1, v)); N?.show(O.cut > .995 ? Infinity : at(), O.off); scale(); head(); names() }
/** Who and what was not there yet by then stands back. */
function names() { for (const el of document.querySelectorAll('.tr-n')) { const p = N?.lanes.find(x => x.n.id === el.dataset.trail); if (!p) continue; const c = N.count(p.n), s = el.lastElementChild; if (s.textContent !== String(c)) s.textContent = c; el.style.opacity = c ? '' : .28 } }
/** The month as a small card: today large, then the days. A point stands under each day that left something; press it to see what. */
export function month(l = N?.nodes || []) {
  const now = new Date(), d = new Date(now.getFullYear(), now.getMonth() + O.month, 1), y = d.getFullYear(), m = d.getMonth(), c = {}, long = (x, o) => x.toLocaleDateString('en-GB', o)
  for (const n of l) if (n.t && !O.off.has(n.sort)) { const x = new Date(n.t * 1000); if (x.getFullYear() === y && x.getMonth() === m) c[x.getDate()] = (c[x.getDate()] || 0) + 1 }
  const lead = (d.getDay() + 6) % 7, many = new Date(y, m + 1, 0).getDate(), at = O.day ? new Date(O.day * 1000) : null, big = at && at.getFullYear() === y && at.getMonth() === m ? at : O.month ? null : now, n = big ? c[big.getDate()] || 0 : Object.values(c).reduce((a, b) => a + b, 0)
  return h`<section class="mo1" data-k="month"><header><b class="num">${big ? big.getDate() : long(d, { month: 'short' })}</b><div><strong>${big ? long(big, { weekday: 'long' }) : y}</strong><small class="num">${long(d, { month: 'long' })}${n ? `, ${many1(n)}` : ''}</small></div><span><button class="tool" data-act="skymonth" data-v="-1" aria-label="Month before">${icon('left')}</button><button class="tool" data-act="skymonth" data-v="1" aria-label="Month after" ${O.month < 0 ? '' : 'disabled'}>${icon('right')}</button></span></header>
    <div class="mo3" aria-hidden="true">${[...'MTWTFSS'].map(x => h`<span>${x}</span>`)}</div>
    <div class="mo2">${Array.from({ length: lead }, () => h`<span></span>`)}${Array.from({ length: many }, (_, i) => { const t = new Date(y, m, i + 1).getTime() / 1000, n = c[i + 1] || 0, say = `${when(t)}${n ? ', ' + many1(n) : ''}`; return h`<button data-act="skyday" data-v="${t}" data-k="d${i}" class="num ${n ? 'has' : ''} ${(lead + i) % 7 > 4 ? 'wkd' : ''} ${!O.month && i + 1 === now.getDate() ? 'now' : ''}" aria-pressed="${O.day === t}" ${n ? '' : 'disabled'} aria-label="${say}" ${n ? h`data-tip="${say}"` : ''}>${i + 1}</button>` })}</div></section>`
}
const many1 = n => n === 1 ? '1 thing' : n + ' things'
function run(t) {
  if (!O.run || !$('skyriver')) { O.run = 0; return }
  const d = O.last ? Math.min(60, t - O.last) : 16; O.last = t; cut(O.cut + d / 10000)
  if (O.cut >= 1) { O.run = 0; changed() } else requestAnimationFrame(run)
}
export const TRAILS = { open: id => pick(id), hot: n => { seen = n; head() }, laid: () => setTimeout(() => { changed(); scale(); head() }), sized: () => { scale(); head() } }
export function drawRiver(n, q) {
  N = n; n.find(q)
  const el = $('skyriver'); if (!el) return
  if (!el._on) {
    el._on = true; const go = e => { const r = el.getBoundingClientRect(); O.run = O.day = 0; N.day(0); cut((e.clientX - r.left - N.x0) / (N.x1 - N.x0)) }
    el.onpointerdown = e => { el.setPointerCapture(e.pointerId); go(e); el.onpointermove = go }; el.onpointerup = el.onpointercancel = () => { el.onpointermove = null; changed() }
    el.onkeydown = e => { const d = { ArrowLeft: -.02, ArrowRight: .02, Home: -1, End: 1 }[e.key]; if (d) { e.preventDefault(); cut(O.cut + d) } }
    const room = el.parentElement, on = e => N.point(e.type === 'pointerover' || e.type === 'focusin' ? e.target.closest('[data-trail]')?.dataset.trail : '')
    for (const t of ['pointerover', 'focusin']) room.addEventListener(t, e => { if (e.target.closest('[data-trail]')) on(e) }); for (const t of ['pointerout', 'focusout']) room.addEventListener(t, e => { if (e.target.closest('[data-trail]')) on(e) })
  }
  n.room(O.at && innerWidth > 900 && n.nodes.some(x => x.id === O.at) ? 300 : 0); n.mark(O.at); n.day(O.day); cut(O.cut)
}
export const RIVER = {
  skyat: (e, d) => pick(d.id),
  skymonth: (e, d) => { O.month = Math.min(0, O.month + +d.v); changed() },
  skyday(e, d) { O.day = O.day === +d.v ? 0 : +d.v; O.at = ''; O.run = 0; O.cut = 1; if (!$('skyriver')) location.hash = '#/data'; changed() },
  skysort(e, d) { O.off.has(d.v) ? O.off.delete(d.v) : O.off.add(d.v); localStorage.skyoff = JSON.stringify([...O.off]); cut(O.cut); changed() },
  skyrun() { if (O.run) { O.run = 0; return changed() } if (O.cut > .97) { O.day = 0; cut(0) } O.run = 1; O.last = 0; changed(); requestAnimationFrame(run) },
}
