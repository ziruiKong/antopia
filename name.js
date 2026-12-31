// Names: click one to change it, anywhere it stands beside its agent.
import { h, icon } from './core.js?v=1b6b0837d3'
import { ant } from './ant.js?v=1b6b0837d3'
import { S, agent, all, mark } from './store.js?v=1b6b0837d3'
import { genus } from './genus.js?v=1b6b0837d3'
import { KINDS, lore } from './lore.js?v=1b6b0837d3'

/** An agent's name, as a button that turns into a field. */
export const called = t => S.naming === t.id
  ? h`<input type="text" class="nameit" id="nameit" data-task="${t.id}" value="${t.call}" maxlength="24" aria-label="New name for ${t.call}">`
  : h`<button class="named" data-act="naming" data-id="${t.id}" title="Rename ${t.call}">${t.call}${icon('pen')}</button>`

/** The crew as a place of its own: who is at work and on what, then who is next. */
export function crew() {
  const list = S.settings.names?.length ? S.settings.names : S.crew, own = S.settings.called || {}
  const busy = Object.fromEntries(all().filter(t => ['running', 'waiting', 'review', 'queued'].includes(t.state)).map(t => [t.call.toLowerCase(), t]))
  const kept = Object.entries(own).filter(([, n]) => !list.some(x => x.toLowerCase() === n.toLowerCase())).map(([, n]) => n), at = [...new Set([...list, ...kept])]
  const on = at.filter(n => busy[n.toLowerCase()]), free = at.filter(n => !busy[n.toLowerCase()])
  const card = n => {
    const t = busy[n.toLowerCase()], p = Object.keys(own).find(k => own[k] === n), body = h`${ant(n, 29)}<b class="cut">${n}</b><small>${t ? h`${mark(t.plays || t.engine)}<span class="cut">${t.title}</span>` : p ? h`${mark(p)}<span class="cut">Only ${agent(p).name}</span>` : lore(n) ? KINDS[lore(n).kind] : 'Free'}</small>`
    return h`<div class="cw2 ${t ? 'busy' : ''}" data-k="${n}" data-who="${n}" data-on="${t ? agent(t.plays || t.engine).name : ''}">${t ? h`<a href="#/task/${t.id}">${body}</a>` : h`<span class="cw3">${body}</span>${list.length > 1 && !p ? h`<button class="tool" data-act="unname" data-v="${n}" aria-label="Remove ${n}" title="Remove">${icon('x')}</button>` : ''}`}</div>`
  }
  const box = (w, l) => l.length ? h`<section class="cw0" data-k="${w}"><h2>${w}<span class="num">${l.length}</span></h2><div class="cw1">${l.map(card)}</div></section>` : ''
  return h`${box('At work', on)}${box('Ready', free)}`
}

/** What the pointer finds out about an ant: where its name comes from and what suits it. */
export function antcard(n, on) {
  const l = lore(n), g = genus(n)
  return h`${ant(n, 29)}<div><b>${n}</b>${g !== n ? h`<i>${g}</i>` : ''}${l ? h`<p>${l.why}</p>` : g !== n ? h`<p>Named after a genus of ants.</p>` : h`<p>A name of your own.</p>`}<footer>${l ? h`<span>Suits <b>${KINDS[l.kind].toLowerCase()}</b></span>` : ''}${on ? h`<span>on ${on}</span>` : ''}</footer></div>`
}
