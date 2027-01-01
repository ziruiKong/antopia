// Past sessions as a file manager: folders by project, inside them your conversations and the runs
// they started. One click shows what a thing is, a second click opens it.
import { ago, day, h, icon, many, now } from './core.js?v=06a6512a7f'
import { S, agent, changed, mark, midnight } from './store.js?v=4742d021c3'
import { post, toast } from './core.js?v=06a6512a7f'
import { finds, recall } from './recall.js?v=e221edcf2d'

export const W = { more: [], drag: null, over: '', path: [], sel: null, back: [], fwd: [], list: localStorage.asList === '1' }
const size = b => b > 1e9 ? (b / 1e9).toFixed(1) + ' GB' : b > 1e6 ? Math.round(b / 1e6) + ' MB' : Math.max(1, Math.round(b / 1e3)) + ' KB'
/** A path as a person would say it: no user folder, no name of a temporary workspace. */
const place = p => /scratch-workspaces/.test(p) ? 'A workspace of the Claude app' : /[\\/]Temp[\\/]/i.test(p) ? 'A temporary folder' : p.replace(/^([A-Z]:|\/[a-z])[\\/]Users[\\/][^\\/]+/i, '~').replaceAll('\\', '/')
const live = t => now() - t < 90
const runsOf = j => j.people.flatMap(p => p.runs.map(r => ({ ...r, who: p.who, as: p.as })))

const chat = (c, f) => ({ id: c.id, kind: 'chat', by: c.by, name: c.title, t: c.t, live: live(c.t), size: c.size, href: `#/traces/${encodeURIComponent(c.id)}`, what: `Your conversation with ${agent(c.by).name}`, at: f.path, spot: f.place, facts: [['Helpers it started', c.subs || 0], ['Runs it started', c.jobs.reduce((a, j) => a + j.n, 0)], ['On disk', size(c.size)]] })
const job = (j, f) => { const r = runsOf(j), t = Math.max(...r.map(x => x.t)); return { id: f.key + '|' + j.name, kind: 'folder', name: j.name, t, live: live(t), n: j.n, what: `${many(j.n, 'run')} started by a program`, at: f.path, into: [f.key, j.name], facts: [['Runs', j.n], ['Roles', j.people.length], ['First', day(Math.min(...r.map(x => x.t)))]], who: j.people } }
const run = (r, f) => ({ id: r.id, kind: 'run', by: r.by, name: r.who && !r.title.startsWith(r.who) ? r.who : r.title.split(/[.\n:]/)[0].slice(0, 60), t: r.t, live: live(r.t), href: `#/traces/${encodeURIComponent(r.id)}`, what: `A run of ${agent(r.by).name}`, at: f.path, spot: f.place, note: r.title, facts: r.as ? [['Role', r.as]] : [] })
const folder = f => {
  // A folder with one thing in it is that thing.
  if (f.n === 1) return f.chats[0] ? chat(f.chats[0], f) : { ...run(runsOf(f.jobs[0])[0], f), name: f.name }
  const sub = f.jobs.length + f.chats.length, helpers = f.chats.reduce((a, c) => a + (c.subs || 0), 0)
  return { id: f.key, kind: 'folder', name: f.name, t: f.t, live: live(f.t), n: f.n, what: many(f.n, 'session'), at: f.path, spot: f.place, into: [f.key], facts: [['Sessions', f.n], ['Items', sub], ['Helpers', helpers], ['On disk', size(f.chats.reduce((a, c) => a + c.size, 0))]] }
}
const shelves = () => S.settings.shelves || []
const shelf = (g, l) => l.length ? { id: 's:' + g.id, kind: 'folder', own: g, name: g.name, t: Math.max(...l.map(x => x.t)), live: live(Math.max(...l.map(x => x.t))), n: l.length, unit: 'item', what: `Your folder, ${many(l.length, 'item')}`, into: ['s:' + g.id], facts: [['Items', l.length], ['Sessions', l.reduce((a, x) => a + x.n, 0)]], in: l.map(x => x.name) } : null
/** Put things together: on another thing it makes a folder, on a folder it goes in. */
async function gather(ids, onto) {
  const own = structuredClone(shelves()), keys = ids.map(id => pool(id)).filter(Boolean).flatMap(x => x.own ? x.own.items : [x.key]), to = onto && pool(onto)
  if (!keys.length || to && ids.includes(onto)) return
  const moved = ids.filter(id => id.startsWith('s:')).map(id => id.slice(2))
  let g = to?.own && own.find(g => g.id === to.own.id)
  for (const o of own) if (o !== g) o.items = o.items.filter(k => !keys.includes(k) && k !== to?.key)
  if (g) g.items.push(...keys.filter(k => !g.items.includes(k)))
  else { g = { id: Math.random().toString(36).slice(2, 10), name: 'New folder', items: [...(to ? [to.key] : []), ...keys] }; own.push(g); W.naming = g.id }
  await store(own.filter(o => o.items.length && (o === g || !moved.includes(o.id))))
  W.sel = 's:' + g.id; W.more = []; changed()
  if (W.naming === g.id) setTimeout(() => { const el = document.getElementById('shelfname'); el?.focus(); el?.select() }, 60)
}
const pool = id => seen.find(x => x.id === id)
async function store(l) { const was = S.settings.shelves; S.settings.shelves = l; changed(); try { await post('shelves', { groups: l }) } catch (e) { S.settings.shelves = was; toast(e.message, true); changed() } }
function inside() {
  const all = S.sessions || [], [fk, jn] = W.path, f = all.find(x => x.key === fk)
  // A folder of your own holds projects and conversations; the files themselves stay where they are.
  const own = shelves(), top = x => ({ ...folder(x), key: x.key }), g = own.find(g => 's:' + g.id === fk), held = new Set(own.flatMap(g => g.items))
  if (g) return { name: g.name, g, items: all.filter(x => g.items.includes(x.key)).map(top) }
  if (!f) return { name: 'Sessions', root: true, items: [...own.map(g => shelf(g, all.filter(x => g.items.includes(x.key)))).filter(Boolean), ...all.filter(x => !held.has(x.key)).map(top)].sort((a, b) => b.t - a.t) }
  const j = jn != null && [...f.jobs, ...f.chats.flatMap(c => c.jobs)].find(j => j.name === jn)
  if (j) return { name: j.name, up: f.name, f, items: runsOf(j).sort((a, b) => b.t - a.t).map(r => run(r, f)) }
  return { name: f.name, f, items: [...f.chats.map(c => chat(c, f)), ...[...f.jobs, ...f.chats.flatMap(c => c.jobs)].map(j => j.n === 1 ? run(runsOf(j)[0], f) : job(j, f))].sort((a, b) => b.t - a.t) }
}
function found(q) {
  const out = [], hit = s => String(s || '').toLowerCase().includes(q)
  for (const f of S.sessions || []) {
    if (f.n > 1 && hit(f.name)) out.push(folder(f))
    for (const c of f.chats) if (hit(c.title)) out.push(chat(c, f))
    for (const j of [...f.jobs, ...f.chats.flatMap(c => c.jobs)]) { if (j.n > 1 && hit(j.name)) out.push(job(j, f)); for (const r of runsOf(j)) if (hit(r.who) || hit(r.title)) out.push(run(r, f)) }
    if (out.length > 200) break
  }
  return out
}

/** The picture of a thing: a glass folder with up to three papers in it, or a sheet with lines. */
function pic(x, big) {
  if (x.kind !== 'folder') return h`<svg class="doc ${big ? 'big' : ''} ${x.live ? 'live' : ''}" viewBox="0 0 48 60" aria-hidden="true"><path class="d-a" d="M5 3h27l11 11v40a3 3 0 0 1-3 3H8a3 3 0 0 1-3-3z"/><path class="d-b" d="M32 3v8a3 3 0 0 0 3 3h8"/>${x.kind === 'chat' ? h`<path class="d-l" d="M12 24h16M12 30h22M20 40h16M14 46h22"/>` : h`<path class="d-l" d="M12 25l4 4-4 4M20 33h9M12 42h20M12 48h13"/>`}</svg>`
  const n = Math.min(3, x.n || 1), page = c => h`<g class="gd1 ${c}"><rect class="gp1" x="17" y="9" width="46" height="50" rx="3.5"/><path class="gl1" d="M23 17h24M23 22h33M23 27h29"/></g>`
  return h`<span class="gfo ${big ? 'big' : ''} ${x.live ? 'live' : ''}" aria-hidden="true"><svg viewBox="0 0 80 66"><path class="gb1" d="M1 11a7 7 0 0 1 7-7h18c3 0 4.500 1 6 3l2.500 3H72a7 7 0 0 1 7 7v41a7 7 0 0 1-7 7H8a7 7 0 0 1-7-7z"/>${n > 1 ? page('a') : ''}${n > 2 ? page('b') : ''}${page('c')}</svg><i class="gf1"></i></span>`
}
const row = (x, i) => h`<button class="${W.list ? 'frow1' : 'fcell'}" data-k="${x.id}" data-act="fsel" data-id="${x.id}" ${x.key || x.own ? 'draggable="true"' : ''} ${W.over === x.id ? 'data-over' : ''} ${W.drag?.includes(x.id) ? 'data-drag' : ''} aria-pressed="${W.sel === x.id || W.more.includes(x.id)}" style="--i:${Math.min(i, 24)}">${pic(x)}${x.by ? h`<i class="by1">${mark(x.by)}</i>` : ''}<span class="fn"><span>${x.name}</span></span>${W.list ? h`<span class="mute cut">${x.what}</span><span class="mute num r">${ago(x.t)}</span>` : h`<small class="mute num">${x.live ? h`<i class="dot running"></i>Open now` : x.kind === 'folder' ? many(x.n, x.unit || (x.into?.length > 1 ? 'run' : 'session')) : ago(x.t)}</small>`}</button>`

let seen = []
export function sessions() {
  const q = (S.find || '').trim().toLowerCase(), at = inside(), items = seen = q ? found(q).slice(0, 60) : at.items, sel = items.find(x => x.id === W.sel)
  const groups = !W.path.length && !q ? [['Today', midnight(), Infinity], ['This week', midnight() - 6 * 86400, midnight()], ['Earlier', -Infinity, midnight() - 6 * 86400]].map(([w, a, b]) => [w, items.filter(x => x.t >= a && x.t < b)]) : [['', items]]
  const last = Math.max(0, ...items.map(x => x.t)); recall(q)
  return h`<div class="fin1" data-k="finder"><header><button class="tool" data-act="fback" ${W.back.length ? '' : 'disabled'} aria-label="Back" title="Back">${icon('back')}</button><button class="tool" data-act="ffwd" ${W.fwd.length ? '' : 'disabled'} aria-label="Forward" title="Forward">${icon('right')}</button>
      <div class="ft1" ${at.g ? 'data-out' : ''}>${at.g ? h`<button class="link mute" data-act="fhome">Sessions</button><i class="mute">/</i>` : ''}<b class="cut">${q ? `Results for “${S.find.trim()}”` : at.name}</b><span class="mute small cut">${!S.sessions ? 'Sorting your sessions' : at.f && !q ? place(at.f.path) : last ? `Last used ${ago(last)}` : ''}</span></div>
      <span class="push"></span>${W.more.length > 1 && !at.g ? h`<button class="btn" data-act="fgather">${icon('folder')}Group ${W.more.length}</button>` : ''}<div class="glide seg"><button data-act="fview" data-v="" aria-pressed="${!W.list}" aria-label="Icons" title="Icons">${icon('grid')}</button><button data-act="fview" data-v="1" aria-pressed="${W.list}" aria-label="List" title="List">${icon('list')}</button></div>
      <span class="fq">${icon('search')}<input type="text" id="find" data-in="find" placeholder="Search everything that was said" value="${S.find || ''}" aria-label="Search sessions"></span></header>
    <div class="fmid ${sel || W.more.length > 1 ? '' : 'alone'}"><div class="fitems" data-k="${q ? 'q' : W.path.join('>') || 'root'}" id="fitems">${!S.sessions ? h`<div class="calm"><b>Sorting your sessions…</b>The first time takes a few seconds.</div>` : !items.length && q.length < 2 ? h`<div class="calm"><b>${q ? 'No match' : 'Nothing here'}</b>${q ? '' : 'Sessions appear here after you use an agent on this computer.'}</div>`
      : groups.map(([w, l]) => l.length ? h`<section data-k="g${w}">${w ? h`<h3>${w}</h3>` : ''}<div class="${W.list ? 'flist' : 'fgrid'}">${l.map(row)}</div></section>` : '')}${q ? finds() : ''}</div>
      <aside class="fprev">${W.more.length > 1 ? h`<div class="rise" data-k="many"><div class="stagep">${pic({ kind: 'folder', n: W.more.length }, true)}</div><h2>${W.more.length} selected</h2>${at.g ? h`<button class="btn go" data-act="ftake">Take out of ${at.name}</button>` : h`<button class="btn go" data-act="fgather">Put into one folder</button>`}</div>` : sel ? about(sel, at) : ''}</aside></div>
    <footer class="mute small num"><span>${many(items.length, 'item')}${items.some(x => x.live) ? `, ${items.filter(x => x.live).length} open now` : ''}</span><span class="push">Read on this computer, sent nowhere</span></footer></div>`
}
/** Pick up a conversation where it stopped. Its folder has to be there still. */
export const goOn = (id, title, path, spot, by) => spot === 'gone' ? h`<p class="mute small gone1">Its folder is gone, so it can only be read.</p>` : h`<button class="btn go" data-act="goon1" data-by="${by}" data-id="${id}" data-title="${title}" data-path="${path}" data-place="${spot}">${icon('play')}Continue</button>`
function about(x, at) {
  return h`<div class="rise" data-k="p${x.id}"><div class="stagep">${pic(x, true)}</div>${x.own ? h`<input type="text" id="shelfname" class="shn" data-shelf="${x.own.id}" value="${x.name}" maxlength="60" aria-label="Name of the folder" autocomplete="off">` : h`<h2>${x.name}</h2>`}<p class="mute">${x.what}${x.live ? ', open now' : ''}</p>
    ${x.note && x.note !== x.name ? h`<p class="small note1">${x.note.slice(0, 220)}</p>` : ''}
    <h3>About</h3><dl>${[...x.facts, ['Last used', day(x.t)], ...(x.at ? [['Where', place(x.at)]] : [])].map(([k, v]) => h`<div><dt>${k}</dt><dd class="num" title="${k === 'Where' ? x.at : ''}">${v}</dd></div>`)}</dl>
    ${x.who && x.who.length > 1 ? h`<h3>Roles</h3><p class="small">${x.who.slice(0, 8).map(p => p.who).join(', ')}${x.who.length > 8 ? ` and ${x.who.length - 8} more` : ''}</p>` : ''}
    ${x.kind === 'folder' ? h`<button class="btn go" data-act="fopen">Open the folder</button>${x.spot && x.spot !== 'gone' ? h`<button class="btn" data-act="goon1" data-path="${x.at}" data-place="${x.spot}">${icon('write')}New chat here</button>` : ''}` : h`${goOn(x.id, x.name, x.at, x.spot, x.by)}<button class="btn" data-act="fopen">Look inside</button>`}${x.own ? h`<button class="btn quiet" data-act="fsplit" data-id="${x.own.id}">Ungroup</button>` : at.g ? h`<button class="btn quiet" data-act="ftake">Take out of ${at.name}</button>` : ''}</div>`
}
const cur = () => seen.find(x => x.id === W.sel)
function to(path) { W.back.push(W.path); W.fwd = []; W.path = path; W.sel = null; W.more = []; S.find = ''; changed() }
export const FINDER = {
  fsel(e, d) {
    if (e?.ctrlKey || e?.metaKey) { const l = W.more.length ? W.more : W.sel ? [W.sel] : []; W.more = l.includes(d.id) ? l.filter(x => x !== d.id) : [...l, d.id].filter(id => pool(id)?.key || pool(id)?.own); W.sel = d.id; return changed() }
    W.more = []
    if (W.sel === d.id) return FINDER.fopen(); W.sel = d.id; changed()
  },
  fgather() { gather(W.more) },
  fhome() { to([]) },
  ftake() { const g = inside().g, keys = (W.more.length ? W.more : [W.sel]).map(id => pool(id)?.key); if (g) store(shelves().map(o => o.id === g.id ? { ...o, items: o.items.filter(k => !keys.includes(k)) } : o).filter(o => o.items.length)).then(() => { W.sel = null; W.more = []; if (!shelves().some(o => o.id === g.id)) to([]) }) },
  fsplit(e, d) { W.sel = null; store(shelves().filter(g => g.id !== d.id)) },
  fopen() { const x = cur(); if (!x) return; x.kind === 'folder' ? to(x.into) : (location.hash = x.href) },
  fback() { if (!W.back.length) return; W.fwd.push(W.path); W.path = W.back.pop(); W.sel = null; changed() },
  ffwd() { if (!W.fwd.length) return; W.back.push(W.path); W.path = W.fwd.pop(); W.sel = null; changed() },
  fview(e, d) { W.list = !!d.v; localStorage.asList = d.v; changed() },
}
/** Arrow keys walk over what is shown, Enter opens, Backspace goes back. */
export function finderKey(e) {
  if (!document.querySelector('.fin1')) return false
  if (e.key === 'Enter' && cur()) { FINDER.fopen(); return true }
  if (e.key === 'Backspace') { FINDER.fback(); return true }
  if (!e.key.startsWith('Arrow')) return false
  const l = [...document.querySelectorAll('#fitems [data-act=fsel]')], here = l.find(x => x.dataset.id === W.sel)
  if (!l.length) return false
  let to_ = l[0]
  if (here) {
    const a = here.getBoundingClientRect(), i = l.indexOf(here)
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') to_ = l[i + (e.key === 'ArrowLeft' ? -1 : 1)] || here
    else { const s = e.key === 'ArrowDown' ? 1 : -1; to_ = l.map(x => [x, x.getBoundingClientRect()]).filter(([, r]) => (r.top - a.top) * s > 4).sort((p, q) => Math.abs(p[1].top - a.top) - Math.abs(q[1].top - a.top) || Math.abs(p[1].left - a.left) - Math.abs(q[1].left - a.left))[0]?.[0] || here }
  }
  W.sel = to_.dataset.id; to_.scrollIntoView({ block: 'nearest' }); to_.focus({ preventScroll: true }); changed()
  return true
}

// ---- dragging
document.addEventListener('dragstart', e => {
  const c = e.target.closest?.('#fitems [draggable]'); if (!c) return
  const id = c.dataset.id; W.drag = W.more.includes(id) ? W.more : [id]
  e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', pool(id)?.name || '')
  const p = c.querySelector('.doc,.gfo'); if (p) { const r = p.getBoundingClientRect(); e.dataTransfer.setDragImage(p, r.width / 2, r.height / 2) }
  setTimeout(changed)
})
const spot = e => { const c = e.target.closest?.('#fitems [data-act=fsel],.ft1[data-out]'); if (!c) return ''; const id = c.dataset.id || '<out>'; return id === '<out>' ? id : W.drag.includes(id) || inside().g || !(pool(id)?.key || pool(id)?.own) || pool(id).own && W.drag.some(d => d === id) ? '' : id }
document.addEventListener('dragover', e => { if (!W.drag) return; const id = spot(e); if (id) { e.preventDefault(); e.dataTransfer.dropEffect = 'move' } if (id !== W.over) { W.over = id; changed() } })
document.addEventListener('drop', e => { if (!W.drag) return; const id = spot(e), l = W.drag; e.preventDefault(); W.drag = null; W.over = ''; if (id === '<out>') { W.more = l; FINDER.ftake() } else if (id) gather(l, id); changed() })
document.addEventListener('dragend', () => { if (W.drag || W.over) { W.drag = null; W.over = ''; changed() } })
document.addEventListener('change', e => { const id = e.target.dataset?.shelf, v = e.target.value.trim(); if (!id || !v) return; W.naming = null; store(shelves().map(g => g.id === id ? { ...g, name: v } : g)) })
