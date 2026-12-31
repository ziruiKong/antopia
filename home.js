import { pixel } from './pixel.js?v=bcac9351b3'
// The colony: what needs you now, what everyone has been doing, all the work.
import { tree } from './tree.js?v=bcac9351b3'
import { activity } from './view.js?v=bcac9351b3'
import { parting, showing } from './crew1.js?v=bcac9351b3'
import { projects } from './start.js?v=bcac9351b3'
import { sigil } from './sigil.js?v=bcac9351b3'
import { onto } from './onto.js?v=bcac9351b3'
import { clock, dots, dur, grew, h, icon, many, md, money, names, now, raw, roll, since, tile } from './core.js?v=bcac9351b3'
import { brief } from './now.js?v=bcac9351b3'
import { floor, states } from './floor.js?v=bcac9351b3'
import { recap } from './recap.js?v=bcac9351b3'
import { road } from './road.js?v=bcac9351b3'
import { together } from './share.js?v=bcac9351b3'
import { graph, sw } from './graph.js?v=bcac9351b3'
import { relay } from './relay.js?v=bcac9351b3'
import { replay } from './replay.js?v=bcac9351b3'
import { scripted } from './skills.js?v=bcac9351b3'
import { stream } from './stream.js?v=bcac9351b3'
import { group } from './swarm.js?v=bcac9351b3'
import { proof, stops, threads, where } from './flow.js?v=bcac9351b3'
import { hint } from './keys.js?v=bcac9351b3'
import { PRAC, S, STATE, agent, all, mine, queue, practice, current, desk, onPage, face, facts, mark, midnight, nm, plat, presses, spent, thinker, usable, verdict, wants, why } from './store.js?v=bcac9351b3'

export function home() {
  const page = pages()
  // Every view of a project ends in the box where the talk goes on.
  return S.scope && (mine().length || S.settings.repos.includes(S.scope)) ? raw(String(page).replace(/<\/div>\s*$/, onto() + '</div>')) : page
}
function pages() {
  const tasks = mine()
  if (!tasks.length && !sw() && !S.settings.repos.includes(S.scope)) return empty()
  const now_ = current(), away = S.scope && now_.cur && now_.cur.t.repo !== S.scope, cur = away ? null : now_.cur, rest = away ? [] : now_.rest
  const see = localStorage.see, view = !tasks.length && see !== 'graph' ? 'live' : [...VIEWS, ...TASKS].some(v => v[0] === see) ? see : 'live', inTasks = TASKS.some(v => v[0] === view), w = view === 'flow' && where()
  const head = h`<header class="bar1">${where1()}<div class="glide under vw1" role="group" aria-label="View">${VIEWS.map(([k, ic, name]) => h`<button data-act="view" data-v="${k}" aria-pressed="${view === k || k === 'plan' && inTasks}" title="${name}">${pixel(k)}<span>${name}</span></button>`)}</div><span class="push row">${states()}${together(S.scope)}</span></header>
    ${inTasks ? h`<div class="glide seg kinds" role="group" aria-label="Show tasks as">${TASKS.map(([k, ic, name]) => h`<button data-act="view" data-v="${k}" aria-pressed="${view === k}">${icon(ic)}${name}</button>`)}</div>${figures(tasks)}${sieve(tasks)}` : ''}`, show = inTasks ? kept(tasks) : tasks
  if (view === 'live') return h`<div class="page wide">${head}${recap()}<div class="rise" data-k="v-live">${floor()}</div></div>`
  if (view === 'activity') return h`<div class="page wide">${head}<div class="rise" data-k="v-activity">${activity()}</div></div>`
  if (view === 'graph') { return h`<div class="page wide">${head}<div class="rise" data-k="v-graph">${tree(S.scope || mine().at(-1)?.repo) || graph()}</div></div>` }
  if (view === 'relay') return h`<div class="page wide">${head}<div class="rise" data-k="v-relay">${relay()}</div></div>`
  if (view === 'replay') return h`<div class="page wide">${head}<div class="rise" data-k="v-replay">${replay()}</div></div>`
  if (view === 'plan') return h`<div class="page">${head}${recap()}<div class="rise" data-k="v-plan"><div class="cols"><div>${work(show, cur, rest.length)}</div><aside>${who()}${loose(tasks)}${log(cur)}</aside></div></div></div>`
  const top = cur ? h`<div class="solo" data-k="solo" style="--hue:var(--${cur.t.state === 'failed' ? 'bad2' : 'focus'})">${next(cur, rest.length)}</div>` : ''
  if (view === 'flow') return h`<div class="page wide">${head}<div class="rise" data-k="v-flow">${stream()}${w ? h`<div class="told1">${told(w)}</div>${threads(w)}<div class="quad rise">${stops()}${proof()}${who()}${log(cur)}</div>` : ''}</div></div>`
  return h`<div class="page ${view === 'time' ? 'wide' : ''}">${head}<div class="rise" data-k="v-${view}">${top}${view === 'list' ? list(show, cur) : view === 'board' ? board(show, cur) : road(show)}</div></div>`
}
/** Which project this colony belongs to, and the way to another. */
function where1() {
  const ps = projects(), ids = ps.map(([p]) => p), now1 = S.scope || mine().at(-1)?.repo || ''
  if (!now1) return ''
  const shown = ps.filter(([p]) => p === now1 || S.settings.repos.includes(p) || all().some(t => t.repo === p))
  return h`<div class="where1"><label class="sel" title="${mine().some(t => t.engine === 'demo') ? PRAC : ''}">${sigil(now1, ids, 18)}<select data-pick="colony" aria-label="Project">${shown.map(([p, n]) => h`<option value="${p}" data-sig="${p}" ${p === now1 ? 'selected' : ''}>${n}</option>`)}<option value="+" data-cut data-ic="plus">Open a folder…</option><option value="-" data-ic="trash">Remove this project…</option></select>${icon('down')}</label></div>`
}
const VIEWS = [['live', 'log', 'Live'], ['graph', 'graph', 'Graph'], ['relay', 'relay', 'Handoffs'], ['replay', 'play', 'Replay'], ['plan', 'tasks', 'Tasks'], ['activity', 'dots', 'Activity'], ['flow', 'flow', 'Flow']]
const TASKS = [['plan', 'plan', 'Plan'], ['list', 'list', 'List'], ['board', 'board', 'Board'], ['time', 'trace', 'Roadmap']]
/** The overview opens with what it found, not with its name. */
function told(w) {
  if (!w.total) return ''
  const held = w.ask + w.rev
  return h`<h2>${roll(Math.round(held / w.total * 100) + '%')} of agent time was spent waiting for you</h2><p class="mute">${dur(held)} of ${dur(w.total)} today. ${w.ask ? `${dur(w.ask)} stopped for an answer` : 'Nobody stopped for an answer'}${w.rev ? `, ${dur(w.rev)} finished and not reviewed.` : '.'}</p>`
}
/** Which tasks to show: by state and by platform, the same in every task view. */
function sieve(tasks) {
  const plats = [...new Map(tasks.map(t => [plat(t).id, plat(t)])).values()], on = S.only, by = S.byPlat
  return h`<div class="sieve" role="group" aria-label="Filter"><button data-act="sift" data-v="" aria-pressed="${!on && !by}">All<small>${tasks.length}</small></button>${GROUPS.map(([k, w, f]) => { const n = tasks.filter(f).length; return n ? h`<button data-act="sift" data-v="${k}" data-k="${k}" aria-pressed="${on === k}"><i class="dot ${k}"></i>${w}<small>${n}</small></button>` : '' })}${plats.length > 1 ? h`<i class="sep1"></i>${plats.map(p => h`<button data-act="sift" data-p="${p.id}" data-k="p${p.id}" aria-pressed="${by === p.id}">${p.mark}${p.name.replace(' (practice)', '')}</button>`)}` : ''}${on || by ? h`<button class="clear1" data-act="sift" data-v="">Clear</button>` : ''}</div>`
}
const kept = tasks => tasks.filter(t => (!S.byPlat || plat(t).id === S.byPlat) && (!S.only || GROUPS.find(g => g[0] === S.only)[2](t)))
function list(tasks, cur) {
  return h`<div class="table1" data-k="list"><div class="li hd1 mute"><span>Task</span><span>Agent</span><span>Files</span><span title="Time it stood still for you">Stopped</span><span>Lines</span><span>State</span></div>${GROUPS.map(([k, w, f]) => { const l = tasks.filter(f), shut = S.wide['g' + k]; return l.length ? h`<section data-k="${k}"><div class="gr1"><button data-act="wide" data-id="g${k}" data-was="${shut ? 1 : ''}" aria-expanded="${!shut}">${icon('down')}<i class="dot ${k}"></i>${w}<small class="mute num">${l.length}</small></button>${k === 'merged' ? tidy(l) : ''}</div>
    ${shut ? '' : l.map(t => { const [c, word] = stateOf(t), lost = spent(t, 'waiting'); return h`<a class="li ${cur?.t === t ? 'on' : ''}" data-k="${t.id}" href="#/task/${t.id}"><span class="cut">${t.title}</span><span class="who1">${face(t)}<span class="cut">${t.call}</span></span><span class="cut mute">${t.changed.map(f => f.path.split('/').at(-1)).join(', ')}</span><span class="mute num">${lost >= 1 ? dur(lost) : ''}</span><span>${pm(t)}</span><span class="cut ${c}">${word}</span></a>` })}</section>` : '' })}</div>`
}
const GROUPS = [['waiting', 'Needs you', t => t.state === 'waiting' || t.state === 'failed'], ['running', 'Working', t => t.state === 'running'], ['review', 'Ready for review', t => t.state === 'review'], ['queued', 'Not started', t => t.state === 'queued' || t.state === 'stopped'], ['merged', 'Over', t => t.state === 'merged' || t.state === 'discarded']]
const tidy = tasks => tasks.some(t => ['merged', 'discarded'].includes(t.state)) ? h`<button class="link small push" data-act="tidy">Clear</button>` : ''

function board(tasks, cur) {
  return h`<div class="board" data-k="board">${GROUPS.map(([k, w, f]) => { const l = tasks.filter(f); return h`<section data-k="${k}"><h2 class="row"><i class="dot ${k}"></i>${w}<span class="mute small">${l.length}</span>${k === 'merged' ? tidy(l) : ''}</h2>
    ${l.map(t => { const [c, word] = stateOf(t); return h`<a class="kard ${cur?.t === t ? 'on' : ''}" data-k="${t.id}" href="#/task/${t.id}"><b>${t.title}</b><span class="small ${c}">${t.state === 'running' ? sub(t) || word : word}</span><span class="row small">${face(t)}<span class="mute cut">${t.call}</span><span class="push">${pm(t)}</span></span></a>` })}</section>` })}</div>`
}

/** Grouped by state; one bar per task from start to end, with the time it stood still for you marked inside. */
function figures(tasks) {
  const of = s => tasks.filter(t => t.state === s), wait = of('waiting'), rev = of('review'), from = midnight()
  const run = of('running'), on = [...new Set(run.map(t => plat(t).name.replace(' (practice)', '')))]
  const lost = tasks.reduce((a, t) => a + spent(t, 'waiting', from), 0)
  const cost = tasks.filter(t => t.created >= from).reduce((a, t) => a + (t.cost || t.est || 0), 0)
  const solid = rev.filter(t => ['backed', 'docs'].includes(t.verdict)).length, ready = S.agents.filter(usable)
  const out = S.agents.filter(a => a.state === 'signed-out')
  const all1 = [...S.agents].filter(a => usable(a) || a.state === 'signed-out').length
  return h`<div class="figs"><div><span>Waiting for you</span><strong class="${wait.length ? 'you' : ''}">${roll(wait.length)}</strong>${dots([[wait.length, 'need']], Math.max(1, wait.length))}<small>${wait.length ? h`Longest for ${since(Math.min(...wait.flatMap(t => t.pending.map(p => p.t))))}` : 'Nobody is stopped'}</small></div>
    <div><span>At work</span><strong>${roll(run.length)}</strong>${dots([[run.length, 'call'], [of('queued').length, 'off']], Math.max(1, run.length + of('queued').length))}<small>${on.length ? names(on) : of('queued').length ? `${of('queued').length} up next` : 'Nobody right now'}</small></div>
    <div><span>To review</span><strong>${roll(rev.length)}</strong>${dots([[solid, 'ans'], [rev.length - solid, 'no']], Math.max(rev.length, 1))}<small>${rev.length ? `${solid} with proof, ${rev.length - solid} without` : 'Nothing finished yet'}</small></div>
    <div><span>Lost waiting today</span><strong>${roll(dur(lost))}</strong>${dots([[lost, 'need'], [tasks.reduce((a, t) => a + spent(t, 'running', from), 0), 'call']], 0)}<small>${cost ? `About ${money(cost)} spent at list price` : 'Beside the time they worked'}</small></div>
    <div><span>Agents ready</span><strong>${roll(ready.length)}<em>of ${all1}</em></strong>${dots([[ready.length, 'ans']], all1)}<small>${out.length ? h`<span class="you">${names(out.map(a => a.name))}</span> signed out` : names(ready.map(a => a.name))}</small></div></div>`
}
function who() {
  const list = S.agents.filter(a => a.state !== 'missing'), by = thinker('')
  return h`<section class="box" data-k="who"><h2>${tile('plug', '--trev')}Agents<span>${list.filter(usable).length} of ${list.length} ready</span></h2>
    ${list.map(a => h`<div class="row">${mark(a.id, !usable(a))}<span>${a.name}</span><span class="pill small push ${usable(a) ? 'work' : 'you'}"><i class="dot ${usable(a) ? 'running' : 'waiting'}"></i>${usable(a) ? a.state === 'ready' ? 'Ready' : 'Found' : 'Signed out'}</span></div>`)}
    <div class="row small"><span class="mute">Plans the work</span><span class="push">${by ? agent(by).name : 'Nobody yet'}</span></div><a class="link small" href="#/agents">All agents</a></section>`
}
/** What is changed but not in your project yet. */
function loose(tasks) {
  const open = tasks.filter(t => t.changed.length && !['merged', 'discarded'].includes(t.state))
  if (!open.length) return ''
  return h`<section class="box" data-k="loose"><h2>${tile('repo', '--t2')}Changes<span>Not merged</span></h2>${open.map(t => h`<div style="margin-bottom:9px" data-k="${t.id}"><a class="row" href="#/task/${t.id}/review">${icon('repo')}<span class="cut">${t.call}</span><span class="push">${pm(t)}</span></a>
    ${t.changed.slice(0, 4).map(f => h`<div class="small mute" style="display:flex;gap:10px;padding:2px 0 2px 24px"><span class="cut">${f.path}</span><span class="push">${grew(f.add, f.del)}</span></div>`)}</div>`)}</section>`
}
const pm = t => { const n = k => t.changed.reduce((a, f) => a + f[k], 0); return t.changed.length ? grew(n('add'), n('del')) : '' }
export const short = x => ({ permission: 'needs permission', question: 'has a question', failed: 'failed', review: 'is finished' })[x.kind]

function empty() {
  const on = S.agents.filter(usable)
  return h`<div class="page slim"><div class="in"><h1 style="font-size:36px;max-width:19ch">Agents do the work. You decide what gets in.</h1>
    <p class="mute" style="max-width:58ch;margin:14px 0 24px;font-size:16px">Each agent gets its own copy of your project. It stops when it needs you, and what it claims is shown beside what was recorded.</p>
    <div class="row wrap"><a class="btn go" href="#/">New chat</a><button class="btn" data-act="practice">Practise first</button><button class="btn" data-act="swarmdemo">${icon('swarm')}Watch a practice swarm</button></div>
    <p class="mute small" style="max-width:62ch;margin-top:16px">Practice uses scripted agents in a real, throwaway Git repository. One of them is wrong about its own work. It takes about five minutes and costs nothing.</p>
    <p class="row wrap" style="margin-top:44px">${on.length ? h`${on.map(a => h`<span class="pill">${mark(a.id)}${a.name}</span>`)}<a class="link" href="#/agents">found on this computer</a>` : h`<a class="link" href="#/agents">${S.agents.length ? 'No agent is ready yet. See what each one needs' : 'Looking for agents on this computer'}</a>`}</p></div></div>`
}

// ---- the one thing in front of you
export function next(x, more, inside) {
  const { t, p } = x
  const last = p && lastWords(t)
  if (p) S.saw[p.id] ??= now()
  const head = (say, sub) => h`<header class="dec1">${face(t, true)}<div><p class="say">${say}</p>${sub ? h`<p class="mute small">${sub}</p>` : ''}</div><span class="mute small num" title="How long it has waited for you">${since(x.at)}</span>
      ${more ? h`<button class="btn quiet small" data-act="skip" data-key="${x.key}" title="Later, S">Later</button>` : ''}
      ${inside ? '' : h`<a class="btn quiet small" href="#/task/${t.id}" title="Open the task, O">Open</a>`}</header>`
  if (x.kind === 'show') return showing(x, head)
  if (x.kind === 'parts') return parting(x, head)
  let sub = ''
  let say
  let body
  if (x.kind === 'permission') {
    const r = p.risk, hard = r.level === 'high'
    const show = p.tool === 'Permission' ? p.input.description : p.input.command ?? p.input.file_path ?? p.input.url ?? p.input.plan ?? p.input.query ?? JSON.stringify(p.input, null, 1)
    say = `${t.call} ${wants(p.tool, r)}`
    sub = p.tool !== 'Permission' && p.input.description || last
    const how = S.keep?.[x.key] ?? (p.lasts ? 'task' : ''), prog = ['apps', 'window', 'steps'].some(w => r.why.includes(w))
    const own = r.why.includes('page') || r.why.includes('surf'), dk = own ? onPage(p.input.command) : desk(p.input.command)
    if (dk?.app) say = `${t.call} wants to ${{ see: 'look at', open: 'open' }[dk.verb] || 'work in'} ${dk.app}`
    if (dk && r.why.includes('surf')) say = `${t.call} wants to ${dk.to ? `open ${dk.to.replace(/^https?:\/\/(www\.)?/, '').slice(0, 60)}` : 'use its browser'}`
    const pre = h`<pre class="cmd ${p.input.command ? 'sh1' : ''}">${show}${p.input.content ? '\n\n' + p.input.content.slice(0, 1500) : ''}</pre>`
    body = h`${dk ? h`${presses(dk)}<details class="dk3"><summary>The whole command${icon('down')}</summary>${pre}</details>` : pre}
      ${(({ l, no }) => h`${l.length ? h`<ul class="dec2">${l.map(([k, w]) => h`<li class="${k}">${icon(k === 'ok' ? 'check' : 'warn')}${w}</li>`)}</ul>` : ''}${no.length && !dk && p.tool !== 'Permission' ? h`<p class="dec4">The command alone doesn't show ${names(no, 'or')}.</p>` : ''}`)(facts(r))}
      ${why(r) || p.lasts && how === 'task' ? h`<p class="small mute" title="Simple rules worked this out, so read the command too.">${why(r)}${p.lasts && how === 'task' ? ' ' + LASTS : ''}</p>` : ''}
      ${p.grave ? h`<p class="small mute">Hands off is on, but ${p.grave}, so this one is yours.</p>` : ''}
      <footer class="dec3"><div class="fld1"><input type="text" id="instead" data-key="${x.key}" data-k="instead${x.key}" placeholder="Or say what it should do instead" aria-label="What it should do instead"><button data-act="deny" data-key="${x.key}" title="Deny">Deny${hint('D')}</button></div>
        <span class="yes2"><button class="btn go ${hard ? 'hold' : ''}" data-act="allow" data-key="${x.key}" data-hold="${hard ? 1 : ''}" title="${hard ? 'High risk, so hold the button' : ''}">${hard ? 'Hold to allow' : { '': 'Allow once', task: 'Allow in this task', page: 'Allow in this task', project: 'Allow in this project', skill: 'Allow its scripts' }[own || prog || r.why.includes('fetch') && !p.lasts ? 'page' : how]}${hard ? '' : hint('A')}</button>${p.input.command && !hard && !own && !prog ? h`<label class="sel" title="How long your yes lasts"><select id="remember" data-key="${x.key}" data-k="rem${x.key}" aria-label="How long your yes lasts">${p.lasts ? h`<option value="task" data-note="This and its other commands, until the task ends">Allow in this task</option>` : ''}<option value="" data-note="It asks again next time">Allow once</option>${p.lasts ? '' : h`<option value="task" data-note="This exact command, until the task ends">Allow in this task</option>`}<option value="project" data-note="This exact command, for every agent here">Allow in this project</option>${scripted(p.input.command) ? h`<option value="skill" data-note="Every script of ${scripted(p.input.command).name}, for every agent">Allow its scripts</option>` : ''}</select>${icon('down')}</label>` : ''}</span></footer>`
  } else if (x.kind === 'question') {
    const qs = p.input.questions || []
    const picked = S.picks?.[p.id] || {}
    let k = 0
    const simple = qs.length === 1 && !qs[0].multiSelect
    say = qs[0]?.question || ''
    sub = `${t.call} asks you`
    body = h`${qs.map((q, i) => h`<div class="stack">${i ? h`<p class="say">${q.question}</p>` : ''}
      <div class="opts">${(q.options || []).map(o => { k++; return h`<button class="opt" data-act="pick" data-key="${x.key}" data-q="${i}" data-label="${o.label}" aria-pressed="${(picked[i] || []).includes(o.label)}">${k < 10 ? h`<kbd>${k}</kbd>` : ''}<span><b>${o.label}</b><span class="mute small">${o.description || ''}</span></span></button>` })}</div></div>`)}
      <footer class="dec3"><div class="fld1"><input type="text" id="other" data-key="${x.key}" data-k="other${x.key}" placeholder="${simple ? 'Or answer in your own words' : 'Anything to add'}" aria-label="Your own answer">${simple ? h`<button data-act="reply" data-key="${x.key}">Answer</button>` : ''}</div>${simple ? '' : h`<button class="btn go" data-act="reply" data-key="${x.key}">Answer</button>`}</footer>`
  } else if (x.kind === 'failed') {
    say = `${t.call} could not go on`
    body = h`<pre class="cmd">${t.error}</pre>
      ${/log ?in|sign|auth/i.test(t.error) && agent(t.engine).signin ? h`<p>${agent(t.engine).signin}, then try again.</p>` : ''}
      <div class="acts"><button class="btn go" data-act="retry" data-id="${t.id}">Try again</button><button class="btn danger hold" data-act="discard" data-id="${t.id}" data-hold="1">Hold to discard</button></div>`
  } else {
    const [c, v] = verdict(t.verdict, t.changed.length)
    const add = t.changed.reduce((a, f) => a + f.add, 0), del = t.changed.reduce((a, f) => a + f.del, 0)
    say = h`${t.call} is finished. <span class="${c}">${v}.</span>`
    body = h`<div class="prose md">${md(t.final)}</div>
      <div class="row wrap"><span class="mute">${many(t.changed.length, 'file')} changed</span>${grew(add, del)}
      ${t.clash.map(c => h`<span class="flag">Also changed by ${c.call}: ${c.paths.join(', ')}</span>`)}</div>
      <div class="acts"><a class="btn go" href="#/task/${t.id}/review">${t.changed.length ? 'Review the change' : 'Read the answer'}</a></div>`
  }
  return h`<section class="next ${x.rank ? '' : 'stop'}" data-k="next">${head(say, sub)}<div class="body in" data-k="b${x.key}">${body}</div></section>`
}
const LASTS = 'Your yes also covers the other commands of this task. It still asks when a command reaches outside its copy, sends something out, names keys or passwords, or uses your computer. What a script does inside is not always visible.'
const lastWords = t => t.doing?.kind === 'model' ? t.doing.label : ''

// ---- all work, by goal; what needs you opens inside its own row
const READY = { backed: ['rev', 'Ready, tests passed'], stale: ['you', 'Ready, tests out of date'], failed: ['bad', 'Ready, check fails'], none: ['you', 'Ready, no test run'], docs: ['rev', 'Ready, documents only'] }
function stateOf(t) {
  if (t.verifying) return ['work', 'Running the check']
  if (t.state === 'review') return t.changed.length ? READY[t.verdict] || ['rev', 'Ready'] : ['rev', 'Ready, no changes']
  if (t.state === 'waiting') return ['you', { question: 'Has a question', show: 'Shows you a sample', parts: 'Would like help' }[t.pending[0]?.kind] || 'Needs permission']
  if (t.state === 'queued') return ['mute', holdText(t)]
  return [{ running: 'work', failed: 'bad' }[t.state] || 'mute', t.undone ? 'Merge undone' : STATE[t.state]]
}
function work(tasks, cur, more) {
  const goals = new Map()
  for (const t of tasks) (goals.get(t.goal.id) || goals.set(t.goal.id, []).get(t.goal.id)).push(t)
  return h`<section class="plan" data-k="work"><div class="sec"><h2>Plan</h2><span class="mute small hint">Solid is merged, dashed is waiting</span>${tidy(tasks)}</div>
    <div class="job hd"><span></span><span>Task</span><span>Agent</span><span>Changes</span><span>State</span></div>
  ${[...goals.values()].reverse().map(g => {
    const done = g.filter(t => t.state === 'merged').length
    return h`<div data-k="g${g[0].goal.id}"><div class="job gl" style="grid-template-columns:30px minmax(0,1fr) auto auto"><span></span><span class="cut">${g[0].goal.text}</span><span class="steps">${g.map(t => h`<i class="${t.state}"></i>`)}</span><span class="mute small" style="font-weight:400">${done} of ${g.length} merged</span></div>
    ${g.map((t, i) => {
      const on = cur?.t === t, [c, word] = stateOf(t), last = i === g.length - 1
      const rail = `${t.state === 'merged' ? 'solid' : ''} ${g.length === 1 ? 'none' : !i ? 'first' : last && !on ? 'last' : ''}`, hue = on ? h`style="--hue:var(--${t.state === 'failed' ? 'bad2' : 'focus'})"` : ''
      const low = t.state === 'running' || t.clash.length ? sub(t) : ''
      return h`<a class="job ${on ? 'on' : ''}" data-k="${t.id}" href="#/task/${t.id}" ${hue}><span class="rail ${rail}"><i class="node ${t.state}">${t.state === 'merged' ? icon('check') : ''}</i></span>
        <span><span class="cut block">${t.title}</span>${low ? h`<span class="cut block small mute">${low}</span>` : ''}</span>
        <span class="pill">${face(t)}<span class="cut">${t.call}</span></span><span>${pm(t)}</span><span class="cut st small ${c}" title="${word}">${word}</span></a>
        ${on ? h`<div class="open" data-k="o${t.id}" ${hue}><span class="rail ${g.length === 1 || last ? 'none' : ''}"></span>${next(cur, more)}</div>` : ''}`
    })}</div>`
  })}</section>`
}
function sub(t) {
  let s = ''
  if (t.state === 'queued') s = holdText(t)
  else if (t.state === 'running' && t.doing) {
    const quiet = now() - t.last
    s = quiet > 120 && t.doing.t1 ? h`<span class="you">Quiet for ${since(t.last)}</span>` : brief(t)
  } else if (t.clash.length) s = h`<span class="you">Same file as ${names(t.clash.map(c => c.call))}: ${t.clash[0].paths[0]}</span>`
  return s
}
export const doing = d => d.kind === 'model' ? d.label || 'Thinking' : `${({ Bash: 'Runs', PowerShell: 'Runs', Read: 'Reads', Edit: 'Edits', Write: 'Writes', Grep: 'Searches', Glob: 'Looks for', Agent: 'Sent a helper:', Check: 'Checks' })[d.name] || d.name} ${d.label}`
export function holdText(t) {
  const w = t.hold
  if (!w) return 'Starting'
  const who = names((w.ids || []).map(i => S.tasks[i]?.call || 'a removed task'))
  if (w.why === 'after') return `Starts when ${who} ${w.ids.length === 1 ? 'is' : 'are'} merged`
  if (w.why === 'paused') return 'Paused, the queue has not been started'
  if (w.why === 'gone') return `It builds on ${who}, which was discarded`
  if (w.why === 'memory') return 'Starts when this computer has memory free'
  return `Starts when a ${agent(w.on).name} agent is free (${w.limit} at once)`
}

const LOG = {
  started: ['running', 'started'], needs: ['waiting', 'needs permission'], asks: ['waiting', 'has a question'], done: ['review', 'finished'], failed: ['failed', 'failed'],
  merged: ['merged', 'merged'], undone: ['stopped', 'merge undone'], discarded: ['stopped', 'discarded'], stopped: ['stopped', 'stopped'], clash: ['waiting', 'changed the same file as'],
  'check-ok': ['running', 'check passed'], 'check-bad': ['failed', 'check failed'],
}
function log(cur) {
  const rows = S.log.slice(-5).reverse()
  return rows.length || cur ? h`<section class="box" data-k="log"><h2>${tile('log', '--t1')}Just now</h2>${cur ? h`<div class="tl" data-k="cur"><i class="dot waiting"></i><span class="you">Waiting on you</span><span class="mute small">Now</span><small class="cut">${nm(cur.t)} ${short(cur)}</small></div>` : ''}${rows.map(e => h`<a class="tl" data-k="${e.t}" href="#/task/${e.task}"><i class="dot ${LOG[e.code][0]}"></i><span class="cut">${e.call} ${LOG[e.code][1]}</span><span class="mute num small">${clock(e.t)}</span><small class="cut">${e.text}</small></a>`)}</section>` : ''
}
