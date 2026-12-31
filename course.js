// How a turn went, as it goes: its own words, and between them one line for each stretch of small steps, the pictures it
// looked at, a command that took long on a line of its own. What is under way is laid open; the rest opens on a press.
import { dur, grew, h, icon, md, now } from './core.js?v=bcac9351b3'
import { S } from './store.js?v=bcac9351b3'
import { edited } from './floor.js?v=bcac9351b3'
import { ownWords } from './run.js?v=bcac9351b3'
import { peek } from './peek.js?v=bcac9351b3'
import { GONE } from './made.js?v=bcac9351b3'

const WHO = { help: 'swarm', team: 'chat', you: 'ask', brief: 'file', note: 'star', desk: 'eye' }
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
const seen = (t, l) => [...new Map(l.flatMap(g => g.l).filter(s => s.name === 'Read' && s.t1 && s.ok !== false && (s.pic || PIC.test(s.label) && !GONE.has(t.id + s.label))).map(s => [s.pic?.id || s.label, s])).values()].slice(-6)
/** Every part of the turn in its order: words, stretches of small steps, long ones and what others did. */
export function parts(ss) {
  const out = []
  for (const g of ss) {
    if (g.words) out.push({ k: 'say', id: 'w' + g.words.id, s: g.words })
    if (g.k === 'say') { out.push({ k: 'say', id: g.id, s: g.l[0] }); continue }
    const long = (g.k === 'run' || g.k === 'test') && g.l.length === 1 && took(g) >= LONG, one = ALONE.has(g.k) || long, last = out.at(-1)
    if (!one && last?.k === 'all') last.l.push(g)
    else out.push({ k: one ? long ? 'long' : 'one' : 'all', id: g.id, l: [g] })
  }
  return out
}
export function course(t, ss, inner, busy) {
  const l = parts(ss)
  return h`<div class="cz0">${l.map((p, i) => {
    if (p.k === 'say') return h`<div class="cz1 md" data-k="${p.id}">${md(ownWords(p.s.text))}</div>`
    const g = p.l.at(-1), on = busy && g.on, id = 'cz' + t.id + p.id, open = S.wide[id], bad = p.l.some(x => x.bad) && g.bad, el = p.l.reduce((a, x) => a + took(x), 0)
    const ed = p.l.filter(x => x.k === 'edit').flatMap(x => x.l).filter(s => s.ok !== false).flatMap(s => edited(s.input)), add = ed.filter(r => r[0] === 'a').length, del = ed.filter(r => r[0] === 'd').length, pics = seen(t, p.l)
    const sign = on ? h`<i class="spin"></i>` : icon(p.k === 'one' ? WHO[g.k] || 'check' : p.k === 'long' ? bad ? 'x' : 'check' : bad ? 'x' : { look: 'search', edit: 'pen', test: 'check', run: 'terminal', web: 'globe', page: 'globe', draw: 'image' }[p.l.at(-1).k] || 'plug')
    const name = p.k === 'one' ? h`<span class="cut">${g.title}${g.said && g.said !== g.title ? h`<small>${g.said}</small>` : ''}</span>` : p.k === 'long' ? h`<span class="cut" title="${g.l[0].label}">${g.said || g.l[0].why || g.l[0].label.split('\n')[0]}</span>` : h`<span class="cut">${words(p.l)}</span>${add + del ? grew(add, del) : ''}`
    return h`<div class="cz3 ${on ? 'on' : ''} ${bad ? 'bad' : ''} ${p.k === 'long' ? 'long' : ''}" data-k="${p.id}"><button data-act="wide" data-id="${id}" aria-expanded="${!!open}">${sign}${name}${icon('right')}<span class="num cz4">${p.k === 'long' && !on ? `${bad ? 'Failed' : 'Done'} · ${dur(el)}` : el >= 1 ? dur(el) : ''}</span></button>
      ${pics.length ? h`<div class="cz5" data-k="pics">${pics.map(s => h`<button data-act="${s.pic ? 'zoompic' : 'file'}" data-id="${t.id}" data-path="${s.label}" data-k="${s.id}" aria-label="Open ${base(s.label)}"><img src="${s.pic ? `/api/att?id=${s.pic.id}` : `/api/picture?id=${encodeURIComponent(t.id)}&path=${encodeURIComponent(s.label)}`}" alt="" loading="lazy" data-pic="${t.id + s.label}"></button>`)}</div>` : ''}
      ${!open && (on || busy && i === l.length - 1 || g.k === 'help') ? peek(t, g, g.in || g.l) : ''}
      <div class="foldy" ${open ? 'data-open' : ''}><div>${open ? p.l.map(x => inner(x, x.in || x.l)) : ''}</div></div></div>`
  })}</div>`
}
