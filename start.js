// A new conversation, started from the sidebar: pick who, say what, go.
import { mic } from './mic.js?v=808c466242'
import { picked } from './skills.js?v=4de3abc5ad'
import { plus } from './compose.js?v=6d0bf6b1f4'
import { FOLD } from './sigil.js?v=53d131741d'
import { reach } from './apps.js?v=c149041019'
import { clip, tray } from './attach.js?v=c300c8323b'
import { ago, h, icon, many, md, names, toEnd, way } from './core.js?v=06a6512a7f'
import { S, all, choices as models, mark, usable, usual } from './store.js?v=4742d021c3'
import { botsNow } from './bots.js?v=7db2dce336'
import { P, WHY, chosen, needs } from './plan.js?v=b4875bcfc7'
import { sigil } from './sigil.js?v=53d131741d'
import { tools } from './compose.js?v=6d0bf6b1f4'
import { autopilot } from './auto.js?v=55256ba8b6'
import { machineAgent, machineHost } from './machines.js?v=df2a941911'
import { cloudPicker, cloudPlace } from './cloud.js?v=376aa541f9'
import { T1, planned, when } from './clock.js?v=721babd635'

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
/** Who takes the job: a bot, which works through several platforms, or one platform by itself. */
export const who = () => { const id = N.engine || localStorage.who || 'bot:' + S.bots[0]?.id, b = !N.from && !N.split && id.startsWith('bot:') && (botsNow().find(x => x.id === id) || botsNow()[0]); return b || S.agents.find(a => a.id === id) || chosen() }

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
/** Who does it and with which model, in one field: a row for each platform, a square for each of its models. */
const whoList = (l, a, note, host) => h`<select data-pick="engine" data-grid aria-label="Agent and model">${l.map(x => { const ms = !x.bot && (host ? x.id === a.id && usable(x) : usable(x)) && x.models?.length ? models(x, '') : [['', x.name]], own = x.id === a.id
  return ms.map(([v, n]) => h`<option value="${x.id}|${v}" ${own && (v === N.model || !v && !ms.some(m => m[0] === N.model)) ? 'selected' : ''} data-logo="${x.id}" data-name="${x.name}" data-note="${note(x)}">${v || usual(x.id) && ms.length > 1 ? n : x.name}</option>`) })}</select>`
/** The box under an old conversation: the same one, without the choices that are already made. */
export function goBox(first = '') {
  const a = who(), ok = usable(a), busy = N.busy, mates = S.agents.filter(x => usable(x) && x.id !== a.id)
  if (N.mate && N.mate !== 'all' && !mates.some(x => x.id === N.mate)) N.mate = ''
  const from = N.from?.by
  return h`<div class="compose dock1" data-k="say">${first ? '' : toEnd()}<form class="newbox hb1 dk3" id="newbox"><div class="hbw">${picked('newtext')}${tray('newtext')}<textarea id="newtext" data-files data-in="newtext" data-repo="${N.repo}" rows="1" placeholder="${from ? `Go on with ${a.name}` : `What should ${a.name} do?`}" aria-label="Message">${N.text}</textarea>
    <div class="hb3">${plus('newtext')}${autopilot(true)}<span class="push row"><label class="sel">${mark(a.id, !ok)}${whoList(S.agents.filter(x => x.state !== 'missing').sort((x, y) => from ? (y.id === from) - (x.id === from) : usable(y) - usable(x)), a, x => !usable(x) ? 'Needs one step' : !from ? '' : x.id === from ? 'Remembers all of this' : 'Takes over, with the whole record')}${icon('down')}</label>${mic('newtext')}<button type="button" class="btn go round" data-act="newgo" aria-label="${busy ? 'Starting' : 'Send'}" ${busy || !ok || !N.text.trim() ? 'disabled' : ''}>${busy ? h`<i class="spin"></i>` : icon('send')}</button></span></div></div>
    <div class="hbt">${first || h`<span class="sel">${FOLD}<span class="cut">${N.from?.name || last(N.repo || '') || 'No folder'}</span></span>`}${mates.length ? h`<label class="sel">${N.mate && N.mate !== 'all' ? mark(N.mate) : icon('swarm')}<select data-pick="mate" aria-label="Who helps"><option value="">On its own</option>${mates.map(x => h`<option value="${x.id}" ${x.id === N.mate ? 'selected' : ''} data-logo="${x.id}" data-note="Takes a part of the work">With ${x.name}</option>`)}${mates.length > 1 ? h`<option value="all" ${N.mate === 'all' ? 'selected' : ''} data-note="Everyone who is ready takes a part">With all of them</option>` : ''}</select>${icon('down')}</label>` : ''}${reach()}</div></form></div>`
}
/** The one place where work begins: what to do, where, how, and by whom. */
export function hero() {
  unaim()
  const canPick = !now1() && !N.from && !inTerm() && !timed(), host = canPick && machineHost(N.host)
  const a = who(), ps = projects(), ready = S.agents.filter(usable), ok = host ? machineAgent(a.id) : usable(a), busy = N.busy || P.busy, planner = PLANNERS.includes(a?.id), info = P.info?.path === N.repo ? P.info : null
  N.repo ||= S.scope || ps[0]?.[0] || ''
  if (N.repo && !ps.some(([p]) => p === N.repo)) ps.unshift([N.repo, last(N.repo)])
  const no = busy || (N.swarm || N.many ? crewList().length < 2 : !ok || N.split && !planner) || !N.text.trim() && !inTerm() || !N.repo
  const tip = N.swarm || N.many ? crewList().length < 2 ? 'Choose at least two agents.' : '' : !ok ? h`${needs(a)} <button type="button" class="link" data-act="linkfor" data-id="${a.id}">Connect it</button>` : N.split && !planner ? h`${a.name} can't plan yet. Choose ${names(PLANNERS.map(p => S.agents.find(x => x.id === p)?.name).filter(Boolean), 'or')}.` : N.split ? h`<button type="button" class="link" data-act="newown">Write the parts yourself</button>` : N.raw[N.repo] ? 'Git is added when you start. Your files stay as they are.' : info?.dirty ? `Agents won't see ${many(info.dirty, 'file')} that ${info.dirty === 1 ? 'is' : 'are'} not committed.` : P.info && !P.info.ok ? WHY[P.info.why] : ''
  return h`<form class="newbox hb1" id="newbox" aria-label="New chat"><div class="hbw">${N.from ? h`<div class="frm2">${icon(N.from.aside ? 'aside' : 'undo')}<span class="cut">${N.from.aside ? 'Side chat of' : 'Goes on from'} <b>${N.from.title}</b></span>${N.from.aside || a?.id === N.from.by && a.id !== 'deepseek' ? '' : h`<span class="mute">with the whole record</span>`}<button type="button" class="tool push" data-act="unfrom" aria-label="Start afresh instead" title="Start afresh instead">${icon('x')}</button></div>` : ''}${picked('newtext')}${tray('newtext')}<textarea id="newtext" ${N.swarm || N.split ? '' : 'data-files'} data-in="newtext" data-repo="${N.repo}" rows="2" placeholder="${N.swarm ? 'What should they get done together?' : N.many ? 'What should each of them try?' : N.split ? 'What should be true when it is done?' : N.from ? 'What should happen next?' : `What should ${a?.name || 'an agent'} do?`}" aria-label="Message">${N.text}</textarea>
    <div class="hb3">${inTerm() ? '' : plus('newtext', !(N.swarm || N.split))}${inTerm() ? '' : autopilot(true)}<span class="push row">${N.swarm || N.many ? crewPick(ready) : h`<label class="sel">${mark(a.id, !ok)}${whoList((host ? S.agents.filter(x => machineAgent(x.id)) : [...N.split ? [] : botsNow(), ...S.agents.filter(x => x.state !== 'missing').sort((x, y) => usable(y) - usable(x))]), a, x => x.bot ? 'Works through several agents at once' : host || usable(x) ? '' : 'Needs one step', !!host)}${icon('down')}</label>`}${mic('newtext')}<button type="button" class="btn go round" data-act="${N.swarm ? 'newswarm' : N.split ? 'newsplit' : timed() ? 'clockadd' : 'newgo'}" aria-label="${busy ? 'Starting' : timed() ? 'Schedule it' : 'Start'}" ${no ? 'disabled' : ''}>${busy ? h`<i class="spin"></i>` : icon(timed() ? 'clock' : 'send')}</button></span></div></div>
    <div class="hbt"><span class="anchor"><label class="sel">${FOLD}${where(ps)}${icon('down')}</label>${N.mk == null ? '' : h`<div class="mkp glass" role="dialog" aria-label="New project"><input type="text" id="mkname" data-in="mkname" value="${N.mk}" maxlength="60" placeholder="Name of the project" aria-label="Name of the project" autocomplete="off"><button type="button" class="btn go" data-act="mkgo">Create</button><small class="mute">A folder with Git, in ${S.settings.home || '~/ANTOPIA'}</small></div>`}</span>${inTerm() ? '' : h`<label class="sel">${way(WAYS.find(w => w[0] === now1())[1])}<select data-pick="way" aria-label="How it is done">${WAYS.map(([v, f, n, d]) => h`<option value="${v}" ${v === now1() ? 'selected' : ''} data-way="${f}" data-note="${d}">${n}</option>`)}</select>${icon('down')}</label>`}${now1() || N.from || !S.terms ? '' : h`<label class="sel">${icon(inTerm() ? 'terminal' : 'chat')}<select data-pick="newin" aria-label="Open as"><option value="" data-ic="chat" ${inTerm() ? '' : 'selected'}>Chat</option><option value="term" data-ic="terminal" ${inTerm() ? 'selected' : ''}>Terminal</option></select>${icon('down')}</label>`}${canPick ? cloudPicker(N.repo, a, host, cloudPlace(N.repo, a, N.host)) : ''}${now1() || N.from || inTerm() || host || N.host === 'cloud' ? '' : when()}${timed() || inTerm() || host || N.host === 'cloud' ? '' : reach()}</div></form>
    ${tip ? h`<p class="hb5 mute">${tip}</p>` : ''}${P.answer ? h`<section class="ans2"><h2>${a.name} answers</h2><div class="md">${md(P.answer)}</div></section>` : ''}${planned()}`
}
/** New work opens in the agent's own terminal instead of a chat. */
export const inTerm = () => localStorage.newin === 'term' && !!S.terms && !now1() && !N.from
/** A time is set: sending keeps the work for then. */
export const timed = () => !!T1.every && !now1() && !N.from && !inTerm()
/** Folders you worked in before, outside ANTOPIA. A folder that is gone can't be worked in. */
const before = ps => (S.sessions || []).filter(f => f.chats.length && f.place !== 'gone' && !ps.some(([p]) => p.toLowerCase() === f.path.toLowerCase())).sort((a, b) => a.titled - b.titled || b.t - a.t).slice(0, 14)
const where = ps => h`<select data-pick="repo" aria-label="Project"><option value="*" data-ic="plus">New project</option><option value="+" data-ic="folder">Open a folder</option>${S.terms ? h`<option value="#" data-ic="github">From GitHub</option>` : ''}${N.repo ? '' : h`<option value="" selected>Choose a project</option>`}${ps.map(([p, n], i) => h`<option value="${p}" data-sig="${p}" ${p === N.repo ? 'selected' : ''} ${i ? '' : 'data-cut'}>${n}</option>`)}${before(ps).map((f, i) => h`<option value="${f.path}" ${i ? '' : 'data-cut'} ${f.place === 'folder' ? 'data-raw="1"' : ''} data-note="Past session, ${ago(f.t)}">${f.name}</option>`)}</select>`
