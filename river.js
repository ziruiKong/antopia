// The first page of Pheromones: the sky, what one star is and hangs on, and under it the river of time, which can be drawn back and let run.
import { h, icon } from './core.js?v=d3e30099f3'
import { S, agent, changed, mark } from './store.js?v=7a4e8536ff'

export const O = { at: '', off: new Set(JSON.parse(localStorage.skyoff || '[]')), cut: 1, run: 0 }
const SORT = [['chats', 'Conversations', 6], ['tasks', 'Tasks', 0], ['memory', 'Remembered', 0], ['notes', 'Notes', 4], ['papers', 'Papers', 1], ['projects', 'Projects', 3], ['pages', 'Open pages', 5], ['tables', 'Tables', 2]]
const TONE = ['#d9552f', '#4766d6', '#23936c', '#b07d1e', '#8659c4', '#c2447f', '#2b8aa8', '#8a8f98']
const $ = id => document.getElementById(id), day = 86400
let N = null, from = 0, till = 0
const when = t => new Date(t * 1000).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: new Date(t * 1000).getFullYear() === new Date().getFullYear() ? undefined : 'numeric' })
export function pick(id) { O.at = O.at === id ? '' : id || ''; N?.mark(O.at); changed() }

const word = n => ({ chats: 'Conversation', tasks: 'Task', memory: 'Remembered', notes: 'Note', papers: 'Paper', projects: 'Project', pages: 'Open page', tables: 'Table', agents: n.id === '*you:' ? '' : 'Agent' })[n.sort] || ''
const row = n => h`<button data-act="skyat" data-id="${n.id}" data-k="${n.id}"><i style="background:${n.hue || TONE[n.tone ?? 7]}"></i><span class="cut">${n.name}</span>${n.t ? h`<small class="num">${when(n.t)}</small>` : ''}</button>`
function about() {
  const n = N?.nodes.find(x => x.id === O.at); if (!n) return ''
  const near = [...n.near].sort((a, b) => b.hub - a.hub || (b.t || 0) - (a.t || 0)), fact = n.sort === 'memory' && (S.notes || []).find(x => '*memory:' + x.id === n.id)
  return h`<aside class="sk-a" data-k="a${n.id}"><header>${n.by ? mark(n.by) : h`<i style="background:${n.hue || TONE[n.tone ?? 7]}"></i>`}<small>${[word(n), n.by && agent(n.by).name, n.t && when(n.t)].filter(Boolean).join(' · ')}</small></header>
    <h2>${n.name}</h2>${fact ? h`<p>${fact.text}</p>` : n.sort === 'notes' && n.says ? h`<p>${n.says}</p>` : ''}
    ${/^\*(you|place):/.test(n.id) ? '' : h`<button class="btn go" data-act="vopen" data-id="${n.id}">Open</button>`}
    ${near.length ? h`<div class="sk-n">${near.slice(0, 40).map(row)}</div>` : ''}</aside>`
}
export function river() {
  const have = new Set((N?.nodes || []).map(n => n.sort))
  return h`<canvas id="vweb" data-own data-k="sky" role="img" aria-label="Everything you and your agents did and kept, and how it hangs together"></canvas>
    <div class="sk-l" data-k="l">${SORT.filter(([k]) => have.has(k)).map(([k, w, c]) => h`<button data-act="skysort" data-v="${k}" data-k="${k}" aria-pressed="${!O.off.has(k)}"><i style="background:${TONE[c]}"></i>${w}</button>`)}</div>
    ${about()}
    <div class="sk-r" data-k="r"><button class="tool" data-act="skyrun" aria-label="${O.run ? 'Stop' : 'Watch it grow'}" title="${O.run ? 'Stop' : 'Watch it grow'}">${icon(O.run ? 'pause' : 'play')}</button><canvas id="skyriver" data-own role="slider" tabindex="0" aria-label="Time" aria-valuemin="0" aria-valuemax="100"></canvas><time class="num" id="skywhen" data-own></time></div>`
}
/** Every day a column of points, one for each thing of that day. */
function flow() {
  const el = $('skyriver'); if (!el || !N) return
  const r = el.getBoundingClientRect(); if (!r.width) return
  const k = Math.min(2, devicePixelRatio || 1), W = r.width, H = r.height, g = el.getContext('2d'), l = N.nodes.filter(n => n.t && !O.off.has(n.sort)).sort((a, b) => a.t - b.t)
  if (el.width !== Math.round(W * k)) { el.width = Math.round(W * k); el.height = Math.round(H * k) }
  till = Date.now() / 1000; const early = l[Math.floor(l.length * .04)]?.t || till; from = Math.min(till - 6 * day, early - day)
  g.setTransform(k, 0, 0, k, 0, 0); g.clearRect(0, 0, W, H)
  const step = 6, n = Math.floor(W / step), cols = Array.from({ length: n }, () => []), x = O.cut * W
  for (const q of l) cols[Math.max(0, Math.min(n - 1, Math.floor((q.t - from) / (till - from) * n)))].push(q)
  const most = Math.max(4, ...cols.map(c => c.length)), gap = Math.min(5, (H - 16) / most)
  cols.forEach((c, i) => {
    const on = i * step <= x, X = i * step + 1; g.globalAlpha = on ? .28 : .12; g.fillStyle = TONE[7]; g.fillRect(X, H - 13, 2, 2)
    c.sort((a, b) => a.sort < b.sort ? -1 : 1).forEach((q, j) => { g.globalAlpha = on ? .95 : .16; g.fillStyle = q.by && q.sort === 'chats' ? TONE[6] : TONE[q.tone ?? 7]; const s = Math.max(1.6, Math.min(3.4, gap * .72)); g.fillRect(X, H - 18 - j * gap, 3.4, s) })
  })
  g.globalAlpha = 1; g.fillStyle = TONE[0]; g.fillRect(Math.min(W - 1.5, Math.max(0, x - .75)), 0, 1.5, H - 8); g.beginPath(); g.arc(Math.min(W - 4, Math.max(4, x)), H - 8, 4, 0, 6.29); g.fill()
  const at = from + (till - from) * O.cut, w = $('skywhen'); if (w) w.textContent = O.cut > .995 ? 'Now' : when(at); el.setAttribute('aria-valuenow', Math.round(O.cut * 100))
}
const cut = v => { O.cut = Math.max(0, Math.min(1, v)); N?.show(O.cut > .995 ? Infinity : from + (till - from) * O.cut, O.off); flow() }
function run(t) {
  if (!O.run || !$('skyriver')) { O.run = 0; return }
  const d = O.last ? Math.min(60, t - O.last) : 16; O.last = t; cut(O.cut + d / 11000)
  if (O.cut >= 1) { O.run = 0; changed() } else requestAnimationFrame(run)
}
export function drawRiver(n, q) {
  const fresh = N !== n; N = n; n.find(q)
  const el = $('skyriver'); if (!el) return
  if (!el._on) {
    el._on = true; const go = e => { const r = el.getBoundingClientRect(); O.run = 0; cut((e.clientX - r.left) / r.width) }
    el.onpointerdown = e => { el.setPointerCapture(e.pointerId); go(e); el.onpointermove = go }; el.onpointerup = el.onpointercancel = () => { el.onpointermove = null; changed() }
    el.onkeydown = e => { const d = { ArrowLeft: -.02, ArrowRight: .02, Home: -1, End: 1 }[e.key]; if (d) { e.preventDefault(); cut(O.cut + d) } }
    new ResizeObserver(flow).observe(el)
  }
  n.pad = O.at && innerWidth > 900 ? 270 : 0; if (O.at) n.mark(O.at); cut(O.cut); if (fresh) setTimeout(changed)
}
export const RIVER = {
  skyat: (e, d) => pick(d.id),
  skysort(e, d) { O.off.has(d.v) ? O.off.delete(d.v) : O.off.add(d.v); localStorage.skyoff = JSON.stringify([...O.off]); cut(O.cut); changed() },
  skyrun() { if (O.run) { O.run = 0; return changed() } if (O.cut > .97) cut(0); O.run = 1; O.last = 0; changed(); requestAnimationFrame(run) },
}
