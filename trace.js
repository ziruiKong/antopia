// Where time and money went: a waterfall for one run, live or past.
import { empty } from './void.js?v=1b6b0837d3'
import { count, dur, h, icon, many, money, now, ticks, plainly } from './core.js?v=1b6b0837d3'
import { S } from './store.js?v=1b6b0837d3'
import { flame } from './flame.js?v=1b6b0837d3'

export const T = { sel: null, only: 'all', max: 300 }

/** Union of intervals, so work done side by side is not counted twice. */
function union(list) {
  let sum = 0, end = -Infinity
  for (const [a, b] of list.sort((x, y) => x[0] - y[0])) { if (b > end) { sum += b - Math.max(a, end); end = b } }
  return sum
}

export function waterfall(spans, live, t) {
  const t1n = now()
  const S1 = s => s.t1 ?? (live ? t1n : s.t0)
  const real = spans.filter(s => s.kind !== 'user')
  if (!real.length) return empty({ k: 'trace', part: true, title: 'Nothing recorded yet', text: 'Steps appear here as the agent works.' })
  const t0 = Math.min(...spans.map(s => s.t0)), t1 = Math.max(...spans.map(S1)), len = Math.max(.5, t1 - t0)
  const iv = k => real.filter(s => s.kind === k && !s.sub).map(s => [s.t0, S1(s)])
  const waits = union(iv('wait'))
  // A tool that is waiting for permission is not working, so its wait comes first.
  const tools = union([...iv('tool'), ...iv('wait')]) - waits
  const model = union([...iv('model'), ...iv('tool'), ...iv('wait')]) - waits - tools
  const idle = Math.max(0, len - waits - tools - model), used = len - idle
  const cost = real.reduce((a, s) => a + (s.cost || 0), 0), tok = real.reduce((a, s) => a + (s.tok?.[1] || 0), 0)
  const parts = [['model', 'Thinking and writing', model], ['tool', 'Tools and commands', tools], ['wait', 'Waiting for you', waits]].filter(p => p[2] > .05)

  // Each subagent's steps sit under the step that started it.
  const kids = {}
  for (const s of spans) if (s.lane !== 'main') (kids[s.lane] ||= []).push(s)
  const rows = []
  const ids = new Set(spans.map(s => s.id))
  const walk = (list, depth) => { for (const s of list.slice().sort((a, b) => a.t0 - b.t0)) { rows.push([s, depth]); if (kids[s.id]) walk(kids[s.id], depth + 1) } }
  walk(spans.filter(s => s.lane === 'main'), 0)
  for (const l of Object.keys(kids)) if (!ids.has(l)) walk(kids[l], 1)

  // Hours in which nothing happened would squeeze every step to a line, so the axis leaves them out.
  const busy = []
  for (const [a, b] of spans.map(s => [s.t0, S1(s)]).sort((x, y) => x[0] - y[0])) { const e = busy.at(-1); if (e && a <= e[1] + 1) e[1] = Math.max(e[1], b); else busy.push([a, b]) }
  const gap = busy.length > 1 ? busy.reduce((n, [a, b]) => n + b - a, 0) * .02 : 0, full = Math.max(.5, busy.reduce((n, [a, b]) => n + b - a, 0) + gap * (busy.length - 1))
  const pos = t => { let n = 0; for (const [a, b] of busy) { if (t <= b) return n + Math.max(0, t - a); n += b - a + gap } return full }
  const slow = rows.map(([s]) => S1(s) - s.t0).sort((a, b) => b - a)[Math.min(9, rows.length - 1)] || 0
  const pass = { all: () => true, errors: s => s.ok === false, slow: s => S1(s) - s.t0 >= slow && s.kind !== 'user', you: s => s.kind === 'wait' || s.kind === 'user' }[T.only]
  const shown = rows.filter(([s]) => pass(s))
  const errors = rows.filter(([s]) => s.ok === false && s.kind === 'tool').length
  const sums = s => kids[s.id] ? kids[s.id].reduce((a, k) => a + (k.cost || 0), 0) : s.cost
  return h`${flame(spans, live, t)}${t ? h`<div class="row wrap"><h2>${dur(used)}, ${many(real.filter(s => s.kind === 'tool').length, 'step')}${errors ? `, ${many(errors, 'error')}` : ''}</h2><span class="mute">${tok ? `${count(tok)} tokens written, ${money(cost)} at list price` : ''}</span></div>` : ''}
    <div class="split" aria-hidden="true">${parts.map(p => h`<i class="c-${p[0]}" style="width:${p[2] / Math.max(.1, used) * 100}%"></i>`)}</div>
    <div class="key" style="margin-bottom:16px">${parts.map(p => h`<span><i class="sw c-${p[0]}"></i>${p[1]} <span class="num" style="color:var(--ink)">${dur(p[2])}</span></span>`)}</div>
    <div class="tr2"><div>
      <div style="margin:4px 0 12px"><div class="glide seg">${[['all', 'All steps'], ['errors', 'Errors'], ['slow', 'Slowest'], ['you', 'You']].map(([k, w]) => h`<button data-act="only" data-v="${k}" aria-pressed="${T.only === k}">${w}</button>`)}</div></div>
      <div class="wf hd"><span>Step</span><span class="row"><span>0</span><span class="push" title="Without the time in which nothing happened">${dur(full)}</span></span><span class="r">Time</span><span class="r">Cost</span></div>
      ${shown.slice(0, T.max).map(([s, d]) => {
    const a = pos(s.t0) / full * 100, w = pos(S1(s)) / full * 100 - a, c = sums(s)
    const [ic, name] = look(s)
    return h`<button class="wf" data-k="${s.id}" data-act="span" data-id="${s.id}" aria-pressed="${T.sel === s.id}"><span class="lb" style="padding-left:${d * 18}px">${icon(ic)}<span class="cut ${s.ok === false && s.kind !== 'wait' ? 'bad' : s.kind === 'wait' ? 'you' : s.kind === 'user' ? 'rev' : ''}">${ticks(name)}</span></span>
        <span class="ln"><i class="${s.kind === 'user' ? 'c-idle' : 'c-' + (s.kind === 'note' ? 'idle' : s.kind)} ${live && s.t1 == null ? 'live' : ''}" style="left:min(${a.toFixed(2)}%,calc(100% - 3px));width:${w.toFixed(2)}%;${s.ok === false && s.kind === 'tool' ? 'background:var(--bad)' : ''}${s.sub ? ';opacity:.35' : ''}"></i></span>
        <span class="num small r">${s.kind === 'user' ? '' : dur(S1(s) - s.t0)}</span><span class="num small r mute">${c ? money(c) : ''}</span></button>${T.sel === s.id ? detail(s, S1(s) - s.t0) : ''}`
  })}
      ${shown.length ? '' : h`<p class="mute" style="padding:14px 6px">None in this run.</p>`}
      ${shown.length > T.max ? h`<button class="btn" style="margin-top:10px" data-act="more">Show ${Math.min(500, shown.length - T.max)} more of ${shown.length}</button>` : ''}
    </div></div>`
}

function look(s) {
  if (s.kind === 'user') return ['right', 'You: ' + s.label]
  if (s.kind === 'wait') return [s.name === 'question' ? 'ask' : 'lock', (s.name === 'question' ? 'Asked you: ' : 'Needed permission: ') + s.label]
  if (s.kind === 'note') return [{ brief: 'study', hand: 'flow', ask: 'ask', reply: 'check' }[s.name] || 'warn', s.name === 'hand' ? `Handed over to ${s.label}` : s.label]
  if (s.kind === 'model') return ['model', plainly(s.label) || 'Thinking']
  const ic = s.sub ? 'sub' : s.name === 'Check' ? 'check' : s.cmd ? 'terminal' : /Read|Edit|Write/.test(s.name) ? 'file' : /Grep|Glob|Search/.test(s.name) ? 'search' : 'gear'
  return [ic, s.cmd ? s.label.replace(/^\s*cd\s+("[^"]*"|'[^']*'|\S+)\s*(&&|;)\s*/, '') : /^([A-Za-z]:[\\/]|\/)/.test(s.label) ? `${s.name} ${s.label.split(/[\\/]/).slice(-2).join('/')}` : `${s.name} ${s.label}`]
}

/** What a step was, opened under its row. The row already names it, so only what is not there yet comes here. */
function detail(s, secs) {
  const tok = s.tok, meta = [s.kind !== 'user' && dur(secs), s.model, s.cost && money(s.cost), s.by === 'antopia' ? 'run by the app, not the agent' : s.by === 'you' ? 'run by you' : ''].filter(Boolean)
  // The agent's copy of the project lies deep in a data folder; what counts is the path inside it.
  const near = x => typeof x === 'string' ? x.replace(/[^\s"']*[\\/]wt[\\/][0-9a-f]+[\\/]/g, '') : x
  const part = (w, text, words) => text ? h`${w ? h`<h4>${w}</h4>` : ''}<pre class="${words ? 'words' : ''}">${near(text)}</pre>` : ''
  return h`<div class="det1" data-k="d${s.id}">${meta.length ? h`<p class="mute small num">${meta.join(' · ')}</p>` : ''}
    ${s.kind === 'wait' ? h`<p>${s.t1 == null ? 'Still waiting for you.' : s.name === 'question' ? 'You answered: ' + (s.text || '').replace(/[{}"]/g, '') : s.ok ? 'You allowed it.' : 'You denied it.' + (s.text ? ' ' + s.text : '')}</p>` : part(s.kind === 'user' || s.kind === 'model' || s.kind === 'note' ? '' : 'Said', s.text || (s.kind === 'user' || s.kind === 'model' || s.kind === 'note' ? s.label : ''), true)}
    ${s.think ? h`<details style="margin-top:10px"><summary class="link small">Thinking</summary><pre class="words">${s.think}</pre></details>` : ''}
    ${part(s.sub ? 'Handed over' : 'In', s.input)}${part(s.sub ? 'Handed back' : 'Out', s.out)}
    ${tok ? h`<table class="small" style="margin-top:12px"><tr><td>New input</td><td class="r num">${count(tok[0])}</td></tr><tr><td>Read from cache</td><td class="r num">${count(tok[2])}</td></tr><tr><td>Written to cache</td><td class="r num">${count(tok[3])}</td></tr><tr><td>Output</td><td class="r num">${count(tok[1])}</td></tr></table>` : ''}</div>`
}

// ---- past sessions
/** A session by its id, wherever it is filed, with the job and the role it ran as. */
export function seek(id) {
  for (const f of S.sessions || []) {
    for (const c of f.chats) if (c.id === id) return c
    for (const j of [...f.jobs, ...f.chats.flatMap(c => c.jobs)]) for (const p of j.people) for (const r of p.runs) if (r.id === id) return { ...r, job: j.n > 1 || p.who !== r.title.slice(0, p.who.length) ? j.name : '', who: p.who }
  }
}
/** What to call it, and the opening words when a program wrote them. */
export function called(i) {
  if (!i) return ['Session', '']
  if (!i.job) return i.who ? [i.title.split(/[.\n:]/)[0].slice(0, 60), i.title] : [i.title, '']
  return [i.who.toLowerCase().startsWith(i.job.toLowerCase()) ? i.who : `${i.job}, ${i.who}`, i.title]
}
