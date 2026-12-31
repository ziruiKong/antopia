// Your bots: each has a name, a role and a memory of its own, and works through several platforms at once.
import { ago, h, icon, many } from './core.js?v=bcac9351b3'
import { S, STATE, all, agent, mark, usable } from './store.js?v=bcac9351b3'
import { ant } from './ant.js?v=bcac9351b3'

export const B1 = { sel: '', ask: '' }
export const bot = id => S.bots.find(b => b.id === id)
/** A bot as it stands in the lists of who does the work. */
export const asAgent = b => b && ({ id: 'bot:' + b.id, name: b.name, state: S.agents.some(a => usable(a) && (!b.use.length || b.use.includes(a.id))) || S.agents.some(usable) ? 'ready' : 'missing', models: [], bot: b.id })
export const botsNow = () => S.bots.map(asAgent)

export function bots() {
  const b = bot(B1.sel) || S.bots[0]
  if (!b) return ''
  const jobs = all().filter(t => t.bot === b.id && !t.lead).sort((x, y) => y.created - x.created), on = S.agents.filter(usable), free = id => !b.use.length || b.use.includes(id)
  return h`<section class="bt1"><div class="bt2" role="listbox" aria-label="Bots">${S.bots.map(x => { const n = all().filter(t => t.bot === x.id && ['running', 'waiting'].includes(t.state)).length; return h`<button role="option" data-act="botsel" data-id="${x.id}" data-k="${x.id}" aria-selected="${x === b}">${ant(x.name, 23)}<b class="cut">${x.name}</b>${n ? h`<i class="dot work push" title="${n} at work"></i>` : ''}</button>` })}<button data-act="botnew" data-k="new" class="mute">${icon('plus')}New bot</button></div>
    <div class="bt3" data-k="b${b.id}"><header>${ant(b.name, 41)}<input type="text" class="botname" data-bot="${b.id}" value="${b.name}" maxlength="24" aria-label="Name"><button class="btn go push" data-act="useagent" data-id="bot:${b.id}">New chat</button>${S.bots.length > 1 ? h`<button class="tool" data-act="botask" data-id="${b.id}" aria-label="Remove ${b.name}" title="Remove">${icon('trash')}</button>` : ''}</header>
      ${B1.ask === b.id ? h`<div class="pf12" role="alertdialog" aria-label="Remove ${b.name}"><p>What it remembers goes too. Its finished work stays.</p><button class="btn go" data-act="botdrop" data-id="${b.id}">Remove</button><button class="btn" data-act="botask" data-id="${b.id}">Cancel</button></div>` : ''}
      <h3>Role</h3><textarea class="botrole" data-bot="${b.id}" rows="3" maxlength="1200" placeholder="What it is good at, and how it should work for you" aria-label="Role">${b.role}</textarea>
      <h3>Works through</h3><div class="bt4">${on.map(a => h`<label data-k="${a.id}">${mark(a.id)}<span>${a.name}</span><input type="checkbox" class="switch" data-act="botuse" data-id="${b.id}" data-v="${a.id}" ${free(a.id) ? 'checked' : ''} aria-label="${a.name}"></label>`)}${on.length ? '' : h`<a class="btn" href="#/agents" data-act="agview" data-v="join">Connect an agent</a>`}</div>
      <h3>Remembers<span class="num">${b.memory.length || ''}</span></h3><div class="bt5">${b.memory.map(m => h`<p data-k="${m.id}"><span>${m.text}</span><button class="tool" data-act="botforget" data-id="${b.id}" data-v="${m.id}" aria-label="Forget this" title="Forget">${icon('x')}</button></p>`)}<label class="bq">${icon('plus')}<input type="text" class="botlearn" data-bot="${b.id}" maxlength="300" placeholder="Add something it should know" autocomplete="off" aria-label="Add something it should know"></label></div>
      ${jobs.length ? h`<h3>Work<span class="num">${jobs.length}</span></h3><div class="bt5">${jobs.slice(0, 8).map(t => h`<a href="#/task/${t.id}/talk" data-k="${t.id}"><span class="cut">${t.title}</span><span class="mute push">${STATE[t.state] || t.state}</span></a>`)}</div>` : ''}</div></section>`
}
