// What came of a step, laid open under it: the lines it changed, the end of what a command printed, the file it is writing
// this moment. A few lines each, so that you can follow along; the whole of it is behind the step's fold.
import { grew, h, icon } from './core.js?v=bcac9351b3'
import { S } from './store.js?v=bcac9351b3'
import { edited, lines } from './floor.js?v=bcac9351b3'

const file = p => String(p || '').split(/[\\/]/).at(-1)
const tail = (text, n) => { const l = String(text || '').replace(/\r(?!\n)/g, '\n').split('\n').map(x => x.trimEnd()).filter(Boolean); return [l.slice(-n), Math.max(0, l.length - n)] }
const print = (text, n, bad) => { const [l, more] = tail(text, n); return l.length ? h`<pre class="pk1 ${bad ? 'bad' : ''}">${more ? h`<i>${more} lines before</i>\n` : ''}${l.join('\n')}</pre>` : '' }

export function peek(t, g, all) {
  const n = t.now, busy = g.on && t.state === 'running'
  if (g.k === 'edit') {
    const by = new Map()
    for (const s of g.l) if (s.ok !== false) by.set(s.label, [...(by.get(s.label) || []), ...edited(s.input).filter(r => r[0])])
    const l = [...by].filter(x => x[1].length), max = l.length > 1 ? 5 : 9
    const bad = g.l.findLast(s => s.ok === false)
    return h`<div class="pk0">${l.slice(-3).map(([p, r]) => h`<div class="pk2" data-k="${p}">${l.length > 1 ? h`<p>${file(p)} ${grew(r.filter(x => x[0] === 'a').length, r.filter(x => x[0] === 'd').length)}</p>` : ''}${lines(r.slice(0, max))}${r.length > max ? h`<small>${r.length - max} more lines</small>` : ''}</div>`)}${!l.length && bad ? print(bad.out, 4, true) : ''}</div>`
  }
  if (g.k === 'help' && all.length) return h`<div class="pk0 pk3">${all.slice(-3).map(s => h`<p data-k="${s.id}">${s.t1 == null ? h`<i class="spin"></i>` : icon(s.ok === false ? 'x' : 'check')}<span class="cut">${s.name} ${file(s.label) || s.label}</span></p>`)}</div>`
  if (['look', 'brief', 'note', 'you', 'team', 'draw', 'desk'].includes(g.k)) return ''
  const s = g.l.at(-1), now_ = busy && n?.k === 'tool' && n.id === s.id ? n.out : ''
  const text = s.t1 == null ? now_ : s.out
  return text ? h`<div class="pk0">${print(text, s.ok === false || s.t1 == null ? 8 : 4, s.ok === false)}</div>` : ''
}
/** What it is writing before that is a step: a file line by line, a command, or its thoughts. */
export function making(t) {
  const n = t.now
  if (t.state !== 'running' || !n?.text) return ''
  if (n.k === 'think') return h`<p class="pk4">${tail(n.text, 4)[0].join(' ').replace(/\*\*/g, '').slice(-420)}</p>`
  if (n.k !== 'tool') return ''
  const l = n.text.split('\n'), cmd = /^(Bash|PowerShell)$/.test(n.name)
  return h`<div class="pk0 pk5">${lines(l.slice(-10).map(x => [cmd ? '' : 'a', x]), Math.max(0, (n.lines || l.length - 1) + 1 - Math.min(10, l.length)))}</div>`
}
