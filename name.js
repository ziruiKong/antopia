// Names: click one to change it, anywhere it stands beside its agent.
import { h, icon } from './core.js'
import { ant } from './ant.js'
import { S, agent, all, mark } from './store.js'

/** An agent's name, as a button that turns into a field. */
export const called = t => S.naming === t.id
  ? h`<input type="text" class="nameit" id="nameit" data-task="${t.id}" value="${t.call}" maxlength="24" aria-label="New name for ${t.call}">`
  : h`<button class="named" data-act="naming" data-id="${t.id}" title="Rename ${t.call}">${t.call}${icon('pen')}</button>`

/** The crew: names given in turn, and the ones you keep for a platform. */
export function crew() {
  const list = S.settings.names?.length ? S.settings.names : S.crew
  const busy = Object.fromEntries(all().filter(t => ['running', 'waiting', 'review', 'queued'].includes(t.state)).map(t => [t.call.toLowerCase(), t]))
  return h`<section class="crew"><h2>Names</h2><p class="mute">Each new agent takes the next free name. To rename one that is here already, click its name.</p>
    <div class="chips">${list.map(n => { const t = busy[n.toLowerCase()]; return h`<span class="nchip ${t ? 'busy ' + t.state : ''}" data-k="${n}">${ant(n, 15)}<span>${n}</span>${t ? h`<a href="#/task/${t.id}" title="At work on: ${t.title}">${mark(t.plays || t.engine)}</a>` : ''}${list.length > 1 ? h`<button data-act="unname" data-v="${n}" aria-label="Remove ${n}">${icon('x')}</button>` : ''}</span>` })}
      <input type="text" id="addname" placeholder="Add a name" maxlength="24" aria-label="Add a name"></div>
    ${S.settings.names?.length ? h`<button class="link small" data-act="resetnames">Back to the ants</button>` : h`<p class="mute small">These are genera of ants, and each is drawn the way it is built. A name of your own gets an ant of its own.</p>`}</section>`
}
