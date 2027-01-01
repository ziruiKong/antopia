// How a turn went, as it goes: a line with a point for every step, its own words and the pictures it looked at between them.
// What is under way is laid open; the rest opens on a press.
import { dur, grew, h, icon, md, now } from './core.js?v=06a6512a7f'
import { S } from './store.js?v=4742d021c3'
import { edited } from './floor.js?v=03a97bc7c1'
import { ownWords } from './run.js?v=582a2db0eb'
import { peek } from './peek.js?v=cd000b014b'
import { GONE, SHAPE } from './made.js?v=95f76b5ada'

const LONG = 20, PIC = /\.(png|jpe?g|gif|webp|svg)$/i
const base = p => String(p || '').split(/[\\/]/).at(-1), uniq = l => [...new Set(l)], n1 = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`
const files = (verb, l) => { const f = uniq(l.map(s => s.label)); return f.length > 2 ? `${verb} ${n1(f.length, 'file')}` : f.length ? `${verb} ${uniq(f.map(base)).join(' and ')}` : '' }
/** Steps that say who did what stay lines of their own. */
const ALONE = new Set(['help', 'team', 'you', 'brief', 'note', 'desk'])
const took = g => (g.t1 ?? now()) - g.t0

function words(l) {
  const of = k => l.filter(g => g.k === k).flatMap(g => g.l), look = of('look'), read = look.filter(s => s.name === 'Read'), find = look.filter(s => s.name !== 'Read'), test = l.filter(g => g.k === 'test'), other = of('other'), uses = uniq(other.map(s => /^mcp__(.+?)__/.exec(s.name)?.[1].replace(/^(plugin_|claude_ai_)/, '').replaceAll('_', ' ') || (s.name === 'Skill' ? `the ${s.label.split(/[\\/:]/).at(-1)} skill` : s.name === 'WebSearch' || s.name === 'WebFetch' ? 'the web' : '')).filter(Boolean))
  const out = [files('read', read), find.length && 'searched the project', files('edited', of('edit')), of('run').length && `ran ${n1(of('run').length, 'command')}`, (of('web').length || of('page').length) && 'used the browser', of('draw').length && `made ${n1(of('draw').length, 'picture')}`, uses.length && `used ${uses.slice(0, 3).join(', ')}`,
    test.length && (test.at(-1).t1 == null ? 'running the tests' : test.at(-1).bad ? 'tests fail' : 'tests pass')].filter(Boolean)
  const s = out.join(', ') || 'worked'
  return s[0].toUpperCase() + s.slice(1)
}
/** Pictures it looked at or made on the way. */
const seen = (t, l) => [...new Map(l.flatMap(g => g.l).filter(s => s.name === 'Read' && s.t1 && s.ok !== false && (s.pic || PIC.test(s.label)) && !GONE.has(t.id + s.label)).map(s => [s.pic?.id || s.label, s])).values()].slice(-6)
/** One step for every file changed and every command run; what was read in one go stays one. */
function single(g) {
  const by = new Map(); for (const s of g.l) { const k = g.k === 'run' ? s.id : g.k === 'edit' ? s.label : ''; by.set(k, [...by.get(k) || [], s]) }
  const all = [...by.values()]
  return all.length < 2 ? [g] : all.map((l, i) => { const e = l.map(s => s.t1), t1 = e.some(t => t == null) ? null : Math.max(...e); return { ...g, l, id: l[0].id, t0: l[0].t0, t1, bad: l.at(-1).ok === false, on: t1 == null || g.on && i === all.length - 1 } })
}
/** Every part of the turn in its order: words and steps. */
function parts(ss) {
  const out = []
  for (const g of ss) {
    if (g.words) out.push({ k: 'say', id: 'w' + g.words.id, s: g.words })
    if (g.k === 'say') { out.push({ k: 'say', id: g.id, s: g.l[0] }); continue }
    for (const x of single(g)) out.push({ k: ALONE.has(g.k) ? 'one' : (g.k === 'run' || g.k === 'test') && x.l.length === 1 && took(x) >= LONG ? 'long' : 'all', id: x.id, l: [x] })
  }
  return out
}
const MOST = 12
const line1 = g => g.l[0].why || String(g.l[0].label || '').split('\n')[0] || 'Ran a command'
export function course(t, ss, inner, busy) {
  const every = parts(ss), more = 'cm' + t.id + (every[0]?.id || ''), early = S.wide[more] || every.length < MOST + 3 ? 0 : every.length - MOST, l = every.slice(early)
  return h`<div class="cz0">${early ? h`<div class="cz8" data-k="more"><button data-act="wide" data-id="${more}">${n1(early, 'earlier step')}</button></div>` : ''}${l.map((p, i) => {
    if (p.k === 'say') return h`<div class="cz1 md" data-k="${p.id}">${md(ownWords(p.s.text))}</div>`
    const g = p.l.at(-1), on = busy && g.on && g.t1 == null, id = 'cz' + t.id + p.id, open = S.wide[id], bad = p.l.some(x => x.bad) && g.bad, el = p.l.reduce((a, x) => a + took(x), 0)
    const ed = p.l.filter(x => x.k === 'edit').flatMap(x => x.l).filter(s => s.ok !== false).flatMap(s => edited(s.input)), add = ed.filter(r => r[0] === 'a').length, del = ed.filter(r => r[0] === 'd').length, pics = seen(t, p.l)
    const name = p.k === 'one' ? h`<span class="cut">${g.title}${g.said && g.said !== g.title ? h`<small>${g.said}</small>` : ''}</span>` : p.k === 'long' ? h`<span class="cut" title="${g.l[0].label}">${line1(g)}</span>` : h`<span class="cut ${g.k === 'run' && !g.l[0].why ? 'mono' : ''}">${g.k === 'run' ? line1(g) : words(p.l)}</span>${add + del ? grew(add, del) : ''}`
    return h`<div class="cz3 ${on ? 'on' : ''} ${bad ? 'bad' : ''} ${p.k === 'long' ? 'long' : ''}" data-k="${p.id}" ${on ? h`aria-busy="true"` : ''}><button data-act="wide" data-id="${id}" aria-expanded="${!!open}">${name}${icon('right')}<span class="num cz4">${p.k === 'long' && !on ? `${bad ? 'Failed' : 'Done'} · ${dur(el)}` : el >= 1 ? dur(el) : ''}</span></button>
      ${pics.length ? h`<div class="cz5" data-k="pics">${pics.map(s => { const at = s.pic ? `/api/upload?id=${s.pic.id}` : `/api/picture?id=${encodeURIComponent(t.id)}&path=${encodeURIComponent(s.label)}`; return h`<a href="${at}" target="_blank" data-k="${s.id}" class="${SHAPE.has(t.id + s.label) ? '' : 'yet'}" title="${base(s.label)}"><img src="${at}" alt="" decoding="async" data-pic="${t.id + s.label}"></a>` })}</div>` : ''}
      ${!open && (on || busy && i === l.length - 1 || g.k === 'help') ? peek(t, g, g.in || g.l) : ''}
      <div class="foldy" ${open ? 'data-open' : ''}><div>${open ? p.l.map(x => inner(x, x.in || x.l)) : ''}</div></div></div>`
  })}</div>`
}
