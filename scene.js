// An old conversation through the same eyes as a colony: its agent and the helpers it sent out,
// drawn by the very views a project has. While one is drawn, it stands in for the project's own tasks.
import { empty } from './void.js?v=a99a9d8ceb'
import { day, dur, get, h, icon, many, plainly, raw, unfold } from './core.js?v=a99a9d8ceb'
import { S, agent, changed, mark, usable } from './store.js?v=a99a9d8ceb'
import { desks1 } from './floor.js?v=a99a9d8ceb'
import { graph, paintGraph, send } from './graph.js?v=a99a9d8ceb'
import { paintTree } from './tree.js?v=a99a9d8ceb'
import { relay, paintRelay } from './relay.js?v=a99a9d8ceb'
import { replay, paintReplay, Y } from './replay.js?v=a99a9d8ceb'

export const OLDV = [['', 'chat', 'Conversation'], ['files', 'file', 'Files'], ['live', 'log', 'Live'], ['graph', 'graph', 'Graph'], ['handoffs', 'relay', 'Handoffs'], ['replay', 'play', 'Replay']]
export const SCENES = ['live', 'graph', 'handoffs', 'replay']
const D1 = {}, PICK = {}
const key1 = (id, n) => id + '|' + (n ?? '')
const USED = { files: /Read|Edit|Write/, terminal: /Bash|PowerShell|Script|Exec/i, search: /Grep|Glob|Search$/, web: /Web/ }

async function load(id, n) {
  const k = key1(id, n), d = D1[k] ||= {}
  if (d.busy) return
  d.busy = true
  try {
    const r = await get(`session?id=${encodeURIComponent(id)}&cast=1${n == null ? '' : '&at=' + n}`), had = new Set((d.r?.tasks || []).flatMap(t => t.trail.map(x => x[0])))
    // What it did since the last look travels along its line.
    if (d.r) r.tasks.forEach(t => t.trail.filter(x => !had.has(x[0])).slice(-4).forEach((x, i) => { const u = Object.keys(USED).find(u => USED[u].test(x[2])) || 'tools', a = 'a' + t.call; setTimeout(() => { send(a, u, 'call'); setTimeout(send, 900, u, a, x[6] === false ? 'bad' : 'answer') }, 200 + i * 500) }))
    d.r = r; d.error = ''
  } catch (e) { d.error = e.message }
  d.busy = false; d.t = Date.now(); changed()
}
/** The turn that is played back: the one you chose, else the last in which it sent helpers, else the last with work in it. */
const turnOf = id => PICK[id] ?? (l => (l.findLast(t => t.subs) || l.findLast(t => t.tools) || l.at(-1))?.n)(S.sess[id]?.turns || [])
let at = null
function held() { if (!at) return null; const d = D1[key1(at.id, at.v === 'replay' ? turnOf(at.id) : null)]; return d?.r?.tasks.length ? d.r : null }

/** Runs f with the conversation's agents in the place of the project's. */
function within(r, f, pick) {
  const k = { tasks: S.tasks, room: S.room, notes: S.notes, swarms: S.swarms, scope: S.scope, full: S.full, old: S.old }
  Object.assign(S, { tasks: Object.fromEntries(r.tasks.map(t => [t.id, t])), room: r.room, notes: [], swarms: [], scope: '', full: Object.fromEntries(r.tasks.map(t => [t.id, { spans: r.spans[t.id] || [] }])), old: { pick } })
  try { return f() } finally { Object.assign(S, k) }
}
/** The page of one view. Links that would lead to a task lead to the place in this conversation. */
export function scene1(id, v) {
  if (at?.id !== id || at.v !== v) { Y.at = null; Y.play = null }
  at = { id, v }
  const n = v === 'replay' ? turnOf(id) : null, d = D1[key1(id, n)], turns = S.sess[id]?.turns
  if (v === 'replay' && !turns) return hush()
  if (!d) { queueMicrotask(() => load(id, n)); return hush() }
  if (!d.r) return d.error ? h`<div class="calm"><b>This can't be read</b>${d.error}</div>` : hush()
  if (!d.r.tasks.length) return empty({ k: 'scene', part: true, title: 'Only words were exchanged here', text: 'No tool was used and no helper was sent.' })
  if (v === 'handoffs' && d.r.tasks.length === 1) return turns ? duet(id, d.r.tasks[0], turns) : hush()
  const draw = { live: desks1, graph, handoffs: relay, replay }[v]
  const page = String(within(d.r, draw, v === 'replay' && turns.length > 1 ? which(id, turns, n) : '')).replace(/#\/task\/(o\d+)[^"]*/g, (_, o) => { const t = d.r.tasks.find(t => t.id === o); return `#/traces/${encodeURIComponent(id)}${t?.turn != null ? '/' + t.turn : ''}` }).replace(/ data-ant="o\d+"/g, '')
  return h`<div class="rise scn1" data-k="${v}${n ?? ''}">${raw(page)}</div>`
}
const hush = () => h`<div class="hush" data-k="hush"><i></i><i></i><i></i></div>`
const line = (t, n = 90) => (t.label.replace(/\[image[^\]]*\]/gi, ' ').replace(/\\(?=\s|$)/g, '').replace(/\s+/g, ' ').trim() || 'A picture').slice(0, n)
/** One agent and you: what you gave it, how long it was at it, and what it gave back. The next one can go to another agent. */
const said1 = s => plainly(s).replace(/^::?[a-z-]+\{.*?\}\s*/gim, '').replace(/\[([^\]]+)\]\([^)]*\)/g, '$1').replace(/\[([^\]]+)\]\([^)]*$/, '$1').replace(/[*`#>]+/g, '').replace(/ - /g, '  ').replace(/\s+/g, ' ').trim()
function duet(id, t, turns) {
  const all = S.wide['duet' + id], l = [...turns].reverse(), to = encodeURIComponent(id), others = S.agents.filter(a => usable(a) && a.id !== t.engine), name = agent(t.engine).name
  return h`<div class="due1 rise" data-k="due">
    <div class="due2"><b>You</b><span></span><b>${mark(t.engine)}${name}</b></div>
    <div class="due3 nxd1" data-k="next"><p class="mute">Your next message</p>${beads(0)}<div class="row"><button class="btn" data-act="passon" data-id="${id}" data-to="${t.engine}">${mark(t.engine)}${name}</button>${others.map(a => h`<button class="btn" data-k="${a.id}" data-act="passon" data-id="${id}" data-to="${a.id}" title="${a.name} takes over, with the whole record">${mark(a.id)}${a.name}</button>`)}</div></div>
    ${(all ? l : l.slice(0, 12)).map(x => h`<a class="due3" data-k="t${x.n}" href="#/traces/${to}/${x.n}"><p>${line(x, 400)}</p>${beads(x.tools, x.errors, dur(x.secs))}<div><p>${said1(x.said).slice(0, 400) || h`<span class="mute">No words came back</span>`}</p><small class="mute num">${day(x.t0)}${x.files ? h`, ${many(x.files, 'file')} changed` : ''}</small></div></a>`)}
    ${l.length > 12 ? h`${unfold('duet' + id, all, `${l.length - 12} earlier`, '')}` : ''}</div>`
}
/** Its steps as beads on the way from you to it: one bead a step, red where one failed. */
const beads = (n, bad = 0, t = '') => h`<span class="bds"><span aria-hidden="true">${Array.from({ length: Math.min(n, 16) }, (_, i) => h`<i class="${i < bad ? 'bad' : ''}"></i>`)}</span>${t ? h`<small class="mute num">${n ? `${many(n, 'step')}, ` : ''}${t}</small>` : ''}</span>`
function which(id, turns, n) {
  const l = turns.filter(t => t.tools || t.n === n).slice(-80).reverse()
  return h`<label class="sel wht1" data-k="which">${icon('chat')}<select data-pick="oldturn" data-id="${id}" aria-label="Which turn">${l.map(t => h`<option value="${t.n}" ${t.n === n ? 'selected' : ''} data-note="${t.tools} ${t.tools === 1 ? 'step' : 'steps'}${t.subs ? `, ${t.subs} ${t.subs === 1 ? 'helper' : 'helpers'}` : ''}">${line(t)}</option>`)}</select>${icon('down')}</label>`
}
export const pickTurn = (id, n) => { PICK[id] = +n; Y.at = null; Y.play = null; changed() }
/** After each redraw: the lines, measured where things stand. */
export function paintScene() {
  const r = document.querySelector('.scn1') && held()
  const go = () => { paintGraph(); paintTree(); paintRelay(); paintReplay(changed) }
  r ? within(r, go) : go()
}
// A conversation that is going on elsewhere, in a terminal or an app, keeps moving here.
setInterval(() => {
  if (!at || document.hidden || !document.querySelector('.scn1')) return
  const n = at.v === 'replay' ? turnOf(at.id) : null, d = D1[key1(at.id, n)]
  if (d?.r && Date.now() - d.t > (d.r.live ? 4000 : 30000)) load(at.id, n)
}, 1500)
