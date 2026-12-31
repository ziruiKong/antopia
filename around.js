// What surrounds one task: where its files are, what changed, who helps, and how much room is left.
// Every number is read from this computer or reported by the platform. What nobody reports is not shown.
import { clock, day, dur, get, grew, h, icon, many, money, now, unfold } from './core.js?v=57a86d63bd'
import { S, changed, mark, plat, spent, verdict } from './store.js?v=57a86d63bd'
import { F, sort } from './files.js?v=57a86d63bd'
import { crewRow, partsOf } from './crew1.js?v=57a86d63bd'
import { context } from './ctx.js?v=57a86d63bd'

export const E = { on: localStorage.around !== '0', of: {}, at: 0, busy: false }
/** Read again while the panel is on screen. */
export function look(id) {
  if (!id || !E.on || E.busy || now() - E.at < 3 && E.of[id]) return
  E.busy = true; E.at = now()
  get('around?id=' + id).then(d => { E.of[id] = d; changed() }).catch(() => { }).finally(() => { E.busy = false })
}
setInterval(() => { if (!document.hidden && E.on && document.querySelector('.env1')) changed() }, 3000)

const bar = (ic, name, pct, tip, pace) => h`<div class="ev3" data-k="${name}" title="${tip}">${icon(ic)}<span>${name}</span><span class="ev4 ${pct >= 90 ? 'high' : ''}"><i style="width:${Math.min(100, pct)}%"></i>${pace != null ? h`<u style="left:${(pace * 100).toFixed(1)}%"></u>` : ''}</span><b class="num">${pct}%</b></div>`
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
const sec = (k, name, aside, body) => body ? h`<section data-k="${k}"><button class="evh" data-act="envfold" data-v="${k}" aria-expanded="${!folded.includes(k)}"><b>${name}</b>${icon('down')}<span class="push num">${aside}</span></button>${folded.includes(k) ? '' : body}</section>` : ''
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
  const d = E.of[t.id], sum = k => t.changed.reduce((a, x) => a + x[k], 0), over = ['merged', 'discarded'].includes(t.state), [vc, vw] = verdict(t.verdict, t.changed.length)
  const help = f.spans.filter(s => s.kind === 'tool' && ['Agent', 'Task'].includes(s.name)), live = help.filter(s => s.t1 == null).length, met = f.spans.filter(s => s.kind === 'note' && ['ask', 'reply'].includes(s.name)).length
  const id = t.plays || t.engine, lim = d?.limits?.[id], used = f.spans.findLast(s => s.kind === 'model' && s.lane === 'main' && s.tok), ctx = used && used.tok[0] + used.tok[2] + used.tok[3], ed = d && (d.editors.find(e => e.id === localStorage.editor) || d.editors[0])
  const open = S.wide['ev' + t.id] ?? help.length < 4
  const list = todo(f.spans, t.plan), did = list.filter(x => x[1] === 'completed').length, crew = partsOf(t), cost = t.cost || t.est, key = 'el' + t.id, all1 = S.wide[key], term = S.terms && ['claude', 'codex'].includes(id)
  const checks = [...new Map(f.spans.filter(s => (s.check === 'test' || s.name === 'Check') && s.cmd && !s.refused).sort((a, b) => a.t0 - b.t0).map(s => [tested(s.cmd), s])).values()].slice(-5).reverse(), use = used1(f.spans), files = t.changed, allf = S.wide['ef' + t.id]
  const past = ['running', 'waiting', 'queued'].includes(t.state)
  return h`<button type="button" class="edge" data-act="env" data-k="edge" aria-expanded="${E.on}" aria-label="${E.on ? 'Put the details away' : 'Show the details'}"><i></i></button><div class="env0" data-k="env0" ${E.on ? '' : 'inert'}><aside class="beside env1" data-k="env" aria-label="Around this task">
    ${d ? h`<section data-k="o" class="opn2"><div class="ev1"><button data-act="openin" data-id="${t.id}" data-v="${ed?.id || 'folder'}">${ed ? ed.id === 'cursor' ? mark('cursor') : h`<img src="/api/editor.svg?id=${ed.id}" alt="" width="16" height="16">` : icon('folder')}<span>${ed ? `Open in ${ed.name}` : 'Open the folder'}</span></button>${ed ? h`<label class="sel"><select data-pick="openin" data-id="${t.id}" aria-label="Open with">${d.editors.map(e => h`<option value="${e.id}" ${e === ed ? 'selected' : ''}>${e.name}</option>`)}<option value="folder">File Explorer</option>${S.terms ? h`<option value="term:shell">Terminal</option>${term ? h`<option value="term:${id}${t.session && !past ? ':on' : ''}">${id === 'claude' ? 'Claude Code' : 'Codex'} in a terminal</option>` : ''}` : ''}</select>${icon('down')}</label>` : ''}</div></section>` : ''}
    ${sec('steps', 'Plan', list.length ? `${did} of ${list.length}` : '', list.length && h`<span class="ev8" style="--p:${(did / list.length * 100).toFixed(0)}%"></span>
      ${(all1 ? list : list.slice(Math.max(0, Math.min(did - 1, list.length - 5)), Math.max(5, did + 4))).map(([w, st], i) => h`<p class="ev9 ${st}" data-k="${w + i}">${st === 'completed' ? icon('check') : st === 'in_progress' ? h`<i class="spin"></i>` : h`<i class="o1"></i>`}<span>${w}</span></p>`)}${list.length > 5 ? unfold(key, all1, list.length - 5, '') : ''}`)}
    ${sec('crew', 'Working with it', crew.length ? `${crew.filter(o => o.handed).length} of ${crew.length}` : '', crew.length && crew.map(crewRow))}
    ${sec('files', over ? `Changes in ${t.base_branch}` : 'Changes', files.length ? sum('add') + sum('del') ? grew(sum('add'), sum('del')) : files.length : '', h`${(allf ? files : files.slice(0, 7)).map(x => h`<button class="ev1 ev2" data-act="file" data-id="${t.id}" data-path="${x.path}" data-k="${x.path}" title="${x.path}">${sort(x.path)}<span class="cut">${x.path.split('/').at(-1)}</span><span class="push">${x.add + x.del ? grew(x.add, x.del) : ''}</span></button>`)}${files.length > 7 ? unfold('ef' + t.id, allf, files.length - 7, '') : ''}
      <button class="ev1 ev2" data-act="evcopy" data-v="${t.branch}" title="Copy ${t.branch}" data-k="branch">${icon(S.copied === t.branch ? 'check' : 'graph')}<span class="cut">${t.branch.replace(/^antopia\//, '')}</span></button>`)}
    ${sec('checks', 'Checks', '', checks.length && checks.map(s => h`<a class="ev1 ev2" data-k="${s.id}" href="#/task/${t.id}/run" title="${s.cmd}">${s.t1 == null ? h`<i class="spin"></i>` : h`<span class="${s.ok ? 'work' : 'bad'}">${icon(s.ok ? 'check' : 'x')}</span>`}<span class="cut">${tested(s.cmd)}</span><span class="push mute num">${dur((s.t1 ?? now()) - s.t0)}</span></a>`))}
    ${sec('use', 'Used', '', use.length && use.map(u => h`<p class="ev1 ev2" data-k="${u.k + u.n}" title="${u.n}">${icon(u.k)}<span class="cut">${u.n}</span>${u.c > 1 ? h`<span class="push mute num">${u.c}</span>` : ''}</p>`))}
    ${help.length || met ? h`<section data-k="h">${help.length ? h`<button class="ev1" data-act="wide" data-id="ev${t.id}" data-was="${open ? 1 : ''}" aria-expanded="${open}">${icon('swarm')}<span>Subagents${live ? `, ${live} running` : ''}</span><span class="push mute num">${help.length}</span>${icon('down')}</button>
        <div class="foldy" ${open ? 'data-open' : ''}><div>${open ? help.map(s => h`<a class="ev1 ev2" data-k="${s.id}" href="#/task/${t.id}/trace">${mark(id)}<span class="cut">${s.label}</span>${s.t1 == null ? h`<i class="spin"></i>` : ''}<span class="push mute num">${dur((s.t1 ?? now()) - s.t0)}</span></a>`) : ''}</div></div>` : ''}
      ${met ? h`<a class="ev1" href="#/team">${icon('chat')}<span>With other agents</span><span class="push mute num">${met}</span></a>` : ''}</section>` : ''}
    ${sec('run', 'This task', '', h`<div class="ev3 ev6">${icon('clock')}<span>At work</span><b class="num push">${dur(spent(t, 'running'))}</b></div>${cost ? h`<div class="ev3 ev6" title="${t.cost ? 'As the platform reports it' : 'Worked out from its tokens at list price'}">${icon('cost')}<span>Cost</span><b class="num push">${t.cost || cost < .01 ? '' : '≈ '}${money(cost)}</b></div>` : ''}
      ${t.passed || t.asked_you ? h`<a class="ev1" href="#/approvals" title="${t.passed || 0} stayed in its own copy and went ahead. ${t.asked_you || 0} came to you">${icon('lock')}<span>Permissions</span><b class="push num">${[t.asked_you && `${t.asked_you} asked`, t.passed && `${t.passed} passed`].filter(Boolean).join(', ')}</b></a>` : ''}${context(t, f)}`)}
    ${lim ? sec('plan', `${plat(t).name.replace(' (practice)', '')} plan`, '', h`${limit('clock', 'Session', lim.session)}${limit('trace', 'Week', lim.week)}`) : ''}
    ${d && !over ? h`<section data-k="p" class="ev10">${[['CPU', d.pc.cpu], ['Memory', d.pc.memory], ['Disk', d.pc.disk]].filter(x => x[1] != null).map(([n, v]) => h`<div data-k="${n}" title="${v}% of this computer's ${n === 'CPU' ? 'processor' : n.toLowerCase()} in use"><span>${n}</span><b class="num">${v}%</b><span class="ev4 ${v >= 90 ? 'high' : ''}"><i style="width:${v}%"></i></span></div>`)}</section>` : ''}</aside></div>`
}
