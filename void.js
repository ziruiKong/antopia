// A page with nothing on it: the living dots of the first page, an ant looking for its way, and what you can go on with.
import { h, icon, now } from './core.js?v=a99a9d8ceb'
import { S, STATE, face, sign } from './store.js?v=a99a9d8ceb'
import { ant } from './ant.js?v=a99a9d8ceb'

const KINDS = ['Formica', 'Lasius', 'Messor', 'Myrmica', 'Tepi', 'Oeco', 'Pheido']
const one = k => KINDS[[...String(k)].reduce((a, c) => a * 31 + c.charCodeAt(0) >>> 0, 7) % KINDS.length]
const when = t => { const m = Math.max(0, now() - t) / 60; return m < 1 ? 'now' : m < 60 ? `${m | 0}m ago` : m < 1440 ? `${m / 60 | 0}h ago` : `${m / 1440 | 0}d ago` }
const moved = t => t.ended || t.started || t.created || 0
/** The tasks you are most likely to want: the ones waiting for you first, then the latest. */
const latest = () => Object.values(S.tasks).filter(t => !['merged', 'discarded'].includes(t.state)).sort((a, b) => !!b.pending.length - !!a.pending.length || moved(b) - moved(a)).slice(0, 3)
/**
 * `act` is the one thing to do here, `tasks` shows the latest work below it. `part` is for a place inside a page.
 */
export function empty({ k = 'v', title, text = '', act = '', tasks = false, part = false }) {
  const l = tasks ? latest() : []
  return h`<section class="void ${part ? 'part' : ''}" data-k="void${k}"><canvas id="field" class="fld scene9" data-home data-own data-k="fld" aria-hidden="true"></canvas>
    <div class="vo1 hole"><span class="vo2" aria-hidden="true">${ant(one(k), 27)}<i class="vo3"></i></span><h2>${title}</h2>${text ? h`<p>${text}</p>` : ''}${act ? h`<div class="vo4">${act}</div>` : ''}
    ${l.length ? h`<nav class="vo5" aria-label="Go on with">${l.map(t => h`<a data-k="${t.id}" href="#/task/${t.id}">${face(t, true)}<b class="cut">${t.title}</b><span>${sign(t)}<em>${t.pending.length ? 'Needs you' : STATE[t.state]}</em>${moved(t) ? h`<time>${when(moved(t))}</time>` : ''}</span></a>`)}</nav>` : ''}</div></section>`
}
export const fresh = () => h`<button class="vo6" data-act="newchat">${icon('plus')}New task</button>`
