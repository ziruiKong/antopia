// One run on one page: how far it is, what it cost, and its steps in the agent's own words.
// The steps are read from the record, not from a promise: neighbouring actions of one kind are one step.
import { dur, h, icon, md, money, now, plainly } from './core.js?v=d3e30099f3'
import { F } from './files.js?v=d48bc40cea'
import { S, desk, onPage, plat, spent, verdict } from './store.js?v=7a4e8536ff'
import { E, around } from './around.js?v=12a49260c9'

const base = p => String(p).split(/[\\/]/).at(-1)
const TEAMLINE = /^[\s>*-]*(TEAM NOTE|ASK[ \t]+[^:\n]{1,40}:|HELP[ \t]+[^:\n]{1,40}:|REPLY[ \t]+[^:\n]{1,40}:|PART[ \t]+[^:\n]{1,40}:|SHOW[ \t]+[^:\n]{1,160}:|REMEMBER)[^\n]*$/gm
/** Its words without the lines meant for colleagues; those are steps of their own. */
export const ownWords = s => String(s || '').replace(TEAMLINE, '').trim()
const first = s => { const p = plainly(ownWords(s)).replace(/[`*]/g, '').replace(/^\s*(?:\d+[.)]|[-•])\s+/gm, '').split(/(?<=[.!?:])\s+|\n+/).filter(Boolean); return (/:$/.test(p[0] || '') && p[1] ? p[1].replace(/^[-•]\s*/, '') : p[0] || '').slice(0, 110) }
const KIND = { Read: 'look', Grep: 'look', Glob: 'look', Agent: 'help', Task: 'help', Edit: 'edit', MultiEdit: 'edit', Write: 'edit', Check: 'test', Bash: 'run', PowerShell: 'run', Picture: 'draw' }
const NOTE = { brief: 'brief', ask: 'team', reply: 'team', none: 'team', help: 'team', part: 'team', answer: '', show: '' }
const kindOf = s => s.kind === 'note' ? NOTE[s.name] ?? 'note' : s.kind === 'wait' || s.name === 'AskUserQuestion' ? 'you' : s.kind !== 'tool' ? '' : KIND[s.name] === 'run' && s.label.startsWith('desk ') ? 'desk' : KIND[s.name] === 'run' && /^page (see|go|act)\b/.test(s.label) ? 'page' : KIND[s.name] === 'run' && /^web (see|go|act)\b/.test(s.label) ? 'web' : KIND[s.name] === 'run' && (s.check === 'test' || /(^|[;&|]\s*)(npm (run )?test|pytest|jest|vitest|cargo test|go test)\b|-m (unittest|pytest)\b/.test(s.label)) ? 'test' : KIND[s.name] || 'other'
const uniq = l => [...new Set(l)]
function title(g) {
  const f = uniq(g.l.map(s => base(s.label))), last = g.l.at(-1)
  const dk = g.k === 'desk' && desk(last.label), live = last.t1 == null
  return { page: live ? 'Using ANTOPIA' : 'Use ANTOPIA', web: live ? 'Using the web' : 'Use the web', desk: !dk?.app ? 'Look which programs are open' : dk.verb === 'see' ? `${live ? 'Looking' : 'Look'} at ${dk.app}` : dk.verb === 'open' ? `Open ${dk.app}` : `${live ? 'Working' : 'Work'} in ${dk.app}`, look: f.length > 2 ? `Read ${f.length} files` : `Read ${f.join(' and ')}`, edit: f.length > 2 ? `Change ${f.length} files` : `Change ${f.join(' and ')}`, test: 'Run the tests', run: g.l.length > 1 ? `Run ${g.l.length} commands` : 'Run a command', help: last.label, brief: 'Read what the team knows', note: last.name === 'hand' ? `Handed to ${plat({ engine: last.label }).name}` : first(last.label), say: first(last.text),
    team: last.name === 'help' ? last.label : last.name === 'part' ? `${last.by} handed in its part` : last.name === 'reply' ? `Ask ${last.by || 'a colleague'}` : last.name === 'ask' ? `Answer ${last.by}` : 'Ask a colleague',
    you: last.name === 'show' ? 'Show you a sample' : last.name === 'parts' ? last.ok === false ? 'Do it alone' : 'Offer to share the work' : last.name === 'question' || last.name === 'AskUserQuestion' ? 'Ask you' : last.t1 == null ? 'Ask for your permission' : last.ok === false ? 'You said no' : 'You allowed it', other: last.name === 'js' ? last.label || 'Use a program' : last.name === 'Skill' ? `Used the ${base(last.label)} skill` : last.name === 'TodoWrite' ? 'Keep its list of steps' : last.name === 'WebSearch' ? 'Search the web' : last.name === 'WebFetch' ? 'Read a web page' : last.name }[g.k]
}
/** Neighbouring actions of one kind are one step. `whole` is the full record, for what helpers did. */
export function steps(t, spans, whole = spans, live = ['running', 'waiting'].includes(t.state)) {
  const out = []
  let said = null
  const drop = () => { if (said) out.push({ k: 'say', l: [said], id: said.id, said: '' }); said = null }
  for (const s of spans.filter(s => s.lane === 'main')) {
    if (s.kind === 'model') { if (first(s.text)) { drop(); said = s } continue }
    const k = kindOf(s)
    if (!k) continue
    const g = out.at(-1)
    // A question leaves the agent's call and the wait for you: one step.
    const asks = x => /^(AskUserQuestion|question)$/.test(x.name)
    if (g && g.k === 'you' && k === 'you' && !said && asks(s) && g.l.length === 1 && asks(g.l[0]) && g.l[0].kind !== s.kind) g.l.push(s)
    else if (g && g.k === k && !said && !['help', 'note', 'team', 'you', 'brief'].includes(k)) g.l.push(s)
    else { out.push({ k, l: [s], said: said ? first(said.text) : '', words: said, id: s.id }); said = null }
    if (k === 'help') out.at(-1).in = whole.filter(x => x.lane === s.id && x.kind === 'tool')
  }
  drop()
  for (const g of out) {
    g.t0 = Math.min(...g.l.map(s => s.t0)); const e = g.l.map(s => s.t1); g.t1 = e.includes(null) || e.includes(undefined) ? g.k === 'say' || g.l[0].kind === 'note' ? g.t0 : null : Math.max(...e)
    g.bad = g.l.at(-1).ok === false && g.k !== 'you' && g.k !== 'note'; g.title = title(g)
    if (g.k === 'desk') { const d = [...g.l].reverse().map(s => desk(s.label)).find(d => d?.steps.length || d?.task); if (d) { g.title = `${g.t1 == null ? 'Working' : 'Work'} in ${d.app}`; g.said = d.task || d.steps.map(s => s.v === 'type' ? `${s.on}: ${s.text}` : s.on.replace(/(.)Button$/, '$1')).join(' · ') } }
    if (g.k === 'page' || g.k === 'web') g.said = g.l.map(s => onPage(s.label)).flatMap(d => !d ? [] : d.verb === 'go' ? [d.to] : d.steps.map(s => s.text ? `${s.on}: ${s.text}` : s.on)).join(' · ') || 'Read the page'
    if (g.k === 'you' || g.k === 'team') g.said = first(g.l[0].label)
  }
  if (live && out.length) out.at(-1).on = true
  return out
}
const CODE = { look: 'read', edit: 'edit', test: 'test', run: 'shell', desk: 'window', page: 'antopia', web: 'browser', help: 'helper', team: 'team', you: 'you', other: 'tool', brief: 'notes', note: 'rule', hand: 'hand over' }
const SIGN = { look: 'search', edit: 'file', test: 'check', run: 'terminal', desk: 'eye', page: 'eye', web: 'globe' }
/** What a step did, short enough for a capsule. */
const caps = g => { const n = g.k === 'you' ? 1 : (g.in || g.l).length; return CODE[g.k] ? h`<code>${CODE[g.k]}${n > 1 ? ` ×${n}` : ''}</code>` : '' }
/** One step: how it stands, what it is, why, and behind a fold what it used. `inner` draws one use. */
export function step(t, g, inner, peek) {
  const id = 'ru' + t.id + g.id, open = S.wide[id], all = g.in || g.l, ask = g.on && t.state === 'waiting', el = (g.t1 ?? now()) - g.t0
  const whole = g.k === 'say' && ownWords(g.l[0].text).replace(/[`*]/g, '').length <= g.title.length + 1
  if (peek && g.k === 'say') return h`<li class="say said2" data-k="${g.id}"><span class="rui"></span><div class="md">${md(ownWords(g.l[0].text))}</div></li>`
  return h`<li class="${g.on ? ask ? 'ask' : 'on' : g.bad ? 'bad' : g.k === 'say' ? 'say' : 'ok'}" data-k="${g.id}"><span class="rui">${g.on ? ask ? icon('ask') : h`<i class="spin"></i>` : g.k === 'say' ? '' : icon(g.bad ? 'x' : 'check')}</span><button data-act="wide" data-id="${id}" aria-expanded="${!!open}" ${whole ? 'disabled' : ''}><span><b class="cut">${g.title}</b>${g.k === 'say' ? '' : h`<small><span class="cut">${g.said || ''}</span>${caps(g)}</small>`}</span><span class="num mute">${el >= .1 ? dur(el) : ''}</span>${whole ? h`<span class="nod"></span>` : icon('down')}</button>${peek && !open ? peek(t, g, all) : ''}
    <div class="foldy" ${open ? 'data-open' : ''}><div>${open ? inner(g, all) : ''}</div></div></li>`
}
/** What a run of steps came to, as capsules. */
export const summary = l => { const n = {}; for (const g of l) if (SIGN[g.k]) { const x = n[g.k] ||= { n: 0, bad: false }; x.n += g.k === 'edit' || g.k === 'look' ? uniq(g.l.map(s => s.label)).length : g.l.length; x.bad = g.bad } return Object.entries(n).map(([k, x]) => h`<code class="${k === 'test' ? x.bad ? 'bad' : 'work' : ''}" data-k="${k}">${{ look: `read ${x.n}`, edit: `edit ${x.n}`, test: x.bad ? 'tests fail' : 'tests pass', run: `shell ${x.n}` }[k]}</code>`) }

export function run(t, f) {
  const l = steps(t, f.spans).filter(g => g.k !== 'say'), live = ['running', 'waiting'].includes(t.state), over = t.state === 'merged', [, vw] = verdict(t.verdict, t.changed.length)
  const later = over ? [] : [...(live ? [['Finish and test', 'The app runs the check once more']] : []), ['Your review', t.state === 'review' ? vw : 'You decide what goes in'], ['Merge', `Into ${t.base_branch}`]]
  const tail = over ? [t.undone ? ['Merge undone', `Taken out of ${t.base_branch} again`] : ['Merged', `Into ${t.base_branch}`]] : [], total = l.length + later.length + tail.length, did = l.filter(g => !g.on).length + tail.length + (over ? 0 : 0)
  const cost = t.cost || t.est, calls = f.spans.filter(s => s.kind === 'tool').length, wait = spent(t, 'waiting'), tone = t.state === 'waiting' ? 'ask' : t.state === 'failed' ? 'bad' : over ? 'ok' : ''
  const stat = (a, b) => h`<div><dt>${a}</dt><dd class="num">${b}</dd></div>`
  return h`<div class="run1" data-k="run"><section class="rcap" data-k="cap"><dl class="rus">${stat('Steps', `${did} / ${total}`)}${stat('Tool calls', calls)}${stat('At work', dur(spent(t, 'running')))}${stat('Waited for you', wait >= 1 ? dur(wait) : 'Not once')}${stat('Cost', cost ? `${t.cost ? '' : '≈ '}${money(cost)}` : 'Not known yet')}</dl>
      <div class="rseg ${tone}" role="progressbar" aria-valuenow="${did}" aria-valuemax="${total}" aria-label="Steps done">${[...l.map(g => [g.on ? 'on' : g.bad ? 'bad' : 'ok', g.title, Math.sqrt(Math.max(1, (g.t1 ?? now()) - g.t0))]), ...tail.map(([w]) => ['ok', w, 1]), ...later.map(([w]) => ['', w, 1])].map(([c, w, n], i) => h`<i class="${c}" data-k="${i}" style="flex-grow:${n.toFixed(1)}" title="${w}"></i>`)}</div></section>
    <div class="ru2 ${E.on && !F.out ? '' : 'one1'}"><section class="rub"><header>${icon('tasks')}<h2>Steps</h2></header><ol>
      ${l.map(g => step(t, g, (g, all) => h`<div class="rut">${all.map(s => h`<a data-k="${s.id}" href="#/task/${t.id}/trace"><span class="cut">${s.name === 'Check' ? 'Test' : s.kind === 'note' ? '' : s.name || 'It said'} <span class="mute">${s.label || s.text}</span></span>${s.ok === false ? h`<span class="bad">Failed</span>` : ''}<span class="num mute">${s.t1 > s.t0 ? dur(s.t1 - s.t0) : ''}</span></a>`)}</div>`))}
      ${tail.map(([a, b]) => h`<li class="ok" data-k="end"><span class="rui">${icon('check')}</span><div><span><b>${a}</b><small>${b}</small></span></div></li>`)}
      ${later.map(([a, b], i) => { const mine = t.state === 'review' && a === 'Your review'; return h`<li class="${mine ? 'ask' : 'nxt1'}" data-k="n${a}"><span class="rui num">${mine ? icon('you') : ''}</span><div><span><b>${a}</b><small class="cut">${b}</small></span>${mine ? h`<a class="btn small" href="#/task/${t.id}/review">Review</a>` : ''}</div></li>` })}</ol></section>
      ${around(t, f)}</div></div>`
}
