// Every platform in one list, and the one you chosenAgent beside it: this app and that agent
// on two tiles that come together when they are really connected.
import { keys } from './keys.js?v=123a7032a5'
import { ago, badge, dur, h, icon, many, money } from './core.js?v=d3e30099f3'
import { S, STATE, all, mark, modelName, spent, tint, usable, usual } from './store.js?v=62200dc351'
import { ant } from './ant.js?v=f1c65bae9c'
import { bots } from './bots.js?v=122d55616f'
import { score } from './score.js?v=9c22cd3460'

export const G1 = { sel: '', q: '', busy: '', done: '', t: 0, view: 'join' }
/** Whose sign-in it runs on. Each has its own, so they need not share an email. */
const ACCOUNT = { claude: 'Claude account', codex: 'ChatGPT account', antigravity: 'Google account', deepseek: 'DeepSeek key', gemini: 'Google account', copilot: 'GitHub account', cursor: 'Cursor account', local: 'Ollama or LM Studio' }
const by = a => ACCOUNT[a.id] || 'Its own account'
const site = a => a.url.replace(/^https?:\/\/(www\.)?/, '').split('/')[0]
const match = a => !G1.q || (a.name + ' ' + by(a)).toLowerCase().includes(G1.q.toLowerCase())
const groups = () => [['Connected', S.agents.filter(a => usable(a) && match(a))], ['One step away', S.agents.filter(a => a.state === 'signed-out' && match(a))], ['Turned off', S.agents.filter(a => a.state === 'off' && match(a))], ['Available', S.agents.filter(a => a.state === 'missing' && match(a))]].filter(g => g[1].length)
const flat = () => groups().flatMap(g => g[1])
export const chosenAgent = () => { const l = flat(); return l.find(a => a.id === G1.sel) || l[0] }
export function move(n) { const l = flat(), i = l.findIndex(a => a.id === chosenAgent()?.id); if (l.length) G1.sel = l[(i + n + l.length) % l.length].id }

/** What working with it is like, from how it is connected. */
const can = a => a.id === 'local' ? ['Runs on this computer, so nothing you write leaves it', 'Costs nothing and needs no account', a.models.length ? `${many(a.models.length, 'model')} found` : 'Finds the models you have by itself'] : [
  a.kind === 'acp' ? 'Shows its steps through the open agent protocol' : 'Shows every step, its cost and the model used',
  'Asks you before it runs something risky',
  a.id === 'deepseek' ? 'Runs through Claude Code, with your DeepSeek key' : a.bundled ? 'Found inside its desktop app, nothing to install' : a.models.length ? `${many(a.models.length, 'model')} to choose from` : 'Picks its own model']

function record(a) {
  const l = all().filter(t => t.engine === a.id)
  if (!l.length) return ''
  const time = l.reduce((s, t) => s + spent(t, 'running'), 0), cost = l.reduce((s, t) => s + (t.cost || t.est || 0), 0)
  const over = l.filter(t => ['merged', 'discarded', 'failed'].includes(t.state)), good = over.filter(t => t.state === 'merged' && !t.undone).length, late = [...l].sort((a, b) => a.phases.at(-1)[0] - b.phases.at(-1)[0]).slice(-24)
  return h`<div class="agrun" role="list" aria-label="Its latest tasks">${late.map(t => h`<a role="listitem" class="${t.undone ? 'discarded' : t.state}" href="#/task/${t.id}" data-k="${t.id}" title="${t.title}, ${(t.undone ? 'merge undone' : STATE[t.state] || t.state).toLowerCase()}" aria-label="${t.title}"></a>`)}</div><dl class="ag5">${over.length > 2 ? h`<div><dt>Kept</dt><dd>${Math.round(good / over.length * 100)}%</dd></div>` : ''}<div><dt>Tasks</dt><dd>${l.length}</dd></div><div><dt>Merged</dt><dd>${l.filter(t => t.state === 'merged').length}</dd></div><div><dt>At work</dt><dd>${dur(time)}</dd></div>${cost ? h`<div><dt>Cost</dt><dd>${money(cost)}</dd></div>` : ''}<div><dt>Last</dt><dd>${ago(Math.max(...l.map(t => t.phases.at(-1)[0])))}</dd></div></dl>`
}

function pair(a) {
  const on = usable(a), busy = G1.busy === a.id, st = busy ? 'busy' : on ? 'on' : G1.done === a.id ? 'no' : 'off'
  const word = busy ? 'Looking for it' : on ? 'Connected' : a.state === 'signed-out' ? 'Needs your sign-in' : a.state === 'off' ? 'Turned off' : a.id === 'local' ? 'Not running' : 'Not installed'
  return h`<div class="ag3 ${st}" data-k="p${a.id}" style="--b:${tint({ engine: a.id })}">
      <svg class="ag4" viewBox="0 0 420 190" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${[52, 92, 134, 180].map((r, i) => h`<circle cx="210" cy="95" r="${r}" style="--i:${i}"/>`)}</svg>
      <span class="ag6 ag6a"><img src="icon.svg?v=78875de8ff" alt=""></span><span class="ag7" aria-hidden="true">${st === 'on' ? icon('relay') : st === 'busy' ? h`<i></i><i></i><i></i>` : icon(st === 'no' ? 'x' : 'plug')}</span><span class="ag6 ag6b">${mark(a.id)}</span></div>
    <div class="ag8" data-k="d${a.id}"><header><div><h2>ANTOPIA + ${a.name}</h2><p class="row small"><a class="mute" href="${a.url}" target="_blank" rel="noopener noreferrer">${site(a)}</a>${badge(busy ? 'info' : on ? 'ok' : a.state === 'signed-out' ? 'warn' : '', word, busy)}</p></div>
        ${on || a.state === 'off' ? h`<input type="checkbox" class="switch" data-act="useit" data-id="${a.id}" ${on ? 'checked' : ''} ${busy ? 'disabled' : ''} aria-label="Use ${a.name}" title="${on ? 'Turn it off here. Its sign-in stays' : 'Use it again'}">` : ''}</header>
      <ul>${can(a).map(x => h`<li>${icon('check')}${x}</li>`)}</ul>
      ${on ? record(a) : a.state === 'signed-out' ? h`<p class="ag9">${a.signin}, then connect. It uses your ${by(a)}.</p>` : a.id === 'local' && a.state === 'missing' ? h`<p class="ag9">Start Ollama or LM Studio with a model that can use tools. Give it a context of 64k, then connect.</p>` : a.state === 'missing' ? h`<p class="ag9">Install it and sign in with your ${by(a)}, then connect.</p>` : ''}
      ${on && a.models.length ? h`<label class="agu"><span>Usual model</span><span class="sel"><select data-pick="usual" data-id="${a.id}" aria-label="Usual model for ${a.name}"><option value="" data-note="Whatever ${a.name} is set to">Its own default</option>${a.models.map(m => h`<option value="${m}" ${m === usual(a.id) ? 'selected' : ''}>${modelName(m)}</option>`)}</select>${icon('down')}</span></label>` : ''}
      <footer>${on ? h`<label class="agn" title="Its agents always use this name">${(S.settings.called || {})[a.id] ? ant(S.settings.called[a.id], 15) : icon('pen')}<input type="text" data-platform="${a.id}" class="ownname" value="${(S.settings.called || {})[a.id] || ''}" placeholder="Next free name" maxlength="24" aria-label="Name for ${a.name}"></label><button class="btn go push" data-act="useagent" data-id="${a.id}">New chat</button>`
    : a.state === 'off' ? '' : h`<button class="btn go" data-act="joinit" data-id="${a.id}" ${busy ? 'disabled' : ''}>${busy ? 'Connecting…' : 'Connect'}</button>${a.state === 'signed-out' ? h`<button class="btn" data-act="linkfor" data-id="${a.id}">Sign in</button>` : h`<a class="btn" href="${a.url}" target="_blank" rel="noopener noreferrer">How to install${icon('out')}</a>`}${G1.done === a.id ? h`<span class="small bad" role="status">Still not found on this computer</span>` : ''}`}</footer></div>`
}

export function agents() {
  const on = S.agents.filter(usable), a = chosenAgent()
  return h`<div class="page wide ${G1.view === 'join' ? 'agx' : ''}"><header class="bar1"><h1 class="sr">Agents</h1><div class="glide seg" role="group" aria-label="View">${[['join', 'Connections'], ['names', 'Bot'], ['score', 'Performance']].map(([k, w]) => h`<button data-act="agview" data-v="${k}" aria-pressed="${G1.view === k}">${w}</button>`)}</div>${G1.view === 'score' ? '' : G1.view === 'names' ? '' : h`<label class="bq push">${icon('search')}<input type="text" id="agq" data-in="agq" placeholder="Search agents" autocomplete="off" value="${G1.q}" aria-label="Search agents"></label><button class="btn" data-act="recheck" ${G1.busy ? 'disabled' : ''}>Check again</button>`}</header>
    ${G1.view === 'score' ? score() : G1.view === 'names' ? bots() : h`<section class="ag1">
      <div class="ag2" role="listbox" aria-label="Agents">${groups().map(([w, l]) => h`<div data-k="${w}"><h3>${w}</h3>${l.map(x => h`<button role="option" data-act="agsel" data-id="${x.id}" data-k="${x.id}" aria-selected="${x.id === a?.id}"><span class="agl">${mark(x.id)}</span><span><b class="cut">${x.name}</b><small class="cut">${by(x)}</small></span></button>`)}</div>`)}${a ? '' : h`<p class="mute small" style="padding:14px">No agent has that name.</p>`}</div>
      <div class="agp">${a ? pair(a) : ''}</div>
      <footer class="small mute">Each uses its own account<span class="push">${keys('↑ ↓')}Move</span><span>${keys('Enter')}${a && usable(a) ? 'New chat' : 'Connect'}</span></footer></section>`}</div>`
}
