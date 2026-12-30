// A new conversation, started from the sidebar: pick who, say what, go.
import { PICK, picked } from './skills.js'
import { plus } from './compose.js'
import { FOLD } from './sigil.js'
import { reach } from './apps.js'
import { clip, tray } from './attach.js'
import { ago, h, icon, many, md, names, toEnd, way } from './core.js'
import { S, all, mark, models, usable } from './store.js'
import { P, WHY, chosen, needs } from './plan.js'
import { sigil } from './sigil.js'
import { tools } from './compose.js'
import { autopilot } from './auto.js'
import { T1, planned, when } from './clock.js'

export const N = { on: false, repo: '', engine: '', model: '', text: '', busy: false, many: false, mate: '', split: false, swarm: false, from: null, mk: null, raw: {} }
const PLANNERS = ['claude', 'codex', 'deepseek']      // one of them has to divide the work
const last = p => p.split(/[\\/]/).pop()

/** Projects you have worked on, latest first. */
export function projects() {
  const m = new Map()
  for (const t of all().reverse()) m.has(t.repo) || m.set(t.repo, t.repo_name)
  for (const r of S.settings.repos) m.has(r) || m.set(r, last(r))
  // Two folders of the same name are told apart by a number.
  const n = {}
  return [...m].map(([r, w]) => [r, (n[w] = (n[w] || 0) + 1) > 1 ? `${w} ${n[w]}` : w])
}
export const who = () => S.agents.find(a => a.id === N.engine) || chosen()

const WAYS = [['', 'one', 'One agent', 'One does it, alone'], ['swarm', 'swarm', 'Swarm', 'All of them talk and share it out'], ['many', 'many', 'Contest', 'Same task for each, you keep the best'], ['split', 'split', 'Plan first', 'You approve the parts before anyone starts']]
const now1 = () => N.swarm ? 'swarm' : N.many ? 'many' : N.split ? 'split' : ''
/** Choose how the work is done. */
export function way1(v) {
  N.swarm = v === 'swarm'; N.split = v === 'split'
  N.many = v === 'many'
}
/** How many agents each platform sends, for a swarm and for a contest; your last choice stays. */
const CREW = JSON.parse(localStorage.crew1 || '{}'), how2 = () => N.swarm ? 'swarm' : 'many'
const count1 = id => CREW[how2()]?.[id] ?? (N.swarm ? 2 : 1)
export const crewed = () => Object.fromEntries(S.agents.filter(usable).map(a => [a.id, count1(a.id)]))
export const crewList = () => Object.entries(crewed()).flatMap(([id, n]) => Array(n).fill(id))
export function crew1(id, n) { CREW[how2()] = { ...CREW[how2()], [id]: +n }; localStorage.crew1 = JSON.stringify(CREW) }
export const C1 = { on: false }
/** One button for all of them: who takes part and how many in all. It opens the list where you set the numbers. */
const crewPick = ready => {
  const l = ready.map(a => [a, count1(a.id)]), n = l.reduce((x, y) => x + y[1], 0)
  return h`<span class="anchor crw" data-k="crw"><button type="button" class="crb" data-act="crewopen" aria-expanded="${C1.on}" aria-label="Agents taking part: ${n}"><span class="crs" aria-hidden="true">${l.filter(x => x[1]).map(([x]) => h`<i data-k="${x.id}">${mark(x.id)}</i>`)}</span><b class="num">${many(n, 'agent')}</b>${icon('down')}</button>
    ${C1.on ? h`<div class="crp" role="dialog" aria-label="Who takes part">${l.map(([x, k]) => h`<div class="${k ? '' : 'none1'}" data-k="${x.id}">${mark(x.id)}<b>${x.name}</b><span class="stp" role="group" aria-label="How many ${x.name} agents"><button type="button" data-act="crewn" data-id="${x.id}" data-n="${k - 1}" ${k ? '' : 'disabled'} aria-label="One ${x.name} agent less">${icon('minus')}</button><output class="num">${k}</output><button type="button" data-act="crewn" data-id="${x.id}" data-n="${k + 1}" ${k < 4 ? '' : 'disabled'} aria-label="One more ${x.name} agent">${icon('plus')}</button></span></div>`)}</div>` : ''}</span>`
}
/** Going on with an old conversation has a draft of its own; what you had begun in New chat waits. */
export function aim1(x) {
  if (N.from?.here && N.from.id === x.id) return
  if (!N.from?.here) N.kept = { repo: N.repo, text: N.text, engine: N.engine, model: N.model }
  way1(''); Object.assign(N, { repo: x.path, text: '', from: { id: x.id, title: x.title, by: x.by, here: true }, model: '', mate: '', mk: null })
  if (x.place === 'folder') N.raw = { ...N.raw, [x.path]: 1 }
  const own = S.agents.find(a => a.id === x.by); if (own && usable(own)) N.engine = x.by
}
export function unaim() { if (N.from?.here) Object.assign(N, { from: null, ...N.kept }) }
/** The box under an old conversation: the same one, without the choices that are already made. */
export function goBox(first = '') {
  const a = who(), ok = usable(a), busy = N.busy, mates = S.agents.filter(x => usable(x) && x.id !== a.id)
  if (N.mate && N.mate !== 'all' && !mates.some(x => x.id === N.mate)) N.mate = ''
  const from = N.from?.by
  return h`<div class="compose dock1" data-k="say">${first ? '' : toEnd()}<form class="newbox hb1 dk3" id="newbox"><div class="hbw">${picked('newtext')}${tray('newtext')}<textarea id="newtext" data-files data-in="newtext" data-repo="${N.repo}" rows="1" placeholder="${from ? `Go on with ${a.name}` : `What should ${a.name} do?`}" aria-label="Message">${N.text}</textarea>
    <div class="hb3">${plus('newtext')}${autopilot(true)}<span class="push row"><label class="sel">${mark(a.id, !ok)}<select data-pick="engine" aria-label="Agent">${S.agents.filter(x => x.state !== 'missing').sort((x, y) => from ? (y.id === from) - (x.id === from) : usable(y) - usable(x)).map(x => h`<option value="${x.id}" ${x.id === a.id ? 'selected' : ''} data-logo="${x.id}" data-note="${!usable(x) ? 'Needs one step' : !from ? '' : x.id === from ? 'Remembers all of this' : 'Takes over, with the whole record'}">${x.name}</option>`)}</select>${icon('down')}</label>${ok && a.models.length ? h`<label class="sel mdl"><select data-pick="model" aria-label="Model">${models(a, N.model)}</select>${icon('down')}</label>` : ''}<button type="button" class="btn go round" data-act="newgo" aria-label="${busy ? 'Starting' : 'Send'}" ${busy || !ok || !N.text.trim() ? 'disabled' : ''}>${busy ? h`<i class="spin"></i>` : icon('send')}</button></span></div></div>
    <div class="hbt">${first || h`<span class="sel">${FOLD}<span class="cut">${N.from?.name || last(N.repo || '') || 'No folder'}</span></span>`}${mates.length ? h`<label class="sel">${N.mate && N.mate !== 'all' ? mark(N.mate) : icon('swarm')}<select data-pick="mate" aria-label="Who helps"><option value="">On its own</option>${mates.map(x => h`<option value="${x.id}" ${x.id === N.mate ? 'selected' : ''} data-logo="${x.id}" data-note="Takes a part of the work">With ${x.name}</option>`)}${mates.length > 1 ? h`<option value="all" ${N.mate === 'all' ? 'selected' : ''} data-note="Everyone who is ready takes a part">With all of them</option>` : ''}</select>${icon('down')}</label>` : ''}${reach()}</div></form></div>`
}
/** Everyday jobs, each with the questions that decide how good the result is. A press writes the brief; you fill the gaps. */
const JOBS = [
  ['slides', 'image', 'Slides', '', 'Make slides about [topic] for [who will watch], [10] minutes long.\nThe one thing they should remember: [message].\nStyle: [calm, few words, large type].'],
  ['report', 'log', 'Report', '', 'Write a report on [question] from [files or sources].\nIt is for [reader], at most [4] pages.\nName the source of every number, and say what is still uncertain.'],
  ['table', 'board', 'Spreadsheet', '', 'Clean [file] and answer: [question].\nKeep the original untouched, list every row you left out and why, and make one page I can print.'],
  ['study', 'search', 'Research', 'swarm', 'Find out [question].\nOne of you collects sources, one works out the numbers, one checks every claim against its source. Hand in one report of [3] pages with links.'],
  ['apply', 'you', 'Application', '', 'Write my application for [programme or job] from [my CV and its page].\nInvent nothing about me. Where something is missing, ask me. Then list what I still have to do, with dates.'],
  ['game', 'play', 'Game', 'many', 'Make a small game: [idea].\nOne HTML file, keyboard and touch, playable in ten seconds, a best score that stays.'],
  ['code', 'terminal', 'Code', '', 'Change [what] so that [what is true afterwards].\nLeave [what] alone. Add a test that fails without the change.'],
]
export function job(id) {
  const [, , , w, text] = JOBS.find(j => j[0] === id)
  way1(w && S.agents.filter(usable).length + (w === 'swarm' ? 1 : 0) > 1 ? w : ''); N.text = text
}
/** The next gap in the text, as [from, to]; it goes round. */
export const gap = (v, at = 0) => { const l = [...v.matchAll(/\[[^\[\]\n]{1,60}\]/g)], m = l.find(x => x.index >= at) || l[0]; return m ? [m.index, m.index + m[0].length] : null }
const MADE = new Set(JOBS.flatMap(j => j[4].match(/\[[^\]]+\]/g))), given = x => /\d|,/.test(x)
/** A gap of ours that still has to be filled, as [from, to]. */
export const open1 = v => { const m = [...v.matchAll(/\[[^\[\]\n]+\]/g)].find(x => MADE.has(x[0]) && !given(x[0])); return m ? [m.index, m.index + m[0].length] : null }
/** What we proposed and you left as it was, without its brackets. */
export const settle = v => v.replace(/\[([^\[\]\n]+)\]/g, (x, w) => MADE.has(x) ? w : x)
const jobs = () => N.text.trim() || PICK.newtext || N.from || P.answer ? '' : h`<div class="jobs1" role="group" aria-label="Start with">${JOBS.map(([id, i, n]) => h`<button type="button" data-act="job" data-v="${id}" data-k="${id}">${icon(i)}${n}</button>`)}</div>`
/** The one place where work begins: what to do, where, how, and by whom. */
export function hero() {
  unaim()
  const a = who(), ps = projects(), ready = S.agents.filter(usable), ok = usable(a), busy = N.busy || P.busy, planner = PLANNERS.includes(a?.id), info = P.info?.path === N.repo ? P.info : null
  N.repo ||= S.scope || ps[0]?.[0] || ''
  if (N.repo && !ps.some(([p]) => p === N.repo)) ps.unshift([N.repo, last(N.repo)])
  const no = busy || (N.swarm || N.many ? crewList().length < 2 : !ok || N.split && !planner) || !N.text.trim() || !N.repo
  const tip = N.swarm || N.many ? crewList().length < 2 ? 'Choose at least two agents.' : '' : !ok ? h`${needs(a)} <button type="button" class="link" data-act="linkfor" data-id="${a.id}">Connect it</button>` : N.split && !planner ? h`${a.name} can't plan yet. Choose ${names(PLANNERS.map(p => S.agents.find(x => x.id === p)?.name).filter(Boolean), 'or')}.` : N.split ? h`<button type="button" class="link" data-act="newown">Write the parts yourself</button>` : N.raw[N.repo] ? 'Git is added when you start. Your files stay as they are.' : info?.dirty ? `Agents won't see ${many(info.dirty, 'file')} that ${info.dirty === 1 ? 'is' : 'are'} not committed.` : P.info && !P.info.ok ? WHY[P.info.why] : ''
  return h`<form class="newbox hb1" id="newbox" aria-label="New chat"><div class="hbw">${N.from ? h`<div class="frm2">${icon('undo')}<span class="cut">Goes on from <b>${N.from.title}</b></span>${a?.id === N.from.by && a.id !== 'deepseek' ? '' : h`<span class="mute">with the whole record</span>`}<button type="button" class="tool push" data-act="unfrom" aria-label="Start afresh instead" title="Start afresh instead">${icon('x')}</button></div>` : ''}${picked('newtext')}${tray('newtext')}<textarea id="newtext" ${N.swarm || N.split ? '' : 'data-files'} data-in="newtext" data-repo="${N.repo}" rows="2" placeholder="${N.swarm ? 'What should they get done together?' : N.many ? 'What should each of them try?' : N.split ? 'What should be true when it is done?' : N.from ? 'What should happen next?' : `What should ${a?.name || 'an agent'} do?`}" aria-label="Message">${N.text}</textarea>
    <div class="hb3">${plus('newtext', !(N.swarm || N.split))}${autopilot(true)}<span class="push row">${N.swarm || N.many ? crewPick(ready) : h`<label class="sel">${mark(a.id, !ok)}<select data-pick="engine" aria-label="Agent">${S.agents.filter(x => x.state !== 'missing').sort((x, y) => usable(y) - usable(x)).map(x => h`<option value="${x.id}" ${x.id === a.id ? 'selected' : ''} data-logo="${x.id}" ${usable(x) ? '' : 'data-note="Needs one step"'}>${x.name}</option>`)}</select>${icon('down')}</label>${ok && a.models.length ? h`<label class="sel mdl"><select data-pick="model" aria-label="Model">${models(a, N.model)}</select>${icon('down')}</label>` : ''}`}<button type="button" class="btn go round" data-act="${N.swarm ? 'newswarm' : N.split ? 'newsplit' : timed() ? 'clockadd' : 'newgo'}" aria-label="${busy ? 'Starting' : timed() ? 'Schedule it' : 'Start'}" ${no ? 'disabled' : ''}>${busy ? h`<i class="spin"></i>` : icon(timed() ? 'clock' : 'send')}</button></span></div></div>
    <div class="hbt"><span class="anchor"><label class="sel">${FOLD}${where(ps)}${icon('down')}</label>${N.mk == null ? '' : h`<div class="mkp glass" role="dialog" aria-label="New project"><input type="text" id="mkname" data-in="mkname" value="${N.mk}" maxlength="60" placeholder="Name of the project" aria-label="Name of the project" autocomplete="off"><button type="button" class="btn go" data-act="mkgo">Create</button><small class="mute">A folder with Git, in ${S.settings.home || '~/ANTOPIA'}</small></div>`}</span><label class="sel">${way(WAYS.find(w => w[0] === now1())[1])}<select data-pick="way" aria-label="How it is done">${WAYS.map(([v, f, n, d]) => h`<option value="${v}" ${v === now1() ? 'selected' : ''} data-way="${f}" data-note="${d}">${n}</option>`)}</select>${icon('down')}</label>${now1() || N.from ? '' : when()}${timed() ? '' : reach()}</div></form>
    ${jobs()}${tip ? h`<p class="hb5 mute">${tip}</p>` : ''}${P.answer ? h`<section class="ans2"><h2>${a.name} answers</h2><div class="md">${md(P.answer)}</div></section>` : ''}${planned()}`
}
/** A time is set: sending keeps the work for then. */
export const timed = () => !!T1.every && !now1() && !N.from
/** Folders you worked in before, outside ANTOPIA. A folder that is gone can't be worked in. */
const before = ps => (S.sessions || []).filter(f => f.chats.length && f.place !== 'gone' && !ps.some(([p]) => p.toLowerCase() === f.path.toLowerCase())).sort((a, b) => a.titled - b.titled || b.t - a.t).slice(0, 14)
const where = ps => h`<select data-pick="repo" aria-label="Project"><option value="*" data-ic="plus">New project</option><option value="+" data-ic="folder">Open a folder</option>${N.repo ? '' : h`<option value="" selected>Choose a project</option>`}${ps.map(([p, n], i) => h`<option value="${p}" data-sig="${p}" ${p === N.repo ? 'selected' : ''} ${i ? '' : 'data-cut'}>${n}</option>`)}${before(ps).map((f, i) => h`<option value="${f.path}" ${i ? '' : 'data-cut'} ${f.place === 'folder' ? 'data-raw="1"' : ''} data-note="Past session, ${ago(f.t)}">${f.name}</option>`)}</select>`
