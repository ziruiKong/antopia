// The library: what you read and cite. Each reference is a note in Library with its PDF beside it (library.py), so everything here is also in your notes.
import { TOKEN, get, h, icon, many, post, toast } from './core.js?v=6fda234961'
import { changed } from './store.js?v=c024a580d3'
import { empty } from './void.js?v=abd96cabd5'
import { PAPERACT, PAPERIN, drawPaper, marked, pages } from './paper.js?v=4ab919df75'

const load = (k, d) => { try { return JSON.parse(localStorage[k]) ?? d } catch { return d } }
export const L = { d: null, by: new Map(), q: '', f: load('lifilter', { k: '', v: '' }), sort: load('lisort', { by: 'added', up: false }), own: load('licols', []), at: '', from: '', sel: [], one: {}, menu: '', pick: null, busy: 0, top: 0, left: false, all: false, name: null, slim: false, over: false }
const $ = id => document.getElementById(id), enc = encodeURIComponent, say = e => toast(e.message, true), ask = b => post('library', b)
const HOME = '#/data/library', here = () => location.hash.startsWith(HOME), reading = () => location.hash.startsWith(HOME + '/read/')
const noteAt = p => '#/data/n/' + enc(p), title = p => p.slice(p.lastIndexOf('/') + 1).replace(/\.md$/i, '')
const TYPES = { article: 'Article', conference: 'Conference paper', book: 'Book', chapter: 'Chapter', thesis: 'Thesis', report: 'Report', preprint: 'Preprint', webpage: 'Web page', dataset: 'Data', software: 'Software', other: 'Other' }
const STATES = { 'to read': 'To read', reading: 'Reading', read: 'Read' }, STYLES = { apa: 'APA 7', mla: 'MLA 9', chicago: 'Chicago', ieee: 'IEEE', gbt: 'GB/T 7714' }
const last = n => n.split(',')[0], names = r => { const l = (r.authors || r.editors || []).map(last); return l.length > 2 ? l[0] + ' et al.' : l.join(' and ') }

// ---- reading it
let asking = false
export async function loadLibrary() {
  if (asking) return
  asking = true
  try {
    const d = await get('library?sign=' + (L.d?.sign || ''))
    if (!d.same) {
      L.d = d; L.by = new Map(d.refs.map(r => [r.citekey, r])); L.sel = L.sel.filter(k => L.by.has(k)); if (!L.by.has(L.at)) L.at = ''
      for (const r of d.refs) r._ = [r.title, ...(r.authors || []), r.year, r.venue, ...(r.tags || []), ...(r.collections || []), r.citekey, r.doi, r.arxiv, r.publisher].join(' ').toLowerCase()
      if (L.at) detail(L.at)
      changed()
    }
  } catch (e) { if (!L.d) { L.d = { sign: '', refs: [], getting: [], why: {} }; changed(); say(e) } } finally { asking = false }
}
setInterval(() => { if (here() && !document.hidden) loadLibrary() }, 2500)
/** What only one reference shows: its abstract, your notes, who speaks of it. */
async function detail(key) {
  const sign = L.d?.sign
  if (!L.by.has(key) || L.one[key]?.sign === sign || L.wants === key + sign) return
  L.wants = key + sign
  try { L.one[key] = { ...await get('library?key=' + enc(key)), sign }; changed() } catch { L.wants = '' }
}

// ---- which of them, in what order
const inside = (x, v) => x === v || x.startsWith(v + '/')
const fits = r => !L.f.k || (L.f.k === 'status' ? (r.status || 'to read') === L.f.v : (r[L.f.k] || []).some(x => L.f.k === 'tags' ? x === L.f.v : inside(x, L.f.v)))
const order = { title: r => (r.title || '').toLowerCase(), who: r => names(r).toLowerCase(), year: r => r.year || '', venue: r => (r.venue || r.publisher || '').toLowerCase(), added: r => r.added || '' }
let had = { key: '', l: [] }
function rows() {
  const key = [L.d.sign, L.q, L.f.k, L.f.v, L.sort.by, L.sort.up].join('|')
  if (had.key === key) return had.l
  const w = L.q.toLowerCase().split(/\s+/).filter(Boolean), of = order[L.sort.by], m = L.sort.up ? 1 : -1
  return (had = { key, l: L.d.refs.filter(r => fits(r) && w.every(x => r._.includes(x))).map(r => [of(r), r]).sort((a, b) => !a[0] - !b[0] || m * a[0].localeCompare(b[0], undefined, { numeric: true }) || order.title(a[1]).localeCompare(order.title(b[1]), undefined, { numeric: true })).map(x => x[1]) }).l
}
const chosen = () => L.sel.length ? L.sel : L.at ? [L.at] : []

// ---- the page
const addBox = () => h`<label class="li-add">${L.busy ? h`<i class="spin"></i>` : icon('plus')}<input type="text" id="liadd" data-in="liadd" placeholder="Add by DOI, link, ISBN or title" aria-label="Add a reference by its DOI, link, ISBN or title" autocomplete="off" spellcheck="false"></label>${L.pick ? h`<div class="li-pick" role="listbox" aria-label="Which one">${L.pick.l.map((x, i) => h`<button type="button" role="option" data-act="litake" data-i="${i}" data-k="p${i}"><b class="cut">${x.title}</b><small class="cut">${[names(x), x.year, x.venue].filter(Boolean).join(' · ')}</small></button>`)}<button type="button" data-act="libare" data-k="bare"><b class="cut">${L.pick.l.length ? 'None of them' : 'Nothing found'}</b><small class="cut">Add “${L.pick.title}” with its title alone</small></button></div>` : ''}`
export function libraryPage(r) {
  if (!L.d) { loadLibrary(); return h`<div class="tmrm li-box" data-k="li"></div>` }
  const key = ['i', 'read'].includes(r[2]) && L.by.has(r[3]) ? r[3] : ''
  if (key && key !== L.from) { L.at = key; L.sel = [key] }
  L.from = key
  if (r[2] === 'read' && key) { detail(key); return reader(L.by.get(key)) }
  if (!L.d.refs.length) return h`<div class="tmrm li-box ${L.over ? 'over' : ''}" data-k="li0">${empty({ k: 'note', title: 'What you read and cite, beside your notes', act: h`<div class="li-first" data-k="first">${addBox()}</div>` })}</div>`
  const l = rows()
  if (!L.at && l.length && !L.slim) L.at = l[0].citekey
  if (L.at) detail(L.at)
  return h`<div class="tmrm li-box ${L.over ? 'over' : ''}" data-k="li"><div class="li-room ${key ? 'in' : ''} ${L.left ? 'show' : ''}">${left()}${L.left ? h`<div class="li-veil" data-act="lileft" data-k="veil"></div>` : ''}${middle(l)}${L.sel.length > 1 ? several() : L.at ? side(L.by.get(L.at)) : h`<aside class="li-side" data-k="none"></aside>`}</div></div>`
}

// ---- left: collections and tags
function left() {
  const all = L.d.refs, n = f => all.reduce((s, r) => s + !!f(r), 0), tags = new Map(), cols = new Set(L.own)
  for (const r of all) { for (const t of r.tags || []) tags.set(t, (tags.get(t) || 0) + 1); for (const c of r.collections || []) for (let p = c; p; p = p.includes('/') ? p.slice(0, p.lastIndexOf('/')) : '') cols.add(p) }
  const on = (k, v) => L.f.k === k && L.f.v === v
  const line = (k, v, w, c, deep = 0) => L.name && L.name.k === k && L.name.was === v && v ? field() : h`<button type="button" class="li-n" data-act="lifilter" data-f="${k}" data-v="${v}" data-k="${k}${v}" ${k === 'collections' ? h`data-licol="${v}"` : ''} aria-pressed="${on(k, v)}" style="--n:${deep}" title="${v}"><span class="cut">${w}</span><small>${c || ''}</small></button>${on(k, v) && (k === 'collections' || k === 'tags') ? h`<span class="li-nt" data-k="t${k}${v}"><button type="button" class="tool" data-act="liname" data-f="${k}" data-v="${v}" aria-label="Rename" title="Rename">${icon('write')}</button><button type="button" class="tool" data-act="liforget" data-f="${k}" data-v="${v}" aria-label="Remove" title="Remove. The references stay">${icon('x')}</button></span>` : ''}`
  const field = () => h`<input type="text" class="li-in" id="liname" data-in="liname" data-k="name" value="${L.name.v}" placeholder="Name" aria-label="Name" autocomplete="off">`
  return h`<nav class="li-left" aria-label="Library">${line('', '', 'All', all.length)}${Object.entries(STATES).map(([k, w]) => line('status', k, w, n(r => (r.status || 'to read') === k)))}
    <h3>Collections<button type="button" class="tool" data-act="liname" data-f="collections" data-v="" aria-label="New collection" title="New collection">${icon('plus')}</button></h3>${[...cols].sort((a, b) => a.localeCompare(b, undefined, { numeric: true })).map(c => line('collections', c, title(c), n(r => (r.collections || []).some(x => inside(x, c))), c.split('/').length - 1))}${L.name && !L.name.was ? field() : ''}
    ${tags.size ? h`<h3>Tags</h3>${[...tags].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, 200).map(([t, c]) => line('tags', t, t, c))}` : ''}</nav>`
}

// ---- middle: the list. Only the rows in sight are drawn.
const tall = () => L.slim ? 53 : 32
function middle(l) {
  const H = tall(), a = Math.max(0, Math.min(l.length, L.top) - 25), z = Math.min(l.length, a + 110), head = (k, w) => h`<button type="button" role="columnheader" data-act="lisort" data-v="${k}" aria-sort="${L.sort.by === k ? L.sort.up ? 'ascending' : 'descending' : 'none'}">${w}${L.sort.by === k ? icon(L.sort.up ? 'up' : 'down') : ''}</button>`
  return h`<section class="li-mid" data-k="mid"><header class="li-bar"><button type="button" class="tool li-lt" data-act="lileft" aria-expanded="${L.left}" aria-label="Collections and tags" title="Collections and tags">${icon('side')}</button>${addBox()}<label class="li-find">${icon('search')}<input type="text" id="liq" data-in="liq" value="${L.q}" placeholder="Search" aria-label="Search your library" autocomplete="off"></label>${menu('more', h`<button type="button" class="tool" data-act="limenu" data-v="more" aria-expanded="${L.menu === 'more'}" aria-label="More" title="More">${icon('more')}</button>`, () => h`<button type="button" data-act="lifiles">${icon('plus')}Add files</button><hr>${saves('')}`)}</header>
    <div class="li-list" id="lilist" tabindex="0" role="grid" aria-multiselectable="true" aria-label="References" aria-rowcount="${l.length}"><div class="li-h" role="row">${head('title', 'Title')}${head('who', 'Authors')}${head('year', 'Year')}${head('venue', 'Published in')}<span></span></div>
    <div data-k="above" style="height:${a * H}px"></div>${l.slice(a, z).map(row)}<div data-k="below" style="height:${(l.length - z) * H}px"></div>${l.length ? '' : h`<p class="li-no" data-k="no">${L.q ? 'Nothing found' : 'Nothing here yet'}</p>`}</div></section>`
}
const row = r => h`<div class="li-r" role="row" data-k="r${r.citekey}" data-act="lisel" data-key="${r.citekey}" draggable="true" aria-selected="${L.sel.length > 1 ? L.sel.includes(r.citekey) : L.at === r.citekey}"><span class="li-t cut" role="gridcell">${r.title}</span><span class="cut" role="gridcell">${names(r)}</span><span class="num" role="gridcell">${r.year || ''}</span><span class="cut li-v" role="gridcell">${r.venue || (r.arxiv ? 'arXiv' : r.publisher || '')}</span><span class="li-s" role="gridcell">${L.d.getting.includes(r.citekey) ? h`<i class="spin" title="Getting the PDF"></i>` : r.pdf ? h`<span title="PDF">${icon('file')}</span>` : ''}</span></div>`
const menu = (k, button, body, cls = '') => h`<span class="vmw" data-k="m${k}">${button}${L.menu === k ? h`<div class="vmenu ${cls}">${body()}</div>` : ''}</span>`
const saves = keys => [['bib', 'BibTeX'], ['ris', 'RIS'], ['json', 'CSL-JSON']].map(([k, w]) => h`<button type="button" data-act="lisave" data-v="${k}" data-keys="${keys}">${icon('dl1')}${keys ? '' : 'All as '}${w}</button>`)

// ---- right: one of them, to read and to change in its place
const cites = () => menu('cite', h`<button type="button" class="tool li-w" data-act="limenu" data-v="cite" aria-expanded="${L.menu === 'cite'}">Cite${icon('down')}</button>`, () => h`${Object.entries(STYLES).map(([k, w]) => h`<div class="li-c" data-k="${k}"><button type="button" data-act="licite" data-v="${k}" title="Copy the entry of the list">${w}</button><button type="button" data-act="licite" data-v="${k}" data-in-text="1" title="Copy what stands in the text">In text</button></div>`)}<hr><button type="button" data-act="lilink">${icon('doc')}Link for a note</button><hr>${saves('1')}`, 'li-cm')
const state = (v, key) => h`<label class="sel li-st" data-k="st${key}${v}"><select data-lipick="status" aria-label="Status">${v ? '' : h`<option value="" selected disabled>Status</option>`}${Object.entries(STATES).map(([k, w]) => h`<option value="${k}" ${k === v ? 'selected' : ''}>${w}</option>`)}</select>${icon('down')}</label>`
const box = (r, k, v, more) => h`<input type="text" data-lif="${k}" data-key="${r.citekey}" data-now="${v}" data-k="${k}:${r.citekey}" autocomplete="off" spellcheck="false" ${more || ''}>`
const area = (r, k, v, more) => h`<textarea rows="1" data-lif="${k}" data-key="${r.citekey}" data-now="${v}" data-k="${k}:${r.citekey}" spellcheck="false" ${more || ''}></textarea>`
const line = (n, b, to) => h`<label class="li-f"><span>${n}</span>${b}${to ? h`<a class="tool" href="${to}" target="_blank" rel="noopener noreferrer" aria-label="Open" title="Open">${icon('out')}</a>` : ''}</label>`
const MORE = [['volume', 'Volume'], ['number', 'Number'], ['pages', 'Pages'], ['edition', 'Edition'], ['publisher', 'Publisher'], ['place', 'Place'], ['editors', 'Editors'], ['isbn', 'ISBN'], ['doi', 'DOI'], ['arxiv', 'arXiv'], ['url', 'Link']]
const safe = u => /^https?:\/\//i.test(u || '') ? u : ''
const leads = r => ({ doi: r.doi && 'https://doi.org/' + encodeURI(r.doi), arxiv: r.arxiv && 'https://arxiv.org/abs/' + encodeURI(r.arxiv), url: safe(r.url) })
const acts = r => h`${r.pdf ? h`<a class="tool li-w" href="${HOME}/read/${enc(r.citekey)}" title="Open the PDF (Enter)">Open</a>` : L.d.getting.includes(r.citekey) ? h`<span class="tool li-w" title="Getting the PDF"><i class="spin"></i></span>` : r.doi || r.arxiv ? h`<button type="button" class="tool li-w" data-act="lipdf">Get PDF</button>` : ''}`
const drop1 = h`<button type="button" class="tool" data-act="lidrop" aria-label="Move to the bin" title="Move to the bin">${icon('trash')}</button>`
const mentions = x => x?.backs?.length ? h`<section class="li-m"><h3>Notes that mention it</h3>${x.backs.map(b => h`<a href="${noteAt(b.p)}" data-k="b${b.p}"><b class="cut">${title(b.p)}</b>${b.lines.slice(0, 2).map(t => h`<small>${t.replace(/\[\[([^\]|]*\|)?([^\]]*)\]\]/g, '$2').replace(/[*_`#>]|^[-+]\s/g, '')}</small>`)}</a>`)}</section>` : ''
const own = (r, x) => h`<section class="li-p li-own"><h3>Notes<a class="tool" href="${noteAt('Library/' + r.citekey + '.md')}" aria-label="Open as a note" title="Open as a note">${icon('out')}</a></h3>${x ? area(r, 'notes', x.notes, h`placeholder="Write here" aria-label="Your notes"`) : ''}</section>`
function side(r) {
  const x = L.one[r.citekey], to = leads(r), k = r.citekey, some = MORE.filter(([f]) => L.all || (r[f]?.length || f === 'doi' && !r.arxiv)), text = v => Array.isArray(v) ? v.join('; ') : v || ''
  return h`<aside class="li-side" data-k="side" data-lidrop="${k}"><header class="li-bar"><a class="tool li-bk" href="${HOME}" aria-label="Back to the list" title="Back to the list">${icon('back')}</a>${state(r.status || 'to read', k)}<span class="li-g">${acts(r)}${cites()}${drop1}</span></header>
    <div class="li-in2" data-k="in${k}">${area(r, 'title', r.title || '', h`class="li-tt" aria-label="Title"`)}${L.d.why[k] ? h`<p class="li-why" role="status">${L.d.why[k]}</p>` : ''}
    <div class="li-fs">${line('Type', h`<span class="sel" data-k="ty${k}${r.type}"><select data-lipick="type" aria-label="Type">${Object.entries(TYPES).map(([v, w]) => h`<option value="${v}" ${v === (r.type || 'other') ? 'selected' : ''}>${w}</option>`)}</select>${icon('down')}</span>`)}
    ${line('Authors', area(r, 'authors', (r.authors || []).join('\n'), h`placeholder="Last, First"`))}${line('Year', box(r, 'year', r.year || ''))}${line('Published in', area(r, 'venue', r.venue || ''))}
    ${some.map(([f, w]) => line(w, box(r, f, text(r[f]), f === 'editors' ? h`placeholder="Last, First; Last, First"` : ''), to[f]))}
    ${line('Collections', box(r, 'collections', (r.collections || []).join(', '), h`placeholder="None"`))}${line('Tags', box(r, 'tags', (r.tags || []).join(', '), h`placeholder="None"`))}${line('Citekey', box(r, 'citekey', k))}</div>
    <p class="li-do"><button type="button" data-act="liall">${L.all ? 'Fewer fields' : 'All fields'}</button><button type="button" data-act="lilook" ${L.look === k ? 'disabled' : ''} title="Asks Crossref, arXiv, OpenAlex or Open Library, and fills in what is empty">${L.look === k ? 'Looking' : 'Fill in the rest'}</button></p>
    ${own(r, x)}
    <section class="li-p"><h3>Abstract</h3>${x ? area(r, 'abstract', x.abstract, h`placeholder="None" aria-label="Abstract"`) : ''}</section>${mentions(x)}</div></aside>`
}
/** Several at once: only what can be done with all of them. */
function several() {
  const l = L.sel.map(k => L.by.get(k)).filter(Boolean), st = new Set(l.map(r => r.status || 'to read'))
  return h`<aside class="li-side" data-k="many"><header class="li-bar"><a class="tool li-bk" href="${HOME}" data-act="linone" aria-label="Back to the list" title="Back to the list">${icon('back')}</a>${state(st.size === 1 ? [...st][0] : '', 'many')}<span class="li-g">${cites()}${drop1}</span></header>
    <div class="li-in2"><h2 class="li-tt">${many(l.length, 'reference')}</h2><div class="li-fs">${line('Collection', h`<input type="text" id="limcol" placeholder="Add all to" autocomplete="off">`)}${line('Tag', h`<input type="text" id="limtag" placeholder="Add to all" autocomplete="off">`)}</div>
    ${l.some(r => !r.pdf && (r.doi || r.arxiv)) ? h`<p class="li-do"><button type="button" data-act="lipdf">Get the PDFs</button></p>` : ''}<ol class="li-ms">${l.slice(0, 60).map(r => h`<li data-k="m${r.citekey}"><span class="cut">${r.title}</span><small>${r.year || ''}</small></li>`)}</ol></div></aside>`
}
/** Its pages with what was marked, and beside them the marks and your notes. */
function reader(r) {
  const k = r.citekey, x = L.one[k]
  return h`<div class="tmrm li-box" data-k="lir"><div class="li-read"><div class="li-pdf" data-k="pdf${k}">${r.pdf ? pages(k) || h`<iframe data-own src="/api/library?pdf=${enc(k)}#navpanes=0&view=FitH" aria-label="${r.title}"></iframe>` : h`<p class="li-no">There is no PDF of it</p>`}<a class="tool li-back" href="${HOME}${L.slim ? '/i/' + enc(k) : ''}" aria-label="Back to the library" title="Back to the library">${icon('back')}</a></div>
    <aside class="li-side" data-k="rs" data-lidrop="${k}"><header class="li-bar">${state(r.status || 'to read', k)}<span class="li-g">${cites()}<button type="button" class="tool" data-act="liopen" aria-label="Open in another program" title="Open in another program">${icon('out')}</button></span></header>
    <div class="li-in2" data-k="in${k}"><h2 class="li-tt">${r.title}</h2><p class="li-by">${[names(r), r.year, r.venue].filter(Boolean).join(' · ')}</p>${r.pdf ? marked() : ''}${own(r, x)}${mentions(x)}</div></aside></div></div>`
}

/** After every drawing: the fields hold what the file holds, except one with something not kept yet; and how wide it is decides how tall a row is. */
export function drawLibrary() {
  const b = document.querySelector('.li-box'); if (!b) return
  drawPaper()
  if (!b._sees) { b._sees = new ResizeObserver(() => { const s = b.clientWidth > 0 && b.clientWidth < 640; if (s !== L.slim) { L.slim = s; changed() } }); b._sees.observe(b) }
  for (const e of b.querySelectorAll('[data-lif]')) {
    const on = document.activeElement === e, clean = e._now == null || e.value === e._now
    if (e._now === e.dataset.now || !clean) continue
    const [i, j] = [e.selectionStart, e.selectionEnd]; e.value = e._now = e.dataset.now; if (on) e.setSelectionRange(i, j)
  }
  if (!FITS) for (const e of b.querySelectorAll('textarea[data-lif]')) { e.style.height = 'auto'; e.style.height = e.scrollHeight + 'px' }
  const n = $('liname'); if (n && !n._on) { n._on = true; n.focus(); n.select() }
}
const FITS = CSS.supports('field-sizing', 'content')

// ---- adding
const show = key => { L.at = key; L.sel = [key]; const i = rows().findIndex(r => r.citekey === key), l = $('lilist'); if (i < 0 && (L.q || L.f.k)) { L.q = ''; const q = $('liq'); if (q) q.value = ''; L.f = { k: '', v: '' }; return show(key) } if (i >= 0) L.top = i; changed(); setTimeout(() => near(i), 60); return l }
function near(i) { const l = $('lilist'), H = tall(); if (!l || i < 0) return; const y = i * H; if (y < l.scrollTop) l.scrollTop = y; else if (y + H + 30 > l.scrollTop + l.clientHeight) l.scrollTop = y + H + 30 - l.clientHeight }
const into = () => L.f.k === 'collections' ? L.f.v : ''
async function added(r) {
  await loadLibrary()
  const n = r.keys.length, m = r.had.length, key = r.keys[0] || r.had[0]
  if (key) show(key)
  if (r.bad?.length) toast('Not known: ' + r.bad.slice(0, 3).join(', '), true)
  else if (n + m > 1) toast(`${n} added` + (m ? `, ${m} ${m > 1 ? 'were' : 'was'} here already` : ''))
  else if (m) toast('It is here already')
}
async function put(text, more) {
  L.busy++; changed()
  try { const r = await ask({ do: 'add', text, in: into(), ...more }); if (r.pick) L.pick = { title: r.title, l: r.pick }; else { L.pick = null; const f = $('liadd'); if (f && f.value.trim() === text.trim() || more) f && (f.value = ''); await added(r) } } catch (e) { say(e) } finally { L.busy--; changed() }
}
async function send(files, key = '', col = into()) {
  const sum = { keys: [], had: [] }
  L.busy++; changed()
  for (const f of files) try {
    const r = await fetch(`/api/library?put=${enc(f.name)}&key=${enc(key)}&in=${enc(col)}`, { method: 'POST', headers: { 'X-Token': TOKEN }, body: f }), d = await r.json()
    if (!r.ok) throw Error(d.error)
    sum.keys.push(...d.keys); sum.had.push(...d.had)
  } catch (e) { say(Error(files.length > 1 ? `${f.name}: ${e.message}` : e.message)) }
  L.busy--; changed()
  if (sum.keys.length || sum.had.length) added(sum)
}

// ---- keeping what you change
const SPLIT = { authors: /\n/, editors: /;/, tags: /[,;]/, collections: /[,;]/ }
let timer = 0
async function keep(e) {
  const k = e.dataset.lif, key = e.dataset.key, v = e.value
  if (v === e._now) return
  const was = e._now; e._now = v
  if (k === 'notes') { clearTimeout(timer); timer = 0 }
  try {
    const r = await ask({ do: 'edit', key, set: { [k]: SPLIT[k] ? v.split(SPLIT[k]).map(x => x.trim()).filter(Boolean) : v }, ...(k === 'notes' || k === 'abstract' ? { was } : {}) })
    if (r.clash != null) { e._now = r.clash; return toast('Another program changed this', true, ['Keep mine', () => { e.value = v; keep(e) }]) }
    const now = r.ref.citekey
    L.one[now] = { ...r, sign: '' }; if (now !== key) { delete L.one[key]; if (L.at === key) L.at = now; L.sel = L.sel.map(x => x === key ? now : x) }
    if (reading() && now !== key) location.hash = HOME + '/read/' + enc(now)
    await loadLibrary()
  } catch (x) { if (k !== 'notes') { e.value = e._now = was } else e._now = was; say(x) }
}
document.addEventListener('change', e => {
  const t = e.target, p = t.dataset?.lipick
  if (t.dataset?.lif) return keep(t)
  if (p === 'status') doing({ do: 'status', keys: chosen(), status: t.value })
  if (p === 'type') doing({ do: 'edit', key: L.at, set: { type: t.value } })
})
addEventListener('pagehide', () => { const e = document.querySelector('[data-lif=notes]'); if (e && timer && e.value !== e._now) fetch('/api/library', { method: 'POST', keepalive: true, headers: { 'X-Token': TOKEN, 'Content-Type': 'application/json' }, body: JSON.stringify({ do: 'edit', key: e.dataset.key, set: { notes: e.value }, was: e._now }) }) })
document.addEventListener('input', e => { if (e.target.dataset?.lif === 'notes') { clearTimeout(timer); timer = setTimeout(() => keep(e.target), 700) } })
const doing = async b => { try { const r = await ask(b); await loadLibrary(); return r } catch (e) { say(e); changed() } }

// ---- choosing
function pickRow(key, e) {
  const l = rows().map(r => r.citekey)
  if (e?.shiftKey) { const a = l.indexOf(L.anchor || L.at), b = l.indexOf(key); L.sel = l.slice(Math.min(a < 0 ? b : a, b), Math.max(a, b) + 1) } else if (e?.ctrlKey || e?.metaKey) { L.anchor = key; const s = chosen(); L.sel = s.includes(key) ? s.filter(k => k !== key) : [...s, key] } else { L.sel = [key]; L.anchor = key }
  L.at = L.sel.includes(key) ? key : L.sel[0] || key; L.menu = ''; changed()
}
function open(key) {
  const r = L.by.get(key); if (!r) return
  if (r.pdf) return location.hash = HOME + '/read/' + enc(key)
  toast('There is no PDF yet', false, r.doi || r.arxiv ? ['Get it', () => doing({ do: 'pdf', keys: [key] })] : undefined)
}
async function copy(style, text) {
  try {
    const r = await ask({ do: 'cite', style, keys: chosen() })
    localStorage.listyle = style
    if (text) await navigator.clipboard.writeText(r.in)
    else try { await navigator.clipboard.write([new ClipboardItem({ 'text/plain': new Blob([r.list.join('\n')], { type: 'text/plain' }), 'text/html': new Blob([r.html], { type: 'text/html' }) })]) } catch { await navigator.clipboard.writeText(r.list.join('\n')) }
    toast(`Copied in ${STYLES[style]}`)
  } catch (e) { toast(e.name === 'NotAllowedError' ? 'Your browser did not allow copying' : e.message, true) }
}

document.addEventListener('keydown', e => {
  if (!here()) return
  const t = e.target, stop = () => { e.preventDefault(); e.stopPropagation() }
  if (e.isComposing) return
  if (e.key === 'Escape') {
    if (t.dataset?.lif && t.dataset.lif !== 'notes') { t.value = t._now; stop(); return t.blur() }
    if (t.id === 'liname') { stop(); L.name = null; return changed() }
    if (L.menu || L.pick || L.left) { stop(); L.menu = ''; L.pick = null; L.left = false; return changed() }
    if (reading() && t === document.body) { stop(); return location.hash = HOME }
  }
  if (e.key === 'Enter' && !e.shiftKey) {
    if (t.id === 'liadd') { stop(); if (t.value.trim() && !L.busy) put(t.value); return }
    if (t.id === 'liname') { stop(); return named(t.value) }
    if (t.id === 'limcol' || t.id === 'limtag') { stop(); const name = t.value.trim(); if (name) doing({ do: t.id === 'limcol' ? 'collect' : 'tag', keys: chosen(), name }).then(r => { if (r) { t.value = ''; toast('Done') } }); return }
    if (t.matches?.('input[data-lif],textarea[data-lif=title],textarea[data-lif=venue]')) { stop(); return t.blur() }
  }
  if (t.id !== 'lilist') return
  const l = rows(), i = l.findIndex(r => r.citekey === L.at), k = e.key, to = { ArrowDown: i + 1, ArrowUp: i - 1, Home: 0, End: l.length - 1, PageDown: i + 15, PageUp: i - 15 }[k]
  if (to != null && l.length) { stop(); const j = Math.max(0, Math.min(l.length - 1, to)); if (e.shiftKey) L.anchor ||= L.at; pickRow(l[j].citekey, e.shiftKey ? { shiftKey: true } : null); return near(j) }
  if (k === 'Enter') { stop(); return open(L.at) }
  if (k === 'Delete' || k === 'Backspace') { stop(); return LIBACT.lidrop() }
  if ((e.ctrlKey || e.metaKey) && k.toLowerCase() === 'a') { stop(); L.sel = l.map(r => r.citekey); return changed() }
  if ((e.ctrlKey || e.metaKey) && k.toLowerCase() === 'c' && !String(getSelection())) { stop(); return copy(localStorage.listyle in STYLES ? localStorage.listyle : 'apa') }
}, true)
document.addEventListener('dblclick', e => { const r = e.target.closest?.('.li-r'); if (r && !e.ctrlKey && !e.shiftKey) open(r.dataset.key) })
document.addEventListener('scroll', e => { if (e.target.id !== 'lilist') return; const i = Math.floor(e.target.scrollTop / tall()); if (Math.abs(i - L.top) > 14) { L.top = i; changed() } }, { capture: true, passive: true })
document.addEventListener('pointerdown', e => { if ((L.menu || L.pick) && !e.target.closest?.('.vmw,.li-pick,.li-add')) { L.menu = ''; L.pick = null; changed() } })
document.addEventListener('focusout', e => { if (e.target.id === 'liname' && L.name) named(e.target.value) })
const LISTS = /^\s*@\s*[a-z]+\s*[{(]|^TY {2}-/im
document.addEventListener('paste', e => {
  if (!here()) return
  const t = e.target, w = e.clipboardData.getData('text/plain'), f = [...e.clipboardData.files], free = !t.matches?.('input,textarea,[contenteditable]')
  if (free && f.length) { e.preventDefault(); e.stopPropagation(); return send(f) }
  if (w.trim() && (free || t.id === 'liadd' && (LISTS.test(w) || w.trim().includes('\n')))) { e.preventDefault(); e.stopPropagation(); put(w) }
}, true)

// ---- dropping files on the page, and rows on a collection
let carried = null
document.addEventListener('dragstart', e => { const r = e.target.closest?.('.li-r'); carried = r ? L.sel.includes(r.dataset.key) ? [...L.sel] : [r.dataset.key] : null; if (carried) e.dataTransfer.setData('text/plain', carried.map(k => `[[${k}]]`).join(' ')) })
document.addEventListener('dragend', () => { carried = null; mark() })
const mark = x => { for (const o of document.querySelectorAll('.li-n.to')) if (o !== x) o.classList.remove('to'); x?.classList.add('to') }
document.addEventListener('dragover', e => {
  if (!here()) return
  const files = !carried && e.dataTransfer.types.includes('Files'), c = e.target.closest?.('[data-licol]')
  if (!files && !(carried && c)) return mark()
  e.preventDefault(); e.stopPropagation(); mark(c)
  if (files && !L.over) { L.over = true; changed() }
}, true)
document.addEventListener('dragleave', e => { if (!e.relatedTarget && L.over) { L.over = false; mark(); changed() } })
document.addEventListener('drop', e => {
  if (!here()) return
  const c = e.target.closest?.('[data-licol]')?.dataset.licol, f = [...e.dataTransfer.files]; L.over = false; mark(); changed()
  if (carried && c) { e.preventDefault(); e.stopPropagation(); const keys = carried; carried = null; return doing({ do: 'collect', keys, name: c }).then(r => r && toast(`In ${title(c)}`)) }
  if (carried || !f.length) return
  e.preventDefault(); e.stopPropagation()
  // A PDF let go over the details of a reference that has none is its PDF.
  const on = e.target.closest?.('[data-lidrop]')?.dataset.lidrop
  send(f, on && f.length === 1 && /\.pdf$/i.test(f[0].name) && !L.by.get(on)?.pdf ? on : '', c ?? into())
}, true)

async function named(v) {
  const n = L.name, to = v.trim(); L.name = null
  if (!n || !to || to === n.was) return changed()
  if (!n.was) { L.sel = []; L.at = '' }
  const at = n.k === 'collections' && n.was.includes('/') && !to.includes('/') ? n.was.slice(0, n.was.lastIndexOf('/') + 1) + to : to
  if (!n.was) { L.own = [...new Set([...L.own, to])]; L.f = { k: 'collections', v: to } } else { L.own = L.own.map(x => x === n.was ? at : x); L.f = { k: n.k, v: at }; await doing({ do: 'rename', what: n.k, from: n.was, to: at }) }
  localStorage.licols = JSON.stringify(L.own); localStorage.lifilter = JSON.stringify(L.f); changed()
}
export const LIBACT = {
  ...PAPERACT,
  lifilter(e, d) { L.f = { k: d.f, v: d.v }; localStorage.lifilter = JSON.stringify(L.f); L.top = 0; L.sel = []; L.at = ''; L.left = false; const l = $('lilist'); if (l) l.scrollTop = 0; changed() },
  lileft() { L.left = !L.left; changed() },
  liname(e, d) { L.name = { k: d.f, was: d.v, v: d.v ? d.f === 'collections' ? title(d.v) : d.v : '' }; changed() },
  async liforget(e, d) { L.own = L.own.filter(x => !inside(x, d.v)); localStorage.licols = JSON.stringify(L.own); L.f = { k: '', v: '' }; localStorage.lifilter = JSON.stringify(L.f); const r = await doing({ do: 'rename', what: d.f, from: d.v, to: '' }); if (r) changed() },
  lisort(e, d) { L.sort = L.sort.by !== d.v ? { by: d.v, up: d.v !== 'year' } : L.sort.up === (d.v !== 'year') ? { by: d.v, up: !L.sort.up } : { by: 'added', up: false }; localStorage.lisort = JSON.stringify(L.sort); changed() },
  lisel(e, d) { pickRow(d.key, e); if (L.slim && !e?.shiftKey && !e?.ctrlKey && !e?.metaKey) location.hash = HOME + '/i/' + enc(d.key) },
  linone() { L.sel = []; changed() },
  limenu(e, d) { L.menu = L.menu === d.v ? '' : d.v; changed() },
  litake(e, d) { const x = L.pick.l[d.i]; L.pick = null; put(x.id || x.title, { bare: !x.id }) },
  libare() { const t = L.pick.title; L.pick = null; put(t, { bare: true }) },
  lifiles() { L.menu = ''; changed(); const f = Object.assign(document.createElement('input'), { type: 'file', multiple: true, accept: '.pdf,.bib,.bibtex,.ris,.txt' }); f.onchange = () => send([...f.files]); f.click() },
  liall() { L.all = !L.all; changed() },
  async lilook() { const k = L.look = L.at; changed(); const r = await doing({ do: 'lookup', key: k }); L.look = ''; if (r) L.one[k] = { ...r, sign: '' }; if (L.at === k) detail(k); changed() },
  lipdf() { const keys = chosen().filter(k => !L.by.get(k).pdf); doing({ do: 'pdf', keys }) },
  liopen() { ask({ do: 'open', key: L.at }).catch(say) },
  licite(e, d) { L.menu = ''; changed(); copy(d.v, d.inText) },
  async lilink() { L.menu = ''; changed(); try { await navigator.clipboard.writeText(chosen().map(k => `[[${k}]]`).join(' ')); toast('Copied') } catch { toast('Your browser did not allow copying', true) } },
  async lisave(e, d) { L.menu = ''; changed(); try { const r = await ask({ do: 'export', as: d.v, keys: d.keys ? chosen() : [] }), a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(new Blob([r.text], { type: r.kind })), download: r.name }); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000) } catch (x) { say(x) } },
  async lidrop() {
    const keys = chosen(); if (!keys.length) return
    const l = rows().map(r => r.citekey), i = l.indexOf(keys[0]), next = l.filter(k => !keys.includes(k))[Math.max(0, Math.min(i, l.length - keys.length - 1))], what = keys.length > 1 ? many(keys.length, 'reference') + ' are' : (L.by.get(keys[0])?.title || '').slice(0, 60) + ' is'
    const r = await doing({ do: 'drop', keys }); if (!r) return
    L.sel = []; L.at = next || ''; if (location.hash !== HOME) location.hash = HOME; changed()
    toast(what + ' in the bin', false, ['Undo', async () => { if (await doing({ do: 'back', bins: r.bins })) show(keys[0]) }])
  },
}
export const LIBIN = { ...PAPERIN, liadd() { if (L.pick) { L.pick = null; changed() } }, liq(v) { L.q = v; L.top = 0; const l = $('lilist'); if (l) l.scrollTop = 0; changed() }, liname(v) { if (L.name) L.name.v = v } }
