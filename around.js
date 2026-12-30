// What surrounds one task: where its files are, what changed, who helps, and how much room is left.
// Every number is read from this computer or reported by the platform. What nobody reports is not shown.
import { clock, day, dur, get, grew, h, icon, many, money, now, unfold } from './core.js'
import { S, changed, mark, plat, spent, verdict } from './store.js'
import { F, sort } from './files.js'
import { crewRow, partsOf } from './crew1.js'
import { context } from './ctx.js'

export const E = { on: localStorage.around !== '0', of: {}, at: 0, busy: false }
/** Read again while the panel is on screen. */
export function look(id) {
  if (!id || !E.on || E.busy || now() - E.at < 3 && E.of[id]) return
  E.busy = true; E.at = now()
  get('around?id=' + id).then(d => { E.of[id] = d; changed() }).catch(() => { }).finally(() => { E.busy = false })
}
setInterval(() => { if (!document.hidden && document.querySelector('.env1')) changed() }, 3000)

const bar = (ic, name, pct, tip, pace) => h`<div class="ev3" data-k="${name}" title="${tip}">${icon(ic)}<span>${name}</span><span class="ev4 ${pct >= 90 ? 'high' : ''}"><i style="width:${Math.min(100, pct)}%"></i>${pace != null ? h`<u style="left:${(pace * 100).toFixed(1)}%"></u>` : ''}</span><b class="num">${pct}%</b></div>`
/** The small mark on the bar is where even use would be by now. */
const limit = (ic, name, w) => w ? bar(ic, name, w.used, `${w.used}% used${w.reset ? `, starts again ${day(w.reset)}` : ''}`, w.reset && w.mins ? Math.max(0, Math.min(1, 1 - (w.reset - now()) / (w.mins * 60))) : null) : ''

/** The list of steps the agent keeps for itself, as it last wrote it. */
function todo(spans) {
  const last = spans.findLast(s => s.kind === 'tool' && s.name === 'TodoWrite' && s.lane === 'main')
  if (last) try { const d = JSON.parse(last.input); return (d.todos || d).map(x => [x.content || x.subject || '', x.status]) } catch { /* cut short in the record */ }
  const m = new Map()
  for (const s of spans.filter(s => s.kind === 'tool' && s.lane === 'main' && /^Task(Create|Update)$/.test(s.name))) try { const d = JSON.parse(s.input); s.name === 'TaskCreate' ? m.set(String(m.size + 1), [d.subject || d.description || '', 'pending']) : m.has(String(d.taskId)) && d.status && (m.get(String(d.taskId))[1] = d.status) } catch { /* the same */ }
  return [...m.values()].filter(x => x[1] !== 'deleted')
}
export function around(t, f) {
  if (F.out) return ''
  if (!E.on) return h`<button type="button" class="env2" data-act="env" data-k="env2" aria-label="Show the details" title="Show the details">${icon('slim1')}</button>`
  const fold = h`<button type="button" class="env3" data-act="env" aria-label="Put the details away" title="Put away">${icon('fold1')}</button>`
  const d = E.of[t.id], sum = k => t.changed.reduce((a, x) => a + x[k], 0), over = ['merged', 'discarded'].includes(t.state), [vc, vw] = verdict(t.verdict, t.changed.length)
  const help = f.spans.filter(s => s.kind === 'tool' && ['Agent', 'Task'].includes(s.name)), live = help.filter(s => s.t1 == null).length, met = f.spans.filter(s => s.kind === 'note' && ['ask', 'reply'].includes(s.name)).length
  const id = t.plays || t.engine, lim = d?.limits?.[id], used = f.spans.findLast(s => s.kind === 'model' && s.lane === 'main' && s.tok), ctx = used && used.tok[0] + used.tok[2] + used.tok[3], ed = d && (d.editors.find(e => e.id === localStorage.editor) || d.editors[0])
  const open = S.wide['ev' + t.id] ?? help.length < 4
  const list = todo(f.spans), did = list.filter(x => x[1] === 'completed').length, crew = partsOf(t), cost = t.cost || t.est, made = t.changed.filter(x => /\.(png|jpe?g|svg|xlsx|csv|ipynb|pdf|docx|pptx|md|html?)$/i.test(x.path)).slice(0, 6), key = 'el' + t.id, all1 = S.wide[key]
  return h`<aside class="beside env1" data-k="env" aria-label="Around this task">
    ${d ? h`<section data-k="o" class="opn2"><div class="ev1"><button data-act="openin" data-id="${t.id}" data-v="${ed?.id || 'folder'}">${ed ? ed.id === 'cursor' ? mark('cursor') : h`<img src="/api/editor.svg?id=${ed.id}" alt="" width="16" height="16">` : icon('folder')}<span>${ed ? `Open in ${ed.name}` : 'Open the folder'}</span></button>${ed ? h`<label class="sel"><select data-pick="openin" data-id="${t.id}" aria-label="Open with">${d.editors.map(e => h`<option value="${e.id}" ${e === ed ? 'selected' : ''}>${e.name}</option>`)}<option value="folder">File Explorer</option></select>${icon('down')}</label>` : ''}</div>${fold}</section>` : h`<section data-k="o" class="opn2"><div class="ev1"></div>${fold}</section>`}
    <section data-k="g">
      <button class="ev1" data-act="evcopy" data-v="${t.branch}" title="Copy the branch name">${icon(S.copied === t.branch ? 'check' : 'graph')}<span class="cut">${t.branch}</span></button>
      <a class="ev1" href="#/task/${t.id}/review">${icon('file')}<span>Changes <span class="mute">${over ? 'in' : 'vs'} ${t.base_branch}</span></span><span class="push">${!t.changed.length ? h`<span class="mute">None</span>` : sum('add') + sum('del') ? grew(sum('add'), sum('del')) : many(t.changed.length, 'file')}</span></a>
      ${t.changed.length && t.verdict ? h`<a class="ev1" href="#/task/${t.id}/review">${h`<span class="${vc}">${icon(vc === 'work' ? 'check' : vc === 'mute' ? 'file' : 'warn')}</span>`}<span class="cut">${vw}</span></a>` : ''}</section>
    ${list.length ? h`<section data-k="s"><p class="ev5 ev7">${icon('tasks')}<span>Steps</span><span class="push num">${did} of ${list.length}</span></p><span class="ev8" style="--p:${(did / list.length * 100).toFixed(0)}%"></span>
      ${(all1 ? list : list.slice(Math.max(0, Math.min(did - 1, list.length - 5)), Math.max(5, did + 4))).map(([w, st], i) => h`<p class="ev9 ${st}" data-k="${w + i}">${st === 'completed' ? icon('check') : st === 'in_progress' ? h`<i class="spin"></i>` : h`<i class="o1"></i>`}<span>${w}</span></p>`)}${list.length > 5 ? h`${unfold(key, all1, list.length - 5, '')}` : ''}</section>` : ''}
    ${crew.length ? h`<section data-k="c"><p class="ev5 ev7">${icon('swarm')}<span>Working with it</span><span class="push num">${crew.filter(o => o.handed).length} of ${crew.length}</span></p>${crew.map(crewRow)}</section>` : ''}
    ${made.length ? h`<section data-k="m">${made.map(x => h`<button class="ev1 ev2" data-act="file" data-id="${t.id}" data-path="${x.path}" data-k="${x.path}" title="${x.path}">${sort(x.path)}<span class="cut">${x.path.split('/').at(-1)}</span></button>`)}</section>` : ''}
    ${help.length || met ? h`<section data-k="h">${help.length ? h`<button class="ev1" data-act="wide" data-id="ev${t.id}" data-was="${open ? 1 : ''}" aria-expanded="${open}">${icon('swarm')}<span>Subagents${live ? `, ${live} running` : ''}</span><span class="push mute num">${help.length}</span>${icon('down')}</button>
        <div class="foldy" ${open ? 'data-open' : ''}><div>${open ? help.map(s => h`<a class="ev1 ev2" data-k="${s.id}" href="#/task/${t.id}/trace">${mark(id)}<span class="cut">${s.label}</span>${s.t1 == null ? h`<i class="spin"></i>` : ''}<span class="push mute num">${dur((s.t1 ?? now()) - s.t0)}</span></a>`) : ''}</div></div>` : ''}
      ${met ? h`<a class="ev1" href="#/team">${icon('chat')}<span>With other agents</span><span class="push mute num">${met}</span>${icon('right')}</a>` : ''}</section>` : ''}
    <section data-k="u"><div class="ev3 ev6">${icon('clock')}<span>At work</span><b class="num push">${dur(spent(t, 'running'))}</b></div>${cost ? h`<div class="ev3 ev6" title="${t.cost ? 'As the platform reports it' : 'Worked out from its tokens at list price'}">${icon('cost')}<span>Cost</span><b class="num push">${t.cost || cost < .01 ? '' : '≈ '}${money(cost)}</b></div>` : ''}
      ${t.passed || t.asked_you ? h`<a class="ev1" href="#/approvals" title="${t.passed || 0} stayed in its own copy and went ahead. ${t.asked_you || 0} came to you">${icon('lock')}<span>Permissions</span><span class="push mute num">${t.asked_you ? `${t.asked_you} asked, ` : ''}${t.passed || 0} passed</span></a>` : ''}</section>
    ${lim || ctx ? h`<section data-k="l">${lim ? h`<p class="ev5">${mark(id)}${plat(t).name.replace(' (practice)', '')} account</p>${limit('clock', 'Session', lim.session)}${limit('trace', 'Weekly', lim.week)}` : ''}${context(t, f)}</section>` : ''}
    ${d && !over ? h`<section data-k="p" class="ev10">${[['CPU', d.pc.cpu], ['Memory', d.pc.memory], ['Disk', d.pc.disk]].filter(x => x[1] != null).map(([n, v]) => h`<div data-k="${n}" title="${v}% of this computer's ${n === 'CPU' ? 'processor' : n.toLowerCase()} in use"><span>${n}</span><b class="num">${v}%</b><span class="ev4 ${v >= 90 ? 'high' : ''}"><i style="width:${v}%"></i></span></div>`)}</section>` : ''}</aside>`
}
