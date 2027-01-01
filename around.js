// What surrounds one task: where its files are, what changed, who helps, and how much room is left.
// Every number is read from this computer or reported by the platform. What nobody reports is not shown.
import { day, dur, get, grew, h, icon, money, now, unfold } from './core.js?v=d3e30099f3'
import { S, STATE, changed, mark, plat, spent } from './store.js?v=7a4e8536ff'
import { F, sort } from './files.js?v=4f69d4cc13'
import { asidesOf, crewRow, partsOf } from './crew1.js?v=6622f7853e'
import { MAC } from './keys.js?v=123a7032a5'
import { context } from './ctx.js?v=eefcf4916d'
import { prPanel } from './pr.js?v=f002e9879d'
import { W2, watching } from './surf.js?v=1270a5b4d8'
import { trackerIssue } from './trackers.js?v=717d75a3be'
import { machineLabel } from './machines.js?v=07527b0ca0'

// `mine`: whether you want it at all; `tight`: there is no room beside the words (sides.js); `held`: the window's width when you opened it all the same.
export const E = { mine: localStorage.around !== '0', tight: false, held: 0, get on() { return this.mine && (!this.tight || !!this.held) }, of: {}, at: 0, busy: false }
/** Read again while the panel is on screen. */
export function look(id) {
  if (!id || !E.on || E.busy || now() - E.at < 3 && E.of[id]) return
  E.busy = true; E.at = now()
  get('around?id=' + id).then(d => { E.of[id] = d; changed() }).catch(() => { }).finally(() => { E.busy = false })
}
setInterval(() => { if (!document.hidden && E.on && document.querySelector('.env1')) changed() }, 3000)

const bar = (ic, name, pct, tip, pace) => h`<div class="sb-row sb-quiet" data-k="${name}" title="${tip}">${icon(ic)}<span>${name}</span><span class="sb-meter ${pct >= 90 ? 'sb-high' : ''}"><i style="width:${Math.min(100, pct)}%"></i>${pace != null ? h`<u style="left:${(pace * 100).toFixed(1)}%"></u>` : ''}</span><b class="sb-end num">${pct}%</b></div>`
/** The small mark on the bar is where even use would be by now. */
const limit = (ic, name, w) => w ? bar(ic, name, w.used, `${w.used}% used${w.reset ? `, starts again ${day(w.reset)}` : ''}`, w.reset && w.mins ? Math.max(0, Math.min(1, 1 - (w.reset - now()) / (w.mins * 60))) : null) : ''

/** The list of steps the agent keeps for itself, as it last wrote it. */
export function todo(spans, plan) {
  if (plan?.length) return plan
  const last = spans.findLast(s => s.kind === 'tool' && s.name === 'TodoWrite' && s.lane === 'main')
  if (last) try { const d = JSON.parse(last.input); return (d.todos || d).map(x => [x.content || x.subject || '', x.status]) } catch { /* cut short in the record */ }
  const m = new Map()
  for (const s of spans.filter(s => s.kind === 'tool' && s.lane === 'main' && /^Task(Create|Update)$/.test(s.name))) try { const d = JSON.parse(s.input); s.name === 'TaskCreate' ? m.set(String(m.size + 1), [d.subject || d.description || '', 'pending']) : m.has(String(d.taskId)) && d.status && (m.get(String(d.taskId))[1] = d.status) } catch { /* the same */ }
  return [...m.values()].filter(x => x[1] !== 'deleted')
}
let folded = []
try { folded = JSON.parse(localStorage.envfold || '[]') } catch { }
export const envfold = k => { folded = folded.includes(k) ? folded.filter(x => x !== k) : [...folded, k]; localStorage.envfold = JSON.stringify(folded); changed() }
/** The test in a command that does more, as you would say it. */
const tested = cmd => { const l = cmd.split(/\n|;|&&|\|/).map(x => x.trim()).filter(Boolean); return (l.find(x => /\btest|pytest|unittest|vitest|\bcheck\b/i.test(x) && !/^(Get-|cat |type |echo |ls |rg |cd |[$'"@#])/i.test(x)) || l.find(x => /\btest|pytest|unittest/i.test(x)) || l[0] || '').replace(/^&\s*/, '').replace(/^(['"]?)[^'"]*?[\\/](?=[\w.-]+(\.exe)?\1(\s|$))/, '$1').replace(/^['"]?([\w.-]+?)(\.exe)?['"]?(?=\s|$)/, '$1').replace(/\s*\d?>\S*.*$/, '') }
/** One part of the side bar under its name. A press on the name folds it, and it stays so. */
const sbHeading = (k, name, aside) => h`<button class="sb-heading" data-k="heading-${k}" data-act="envfold" data-v="${k}" aria-expanded="${!folded.includes(k)}"><b class="cut">${name}</b>${icon('down')}${aside ? h`<span class="sb-end num">${aside}</span>` : ''}</button>`
const sec = (k, name, aside, body, cls = '') => body ? h`<section class="${cls}" data-k="${k}">${sbHeading(k, name, aside)}${folded.includes(k) ? '' : body}</section>` : ''

/** Equal time slices, counting each work span that overlaps a slice. */
function sbTimeline(spans) {
  const steps = spans.filter(s => (s.kind === 'tool' || s.kind === 'model') && Number.isFinite(s.t0))
  if (steps.length < 4) return ''
  const timed = [...steps, ...spans.filter(s => s.kind === 'wait' && Number.isFinite(s.t0))]
  const time = now(), endOf = s => Math.max(s.t0, s.t1 ?? time)
  const from = timed.reduce((a, s) => Math.min(a, s.t0), Infinity)
  const to = timed.reduce((a, s) => Math.max(a, endOf(s)), from)
  const slices = to > from ? 32 : 1, width = (to - from) / slices
  const bins = Array.from({ length: slices }, (_, i) => {
    const start = from + i * width, end = from + (i + 1) * width
    let count = 0, bad = false, wait = false
    for (const s of timed) {
      if (s.t0 >= end && i < slices - 1 || endOf(s) <= start && s.t0 < start) continue
      if (s.kind === 'wait') wait = true
      else { count++; bad ||= s.ok === false }
    }
    return { count, bad, wait }
  })
  const max = Math.max(...bins.map(b => b.count))
  return h`<div class="sb-timeline" data-k="timeline" role="img" aria-label="${steps.length} steps over ${dur(to - from)}${bins.some(b => b.bad) ? ', including failures' : ''}${bins.some(b => b.wait) ? ', including time waiting for you' : ''}">${bins.map(({ count, bad, wait }, i) => h`<i data-k="${i}" class="${count ? '' : 'sb-idle'} ${bad ? 'sb-failed' : ''} ${wait ? 'sb-wait' : ''}" style="--tick:${2 + Math.round(count / max * 10)}px" title="${dur(i * width)} · ${count} ${count === 1 ? 'step' : 'steps'}${bad ? ' · Failed' : ''}${wait ? ' · Waiting for you' : ''}"></i>`)}</div>`
}
/** Skills, apps and pages of the web it worked with, each once with how often. */
function used1(spans) {
  const m = new Map(), add = (k, n) => { if (!n) return; const x = m.get(k + n) || { k, n, c: 0 }; x.c++; m.set(k + n, x) }
  for (const s of spans) {
    if (s.kind !== 'tool') continue
    const app = /^mcp__(.+?)__/.exec(s.name)
    if (s.name === 'Skill') add('skill', s.label.split(/[\\/:]/).at(-1))
    else if (s.name === 'WebSearch') add('search', s.label)
    else if (s.name === 'WebFetch') { let u = s.label; try { u = new URL(u).hostname.replace(/^www\./, '') } catch { } add('globe', u) }
    else if (app) add('plug', app[1].replace(/^claude_ai_|^plugin_/, '').replaceAll('_', ' '))
  }
  return [...m.values()].slice(-6)
}
export function around(t, f) {
  if (F.out) return ''
  const d = E.of[t.id], over = ['merged', 'discarded'].includes(t.state)
  const help = f.spans.filter(s => s.kind === 'tool' && ['Agent', 'Task'].includes(s.name)), live = help.filter(s => s.t1 == null).length, met = f.spans.filter(s => s.kind === 'note' && ['ask', 'reply'].includes(s.name)).length
  const id = t.plays || t.engine, lim = d?.limits?.[id], ed = d && (d.editors.find(e => e.id === localStorage.editor) || d.editors[0])
  const open = S.wide['ev' + t.id] ?? help.length < 4
  const list = todo(f.spans, t.plan), did = list.filter(x => x[1] === 'completed').length, crew = partsOf(t), cost = t.cost || t.est, key = 'el' + t.id, all1 = S.wide[key], term = S.terms && !t.host && ['claude', 'codex'].includes(id)
  const checks = [...new Map(f.spans.filter(s => (s.check === 'test' || s.name === 'Check') && s.cmd && !s.refused).sort((a, b) => a.t0 - b.t0).map(s => [tested(s.cmd), s])).values()].slice(-5).reverse(), use = used1(f.spans), files = t.changed, allf = S.wide['ef' + t.id]
  const past = ['running', 'waiting', 'queued'].includes(t.state)
  const sideChats = S.terms && !t.lead && t.state !== 'queued'
  const asides = sideChats ? asidesOf(t) : []
  const stateTone = { running: 'work', waiting: 'you', failed: 'bad', review: 'rev' }[t.state] || ''
  const added = files.reduce((a, x) => a + x.add, 0), removed = files.reduce((a, x) => a + x.del, 0)
  const scale = files.reduce((a, x) => Math.max(a, x.add + x.del), 1)
  const diffWidth = files.reduce((a, x) => Math.max(a, String(x.add).length + 1 + (x.del ? String(x.del).length + 3 : 0)), 0)
  const planStart = all1 ? 0 : Math.max(0, Math.min(did - 1, list.length - 5))
  const pc = d?.pc && !over ? [['CPU', d.pc.cpu], ['Memory', d.pc.memory], ['Disk', d.pc.disk]].filter(([, v]) => v != null) : []

  const web1 = watching(t.id)
  if (web1 && W2.wide === t.id) return ''        // it has a column of its own
  return h`<button type="button" class="edge" data-act="env" data-k="edge" aria-expanded="${E.on}" aria-label="${E.on ? 'Put the details away' : 'Show the details'}"><i></i></button><div class="env0" data-k="env0" ${E.on ? '' : 'inert'}><aside class="beside env1" data-k="env" aria-label="Around this task">
    <div class="sb-scroll" data-k="content">
      ${t.host ? h`<section class="mach-aside" data-k="machine">${machineLabel(t)}</section>` : ''}
      ${web1 ? h`<section data-k="web">${web1}</section>` : ''}
      ${sec('run', 'This task', h`<span class="${stateTone}">${STATE[t.state]}</span>`, h`<div class="sb-stats">
        <div class="sb-stat" data-k="time"><b class="num cut">${dur(spent(t, 'running'))}</b><span>At work</span></div>
        ${cost ? h`<div class="sb-stat" data-k="cost" title="${t.cost ? 'As the platform reports it' : 'Worked out from its tokens at list price'}"><b class="num cut">${t.cost || cost < .01 ? '' : '≈ '}${money(cost)}</b><span>Cost</span></div>` : ''}
        ${context(t, f)}
        ${sbTimeline(f.spans)}
      </div>`, 'sb-summary')}
      ${prPanel(t)}
      ${crew.length || sideChats ? h`<section data-k="people">
        <div class="sb-heading-row">
          ${crew.length ? sbHeading('crew', 'Parts', `${crew.filter(o => o.handed).length} of ${crew.length}`) : ''}
          ${asides.length ? sbHeading('asides', 'Side chats', asides.length) : sideChats && !crew.length ? h`<b>Side chats</b>` : ''}
          ${sideChats ? h`<button class="sb-action" data-act="asidenew" data-id="${t.id}" aria-label="New side chat" title="New side chat">${icon('plus')}</button>` : ''}
        </div>
        <div class="sb-people">
          ${crew.length && !folded.includes('crew') ? h`<div data-k="crew">${crew.map(o => crewRow(o))}</div>` : ''}
          ${asides.length && !folded.includes('asides') ? h`<div data-k="asides">${asides.map(o => crewRow(o, true))}</div>` : ''}
        </div>
      </section>` : ''}
      ${help.length || met ? h`<section data-k="h">${help.length ? h`<button class="sb-row sb-quiet" data-act="wide" data-id="ev${t.id}" data-was="${open ? 1 : ''}" aria-expanded="${open}">${icon('swarm')}<span class="cut">Subagents${live ? `, ${live} running` : ''}</span><span class="sb-chevron">${icon('down')}</span><span class="sb-end num">${help.length}</span></button>
          <div class="foldy" ${open ? 'data-open' : ''}><div>${open ? help.map(s => h`<a class="sb-row" data-k="${s.id}" href="#/task/${t.id}/trace">${mark(id)}<span class="cut">${s.label}</span>${s.t1 == null ? h`<i class="spin"></i>` : ''}<span class="sb-end num">${dur((s.t1 ?? now()) - s.t0)}</span></a>`) : ''}</div></div>` : ''}
        ${met ? h`<a class="sb-row sb-quiet" href="#/team">${icon('chat')}<span class="cut">With other agents</span><span class="sb-end num">${met}</span></a>` : ''}</section>` : ''}
      ${sec('files', over && t.base_branch ? `Changes in ${t.base_branch}` : 'Changes', files.length ? added + removed ? grew(added, removed) : files.length : '', (files.length || t.branch) && h`
        <div data-k="file-list" style="--diff-numbers:${diffWidth}ch">${(allf ? files : files.slice(0, 7)).map(x => h`<button class="sb-row" data-act="file" data-id="${t.id}" data-path="${x.path}" data-k="${x.path}" title="${x.path}">${sort(x.path)}<span class="cut">${x.path.split('/').at(-1)}</span>
          ${x.add + x.del ? h`<span class="sb-diff" aria-hidden="true"><i style="width:${x.add / scale * 100}%"></i><i style="width:${x.del / scale * 100}%"></i></span><span class="sb-end num">${grew(x.add, x.del)}</span>` : ''}
        </button>`)}</div>
        ${files.length > 7 ? unfold('ef' + t.id, allf, files.length - 7, '') : ''}
        ${t.branch ? h`<button class="sb-row sb-quiet sb-branch" data-act="evcopy" data-v="${t.branch}" title="Copy ${t.branch}" data-k="branch">${icon('graph')}<span class="cut">${t.branch.replace(/^antopia\//, '')}</span><span class="sb-end sb-copy" data-copied="${S.copied === t.branch}">${icon(S.copied === t.branch ? 'check' : 'copy')}</span></button>` : ''}`)}
      ${sec('checks', 'Checks', '', checks.length && checks.map(s => h`<a class="sb-row" data-k="${s.id}" href="#/task/${t.id}/run" title="${s.cmd}">${s.t1 == null ? h`<span role="img" aria-label="Running"><i class="spin"></i></span>` : h`<span class="${s.ok ? 'work' : 'bad'}" role="img" aria-label="${s.ok ? 'Passed' : 'Failed'}">${icon(s.ok ? 'check' : 'x')}</span>`}<code class="cut sb-command">${tested(s.cmd)}</code><span class="sb-end num">${dur((s.t1 ?? now()) - s.t0)}</span></a>`))}
      ${sec('steps', 'Plan', list.length ? `${did} of ${list.length}` : '', list.length && h`<span class="sb-meter sb-plan"><i style="width:${did / list.length * 100}%"></i></span>
        ${(all1 ? list : list.slice(planStart, Math.max(5, did + 4))).map(([w, st], i) => h`<p class="sb-row ${st === 'completed' ? 'sb-quiet' : ''}" data-k="${w + (planStart + i)}" title="${w}">${st === 'completed' ? h`<span class="work">${icon('check')}</span>` : st === 'in_progress' ? h`<i class="spin"></i>` : h`<i class="sb-pending"></i>`}<span class="cut">${w}</span></p>`)}${list.length > 5 ? unfold(key, all1, list.length - 5, '') : ''}`)}
      ${t.issue ? sec('issue', 'Issue', '', trackerIssue(t)) : ''}
      ${use.length || t.passed || t.asked_you || lim?.session || lim?.week || d ? h`<div class="sb-tail" data-k="resources">
        ${sec('use', 'Used', '', use.length && use.map(u => h`<p class="sb-row sb-quiet" data-k="${u.k + u.n}" title="${u.n}">${icon(u.k)}<span class="cut">${u.n}</span>${u.c > 1 ? h`<span class="sb-end num">${u.c}</span>` : ''}</p>`))}
        ${t.passed || t.asked_you ? h`<a class="sb-row sb-quiet" data-k="permissions" href="#/approvals" title="${t.passed || 0} stayed in its own copy and went ahead. ${t.asked_you || 0} came to you">${icon('lock')}<span class="cut">Permissions</span><b class="sb-end num">${[t.asked_you && `${t.asked_you} asked`, t.passed && `${t.passed} passed`].filter(Boolean).join(', ')}</b></a>` : ''}
        ${lim?.session || lim?.week ? sec('plan', `${plat(t).name.replace(' (practice)', '')} plan`, '', h`${limit('clock', 'Session', lim.session)}${limit('trace', 'Week', lim.week)}`) : ''}
        ${d ? h`<section data-k="o" class="sb-editor"><button class="sb-row sb-quiet" data-act="openin" data-id="${t.id}" data-v="${ed?.id || 'folder'}">${ed ? ed.id === 'cursor' ? mark('cursor') : h`<img src="/api/editor.svg?id=${ed.id}" alt="" width="16" height="16">` : icon('folder')}<span class="cut">${ed ? `Open in ${ed.name}` : 'Open the folder'}</span></button>${ed ? h`<label class="sel sb-action"><select data-pick="openin" data-id="${t.id}" aria-label="Open with">${d.editors.map(e => h`<option data-k="${e.id}" value="${e.id}" ${e === ed ? 'selected' : ''}>${e.name}</option>`)}<option value="folder">${S.linux ? 'File manager' : MAC ? 'Finder' : 'File Explorer'}</option>${S.terms ? h`<option value="term:shell">Terminal</option>${term ? h`<option value="term:${id}${t.session && !past ? ':on' : ''}">${id === 'claude' ? 'Claude Code' : 'Codex'} in a terminal</option>` : ''}` : ''}</select>${icon('down')}</label>` : ''}</section>` : ''}
      </div>` : ''}
    </div>
    ${pc.length ? h`<section data-k="p" class="sb-computer">${pc.map(([n, v]) => h`<div data-k="${n}" title="${v}% of this computer's ${n === 'CPU' ? 'processor' : n.toLowerCase()} in use"><span>${n}</span><b class="num">${v}%</b><span class="sb-meter ${v >= 90 ? 'sb-high' : ''}"><i style="width:${v}%"></i></span></div>`)}</section>` : ''}
  </aside></div>`
}
