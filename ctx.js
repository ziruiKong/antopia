// What fills an agent's context: the part of the conversation it reads again at every step.
// The size at each step is what the platform reported. What lies between two steps is shared out
// between the things that were added there, by their length.
import { h, icon, many, now } from './core.js'
import { S, plat } from './store.js'

const WORD = { base: 'Instructions and task', you: 'Messages', model: 'Its own words', read: 'Read and searched', edit: 'Edits', run: 'Commands', sum: 'Summary' }
const READS = /^(Read|Grep|Glob|LS|WebFetch|WebSearch|NotebookRead)$/, EDITS = /^(Edit|Write|MultiEdit|NotebookEdit)$/
const size = n => n < 1000 ? String(n) : n < 1e6 ? (n / 1000).toFixed(n < 1e5 ? 1 : 0) + 'K' : (n / 1e6).toFixed(n % 1e6 ? 1 : 0) + 'M'
const what = s => s.kind !== 'tool' ? 'you' : READS.test(s.name) ? 'read' : EDITS.test(s.name) ? 'edit' : 'run'
const reads = k => k[0] + k[2] + (k[3] || 0)

/** The pieces in the context now, oldest first: { k, label, n, id }. */
export function pieces(spans) {
  const l = spans.filter(s => s.lane === 'main' || s.kind === 'user' || s.kind === 'note'), calls = l.filter(s => s.kind === 'model' && s.tok && reads(s.tok))
  let out = [], packed = 0, made = null
  calls.forEach((c, i) => {
    const at = l.indexOf(c), size = reads(c.tok), before = calls[i - 1]
    if (!before) out = [{ k: 'base', label: 'Instructions, tools and your task', n: size, id: c.id }]
    else {
      const from = l.indexOf(before), had = out.reduce((a, x) => a + x.n, 0), grown = size - had, new1 = l.slice(from + 1, at).filter(s => s.kind === 'tool' || s.kind === 'user' || s.kind === 'note' && s.name === 'brief')
      if (size < had * .6 || l.slice(from, at).some(s => s.name === 'compact')) { packed += out.length; out = [{ k: 'sum', label: `Summary of ${many(packed, 'earlier step')}`, n: size, id: c.id }] }
      else if (grown > 0 && new1.length) {
        const long = s => 40 + (s.kind === 'tool' ? (s.out || '').length : (s.text || s.label || '').length), all = new1.reduce((a, s) => a + long(s), 0)
        for (const s of new1) out.push({ k: what(s), label: s.label || s.name || s.text || '', n: Math.round(grown * long(s) / all), id: s.id })
      } else if (grown > 0) out.at(-1).n += grown
      else { let less = -grown; for (const x of [...out].reverse().filter(x => x.k === 'model')) { const cut = Math.min(x.n, less); x.n -= cut; less -= cut } if (less) out[0].n = Math.max(0, out[0].n - less) }
    }
    if (c.tok[1]) out.push({ k: 'model', label: c.label || 'Thought it over', n: c.tok[1], id: c.id })
  })
  made = l.findLast(s => s.kind === 'note' && s.name === 'compact' && s.ok !== false)
  const fresh = made && l.indexOf(made) > l.indexOf(calls.at(-1))      // made room, and nothing was said since
  return { l: out.filter(x => x.n > 0), fresh, last: calls.at(-1) }
}

/** The block in the side panel: one line, and all that is in it on a press. */
export function context(t, f) {
  const { l, fresh } = pieces(f.spans)
  if (!l.length) return ''
  const sum = l.reduce((a, x) => a + x.n, 0), full = t.window, part = full ? sum / full : 0, key = 'cx' + t.id, open = S.wide[key], all = S.wide[key + 'a'], over = ['merged', 'discarded'].includes(t.state)
  const kinds = Object.keys(WORD).map(k => [k, l.filter(x => x.k === k).reduce((a, x) => a + x.n, 0)]).filter(x => x[1]), big = [...l].filter(x => x.k !== 'base').sort((a, b) => b.n - a.n), can = ['claude', 'deepseek', 'codex', 'demo'].includes(t.engine) && !over
  const idle = ['review', 'stopped', 'failed'].includes(t.state), pct = part < .01 ? '<1' : Math.round(part * 100)
  return h`<div class="cx1" data-k="cx"><button class="ev3" data-act="wide" data-id="${key}" data-was="" aria-expanded="${!!open}" title="${full ? `${sum.toLocaleString('en')} of ${full.toLocaleString('en')} tokens` : `${sum.toLocaleString('en')} tokens. ${plat(t).name} doesn't say how many fit`}">${icon('model')}<span>Context</span>
      <span class="ev4 cx2">${t.compacting ? h`<i class="cx7"></i>` : kinds.map(([k, n]) => h`<i class="cx-${k}" data-k="${k}" style="width:${(n / (open || !full ? sum : full) * 100).toFixed(2)}%"></i>`)}</span><b class="num">${fresh ? '' : full ? pct + '%' : size(sum)}</b></button>
    <div class="foldy" ${open ? 'data-open' : ''}><div>${!open ? '' : h`<div class="cx3">${full ? h`<p class="cx4"><b class="num">${size(sum)}</b><span class="mute num">of ${size(full)}</span><span class="push mute num">${size(Math.max(0, full - sum))} left</span></p>` : ''}
      ${fresh ? h`<p class="mute small">Room was made. The new size shows with its next message.</p>` : ''}
      <ul>${kinds.map(([k, n]) => h`<li data-k="${k}"><i class="cx-${k}"></i><span>${WORD[k]}</span><b class="num">${size(n)}</b></li>`)}</ul>
      ${big.length > 1 ? h`<p class="cx5 mute">What takes the most</p><ul>${big.slice(0, all ? 40 : 4).map(x => h`<li data-k="${x.id + x.k}"><i class="cx-${x.k}"></i><a class="cut" href="#/task/${t.id}/trace" title="${x.label}">${x.label}</a><b class="num">${size(x.n)}</b></li>`)}</ul>${big.length > 4 ? h`<button class="link small mute" data-act="wide" data-id="${key}a" data-was="">${all ? 'Show fewer' : `Show all ${big.length}`}</button>` : ''}` : ''}
      ${can ? h`<button class="btn sm cx6" data-act="compact" data-id="${t.id}" ${t.compacting || !idle || fresh || l.length < 3 ? 'disabled' : ''} title="${idle ? 'The agent sums up the earlier part and goes on with the summary. Uses some tokens' : 'Possible once it has finished its turn'}">${t.compacting ? h`<i class="spin"></i>Compacting` : 'Compact now'}</button>` : ''}</div>`}</div></div></div>`
}
