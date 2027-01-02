// What the phone can do beyond following along: every change line by line, past conversations, pictures, and what one does with a task.
import { h, icon, md, now, get, many, toast } from './core.js'
import { S, changed, agent, usable } from './store.js'


let K = {}
export const listen1 = k => { K = k }
const proj = p => String(p).split(/[\\/]/).filter(Boolean).at(-1)

// ---- kept at the top, on this phone
let kept = []
try { kept = JSON.parse(localStorage.pins || '[]').filter(x => typeof x === 'string') } catch { }
export const pinned = () => kept

// ---- what an agent is not sure of, and the lines it writes for the others
const TEAM = /^[\s>*-]*(TEAM NOTE|ASK[ \t]+[^:\n]{1,40}:|HELP[ \t]+[^:\n]{1,40}:|REPLY[ \t]+[^:\n]{1,40}:|PART[ \t]+[^:\n]{1,40}:|SHOW[ \t]+[^:\n]{1,160}:|REMEMBER)[^\n]*$/gm
const LOOK = /^[\s>*-]*\**LOOK HERE\b\**[ \t]*`?([^`:\n]+?)`?(?::(\d+)(?:\s*[-–]\s*\d+)?)?`?[ \t]*\**[:：]\**[ \t]*(\S.*)$/gm
export function looks(text, id) {
  const l = [...text.matchAll(LOOK)], say = text.replace(LOOK, '').replace(TEAM, '').trim()
  return [say, l.length ? h`<div class="ph-look" data-k="lk${l[0].index}${text.length}">${l.map(([, path, line, why]) => h`<button data-do="diff" data-id="${id}" data-path="${path.trim()}">${icon('eye')}<span><b>${proj(path)}${line ? `, line ${line}` : ''}</b>${why}</span></button>`)}</div>` : '']
}

// ---- every change, line by line
export function sheet() {
  const { id, path } = K.U.sheet, t = S.tasks[id], d = S.diff[id], l = (d?.files || []).filter(f => !f.binary), at = Math.max(0, l.findIndex(f => f.path === path || f.path.endsWith('/' + path))), f = l[at]
  const body = () => { let left = K.U.open['all' + f.path] ? Infinity : 300, n = f.hunks.reduce((a, k) => a + k.lines.length, 0); return h`<div class="ph-code" data-k="${f.path}"><div>${f.hunks.map((k, i) => left > 0 ? h`${i ? h`<hr>` : ''}${k.lines.slice(0, left).map(([w, a, b, text]) => { left--; return h`<p class="${w === '+' ? 'add' : w === '-' ? 'del' : ''}"><i>${b ?? a}</i><code>${text || ' '}</code></p>` })}` : '')}</div></div>${n > 300 && !K.U.open['all' + f.path] ? K.step('more', `${n - 300} more lines`, 'wide', h`data-id="all${f.path}"`) : ''}` }
  return h`<div class="ph-sheet ph-diff" data-k="diff"><header><button class="ph-ic" data-do="shut" aria-label="Back">${icon('back')}</button><div><b>${f ? proj(f.path) : 'Changes'}</b><small>${f ? h`<ins>+${f.add}</ins>${f.del ? h` <del>−${f.del}</del>` : ''} ${f.path.includes('/') ? f.path.slice(0, f.path.lastIndexOf('/')) : ''}` : t?.title || ''}</small></div></header>
    ${l.length > 1 ? h`<nav class="ph-tabs">${l.map((x, i) => h`<button data-do="diff1" data-path="${x.path}" ${i === at ? h`aria-current="true"` : ''}>${proj(x.path)}</button>`)}</nav>` : ''}
    <div class="ph-scroll">${!d ? h`<p class="ph-note">Opening…</p>` : !f ? h`<p class="ph-note">Nothing has changed.</p>` : f.hunks.length ? body() : h`<p class="ph-note">Only its name or place has changed.</p>`}</div></div>`
}

// ---- what one does with a task
const LIVE = ['running', 'waiting', 'queued']
const others = t => S.agents.filter(usable).filter(a => a.id !== (t.plays || t.engine))
export function more(id) {
  const t = S.tasks[id], m = K.U.menu; if (!t) return ''
  const line = (act, sign, w, o = '') => h`<button data-do="${act}" data-id="${id}" ${o}>${icon(sign)}<span>${w}</span></button>`
  const held = (act, sign, w) => h`<button class="hold bad" data-hold="${act}" data-id="${id}">${icon(sign)}<span>${w}</span></button>`
  const open = LIVE.includes(t.state), picks = m === 'hand' || m === 'check'
  return h`<div class="ph-scrim" data-do="menu"><section class="ph-glass ph-menu" role="dialog" aria-modal="true" aria-label="${t.title}">
    <header>${m === 'on' ? '' : h`<button class="ph-ic" data-do="menu1" data-v="on" aria-label="Back">${icon('back')}</button>`}<h2>${m === 'hand' ? 'Hand over to' : m === 'check' ? 'Who checks it' : m === 'name' ? 'Rename' : t.title}</h2><button class="ph-ic" data-do="menu" aria-label="Close">${icon('x')}</button></header>
    ${picks ? h`<div class="ph-acts">${others(t).map(a => h`<button data-do="${m === 'hand' ? 'hand' : 'check'}" data-id="${id}" data-to="${a.id}">${K.mark(a.id)}<span>${a.name}</span></button>`)}</div>`
      : m === 'name' ? h`<form class="ph-own" data-form="name" data-id="${id}"><input id="tname" data-k="tname" value="${t.title}" aria-label="Name" enterkeyhint="done" autocomplete="off"><button aria-label="Save">${icon('check')}</button></form>`
      : h`<div class="ph-acts">${line('pin', 'pin', kept.includes(id) ? 'Unpin' : 'Pin on top')}${line('menu1', 'pen', 'Rename', h`data-v="name"`)}
        ${t.changed.length ? line('diff', 'code', many(t.changed.length, 'changed file')) : ''}
        ${['failed', 'stopped'].includes(t.state) ? line('retry', 'again', 'Try again') : ''}
        ${others(t).length && t.state !== 'waiting' ? line('menu1', 'to', 'Hand over', h`data-v="hand"`) : ''}
        ${t.changed.length && others(t).length && !open && t.state !== 'merged' ? line('menu1', 'eye', 'Have it checked', h`data-v="check"`) : ''}</div>
        <div class="ph-acts">${open ? held('stop', 'stop', 'Hold to stop') : ''}${t.state === 'merged' ? '' : held('discard', 'trash', 'Hold to discard')}</div>`}
  </section></div>`
}

// ---- pictures you send along
const P = {}
export const took = k => (P[k] || []).filter(x => x.id).map(x => x.id)
export function clear(k) { for (const x of P[k] || []) URL.revokeObjectURL(x.url); delete P[k]; changed() }
export function pics(k, big = false) {
  const l = P[k] || []
  return h`${l.length ? h`<div class="ph-given" data-k="given">${l.map((x, i) => h`<span class="${x.id ? '' : 'on'}"><img src="${x.url}" alt=""><button type="button" data-do="unpic" data-key="${k}" data-i="${i}" aria-label="Take it out">${icon('x')}</button></span>`)}</div>` : ''}
    <label class="ph-ic ph-clip ${big ? 'big' : ''}" aria-label="Add a picture">${icon('image')}<input type="file" accept="image/*" multiple data-pics="${k}"></label>`
}
/** A photo of a phone is far larger than an agent needs, so a smaller one goes out. */
async function small(f) {
  const b = await createImageBitmap(f, { imageOrientation: 'from-image' }), c = document.createElement('canvas')
  for (const [most, q] of [[1800, .84], [1400, .76], [1000, .7]]) {
    const k = Math.min(1, most / Math.max(b.width, b.height)); c.width = Math.round(b.width * k); c.height = Math.round(b.height * k)
    const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(b, 0, 0, c.width, c.height)
    const out = await new Promise(r => c.toBlob(r, 'image/jpeg', q)); if (out && out.size < 1400000) { b.close(); return out }
  }
  throw Error('That picture is too large')
}
document.addEventListener('change', async e => {
  const k = e.target.dataset?.pics; if (!k) return
  const l = [...e.target.files].slice(0, 6 - (P[k] || []).length); e.target.value = ''
  for (const f of l) {
    const x = { url: URL.createObjectURL(f) }; (P[k] ||= []).push(x); changed()
    try {
      const b = new Uint8Array(await (await small(f)).arrayBuffer()), r = await fetch('/api/upload?name=' + encodeURIComponent(f.name || 'photo'), { method: 'POST', body: b }), d = await r.json()
      if (!r.ok) throw Error(d.error); x.id = d.id
    } catch (q) { P[k] = (P[k] || []).filter(y => y !== x); toast(q.message || 'That picture could not be sent', true) }
    changed()
  }
})

// ---- past conversations
const Q = { l: null, on: true, q: '', hits: null, one: {} }
let asked = 0, wait = 0
async function load() { if (now() - asked < 20) return; asked = now(); try { const d = await get('sessions'); Q.l = d.chats; Q.on = d.on } catch (e) { toast(e.message, true); Q.l ||= [] } changed() }
export function search(v) {
  Q.q = v; Q.hits = null; changed(); clearTimeout(wait); if (v.trim().length < 2) return
  wait = setTimeout(async () => { try { const d = await get('recall?q=' + encodeURIComponent(v.trim())); if (Q.q === v) { Q.hits = d.hits; changed() } } catch { } }, 350)
}
const day = t => { const a = new Date(t * 1000).setHours(0, 0, 0, 0), b = new Date().setHours(0, 0, 0, 0), n = Math.round((b - a) / 864e5); return n < 1 ? 'Today' : n < 2 ? 'Yesterday' : n < 7 ? new Date(t * 1000).toLocaleDateString('en', { weekday: 'long' }) : new Date(t * 1000).toLocaleDateString('en', { month: 'long', year: 'numeric' }) }
const line1 = (c, sub) => h`<a class="ph-r" data-k="${c.id}" href="#p/${encodeURIComponent(c.id)}"><span class="ph-tile">${K.mark(c.by)}</span><div><b>${c.title}</b><small>${sub}</small></div><i>${new Date(c.t * 1000).toLocaleTimeString('en', { hour: '2-digit', minute: '2-digit', hour12: false })}</i></a>`
export function past() {
  load()
  const q = Q.q.trim().toLowerCase(), l = (Q.l || []).filter(c => !q || (c.title + ' ' + c.folder).toLowerCase().includes(q)), seen = new Set(l.map(c => c.id)), inside = (Q.hits || []).filter(x => !seen.has(x.id)), by = new Map()
  for (const c of l.slice(0, K.U.open.past ? 400 : 60)) { const d = day(c.t); by.has(d) || by.set(d, []); by.get(d).push(c) }
  return h`<div class="ph-page" data-k="past"><header class="ph-top"><h1>Past</h1></header>
    <label class="ph-find">${icon('search')}<input id="psearch" data-k="psearch" type="search" placeholder="Search everything that was said" autocomplete="off" enterkeyhint="search"></label>
    ${!Q.l ? h`<p class="ph-note">Opening…</p>` : !Q.on ? h`<p class="ph-note">Reading past conversations is off in Settings on your computer.</p>` : !l.length && !inside.length ? h`<p class="ph-note">${q ? 'Nothing found.' : 'No conversations yet.'}</p>` : ''}
    ${[...by].map(([d, cs]) => h`<h2 data-k="h${d}">${d}</h2><div class="ph-list" data-k="l${d}">${cs.map(c => line1(c, c.folder))}</div>`)}
    ${l.length > 60 && !K.U.open.past ? K.step('more', `${l.length - 60} more`, 'wide', h`data-id="past"`) : ''}
    ${inside.length ? h`<h2>Said inside</h2><div class="ph-list">${inside.slice(0, 30).map(c => line1(c, c.at?.[0]?.text || ''))}</div>` : ''}</div>`
}
async function read(id, end) {
  const c = Q.one[id] ||= { turns: [], left: 0 }; if (c.on) return; c.on = true; changed()
  try { const d = await get(`session?id=${encodeURIComponent(id)}${end == null ? '' : '&end=' + end}`); c.turns = [...d.turns, ...c.turns]; c.left = d.left; c.ok = true } catch (e) { c.bad = e.message }
  c.on = false; changed()
}
const did = t => [t.read && many(t.read, 'file') + ' read', t.edit && t.edit + ' changed', t.run && many(t.run, 'command')].filter(Boolean).join(' · ')
export function chat(id) {
  const c = Q.one[id], row = (Q.l || []).find(x => x.id === id) || { title: 'Conversation', by: id.startsWith('codex/') ? 'codex' : 'claude', folder: '' }
  if (!c) setTimeout(() => read(id)); if (!Q.l) load()
  return h`<div class="ph-page ph-t" data-k="p${id}"><header class="ph-bar"><a href="#past" aria-label="Back">${icon('back')}</a><span class="ph-tile">${K.mark(row.by)}</span><div><b>${row.title}</b><small>${row.folder}${row.t ? ` · ${day(row.t)}` : ''}</small></div></header>
    <div class="ph-talk">${c?.left ? K.step('earlier', c.on ? 'Opening…' : 'Earlier', 'wide', h`data-id="${id}"`) : ''}${!c?.ok ? h`<p class="ph-note">${c?.bad || 'Opening…'}</p>` : ''}
      ${(c?.turns || []).map(t => h`${t.ask ? h`<div class="ph-me" data-k="a${t.n}">${t.ask.slice(0, 6000)}</div>` : ''}${did(t) ? h`<p class="ph-did" data-k="d${t.n}">${did(t)}</p>` : ''}${t.said ? h`<div class="ph-say prose md" data-k="s${t.n}">${md(t.said, { untrusted: true })}</div>` : ''}`)}</div>
    ${K.bar('past', id, 'Go on with this')}</div>`
}

// ---- what you do
const act = async (name, d, w) => { const r = await K.go(name, d); if (r) { K.U.menu = ''; if (w) toast(w); changed() } return r }
export const ACT1 = {
  menu: d => { K.U.menu = K.U.menu ? '' : 'on'; changed() }, menu1: d => { K.U.menu = d.v; changed(); if (d.v === 'name') setTimeout(() => document.getElementById('tname')?.select(), 50) },
  pin: d => { kept = kept.includes(d.id) ? kept.filter(x => x !== d.id) : [d.id, ...kept].slice(0, 20); localStorage.pins = JSON.stringify(kept); K.U.menu = ''; changed() },
  diff: d => { K.U.menu = ''; K.U.sheet = { diff: true, id: d.id, path: d.path || '' }; history.pushState({ sheet: 1 }, ''); changed(); get('diff?id=' + encodeURIComponent(d.id)).then(x => { S.diff[d.id] = x; changed() }).catch(e => toast(e.message, true)) },
  diff1: d => { K.U.sheet.path = d.path; changed(); document.querySelector('.ph-scroll').scrollTop = 0 },
  retry: d => act('send', { task: d.id, text: 'Try again.', back: true }), handto: d => { location.hash = 't/' + encodeURIComponent(d.id); K.U.menu = 'hand'; changed() },
  hand: d => act('handover', { task: d.id, engine: d.to }, `${agent(d.to).name} takes over`), check: d => { K.U.menu = ''; toast(`${agent(d.to).name} looks at it`); act('second', { task: d.id, engine: d.to }, 'It has been checked') },
  unpic: d => { const [x] = P[d.key]?.splice(+d.i, 1) || []; if (x) URL.revokeObjectURL(x.url); changed() }, earlier: d => read(d.id, Q.one[d.id].left),
}
export const HOLD1 = { discard: async d => { if (await act('discard', { task: d.id }, 'Discarded')) location.hash = '' } }
export const FORM1 = {
  async name(d, el) { const w = el.value.trim(); if (w) await act('retitle', { task: d.id, name: w }) },
  async past(d, el) { const w = el.value.trim(); if (!w) return; const r = await K.go('launch', { on: d.id, text: w, engine: (Q.l || []).find(x => x.id === d.id)?.by || 'claude', files: took('past' + d.id) }); if (r?.ids) { el.value = ''; clear('past' + d.id); location.hash = 't/' + encodeURIComponent(r.ids[0]) } },
}


// ---- a hold that is done ends with the finger still down. What comes up under it then is not pressed by letting go.
let down = false, lift = false, till = 0
export const spent = () => { lift = down }
addEventListener('pointerdown', () => { down = true; lift = false }, true)
for (const k of ['pointerup', 'pointercancel']) addEventListener(k, () => { down = false; if (lift) { lift = false; till = performance.now() + 450 } }, true)
addEventListener('click', e => { if (performance.now() < till) { e.preventDefault(); e.stopPropagation() } }, true)
