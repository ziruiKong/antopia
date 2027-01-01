// How each platform does, told by what was recorded and never by what it says of itself.
// There is no single mark: a fast agent and a careful one are good at different things.
import { empty } from './void.js?v=590ada289d'
import { ago, dur, h, icon, many, money } from './core.js?v=06a6512a7f'
import { S, all, mark, median, spent } from './store.js?v=4742d021c3'

export const Q1 = { of: '', drill: null }
export const id = t => t.plays || t.engine
const made = t => t.changed.reduce((a, f) => a + f.add + f.del, 0)
/** Times it was sent back to work after it had said it was done. */
export const back = t => t.phases.filter(([, k], i) => k === 'running' && t.phases.slice(0, i).some(p => p[1] === 'review')).length
const pct = (a, b) => b ? Math.round(a / b * 100) : null
const over = t => ['merged', 'discarded'].includes(t.state), done = t => over(t) || t.state === 'review'

/** `up`: more is better. Every line is drawn so that better lies to the right. */
export const MEASURES = [
  ['first', 'Right first time', 'Merged without being sent back', 1, l => pct(l.filter(t => t.state === 'merged' && !back(t)).length, l.filter(over).length)],
  ['proof', 'Proven by tests', 'A test passed after its last edit', 1, l => { const d = l.filter(t => done(t) && made(t) && t.verdict && t.verdict !== 'docs'); return pct(d.filter(t => t.verdict === 'backed').length, d.length) }],
  ['kept', 'Lines you kept', 'Of the lines it wrote', 1, l => { const d = l.filter(over), n = d.reduce((a, t) => a + made(t), 0); return pct(d.filter(t => t.state === 'merged').reduce((a, t) => a + made(t), 0), n) }],
  ['time', 'Time per task', 'At work, without the waiting', 0, l => { const d = l.filter(done); return d.length ? median(d.map(t => spent(t, 'running'))) : null }, dur],
  ['stops', 'Stops for you', 'Times it asked, per task', 0, l => { const d = l.filter(done); return d.length ? d.reduce((a, t) => a + t.phases.filter(p => p[1] === 'waiting').length, 0) / d.length : null }, v => v.toFixed(v % 1 ? 1 : 0)],
  ['cost', 'Cost per merge', 'Of everything it spent', 0, l => { const n = l.filter(t => t.state === 'merged').length, c = l.reduce((a, t) => a + (t.cost || t.est || 0), 0); return n && c ? c / n : null }, (v, l) => (l.every(t => t.cost) ? '' : '≈ ') + (v < .1 ? '$' + v.toFixed(3) : money(v))],
]
export const say = (m, v, l) => v == null ? '–' : m[5] ? m[5](v, l) : v + '%'

export function score() {
  const every = all().filter(t => t.state !== 'queued'), real = every.filter(t => t.engine !== 'demo'), mock = every.filter(t => t.engine === 'demo')
  const drill = Q1.drill ?? (!real.length && !!mock.length), ts = drill ? mock : real
  const who = [...new Set(ts.map(id))].sort((a, b) => ts.filter(t => id(t) === b).length - ts.filter(t => id(t) === a).length)
  const pick = real.length && mock.length ? h`<div class="glide seg push" role="group" aria-label="Which tasks">${[[0, 'Real work'], [1, 'Practice']].map(([v, w]) => h`<button data-act="scdrill" data-v="${v}" aria-pressed="${!!v === drill}">${w}</button>`)}</div>` : drill ? h`<span class="prac1 push" title="Scripts play these agents, so this says nothing about the real ones">Practice</span>` : ''
  if (!who.length) return empty({ k: 'score', part: true, title: 'Nothing to judge yet', text: 'Agents are measured by the tasks they finish here.' })
  const me = who.includes(Q1.of) ? Q1.of : who[0], of = i => ts.filter(t => id(t) === i), name = i => S.agents.find(a => a.id === i)?.name || i, l = of(me)
  return h`<div data-k="score"><div class="sc0" role="group" aria-label="Agent">${who.map(i => h`<button data-act="scof" data-id="${i}" data-k="${i}" aria-pressed="${i === me}">${mark(i)}${name(i)}<small class="num">${of(i).length}</small></button>`)}${pick}</div>
    <div class="sc1">${MEASURES.map(m => {
      const vs = who.map(i => [i, m[4](of(i))]).filter(v => v[1] != null), top = Math.max(...vs.map(v => v[1]), 1e-9) * 1.15, x = v => m[3] ? v : Math.max(0, 100 - v / top * 100), mine = vs.find(v => v[0] === me)
      let at = -99, lv = 0
      const spots = vs.map(([i, v]) => [i, v, x(v)]).sort((a, b) => a[2] - b[2] || (b[0] === me) - (a[0] === me)).map(([i, v, p]) => { lv = p - at < 9 ? lv + 1 : 0; if (!lv) at = p; return [i, v, p, Math.min(lv, 2)] })
      return h`<section class="sc2" data-k="${m[0]}"><h3>${m[1]}<small title="Further right is better">better ${icon('right')}</small></h3><p class="num">${say(m, mine?.[1], l)}<small>${m[2]}</small></p>
        <div class="sc3">${mine ? h`<i style="width:calc(${x(mine[1]).toFixed(1)}% + 13px)"></i>` : ''}${spots.map(([i, v, p, k]) => h`<button data-act="scof" data-id="${i}" data-k="${i}" aria-pressed="${i === me}" style="left:${p.toFixed(1)}%;--v:${k}" aria-label="${name(i)}: ${say(m, v, of(i))}" title="${name(i)}: ${say(m, v, of(i))}">${mark(i)}</button>`)}</div></section>`
    })}</div>
    <section class="sc4"><header><h3>What it did</h3><span class="mute">${l.length < 5 ? `Only ${many(l.length, 'task')}, too few to judge it by` : many(l.length, 'task')}</span></header>
      ${l.slice().reverse().slice(0, 8).map(t => { const n = back(t), [c, w] = t.state === 'merged' ? n ? ['', `Sent back ${n === 1 ? 'once' : n + ' times'}`] : ['work', 'Right first time'] : t.state === 'discarded' ? ['', 'Discarded'] : ['', { review: 'Waits for review', running: 'At work', waiting: 'Asks you', failed: 'Stopped by an error', stopped: 'Stopped' }[t.state]]
        return h`<a class="sc5" data-k="${t.id}" href="#/task/${t.id}/run">${icon(t.state === 'discarded' ? 'x' : t.state === 'merged' ? n ? 'back' : 'check' : 'clock')}<b class="cut">${t.title}</b><span class="${c}">${w}</span><span class="num">${many(made(t), 'line')}</span><span class="num">${dur(spent(t, 'running'))}</span><span class="num">${ago(t.phases.at(-1)[0]).replace(' ago', '')}</span></a>` })}</section></div>`
}
