// Your notes: Markdown files with [[links]] between them, written where they are read, and the web they make.
import { TOKEN, clock, get, h, icon, many, post, flat, toast } from './core.js?v=06a6512a7f'
import { S, agent, changed, tint } from './store.js?v=4742d021c3'
import { again } from './hist.js?v=70686f527a'
import { DB, base_, lists, loadBase } from './base.js?v=5bd8003c32'
import { md } from './mdown.js?v=4881168421'
import { empty } from './void.js?v=590ada289d'
import { sky } from './sky.js?v=7346c416c9'
import { sigil } from './sigil.js?v=53d131741d'
import { READACT, drawTree, readPage, treePage } from './read.js?v=f03995035f'
import { aloud } from './voice.js?v=c1893eedc7'
import { drawTime, timePage } from './time.js?v=4fd95c5366'
import { BENCHACT, BENCHIN, W as BN, benchPage, drawBench } from './bench.js?v=6c05ac985d'
import { MINDACT, Q as MIND, askMind, drawMind, mindPanel } from './mind.js?v=a42062f769'
import { RIVER, TRAILS, drawRiver, month, river } from './river.js?v=81ec9e90e7'
import { trails } from './trails.js?v=7e1cd92aff'
import { MM, factAt, factName, facts, memory } from './memory.js?v=e6638b15e2'
import { M, drawMap, mapOf, mapPage, repos } from './atlas.js?v=cff15e1474'
import { L, LIBACT, libraryPage, loadLibrary } from './library.js?v=3d28903169'
import { typed } from './linux.js?v=8f4f718f3f'
import { sessions } from './finder.js?v=8e56570009'
import { GA, GAACT, GAIN, gathering } from './gather.js?v=b57317b842'
import { B, BRACT, BRIN, bringing, choosing, dropped, picker } from './bring.js?v=afc992f1ba'

export const V = { d: null, sign: '', at: '', parts: [], m: '', backs: [], edit: -1, source: false, q: '', hits: null, open: new Set(JSON.parse(localStorage.vaultopen || '[]')), menu: false, clash: null, peek: {}, find: '', sug: null, put: null }
const $ = id => document.getElementById(id), enc = encodeURIComponent, base = p => p.slice(p.lastIndexOf('/') + 1), title = p => base(p).replace(/\.md$/i, ''), folder = p => p.includes('/') ? p.slice(0, p.lastIndexOf('/')) : ''
const say = e => toast(e.message, true), ask = b => post('vault', b)
export const noteAt = p => '#/data/n/' + enc(p)
const src = p => '/api/vault?file=' + enc(p)
const PIC = /\.(png|jpe?g|gif|webp|avif|svg|bmp)$/i, FILM = /\.(mp4|webm|mov|m4v|ogv)$/i, SOUND = /\.(mp3|m4a|wav|ogg|flac)$/i

// ---- where a link leads: by its path, else by its name alone, the one nearest the top first (as vault.py does)
let paths = new Map(), notes = new Map()
function index() {
  paths = new Map(); notes = new Map(V.d.notes.map(n => [n.p, n]))
  for (const { p } of [...V.d.notes, ...V.d.files].sort((a, b) => a.p.split('/').length - b.p.split('/').length || a.p.localeCompare(b.p))) {
    const l = p.toLowerCase()
    for (const k of l.endsWith('.md') ? [l, l.slice(0, -3)] : [l]) { paths.has(k) || paths.set(k, p); paths.has(base(k)) || paths.set(base(k), p) }
  }
}
const lead = to => { to = to.trim().replace(/\\/g, '/').replace(/^\.?\//, '').toLowerCase(); return paths.get(to) || paths.get(base(to)) }

// ---- a note in parts: each is drawn, and turns into its own text when you click it. Joined again they are the file, letter by letter.
const FENCE = /^\s{0,3}(`{3,}|~{3,})/, ITEM = /^\s*([-*+]|\d{1,9}[.)])\s/
export function split(text) {
  const l = text.split('\n'), out = []
  let i = 0
  const end = j => { const s = l.slice(i, j).join('\n'); let k = j; while (k < l.length && !l[k].trim()) k++; out.push({ s, gap: k < l.length ? '\n' + l.slice(j, k).map(x => x + '\n').join('') : j < l.length ? '\n' + l.slice(j).join('\n') : '' }); i = k }
  if (l[0] === '---') { const j = l.indexOf('---', 1); if (j > 0) { end(j + 1); out[0].front = true } }
  while (i < l.length) {
    const a = l[i], f = FENCE.exec(a); let j = i + 1
    if (!a.trim() && !out.length) { let k = i; while (k < l.length && !l[k].trim()) k++; if (k >= l.length) break; out.push({ s: l.slice(i, k).join('\n'), gap: '\n', void: true }); i = k; continue }
    if (f) { while (j < l.length && !l[j].trim().startsWith(f[1])) j++; j = Math.min(l.length, j + 1) }
    else if (/^\s{0,3}#{1,6}\s/.test(a) || /^\s{0,3}([-*_])(\s*\1){2,}\s*$/.test(a)) { }
    else if (ITEM.test(a)) while (j < l.length && (l[j].trim() ? !/^\s{0,3}#{1,6}\s/.test(l[j]) && !FENCE.test(l[j]) : /^\s+\S/.test(l[j + 1] || ''))) j++
    else if (/^\s*>/.test(a)) while (j < l.length && /^\s*>/.test(l[j])) j++
    else while (j < l.length && l[j].trim() && !/^\s{0,3}(#{1,6}\s|>)/.test(l[j]) && !FENCE.test(l[j]) && !ITEM.test(l[j])) j++
    end(j)
  }
  return out
}
export const join = parts => parts.map(p => p.s + p.gap).join('')
const text = () => V.source ? $('vsrc')?.value ?? join(V.parts) : join(V.edit >= 0 && $('ved') ? V.parts.map((p, i) => i === V.edit ? { ...p, s: $('ved').value } : p) : V.parts)
const front = () => { const p = V.parts[0]; if (!p?.front) return []; const out = []; for (const l of p.s.split('\n').slice(1, -1)) { const a = /^([^\s:#][^:]*):\s*(.*)$/.exec(l), b = /^\s*-\s+(.*)$/.exec(l), q = v => v.replace(/^(["'])(.*)\1$/, '$2'); if (a) out.push([a[1], a[2] ? /^\[(?!\[).*\]$/.test(a[2]) ? a[2].slice(1, -1).split(',').map(x => q(x.trim())) : [q(a[2].trim())] : []]); else if (b && out.length) out.at(-1)[1].push(q(b[1].trim())) } return out }

// ---- reading and keeping
let reading = false, timer = 0, last = ''
export async function loadVault() {
  if (reading) return
  reading = true
  try {
    const d = await get('vault?sign=' + V.sign)
    if (!d.same) { V.d = d; V.sign = d.sign; index(); V.peek = {}; if (V.at && !timer && notes.has(V.at)) await fetchNote(V.at, true); changed() }
  } catch (e) { if (!V.d) { V.d = { notes: [], files: [], folders: [], known: [], there: false, name: 'Notes', bad: e.message }; changed() } } finally { reading = false }
}
setInterval(() => { if (/^#\/(data|note)/.test(location.hash) && !document.hidden) loadVault() }, 3000)
async function fetchNote(p, again) {
  const n = await get('vault?note=' + enc(p)).catch(e => ({ bad: e.message }))
  if (V.at !== p) return
  if (n.bad) { V.parts = []; V.gone = n.bad; return changed() }
  V.gone = ''; V.backs = n.backs
  if (!again || n.m !== V.m && !timer) { V.m = n.m; last = n.text; V.parts = split(n.text); if (again && V.edit >= 0) V.edit = -1; const s = $('vsrc'); if (s) s.value = n.text }
  changed()
}
function show(p) {
  if (V.at === p) return
  if (timer) keep(true)
  Object.assign(V, { at: p, parts: [], m: '', backs: [], edit: -1, clash: null, gone: '', sug: null, wait: true }); localStorage.vaultlast = p
  for (let f = folder(p); f; f = folder(f)) V.open.add(f)
  fetchNote(p).then(() => { V.wait = false; if (V.at === p && V.fresh === p) { V.fresh = ''; const t = $('vname'); t?.focus(); t?.select() } changed() })
}
/** Kept half a second after the last letter. If the file changed elsewhere meanwhile, you choose. */
function keep(now) {
  clearTimeout(timer)
  const p = V.at, run = async () => {
    timer = 0; const t = text(); if (t === last || !p) return
    try { const r = await ask({ do: 'write', p, text: t, m: V.m }); if (r.clash) { if (V.at === p) { V.clash = r; changed() } return } last = t; if (V.at === p) V.m = r.m; loadVault() } catch (e) { say(e) }
  }
  if (now) return run()
  timer = setTimeout(run, 550)
}
addEventListener('pagehide', () => { if (timer && V.at) { const t = text(); if (t !== last) fetch('/api/vault', { method: 'POST', keepalive: true, headers: { 'X-Token': TOKEN, 'Content-Type': 'application/json' }, body: JSON.stringify({ do: 'write', p: V.at, text: t, m: V.m }) }) } })

// ---- drawing a note
function peek(p) { if (V.peek[p] != null) return V.peek[p]; V.peek[p] = ''; get('vault?note=' + enc(p)).then(n => { V.peek[p] = n.text; changed() }).catch(() => { }); return '' }
const section = (t, at) => {
  if (!at) return t.replace(/^---\n[\s\S]*?\n---\n?/, '')
  if (at[0] === '#' && at[1] === '^') { const l = split(t).find(p => p.s.trimEnd().endsWith(at.slice(1))); return l?.s || '' }
  const l = t.split('\n'), w = at.split('#').pop().trim().toLowerCase(), i = l.findIndex(x => /^#{1,6}\s/.test(x) && x.replace(/^#+\s+/, '').trim().toLowerCase() === w); if (i < 0) return ''
  const d = l[i].match(/^#+/)[0].length; let j = i + 1; while (j < l.length && !(/^#{1,6}\s/.test(l[j]) && l[j].match(/^#+/)[0].length <= d)) j++
  return l.slice(i, j).join('\n')
}
let deep = 0
const kit = {
  link(inner, whole) {
    const [to, ...as] = inner.split(/\\?\|/), label = as.join('|'), k = to.search(/[#^]/), name = k < 0 ? to : to.slice(0, k), at = k < 0 ? '' : to.slice(k), p = name ? lead(name) : V.at
    if (whole && p) {
      const w = /^(\d+)(x\d+)?$/.exec(label)?.[1]
      if (PIC.test(p)) return h`<img class="vimg" src="${src(p)}" alt="${w ? base(p) : label || base(p)}" loading="lazy" ${w ? h`width="${w}"` : ''}>`
      if (FILM.test(p)) return h`<video class="vimg" controls preload="metadata" src="${src(p) + at.replace(/^#(?=t=)/, '#')}" data-file="${base(p).toLowerCase()}"></video>`
      if (SOUND.test(p)) return h`<audio controls preload="metadata" src="${src(p)}" data-file="${base(p).toLowerCase()}"></audio>`
      if (/\.md$/i.test(p) && deep < 2) { deep++; try { return h`<span class="vin" data-act="vgo" data-to="${p}"><small>${title(p)}</small>${drawn(section(peek(p), at))}</span>` } finally { deep-- } }
    }
    const sec = /^#t=([\d.]+)/.exec(at), words = label || (name ? title(name) : '') + (at && !sec ? (name ? ' › ' : '') + at.slice(1).replace(/#/g, ' › ') : '')
    return h`<a class="vl ${p ? '' : 'vlx'}" href="${p && /\.md$/i.test(p) ? noteAt(p) : '#'}" data-act="vlink" data-to="${p || ''}" data-name="${name}" data-at="${at}" title="${p || 'Not written yet'}">${words || to}</a>`
  },
  tag: t => h`<button type="button" class="vtag" data-act="vtag" data-v="${t}">#${t}</button>`,
}
const drawn = s => md(s.replace(/(^|\s)\^[\w-]+\s*$/gm, '$1'), { vault: kit })
function prop(k, l) {
  const one = v => /^https?:\/\//.test(v) ? h`<a href="${v}" target="_blank" rel="noopener noreferrer">${v.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '')}</a>` : /^tags?$/i.test(k) ? kit.tag(v.replace(/^#/, '')) : /\[\[/.test(v) ? drawn(v) : v
  return h`<div><dt>${k}</dt><dd>${l.map(v => h`<span>${one(v)}</span>`)}</dd></div>`
}
const rows = s => Math.max(1, s.split('\n').length)
const editor = (p, i) => h`<div class="vedit" data-k="ed${i}"><textarea id="ved" data-in="ved" rows="${rows(p.s)}" class="${/^(```|~~~|---\n)/.test(p.s) ? 'code' : /^#{1,2}\s/.test(p.s) ? 'big' + p.s.match(/^#+/)[0].length : ''}" spellcheck="false" aria-label="This part of the note">${'\n' + p.s}</textarea>${V.sug?.l.length ? h`<div class="vsug" role="listbox">${V.sug.l.map((s, k) => h`<button type="button" role="option" data-act="vsug" data-i="${k}" aria-selected="${k === V.sug.i}">${icon('doc')}<span>${title(s.p)}</span><small>${folder(s.p)}</small></button>`)}</div>` : ''}</div>`
const part = (p, i) => i === V.edit ? editor(p, i) : p.void || i <= 1 && V.parts.slice(0, i).every(x => x.front) && p.s.replace(/^#\s+/, '').trim() === title(V.at) && p.s[0] === '#' ? '' : p.front ? h`<dl class="vprop" data-act="vedit" data-i="0" data-k="front">${front().map(([k, l]) => prop(k, l))}</dl>` : h`<div class="vpart md" data-act="vedit" data-i="${i}" data-k="p${i}">${drawn(p.s)}</div>`

function note() {
  const p = V.at, words = notes.get(p)?.words
  if (V.gone) return empty({ k: 'note', title: 'It is not here any more', act: h`<button class="vo6" data-act="vnew">${icon('plus')}New note</button>` })
  const end = V.parts.length
  return h`<article class="vnote" data-k="n${p}">
    <header class="vhead"><input id="vname" value="${title(p)}" data-act="none" data-vname="${p}" aria-label="Name of the note" autocomplete="off" spellcheck="false"><span class="vacts"><button class="tool" data-act="vsource" aria-pressed="${V.source}" aria-label="As text" title="As text (Ctrl E)">${icon('slash')}</button><button class="tool" data-act="vask" aria-label="Give it to an agent" title="Give it to an agent">${icon('send')}</button><button class="tool" data-act="vdrop" aria-label="Move to the bin" title="Move to the bin">${icon('trash')}</button></span></header>
    ${V.fr ? finder1() : ''}
    ${V.clash ? h`<p class="vclash" role="alert">${icon('warn')}<span>Another program changed this note</span><button class="btn" data-act="vtheirs">Use that one</button><button class="btn quiet" data-act="vmine">Keep mine</button></p>` : ''}
    ${V.source ? h`<textarea id="vsrc" class="vsrc" data-in="vsrc" spellcheck="false" aria-label="${title(p)} as text">${'\n' + join(V.parts)}</textarea>` : h`<div class="vbody">${V.parts.map(part)}${V.edit === end ? editor({ s: '' }, end) : ''}<div class="vend" data-act="vedit" data-i="${end}" data-k="end">${!V.wait && !V.parts.some(x => !x.front) && V.edit !== end ? 'Write here' : ''}</div></div>`}
  </article>`
}
const heads = () => V.parts.flatMap((p, i) => { const m = /^\s{0,3}(#{1,6})\s+(.*?)\s*#*$/.exec(p.s.split('\n')[0]); return m ? [[m[1].length, m[2].replace(/[*_`=]|\[\[|\]\]/g, ''), i]] : [] })
const side = () => {
  const l = heads(), b = V.backs, n = notes.get(V.at), out = [...new Set((n?.to || []).filter(x => x[0] !== '?'))]
  return h`<aside class="vside" data-k="snt">${graph('notes')}
    ${b.length ? h`<section><h3>Linked from</h3>${b.map(x => h`<a href="${noteAt(x.p)}" data-k="b${x.p}"><b class="cut">${title(x.p)}</b>${x.lines.slice(0, 2).map(t => h`<small>${t.replace(/\[\[([^\]|]*\|)?([^\]]*)\]\]/g, '$2').replace(/[*_`#>]|^[-+]\s/g, '')}</small>`)}</a>`)}</section>` : ''}
    ${l.length > 1 ? h`<section class="vout"><h3>In this note</h3>${l.map(([d, w, i]) => h`<button data-act="vjump" data-i="${i}" style="padding-left:${8 + (d - Math.min(...l.map(x => x[0]))) * 12}px" class="cut">${w}</button>`)}</section>` : ''}
    ${out.length ? h`<section><h3>Links to</h3>${out.slice(0, 40).map(p => h`<a href="${/\.md$/i.test(p) ? noteAt(p) : '#'}" data-act="vlink" data-to="${p}" data-k="o${p}"><b class="cut">${title(p)}</b></a>`)}</section>` : ''}</aside>`
}

// ---- the list
const dayOf = t => { if (!t) return ''; const d = new Date(t * 1000), n = new Date(); return d.toDateString() === n.toDateString() ? clock(t) : d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: d.getFullYear() === n.getFullYear() || n - d < 15e9 ? undefined : 'numeric' }) }
const pins = () => { try { return JSON.parse(localStorage.vaultpins || '[]') } catch { return [] } }
function tree(at) {
  const d = V.d, all = [...d.notes.map(n => n.p), ...d.files.map(f => f.p)], kids = f => [d.folders.filter(x => folder(x) === f && x !== PAPERS), all.filter(p => folder(p) === f).sort((a, b) => title(a).localeCompare(title(b), undefined, { numeric: true }))]
  const line = (f, n) => { const [ds, ps] = kids(f); return h`${ds.map(x => h`<button class="vf" data-act="vfold" data-v="${x}" data-k="d${x}" data-drop="${x}" aria-expanded="${V.open.has(x)}" style="--n:${n}">${icon('right')}<span class="cut">${base(x)}</span></button>${V.open.has(x) ? line(x, n + 1) : ''}`)}${ps.map(p => h`<a class="vf" href="${/\.md$/i.test(p) ? noteAt(p) : '#'}" data-act="vlink" data-to="${p}" data-k="f${p}" draggable="true" data-drag="${p}" style="--n:${n}" ${p === V.at && at === 'notes' ? h`aria-current="page"` : ''}>${/\.md$/i.test(p) ? '' : icon(PIC.test(p) ? 'image' : FILM.test(p) ? 'film' : 'file')}<span class="cut">${title(p)}</span><small class="num">${dayOf(notes.get(p)?.t)}</small></a>`)}` }
  const top = pins().filter(p => notes.has(p))
  return h`${top.map(p => h`<a class="vf" href="${noteAt(p)}" data-act="vlink" data-to="${p}" data-k="t${p}" style="--n:0" ${p === V.at && at === 'notes' ? h`aria-current="page"` : ''}>${icon('star')}<span class="cut">${title(p)}</span></a>`)}${line('', 0)}`
}
// ---- all that is kept, in one list: what agents remember, papers, tables, projects, and your notes
const PAPERS = 'Library', repoName = p => p.replace(/[\\/]+$/, '').split(/[\\/]/).pop()
const KINDS = {
  sessions: { w: 'Sessions', ic: 'chats', n: () => S.sessions?.length || '', kids: () => [] },
  memory: { w: 'Remembered', ic: 'drop', n: () => facts().length, kids: () => [] },
  library: { w: 'Papers', ic: 'skill', n: () => L.d?.refs.length || 0, kids: () => { const c = new Set(L.own); for (const r of L.d?.refs || []) for (const x of r.collections || []) for (let p = x; p; p = folder(p)) c.add(p); return [...c].sort((a, b) => a.localeCompare(b, undefined, { numeric: true })).map(p => ({ id: p, w: base(p), deep: p.split('/').length, on: L.f.k === 'collections' && L.f.v === p })) } },
  tables: { w: 'Tables', ic: 'grid', n: () => lists().length, kids: () => lists().map(x => ({ id: x.id, w: x.name, n: x.count, on: DB.at === x.id })) },
  lab: { w: 'Workbench', ic: 'flask', n: () => BN.d?.cells.length || '', kids: () => [] },
  time: { w: 'Timeline', ic: 'clock', n: () => '', kids: () => [] },
  map: { w: 'Projects', ic: 'folder', n: () => repos().length, kids: () => repos().map(p => ({ id: p, w: repoName(p), on: M.repo === p })) },
}
/** The kinds of things as in the main sidebar, and under the chosen one what it holds, on the same line that joins the projects there. */
const kinds = at => h`<nav class="vk0" aria-label="What is kept">${Object.entries(KINDS).map(([k, x]) => { const n = x.n(); return h`<div data-k="k${k}"><a class="vk1 ${at === k && x.kids().some(y => y.on) ? 'vkp' : ''}" href="#/data/${k}" data-act="vkind" data-v="${k}" ${at === k ? h`aria-current="page"` : ''}>${flat(x.ic)}<span>${x.w}</span>${n ? h`<small class="num">${n}</small>` : ''}</a>${at === k ? inside(k) : ''}</div>` })}</nav>`
const inside = at => {
  const l = KINDS[at].kids(), all = at === 'map' ? repos() : []
  return l.length ? h`<div class="vk3">${l.map(y => h`<div data-k="${y.id}" style="--n:${(y.deep || 1) - 1}"><button class="vf" data-act="vkid" data-v="${at}" data-id="${y.id}" title="${y.id}" ${y.on ? h`aria-current="page"` : ''}>${at === 'map' ? sigil(y.id, all, 14) : ''}<span class="cut">${y.w}</span><small class="num">${y.n ?? ''}</small></button></div>`)}</div>` : ''
}
/** All that is kept, for the days of the month. Gathered again only when there is more of it. */
let held = ['', []]
const kept = () => { const k = [V.sign, facts().length, lists().length, L.d?.refs.length || 0, Object.keys(S.tasks).length, S.sessions?.length].join('|'); if (held[0] !== k) held = [k, web().nodes]; return held[1] }
/** What the words also find outside the notes. */
const found = () => {
  const q = V.q.trim().toLowerCase(); if (!q || /^(tag|path|file):/.test(q)) return []
  const has = s => s && s.toLowerCase().includes(q), hit = (ic, w, more, act, v, id) => ({ ic, w, more, act, v, id })
  return [...facts().filter(n => has(n.text)).map(n => hit('drop', factName(n), '', 'vkid', 'memory', n.id)),
    ...(L.d?.refs || []).filter(r => has(r.title) || has((r.authors || []).join(' ')) || has(r.citekey)).map(r => hit('skill', r.title, [(r.authors || [])[0]?.split(',')[0], r.year].filter(Boolean).join(', '), 'vkid', 'paper', r.citekey)),
    ...lists().filter(x => has(x.name)).map(x => hit('grid', x.name, '', 'vkid', 'tables', x.id)),
    ...repos().filter(p => has(repoName(p))).map(p => hit('folder', repoName(p), '', 'vkid', 'map', p))].slice(0, 40)
}
const list = at => {
  const other = V.hits ? found() : []
  return h`<div class="vlist"><header><label class="bq">${icon('search')}<input type="text" id="vq" data-in="vq" value="${V.q}" placeholder="Search or ask" aria-label="Search everything that is kept, or ask" autocomplete="off"><button class="tool" data-act="mind" aria-pressed="${MIND.on}" aria-label="Ask AI" title="Ask AI, or let it do something here">${icon('chat')}</button></label><span class="vmw"><button class="tool" data-act="vmenu" data-v="new" aria-expanded="${V.menu === 'new'}" aria-label="New" title="New">${icon('plus')}</button>${V.menu === 'new' ? h`<div class="vmenu vmenul"><button data-act="vnew">${icon('write')}Note</button><button data-act="vday">${icon('clock')}Today's note</button><button data-act="vadd" data-v="memory">${icon('drop')}Something to remember</button><button data-act="vadd" data-v="library">${icon('skill')}Paper</button><button data-act="vadd" data-v="tables">${icon('grid')}Table</button><button data-act="vfolder">${icon('folder')}Folder</button><hr><button data-act="vbring">${icon('file')}Bring in files</button><button data-act="gather">${icon('globe')}Collect a website</button></div>` : ''}</span><span class="vmw"><button class="tool" data-act="vmenu" data-v="more" aria-expanded="${V.menu === 'more'}" aria-label="More" title="More">${icon('more')}</button>${V.menu === 'more' ? h`<div class="vmenu"><button data-act="vwhole">${icon('fork')}The whole graph</button><button data-act="vreveal">${icon('out')}Show the files</button><hr>${V.d.known.filter(k => k !== V.d.root).slice(0, 6).map(k => h`<button data-act="vuse" data-at="${k}" title="${k}">${icon('folder')}<span class="cut">${base(k.replace(/\\/g, '/'))}</span></button>`)}<button data-act="vpick">${icon('grid')}Open another folder</button></div>` : ''}</span></header>
    ${V.hits ? h`<div class="vtree"><button class="vhit vho" data-act="vasks" data-k="ask">${icon('chat')}<span><b class="cut">${V.q}</b><small>Ask AI</small></span></button>${other.map(x => h`<button class="vhit vho" data-act="${x.act}" data-v="${x.v}" data-id="${x.id}" data-k="o${x.v}${x.id}">${icon(x.ic)}<span><b class="cut">${x.w}</b>${x.more ? h`<small>${x.more}</small>` : ''}</span></button>`)}${V.hits.map(x => h`<a class="vhit" href="${noteAt(x.p)}" data-k="h${x.p}" ${x.p === V.at && at === 'notes' ? h`aria-current="page"` : ''}><b class="cut">${title(x.p)}</b>${x.line ? h`<small>${x.line}</small>` : ''}</a>`)}${V.hits.length + other.length ? '' : h`<p class="vnone">Nothing found</p>`}</div>`
      : h`${month(kept())}${kinds(at)}<nav class="vtree" data-drop="" aria-label="Notes"><section class="vk2" data-k="nts"><h3>${flat('paper')}Notes<button class="tool" data-act="vnew" aria-label="New note" title="New note">${icon('plus')}</button></h3>${tree(at)}</section></nav>`}${bringing()}${gathering()}</div>`
}

// ---- the page
/** The tab of one note, at the very top. */
export const noteName = p => title(p), noteGone = p => V.d && !notes.has(p)
const KEPT = { sessions: 'sessions', memory: 'memory', library: 'library', tables: 'tables', graph: 'graph', map: 'map', lab: 'lab', time: 'time' }
export const vaultPage = r => h`${room(r)}${picker()}`
const graph = (at, more = '') => h`<div class="vlocw" data-k="loc"><canvas class="vlocal" id="vlocal" data-own data-small role="img" aria-label="What this is linked to"></canvas><button class="tool" data-act="vwhole" aria-label="The whole graph" title="The whole graph">${icon('full')}</button></div>${more}`
function room(r) {
  const at = KEPT[r[1]] || 'notes'
  if (!V.d) { loadVault(); return h`<div class="tmf" data-k="vt"></div>` }
  if (!L.d) loadLibrary()
  loadBase()
  const all = (body, cls = '') => h`<div class="tmf" data-k="vt"><div class="tmrm vroom ${r[1] ? 'in' : ''} ${cls}">${list(r[1] ? at : 'graph')}${body}${mindPanel()}</div></div>`
  if (at === 'memory') { if (r[2] && V.want !== r[2]) { V.want = r[2]; MM.at = r[2]; MM.only = 'all'; MM.q = '' } return all(h`<div class="vmid vtab" data-k="mm">${memory()}</div>`, 'v2') }
  if (at === 'sessions') return all(h`<div class="vmid vfin" data-k="fn">${sessions()}</div>`, 'v2')
  if (at === 'library') return all(h`<div class="vmid vlib" data-k="lib">${libraryPage(r)}</div>`, 'v2')
  if (at === 'tables') { if (r[2] && DB.at !== r[2]) Object.assign(DB, { at: r[2], q: '', by: '', up: true, row: '', only: '', sure: '' }); return all(h`<div class="vmid vtab" data-k="tb">${base_()}</div>`, 'v2') }
  if (['read', 'tree'].includes(r[1]) && r[2]) { show(r[2]); return all(V.gone ? h`<div class="vmid" data-k="nt">${note()}</div>` : r[1] === 'read' ? h`<div class="vmid" data-k="rdp">${readPage()}</div>` : h`<div class="vmid vtree1" data-k="mmp">${treePage()}</div>`, 'v2') }
  if (at === 'time') return all(h`<div class="vmid" data-k="tm">${timePage()}</div>`, 'v2')
  if (at === 'lab') return all(h`<div class="vmid" data-k="lb">${benchPage()}</div>`, 'v2')
  if (at === 'map') { const p = r[2] || M.repo || repos()[0]; if (p) mapOf(p); return all(h`<div class="vmid" data-k="mp">${p ? mapPage() : first()}</div>`, 'v2') }
  if (at === 'graph' || !r[1]) return all(h`<div class="vmid vgraph" data-k="gr">${river()}</div>`, 'v2')
  const p = r[1] === 'n' && r[2] ? r[2] : notes.has(localStorage.vaultlast) ? localStorage.vaultlast : [...V.d.notes].filter(n => folder(n.p) !== PAPERS).sort((a, b) => b.t - a.t)[0]?.p || ''
  if (p) show(p)
  return p ? all(h`<div class="vmid" data-k="nt">${note()}</div>${V.gone ? '' : side()}`) : all(h`<div class="vmid" data-k="nt">${first()}</div>`, 'v2')
}
const first = () => empty({ k: 'note', title: 'Notes that link to each other', act: h`<button class="vo6" data-act="vnew">${icon('plus')}New note</button>${V.d.known.length ? h`<button class="vo6" data-act="vuse" data-at="${V.d.known[0]}">Open ${base(V.d.known[0].replace(/\\/g, '/'))}</button>` : h`<button class="vo6" data-act="vpick">Open a folder</button>`}<button class="vo6" data-act="vbring">Bring in files</button>${bringing()}` })

// ---- the graph
const tops = () => [...new Set(V.d.notes.map(n => n.p.includes('/') ? n.p.split('/')[0] : ''))].filter(Boolean).sort()
/** Everything that is kept as points, and what leads from one to another. Near one thing: only that and its neighbours. */
function web(only) {
  const t = tops().filter(x => x !== PAPERS), all = new Map(), links = [], put = (id, more) => all.has(id) || all.set(id, { id, name: title(id.replace(/^\?/, '')), ...more })
  const papers = new Map((L.d?.refs || []).map(r => [PAPERS + '/' + r.citekey + '.md', r]))
  for (const n of V.d.notes) { const r = papers.get(n.p), f = t.indexOf(n.p.split('/')[0]); put(n.p, r ? { t: n.t, name: r.title, tone: 1, says: [(r.authors || [])[0]?.split(',')[0], r.year].filter(Boolean).join(', ') } : { t: n.t, tone: f < 0 ? null : 4 + f % 3, says: n.tags.map(x => '#' + x).join(' ') }) }
  for (const n of V.d.notes) for (const to of n.to) { if (to[0] !== '?' && !notes.has(to) && n.p !== only) continue; put(to, { ghost: true }); links.push([n.p, to]) }
  for (const p of repos()) put('*map:' + p, { name: repoName(p), tone: 3, says: 'Project' })
  for (const n of facts()) { put('*memory:' + n.id, { t: n.t, name: factName(n), tone: 0, says: 'Remembered' }); if (all.has('*map:' + n.repo)) links.push(['*memory:' + n.id, '*map:' + n.repo]) }
  for (const x of lists()) { put('*tables:' + x.id, { name: x.name, tone: 2, says: 'Table' }); for (const j of x.jobs || []) { const p = '*map:' + S.tasks[j.task]?.repo; if (all.has(p)) links.push(['*tables:' + x.id, p]) } }
  // whom you worked with, what was talked about, and the pages that are open
  const flat = q => String(q || '').replace(/\\/g, '/').replace(/\/+$/, '').toLowerCase(), home = new Map([...all.keys()].filter(x => x.startsWith('*map:')).map(x => [flat(x.slice(5)), x]))
  const who = e => { const id = '*agent:' + e; put(id, { name: agent(e)?.name || e, tone: 4, hue: tint({ engine: e }), says: 'Agent', big: 1 }); return id }
  const at = q => { const f = flat(q); if (!f) return ''; if (!home.has(f)) { put('*place:' + q, { name: repoName(q), tone: 3, says: 'Folder' }); home.set(f, '*place:' + q) } return home.get(f) }
  const tie = (id, e, q) => { if (e) links.push([id, who(e)]); const f = at(q); if (f) links.push([id, f]) }
  for (const t of Object.values(S.tasks).slice(-90)) { put('*task:' + t.id, { t: t.created, name: t.title, tone: 0, says: 'Task', by: t.plays || t.engine, live: t.state === 'running' }); tie('*task:' + t.id, t.plays || t.engine, t.repo); if (S.tasks[t.lead]) links.push(['*task:' + t.id, '*task:' + t.lead]) }
  for (const c of (S.sessions || []).flatMap(f => f.chats.map(c => ({ ...c, path: f.path }))).sort((a, b) => b.t - a.t).slice(0, 110)) { put('*chat:' + c.id, { t: c.t, name: c.title, tone: 6, says: 'Conversation', by: c.by }); tie('*chat:' + c.id, c.by, c.path) }
  for (const w of S.www?.tabs || []) if (w.url && !w.who) { const site = (/^https?:\/\/(?:www\.)?([^/]+)/.exec(w.url) || [])[1]; if (!site) continue; put('*web:' + w.id, { name: w.title || site, tone: 5, says: site }); put('*you:', { name: 'You', tone: null, big: 1 }); links.push(['*web:' + w.id, '*you:']) }
  if (all.has('*you:')) for (const id of [...all.keys()]) if (id.startsWith('*agent:')) links.push(['*you:', id])
  const many = new Map(); for (const l of links) for (const x of l) many.set(x, (many.get(x) || 0) + 1)
  const stray = id => id.startsWith('*place:') && many.get(id) < 3          // a folder one talk was held in says nothing
  return { nodes: [...all.values()].filter(n => !stray(n.id)).map(n => ({ ...n, sort: sortOf(n.id), on: n.id === only })), links: links.filter(l => !l.some(stray)) }
}
const sortOf = id => ({ memory: 'memory', tables: 'tables', map: 'projects', place: 'projects', task: 'tasks', chat: 'chats', web: 'pages', agent: 'agents', you: 'agents' })[/^\*(\w+):/.exec(id)?.[1]] || (id.startsWith(PAPERS + '/') ? 'papers' : 'notes')
const enter = (id, e) => {
  if (!id) return
  const m = /^\*(\w+):([\s\S]*)$/.exec(id), go = { task: '#/task/' + m?.[2] + '/talk', chat: '#/traces/' + enc(m?.[2] || ''), web: '#/web/' + m?.[2], agent: '#/agents', you: '#/data/graph', place: '#/data/graph' }[m?.[1]]
  if (go) { location.hash = go; return }
  if (m) return VAULTACT.vkid(e, { v: m[1], id: m[2] })
  VAULTACT.vlink(e, id[0] === '?' ? { to: '', name: id.slice(1) } : { to: id })
}
/** The line over the month, and the one over the console, go on from the line in the main sidebar where that is near. */
function level() {
  const el = document.querySelector('.vroom'), l = document.querySelector('.pane .list'); if (!el || l?.scrollTop) return
  const end = el.getBoundingClientRect().bottom, v = [...l?.querySelectorAll(':scope>.sgrp+.sgrp') || []].map(x => end - x.getBoundingClientRect().top).find(x => x > 205 && x < 300) || 230
  if (el.style.getPropertyValue('--low') !== v + 'px') el.style.setProperty('--low', v + 'px')
}
addEventListener('resize', () => requestAnimationFrame(level))
export function drawVault() {
  level()
  drawBench(); drawMind()
  drawMap()
  if (!V.d) return
  if (!S.sessions) again()
  drawTime(); drawTree(); lightFound()
  const a = $('vweb'), b = $('vlocal'), more = [V.sign, facts().length, L.d?.refs.length || 0, lists().length, Object.keys(S.tasks).length, S.sessions?.length, (S.www?.tabs || []).map(t => t.id + t.title).join()].join('|')
  if (a) drawRiver(trails(a, more + Object.values(S.tasks).filter(t => t.state === 'running').map(t => t.id), () => web(), TRAILS), V.q)
  if (b) { const f = location.hash.startsWith('#/data/memory') && factAt(), on = f ? '*memory:' + f.id : V.at; sky(b, more + on, () => web(on), { open: enter }) }
  const t = $('ved'); if (t && t._i !== V.edit + V.at) ready(t); else if (t && !SELF) fit(t)
  const s = $('vsrc'); if (s && !s._on) { s._on = true; s.focus(); s.setSelectionRange(0, 0); fit(s) }
}

// ---- writing
const SELF = CSS.supports('field-sizing', 'content')
const fit = t => { if (SELF) return; t.style.height = 'auto'; t.style.height = t.scrollHeight + 'px' }
function ready(t) {
  t._i = V.edit + V.at; fit(t); t.focus({ preventScroll: true })
  const at = V.put == null ? t.value.length : V.put < 0 ? t.value.length + 1 + V.put : Math.min(V.put, t.value.length); V.put = null
  t.setSelectionRange(at, at); t.scrollIntoView({ block: 'nearest' })
  t.onblur = () => setTimeout(() => { if (document.activeElement !== t && $('ved') === t && !document.hidden) shut() }, 120)
}
/** The part you were in becomes text of the note again. */
function shut() { if (V.edit < 0) return; V.parts = split(text()); V.edit = -1; V.sug = null; keep(); changed() }
function into(i, caret) {
  const t = text(), before = V.edit; V.parts = split(t)
  if (before >= 0 && before !== i) keep()
  V.edit = Math.max(0, Math.min(i, V.parts.length)); V.put = caret ?? null; V.sug = null
  if (V.edit === V.parts.length) { const l = V.parts.at(-1); if (l) l.gap = l.gap.length > 1 && !l.gap.trim() ? l.gap : '\n\n'; V.parts.push({ s: '', gap: '' }) }
  changed()
}
const swapText = (t, a, z, s, caret) => { t.setRangeText(s, a, z, 'end'); if (caret != null) t.setSelectionRange(caret, caret); fit(t); keep(); suggest(t) }
function suggest(t) {
  const m = /\[\[([^\[\]|#\n]{0,60})$/.exec(t.value.slice(0, t.selectionStart)), had = V.sug
  if (!m) { V.sug = null; if (had) changed(); return }
  const q = m[1].toLowerCase(), l = [...V.d.notes, ...V.d.files].map(n => { const s = title(n.p).toLowerCase(), i = s.indexOf(q); return { p: n.p, w: i < 0 ? -1 : i ? 1 : 2 } }).filter(x => x.w > 0 && x.p !== V.at).sort((a, b) => b.w - a.w || title(a.p).localeCompare(title(b.p))).slice(0, 8)
  V.sug = { l, i: 0, a: t.selectionStart - m[1].length }; changed()
}
function choose(i) {
  const t = $('ved'), s = V.sug, p = s?.l[i]?.p; if (!t || !p) return
  const name = /\.md$/i.test(p) ? title(p) : base(p), way = lead(name) === p ? name : p.replace(/\.md$/i, ''), z = t.selectionStart, more = t.value.slice(z, z + 2) === ']]' ? 2 : 0
  V.sug = null; swapText(t, s.a, z + more, way + ']]'); t.focus()
}
document.addEventListener('keydown', e => {
  if ((e.ctrlKey || e.metaKey) && !e.shiftKey && !e.altKey && e.key.toLowerCase() === 'e' && /^#\/(data(\/n|$)|note)/.test(location.hash)) { e.preventDefault(); return VAULTACT.vsource() }
  if (e.target.id === 'vname' && e.key === 'Enter') { e.preventDefault(); e.target.blur(); return into(V.parts.length) }
  const t = e.target; if (t.id !== 'ved' || e.isComposing) return
  const a = t.selectionStart, z = t.selectionEnd, v = t.value, stop = () => { e.preventDefault(); e.stopPropagation() }
  if (V.sug?.l.length) {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { stop(); V.sug.i = (V.sug.i + (e.key === 'ArrowDown' ? 1 : -1) + V.sug.l.length) % V.sug.l.length; return changed() }
    if (e.key === 'Enter' || e.key === 'Tab') { stop(); return choose(V.sug.i) }
    if (e.key === 'Escape') { stop(); V.sug = null; return changed() }
  }
  if (e.key === 'Escape') { stop(); return shut() }
  if ((e.ctrlKey || e.metaKey) && /^[bi]$/i.test(e.key)) { stop(); const w = e.key.toLowerCase() === 'b' ? '**' : '*'; return swapText(t, a, z, w + v.slice(a, z) + w, a === z ? a + w.length : z + 2 * w.length) }
  const code = /^(```|~~~|---\n)/.test(v), line = v.slice(v.lastIndexOf('\n', a - 1) + 1, a)
  if (e.key === 'ArrowUp' && a === z && !v.slice(0, a).includes('\n') && V.edit > 0) { stop(); return into(V.edit - 1) }
  if (e.key === 'ArrowDown' && a === z && !v.slice(a).includes('\n') && V.edit < V.parts.length - 1) { stop(); return into(V.edit + 1, 0) }
  if (e.key === 'Backspace' && a === 0 && z === 0 && V.edit > 0 && !V.parts[V.edit - 1].front) { stop(); const p = V.parts[V.edit - 1], n = p.s.length; V.parts.splice(V.edit - 1, 2, { s: p.s + v, gap: V.parts[V.edit].gap }); V.edit--; V.put = n; t._i = null; t.id = ''; keep(); return changed() }
  if (e.key === 'Tab' && ITEM.test(line + ' ')) { stop(); const s = a - line.length; return e.shiftKey ? /^( {1,4}|\t)/.test(line) && swapText(t, s, s + line.match(/^( {1,4}|\t)/)[0].length, '', a - line.match(/^( {1,4}|\t)/)[0].length) : swapText(t, s, s, '    ', a + 4) }
  if (e.key === 'Enter' && !e.shiftKey && !code && a === z) {
    const li = /^(\s*)([-*+]|(\d+)([.)]))(\s+)(\[[ xX]\]\s+)?(.*)$/.exec(line), q = /^\s*>\s?/.exec(line)
    if (li) { stop(); if (!li[7].trim()) return swapText(t, a - line.length, a, '', a - line.length); return swapText(t, a, z, '\n' + li[1] + (li[3] ? +li[3] + 1 + li[4] : li[2]) + li[5] + (li[6] ? '[ ] ' : '')) }
    if (q && line.trim() !== '>') { stop(); return swapText(t, a, z, '\n> ') }
    if (/^#{1,6}\s/.test(v) || !line.trim() && a === v.length) { stop(); const i = V.edit, s = v.slice(0, a).replace(/\n+$/, ''), r = v.slice(a), cur = V.parts[i]; V.parts.splice(i, 1, { s, gap: '\n\n' }, { s: r, gap: cur.gap }); V.edit = i + 1; V.put = 0; keep(); return changed() }
  }
}, true)
const sending = async files => {
  const t = $('ved') || $('vsrc'); let out = []
  for (const f of files) { try { const r = await fetch(`/api/vault?put=${enc(f.name || 'Picture.png')}&note=${enc(V.at)}`, { method: 'POST', headers: { 'X-Token': TOKEN }, body: f }), d = await r.json(); if (!r.ok) throw Error(d.error); out.push(`![[${d.name}]]`) } catch (e) { say(e) } }
  if (!out.length) return
  await loadVault()
  if (t?.isConnected) { t.focus(); t.setRangeText(out.join('\n'), t.selectionStart, t.selectionEnd, 'end'); fit(t); keep() } else { V.parts = split(text().replace(/\n*$/, '') + '\n\n' + out.join('\n') + '\n'); keep(); changed() }
}
document.addEventListener('paste', e => { if (!/^(ved|vsrc)$/.test(e.target.id)) return; const f = [...e.clipboardData.files]; if (f.length) { e.preventDefault(); e.stopPropagation(); sending(f.map(x => x.name === 'image.png' ? new File([x], 'Picture ' + new Date().toISOString().slice(0, 19).replace(/[T:]/g, '-') + '.png', { type: x.type }) : x)) } }, true)
let carried = ''
document.addEventListener('dragstart', e => { const n = e.target.closest?.('[data-drag]'); carried = n ? n.dataset.drag : ''; if (n) e.dataTransfer.setData('text/plain', `[[${title(carried)}]]`) })
/** Files may be dropped anywhere on the page of your notes. What can be shown goes into the open note, all else becomes a note. */
const lands = e => !carried && !B.on && V.d && e.dataTransfer?.types.includes('Files') && /^#\/data(\/(n|graph)|$)/.test(location.hash) && !e.target.closest?.('.say1,.dock1,.newbox,.scrim')
const shown = e => e.target.closest?.('.vmid') && V.at && e.dataTransfer.files.length && [...e.dataTransfer.files].every(f => PIC.test(f.name) || FILM.test(f.name) || SOUND.test(f.name))
document.addEventListener('dragover', e => { const f = carried && e.target.closest?.('[data-drop]'), n = lands(e); if (n) e.dataTransfer.dropEffect = 'copy'; if (f || n) { e.preventDefault(); e.stopPropagation() } for (const x of document.querySelectorAll('.vf.to')) if (x !== f) x.classList.remove('to'); if (f && f.dataset.drop) f.classList.add('to') }, true)
document.addEventListener('drop', async e => {
  const f = carried && e.target.closest?.('[data-drop]'), n = lands(e)
  if (n) { e.preventDefault(); e.stopPropagation(); return shown(e) ? sending([...e.dataTransfer.files]) : dropped(e.dataTransfer) }
  if (!f) return
  e.preventDefault(); e.stopPropagation(); const p = carried, to = f.dataset.drop; carried = ''; if (folder(p) !== to) moved(p, (to ? to + '/' : '') + base(p))
}, true)
document.addEventListener('dragend', () => { carried = ''; document.querySelectorAll('.vf.to').forEach(x => x.classList.remove('to')) })
document.addEventListener('change', e => { const p = e.target.dataset?.vname; if (p == null) return; const n = e.target.value.trim(); if (!n || n === title(p)) { e.target.value = title(p); return } moved(p, (folder(p) ? folder(p) + '/' : '') + n + '.md', e.target) })
async function moved(p, to, field) {
  if (timer) await keep(true)
  try { const r = await ask({ do: 'move', p, to }); if (r.links) toast(many(r.links, 'note') + ' now ' + (r.links > 1 ? 'link' : 'links') + ' to the new name'); await loadVault(); if (V.at === p) { V.at = r.p; localStorage.vaultlast = r.p; await fetchNote(r.p, true); history.replaceState(null, '', noteAt(r.p)); dispatchEvent(new HashChangeEvent('hashchange')) } } catch (e) { if (field) field.value = title(p); say(e) }
}
const made = async b => { try { const r = await ask(b); await loadVault(); return r.p } catch (e) { say(e) } }
B.seen = async () => { while (reading) await new Promise(ok => setTimeout(ok, 40)); await loadVault() }
B.open = p => { if (/^#\/data/.test(location.hash) || !B.mine) openNote(p) }
const openNote = (p, fresh) => { if (!p) return; if (fresh) V.fresh = p; location.hash = noteAt(p) }
// ---- finding words in the open note, and putting others in their place
const places = () => { const q = V.fr?.q; if (!q) return []; const t = text().toLowerCase(), k = q.toLowerCase(), l = []; for (let i = t.indexOf(k); i >= 0 && l.length < 5000; i = t.indexOf(k, i + k.length)) l.push(i); return l }
const finder1 = () => { const n = places().length; return h`<div class="vfr" data-k="fr"><input id="frq" type="text" data-in="frq" value="${V.fr.q}" placeholder="Find" aria-label="Find" autocomplete="off" spellcheck="false"><span class="num">${V.fr.q ? n ? `${Math.min(V.fr.i + 1, n)} of ${n}` : 'None' : ''}</span><button class="tool" data-act="frnext" data-v="-1" aria-label="Previous">${icon('up')}</button><button class="tool" data-act="frnext" data-v="1" aria-label="Next">${icon('down')}</button><input id="frr" type="text" data-in="frr" value="${V.fr.r}" placeholder="Replace with" aria-label="Replace with" autocomplete="off" spellcheck="false"><button class="btn quiet" data-act="fronce" ${n ? '' : 'disabled'}>Replace</button><button class="btn quiet" data-act="frall" ${n ? '' : 'disabled'}>All</button><button class="tool" data-act="frshut" aria-label="Done">${icon('check')}</button></div>` }
function found1() { const q = V.fr?.q.toLowerCase(), b = document.querySelector('.vbody'); if (!q || !b) return []; const w = document.createTreeWalker(b, NodeFilter.SHOW_TEXT), l = []; while (w.nextNode()) { const t = w.currentNode.data.toLowerCase(); for (let i = t.indexOf(q); i >= 0; i = t.indexOf(q, i + q.length)) { const r = new Range(); r.setStart(w.currentNode, i); r.setEnd(w.currentNode, i + q.length); l.push(r) } } return l }
function lightFound() { if (!window.CSS?.highlights) return; if (!V.fr) { if (CSS.highlights.size) { CSS.highlights.delete('fr'); CSS.highlights.delete('fr1') } return } const l = found1(); CSS.highlights.set('fr', new Highlight(...l)); const one = l[V.fr.i % (l.length || 1)]; CSS.highlights.set('fr1', new Highlight(...one ? [one] : [])) }
function jumpFound(by) { const n = places().length; if (!n) return; V.fr.i = (V.fr.i + by + n) % n; changed(); requestAnimationFrame(() => { const l = found1(); l[V.fr.i % (l.length || 1)]?.startContainer.parentElement.scrollIntoView({ block: 'center', behavior: 'smooth' }) }) }
function swapFound(all) { const l = places(), { q, r } = V.fr; if (!l.length) return; let t = text(); for (const i of all ? l.reverse() : [l[V.fr.i] ?? l[0]]) t = t.slice(0, i) + r + t.slice(i + q.length); V.parts = split(t); V.edit = -1; const s = $('vsrc'); if (s) s.value = t; keep(); changed(); if (all) toast(many(l.length, 'place') + ' changed') }
/** What the menu of the right mouse button does with a note, open or not. */
const opened = async p => { if (V.at !== p || !/^#\/(data\/n|note)\//.test(location.hash)) openNote(p); for (let i = 0; i < 60 && (V.at !== p || V.wait); i++) await new Promise(ok => setTimeout(ok, 40)); await new Promise(ok => requestAnimationFrame(() => setTimeout(ok, 30))) }
const read1 = async p => V.at === p && !V.wait ? text() : (await get('vault?note=' + enc(p))).text
export const NOTE = {
  title: p => title(p), folder: p => folder(p), drawn: s => drawn(s), now: () => text(), moved, text: read1,
  pinned: p => pins().includes(p), pin(p) { const l = pins(); localStorage.vaultpins = JSON.stringify(l.includes(p) ? l.filter(x => x !== p) : [...l, p]) },
  async rename(p) { await opened(p); const t = $('vname'); t?.focus(); t?.select() },
  async find(p) { await opened(p); const s = String(getSelection()).trim(); V.fr = { q: s.length < 80 && !s.includes('\n') ? s : '', r: '', i: 0 }; changed(); requestAnimationFrame(() => $('frq')?.focus()) },
  async prop(p) { await opened(p); if (V.source) VAULTACT.vsource(); const f = V.parts[0]?.front; if (f) { V.parts[0].s = V.parts[0].s.replace(/\n---\s*$/, '\nname: \n---'); V.put = -4 - 1 } else { V.parts.unshift({ s: '---\nname: \n---', gap: '\n\n', front: true }); V.put = -5 } const at = V.parts[0].s.length - 10; into(0, at); requestAnimationFrame(() => $('ved')?.setSelectionRange(at, at + 4)) },
  async twin(p) { const t = await read1(p); openNote(await made({ do: 'new', name: title(p) + ' copy', folder: folder(p), text: t })) },
  async merge(p, to) { if (timer) await keep(true); const r = await ask({ do: 'merge', p, into: to }); V.at = ''; await loadVault(); openNote(to); toast(`${title(p)} is now part of ${title(to)}`, false, ['Undo', async () => { try { const b = await ask({ do: 'unmerge', key: r.undo }); V.at = ''; await loadVault(); openNote(b.p) } catch (e) { say(e) } }]) },
  say: async p => aloud((await read1(p)).replace(/^---\n[\s\S]*?\n---\n/, '')),
  async ask(p) { await opened(p); VAULTACT.vask() },
  async print(p) { const f = document.createElement('iframe'); f.className = 'paperf'; f.src = '/pane#/note/' + enc(p); document.body.append(f); await new Promise(ok => f.onload = ok); const w = f.contentWindow; for (let i = 0; i < 100 && !w.document.querySelector('.vbody .vpart'); i++) await new Promise(ok => setTimeout(ok, 60)); await Promise.all([...w.document.images].map(x => x.decode().catch(() => { }))); w.document.title = title(p); w.addEventListener('afterprint', () => setTimeout(() => f.remove(), 300)); w.focus(); w.print() },
  outside: p => ask({ do: 'outside', p }), reveal: p => ask({ do: 'reveal', p }), drop: p => VAULTACT.vdrop(null, { to: p }),
}
export const VAULTACT = {
  none() { },
  vkind(e, d) {
    e?.preventDefault?.(); const here = location.hash.startsWith('#/data/' + d.v)
    if (d.v === 'library' && !here) LIBACT.lifilter(null, { f: '', v: '' })
    if (!here) location.hash = '#/data/' + d.v
  },
  vkid(e, d) {
    if (d.v === 'paper') return location.hash = '#/data/library/i/' + enc(d.id)
    if (d.v === 'library') { LIBACT.lifilter(null, { f: 'collections', v: d.id }); return location.hash = '#/data/library' }
    if (d.v === 'memory') V.want = ''
    location.hash = '#/data/' + d.v + '/' + enc(d.id)
  },
  vadd(e, d) {
    V.menu = false; location.hash = '#/data/' + d.v
    if (d.v === 'tables') DB.add = true
    changed(); setTimeout(() => $({ memory: 'mmtext', library: 'liadd', tables: 'dbname' }[d.v])?.focus(), 120)
  },
  ...READACT, ...RIVER, ...BENCHACT,
  frnext(e, d) { jumpFound(+d.v) },
  frshut() { V.fr = null; changed() },
  fronce() { swapFound(false) },
  frall() { swapFound(true) }, ...MINDACT,
  vasks() { const q = V.q; V.q = ''; V.hits = null; const f = $('vq'); if (f) f.value = ''; askMind(q) },
  vopen: (e, d) => enter(d.id, e),
  vwhole() { V.menu = false; location.hash = '#/data' },
  vfold(e, d) { V.open.has(d.v) ? V.open.delete(d.v) : V.open.add(d.v); localStorage.vaultopen = JSON.stringify([...V.open]); changed() },
  async vnew() { V.menu = ''; V.q = ''; V.hits = null; const f = $('vq'); if (f) f.value = ''; openNote(await made({ do: 'new', ...(V.at && folder(V.at) ? { folder: folder(V.at) } : {}) }), true) },
  async vday() { V.menu = ''; openNote(await made({ do: 'day' })) },
  ...BRACT, ...GAACT, gather() { V.menu = ''; GAACT.gather() },
  vbring() { V.menu = false; choosing() },
  vmenu(e, d) { V.menu = V.menu === d.v ? '' : d.v; changed() },
  async vfolder() { V.menu = false; const p = await made({ do: 'folder', in: V.at ? folder(V.at) : '' }); if (p) toast(base(p) + ' is there. Drag notes into it') },
  async vreveal() { V.menu = false; changed(); ask({ do: 'reveal' }).catch(say) },
  async vuse(e, d) { V.menu = false; try { if ((await ask({ do: 'choose', at: d.at })).why) return; Object.assign(V, { d: null, sign: '', at: '', parts: [], hits: null, q: '' }); localStorage.removeItem('vaultlast'); location.hash = '#/data'; changed() } catch (x) { say(x) } },
  async vpick() { const at = S.linux?.folder === false ? await typed() : ''; changed(); if (S.linux?.folder !== false || at) return VAULTACT.vuse(null, { at }) },
  vedit(e, d) { if (e.target.closest?.('a,button,video,audio,summary,.vin') || String(getSelection())) return; into(+d.i) },
  async vlink(e, d) {
    e?.preventDefault?.()
    const t = /^#t=([\d.]+)/.exec(d.at || '')
    if (t && d.to) { const v = [...document.querySelectorAll('.vbody [data-file]')].find(x => x.dataset.file === base(d.to).toLowerCase()); if (v) { v.currentTime = +t[1]; v.play().catch(() => { }); return v.scrollIntoView({ block: 'nearest', behavior: 'smooth' }) } }
    if (!d.to) { if (!d.name) return; const f = d.name.replace(/\.md$/i, ''); return openNote(await made({ do: 'new', name: base(f), folder: folder(f) || folder(V.at) })) }
    if (!/\.md$/i.test(d.to)) return ask({ do: 'open', p: d.to }).catch(say)
    if (e && (e.ctrlKey || e.metaKey)) return location.hash = '#/note/' + enc(d.to)
    openNote(d.to)
    if (d.at?.[0] === '#' && d.at[1] !== '^') setTimeout(() => { const w = d.at.split('#').pop().trim().toLowerCase(), h1 = heads().find(x => x[1].trim().toLowerCase() === w); if (h1) VAULTACT.vjump(null, { i: h1[2] }) }, 350)
  },
  vgo(e, d) { if (!e.target.closest?.('a,button')) openNote(d.to) },
  vtag(e, d) { V.q = 'tag:#' + d.v; const f = $('vq'); if (f) f.value = V.q; location.hash = V.at ? noteAt(V.at) : '#/data'; find() },
  vtick(e, d) { const i = +e.target.closest('.vpart').dataset.i; let n = -1; V.parts[i].s = V.parts[i].s.replace(/^([ \t>]*(?:[-*+]|\d+[.)])\s+\[)([ xX])(?=\]\s)/gm, (a, b, c) => ++n === +d.n ? b + (c === ' ' ? 'x' : ' ') : a); keep(); changed() },
  vsug(e, d) { choose(+d.i) },
  vsource() { const t = text(); V.parts = split(t); V.edit = -1; V.source = !V.source; if (t !== last) keep(); changed() },
  vjump(e, d) { document.querySelector(`.vpart[data-i="${d.i}"]`)?.scrollIntoView({ block: 'start', behavior: 'smooth' }) },
  async vdrop(e, d) { const p = d?.to || V.at; if (p === V.at) { clearTimeout(timer); timer = 0 } try { const r = await ask({ do: 'drop', p }); if (p === V.at) { V.at = ''; localStorage.removeItem('vaultlast') } await loadVault(); if (decodeURIComponent(location.hash).endsWith('/' + p)) location.hash = '#/data'; changed(); toast(title(p) + ' is in the bin', false, ['Undo', async () => openNote(await made({ do: 'back', bin: r.bin, to: p }))]) } catch (x) { say(x) } },
  vask() { dispatchEvent(new CustomEvent('begin', { detail: `Read my note "${title(V.at)}" (${V.d.root.replace(/\\/g, '/')}/${V.at}) and ` })) },
  vtheirs() { const c = V.clash; V.clash = null; V.m = c.m; last = c.text; V.parts = split(c.text); V.edit = -1; const s = $('vsrc'); if (s) s.value = c.text; changed() },
  vmine() { V.m = V.clash.m; V.clash = null; last = null; keep(true); changed() },
}
let asked = 0
async function find() { const n = ++asked, q = V.q.trim(); if (!q) { V.hits = null; return changed() } try { const r = await ask({ do: 'find', q }); if (n === asked) { V.hits = r.hits; changed() } } catch (e) { say(e) } }
GA.open = p => { location.hash = '#/data/n/' + encodeURIComponent(p) }
export const VAULTIN = { ...GAIN, frq: v => { V.fr.q = v; V.fr.i = 0; changed(); requestAnimationFrame(() => jumpFound(0)) }, frr: v => { V.fr.r = v }, ...BENCHIN, ...BRIN, vq: v => { V.q = v; $('vweb')?._net?.find(v); clearTimeout(find.t); find.t = setTimeout(find, 140) }, ved: () => { const t = $('ved'); fit(t); keep(); suggest(t) }, vsrc: () => { fit($('vsrc')); keep() } }
document.addEventListener('pointerdown', e => { if (V.menu && !e.target.closest('.vmw')) { V.menu = false; changed() } if (e.target.closest?.('.vsug')) e.preventDefault() })
// What is open, for an AI that is asked about "this"; and its answers drawn as notes are.
MIND.draw = s => drawn(s)
MIND.at = () => { const r = decodeURIComponent(location.hash).split('/'); return r[2] === 'library' && ['i', 'read'].includes(r[3]) ? 'paper:' + r[4] : r[2] === 'tables' && (r[3] || DB.at) ? 'table:' + (r[3] || DB.at) : r[2] === 'n' ? 'note:' + V.at : '' }
document.addEventListener('keydown', e => { if (e.target.id === 'vq' && e.key === 'Enter' && !e.isComposing && V.q.trim()) { e.preventDefault(); VAULTACT.vasks() } })
