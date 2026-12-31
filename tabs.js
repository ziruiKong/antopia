// The top bar: what you have open, as tabs. A task or a past session opens one; it stays until you close it.
import { talk } from './sayit.js?v=1fc1f17d13'
import { newer } from './update.js?v=1fc1f17d13'
import { speaking } from './voice.js?v=1fc1f17d13'
import { h, icon, roll } from './core.js?v=1fc1f17d13'
import { E } from './around.js?v=1fc1f17d13'
import { S, face, mark, plat, queue } from './store.js?v=1fc1f17d13'
import { called, seek } from './trace.js?v=1fc1f17d13'
import { F } from './files.js?v=1fc1f17d13'
import { missing } from './connect.js?v=1fc1f17d13'
import { termGone, termName, termSign, shutTerm } from './term.js?v=1fc1f17d13'

let open = []
try { open = JSON.parse(localStorage.tabs || '[]') } catch { }
const keep = () => { localStorage.tabs = JSON.stringify(open) }
const same = (a, b) => a.at === b.at && a.id === b.id

/** So many stay readable side by side. The rest wait in a list, which holds them all. */
const SHOWN = 5
export const more = { on: false }
const nameOf = o => o.at === 'term' ? termName(o.id) : S.tasks[o.id]?.title || (o.at === 'traces' && seek(o.id) ? called(seek(o.id))[0] : o.name || 'Past session')
const signOf = o => o.at === 'term' ? termSign(o.id) : S.tasks[o.id] ? mark(plat(S.tasks[o.id]).id) : o.at === 'traces' && seek(o.id) ? mark(seek(o.id).by) : icon('trace')

/** Called on every arrival: a page of its own gets a tab, and keeps the last place you were in it. */
export function visit(route, hash) {
  const [at, id] = route
  if (S.ready) open = open.filter(o => o.at === 'term' ? !termGone(o.id) || o.id === id : o.at !== 'task' || S.tasks[o.id])
  more.on = false
  if (!id || !['task', 'traces', 'term'].includes(at)) return
  const x = open.find(o => same(o, { at, id }))
  if (x) x.hash = hash; else open.push({ at, id, hash })
  keep()
}
/** The ones in the bar: the first few, and always the one you are on. */
const front = route => {
  const l = open.map((o, i) => [o, i]), at = l.findIndex(([o]) => o.at === route[0] && o.id === route[1])
  return at < SHOWN ? l.slice(0, SHOWN) : [...l.slice(0, SHOWN - 1), l[at]]
}
const list = route => open.length > SHOWN ? h`<span class="ful2"><button class="tool" data-act="moretabs" aria-expanded="${more.on}" aria-label="All ${open.length} tabs" title="All tabs"><b class="num">${open.length}</b>${icon('down')}</button>${more.on ? h`<div class="ful0" data-k="more">${open.map((o, i) => { const on = o.at === route[0] && o.id === route[1], k = S.tasks[o.id]; return h`<div class="ful1" data-k="${o.at}${o.id}" ${on ? 'data-on' : ''}><a href="${o.hash}" ${on ? h`aria-current="page"` : ''}>${signOf(o)}<span class="cut">${nameOf(o)}</span>${k?.pending.length ? h`<i class="dot waiting"></i>` : k?.state === 'running' ? h`<i class="spin"></i>` : ''}</a><button class="x" data-act="shuttab" data-i="${i}" aria-label="Close ${nameOf(o)}">${icon('x')}</button></div>` })}</div>` : ''}</span>` : ''
/** The tab of an old conversation becomes the tab of the work that goes on from it. */
export function swap(at, id, to, next) { const x = open.find(o => same(o, { at, id })); if (x) { Object.assign(x, { at: to, id: next, hash: `#/${to}/${next}/talk` }); keep() } }
/** Where to go when the tab you are on is closed: its neighbour, else the colony. */
export function closeTab(i, route) {
  const x = open[i]
  if (!x) return null
  const here = same(x, { at: route[0], id: route[1] })
  open.splice(i, 1); keep()
  if (x.at === 'term') shutTerm(x.id)
  return here ? (open[Math.min(i, open.length - 1)]?.hash || '#/') : null
}

export function bar(route, slim) {
  const q = queue(), t = route[0] === 'task' && S.tasks[route[1]]
  if (S.ready) open = open.filter(o => o.at === 'term' ? !termGone(o.id) : o.at !== 'task' || S.tasks[o.id])
  return h`<header class="strip"><button class="tool" data-act="slim" aria-label="${slim ? 'Show' : 'Hide'} the sidebar" data-keys="Ctrl B">${icon('side')}</button>
    <nav class="tabs" aria-label="Open">${front(route).map(([o, i]) => {
    const on = o.at === route[0] && o.id === route[1], k = S.tasks[o.id], info = o.at === 'traces' && seek(o.id), name = o.at === 'term' ? termName(o.id) : k ? k.title : info ? called(info)[0] : o.name || 'Past session'
    if (info && o.name !== name) { o.name = name; keep() }
    return h`<span class="tab" data-k="${o.at}${o.id}" ${on ? 'data-on' : ''}><a href="${o.hash}" title="${name}" aria-label="${name}" ${on ? h`aria-current="page"` : ''}>${k ? face(k) : signOf(o)}<span class="cut">${name}</span>${k?.pending.length ? h`<i class="dot waiting"></i>` : k?.state === 'running' ? h`<i class="spin"></i>` : ''}</a><button class="x" data-act="shuttab" data-i="${i}" aria-label="Close ${name}">${icon('x')}</button></span>`
  })}${list(route)}<button class="tool" data-act="newchat" aria-label="New chat" data-keys="N">${icon('plus')}</button></nav>
    <div class="row push" style="gap:4px;flex:none">${speaking()}${slim || route[0] === 'settings' ? newer() : ''}${missing() || q.length ? h`<span class="nds">${missing() ? h`<button data-act="linkshow" data-k="l">${icon('plug')}Not connected</button>` : ''}${q.length ? h`<button data-act="nextup" data-ant="*" data-k="n" class="up1 ${q.some(x => x.kind !== 'review') ? 'hot' : ''}" aria-label="${q.length} waiting for you. Go to the one that has waited longest"><span class="up2" aria-hidden="true">${[...new Map(q.map(x => [x.t.id, x.t])).values()].slice(0, 3).map(t => h`<i data-k="${t.id}">${mark(plat(t).id)}</i>`)}</span><span>${q[0].kind === 'review' ? 'Review' : q[0].kind === 'question' ? 'Answer' : q[0].kind === 'permission' ? 'Allow' : 'Decide'}</span>${q.length > 1 ? h`<b class="num">${roll(q.length)}</b>` : ''}${icon('right')}</button>` : ''}</span>` : ''}
      ${talk()}${S.terms ? h`<a class="tool" href="#/term" aria-label="Terminal" data-keys="${'Ctrl `'}" ${route[0] === 'term' && !route[1] ? h`aria-current="page"` : ''}>${icon('terminal')}</a>` : ''}<button class="tool" data-act="palette" aria-label="Search" data-keys="Ctrl K">${icon('search')}</button>
      ${t && t.state !== 'queued' ? h`<button class="tool" data-act="files" data-v="on" aria-pressed="${F.out}" aria-label="Files" data-keys="Ctrl J">${icon('panel')}</button>` : ''}</div></header>`
}
