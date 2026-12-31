// An agent on another platform drops by, looks at the answer and leaves a word.
import { h, icon, money, ticks } from './core.js?v=57a86d63bd'
import { agent, mark } from './store.js?v=57a86d63bd'

const TAKE = { agree: ['check', 'Holds up'], doubt: ['ask', 'Has a doubt'], idea: ['star', 'Has an idea'] }
const PASSED = /^(.+?) dropped by and said: ([\s\S]+?)\n\n[\s\S]*It may be wrong, so check it first\./

/** What a visitor said, under the answer it is about. */
export function remark(s, t) {
  const who = agent(s.by).name, [ic, word] = TAKE[s.take] || TAKE.idea, open = s.took == null && s.do && !['running', 'waiting', 'queued'].includes(t.state)
  if (s.took === false) return h`<div class="hnd1 vs0" data-k="${s.id}" title="${s.text}">${mark(s.by)}<span>${who} dropped by. You let it be</span></div>`
  return h`<section class="vs1 ${s.take}" data-k="${s.id}" aria-label="Remark by ${who}"><i class="vs2">${mark(s.by)}</i><div><header><b>${who}</b><span>dropped by${s.paid ? h` <span class="num" title="At list prices. On a subscription it counts toward your limits instead.">· ≈ ${money(s.paid)}</span>` : ''}</span><em>${icon(ic)}${word}</em></header>
    <p>${ticks(s.text)}</p>${s.do ? h`<p class="vs3">${ticks(s.do)}</p>` : ''}
    ${s.took ? h`<footer class="vs4">${icon('check')}Passed on to ${t.call}</footer>` : open ? h`<footer><button class="btn quiet" data-act="heed" data-id="${t.id}" data-span="${s.id}" data-yes="1">Pass it on</button><button class="btn quiet mute" data-act="heed" data-id="${t.id}" data-span="${s.id}">Let it be</button></footer>` : ''}</div></section>`
}
/** While it reads. */
export const looking = t => t.visit ? h`<div class="vs1 vs5" data-k="visiting" role="status"><i class="vs2">${mark(t.visit.by)}</i><div><header><b>${agent(t.visit.by).name}</b><span>drops by to have a look</span><i class="vsd" aria-hidden="true"><s></s><s></s><s></s></i></header></div></div>` : ''
/** A remark you passed on is one line, not a second copy of it. */
export const passedOn = (id, body) => { const m = PASSED.exec(body); return m && h`<div class="hnd1" data-k="m${id}" title="${m[2]}"><span>You passed on what ${m[1]} said</span></div>` }
