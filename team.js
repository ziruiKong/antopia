// The team's room: one channel per project where you and every agent write in turn, whatever
// platform it runs on. Name someone with @ and it is theirs; name a platform with no work here and it starts.
import { empty, fresh } from './void.js'
import { clock, dur, grew, h, icon, md, now, plainly, ticks, toEnd } from './core.js'
import { S, all, agent, face, mark, plat, practice, usable } from './store.js'
import { tree } from './tree.js'
import { code, edited } from './floor.js'
import { sigil } from './sigil.js'
import { avatar, farSaid, together } from './share.js'
import { projects } from './start.js'
import { U1, attached, clip, tray, uploading } from './attach.js'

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
  return [...ts.map(t => ({ name: t.call, t, note: t.title })), ...(ts.length > 1 ? [{ name: 'all', note: 'Everyone at work here' }] : []), ...free.map(a => ({ name: a.name, a, note: 'Starts a new task with it' }))]
}
const found = repo => { const q = M.at?.q.toLowerCase(); return q == null ? [] : people(repo).filter(p => p.name.toLowerCase().includes(q)).slice(0, 7) }
export const picks = () => found(roomRepo())

/** What pressing Enter will do, said before you press it. */
function aim(repo) {
  const low = M.text.toLowerCase(), hit = people(repo).filter(p => low.includes('@' + p.name.toLowerCase()))
  const fresh = hit.filter(p => p.a), to = hit.filter(p => p.t)
  if (fresh.length) return `Starts a new task with ${fresh.map(p => p.name).join(' and ')}, on your account there`
  if (hit.some(p => p.name === 'all')) return 'Goes to everyone at work here'
  if (to.length) return `Goes to ${to.map(p => p.name).join(', ')}`
  if (U1.roommsg?.length) return 'Goes with the file to everyone at work here'
  return M.text.trim() ? 'Nobody is named, so everyone gets it as something to know' : ''
}
const said = text => plainly(String(text)).split(/(@[\w.'-]+(?: Code| CLI)?)/).map((x, i) => i % 2 ? h`<span class="atn">${x}</span>` : ticks(x))
const at1 = (to, id) => { const t = S.tasks[id]; return h`<span class="atn">${t ? plat(t).mark : ''}@${to}</span>` }
/** What became of a question: answered, still open, or nobody could. */
function came(e, l) {
  const r = l.find(r => r.kind === 'reply' && r.t > e.t && r.from_id === e.to_id && r.to_id === e.from_id && String(r.re).slice(0, 200) === e.text.slice(0, 200)), t = S.tasks[e.to_id]
  if (r) return h`<p class="ans1 ok">${icon('check')}${r.from} ${r.t - e.t < 2 ? 'answered at once' : `answered after ${dur(r.t - e.t)}`}</p>`
  return t && all().find(x => x.id === e.from_id)?.asks?.some(a => a.to_id === e.to_id) ? h`<p class="ans1">${icon('clock')}Waiting for ${t.call}</p>` : ''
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
const DID = { join: 'took on', done: 'finished', hand: 'took over' }

function message(e, same, l) {
  if (e.far) {
    const mine = e.kind === 'you', p = e.far, did = DID[e.kind]
    return h`<div class="msg1 farm ${same ? 'on1st' : ''}" data-k="${e.id}">${same ? h`<span></span>` : mine ? avatar(p.name, p.id) : face({ call: e.from, engine: e.engine }, true)}<div>${same ? '' : h`<p class="by"><b>${mine ? p.name : e.from}</b><span class="mute">${mine ? '' : `with ${p.name}`}${did ? `, ${did} ${e.title || ''}` : e.to ? ` to ${e.to}` : ''}</span><span class="mute small num">${clock(e.t)}</span></p>`}${did === 'took over' ? '' : h`<p>${said(e.text)}</p>`}</div></div>`
  }
  const you = e.kind === 'you', did = DID[e.kind], t = S.tasks[e.from_id], name = e.title || t?.title
  return h`<div class="msg1 ${same ? 'on1st' : ''}" data-k="${e.id}">${same ? h`<span></span>` : you ? h`<span class="youp">${icon('you')}</span>` : face({ call: e.from, engine: e.engine }, true)}<div>
    ${same ? '' : h`<p class="by"><b>${e.from}</b>${did ? h`<span class="mute">${did}${name ? h` <a href="#/task/${e.from_id}">${name}</a>` : ''}${e.kind === 'hand' ? ` (${e.text.replace(' to ', ', now ')})` : ''}</span>` : ''}${e.kind === 'ask' ? h`<span class="hlp1 ${e.help ? 'on' : ''}">${e.help ? 'Needs help' : 'Question'}</span>` : ''}<span class="mute small num">${clock(e.t)}</span></p>`}
    ${e.re ? h`<p class="re1"><b>${e.to}</b> ${ticks(plainly(e.re))}</p>` : ''}
    ${e.kind === 'join' ? h`<p class="mute clip3">${ticks(e.text === name ? t?.prompt || '' : e.text)}</p>` : e.kind === 'done' ? h`<div class="md">${md(e.text)}</div>` : e.kind === 'hand' ? '' : h`<p>${e.to ? h`${at1(e.to, e.to_id)} ` : ''}${said(e.text)}</p>`}${e.kind === 'ask' ? came(e, l) : ''}${attached(e.att)}
    ${e.kind === 'note' ? source(e) : ''}${['done', 'hand'].includes(e.kind) ? proofs(e) : ''}</div></div>`
}

/** Ready-made first lines, for a room where nobody has written yet. */
function openers(repo, ts) {
  const demo = all().some(t => t.repo === repo && t.engine === 'demo'), a = S.agents.find(usable)
  return ts.length ? ['@all What are you working on, and what is in your way?', `@${ts[0].call} Show me what you have so far.`, 'Keep changes small, and add a test for each one.']
    : demo || !a ? ['Keep changes small, and add a test for each one.'] : [`@${a.name} Read the project and tell me what you would fix first.`, `@${a.name} Which parts have no tests?`]
}

export function team() {
  const repo = roomRepo()
  if (!repo) return empty({ k: 'team', title: 'The room is empty', text: 'It opens with your first task.', act: fresh() })
  const list = rooms(), ids = projects().map(([r]) => r), name = list.find(([r]) => r === repo)[1]
  const ts = all().filter(t => t.repo === repo), l = [...S.room.filter(e => e.repo === repo), ...farSaid(repo)].sort((a, b) => a.t - b.t), on = ts.filter(t => HERE.includes(t.state)), next = ts.filter(t => t.state === 'queued')
  let last = null
  const days = []
  for (const e of l) {
    const k = new Date(e.t * 1000).toDateString()
    if (k !== days.at(-1)?.k) { days.push({ k, t: e.t, l: [], done: 0, asks: 0 }); last = null }
    const d = days.at(-1), same = last && !DID[e.kind] && !DID[last.kind] && last.from === e.from && last.to === e.to && !e.re && e.t - last.t < 180
    if (e.kind === 'done') d.done++; else if (e.kind === 'ask') d.asks++
    last = e
    d.l.push(message(e, same, l))
  }
  const call = d => d.k === new Date().toDateString() ? 'Today' : d.k === new Date(Date.now() - 864e5).toDateString() ? 'Yesterday' : new Date(d.t * 1000).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' })
  const sum = d => [d.done && `${d.done} finished`, d.asks && `${d.asks} ${d.asks === 1 ? 'question' : 'questions'}`].filter(Boolean).join(', ') || `${d.l.length} messages`
  const rows = days.map((d, i) => h`<section class="day1" id="day${i}" data-k="d${d.k}"><div class="dayl"><button data-act="days" aria-expanded="${!!M.days}" ${days.length < 2 ? 'disabled' : ''}><b>${call(d)}</b><span>${sum(d)}</span>${days.length > 1 ? icon('down') : ''}</button>${M.days ? h`<div class="day2 glass">${days.map((x, j) => h`<button data-act="dayto" data-v="day${j}" aria-current="${x === d}"><b>${call(x)}</b><span>${sum(x)}</span></button>`).reverse()}</div>` : ''}</div>${d.l}</section>`)
  const asks = on.filter(t => t.state === 'waiting').length
  const waits = on.filter(t => l.some(e => e.kind === 'you' && e.tos?.includes(t.id) && now() - e.t < 600 && !l.some(r => r.from_id === t.id && r.kind === 'say' && r.t > e.t)))
  const P = found(repo), free = people(repo).filter(p => p.a), line = e => e ? `${e.from}: ${plainly(e.kind === 'join' ? `took on ${e.title || e.text}` : e.kind === 'hand' ? 'took over a task' : e.text).replace(/\[([^\]]*)\]\([^)]*\)/g, '$1').replace(/^#+ /gm, '').replace(/[`*]/g, '').replace(/\s+/g, ' ').slice(0, 120)}` : 'Nothing said yet'
  return h`<div class="tm1" data-k="team">
    <section class="tmc"><header><label class="sel tms1">${sigil(repo, ids, 20)}<select data-pick="room" aria-label="Project">${list.map(([r, n]) => { const e = S.room.findLast(e => e.repo === r); return h`<option value="${r}" data-sig="${r}" ${e ? h`data-note="${line(e)}"` : ''} ${r === repo ? 'selected' : ''}>${n}</option>` })}</select>${icon('down')}</label>${practice(ts.find(t => t.engine === 'demo'))}
        <span class="push"></span>${on.length || ts.length ? h`<div class="glide seg tms2" role="group" aria-label="Show">${[['chat', 'Chat', 'chat'], ['tree', 'Agents', 'graph']].map(([v, w, ic]) => h`<button data-act="teamsee" data-v="${v}" aria-pressed="${(localStorage.teamsee || 'chat') === v}">${icon(ic)}${w}</button>`)}</div>` : ''}${together(repo)}</header>
      ${localStorage.teamsee === 'tree' && ts.length ? h`<div class="tmtree" data-k="tmtree">${tree(repo)}</div>` : ''}<div class="msgs" id="msgs" ${localStorage.teamsee === 'tree' && ts.length ? 'hidden' : ''}><div>${rows.length ? rows : h`<div class="hello1"><div class="troop">${['Atta', 'Lasius', 'Formica'].map(call => face({ call, engine: S.agents.filter(usable)[['Atta', 'Lasius', 'Formica'].indexOf(call)]?.id || 'claude' }, true))}</div><h2>Say what this project should become</h2><p class="mute">Everyone who works here reads along. What they find out, ask and answer appears in between.</p><div>${openers(repo, on).map(x => h`<button data-act="roomfill" data-v="${x}">${said(x)}</button>`)}</div></div>`}${waits.map(t => h`<div class="sys typing" data-k="w${t.id}">${plat(t).mark}<span><b>${t.call}</b> is reading your message</span><i></i><i></i><i></i></div>`)}</div></div>
      <div class="say1" data-k="say">${toEnd()}${P.length ? h`<div class="atl glass" data-k="atl">${P.map((p, i) => h`<button data-act="atname" data-v="${p.name}" data-k="${p.name}" ${i === M.i % P.length ? 'data-on' : ''}>${p.t ? plat(p.t).mark : p.a ? mark(p.a.id) : icon('swarm')}<b>${p.name}</b><span class="mute small cut">${p.note}</span></button>`)}</div>` : ''}
        ${tray('roommsg')}<textarea id="roommsg" data-files data-in="roommsg" rows="1" placeholder="Write to ${name}. @ names someone" aria-label="Write to the team">${M.text}</textarea>
        <div class="row">${clip('roommsg', 'roommsg')}<button class="tool" data-act="atopen" title="Name someone" aria-label="Name someone">@</button><span class="mute small cut">${aim(repo) || (on.length ? 'Everyone here can read this' : '')}</span><button class="btn go push round" data-act="roomsend" aria-label="Send" title="Send, Enter" ${M.busy || uploading('roommsg') || !M.text.trim() && !U1.roommsg?.length ? 'disabled' : ''}>${icon('send')}</button></div></div></section>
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
