// One task: what it claims beside what was recorded, then the change itself.
import { fileList, filesPage } from './shown.js'
import { hint } from './keys.js'
import { head } from './head.js'
import { run } from './run.js'
import { badge, dur, grew, h, icon, many, md, money, now, resetTime, since, ticks } from './core.js'
import { S, STATE, agent, all, face, flags, sign, spent, thinker, verdict, practice, plat } from './store.js'
import { gate } from './auto.js'
import { code, hand } from './floor.js'
import { projects } from './start.js'
import { sigil } from './sigil.js'
import { isMade, look } from './made.js'
import { text } from './files.js'
import { talk } from './talk.js'
import { waterfall } from './trace.js'

export const R = { shut: {}, note: null }

export const tabOf = (t, tab) => tab || (['running', 'waiting', 'queued'].includes(t?.state) ? 'talk' : 'review')

export function task(id, tab) {
  const t = S.tasks[id]
  if (!t) return h`<div class="page"><div class="calm"><b>This task is gone</b><a class="link" href="#/">Start something new</a></div></div>`
  const f = S.full[id], d = S.diff[id]
  tab = tabOf(t, tab)
  const closed = ['merged', 'discarded'].includes(t.state)
  return h`<div class="page" data-k="task${id}">
    ${head({ k: id, title: t.title, who: face(t, true), state: h`<span class="sta1 ${t.pending.length ? 'waiting' : t.undone ? 'discarded' : t.state}">${t.undone ? icon('undo') : sign(t)}${t.resume_at ? `Goes on at ${resetTime(t.resume_at)}` : t.pending.length ? 'Needs you' : t.undone ? 'Merge undone' : STATE[t.state]}</span>`,
      facts: [S.tasks[t.lead] && h`<a href="#/task/${t.lead}/talk" title="Takes a part of this task">${icon('up1')}<span class="cut">${S.tasks[t.lead].title}</span></a>`, of(t), t.engine === 'demo' && !/practice/i.test(t.repo_name) && practice(t)],
      time: !closed && t.state !== 'queued' ? dur(spent(t, 'running')) : '',
      tabs: t.state === 'queued' ? '' : [['talk', 'chat', 'Conversation'], ['run', 'tasks', 'Run'], ['files', 'file', 'Files'], ['review', 'eye', 'Review'], ['trace', 'trace', 'Trace']].map(([k, ic, w]) => h`<button aria-pressed="${tab === k}" data-act="tab" data-id="${id}" data-v="${k}">${icon(ic)}${w}${k === 'files' && fileList(t).length ? h`<small class="num">${fileList(t).length}</small>` : ''}</button>`),
      acts: h`${hand(t, true)}${t.state === 'running' && tab !== 'talk' ? h`<button class="btn" data-act="stop" data-id="${id}">${icon('stop')}Stop</button>` : t.state === 'queued' ? h`<button class="btn quiet" data-act="discard" data-id="${id}">Remove</button><button class="btn go" data-act="force" data-id="${id}">Start now</button>` : t.state === 'merged' && !t.undone ? h`<button class="btn" data-act="undo" data-id="${id}">Undo the merge</button>` : ''}` })}
    ${t.state === 'waiting' && tab !== 'talk' ? h`<div class="banner">${icon('lock')}<span style="flex:1">${t.call} has been stopped for ${since(t.pending[0]?.t || now())}.</span><a class="btn" href="#/" data-act="focus" data-key="${t.pending[0]?.id}">Answer</a></div>` : ''}
    ${tab === 'talk' ? '' : broke(t)}
    ${tab === 'files' ? '' : gate(t)}
    ${t.clash.map(c => h`<a class="same1" data-k="cl${c.id}" href="#/task/${c.id}/review" title="Merge one first. The other agent then settles the difference.">${S.tasks[c.id] ? face(S.tasks[c.id]) : icon('warn')}<span class="cut"><b>${c.call}</b> also changed ${c.paths.slice(0, 2).map(p => h`<code>${p.split('/').pop()}</code>`)}${c.paths.length > 2 ? ` and ${c.paths.length - 2} more` : ''}</span><span class="go1">See its change${icon('right')}</span></a>`)}
    ${attempts(t, tab)}
    ${t.state === 'queued' ? inLine(t) : h`
    ${!f ? h`<p class="mute">Loading…</p>` : tab === 'trace' ? h`${sinceSeen(t, f)}${waterfall(f.spans, ['running', 'waiting'].includes(t.state), t)}` : tab === 'run' ? run(t, f) : tab === 'talk' ? talk(t, f) : tab === 'files' ? filesPage(t) : review(t, f, d)}`}
  </div>`
}

/** Work that stopped short, drawn as its line: whole up to the break, dashed after it, and the way to join it again. */
export function broke(t) {
  if (!t.error || !['failed', 'stopped'].includes(t.state)) return ''
  const shut = / was closed while /.test(t.error), at = t.phases.at(-1)?.[0]
  return h`<div class="brk1 ${shut ? '' : 'bad'}" data-k="broke"><svg viewBox="0 0 118 24" width="118" height="24" aria-hidden="true"><path class="a" d="M7 12H58"/><path class="c" d="M7 12H58"/><circle class="n" cx="7" cy="12" r="3.500"/><circle class="n" cx="24" cy="12" r="3.500"/><circle class="n" cx="41" cy="12" r="3.500"/><path class="x" d="M61 6.500l-4 11M67 6.500l-4 11"/><path class="b" d="M71 12H111"/><circle class="o" cx="86" cy="12" r="3.250"/><circle class="o" cx="111" cy="12" r="3.250"/></svg>
    <p title="${shut ? '' : t.error}"><b>${shut ? 'Interrupted' : 'Stopped by an error'}</b><span class="mute">${shut ? h`ANTOPIA was closed${at ? h`, ${since(at, 'ago')}` : ''}` : t.error}</span></p>${['failed', 'stopped'].includes(t.state) ? h`<button class="btn" data-act="retry" data-id="${t.id}">${icon('play')}Continue</button>` : ''}</div>`
}

/** Which project it belongs to: the project's own sign, above its title. */
const of = t => h`<span class="proj1" title="Project">${sigil(t.repo, projects().map(([p]) => p), 15)}<span class="cut">${t.repo_name}</span></span>`

/** Before it starts: what it will do, and what it is waiting for, with the way to clear that. */
function inLine(t) {
  const w = t.hold
  const on = !w ? [] : w.why === 'after' ? w.ids.map(i => S.tasks[i]).filter(Boolean) : w.why === 'limit' ? w.ids.map(i => S.tasks[i]).filter(Boolean) : []
  const says = !w ? 'It starts in a moment' : w.why === 'after' ? 'It builds on work that is not merged yet' : w.why === 'gone' ? 'It builds on work you discarded' : w.why === 'paused' ? 'The queue is paused' : w.why === 'memory' ? 'This computer has little memory free' : `${agent(w.on).name} already has ${w.limit} ${w.limit === 1 ? 'agent' : 'agents'} at work`
  const act = { review: ['Review', 'review'], waiting: ['Answer', 'talk'], failed: ['See why', 'talk'], stopped: ['Go on', 'talk'] }
  return h`<div class="inl1"><section><h2>What it will do</h2><div class="prose inl2">${ticks(t.prompt)}</div>${t.because || t.check || t.files?.length ? h`<dl>${[['Given to it because', t.because], ['Files it should touch', t.files?.join(', ')], ['Checked with', t.check && h`<code>${t.check}</code>`]].filter(x => x[1]).map(([k, v]) => h`<div><dt>${k}</dt><dd>${v}</dd></div>`)}</dl>` : ''}</section>
    <section><h2>${says}</h2>${!w ? h`<div class="hush"><i></i><i></i></div>` : w.why === 'paused' ? h`<p class="mute">ANTOPIA was started again, and does not begin work by itself after that.</p><button class="btn" data-act="goon">${icon('play')}Start the queue</button>`
      : w.why === 'gone' ? h`<p class="mute">Start it anyway, or remove it.</p>` : on.map(o => h`<a class="inl4" data-k="${o.id}" href="#/task/${o.id}/${act[o.state]?.[1] || 'talk'}">${face(o)}<span class="cut">${o.title}</span><span class="${act[o.state] ? 'link' : 'mute'} small">${act[o.state]?.[0] || STATE[o.state]}</span></a>`)}</section></div>`
}

/** What happened while you were elsewhere. */
function sinceSeen(t, f) {
  const from = R.from?.[t.id]
  if (!from) return ''
  const s = f.spans.filter(x => (x.t1 || x.t0) > from && x.kind !== 'user')
  if (s.length < 3 || now() - from < 20) return ''
  const edits = new Set(s.filter(x => ['Edit', 'Write', 'MultiEdit'].includes(x.name)).map(x => x.label))
  const runs = s.filter(x => x.cmd), bad = s.filter(x => x.kind === 'tool' && x.ok === false).length
  const last = s.findLast(x => x.kind === 'model' && x.label)
  return h`<div class="note" data-k="since"><h2>Since you last looked<span>${since(from, 'ago')}</span></h2><p>${[edits.size && `edited ${[...edits].slice(0, 3).join(', ')}${edits.size > 3 ? ` and ${edits.size - 3} more` : ''}`, runs.length && `ran ${many(runs.length, 'command')}`, bad && `hit ${many(bad, 'error')}`].filter(Boolean).join('; ').replace(/^./, c => c.toUpperCase()) || 'Read and thought, no changes yet'}.</p>${last ? h`<p class="mute" style="margin-top:3px">Last words: ${last.label}</p>` : ''}</div>`
}

// ---- review
export const viewKey = f => f.path + ':' + f.add + ':' + f.del + ':' + f.hunks.map(x => x.lines.length).join(',')
export const isSeen = (full, f) => full.viewed[f.path] === viewKey(f)

function review(t, f, d) {
  if (!d) return h`<p class="mute">Reading the change…</p>`
  const ev = d.evidence, files = d.files
  const busy = ['running', 'waiting', 'queued'].includes(t.state)
  const contradicts = ev.claims_tests && ['stale', 'none', 'failed'].includes(ev.verdict)
  const canCheck = ['review', 'stopped', 'failed'].includes(t.state)
  const lead = { failed: contradicts ? `${t.call} says the tests pass. They don't.` : 'The check fails.', stale: `The code changed after the tests ran${contradicts ? ', so that result no longer counts' : ''}.`, none: contradicts ? `${t.call} says the tests pass, but no test run was recorded.` : 'No test run was recorded.', backed: 'Tests passed, and nothing was edited after that.', docs: 'Only documents changed, so there is nothing to test.' }[ev.verdict]
  const tone = { backed: 'ok', docs: 'ok', failed: 'err' }[ev.verdict] || 'warn', last = ev.checks.at(-1), sum = k => files.reduce((a, x) => a + x[k], 0)
  const by = k => k.stale ? 'before the last edit' : k.by === 'agent' ? 'run by the agent' : k.by === 'you' ? 'run by you' : 'run by the app'
  const run = k => h`<details class="ran" data-k="${k.cmd}"><summary><span class="${k.ok ? k.stale ? 'you' : 'work' : 'bad'}">${icon(k.ok ? 'check' : 'x')}</span><code class="cut">${k.cmd}</code><span class="mute small">${by(k)}</span>${icon('down')}</summary><pre>${k.out || 'No output'}</pre></details>`
  const proof = canCheck && files.length ? h`<div class="row prove"><input type="text" class="mono" id="cmd" data-k="cmd${t.id}" value="${t.check || last?.cmd || ''}" placeholder="Command that proves it works" aria-label="Check command"><button class="btn" data-act="check" data-id="${t.id}" ${R.checking === t.id ? 'disabled' : ''}>${R.checking === t.id ? 'Running…' : tone === 'ok' ? 'Run again' : 'Run the check'}</button></div>` : ''
  const first = canCheck ? files.find(x => !isSeen(f, x)) : null, read = files.filter(x => isSeen(f, x)).length
  const shut = x => R.shut[t.id + x.path] ?? x !== first, open = files.filter(x => !shut(x)).length
  return h`<section class="res ${files.length ? tone : ''}"><span class="sign">${icon(!files.length ? 'file' : tone === 'ok' ? 'check' : tone === 'err' ? 'x' : 'warn')}</span>
      <div><h2>${files.length ? lead : busy ? 'No files changed yet' : 'No files changed'}</h2><div class="prose md">${t.final ? md(t.final) : busy ? `${t.call} is still working.` : ''}</div>
      ${last ? run(last) : ''}${ev.checks.length > 1 ? h`<details class="more"><summary class="link small">${many(ev.checks.length - 1, 'earlier check')}</summary>${ev.checks.slice(0, -1).reverse().map(run)}</details>` : ''}
      ${tone === 'ok' && proof ? h`<details class="more"><summary class="link small">Run a check yourself</summary>${proof}</details>` : proof}</div></section>
    ${t.review ? second(t.review) : ''}
    ${files.length ? h`<section class="fl"><header><h2>${many(files.length, 'file')}</h2>${files.every(x => x.binary) ? '' : grew(sum('add'), sum('del'))}<span class="mute small">${canCheck ? read ? `${read} of ${files.length} read` : files.length > 1 ? 'Riskiest first' : '' : ''}</span>
      <button class="link small push" data-act="foldall" data-id="${t.id}" data-shut="${open ? 1 : ''}">${open ? 'Close all' : 'Open all'}</button></header>
      ${files.map((x, i) => file(t, f, x, i, shut(x), canCheck))}</section>` : ''}
    ${canCheck ? decide(t, f, ev, files) : ''}`
}

function second(r) {
  return h`<div class="note"><h2>Second opinion<span>from ${r.by ? agent(r.by).name : 'an AI reviewer'}, which did not write it</span></h2><p>${r.summary}</p>${r.findings.length ? h`<p class="mute small" style="margin-top:5px">${many(r.findings.length, 'point')}, shown beside the code. Check each one before acting on it.</p>` : h`<p class="mute small" style="margin-top:5px">It found nothing to raise.</p>`}${r.cut ? h`<p class="you small">The change was too long, so it only read the first part.</p>` : ''}</div>`
}

const LONG = 36
/** One file: a line that opens into its change. */
function file(t, f, x, i, shut, canCheck) {
  const mine = f.notes.filter(n => n.file === x.path)
  const ai = (t.review?.findings || []).filter(n => n.file.replace(/^\.?\//, '') === x.path)
  const canNote = ['review', 'stopped', 'failed'].includes(t.state)
  const at = line => [
    ...ai.filter(n => n.line === line).map(n => h`<div class="nt ai"><p><b>${{ bug: 'Possible bug', risk: 'Risk', question: 'Question' }[n.level]}</b> ${n.what}</p>${canNote ? h`<button class="link small" style="justify-self:start" data-act="adopt" data-file="${x.path}" data-line="${line}" data-text="${n.what}">Add to my notes</button>` : ''}</div>`),
    ...mine.filter(n => n.line === line).map(n => h`<div class="nt"><p class="prose">${n.text}</p><button class="link small" style="justify-self:start" data-act="unnote" data-id="${t.id}" data-n="${n.id}">Remove</button></div>`),
    R.note && R.note.task === t.id && R.note.file === x.path && R.note.line === line ? h`<div class="nt" data-k="newnote"><textarea id="note" placeholder="What should change here?" aria-label="Note on line ${line}"></textarea><div class="row"><button class="btn go" data-act="keep">Add note${hint('Ctrl ↵')}</button><button class="btn quiet" data-act="nonote">Cancel</button></div></div>` : '']
  const lines = new Set(x.hunks.flatMap(k => k.lines.map(l => l[2])))
  const loose = ai.filter(n => !lines.has(n.line))
  const [, dir, name] = x.path.match(/^(.*\/)?([^/]*)$/)
  // Blank lines at the edge of a hunk say nothing, and a long file starts with its first part.
  const bare = l => l[0] === ' ' && !String(l[3]).trim()
  const hunks = x.hunks.map(k => { let a = 0, b = k.lines.length; while (a < b && bare(k.lines[a])) a++; while (b > a && bare(k.lines[b - 1])) b--; return k.lines.slice(a, b) }).filter(l => l.length)
  const total = hunks.reduce((a, l) => a + l.length, 0), wide = 'd' + t.id + x.path, all = S.wide[wide] || total <= LONG + 8 || mine.length || ai.length
  let left = all ? Infinity : LONG, was = 0
  const rows = hunks.map((ls, j) => {
    if (left <= 0) return ''
    const first = ls.find(l => l[1])?.[1], gap = first ? first - was - 1 : 0
    was = ls.findLast(l => l[1])?.[1] || was
    const part = ls.slice(0, left); left -= part.length
    return h`${gap > 0 ? h`<p class="gap" data-k="g${j}">${many(gap, 'line')} unchanged</p>` : ''}<div class="hunk ls" data-k="h${j}">${part.map(l => h`<div class="dl ${{ '+': 'a', '-': 'd' }[l[0]] || ''}" ${canNote && l[2] ? h`data-act="note" data-id="${t.id}" data-file="${x.path}" data-line="${l[2]}"` : ''}><span>${l[2] ?? l[1] ?? ''}</span><span>${code(String(l[3]))}</span></div>${l[2] ? at(l[2]) : ''}`)}</div>`
  })
  return h`<section class="df ${shut ? 'shut' : ''} ${canCheck && isSeen(f, x) ? 'seen' : ''}" id="f${i}" data-k="f${x.path}"><header><button data-act="fold" data-id="${t.id}" data-path="${x.path}" data-shut="${shut ? 1 : ''}" aria-expanded="${!shut}">${icon('right')}<span class="cut"><b>${name}</b> <span class="mute">${(dir || '').replace(/\/$/, '')}</span></span>${x.status === 'added' ? badge('', 'New') : x.status === 'deleted' ? badge('err', 'Deleted') : ''}${flags(x)}${mine.length ? badge('info', many(mine.length, 'note')) : ''}${ai.length ? badge('warn', many(ai.length, 'point')) : ''}<span class="push">${x.binary ? '' : grew(x.add, x.del)}</span></button>
    ${x.status === 'deleted' ? '' : h`<button class="tool" data-act="file" data-id="${t.id}" data-path="${x.path}" aria-label="Open the whole file" title="Open the whole file">${icon('panel')}</button>`}${canCheck ? h`<label class="tick small"><input type="checkbox" data-act="viewed" data-id="${t.id}" data-i="${i}" ${isSeen(f, x) ? 'checked' : ''} aria-label="Read ${x.path}">Read</label>` : ''}</header>
    ${shut ? '' : h`<div class="body">${loose.map(n => h`<div class="nt ai"><p>Line ${n.line}: ${n.what}</p></div>`)}${x.binary ? drawn1(t, x) : rows}
    ${all ? '' : h`<button class="more link small" data-act="wide" data-id="${wide}">Show all ${total} lines</button>`}${x.cut ? h`<p class="mute" style="padding:12px">This file is long, so only the first part is shown.</p>` : ''}</div>`}</section>`
}

/** A file that is not text, as it looks. */
function drawn1(t, x) {
  const c = x.status === 'deleted' ? { gone: true } : isMade(x.path) ? text(t, x.path) : { binary: true }
  return !c ? h`<div class="rvw1"></div>` : c.gone || c.binary || c.error ? h`<p class="mute" style="padding:14px">${c.gone ? 'This file was deleted.' : c.why ? c.why + '.' : 'Nothing here can draw this kind of file.'}</p>` : h`<div class="rvw1">${look(t, x.path, c)}</div>`
}

/** The same task tried by several platforms: how each one did, side by side. */
function attempts(t, tab) {
  const l = all().filter(o => o.twin && o.twin === t.twin)
  if (l.length < 2) return ''
  const won = l.find(o => o.state === 'merged')
  return h`<nav class="tries" aria-label="Attempts">${l.map(o => {
    const n = k => o.changed.reduce((a, f) => a + f[k], 0), [vc, vw] = verdict(o.verdict, o.changed.length)
    return h`<a data-k="${o.id}" href="#/task/${o.id}/${tab}" ${o.id === t.id ? h`aria-current="true"` : ''} class="${o.state}"><span class="row">${face(o)}<b class="cut" title="${o.call}">${l.filter(x => plat(x).name === plat(o).name).length > 1 ? o.call : agent(o.plays || o.engine).name}</b><span class="push small ${o.state === 'review' ? vc : 'mute'}">${o.state === 'review' ? vw : STATE[o.state]}</span></span><span class="row small mute num">${o.changed.length ? h`${many(o.changed.length, 'file')} <span class="pm"><b>+${n('add')}</b>${n('del') ? h` <i>−${n('del')}</i>` : ''}</span>` : 'No changes yet'}<span class="push">${dur(spent(o, 'running'))}${o.cost ? `, ${money(o.cost)}` : ''}</span></span></a>`
  })}</nav>${won && won !== t && t.state !== 'discarded' ? h`<div class="banner">${icon('check')}<span style="flex:1">You merged the attempt by ${won.call} (${agent(won.plays || won.engine).name}). This one is not needed any more.</span><button class="btn" data-act="discard" data-id="${t.id}">Discard it</button></div>` : ''}`
}

function decide(t, f, ev, files) {
  const n = f.notes.length
  const read = files.filter(x => isSeen(f, x)).length
  const sure = ['backed', 'docs'].includes(ev.verdict)
  const bad = ev.verdict === 'failed'
  if (!files.length) return h`<div class="decide"><button class="btn go" data-act="discard" data-id="${t.id}" data-quiet="1">Close task</button><a class="btn" href="#/task/${t.id}/talk">Reply</a></div>`
  return h`<div class="decide" data-k="decide">
    ${bad || n ? h`<button class="btn go" data-act="back" data-id="${t.id}">Send back with ${[bad && 'the failure', n && many(n, 'note')].filter(Boolean).join(' and ')}</button>` : ''}
    <button class="btn ${bad || n ? '' : 'go'} ${sure ? '' : 'hold'}" data-act="merge" data-id="${t.id}" data-hold="${sure ? '' : 1}">${sure ? `Merge into ${t.base_branch}` : 'Hold to merge without proof'}</button>
    ${bad || n ? '' : h`<button class="btn" data-act="back" data-id="${t.id}">Send back</button>`}
    ${t.engine === 'demo' || !thinker('', t.engine) ? '' : h`<button class="btn quiet" data-act="second" data-id="${t.id}" ${R.second === t.id ? 'disabled' : ''}>${R.second === t.id ? 'Reviewing…' : 'Get a second opinion'}</button>`}
    <span class="mute small">${read < files.length ? `${many(files.length - read, 'file')} not marked as read` : 'You have read every file'}</span>
    <button class="btn quiet danger push" data-act="discard" data-id="${t.id}">Discard</button></div>`
}
