// The team's room: one channel per project where you and every agent write in turn, whatever
// platform it runs on. Name someone with @ and it is theirs; name a platform with no work here and it starts.
import { mic } from './mic.js?v=efb9eed693'
import { empty, fresh } from './void.js?v=efb9eed693'
import { grew, h, icon, now, plainly, toEnd } from './core.js?v=efb9eed693'
import { DID, RM, answering, line1, said, writing } from './room.js?v=efb9eed693'
import { plus } from './compose.js?v=efb9eed693'
import { S, all, face, mark, plat, practice, usable } from './store.js?v=efb9eed693'
import { tree } from './tree.js?v=efb9eed693'
import { code, edited } from './floor.js?v=efb9eed693'
import { sigil } from './sigil.js?v=efb9eed693'
import { farSaid, together } from './share.js?v=efb9eed693'
import { projects } from './start.js?v=efb9eed693'
import { scoutFace, scoutKeeps, scoutName, scoutRoom, unreadScout } from './scout.js?v=efb9eed693'
import { U1, tray, uploading } from './attach.js?v=efb9eed693'

export const M = { repo: '', text: '', at: null, i: 0, sent: {} }
const HERE = ['running', 'waiting', 'review', 'stopped']
/** The one with the latest news first. */
export function rooms() {
  const at = {}
  for (const e of S.room) at[e.repo] = e.t
  const has = new Set(all().map(t => t.repo))
  return projects().filter(([r]) => has.has(r)).sort((a, b) => (at[b[0]] || 0) - (at[a[0]] || 0))
}
export const roomRepo = () => rooms().some(([r]) => r === M.repo) ? M.repo : rooms()[0]?.[0]
/** Who can be named: agents with open work here first, then platforms that could start. */
export function people(repo) {
  const ts = all().filter(t => t.repo === repo && HERE.includes(t.state)), demo = all().some(t => t.repo === repo && t.engine === 'demo')
  const free = demo ? [] : S.agents.filter(a => usable(a) && !ts.some(t => (t.plays || t.engine) === a.id))
  return [...ts.map(t => ({ name: t.call, t, note: t.title })), ...(ts.length > 1 ? [{ name: 'all', note: 'Everyone at work here' }] : []), ...free.map(a => ({ name: a.name, a, note: 'Starts a new task with it' })), ...(S.scout && !demo ? [{ name: scoutName(), s: true, note: 'Looks after all your projects' }] : [])]
}
const found = repo => { const q = M.at?.q.toLowerCase(); return q == null ? [] : people(repo).filter(p => p.name.toLowerCase().includes(q)).slice(0, 7) }
export const picks = () => found(roomRepo())

/** What pressing Enter will do, said before you press it. */
function aim(repo) {
  const low = M.text.toLowerCase(), hit = people(repo).filter(p => low.includes('@' + p.name.toLowerCase()))
  const fresh = hit.filter(p => p.a), to = hit.filter(p => p.t)
  if (fresh.length) return `Starts a new task with ${fresh.map(p => p.name).join(' and ')}, on your account there`
  if (hit.some(p => p.name === 'all')) return 'Goes to everyone at work here'
  if (hit.some(p => p.s) && !to.length) return `${scoutName()} answers here`
  if (to.length) return `Goes to ${to.map(p => p.name).join(', ')}`
  return !M.text.trim() ? '' : S.settings.auto?.talk === false ? 'Nobody is named, so everyone gets it as something to know' : ''
}
const base = p => p.split('/').at(-1)

/** The lines it was looking at, or had just written, when it said this. */
export function source(e, most = 6) {
  if (!e.src || !['Edit', 'MultiEdit'].includes(e.src.name)) return ''
  const all_ = edited(e.src.input), i = Math.max(0, all_.findIndex(r => r[0])), rows = all_.slice(i, i + most)
  return rows.length ? h`<a class="src1" href="#/task/${e.from_id}/review"><span class="mute small">${icon('file')}${e.src.label}</span><div class="ls">${rows.map(([k, l]) => h`<div class="ln ${k}">${code(l)}</div>`)}</div></a>` : ''
}
/** The change and the last test run behind a message. */
export function proofs(e) {
  const f = e.files || [], c = e.check
  return f.length || c ? h`<p class="prf1">${f.slice(0, 4).map(x => h`<a href="#/task/${e.from_id}/review" title="${x.path}">${icon('file')}${base(x.path)}${grew(x.add, x.del)}</a>`)}${f.length > 4 ? h`<span class="mute">and ${f.length - 4} more</span>` : ''}${c ? h`<a class="${c.ok ? 'work' : 'bad'}" href="#/task/${e.from_id}/trace" title="${c.cmd}">${icon(c.ok ? 'check' : 'x')}${c.n ? `${c.n} tests ${c.ok ? 'pass' : 'ran, not all pass'}` : c.ok ? 'Tests pass' : 'Tests fail'}</a>` : ''}</p>` : ''
}
/** Ready-made first lines, for a room where nobody has written yet. */
function openers(repo, ts) {
  const demo = all().some(t => t.repo === repo && t.engine === 'demo'), a = S.agents.find(usable)
  return ts.length ? ['How is everyone getting on?', 'What would you do next, and why?', 'Does anyone see a problem in what we have so far?']
    : demo || !a ? ['How is everyone getting on?'] : [`@${a.name} Read the project and tell me what you would fix first.`, `@${a.name} Which parts have no tests?`]
}

/** What the page shows: the standing assistant, what it keeps, one project's room, or its agents. */
export const seen1 = () => { const v = localStorage.teamsee || (S.scout ? 'scout' : 'chat'); return ['scout', 'goals'].includes(v) && !S.scout || ['chat', 'tree'].includes(v) && !roomRepo() ? S.scout ? 'scout' : 'chat' : v }
/** The pages that belong to Scout, in a small list at the side of this page only. */
function side() {
  const r = roomRepo(), l = [...(S.scout ? [['scout', scoutName(), icon('eye')]] : []), ...(r ? [['chat', 'Group chat', icon('chat')]] : []), ...(r && all().some(t => t.repo === r) ? [['tree', 'Colony', icon('swarm')]] : []), ...(S.scout ? [['goals', 'Goals', icon('check')]] : [])]
  return l.length < 2 ? '' : h`<nav class="tmn" aria-label="${scoutName()}">${l.map(([v, w, ic]) => h`<button type="button" data-act="teamsee" data-v="${v}" title="${w}" ${seen1() === v ? h`aria-current="page"` : ''}>${ic}<span>${w}</span>${v === 'scout' && seen1() !== 'scout' && unreadScout() ? h`<i class="tmn1" title="New from ${scoutName()}"></i>` : ''}</button>`)}</nav>`
}
export const team = () => h`<div class="tmf" data-k="tmf">${side()}<div class="tmrm">${room1()}</div></div>`

function room1() {
  const repo = roomRepo()
  if (seen1() === 'scout' && S.scout) return scoutRoom()
  if (seen1() === 'goals' && S.scout) return scoutKeeps()
  if (!repo) return empty({ k: 'team', title: 'The room is empty', text: 'It opens with your first task.', act: fresh() })
  const list = rooms(), ids = projects().map(([r]) => r), name = list.find(([r]) => r === repo)[1]
  const ts = all().filter(t => t.repo === repo), l = [...S.room.filter(e => e.repo === repo), ...farSaid(repo)].sort((a, b) => a.t - b.t), on = ts.filter(t => HERE.includes(t.state)), next = ts.filter(t => t.state === 'queued')
  let last = null, prev = null
  const days = []
  for (const e of l) {
    const k = new Date(e.t * 1000).toDateString()
    if (k !== days.at(-1)?.k) { days.push({ k, t: e.t, l: [], done: 0, asks: 0 }); last = prev = null }
    const d = days.at(-1), same = last && !DID[e.kind] && !DID[last.kind] && last.from === e.from && !!last.far === !!e.far && !e.re && e.t - last.t < 240
    if (e.kind === 'done') d.done++; else if (e.kind === 'ask') d.asks++
    last = e
    d.l.push(line1(e, same, l, prev)); prev = e
  }
  const call = d => d.k === new Date().toDateString() ? 'Today' : d.k === new Date(Date.now() - 864e5).toDateString() ? 'Yesterday' : new Date(d.t * 1000).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' })
  const sum = d => [d.done && `${d.done} finished`, d.asks && `${d.asks} ${d.asks === 1 ? 'question' : 'questions'}`].filter(Boolean).join(', ') || `${d.l.length} messages`
  const rows = days.map((d, i) => h`<section class="day1" id="day${i}" data-k="d${d.k}"><div class="dayl"><button data-act="days" aria-expanded="${!!M.days}" ${days.length < 2 ? 'disabled' : ''}><b>${call(d)}</b><span>${sum(d)}</span>${days.length > 1 ? icon('down') : ''}</button>${M.days ? h`<div class="day2 glass">${days.map((x, j) => h`<button data-act="dayto" data-v="day${j}" aria-current="${x === d}"><b>${call(x)}</b><span>${sum(x)}</span></button>`).reverse()}</div>` : ''}</div>${d.l}</section>`)
  const asks = on.filter(t => t.state === 'waiting').length
  const waits = on.filter(t => l.some(e => e.kind === 'you' && e.tos?.includes(t.id) && now() - e.t < 600 && !l.some(r => r.from_id === t.id && r.kind === 'say' && r.t > e.t)))
  const P = found(repo), free = people(repo).filter(p => p.a), line = e => e ? `${e.from}: ${plainly(e.kind === 'join' ? `took on ${e.title || e.text}` : e.kind === 'hand' ? 'took over a task' : e.text).replace(/\[([^\]]*)\]\([^)]*\)/g, '$1').replace(/^#+ /gm, '').replace(/[`*]/g, '').replace(/\s+/g, ' ').slice(0, 120)}` : 'Nothing said yet'
  const which = h`<label class="sel">${sigil(repo, ids, 16)}<select data-pick="room" aria-label="Project">${list.map(([r, n]) => { const e = S.room.findLast(e => e.repo === r); return h`<option value="${r}" data-sig="${r}" ${e ? h`data-note="${line(e)}"` : ''} ${r === repo ? 'selected' : ''}>${n}</option>` })}</select>${icon('down')}</label>`
  return h`<div class="tm1" data-k="team">
    <section class="tmc">
      ${seen1() === 'tree' && ts.length ? h`<div class="tmtree" data-k="tmtree">${tree(repo)}</div>${list.length > 1 ? h`<div class="hbt tmw">${which}</div>` : ''}` : ''}<div class="msgs" id="msgs" ${seen1() === 'tree' && ts.length ? 'hidden' : ''}><div>${rows.length ? rows : h`<div class="hello1"><div class="troop">${['Atta', 'Lasius', 'Formica'].map(call => face({ call, engine: S.agents.filter(usable)[['Atta', 'Lasius', 'Formica'].indexOf(call)]?.id || 'claude' }, true))}</div><h2>Say what this project should become</h2><p class="mute">Everyone who works here reads along. What they find out, ask and answer appears in between.</p><div>${openers(repo, on).map(x => h`<button data-act="roomfill" data-v="${x}">${said(x)}</button>`)}</div></div>`}${waits.map(t => writing(t))}${[S.typing?.[repo] || []].flat().filter(w => !waits.some(t => t.call === w.call)).map(w => writing(w))}</div></div>
      <div class="compose dock1 tqbox" data-k="say">${toEnd()}<div class="newbox hb1 dk3">${P.length ? h`<div class="atl glass" data-k="atl">${P.map((p, i) => h`<button data-act="atname" data-v="${p.name}" data-k="${p.name}" ${i === M.i % P.length ? 'data-on' : ''}>${p.t ? plat(p.t).mark : p.a ? mark(p.a.id) : p.s ? scoutFace() : icon('swarm')}<b>${p.name}</b><span class="mute small cut">${p.note}</span></button>`)}</div>` : ''}<div class="hbw">${answering()}${tray('roommsg')}<textarea id="roommsg" data-files data-in="roommsg" rows="1" placeholder="Message the team" aria-label="Write to the team">${M.text}</textarea>
        <div class="hb3">${plus('roommsg')}<span class="push row">${mic('roommsg')}<button type="button" class="btn go round" data-act="roomsend" aria-label="Send" title="Send, Enter" ${M.busy || uploading('roommsg') || !M.text.trim() && !U1.roommsg?.length ? 'disabled' : ''}>${icon('send')}</button></span></div></div>
        <div class="hbt">${which}<label class="sel">${icon('chat')}<select data-pick="roomtalk" aria-label="Who answers"><option value="1" data-note="They answer you and each other, briefly, on a small model">Anyone may answer</option><option value="" data-note="The others only read along" ${S.settings.auto?.talk === false ? 'selected' : ''}>Only who I name</option></select>${icon('down')}</label><span class="push"></span>${together(repo)}<span class="mute small cut">${aim(repo)}</span></div></div></div></section>
  </div>`
}
/** Follow the @ being typed. */
export function typed(el) {
  M.text = el.value
  const m = el.value.slice(0, el.selectionStart).match(/(?:^|\s)@([\w.'-]{0,20})$/)
  M.at = m ? { q: m[1] } : null; M.i = 0
}
export function name(el, v) {
  const end = el.selectionStart, head = el.value.slice(0, end).replace(/@[\w.'-]*$/, '') + '@' + v + ' '
  M.text = el.value = head + el.value.slice(end)
  M.at = null; el.focus(); el.setSelectionRange(head.length, head.length)
}
