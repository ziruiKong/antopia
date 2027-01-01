// The top bar: what you have open, as tabs. A task or a past session opens one; it stays until you close it.
import { talk } from './sayit.js?v=c612ddfb7f'
import { newer } from './update.js?v=8d66fc7580'
import { speaking } from './voice.js?v=60a706709e'
import { h, icon, roll } from './core.js?v=d3e30099f3'
import { E } from './around.js?v=07387cf5a8'
import { S, face, mark, plat, queue } from './store.js?v=7a4e8536ff'
import { called, seek } from './trace.js?v=c062c1382b'
import { F } from './files.js?v=4f69d4cc13'
import { missing } from './connect.js?v=0fc7b558f5'
import { termGone, termName, termSign, shutTerm } from './term.js?v=f4e0ef108a'
import { noteGone, noteName } from './vault.js?v=2c3789a0a2'
import { texGone, texName } from './tex.js?v=353a81c71d'
import { PANE } from './split.js?v=63e6fe13f0'
import { seeName, seeOwner, seeSign, shutWeb, webGone, webName, webSign } from './surf.js?v=1270a5b4d8'

let open = []
try { open = JSON.parse(localStorage.tabs || '[]') } catch { }
const keep = () => { if (!PANE) localStorage.tabs = JSON.stringify(open) }
const same = (a, b) => a.at === b.at && a.id === b.id

/** So many stay readable side by side. The rest wait in a list, which holds them all. */
const SHOWN = 5
export const more = { on: false }
const nameOf = o => o.at === 'term' ? termName(o.id) : o.at === 'web' ? webName(o.id) : o.at === 'note' ? noteName(o.id) : o.at === 'see' ? seeName(o.id) : o.at === 'tex' ? texName(o.id) : S.tasks[o.id]?.title || (o.at === 'traces' && seek(o.id) ? called(seek(o.id))[0] : o.name || 'Past session')
/** Whether what a tab shows is gone. */
const gone = o => o.at === 'term' ? termGone(o.id) : o.at === 'web' ? webGone(o.id) : o.at === 'note' ? noteGone(o.id) : o.at === 'see' ? !seeOwner(o.id) : o.at === 'tex' ? texGone(o.id) : o.at === 'task' && !S.tasks[o.id]
const signOf = o => o.at === 'term' ? termSign(o.id) : o.at === 'web' ? webSign(o.id) : o.at === 'note' ? icon('doc') : o.at === 'see' ? seeSign(o.id) : o.at === 'tex' ? icon('doc') : S.tasks[o.id] ? mark(plat(S.tasks[o.id]).id) : o.at === 'traces' && seek(o.id) ? mark(seek(o.id).by) : icon('trace')

/** Called on every arrival: a page of its own gets a tab, and keeps the last place you were in it. */
export function visit(route, hash) {
  const [at, id] = route
  if (S.ready) open = open.filter(o => !gone(o) || ['term', 'web'].includes(o.at) && o.id === id)
  more.on = false
  if (!id || !['task', 'traces', 'term', 'web', 'see', 'tex', 'note'].includes(at)) return
  const x = open.find(o => same(o, { at, id }))
  if (x) x.hash = hash; else {
    // a page stands right after the conversation it came from
    const from = at === 'see' || at === 'tex' ? open.findLastIndex(o => o.id === id.split('|')[0] || ['see', 'tex'].includes(o.at) && o.id.split('|')[0] === id.split('|')[0]) : -1
    open.splice(from < 0 ? open.length : from + 1, 0, { at, id, hash })
  }
  keep()
}
/** The ones in the bar: the first few, and always the one you are on. */
const front = route => {
  const l = open.map((o, i) => [o, i]), at = l.findIndex(([o]) => o.at === route[0] && o.id === route[1])
  return at < SHOWN ? l.slice(0, SHOWN) : [...l.slice(0, SHOWN - 1), l[at]]
}
const KINDS = [['Chats', o => o.at === 'task' || o.at === 'traces'], ['Web', o => o.at === 'web'], ['Files', o => ['see', 'note'].includes(o.at)], ['Terminals', o => o.at === 'term']]
const row = (o, i, route) => { const on = o.at === route[0] && o.id === route[1], k = S.tasks[o.id]; return h`<div class="ful1" data-k="${o.at}${o.id}" ${on ? 'data-on' : ''}><a href="${o.hash}" title="${nameOf(o)}" ${on ? h`aria-current="page"` : ''}><i class="fsg">${signOf(o)}</i><span class="cut">${nameOf(o)}</span>${k?.pending.length ? h`<i class="dot waiting"></i>` : k?.state === 'running' ? h`<i class="spin"></i>` : ''}</a><button class="x" data-act="shuttab" data-i="${i}" aria-label="Close ${nameOf(o)}" title="Close">${icon('x')}</button></div>` }
const list = route => {
  if (open.length <= SHOWN) return ''
  const all = open.map((o, i) => [o, i]), sets = KINDS.map(([n, is]) => [n, all.filter(([o]) => is(o))]).filter(x => x[1].length)
  /** Its list stays inside the window, wherever the button stands. */
  const beside = () => { const b = document.querySelector('.ful2')?.getBoundingClientRect(), w = Math.min(320, innerWidth - 24); return b ? Math.round(Math.max(12 - b.left, Math.min(0, innerWidth - 12 - w - b.left))) : 0 }
  return h`<span class="ful2"><button class="tool" data-act="moretabs" aria-expanded="${more.on}" aria-label="All ${open.length} tabs" title="All tabs"><b class="num">${open.length}</b>${icon('down')}</button>${more.on ? h`<div class="ful0" data-k="more" style="left:${beside()}px">${sets.map(([n, l]) => h`<div class="fset" role="group" aria-label="${n}" data-k="${n}">${l.map(([o, i]) => row(o, i, route))}</div>`)}</div>` : ''}</span>`
}
const had = {}
/** A page an agent makes while you watch gets its tab at once, behind the one you are on. */
export function offer(t, path, at) {
  const old = had[t.id], id = t.id + '|' + path
  had[t.id] = path
  if (old == null || old === path || !path || open.some(o => o.at === 'see' && o.id === id)) return
  const i = open.findIndex(o => o.id === t.id)
  open.splice(i < 0 ? open.length : i + 1, 0, { at: 'see', id, hash: at(t.id, path) }); keep()
}
/** The tab of an old conversation becomes the tab of the work that goes on from it. */
export function swap(at, id, to, next) { const x = open.find(o => same(o, { at, id })); if (x) { Object.assign(x, { at: to, id: next, hash: `#/${to}/${next}/talk` }); keep() } }
/** A tab that turns out to show the same as another name for it. */
export function alias(at, id, next) { const x = open.find(o => same(o, { at, id })); if (x) { if (open.some(o => same(o, { at, id: next }))) open.splice(open.indexOf(x), 1); else x.id = next; keep() } }
/** Where to go when the tab you are on is closed: its neighbour, else the colony. */
export function closeTab(i, route) {
  const x = open[i]
  if (!x) return null
  const here = same(x, { at: route[0], id: route[1] })
  open.splice(i, 1); keep()
  if (x.at === 'term') shutTerm(x.id)
  if (x.at === 'web') shutWeb(x.id)
  return here ? (open[Math.min(i, open.length - 1)]?.hash || '#/') : null
}

/** The tabs, for the menu of the right mouse button. */
export const TABS = {
  at: i => open[i], count: () => open.length, name: nameOf, url: o => o.at === 'web' ? S.www?.tabs.find(t => t.id === o.id)?.url || '' : '',
  route: () => location.hash.slice(2).split('/').map(decodeURIComponent),
  shut(which) { let to = null; for (let i = open.length - 1; i >= 0; i--) if (which(open[i], i)) to = closeTab(i, TABS.route()) || to; if (to) { const r = TABS.route(); if (!open.some(o => o.at === r[0] && o.id === r[1])) location.hash = open.at(-1)?.hash || '#/' } },
  pin(i) { const [o] = open.splice(i, 1); o.pin = !o.pin; const n = open.filter(x => x.pin).length; open.splice(n, 0, o); keep() },
  /** What can stand in one place only (a page of the web, a terminal) leaves this side when it goes to the other. */
  leave(i) { const o = open[i], r = TABS.route(); if (!['web', 'term'].includes(o.at) || !same(o, { at: r[0], id: r[1] })) return; location.hash = (open[i + 1] || open[i - 1])?.hash || '#/' },
}
export const nameAt = hash => { const [at, id, x] = hash.slice(2).split('/').map(decodeURIComponent); return at === 'data' && x ? noteName(x) : id && ['task', 'traces', 'term', 'web', 'see', 'tex', 'note'].includes(at) ? nameOf({ at, id }) : '' }

export function bar(route, slim) {
  // The number says how many of the kind it names: what waits for an answer is not added to what waits for a look.
  const wait = queue(), q = wait.filter(x => x.kind === wait[0].kind), t = route[0] === 'task' && S.tasks[route[1]]
  if (S.ready) {
    open = open.filter(o => !gone(o))
    for (const t of S.www?.tabs || []) if (!t.who && !open.some(o => o.at === 'web' && o.id === t.id)) open.push({ at: 'web', id: t.id, hash: '#/web/' + t.id })
  }
  return h`<header class="strip"><button class="tool" data-act="slim" aria-label="${slim ? 'Show' : 'Hide'} the sidebar" data-keys="Ctrl B">${icon('side')}</button>
    <nav class="tabs" aria-label="Open">${front(route).map(([o, i]) => {
    const on = o.at === route[0] && o.id === route[1], k = S.tasks[o.id], info = o.at === 'traces' && seek(o.id), name = ['term', 'web', 'see', 'tex', 'note'].includes(o.at) ? nameOf(o) : k ? k.title : info ? called(info)[0] : o.name || 'Past session'
    if (info && o.name !== name) { o.name = name; keep() }
    return h`<span class="tab" data-k="${o.at}${o.id}" ${on ? 'data-on' : ''}><a href="${o.hash}" title="${name}" aria-label="${name}" ${on ? h`aria-current="page"` : ''}>${k ? face(k) : signOf(o)}<span class="cut">${name}</span>${k?.pending.length ? h`<i class="dot waiting"></i>` : k?.state === 'running' ? h`<i class="spin"></i>` : ''}</a><button class="x ${o.pin ? 'pin' : ''}" data-act="${o.pin ? 'pintab' : 'shuttab'}" data-i="${i}" aria-label="${o.pin ? 'Unpin' : 'Close'} ${name}">${icon(o.pin ? 'pin' : 'x')}</button></span>`
  })}${list(route)}<button class="tool" data-act="newchat" aria-label="New chat" data-keys="N">${icon('plus')}</button></nav>
    <div class="row push" style="gap:4px;flex:none">${speaking()}${slim || route[0] === 'settings' ? newer() : ''}${missing() || q.length ? h`<span class="nds">${missing() ? h`<button data-act="linkshow" data-k="l">${icon('plug')}Not connected</button>` : ''}${q.length ? h`<button data-act="nextup" data-ant="*" data-k="n" class="up1 ${q.some(x => x.kind !== 'review') ? 'hot' : ''}" aria-label="${q.length} waiting for you${wait.length > q.length ? ` and ${wait.length - q.length} of another kind` : ''}. Go to the one that has waited longest"><span class="up2" aria-hidden="true">${[...new Map(q.map(x => [x.t.id, x.t])).values()].slice(0, 3).map(t => h`<i data-k="${t.id}">${mark(plat(t).id)}</i>`)}</span><span>${q[0].kind === 'review' ? 'Review' : q[0].kind === 'question' ? 'Answer' : q[0].kind === 'permission' ? 'Allow' : 'Decide'}</span>${q.length > 1 ? h`<b class="num">${roll(q.length)}</b>` : ''}${icon('right')}</button>` : ''}</span>` : ''}
      ${talk()}${S.terms ? h`<a class="tool" href="#/term" aria-label="Terminal" data-keys="${'Ctrl `'}" ${route[0] === 'term' && !route[1] ? h`aria-current="page"` : ''}>${icon('terminal')}</a>` : ''}${S.www ? h`<button class="tool" data-act="webnew" aria-label="Browser">${icon('globe')}</button>` : ''}<button class="tool" data-act="palette" aria-label="Search" data-keys="Ctrl K">${icon('search')}</button>
      ${t && t.state !== 'queued' ? h`<button class="tool" data-act="files" data-v="on" aria-pressed="${F.out}" aria-label="Files" data-keys="Ctrl J">${icon('panel')}</button>` : ''}</div></header>`
}
