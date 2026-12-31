// Work passed from one agent to another, like a relay: who has it, what came with it,
// and whether it was checked before the next one built on it.
import { empty } from './void.js?v=a99a9d8ceb'
import { h, icon, many, plainly, ticks, unfold } from './core.js?v=a99a9d8ceb'
import { S, all, mine, bill, face, mark, plat } from './store.js?v=a99a9d8ceb'
import { proofs, source } from './team.js?v=a99a9d8ceb'
import { sw } from './graph.js?v=a99a9d8ceb'

const bald = s => s.replace(/\*\*|^#+ /gm, '')
const cut = (s, n) => (s = String(s || '').replace(/\s+/g, ' ').trim()).length > n ? s.slice(0, n - 1) + '…' : s

/** Every pair that passed something on, in their own words, with what it rests on. */
function pairs(ts) {
  const ids = new Set(ts.map(t => t.id)), P = new Map()
  const put = (a, b, x) => { const k = a + '>' + b; P.has(k) || P.set(k, { k, a, b, items: [], at: 0 }); const p = P.get(k); p.items.push(x); p.at = Math.max(p.at, x.t) }
  const open = []
  for (const e of S.room) {
    if (e.kind === 'ask' && ids.has(e.from_id) && ids.has(e.to_id)) { const x = { k: e.id, t: e.t, says: [[e.from_id, e.text]], st: ['run', 'Waiting for the answer'] }; put(e.from_id, e.to_id, x); open.push([e, x]) }
    else if (e.kind === 'reply') { const i = open.findIndex(([q]) => q.from_id === e.to_id && q.to_id === e.from_id); if (i >= 0) { const [, x] = open.splice(i, 1)[0]; x.says.push([e.from_id, e.text]); x.st = null } }
    else if (e.kind === 'hand' && ids.has(e.from_id)) { const t = S.tasks[e.from_id], [from] = e.text.split(' to '), latest = S.room.findLast(o => o.kind === 'hand' && o.from_id === t.id) === e; put('p:' + from, e.from_id, { k: e.id, t: e.t, head: t.title, says: [], e: { from_id: t.id, files: e.files || (latest ? t.changed : []) }, st: latest ? proof(t) : ['ok', 'Passed on again since'] }) }
  }
  for (const n of S.notes) if (n.kind === 'learned' && ids.has(n.task)) for (const r of n.read) if (ids.has(r) && r !== n.task) put(n.task, r, { k: n.id + r, t: n.t, says: [[n.task, n.text]], e: S.room.find(e => e.kind === 'note' && e.from_id === n.task && e.text === n.text), src: true, st: null })
  for (const t of ts) for (const a of t.after) if (ids.has(a)) { const f = S.tasks[a], over = f.state === 'merged'; put(a, t.id, { k: 'a' + a + t.id, t: f.phases.at(-1)[0], head: f.title, says: f.final ? [[a, plainly(f.final).split(/\n\n/)[0]]] : [], e: { from_id: a, files: f.changed }, st: over ? proof(f) : f.state === 'review' ? ['warn', `Done. ${t.call} gets it once you merge`] : ['', { queued: `${f.call} has not started`, stopped: `${f.call} is paused`, waiting: `${f.call} waits for your answer` }[f.state] || `${f.call} is still at it`] }) }
  for (const p of P.values()) p.items.sort((a, b) => b.t - a.t)
  return [...P.values()].sort((a, b) => b.at - a.at)
}
const proof = t => ['running', 'waiting'].includes(t.state) ? ['run', `With ${t.call}`] : { backed: ['ok', 'Tests passed'], docs: ['ok', 'Documents only'], failed: ['bad', 'The check fails'] }[t.verdict] || ['warn', 'Not proven by a test']
const ICON = { run: h`<i class="ring run"></i>`, ok: h`<i class="dot merged"></i>`, warn: h`<i class="tri"></i>`, bad: h`<i class="tri bad"></i>`, '': h`<i class="ring"></i>` }

export function relay() {
  const s = sw(), last = mine().at(-1), ts = mine().filter(t => (s ? s.tasks.some(x => x.id === t.id) : t.repo === last?.repo) && t.state !== 'discarded').slice(-8), P = pairs(ts)
  return h`<div class="relay" data-k="relay"><div class="lane"><svg id="rsvg" data-own aria-hidden="true"></svg>
    <div class="rcards">${ts.map(card)}</div>
    ${P.length ? h`<div class="rcols">${P.map(col)}</div>` : S.old ? empty({ k: 'relay', part: true, title: 'One agent did all of this', text: 'What an agent gives to its helpers, and what comes back, shows up here.' }) : empty({ k: 'relay', part: true, title: 'Nothing has been passed on yet', text: 'Questions, findings and finished parts that go from one agent to another show up here.' })}</div></div>`
}
function card(t) {
  const next = all().filter(o => o.state === 'queued' && o.after.includes(t.id)), d = t.doing
  const on = { running: ['info', 'Working'], waiting: ['warn', 'Needs you'], review: ['ok', 'In review'], over: ['ok', 'Finished'], failed: ['err', 'Failed'] }[t.state] || ['', { queued: 'Not started', merged: 'Merged', stopped: 'Paused' }[t.state]]
  return h`<a class="rc ${t.state}" data-k="${t.id}" data-r="${t.id}" data-ant="${t.id}" href="#/task/${t.id}/talk"><span class="row"><span class="lg">${plat(t).mark}</span><span class="nm2"><b>${t.call}</b><small>${plat(t).name.replace(' (practice)', '')}</small></span>${bill(t) ? h`<span class="num small mute">${bill(t)}</span>` : ''}<span class="bdg s ${on[0]}">${t.state === 'running' ? h`<i class="ring run"></i>` : ''}${on[1]}</span></span>
    <p class="two">${t.title}</p>
    <span class="slot1 cut">${t.state === 'running' && d ? h`${icon({ Bash: 'terminal', Check: 'check' }[d.name] || (d.kind === 'model' ? 'model' : 'file'))}<b class="cut">${cut(d.label || 'Thinking', 40)}</b>` : next.length ? h`<span class="mute">Up next</span>${face(next[0])}<b class="cut">${next[0].title}</b>${next.length > 1 ? `+${next.length - 1}` : ''}` : h`<span class="mute">${{ queued: 'Waits for its turn', over: t.helper ? 'Handed its result back' : many(t.steps, 'step') + ' in all', review: 'Waits for you', merged: 'Ready for a task', waiting: 'Stopped until you answer' }[t.state] || 'Ready for a task'}</span>`}</span></a>`
}
const who = k => { const t = S.tasks[k]; if (t) return h`${plat(t).mark}${t.call}`; const a = S.agents.find(a => a.name === k.slice(2)); return h`${mark(a?.id || k.slice(2))}${k.slice(2)}` }
function col(p) {
  const key = 'rel' + p.k, all_ = S.wide[key], l = all_ ? p.items : p.items.slice(0, 3)
  return h`<section class="rcol" data-k="${p.k}" data-a="${p.a}" data-b="${p.b}"><h3>${who(p.a)}${icon('to')}${who(p.b)}<span class="push num">${p.items.length}</span></h3>
    ${l.map(x => h`<div class="ri" data-k="${x.k}">${x.head ? h`<b>${x.head}</b>` : ''}${x.says.filter(([, w]) => w).map(([k, w], n) => h`<p class="${n ? 'rans' : ''}">${x.says.length > 1 ? h`<b>${S.tasks[k]?.call}</b> ` : ''}${ticks(all_ ? S.old ? bald(w) : w : cut(S.old ? bald(w) : w, 260))}</p>`)}${x.src && x.e ? source(x.e, 4) : x.e && !x.src ? proofs(x.e) : ''}${x.st ? h`<span class="small mute row">${ICON[x.st[0]]}${x.st[1]}</span>` : ''}</div>`)}
    ${p.items.length > 3 ? h`${unfold(key, all_, p.items.length - 3, '')}` : ''}</section>`
}

let sig = '', born = {}
/** Cards and columns are joined by lines that leave a card at its foot and enter a column at its head. */
export function paintRelay() {
  const svg = document.getElementById('rsvg')
  if (!svg) { sig = ''; born = {}; return }
  const lane = svg.parentElement, o = lane.getBoundingClientRect(), cards = {}
  lane.querySelectorAll('[data-r]').forEach(e => { const r = e.getBoundingClientRect(); cards[e.dataset.r] = { x: r.left - o.left + r.width / 2, y: r.bottom - o.top, n: 0 } })
  const cols = [...lane.querySelectorAll('.rcol')].map(e => { const r = e.getBoundingClientRect(); return { a: e.dataset.a, b: e.dataset.b, x: r.left - o.left, w: r.width, y: r.top - o.top, id: e.dataset.a + '>' + e.dataset.b } })
  const L = []
  cols.forEach((c, i) => [[c.a, .44], [c.b, .56]].forEach(([k, f], j) => { const p = cards[k]; if (p) L.push({ id: c.id + j, x0: Math.round(p.x), y0: Math.round(p.y), x1: Math.round(c.x + c.w * f), y1: Math.round(c.y), lane: i * 2 + j }) }))
  const now_ = JSON.stringify(L) + lane.scrollWidth
  if (now_ === sig) return
  for (const l of L) born[l.id] ||= Date.now()
  sig = now_
  svg.setAttribute('width', lane.scrollWidth); svg.setAttribute('height', lane.offsetHeight)
  svg.innerHTML = L.map(l => {
    const mid = l.y0 + 16 + l.lane % 6 * 5, d = Math.abs(l.x1 - l.x0), s = Math.sign(l.x1 - l.x0), r = Math.min(9, d / 2)
    const path = d < 2 ? `M${l.x0},${l.y0}V${l.y1}` : `M${l.x0},${l.y0}V${mid - r}Q${l.x0},${mid} ${l.x0 + s * r},${mid}H${l.x1 - s * r}Q${l.x1},${mid} ${l.x1},${mid + r}V${l.y1}`
    return `<g class="${Date.now() - born[l.id] > 1200 ? '' : 'new'}"><path pathLength="1" d="${path}"/><circle cx="${l.x0}" cy="${l.y0}" r="3"/><circle cx="${l.x1}" cy="${l.y1}" r="3"/><path class="go1" pathLength="100" d="${path}"/></g>`
  }).join('')
}
addEventListener('resize', () => paintRelay())

