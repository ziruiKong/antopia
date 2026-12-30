// The top bar: what you have open, as tabs. A task or a past session opens one; it stays until you close it.
import { h, icon, roll } from './core.js'
import { E } from './around.js'
import { S, face, mark, plat, queue } from './store.js'
import { called, seek } from './trace.js'
import { F } from './files.js'
import { missing } from './connect.js'

let open = []
try { open = JSON.parse(localStorage.tabs || '[]') } catch { }
const keep = () => { localStorage.tabs = JSON.stringify(open) }
const same = (a, b) => a.at === b.at && a.id === b.id

/** So many stay readable side by side. */
const MOST = 8
/** What you wanted to open when there was no room for it. */
export const full = { want: null }
const nameOf = o => S.tasks[o.id]?.title || (o.at === 'traces' && seek(o.id) ? called(seek(o.id))[0] : o.name || 'Past session')
const signOf = o => S.tasks[o.id] ? mark(plat(S.tasks[o.id]).id) : o.at === 'traces' && seek(o.id) ? mark(seek(o.id).by) : icon('trace')

/** Called on every arrival: a page of its own gets a tab, and keeps the last place you were in it.
    False when all places are taken: then you choose which one makes room. */
export function visit(route, hash) {
  const [at, id] = route
  if (S.ready) open = open.filter(o => o.at !== 'task' || S.tasks[o.id])
  full.want = null
  if (!id || at !== 'task' && at !== 'traces') return true
  const x = open.find(o => same(o, { at, id }))
  if (x) x.hash = hash
  else if (open.length >= MOST) { full.want = { at, id, hash }; return false }
  else open.push({ at, id, hash })
  keep()
  return true
}
/** Closes one tab for the page that waits, and says where that page is. */
export function makeRoom(i) { const w = full.want; full.want = null; open.splice(i, 1); keep(); return w?.hash }
const noRoom = route => full.want ? h`<div class="ful0" role="alertdialog" aria-label="No room for another tab" data-k="full"><header><b>${MOST} tabs are open</b><button class="tool" data-act="fullno" aria-label="Leave them open">${icon('x')}</button></header><p class="mute">Close one to open <b>${nameOf(full.want)}</b></p>
    <div>${open.map((o, i) => h`<button class="ful1" data-act="fullgo" data-i="${i}" data-k="${o.at}${o.id}">${signOf(o)}<span class="cut">${nameOf(o)}</span>${o.at === route[0] && o.id === route[1] ? h`<small class="mute">You are here</small>` : S.tasks[o.id]?.state === 'running' ? h`<i class="spin"></i>` : ''}${icon('x')}</button>`)}</div></div>` : ''
/** The tab of an old conversation becomes the tab of the work that goes on from it. */
export function swap(at, id, to, next) { const x = open.find(o => same(o, { at, id })); if (x) { Object.assign(x, { at: to, id: next, hash: `#/${to}/${next}/talk` }); keep() } }
/** Where to go when the tab you are on is closed: its neighbour, else the colony. */
export function closeTab(i, route) {
  const x = open[i]
  if (!x) return null
  const here = same(x, { at: route[0], id: route[1] })
  open.splice(i, 1); keep()
  return here ? (open[Math.min(i, open.length - 1)]?.hash || '#/') : null
}

export function bar(route, slim) {
  const q = queue(), t = route[0] === 'task' && S.tasks[route[1]]
  if (S.ready) open = open.filter(o => o.at !== 'task' || S.tasks[o.id])
  return h`<header class="strip"><button class="tool" data-act="slim" aria-label="${slim ? 'Show' : 'Hide'} the sidebar" data-keys="Ctrl B">${icon('side')}</button>
    <nav class="tabs" aria-label="Open">${open.map((o, i) => {
    const on = o.at === route[0] && o.id === route[1], k = S.tasks[o.id], info = o.at === 'traces' && seek(o.id), name = k ? k.title : info ? called(info)[0] : o.name || 'Past session'
    if (info && o.name !== name) { o.name = name; keep() }
    return h`<span class="tab" data-k="${o.at}${o.id}" ${on ? 'data-on' : ''}><a href="${o.hash}" title="${name}" ${on ? h`aria-current="page"` : ''}>${k ? face(k) : info ? mark(info.by) : icon('trace')}<span class="cut">${name}</span>${k?.pending.length ? h`<i class="dot waiting"></i>` : k?.state === 'running' ? h`<i class="spin"></i>` : ''}</a><button class="x" data-act="shuttab" data-i="${i}" aria-label="Close ${name}">${icon('x')}</button></span>`
  })}<button class="tool" data-act="newchat" aria-label="New chat" data-keys="N">${icon('plus')}</button></nav>${noRoom(route)}
    <div class="row push" style="gap:4px;flex:none">${missing() || q.length ? h`<span class="nds">${missing() ? h`<button data-act="linkshow" data-k="l">${icon('plug')}Not connected</button>` : ''}${q.length ? h`<button data-act="nextup" data-ant="*" data-k="n" data-keys="J" class="up1 ${q.some(x => x.kind !== 'review') ? 'hot' : ''}" aria-label="${q.length} waiting for you. Go to the one that has waited longest"><span class="up2" aria-hidden="true">${[...new Map(q.map(x => [x.t.id, x.t])).values()].slice(0, 3).map(t => h`<i data-k="${t.id}">${mark(plat(t).id)}</i>`)}</span><span>${q[0].kind === 'review' ? 'Review' : q[0].kind === 'question' ? 'Answer' : q[0].kind === 'permission' ? 'Allow' : 'Decide'}</span>${q.length > 1 ? h`<b class="num">${roll(q.length)}</b>` : ''}${icon('right')}</button>` : ''}</span>` : ''}
      <button class="tool" data-act="palette" aria-label="Search" data-keys="Ctrl K">${icon('search')}</button>
      ${t && t.state !== 'queued' ? h`<button class="tool" data-act="env" aria-pressed="${E.on && !F.on}" aria-label="Around this task" title="Branch, helpers and limits">${icon('list')}</button>` : ''}${t && t.state !== 'queued' ? h`<button class="tool" data-act="files" data-v="on" aria-pressed="${F.on}" aria-label="Files" data-keys="Ctrl J">${icon('panel')}</button>` : ''}</div></header>`
}
