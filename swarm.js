// A swarm as one small group: who leads, who has which part, and the last thing one said to another.
import { badge, h, icon, ticks } from './core.js?v=06a6512a7f'
import { S, agent, face, mark } from './store.js?v=4742d021c3'
import { sw } from './graph.js?v=8bba10d8df'

const short = (s, n = 120) => { const l = String(s || '').split('\n')[0]; return l.length > n ? l.slice(0, n - 1) + '…' : l }
const WORD = { queued: ['', 'Next'], running: ['info', 'Working'], waiting: ['warn', 'Needs you'], review: ['ok', 'To review'], merged: ['', 'Merged'], failed: ['err', 'Failed'], stopped: ['', 'Paused'], discarded: ['', 'Removed'] }

/** Three things, in this order: what they are doing together, how far it is, and who has which part. */
export function group(where = '') {
  const s = sw()
  if (!s) return ''
  const talk = ['reading', 'dividing'].includes(s.state), off = s.state === 'failed'
  const lead = s.members.find(m => m.call === s.lead), ts = s.tasks.map(x => S.tasks[x.id])
  const n = st => ts.filter(t => t && st.includes(t.state)).length, done = n(['review', 'merged']), asks = n(['waiting'])
  const word = off ? 'They could not start' : s.state === 'reading' ? 'Reading the project before they divide it' : talk ? `${agent(lead?.engine).name} is dividing the work`
    : n(['merged']) === ts.length ? 'All of it is merged' : done === ts.length ? 'All parts are done and wait for your review' : ts.every(t => t?.state === 'queued') ? 'Not started yet' : `${done} of ${ts.length} parts done${asks ? `, ${asks} ${asks === 1 ? 'needs' : 'need'} you` : ''}`
  const row = (id, engine, top, sub, [c, w], href, tip) => { const body = h`<span class="lg">${mark(engine)}</span><span class="pt1"><b class="cut">${top}</b><span class="cut">${sub}</span></span>${badge(c, w, c === 'info')}`
    return href ? h`<a class="part1" data-k="${id}" href="${href}" data-tip="${tip}">${body}</a>` : h`<div class="part1" data-k="${id}">${body}</div>` }
  const how = S.how === s.id
  return h`<section class="group" data-k="group${where}"><header><div><span class="small mute">Working together</span><b class="two" title="${s.goal}">${short(s.goal, 110)}</b></div>
      ${talk ? h`<button class="btn quiet small" data-act="swarmstop" data-id="${s.id}" aria-label="Stop the talk" title="Stop the talk">${icon('stop')}</button>` : ''}${off ? h`<button class="btn quiet small" data-act="swarmshut" data-id="${s.id}" aria-label="Remove" title="Remove">${icon('x')}</button>` : ''}</header>
    ${talk || off ? '' : h`<div class="far2" aria-hidden="true">${ts.map(t => h`<i data-st="${t?.state || ''}"></i>`)}</div>`}
    <p class="small ${off ? 'bad' : 'mute'} far1">${word}</p>
    ${off ? h`<p class="small bad far1">${s.error}</p>` : ''}
    ${talk || off ? s.members.map(m => row(m.call, m.engine, agent(m.engine).name, m.state === 'reading' ? 'Reading the project' : m.state === 'away' ? short(m.error, 90) : m.with ? `${m.call}, takes any part` : m.parts.length ? `Wants ${m.parts[0].title.toLowerCase()}` : 'Takes any part', m.state === 'reading' ? ['info', 'Reading'] : m.state === 'away' ? ['err', 'Away'] : ['ok', 'Ready']))
      : s.tasks.map((x, i) => { const t = ts[i], m = s.members.find(m => m.call === x.who) || lead
        return row(x.id, m.engine, t?.title || 'Removed', t?.call || m.call, WORD[t?.state] || WORD.discarded, t && `#/task/${t.id}/talk`, x.because ? `${agent(m.engine).name}: ${x.because}` : '') })}
    ${s.reason && !talk && !off ? h`<button class="how1" data-act="how" data-id="${s.id}" aria-expanded="${how}">How they divided it${icon('right')}</button>${how ? h`<div class="how2" role="dialog" aria-label="How they divided it"><h3>Why each has its part</h3>${s.tasks.map(x => { const m = s.members.find(m => m.call === x.who) || lead; return h`<div>${mark(m.engine)}<p><b>${agent(m.engine).name}</b> ${x.because || 'It was free'}.</p></div>` })}<p class="mute">${ticks(s.reason)}</p></div>` : ''}` : ''}</section>`
}
/** While they talk, each has a seat on the floor: what it read, what it says, which part it wants. */
export function seats() {
  const s = sw()
  if (!s || !['reading', 'dividing'].includes(s.state)) return ''
  return s.members.filter(m => !m.with).map(m => { const more = s.members.filter(o => o.with === m.call), lead = s.lead === m.call; return h`<article class="desk seat ${m.state}" data-k="s${m.call}"><header>${face({ call: m.call, engine: s.demo ? 'demo' : m.engine, plays: m.engine, state: m.state === 'reading' || lead ? 'running' : '' }, true)}<div style="flex:1;min-width:0"><b class="block">${m.call}</b><span class="mute small">${agent(m.engine).name}${more.length ? `, for ${more.length + 1} agents` : ''}</span></div>${m.state === 'reading' ? badge('info', 'Reading', true) : lead ? badge('pur', 'Leads', true) : m.state === 'away' ? badge('err', 'Away') : badge('ok', 'Has spoken')}</header>
    ${m.state === 'reading' ? h`<div class="hush"><i></i><i></i><i></i></div>` : m.state === 'away' ? h`<p class="small bad pad1">${m.error}</p>` : h`<blockquote class="rise">${m.view}</blockquote>${m.parts.map((p, i) => h`<p class="fit rise" style="--i:${i}"><span class="dots" title="How well it fits, by its own word">${[1, 2, 3, 4, 5].map(n => h`<i class="${n <= p.fit ? 'on' : ''}"></i>`)}</span><span><b>${p.title}</b> <span class="mute">${p.why}</span></span></p>`)}`}</article>` })
}
