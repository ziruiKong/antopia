// One task: what it claims beside what was recorded, then the change itself.
import { empty, fresh } from './void.js?v=590ada289d'
import { glyph } from './dots.js?v=1b2cc3f1de'
import { fileList, filesPage } from './shown.js?v=b1ac0f8037'
import { hint } from './keys.js?v=918934352c'
import { head } from './head.js?v=6325725aff'
import { machineLabel, machineNotice } from './machines.js?v=df2a941911'
import { cloudLabel, cloudNotice } from './cloud.js?v=376aa541f9'
import { run } from './run.js?v=582a2db0eb'
import { badge, dur, grew, h, icon, many, md, money, now, resetTime, since, ticks, unfold, waits } from './core.js?v=06a6512a7f'
import { S, STATE, agent, all, face, flags, mark, modelName, sign, spent, thinker, tint, verdict, practice, plat } from './store.js?v=4742d021c3'
import { gate } from './auto.js?v=55256ba8b6'
import { code, hand } from './floor.js?v=03a97bc7c1'
import { projects } from './start.js?v=065ec1481f'
import { sigil } from './sigil.js?v=53d131741d'
import { isMade, look } from './made.js?v=95f76b5ada'
import { text } from './files.js?v=a6188e0996'
import { talk } from './talk.js?v=d85f5a7915'
import { waterfall } from './trace.js?v=37cfdf4ef2'
import { prButtons, prPanel } from './pr.js?v=bcb8efa24a'

export const R = { shut: {}, note: null }

export const LEARN = new Set()
export const tabOf = (t, tab) => tab || (['running', 'waiting', 'queued'].includes(t?.state) ? 'talk' : 'review')

export function task(id, tab) {
  const t = S.tasks[id]
  if (!t) return empty({ k: id, title: 'This task is gone', text: 'It is no longer on this computer.', act: fresh(), tasks: true })
  const f = S.full[id], d = S.diff[id]
  tab = tabOf(t, tab)
  const closed = ['merged', 'discarded'].includes(t.state)
  return h`<div class="page" data-k="task${id}">
    ${head({ k: id, title: t.title, who: h`<span class="hw1" title="${t.call}, ${plat(t).name}">${plat(t).mark}</span>`, state: h`<span class="sta1 ${t.pending.length ? 'waiting' : t.undone ? 'discarded' : t.state}">${t.undone ? icon('undo') : sign(t)}${t.resume_at ? `Goes on at ${resetTime(t.resume_at)}` : t.pending.length ? 'Needs you' : t.undone ? 'Merge undone' : STATE[t.state]}</span>`,
      facts: [machineLabel(t), cloudLabel(t), S.tasks[t.lead] && h`<a href="#/task/${t.lead}/talk" title="This task is one part of it">${icon('up1')}<span class="cut">Part of ${S.tasks[t.lead].title}</span></a>`, S.tasks[t.aside] && h`<a href="#/task/${t.aside}/talk" title="You left that conversation for this one">${icon('aside')}<span class="cut">Side chat of ${S.tasks[t.aside].title}</span></a>`, of(t), t.engine === 'demo' && !/practice/i.test(t.repo_name) && practice(t)],
      time: !closed && t.state !== 'queued' ? dur(spent(t, 'running')) : '',
      tabs: t.state === 'queued' ? '' : [['talk', 'chat', 'Conversation'], ['run', 'tasks', 'Run'], ['files', 'file', 'Files'], ['review', 'eye', 'Review'], ['trace', 'trace', 'Trace']].map(([k, ic, w]) => h`<button aria-pressed="${tab === k}" data-act="tab" data-id="${id}" data-v="${k}" title="${w}">${icon(ic)}<span>${w}</span>${k === 'files' && fileList(t).length ? h`<small class="num">${fileList(t).length}</small>` : ''}</button>`),
      acts: h`${backTo(t)}${S.terms && !t.lead && t.state !== 'queued' ? h`<button class="hib" data-act="asidenew" data-id="${id}" data-tip="Side chat" aria-label="New side chat">${icon('aside')}</button>` : ''}${hand(t, true)}${t.state === 'running' && tab !== 'talk' ? h`<button class="hib" data-act="stop" data-id="${id}" data-tip="Stop" aria-label="Stop">${icon('stop')}</button>` : t.state === 'queued' ? h`<button class="btn quiet" data-act="discard" data-id="${id}" data-quiet="1">Remove</button><button class="btn go" data-act="force" data-id="${id}">Start now</button>` : t.state === 'merged' && !t.undone ? h`<button class="hib" data-act="undo" data-id="${id}" data-tip="Undo the merge" aria-label="Undo the merge">${icon('undo')}</button>` : ''}${['review', 'merged'].includes(t.state) && t.engine !== 'demo' && !t.undone ? t.taught ? h`<a class="hib" href="#/skills/${t.taught}" data-tip="Its skill" aria-label="The skill made of this task">${icon('skill')}</a>` : h`<button class="hib" data-act="learn" data-id="${id}" ${LEARN.has(id) ? 'disabled' : ''} data-tip="${LEARN.has(id) ? 'Writing the skill' : 'Make a skill of this'}" aria-label="Make a skill of this">${LEARN.has(id) ? h`<i class="spin"></i>` : icon('skill')}</button>` : ''}` })}
    ${t.state === 'waiting' && tab !== 'talk' ? h`<div class="banner">${icon('lock')}<span style="flex:1">${t.call} has been stopped for ${since(t.pending[0]?.t || now())}.</span><a class="btn" href="#/" data-act="focus" data-key="${t.pending[0]?.id}">Answer</a></div>` : ''}
    ${machineNotice(t)}${cloudNotice(t)}
    ${tab === 'talk' ? '' : broke(t)}
    ${tab === 'files' ? '' : gate(t)}
    ${attempts(t, tab)}
    ${t.state === 'queued' ? inLine(t) : h`
    ${!f ? waits() : tab === 'trace' ? h`${sinceSeen(t, f)}${waterfall(f.spans, ['running', 'waiting'].includes(t.state), t)}` : tab === 'run' ? run(t, f) : tab === 'talk' ? talk(t, f) : tab === 'files' ? filesPage(t) : review(t, f, d)}`}
  </div>`
}

/** A side chat ends with its result back where it began. */
const backTo = t => { const up = S.tasks[t.aside]; return !up || ['merged', 'discarded'].includes(up.state) || !['review', 'stopped', 'failed'].includes(t.state) ? '' : h`<button class="btn ${t.brought ? 'quiet' : 'go'}" data-act="asideback" data-id="${t.id}" title="Its answer and files go to ${up.title}">${t.brought ? 'Bring back again' : 'Bring back'}</button>` }

/** Work that stopped short: the same broken trail of points as when the connection is lost, with the way on in its gap. */
export function broke(t) {
  if (t.again?.at && t.state === 'running') return h`<div class="brk1" data-k="again"><p title="${t.again.why}">The connection broke off</p><button data-act="goagain" data-id="${t.id}"><i></i><span>Goes on by itself at ${resetTime(t.again.at)}, try ${t.again.n} of 3</span><b>Now</b><i></i></button></div>`
  if (!t.error || !['failed', 'stopped'].includes(t.state)) return ''
  const shut = / was closed while /.test(t.error), at = t.phases.at(-1)?.[0]
  return h`<div class="brk1 ${shut ? '' : 'bad'}" data-k="broke">${shut ? '' : h`<p title="${t.error}">${t.error}</p>`}<button data-act="retry" data-id="${t.id}"><i></i><span>${shut ? 'Interrupted' : 'Stopped'}${at ? h` ${since(at, 'ago')}` : ''}</span><b>Continue</b><i></i></button></div>`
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
  const busyc = R.checking === t.id, proof = canCheck && files.length ? h`<div class="prv">${icon('terminal')}<input type="text" id="cmd" data-k="cmd${t.id}" value="${t.check || last?.cmd || ''}" placeholder="Command that proves it works" aria-label="Command that proves it works" spellcheck="false"><button data-act="check" data-id="${t.id}" ${busyc ? 'disabled' : ''}>${busyc ? h`<i class="spin"></i>Running` : ev.checks.length ? 'Run again' : 'Run'}</button></div>` : ''
  const first = canCheck ? files.find(x => !isSeen(f, x)) : null, read = files.filter(x => isSeen(f, x)).length
  const shut = x => R.shut[t.id + x.path] ?? x !== first, open = files.filter(x => !shut(x)).length
  return h`<section class="res ${files.length ? tone : ''}"><span class="sign">${glyph(!files.length ? 'file' : tone === 'ok' ? 'ok' : tone === 'err' ? 'err' : 'warn')}</span>
      <div><h2>${files.length ? lead : busy ? 'No files changed yet' : 'No files changed'}</h2><div class="prose md">${t.final ? md(t.final) : busy ? `${t.call} is still working.` : ''}</div>
      ${last ? run(last) : ''}${ev.checks.length > 1 ? h`<details class="more"><summary class="link small">${many(ev.checks.length - 1, 'earlier check')}</summary>${ev.checks.slice(0, -1).reverse().map(run)}</details>` : ''}
      ${proof}</div></section>
    ${t.review ? second(t.review) : ''}
    ${files.length ? h`<section class="fl"><header><h2>${many(files.length, 'file')}</h2>${files.every(x => x.binary) ? '' : grew(sum('add'), sum('del'))}<span class="mute small">${canCheck ? read ? `${read} of ${files.length} read` : files.length > 1 ? 'Riskiest first' : '' : ''}</span>
      <button class="link small push" data-act="foldall" data-id="${t.id}" data-shut="${open ? 1 : ''}">${open ? 'Close all' : 'Open all'}</button></header>
      ${files.map((x, i) => file(t, f, x, i, shut(x), canCheck))}</section>` : ''}
    ${prPanel(t)}${canCheck ? decide(t, f, ev, files) : ''}`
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
  return h`<section class="df ${shut ? 'shut' : ''} ${canCheck && isSeen(f, x) ? 'seen' : ''}" id="f${i}" data-k="f${x.path}"><header><button data-act="fold" data-id="${t.id}" data-path="${x.path}" data-shut="${shut ? 1 : ''}" aria-expanded="${!shut}">${icon('right')}<span class="cut"><b>${name}</b> <span class="mute">${(dir || '').replace(/\/$/, '')}</span></span>${x.status === 'added' ? badge('', 'New') : x.status === 'deleted' ? badge('err', 'Deleted') : ''}${flags(x)}${mine.length ? badge('info', many(mine.length, 'note')) : ''}${ai.length ? badge('warn', many(ai.length, 'point')) : ''}<span class="push">${x.binary ? '' : grew(x.add, x.del)}</span></button>${also(t, x.path)}
    ${x.status === 'deleted' ? '' : h`<button class="tool" data-act="file" data-id="${t.id}" data-path="${x.path}" aria-label="Open the whole file" title="Open the whole file">${icon('panel')}</button>`}${canCheck ? h`<label class="tick small"><input type="checkbox" data-act="viewed" data-id="${t.id}" data-i="${i}" ${isSeen(f, x) ? 'checked' : ''} aria-label="Read ${x.path}">Read</label>` : ''}</header>
    ${shut ? '' : h`<div class="body">${loose.map(n => h`<div class="nt ai"><p>Line ${n.line}: ${n.what}</p></div>`)}${x.binary ? drawn1(t, x) : rows}
    ${all ? '' : h`${unfold(wide, false, `${total} lines`, '')}`}${x.cut ? h`<p class="mute" style="padding:12px">This file is long, so only the first part is shown.</p>` : ''}</div>`}</section>`
}

/** A file that is not text, as it looks. */
function drawn1(t, x) {
  const c = x.status === 'deleted' ? { gone: true } : isMade(x.path) ? text(t, x.path) : { binary: true }
  return !c ? h`<div class="rvw1"></div>` : c.gone || c.binary || c.error ? h`<p class="mute" style="padding:14px">${c.gone ? 'This file was deleted.' : c.why ? c.why + '.' : 'Nothing here can draw this kind of file.'}</p>` : h`<div class="rvw1">${look(t, x.path, c)}</div>`
}

/** Who else changed this file in a task that is still open. */
function also(t, path) {
  const who = t.clash.filter(c => c.paths.includes(path)).map(c => S.tasks[c.id]).filter(Boolean)
  return who.length ? h`<span class="sm4">${who.slice(0, 4).map(o => h`<a data-k="${o.id}" href="#/task/${o.id}/review" data-tip="Also changed by ${o.call}: ${o.title}" aria-label="Also changed by ${o.call}">${mark(o.plays || o.engine)}</a>`)}${who.length > 4 ? h`<em>+${who.length - 4}</em>` : ''}</span>` : ''
}

/** The same task tried by several platforms: how each one did, side by side. */
function attempts(t, tab) {
  const l = all().filter(o => o.twin && o.twin === t.twin)
  if (l.length < 2) return ''
  const won = l.find(o => o.state === 'merged')
  const fig = o => ({ add: o.changed.reduce((a, f) => a + f.add, 0), del: o.changed.reduce((a, f) => a + f.del, 0), secs: spent(o, 'running'), cost: o.cost || o.est || 0 }), F1 = l.map(fig), top = k => Math.max(...F1.map(f => f[k])) || 1, paid = F1.some(f => f.cost)
  // Lengths are only drawn against each other, on one scale for each column.
  const pts = (v, m) => { const n = v ? Math.max(1, Math.round(v / m * 14)) : 0; return h`<i class="duo3" style="--n:${n}" aria-hidden="true"></i>` }
  return h`<nav class="duo0 ${paid ? '' : 'free'}" aria-label="The same task, ${l.length} agents">${l.map((o, i) => {
    const f = F1[i], [vc, vw] = verdict(o.verdict, o.changed.length), who = `${agent(o.plays || o.engine).name}, ${l.filter(x => plat(x).name === plat(o).name).length > 1 || !o.model ? o.call : modelName(o.model)}`
    return h`<a data-k="${o.id}" href="#/task/${o.id}/${tab}" ${o.id === t.id ? h`aria-current="true"` : ''} class="${o.state}" style="--t:${tint(o)}"><span class="duo1" data-tip="${who}" aria-label="${who}">${mark(o.plays || o.engine)}</span>
      <span class="duo2" data-tip="Changed, ${many(o.changed.length, 'file')}"><b class="num">${o.changed.length ? h`+${f.add}${f.del ? h`<em>−${f.del}</em>` : ''}` : '–'}</b>${pts(f.add + f.del, Math.max(...F1.map(x => x.add + x.del)) || 1)}</span><span class="duo2" data-tip="Time"><b class="num">${f.secs ? dur(f.secs) : '–'}</b>${pts(f.secs, top('secs'))}</span>${paid ? h`<span class="duo2" data-tip="${f.cost && !o.cost ? 'Cost, estimated' : 'Cost'}"><b class="num">${f.cost ? `${o.cost ? '' : '≈ '}${money(f.cost)}` : '–'}</b>${f.cost ? pts(f.cost, top('cost')) : h`<small>Not reported</small>`}</span>` : ''}
      <span class="duo4 ${o.state === 'review' ? vc : ''}">${o.state === 'review' ? vw : o === won ? 'Your pick' : STATE[o.state]}</span></a>`
  })}</nav>${won && won !== t && t.state !== 'discarded' ? h`<div class="banner">${icon('check')}<span style="flex:1">You merged the attempt by ${won.call} (${agent(won.plays || won.engine).name}). This one is not needed any more.</span><button class="btn danger hold" data-act="discard" data-id="${t.id}" data-hold="1">Hold to discard it</button></div>` : ''}`
}

function decide(t, f, ev, files) {
  const n = f.notes.length
  const read = files.filter(x => isSeen(f, x)).length
  const sure = ['backed', 'docs'].includes(ev.verdict)
  if (S.clash?.id === t.id) return h`<div class="decide clash" data-k="clash" role="alert"><p><b>${S.clash.files.join(', ')}</b> changed on ${t.base_branch} too. Your project was not touched.</p><button class="btn go" data-act="settle" data-id="${t.id}">Let ${t.call} settle it</button><button class="btn" data-act="noclash">Not now</button></div>`
  const bad = ev.verdict === 'failed'
  if (!files.length) return h`<div class="decide"><button class="btn go" data-act="discard" data-id="${t.id}" data-quiet="1">Close task</button><a class="btn" href="#/task/${t.id}/talk">Reply</a></div>`
  const back = bad || n, up = S.tasks[t.aside], side = up && !['merged', 'discarded'].includes(up.state)
  return h`<div class="decide dcd" data-k="decide">
    <button class="dc1 hold" data-act="discard" data-id="${t.id}" data-hold="1" data-tip="Hold to discard. The project stays as it is">Discard</button>
    <span class="dc2" data-tip="${read < files.length ? `${many(files.length - read, 'file')} not marked as read` : 'You have read every file'}"><i style="--p:${Math.round(read / files.length * 100)}%"></i>${read} of ${files.length} read</span>
    ${t.engine === 'demo' || !thinker('', t.engine) ? '' : h`<button class="dc1" data-act="second" data-id="${t.id}" ${R.second === t.id ? 'disabled' : ''}>${R.second === t.id ? 'Reviewing…' : 'Second opinion'}</button>`}
    ${back ? '' : h`<button class="dc1" data-act="back" data-id="${t.id}">Send back</button>`}
    ${side || ['open', 'merged'].includes(t.pr?.state) ? '' : h`<button class="${back ? 'dc1' : 'dc3'} ${sure ? '' : 'hold'}" data-act="merge" data-id="${t.id}" data-hold="${sure ? '' : 1}" data-tip="${sure ? `Into ${t.base_branch}` : 'No test shows that it works. Hold to merge all the same'}">${sure ? 'Merge' : 'Merge unproven'}</button>`}${prButtons(t)}
    ${back ? h`<button class="dc3" data-act="back" data-id="${t.id}" data-tip="With ${[bad && 'the failure', n && many(n, 'note')].filter(Boolean).join(' and ')}">Send back</button>` : side ? h`<button class="dc3" data-act="asideback" data-id="${t.id}" data-tip="To ${up.title}">Bring back</button>` : ''}</div>`
}
