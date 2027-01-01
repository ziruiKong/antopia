// The floor: every agent at its desk, what is on its screen this second, and what
// they tell each other. You can answer, talk to one, talk to all, or move the work.
import { clash, elsewhere } from './share.js?v=9f4946effa'
import { gateWord, passed as checked } from './auto.js?v=2e801364dd'
import { badge, brief1, clock, dur, grew, h, icon, lean, loader, many, md, now, since, tickd, ticks, tile } from './core.js?v=d3e30099f3'
import { S, all, handed, mark, mine, modelName, tint, usual, agent, face, facts, plat, spent, usable, verdict, wants, practice } from './store.js?v=62200dc351'
import { called } from './name.js?v=eb32436c4e'
import { emblems, walks } from './emblem.js?v=b40d919412'
import { ownWords } from './run.js?v=e2479ad65a'
import { holdText } from './home.js?v=e2a08e4ad4'
import { group, seats } from './swarm.js?v=8adc3e1301'
import { projects } from './start.js?v=1631d3acf2'
import { sigil } from './sigil.js?v=9e8d544068'

// ---- what is on a screen
const TOK = /(#.*$|\/\/.*$)|("(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'|`[^`]*`)|\b(def|class|return|import|from|if|elif|else|for|in|not|and|or|const|let|var|function|async|await|export|with|as|try|except|raise|None|True|False|null|true|false)\b|\b(\d[\d_.]*)\b/g
export function code(line) {
  const out = []
  let at = 0
  for (const m of line.matchAll(TOK)) {
    if (m.index > at) out.push(line.slice(at, m.index))
    out.push(h`<s class="${m[1] ? 'c' : m[2] ? 'q' : m[3] ? 'w' : 'n'}">${m[0]}</s>`)
    at = m.index + m[0].length
  }
  return [...out, line.slice(at)]
}
const FIELD = /^(file_path|old_string|new_string|content|change|replace_all|edits): ?/
/** An edit, as the lines it takes out and puts in. */
export function edited(input) {
  const rows = []
  let mode = ''
  for (let l of String(input || '').split('\n')) {
    const m = l.match(FIELD)
    if (m) { mode = m[1]; l = l.slice(m[0].length); if (!l && mode !== 'content') continue }
    if (mode === 'old_string') rows.push(['d', l])
    else if (mode === 'new_string' || mode === 'content') rows.push(['a', l])
    else if (mode === 'change' && !/^(@@|\+\+\+|---|\\)/.test(l)) rows.push([l[0] === '+' ? 'a' : l[0] === '-' ? 'd' : '', l.slice(1)])
  }
  const gone = rows.filter(r => r[0] === 'd').map(r => r[1]), kept = new Set(rows.filter(r => r[0] === 'a').map(r => r[1]).filter(l => gone.includes(l)))
  return rows.filter(r => !(r[0] === 'd' && kept.has(r[1]))).map(r => r[0] === 'a' && kept.has(r[1]) ? ['', r[1]] : r)
}
export const lines = (rows, from = 0) => h`<div class="ls">${rows.map(([k, l], i) => h`<div class="ln ${k}" style="--i:${Math.min(i, 24)}"><u>${from + i + 1}</u><span>${code(l)}</span></div>`)}</div>`

const SHOW = { r: ['file', 'Reading', 'Read'], e: ['file', 'Writing', 'Wrote'], x: ['terminal', 'Running', 'Ran'], s: ['sub', 'Helper at work', 'Helper done'], say: ['model', 'Thinking', 'Said'], o: ['gear', 'Using a tool', 'Used a tool'] }
/** The last thing it read, wrote, ran or said, laid out like the window it happened in. */
export function screen(t, tall) {
  const s = t.screen, max = tall ? 18 : 9
  if (!s) return h`<div class="scr off"><div class="sbar">${icon('clock')}<span>${t.state === 'queued' ? holdText(t) : 'Getting ready'}</span></div><div class="glasspane"><i class="scan"></i></div></div>`
  const [ic, on, off] = SHOW[s.kind] || SHOW.o, live = s.live && t.state === 'running'
  let body, own = ''
  if (s.kind === 'e') { const r = edited(s.text); body = lines(r.slice(0, max)) }
  // Its closing answer from the beginning, set as it reads; while it still talks, the latest words.
  else if (s.kind === 'say' && t.final && !live && !['running', 'waiting'].includes(t.state)) { own = 'fit2'; body = h`<div class="saying md">${md(ownWords(t.final).slice(0, 1600))}</div>` }
  else if (s.kind === 'say') body = h`<div class="saying">${lean(s.text).slice(-(tall ? 700 : 300))}</div>`
  else if (s.kind === 'x') body = h`<div class="ls"><div class="ln cmdl" style="--i:0"><u>$</u><span>${s.label}</span></div>${s.out ? s.text.trim().split('\n').slice(-(max - 1)).map((l, i) => h`<div class="ln" style="--i:${i + 1}"><u></u><span>${l}</span></div>`) : live ? h`<div class="ln"><u></u><span class="caret"></span></div>` : ''}</div>`
  else body = lines((s.out || !s.label ? s.text : s.label).trim().split('\n').slice(0, max).map(l => ['', l]))
  return h`<div class="scr ${live ? 'live' : ''} ${own}" data-k="scr"><div class="sbar" data-k="b">${t.state === 'running' ? loader(t.asks[0] ? `Waiting for ${t.asks[0].to} to answer` : live ? s.kind === 'x' ? 'Running a command' : s.kind === 'say' ? on : s.kind === 'o' ? `Using ${did(s.name || 'a tool').toLowerCase()}` : `${on} ${s.label.split(/[\\/]/).at(-1)}` : 'Thinking') : h`${icon(ic)}<span class="cut">${t.state === 'waiting' && s.ok == null && 'xeo'.includes(s.kind) ? { x: 'Wants to run', e: 'Wants to write', o: 'Wants to use' }[s.kind] : off}${s.kind === 'x' || s.kind === 'say' ? '' : h` <span class="mono">${s.label.split(/[\\/]/).at(-1)}</span>`}</span>`}${s.ok != null && s.kind === 'x' ? h`<span class="push row" style="gap:6px" data-k="r${s.id}">${tickd(s.ok)}<span class="small mute">${s.ok ? 'Passed' : 'Failed'}</span></span>` : ''}</div><div class="glasspane" data-k="${s.id}${s.live ? '' : 'z'}">${body}</div></div>`
}

/** One small bar per step: what kind it was, and whether it failed. */
export const beat = t => h`<span class="beat" aria-label="${many(t.steps, 'step')}">${t.beat.map(([k, ok], i) => h`<i class="${k} ${ok === false ? 'no' : ok == null ? 'on' : ''}" data-k="k${t.steps - t.beat.length + i}"></i>`)}</span>`

const DID = { Read: 'Read', Edit: 'Edited', MultiEdit: 'Edited', Write: 'Wrote', Bash: 'Ran', PowerShell: 'Ran', Grep: 'Searched for', Glob: 'Looked for', Agent: 'Sent a helper:', Task: 'Sent a helper:', AskUserQuestion: 'Asked you:', WebSearch: 'Searched the web for', WebFetch: 'Opened' }
/** A connected tool by its own name, without the server it came through. */
const did = name => DID[name] || (name.startsWith('mcp__') ? name.split('__').at(-1).replaceAll('_', ' ').replace(/^./, c => c.toUpperCase()) : name)
const base = (label, k) => k === 'x' ? label : /^https?:/.test(label) ? label.replace(/^https?:\/\/(www\.)?|\/$/g, '') : label.split(/[\\/]/).at(-1)
const PIC = { r: 'file', e: 'file', x: 'terminal', s: 'sub', o: 'gear' }
/** The run as one bar: a piece for each step, as long as the step took. */
function segs(t) {
  const n = k => t.changed.reduce((a, f) => a + f[k], 0), l = t.trail || []
  if (!l.length) return ''
  return h`<div class="row meter"><span class="segs" aria-label="${many(t.steps, 'step')}">${l.map(([id, k, name, label, a, b, ok]) => h`<i data-k="${id}" class="${k} ${ok === false ? 'no' : b == null && t.state !== 'review' ? 'on' : ''}" style="flex-grow:${Math.max(.5, Math.min(12, (b ?? now()) - a)).toFixed(1)}" data-tip="${did(name)} ${label}, ${dur((b ?? now()) - a)}"></i>`)}</span><span class="small mute num">${t.steps}</span>${t.changed.length ? h`<span class="small">${grew(n('add'), n('del'))}</span>` : ''}</div>`
}
const steps = t => h`<div class="trail" data-k="trail">${(t.trail || []).filter(x => x[5] != null).slice(-3).reverse().map(([id, k, name, label, a, b, ok]) => h`<div class="step1" data-k="${id}"><span class="lg s">${icon(PIC[k])}</span><span class="cut">${did(name)} ${base(label, k)}</span>${ok === false ? h`<span class="bad small">Failed</span>` : ''}<span class="num small mute">${dur(b - a)}</span></div>`)}</div>`

/** The button that passes work on, and the agents that can take it. */
export const handTo = ({ id, act, list, say, cls = 'hib', busy }) => h`<span class="anchor" data-k="hand"><button class="${cls}" ${cls === 'hib' ? h`aria-label="Hand over" ${S.hand === id ? '' : h`data-tip="Hand over"`}` : ''} data-act="hand" data-id="${id}" aria-haspopup="dialog" aria-expanded="${S.hand === id}" ${busy ? 'disabled' : ''}>${busy ? h`<i class="spin"></i>` : icon('flow')}${cls === 'hib' ? '' : h`<span>Hand over</span>`}</button>${S.hand === id ? h`<div class="handm" role="dialog" aria-label="Hand over to">
    ${list.length ? list.map(a => h`<button class="mi" data-act="${act}" data-id="${id}" data-to="${a.id}">${mark(a.id)}<span>${a.name}</span></button>`) : h`<p class="small">No other agent is ready. <a class="link" href="#/agents">See what each one needs</a></p>`}<p class="mute small">${say}</p></div>` : ''}</span>`
/** Pass the task to another platform. */
export function hand(t, top) {
  const me = t.plays || t.engine, demo = t.engine === 'demo'
  if (t.state === 'queued' || !top && ['merged', 'discarded'].includes(t.state)) return ''
  return handTo({ id: t.id, act: 'handto', cls: top ? 'hib' : 'btn quiet small', list: demo ? S.agents.filter(a => ['claude', 'codex', 'deepseek', 'antigravity'].includes(a.id) && a.id !== me) : S.agents.filter(a => a.id !== me && usable(a)),
    say: demo ? 'Practice: a script plays the other agent.' : 'It gets the files, your decisions and the notes.' })
}

/** What a stopped agent asks, answered at its desk. */
function asks(t) {
  const p = t.pending[0]
  if (!p) return ''
  S.saw[p.id] ??= now()
  if (p.kind === 'show' || p.kind === 'parts') return h`<div class="asks" data-k="${p.id}"><b class="two">${p.input.text}</b><div class="row"><a class="btn go small" href="#/task/${t.id}/talk">${p.kind === 'show' ? 'Look at it' : 'See the parts'}</a></div></div>`
  if (p.kind === 'question') {
    const q = p.input.questions
    return h`<div class="asks" data-k="${p.id}"><b>${q[0].question}</b><div class="row wrap">${q.length === 1 && !q[0].multiSelect ? q[0].options.map(o => h`<button class="btn small" data-act="pick" data-key="${p.id}" data-q="0" data-label="${o.label}" title="${o.description || ''}">${o.label}</button>`) : h`<a class="btn go small" href="#/task/${t.id}/talk">Answer</a>`}</div></div>`
  }
  const hard = p.risk.level === 'high', { l, no } = facts(p.risk), odd = l.filter(f => f[0] === 'odd')
  return h`<div class="asks" data-k="${p.id}"><b>${wants(p.tool, p.risk).replace(/^w/, 'W')}</b>${odd.length || no.length ? h`<span class="small mute">${odd.length ? odd.map(f => f[1]).join(', ') : `Doesn't show ${no[0]}`}</span>` : ''}
    <div class="row"><button class="btn go small ${hard ? 'hold' : ''}" data-act="allow" data-key="${p.id}" data-hold="${hard ? 1 : ''}">${hard ? 'Hold to allow' : 'Allow'}</button><button class="btn small" data-act="deny" data-key="${p.id}">Deny</button>${p.input.command && !hard ? h`<button class="btn quiet small" data-act="always" data-key="${p.id}" title="Allow this exact command in this project from now on">Always</button>` : ''}</div></div>`
}

function desk(t) {
  const q = t.asks[0], [vc, vw] = verdict(t.verdict, t.changed.length), n = k => t.changed.reduce((a, f) => a + f[k], 0)
  const [c, w] = t.state === 'waiting' ? ['waiting', 'Needs you'] : t.state === 'review' ? ['review', handed(t) ? `Handed in to ${S.tasks[t.lead].call}` : 'Finished'] : t.state === 'failed' ? ['failed', 'Failed'] : t.state === 'stopped' ? ['stopped', 'Stopped'] : q ? ['asking', `Waits for ${q.to}`] : gateWord(t) ? ['running', gateWord(t)] : []
  if (t.old) return h`<article class="desk ${t.state}" data-k="${t.id}" style="--b:${tint(t)}"><header>${face(t, true)}<div style="flex:1;min-width:0"><b class="cut block">${t.call}</b><span class="cut block mute small">${t.title}</span></div>${t.state === 'running' ? h`<i class="ring run"></i>` : ''}</header>${screen(t)}${segs(t)}${steps(t)}<p class="row small mute num old3">${dur(spent(t, 'running'))}<a class="btn quiet small push" href="#/task/${t.id}">${t.helper ? 'Its turn' : 'Conversation'}${icon('right')}</a></p></article>`
  // The state stands right above what it asks of you, never beside the name.
  const state = w ? h`<p class="dst ${c}" data-k="dst"><i class="dot ${c}"></i><b>${w}</b>${t.state === 'waiting' && t.pending[0] ? h`<span class="num push">${since(t.pending[0].t)}</span>` : ''}</p>` : ''
  const open = S.wide['d' + t.id] ?? true
  const said = S.told[t.id], fresh = said && now() - said.t < 2
  return h`<article class="desk ${t.state} ${q ? 'asking' : ''} ${open ? '' : 'shut'}" data-k="${t.id}" data-desk="${t.id}" style="--b:${tint(t)}">
    <header><a href="#/task/${t.id}/talk" tabindex="-1" aria-hidden="true">${face(t, true)}</a><div style="flex:1;min-width:0"><span class="row idl"><b>${called(t)}</b></span><a class="cut block mute small" href="#/task/${t.id}/talk">${t.title}</a></div><button class="tool fold1" data-act="wide" data-id="${'d' + t.id}" data-was="1" aria-expanded="${open}" aria-label="${open ? 'Fold' : 'Unfold'}" title="${open ? 'Fold' : 'Unfold'}">${icon(open ? 'shrink' : 'grow')}</button></header>
    ${screen(t)}
    ${segs(t)}
    ${open && t.state === 'running' ? steps(t) : ''}
    ${fresh && t.state !== 'waiting' ? h`<div class="settled" data-k="said${said.t}"><div>${badge(said.ok ? 'ok' : 'err', h`${icon(said.ok ? 'check' : 'x')}${said.text}`)}</div></div>` : ''}
    ${state}${clash(t)}
    ${t.state === 'waiting' ? asks(t) : handed(t) ? h`<div class="asks" data-k="rev">${t.screen?.kind === 'say' ? '' : h`<span class="small mute two">${ticks(brief1(t.final))}</span>`}<div class="row"><a class="btn small" href="#/task/${t.id}/review">Look at it</a></div></div>` : t.state === 'review' ? h`<div class="asks" data-k="rev"><b class="${t.auto && !t.auto.ok && t.auto.why && t.changed.length ? 'you' : vc}">${t.auto?.ok ? 'Checked, ready to merge' : t.auto?.why || vw}</b>${t.screen?.kind === 'say' ? '' : h`<span class="small mute two">${ticks(brief1(t.final))}</span>`}<div class="row"><a class="btn go small" href="#/task/${t.id}/review">Review</a>${hand(t)}</div></div>`
      : t.state === 'running' ? h`<div class="row tell" data-k="tell"><input type="text" data-to="${t.id}" placeholder="${q ? `Asked: ${q.text}` : `Tell ${t.call} something`}" aria-label="Message to ${t.call}"></div><div class="row foot2" data-k="foot"><button class="btn soft small" data-act="stop" data-id="${t.id}" title="Its work stays; go on whenever you like">${icon('pause')}Pause</button><button class="btn soft small" data-act="discard" data-id="${t.id}">${icon('x')}Cancel</button>${hand(t)}<span class="push num small mute">${dur(spent(t, 'running'))}</span><a class="btn quiet small" href="#/task/${t.id}/trace">Log${icon('out')}</a></div>`
      : h`<div class="asks" data-k="bad"><span class="small two">${t.error || 'You stopped it. Its work is still here.'}</span><div class="row"><button class="btn go small" data-act="retry" data-id="${t.id}">Go on</button>${hand(t)}<button class="btn quiet small danger hold" data-act="discard" data-id="${t.id}" data-hold="1">Hold to discard</button></div></div>`}
  </article>`
}

const SAYS = { you: ['you', 'write'], say: ['check', 'answers you'], ask: ['ask', 'asks'], reply: ['check', 'answers'], note: ['log', 'tells everyone'], hand: ['flow', ''] }
/** Work that changed hands: from whom, to whom, and which. */
function passed(e) {
  const [a, b] = e.text.split(' to '), of = n => S.agents.find(x => x.name === n)?.id || 'demo', t = S.tasks[e.from_id], name = n => n.replace(/^a /, '').replace(/^./, c => c.toUpperCase())
  return h`<a class="fe pas1" data-k="${e.id}" href="#/task/${e.from_id}/talk"><span class="pas2">${mark(of(a))}<b>${name(a)}</b><i aria-label="to"></i>${mark(of(b))}<b>${name(b)}</b></span><time class="num">${clock(e.t)}</time>${t ? h`<span class="cut mute">${t.title}</span>` : ''}</a>`
}
export function room(repo) {
  const l = S.room.filter(e => e.repo === repo && SAYS[e.kind]).slice(-30)
  return h`<section class="box room" data-k="room"><h2>${tile('chat', '--trev')}Between them<span><a class="link small" href="#/team">Open the room</a></span></h2>
    ${l.length ? h`<div class="feed" id="feed">${l.map(e => e.kind === 'hand' ? passed(e) : h`<div class="fe ${e.kind}" data-k="${e.id}">${e.kind === 'you' ? h`<span class="face">${icon('you')}</span>` : face({ call: e.from, engine: e.engine })}<div><span class="small"><b>${e.kind === 'you' ? 'You' : agent(e.engine).name}</b> <span class="mute">${e.kind === 'you' ? '' : e.from} ${SAYS[e.kind][1]}${e.to ? ` ${e.to}` : ''}</span></span><p>${ticks(e.text)}</p></div><span class="mute small num">${clock(e.t)}</span></div>`)}</div>`
      : h`<p class="mute small">Agents on different platforms can ask each other questions and pass on what they find. It shows up here, word for word.</p>`}</section>`
}
export function known(repo) {
  const l = S.notes.filter(n => n.repo === repo).slice().reverse(), on = S.settings.share !== false
  return h`<section class="box known" data-k="known"><h2>${tile('study', '--t2')}What the team knows<span>${l.length || ''}</span></h2>
    <input type="text" id="teach" data-repo="${repo}" placeholder="Tell all of them something" aria-label="Tell every agent something">
    <div class="notes">${l.map(n => h`<div class="kn" data-k="${n.id}"><p>${ticks(n.text)}</p><span class="row small mute"><span class="cut">${{ learned: `${n.by} found out`, decision: 'You decided', merged: `${n.by}, merged`, you: 'You said' }[n.kind]}</span>${n.read.length ? h`<span class="push row readers" title="Agents that were given this">${n.read.map(id => S.tasks[id]).filter(Boolean).slice(-5).map(t => face(t))}</span>` : h`<span class="push">Not read yet</span>`}<button data-act="unteach" data-id="${n.id}" aria-label="Remove this" title="Remove">${icon('x')}</button></span></div>`)}</div>
    <label class="tick small mute"><input type="checkbox" class="switch" data-act="share" ${on ? 'checked' : ''}>Share these with every platform you use here</label></section>`
}

/** One card beside the desks. It shows the plan, the talk or the notes, never all three. */
function aside(repo) {
  const g = group(), l = [...(g ? [['plan', 'Plan']] : []), ['talk', 'Talk'], ['notes', 'Notes']], v = l.some(x => x[0] === localStorage.beside) ? localStorage.beside : l[0][0], n = S.notes.filter(n => n.repo === repo).length
  return h`<div class="bes1"><div class="glide seg" role="group" aria-label="Beside the desks">${l.map(([k, w]) => h`<button data-act="beside" data-v="${k}" aria-pressed="${v === k}">${w}${k === 'notes' && n ? h`<small class="num">${n}</small>` : ''}</button>`)}</div>
    <div class="bes2" data-k="${v}">${v === 'plan' ? g : v === 'talk' ? room(repo) : known(repo)}</div></div>`
}
/** Nobody at work: each task a branch of its own. How long it worked, how long it waited for you, and when it went into the project. */
function rest(ts, repo) {
  const end = t => t.phases.at(-1)[0], l = ts.slice().sort((a, b) => end(b) - end(a)).slice(0, 6), n = k => ts.reduce((a, t) => a + t.changed.reduce((x, f) => x + f[k], 0), 0)
  const files = new Set(ts.flatMap(t => t.changed.map(f => f.path))).size, sum = w => ts.reduce((a, t) => a + w.reduce((x, k) => x + spent(t, k), 0), 0)
  // Hours of nothing would flatten the seconds of work, so long gaps are drawn shorter; the times stand below.
  const at = [...new Set(l.flatMap(t => t.phases.map(p => p[0])))].sort((a, b) => a - b), done = new Set(l.map(end)), pos = new Map()
  let x = 0
  at.forEach((t, i) => { if (i) x += .6 + Math.min(9, (t - at[i - 1]) ** .42) + (done.has(t) ? 2.5 : 0); pos.set(t, x) })
  const X = t => (3 + pos.get(t) / (x || 1) * 90).toFixed(2), ends = l.map(end).sort((a, b) => a - b), shown = ends.filter((t, i) => { const p = ends.slice(0, i).findLast(q => clock(q) !== clock(t)); return clock(ends[i - 1] || 0) !== clock(t) && (!p || X(t) - X(p) > 11) })
  const bars = t => t.phases.slice(0, -1).map(([a, k], i) => { const b = t.phases[i + 1][0], on = k === 'running'; return !on && !['waiting', 'review'].includes(k) ? '' : h`<i class="${on ? 'wrk' : 'wai'}" style="left:${X(a)}%;width:${(X(b) - X(a)).toFixed(2)}%" title="${on ? 'Worked' : k === 'review' ? 'Waited for your review' : 'Waited for your answer'} ${dur(b - a)}"></i>` })
  return h`<section class="rst1" data-k="rest"><dl>${[['Merged', many(ts.length, 'task')], ['Files', files], ['Lines', grew(n('add'), n('del'))], [h`<i class="wrk"></i>At work`, dur(sum(['running']))], [h`<i class="wai"></i>Waited for you`, dur(sum(['waiting', 'review']))]].map(([k, v], i) => h`<div data-k="${i}"><dt>${k}</dt><dd>${v}</dd></div>`)}</dl>
    <div class="rst2" style="--n:${l.length}">${l.map((t, i) => h`<a data-k="${t.id}" href="#/task/${t.id}/review" style="--i:${i}">${face(t, true)}<span class="rst5"><b class="cut">${t.title}</b><small>${t.call}${grew(t.changed.reduce((a, f) => a + f.add, 0), t.changed.reduce((a, f) => a + f.del, 0))}</small></span>
        <span class="rst3"><i class="lnk" style="left:${X(t.phases[0][0])}%;right:${(100 - X(end(t))).toFixed(2)}%"></i>${bars(t)}</span></a>`)}
      <div class="rst4" data-k="main">${sigil(repo, projects().map(([p]) => p), 22)}<b>${ts.at(-1).base_branch}</b><span class="rst3"><i class="rail"></i>${ends.map((t, i) => h`<i class="dot" data-k="d${i}" style="left:${X(t)}%"></i>`)}${shown.map(t => h`<time class="num" data-k="t${t}" style="left:${X(t)}%">${clock(t)}</time>`)}</span></div></div></section>`
}
/** What is in the project already, while others work: its main line, with a point for each task that went in. */
function line1(ts, repo) {
  const end = t => t.phases.at(-1)[0], l = ts.slice().sort((a, b) => end(a) - end(b)), more = l.length - 4, plus = (t, k) => t.changed.reduce((a, f) => a + f[k], 0)
  return h`<section class="mln" data-k="main"><header>${sigil(repo, projects().map(([p]) => p), 18)}<b>${l.at(-1).base_branch}</b><span class="mute">${many(l.length, 'task')} merged</span>${more > 0 ? h`<button class="link" data-act="view" data-v="list">See all</button>` : ''}</header>
    <div class="mln1">${l.slice(-4).map(t => h`<a data-k="${t.id}" href="#/task/${t.id}/review"><time class="num">${clock(end(t))}</time><i></i><b title="${t.title}">${t.title}</b><small>${face(t)}${grew(plus(t, 'add'), plus(t, 'del'))}</small></a>`)}</div></section>`
}
/** Nobody at work and nothing done yet: who is free, and something to begin with. */
const FIRST = [['study', 'Explain this project', 'Read this project and tell me what it does, how it is built and how to run it. Change nothing.'], ['check', 'Fix failing tests', 'Run the tests of this project. If something fails, find the cause and fix it.'], ['search', 'Find bugs', 'Look for bugs that a user of this project would notice. List them with file and line, the worst first. Change nothing yet.']]
function ready1(repo) {
  emblems()
  const l = S.agents.filter(usable).slice(0, 6), first = l[0]
  return h`<section class="rdy" data-k="ready"><header><h2>Ready for work</h2><span class="mute">${many(l.length, 'agent')}, nobody busy</span></header>
    <div class="rdy1" style="--n:${l.length > 4 ? 3 : l.length || 1}">${l.map(a => h`<button data-k="${a.id}" data-act="giveto" data-id="${a.id}" title="Give ${a.name} a task">${walks(a.id, tint({ engine: a.id }))}<span class="rdy3">${mark(a.id)}<b class="cut">${a.name}</b></span><small class="cut">${usual(a.id) ? modelName(usual(a.id)) : 'Default model'}</small></button>`)}</div>
    ${first ? h`<div class="rdy4">${FIRST.map(([ic, w, t]) => h`<button data-act="giveto" data-v="${t}">${icon(ic)}<span class="cut">${w}</span></button>`)}</div>` : h`<div class="rdy4"><a href="#/agents">${icon('plug')}<span>Connect an agent first</span></a></div>`}</section>`
}
export function floor() {
  const ts = mine(), here = ts.filter(t => ['running', 'waiting', 'review', 'failed', 'stopped'].includes(t.state)), wait = ts.filter(t => t.state === 'queued')
  const sit = seats(), repo = (here.at(-1) || ts.at(-1))?.repo || S.scope || S.swarms.at(-1)?.repo, over = ts.filter(t => t.state === 'merged' && !t.undone && t.repo === repo)
  const calm = !sit && !here.length && !wait.length
  // One agent alone has nobody to talk to; the pane beside it comes when there is something in it.
  const beside = sit || here.length + wait.length > 1 || S.room.some(e => e.repo === repo && SAYS[e.kind]) || S.notes.some(n => n.repo === repo)
  return h`<div class="hall ${beside ? '' : 'solo1'}"><div class="floor" data-k="floor">${calm && over.length ? rest(over, repo) : calm ? ready1(repo) : h`<div class="desks">${sit}${here.map(desk)}${wait.map(t => h`<a class="desk free" data-k="${t.id}" data-desk="${t.id}" href="#/task/${t.id}">${face(t, true)}<b>${plat(t).name.replace(' (practice)', '')} <span class="mute small">${t.call}</span></b><span>${t.title}</span><span class="mute small">${holdText(t)}</span></a>`)}</div>
      ${over.length ? line1(over, repo) : ''}`}
      ${elsewhere(repo)}<svg id="wires" data-own aria-hidden="true"></svg></div>
    ${beside ? h`<aside>${aside(repo)}</aside>` : ''}</div>`
}
/** The agents of an old conversation, each with the last thing it did. */
export const desks1 = () => h`<div class="hall solo1"><div class="floor"><div class="desks">${mine().map(desk)}</div></div></div>`
/** What the agents of this project are doing, in one button: it shows what matters most, the rest is in its list. */
export function states() {
  const of = f => mine().filter(f).length, ok = checked().length
  const l = [['waiting', 'red', 'To answer', of(t => t.state === 'waiting')], ['review', 'green', 'To review', of(t => t.state === 'review' && !handed(t))], ['running', 'yellow', 'Working', of(t => t.state === 'running')], ['queued', 'off', 'Up next', of(t => t.state === 'queued')]].filter(x => x[3])
  if (!l.length) return ''
  const [, c, w, n] = l[0]
  return h`<label class="sel sts" data-k="states"><i class="lamp ${c}"></i><select data-pick="states" aria-label="What the agents are doing"><option value="" hidden selected>${w} ${n}</option>${l.map(([k, c, w, n]) => h`<option value="${k}" data-lamp="${c}" data-num="${n}">${w}</option>`)}${ok ? h`<option value="merge" data-cut data-ic="check" data-num="${ok}">Merge what is checked</option>` : ''}</select>${icon('down')}</label>`
}

// ---- a line from desk to desk while one speaks to another
const R = 8
/** A path through points with straight runs and round corners. */
function bend(p) {
  let d = `M${p[0]}`
  for (let i = 1; i < p.length - 1; i++) {
    const [x, y] = p[i], to = ([a, b]) => { const n = Math.hypot(a - x, b - y), r = Math.min(R, n / 2) / (n || 1); return `${x + (a - x) * r},${y + (b - y) * r}` }
    d += `L${to(p[i - 1])}Q${x},${y} ${to(p[i + 1])}`
  }
  return d + `L${p.at(-1)}`
}
/** From desk to desk in the gaps between them. `rows` are the tops of all rows, `side` the clear columns between desks. */
function route(a, b, rows, side) {
  const ax = a.left + a.width / 2, bx = b.left + b.width / 2, ra = rows.findIndex(r => Math.abs(r - a.top) < 40), rb = rows.findIndex(r => Math.abs(r - b.top) < 40)
  if (ra === rb) { const y = a.top - 13; return [bend([[ax, a.top], [ax, y], [bx, y], [bx, b.top]]), ax, a.top, bx, b.top] }
  const down = rb > ra, y0 = down ? a.bottom : a.top, y1 = down ? b.top : b.bottom
  const g0 = down ? rows[ra + 1] - 15 : a.top - 15, g1 = down ? b.top - 15 : rows[rb + 1] - 15
  if (Math.abs(ra - rb) === 1) return [Math.abs(ax - bx) < 2 ? `M${ax},${y0}V${y1}` : bend([[ax, y0], [ax, g0], [bx, g0], [bx, y1]]), ax, y0, bx, y1]
  const x = side.reduce((m, s) => Math.abs(s - ax) + Math.abs(s - bx) < Math.abs(m - ax) + Math.abs(m - bx) ? s : m, side[0])
  return [bend([[ax, y0], [ax, g0], [x, g0], [x, g1], [bx, g1], [bx, y1]]), ax, y0, bx, y1]
}
let last = ''
export function wires() {
  const svg = document.getElementById('wires')
  if (!svg) { last = ''; return }
  const box = svg.parentElement.getBoundingClientRect(), at = id => {
    const e = svg.parentElement.querySelector(`[data-desk="${id}"]`)?.getBoundingClientRect()
    return e && { left: Math.round(e.left - box.left), width: Math.round(e.width), top: Math.round(e.top - box.top) + .5, bottom: Math.round(e.bottom - box.top) + .5 }
  }
  const desks = [...svg.parentElement.querySelectorAll('[data-desk]')].map(e => at(e.dataset.desk)), rows = [], lefts = [...new Set(desks.map(d => d.left))].sort((a, b) => a - b)
  for (const d of desks.map(d => d.top).sort((a, b) => a - b)) if (!rows.length || d - rows.at(-1) > 40) rows.push(d)
  const side = lefts.length > 1 ? lefts.slice(1).map((l, i) => (l + lefts[i] + desks.find(d => d.left === lefts[i]).width) / 2) : [(lefts[0] || 0) - 9]
  const links = all().flatMap(t => (t.asks || []).map(q => [t.id, q.to_id, 'wait']))
  for (const e of S.room.slice(-6)) if (now() - e.t < 5) for (const to of e.to_id ? [e.to_id] : e.kind === 'note' ? all().map(t => t.id) : []) if (to !== e.from_id) links.push([e.from_id, to, e.kind])
  const seen = new Set(), out = links.map(([a, b, k]) => { const p = at(a), q = at(b), key = a + b; if (!p || !q || seen.has(key)) return ''
    seen.add(key)
    const [d, x0, y0, x1, y1] = route(p, q, rows, side)
    return `<path class="${k}" d="${d}"/><path pathLength="100" class="${k} run" d="${d}"/><circle cx="${x0}" cy="${y0}" r="2.6"/><circle cx="${x1}" cy="${y1}" r="2.6"/>` }).join('')
  if (out !== last) { last = out; svg.innerHTML = out }
}
addEventListener('resize', () => setTimeout(wires, 150))
