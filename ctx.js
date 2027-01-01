// What fills an agent's context: the part of the conversation it reads again at every step.
// The size at each step is what the platform reported. What lies between two steps is shared out
// between the things that were added there, by their length.
import { h, icon, many } from './core.js?v=06a6512a7f'
import { S, plat } from './store.js?v=4742d021c3'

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

/** Shares a rectangle out by size, in rows that stay as near to squares as they can. Gives [x, y, w, h] for each. */
export function shares(l, x, y, w, h) {
  const sum = l.reduce((a, b) => a + b, 0), out = []; if (!sum) return l.map(() => [x, y, 0, 0])
  const area = l.map(v => v / sum * w * h)
  for (let i = 0; i < area.length;) {
    const side = Math.min(w, h), bad = r => { const s = r.reduce((a, b) => a + b, 0), t = s / side; return Math.max(...r.map(v => Math.max(t * t / v, v / t / t))) }
    let n = 1; while (i + n < area.length && bad(area.slice(i, i + n + 1)) <= bad(area.slice(i, i + n))) n++
    const r = area.slice(i, i + n), t = r.reduce((a, b) => a + b, 0) / side || 0; let at = 0
    for (const v of r) { const k = t ? v / t : 0; out.push(w >= h ? [x, y + at, t, k] : [x + at, y, k, t]); at += k }
    if (w >= h) { x += t; w -= t } else { y += t; h -= t }
    i += n
  }
  return out
}
const AW = 255, AH = 190, SHORT = { base: 'Instructions', you: 'Messages', model: 'Replies', read: 'Reading', edit: 'Edits', run: 'Commands', sum: 'Summary' }
const pc = (v, a) => (v / a * 100).toFixed(2) + '%', put = ([x, y, w, h], W, H) => `left:${pc(x, W)};top:${pc(y, H)};width:${pc(w, W)};height:${pc(h, H)}`
/** What is in the context as one area: a field for each kind, its name on top, and below that a part for each piece. */
function field(t, l, kinds) {
  const top = [...kinds].sort((a, b) => b[1] - a[1]), at = shares(top.map(x => x[1]), 0, 0, AW, AH)
  return h`<div class="cxm" role="img" aria-label="${top.map(([k, n]) => `${WORD[k]} ${size(n)}`).join(', ')}">${top.map(([k, n], i) => {
    const r = at[i], [, , w, H] = r, word = SHORT[k], two = w > word.length * 6.6 + 16 && H > 40, one = !two && w > 34 && H > 20, head = two ? 41 : one ? 22 : 0, parts = H - head > 24
    const own = l.filter(x => x.k === k).sort((a, b) => b.n - a.n), rest = own.slice(9).reduce((a, x) => a + x.n, 0), p = [...own.slice(0, 9).map(x => [x.label, x.n]), ...rest ? [[`${own.length - 9} smaller ones`, rest]] : []]
    const q = parts && p.length > 1 ? shares(p.map(x => x[1]), 0, head, w, H - head) : []
    return h`<a class="cxk cx-${k}" data-k="${k}" href="#/task/${t.id}/trace" style="${put(r, AW, AH)}" title="${WORD[k]}, ${size(n)}">${q.map((b, j) => h`<i style="${put(b, w, H)}" title="${p[j][0].slice(0, 90)}, ${size(p[j][1])}"></i>`)}${two || one ? h`<span>${two ? h`<b>${word}</b>` : ''}<small class="num">${size(n)}</small></span>` : ''}</a>` })}</div>`
}
/** The block in the side panel: one line, and all that is in it on a press. */
export function context(t, f) {
  const { l, fresh } = pieces(f.spans)
  if (!l.length) return ''
  const sum = l.reduce((a, x) => a + x.n, 0), full = t.window, part = full ? sum / full : 0, key = 'cx' + t.id, open = S.wide[key], over = ['merged', 'discarded'].includes(t.state)
  const kinds = Object.keys(WORD).map(k => [k, l.filter(x => x.k === k).reduce((a, x) => a + x.n, 0)]).filter(x => x[1]), can = ['claude', 'deepseek', 'codex', 'demo'].includes(t.engine) && !over
  const idle = ['review', 'stopped', 'failed'].includes(t.state), pct = part < .01 ? '<1' : Math.round(part * 100)
  return h`<div class="sb-context" data-k="cx"><button class="sb-stat" data-act="wide" data-id="${key}" data-was="" aria-expanded="${!!open}" title="${full ? `${sum.toLocaleString('en')} of ${full.toLocaleString('en')} tokens` : `${sum.toLocaleString('en')} tokens. ${plat(t).name} doesn't say how many fit`}"><b class="num cut">${fresh ? '–' : full ? pct + '%' : size(sum)}</b><span>Context ${icon('down')}</span></button>
    <div class="foldy" ${open ? 'data-open' : ''}><div>${!open ? '' : h`<div class="cx3"><p class="cx4"><b class="num">${size(sum)}</b>${full ? h`<span class="mute num">of ${size(full)}</span><span class="sb-end num">${size(Math.max(0, full - sum))} left</span>` : ''}</p>
      ${fresh ? h`<p class="mute small">Room was made. The new size shows with its next message.</p>` : h`${field(t, l, kinds)}${full ? h`<div class="cxf" aria-hidden="true"><i style="width:${pc(Math.min(sum, full), full)}"></i></div>` : ''}`}
      ${can ? h`<button class="btn sm cx6" data-act="compact" data-id="${t.id}" ${t.compacting || !idle || fresh || l.length < 3 ? 'disabled' : ''} title="${idle ? 'The agent sums up the earlier part and goes on with the summary. Uses some tokens' : 'Possible once it has finished its turn'}">${t.compacting ? h`<i class="spin"></i>Compacting` : 'Compact now'}</button>` : ''}</div>`}</div></div></div>`
}
