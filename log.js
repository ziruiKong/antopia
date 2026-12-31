// What was done in a colony, day by day: who said yes, what it changed, and the way back.
import { ago, clock, dur, h, icon, many, money, now } from './core.js?v=57a86d63bd'
import { S, agent, changed, mark, mine } from './store.js?v=57a86d63bd'

export const LG = { only: 'all', q: '', at: '' }
const cost = t => t.cost || t.est
/** The start of the day a time falls in, and what that day is called. */
export const dayOf = t => new Date(t * 1000).setHours(0, 0, 0, 0) / 1000
export const dayName = t => { const n = Math.round((dayOf(now()) - dayOf(t)) / 86400); return n < 1 ? 'Today' : n < 2 ? 'Yesterday' : new Date(t * 1000).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'short' }) }
function rows() {
  const ts = new Map(mine().map(t => [t.id, t])), out = []
  for (const r of S.decisions || []) {
    const t = ts.get(r.task_id); if (!t || r.kind === 'review' && r.choice === 'merge') continue
    const own = r.via === 'rule', no = r.choice === 'deny'
    out.push({ id: 'd' + r.t, t: r.t, k: own ? 'own' : no ? 'no' : 'you', what: r.what || t.title, code: !!r.tool, task: t, r, by: own ? 'On its own' : no ? 'You denied' : ['question', 'show'].includes(r.kind) ? 'You answered' : r.kind === 'review' ? 'You reviewed' : 'You approved' })
  }
  for (const t of ts.values()) {
    const p = t.phases.filter(p => p[1] === 'merged').at(-1); if (!p) continue
    const r = (S.decisions || []).find(r => r.task_id === t.id && r.kind === 'review' && r.choice === 'merge')
    out.push({ id: 'm' + t.id, t: p[0], k: r ? 'you' : 'own', merge: true, undone: !!t.undone, what: `Merged into ${t.base_branch || 'main'}`, task: t, r, by: r ? 'You approved' : 'On its own' })
  }
  return out.sort((a, b) => b.t - a.t)
}
const PICK = { all: () => true, own: x => x.k === 'own', you: x => x.k !== 'own', undone: x => x.undone }
const undo = x => x.merge && !x.undone && x.task.state === 'merged' ? h`<button class="btn" data-act="undo" data-id="${x.task.id}">${icon('undo')}Undo</button>` : ''
const line = (w, v) => h`<dt>${w}</dt><dd>${v}</dd>`
function side(x) {
  const t = x.task, n = k => t.changed.reduce((a, f) => a + f[k], 0), w = x.r?.waited_s
  return h`<aside class="lg4" data-k="side${x.id}"><div class="lg8"><header><span class="lg9">${icon(x.merge ? 'check' : x.k === 'own' ? 'gate' : 'you')}${x.by}<time class="num">${dayName(x.t)} ${clock(x.t)}</time></span><button class="tool" data-act="lgat" data-v="-" aria-label="Close" title="Close">${icon('x')}</button></header>
    ${x.code ? h`<p class="lgq">Ran<code>${x.what}</code></p>` : h`<h3>${x.what}</h3>`}
    <dl>${line('Agent', h`${mark(t.engine)}${agent(t.engine).name}`)}${line('Task', h`<a href="#/task/${t.id}">${t.title}</a>`)}${cost(t) ? line('Task cost', h`<span class="num">${money(cost(t))}</span>`) : ''}</dl>
    ${x.merge ? h`<h4>What changed</h4><div class="lg5">${t.changed.slice(0, 6).map(f => h`<a data-k="${f.path}" href="#/task/${t.id}/files" class="cut">${icon('file')}<span class="cut">${f.path}</span><span class="num push lgn"><i class="up">+${f.add}</i> <i class="dn">−${f.del}</i></span></a>`)}${t.changed.length > 6 ? h`<small class="mute">${many(t.changed.length - 6, 'more file')}, <span class="num">+${n('add')} −${n('del')}</span> in all</small>` : ''}</div>` : ''}
    <h4>Why it could</h4><div class="lg5"><a href="#/approvals">${icon(x.k === 'own' ? 'gate' : 'you')}<span class="lgw"><span>${x.k === 'own' ? x.merge ? 'It passed every check you set' : 'A rule of yours lets this pass' : x.by}</span>${w >= 1 && x.k !== 'own' ? h`<small class="num">after ${dur(w)}</small>` : ''}</span>${icon('right')}</a></div>
    ${x.undone ? h`<h4>Taken back</h4><div class="lg5"><p>${icon('undo')}<span class="lgw">The merge was undone with a new commit</span></p></div>` : undo(x) ? h`<footer>${undo(x)}</footer>` : ''}</div></aside>`
}
// what was done, in two words, and what it was done to
const DID = [[/Bash|Shell|Exec|Check/i, 'Ran a command'], [/^(Edit|MultiEdit|Write|NotebookEdit)/, 'Changed a file'], [/^Read/, 'Read a file'], [/WebSearch/, 'Searched the web'], [/Web|surf/i, 'Opened a page'], [/desk/i, 'Used a program'], [/^page/i, 'Used this page'], [/^mcp__([^_]+)/, m => `Used ${m[1]}`]]
// ANTOPIA's own tools go by what they do, not by where they lie on the disk
const OWN = [[/[\\/]surf\.py"?\s*/, 'Used its browser'], [/[\\/]desk\.py"?\s*/, 'Used a program'], [/[\\/]page\.py"?\s*/, 'Used this page'], [/[\\/]look\.py"?\s*/, 'Looked at a page']]
const own1 = x => { for (const [re, w] of OWN) { const m = re.exec(x.what || ''); if (m) return [w, x.what.slice(m.index + m[0].length)] } }
const near = w => /^[A-Za-z]:[\\/]\S+$/.test(w) ? w.split(/[\\/]/).slice(-2).join('/') : w
const since = t => ago(t).replace(/ \d\ds /, ' ').replace(/(\dh) 00m/, '$1')
const verb = x => { if (x.merge) return 'Merged'; if (own1(x)) return own1(x)[0]; const r = x.r; if (r.kind === 'question') return 'Answered a question'; if (r.kind === 'show') return 'Looked at what it showed'; if (r.kind === 'review') return x.k === 'no' ? 'Sent back' : 'Reviewed'; for (const [re, w] of DID) { const m = re.exec(r.tool || ''); if (m) return typeof w === 'string' ? w : w(m) } return x.k === 'no' ? 'Asked to go on' : x.k === 'own' ? 'Went ahead with' : 'Allowed' }
const row = (x, on) => h`<div class="lgr ${on ? 'on' : ''} ${x.undone ? 'was' : ''} ${x.k === 'no' ? 'nope' : ''}" data-k="${x.id}"><button data-act="lgat" data-v="${x.id}" aria-pressed="${on}"><span class="lgk">${mark(x.task.engine)}</span><span class="lgt"><span class="cut"><b>${verb(x)}</b><span>${x.merge ? x.task.title : x.code ? h`<code>${own1(x)?.[1] ?? near(x.what)}</code>` : near(x.what)}</span></span><small class="cut">${x.merge ? h`<s>${(x.task.branch || '').replace(/^antopia\//, '')}</s><i>→</i><em>${x.task.base_branch || 'main'}</em>` : h`${x.by}${x.task.title === x.what ? '' : h` · ${x.task.title}`}`}</small></span><time class="num">${x.undone ? 'Undone' : x.k === 'no' ? 'Denied' : h`${since(x.t)} · ${agent(x.task.engine).name}`}</time></button>${undo(x)}</div>`
export function actions() {
  if (!S.decisions) return ''
  const all = rows(); if (!all.length) return ''
  const q = LG.q.trim().toLowerCase(), l = all.filter(PICK[LG.only]).filter(x => !q || (x.what + ' ' + x.task.title).toLowerCase().includes(q)).slice(0, 120), at = LG.at === '-' ? null : l.find(x => x.id === LG.at) || null, days = new Map()
  for (const x of l) { const d = dayOf(x.t); days.has(d) || days.set(d, []); days.get(d).push(x) }
  return h`<section class="lg0" data-k="log"><header class="lgh">${icon('log')}<h2>Ledger</h2><span class="mute cut">${mine().at(-1)?.repo_name || ''}</span><span class="push num"><b>${all.length}</b> ${all.length === 1 ? 'change' : 'changes'}</span>${all.some(x => x.undone) ? h`<span class="num"><b>${all.filter(x => x.undone).length}</b> undone</span>` : ''}</header><header><div class="glide seg" role="group" aria-label="Show">${[['all', 'All'], ['own', 'On its own'], ['you', 'By you'], ['undone', 'Undone']].map(([k, w]) => { const n = all.filter(PICK[k]).length; return n || k === 'all' ? h`<button data-act="lgonly" data-v="${k}" aria-pressed="${LG.only === k}">${w}<span class="num">${n}</span></button>` : '' })}</div><label class="bq push">${icon('search')}<input type="text" id="lgq" data-in="lgq" value="${LG.q}" placeholder="Search" aria-label="Search what was done" autocomplete="off"></label></header>
    <div class="lg1 ${at ? 'two' : ''}"><div class="lg2">${[...days].map(([d, x]) => h`<div data-k="${d}">${days.size > 1 ? h`<p class="lg3"><b>${dayName(d)}</b></p>` : ''}<div class="lgc">${x.map(x => row(x, at === x))}</div></div>`)}${l.length ? '' : h`<p class="mute lg6">Nothing matches.</p>`}</div>${at ? side(at) : ''}</div></section>`
}
export const LOGACT = { lgonly(e, d) { LG.only = d.v; LG.at = ''; changed() }, lgat(e, d) { LG.at = d.v; changed() } }
export const LOGIN1 = { lgq: v => { LG.q = v; changed() } }
