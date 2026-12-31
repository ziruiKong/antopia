// Give the manager a goal, then edit its plan before anyone starts.
import { h, icon, money } from './core.js?v=bcac9351b3'
import { S, agent, mark, usable } from './store.js?v=bcac9351b3'

export const P = { goal: '', repo: '', info: null, engine: '', model: '', menu: null, look: null, busy: null, plan: null, answer: null, demo: false }
/** The agent new work goes to: your last choice, else the first one that is ready. */
export const chosen = () => P.engine ? agent(P.engine) : S.agents.find(a => a.id === localStorage.engine && usable(a)) || S.agents.find(a => a.state === 'ready') || S.agents.find(usable) || agent('claude')

/** Agent and model in one menu: agents on the left, what they offer on the right. */
function picker(where, id, model) {
  const open = P.menu === where, a = agent(id), look = agent(P.look || id)
  const list = [...S.agents].sort((x, y) => usable(y) - usable(x))
  return h`<span class="anchor" data-k="pick${where}"><button class="btn" data-act="menu" data-v="${where}" data-id="${id}" aria-expanded="${open}">${mark(id, !usable(a))}${a.name}${model ? h`<span class="mute">${model}</span>` : ''}${icon('down')}</button>
    ${open ? h`<div class="menu glass" role="dialog" aria-label="Choose an agent"><div>${list.map(x => h`<button class="mi" data-act="look" data-id="${x.id}" aria-pressed="${x.id === look.id}">${mark(x.id, !usable(x))}<span class="cut ${usable(x) ? '' : 'mute'}">${x.name}</span></button>`)}</div>
      <div>${usable(look) ? h`${['', ...look.models].map(m => h`<button class="mi" data-act="engine" data-v="${where}" data-id="${look.id}" data-model="${m}" aria-pressed="${look.id === id && m === (model || '')}"><span class="cut">${m || 'Its own default model'}</span>${look.id === id && m === (model || '') ? icon('check') : ''}</button>`)}${look.state === 'installed' ? h`<p class="mute small" style="padding:8px 9px">Found here. Whether it is signed in shows when it starts.</p>` : ''}`
      : h`<div style="padding:8px 9px;display:grid;gap:10px">${needs(look)}<a class="link" href="#/agents">All agents</a></div>`}</div></div>` : ''}</span>`
}
export const needs = a => a.state === 'missing' ? h`<span class="mute">Not on this computer.</span>` : h`<span class="you">${a.signin}</span>`


/** Tasks that share a file with no order between them. */
export function overlaps(tasks) {
  const before = (a, b, seen = new Set()) => tasks[b].after.some(x => x === a || !seen.has(x) && (seen.add(x), before(a, x, seen)))
  const out = []
  tasks.forEach((x, i) => tasks.forEach((y, j) => {
    if (j <= i || before(i, j) || before(j, i)) return
    const both = x.files.filter(f => y.files.includes(f))
    if (both.length) out.push([i, j, both])
  }))
  return out
}

export const WHY = { missing: 'That folder does not exist.', 'not-git': 'That folder is not a Git repository.', 'no-commit': 'That repository has no commit yet. Make one first.' }
export const plan = () => h`<div class="page slim">${edit()}</div>`

function edit() {
  const ts = P.plan.tasks, clash = overlaps(ts), a = chosen()
  const first = ts.filter(t => !t.after.length).length
  return h`<header class="bar1"><h1>${ts.length === 1 ? 'One agent is enough' : `${ts.length} agents, ${first} at once`}</h1><span class="mute cut" title="${P.goal}">${P.goal}</span>${P.plan.cost ? h`<span class="mute num push">Planning cost ${money(P.plan.cost)}</span>` : ''}</header>${P.plan.reason ? h`<p class="mute" style="margin:0 0 16px">${P.plan.reason}</p>` : ''}
    ${clash.map(([a, b, f]) => h`<div class="banner">${icon('warn')}<span style="flex:1">“${ts[a].title}” and “${ts[b].title}” both change ${f.join(', ')}. Side by side they may conflict.</span><button class="btn" data-act="serial" data-a="${a}" data-b="${b}">Do them in order</button></div>`)}
    ${ts.map((t, i) => h`<div class="pt" data-k="p${t.key}">
      <div class="row"><input type="text" class="title" data-in="title" data-i="${i}" value="${t.title}" aria-label="Title">${P.demo ? '' : picker(String(i), t.engine || a.id, t.engine ? t.model : P.model)}${ts.length > 1 ? h`<button class="btn quiet" data-act="drop" data-i="${i}" aria-label="Remove ${t.title}">${icon('x')}</button>` : ''}</div>
      <label class="lab">What the agent is told<textarea data-in="prompt" data-i="${i}" rows="3">${t.prompt}</textarea></label>
      <div class="fields"><label>Files it should touch<input type="text" class="mono" data-in="files" data-i="${i}" value="${t.files.join(', ')}" placeholder="Any"></label>
      <label>Check to run when it finishes<input type="text" class="mono" data-in="check" data-i="${i}" value="${t.check}" placeholder="None"></label></div>
      ${i ? h`<div class="row wrap small" style="gap:14px"><span class="mute">Starts after merging</span>${ts.slice(0, i).map((o, j) => h`<label class="tick"><input type="checkbox" data-act="after" data-i="${i}" data-j="${j}" ${t.after.includes(j) ? 'checked' : ''}>${o.title}</label>`)}</div>` : ''}</div>`)}
    <div class="decide glass" data-lens="decide"><button class="btn go" data-act="launch" ${P.busy ? 'disabled' : ''}>${P.busy ? 'Starting…' : ts.length === 1 ? 'Send the agent' : `Send ${ts.length} agents`}</button>${P.demo ? '' : h`<button class="btn" data-act="addtask">${icon('plus')}Add a task</button>`}<button class="btn quiet" data-act="replan">Start over</button>
    <span class="mute small push" style="padding-right:8px">${S.settings.limit ? `Up to ${S.settings.limit} of one platform at once` : 'All that can start at once do'}</span></div>`
}
