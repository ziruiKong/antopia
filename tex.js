// A paper in LaTeX: its files and outline, the source, and the PDF beside it. tex.py keeps the files and typesets.
import { TOKEN, get, h, icon, loader, many, post, toast } from './core.js?v=06a6512a7f'
import { S, changed, face } from './store.js?v=4742d021c3'
import { insert } from './compose.js?v=6d0bf6b1f4'
import { owner } from './files.js?v=a6188e0996'
import { alias } from './tabs.js?v=831ac5455f'
import { editor, signFor } from './texed.js?v=e419d26e05'

export const X = { key: '', d: null, at: '', go: 0, text: null, lost: '', show: 'text', probs: false, prob: null, list: false, menu: false, q: '', hits: null, find: null, clash: null, bad: '', page: 1, zoom: 1, here: 0, run: null }
const $ = id => document.getElementById(id), enc = encodeURIComponent, base = p => p.slice(p.lastIndexOf('/') + 1), say = e => toast(e.message, true)
const two = k => { const i = k.indexOf('|'); return [k.slice(0, i), k.slice(i + 1)] }
export const PAPER = /\.(tex|ltx)$/i
const PIC = /\.(pdf|png|jpe?g|svg|eps)$/i

/** `who` is a task, an earlier conversation (old:...), or a project of yours (in: and its folder). */
export const texAt = (who, path = '', file = '', line = 0) => { if (line) X.go = line; return '#/tex/' + enc(who + '|' + path) + (file ? '/' + enc(file) : '') }
const whose = k => { const who = two(k)[0]; return who.startsWith('in:') ? { id: who, project: who.slice(3), title: base(who.slice(3).replace(/\\/g, '/')) } : owner(who) }
export const texGone = k => !whose(k)
/** Most papers are called main.tex, so those go by their folder, or by the work they belong to. */
export const texName = k => { const p = two(k)[1], usual = /(^|\/)(main|paper|thesis|article|manuscript|root|ms)\.\w+$/i.test(p); return p && !usual ? base(p) : base(p.slice(0, Math.max(0, p.lastIndexOf('/')))) || whose(k)?.title || 'LaTeX' }
const asks = (key = X.key) => { const [task, file] = two(key); return { task, file } }
const url = more => { const a = asks(); return `/api/tex?task=${enc(a.task)}&file=${enc(a.file)}&${more}` }
const ask = b => post('tex', { ...asks(), ...b })
const hrefOf = p => texAt(...two(X.key), p)

// ---- reading. The server says only that nothing changed, unless something did.
let reading = false, last = 0, again = false, saving = Promise.resolve(), timer = 0
/** The editor, and `ed.doc`: the text as the server has it, which outlives the editor when you leave the page for a moment. */
let ed = null
async function load() {
  if (reading) return
  reading = true; last = Date.now()
  const key = X.key
  try {
    const d = await get(url('sign=' + (X.d?.sign || '')).slice(5)), was = X.run
    if (key !== X.key) return
    X.run = d.run; X.bad = ''
    if (!d.same) { X.d = d; if (!X.at) X.at = d.file; settle(d); if (was && !d.run) ended(d) }
    if (was && !d.run && again) { again = false; make() }
    const f = X.d.files.find(f => f.p === X.at)
    if (f && !PIC.test(X.at) && X.text == null) await fetchText()
    else if (f && ed && !timer && f.m !== ed.doc.m.split('.')[0] && ed.value === ed.doc.kept) await fetchText(true)
    if (!d.same || d.run || was) changed()
  } catch (e) { if (key === X.key) { X.bad = e.message; changed() } } finally { reading = false; if (key !== X.key) load() }
}
setInterval(() => { if (X.key && location.hash.startsWith('#/tex/') && !document.hidden && Date.now() - last > (X.run ? 450 : 2500)) load() }, 250)
/** One paper is one tab, whichever of its files you came by: it goes by the name of its main file. */
function settle(d) {
  const [who, path] = two(X.key), to = who + '|' + pathOf(d.main)
  if (!d.main || who.startsWith('old:') || to === X.key || !location.hash.startsWith(texAt(who, path))) return
  alias('tex', X.key, to); X.key = to
  location.replace(texAt(who, pathOf(d.main), X.at === d.main ? '' : X.at))
}
async function fetchText(over) {
  const p = X.at, key = X.key, r = await get(url('text=' + enc(p)).slice(5)).catch(e => ({ bad: e.message }))
  if (p !== X.at || key !== X.key) return
  if (r.bad) { X.text = ''; X.lost = r.bad }
  else if (!over) { X.text = r.text; X.first = r; X.lost = '' }
  else if (ed && ed.value === ed.doc.kept) { if (r.text !== ed.value) ed.set(r.text); Object.assign(ed.doc, { kept: r.text, m: r.m }) }
  changed()
}
function ended(d) { if (d.trouble.some(x => x.kind === 'error')) X.probs = true; marks() }

/** Another paper, or another file of it. What you wrote is kept first. */
function open(key) { keep(true); Object.assign(X, { key, d: null, run: null, at: '', bad: '', hits: null, q: '', page: 1, probs: false, prob: null, menu: false, was: null }); turn(''); load() }
function turn(p) {
  keep(true); ed = null
  Object.assign(X, { at: p, text: null, lost: '', clash: null, find: null, here: 0 })
  if (p && X.d && !PIC.test(p)) fetchText()
}

// ---- keeping: a moment after the last letter. If the file changed elsewhere meanwhile, you choose.
function keep(now) {
  clearTimeout(timer); timer = 0
  if (!ed) return saving
  if (!now) { timer = setTimeout(() => { keep(true).then(ok => { if (ok && localStorage.texauto === '1') make() }) }, 900); return saving }
  const e = ed, c = ed.doc, p = X.at, who = asks()
  return saving = saving.then(async () => {
    const text = e.value
    if (c.kept === text || X.clash && c === ed?.doc) return false
    try {
      const r = await post('tex', { ...who, do: 'save', p, text, m: c.m })
      if (r.clash) { if (c === ed?.doc) { X.clash = r; changed() } else toast(`${base(p)} was changed by another program, so your last words in it were not kept`, true); return false }
      c.kept = text; c.m = r.m
      return true
    } catch (x) { say(x); return false }
  })
}
addEventListener('pagehide', () => { if (ed && ed.doc.kept !== ed.value && !X.clash) fetch('/api/tex', { method: 'POST', keepalive: true, headers: { 'X-Token': TOKEN, 'Content-Type': 'application/json' }, body: JSON.stringify({ ...asks(), do: 'save', p: X.at, text: ed.value, m: ed.doc.m }) }) })
async function make() {
  if (!X.d) return
  if (!X.d.engine) { X.show = 'pdf'; return changed() }
  await keep(true)
  if (X.clash) return
  if (X.run) { again = true; return }
  try { await ask({ do: 'make' }); X.run = { on: true, line: '', secs: 0 }; changed(); load() } catch (e) { say(e) }
}

/** To a line of a file, wherever it was named. */
function toLine(p, n) {
  if (!p) return
  X.show = 'text'; X.list = false
  if (p === X.at && ed) { changed(); return requestAnimationFrame(() => ed?.go(n)) }
  X.go = n; location.hash = hrefOf(p)
}
const pathOf = p => [X.d?.in, p].filter(Boolean).join('/')
/** Hands something to the conversation the paper came from, or begins a new one about it. */
function hand(text) {
  const t = whose(X.key)
  if (!t || t.old || t.project || !S.tasks[t.id]) return dispatchEvent(new CustomEvent('begin', { detail: { text, repo: t?.project } }))
  location.hash = `#/task/${t.id}/talk`
  let n = 0; const wait = setInterval(() => { if ($('msg')) insert('msg', text); if ($('msg') || ++n > 25) clearInterval(wait) }, 80)
}
const told = x => `${x.file ? '`' + pathOf(x.file) + (x.line ? ':' + x.line : '') + '` ' : ''}${x.text}${x.more ? '\n```\n' + x.more.slice(0, 1500) + '\n```\n' : ''}`

// ---- the page
let wide = 0
const mode = () => { const w = wide || $('main')?.clientWidth || innerWidth; return innerWidth < 900 || w < 660 ? 'one' : w < 880 ? 'two' : 'three' }
const listOn = m => m === 'three' ? localStorage.texlist !== '0' : X.list
const tool = (ic, name, act, more = '') => h`<button class="tool" data-act="${act}" aria-label="${name}" title="${name}" ${more}>${icon(ic)}</button>`
const kinds = () => { const n = k => (X.d?.trouble || []).filter(x => x.kind === k).length; return [n('error'), n('warning'), n('minor')] }

// Nothing here comes and goes in front of the editor or the PDF: moving those would lose the caret and load the PDF again.
export function texPage(key, file) {
  const t = whose(key)
  if (!t) return h`<div class="wb0 wb-none"><p>The task it belongs to is gone.</p></div>`
  if (key !== X.key) queueMicrotask(() => { if (key !== X.key) { open(key); if (file) { X.at = file } changed() } })
  else if (file && file !== X.at || !file && X.d && X.at !== X.d.file) queueMicrotask(() => { const p = file || X.d?.file; if (key === X.key && p !== X.at) { turn(p); changed() } })
  const d = key === X.key ? X.d : null, m = mode(), on = listOn(m)
  if (!d) return h`<div class="wb0" data-k="tex${key}">${head(t, null, m)}${X.bad && key === X.key ? h`<div class="tx-say"><p>${X.bad}</p></div>` : ''}</div>`
  if (!d.main && !X.at) return h`<div class="wb0" data-k="new${key}">${head(t, null, m)}${first(t)}</div>`
  return h`<div class="wb0" data-k="tex${key}">${head(t, d, m)}${tabs(m)}
    <div class="tx-room" id="txroom" data-mode="${m}" data-show="${X.show}" data-list="${on ? 1 : ''}">
      ${list(d)}${bar('a', 'Width of the list')}
      <section class="tx-text" data-k="text" aria-label="Source">${source(d)}</section>
      ${bar('b', 'Width of the PDF')}<section class="tx-pdf" data-k="pdf" aria-label="PDF">${paper(d)}</section></div></div>`
}
const bar = (k, name) => h`<div class="tx-bar" data-k="bar${k}" data-bar="${k}" role="separator" tabindex="0" aria-orientation="vertical" aria-label="${name}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round(k === 'a' ? sizes.a / 5 : sizes.b)}"></div>`
const tabs = m => h`<nav class="tx-tabs" data-k="tabs" data-mode="${m}" aria-label="Parts">${[['list', 'Files'], ['text', 'Source'], ['pdf', 'PDF']].map(([k, w]) => h`<button data-act="txshow" data-v="${k}" aria-pressed="${X.show === k}">${w}</button>`)}</nav>`

function head(t, d, m) {
  const back = t.project ? '#/' : t.old ? '#/traces/' + t.old : `#/task/${t.id}/talk`, [e, w, s] = kinds(), n = e + w, p = d?.pdf
  return h`<header class="wb1 tx-head" data-k="head" data-mode="${m}"><a class="wb-from" href="${back}" title="${t.project ? 'Back' : 'Back to the conversation'}">${icon('left')}${t.project || t.old ? '' : face(t)}<span class="cut">${t.title || 'Conversation'}</span></a>
    ${d ? h`${m === 'one' ? '' : tool('side', 'Files and outline', 'txlist', h`aria-pressed="${listOn(m)}"`)}<span class="tx-gap"></span>
      ${d.words ? h`<span class="tx-n num" data-k="words" title="Without formulas, tables and references">${d.words.toLocaleString('en')} ${d.words === 1 ? 'word' : 'words'}</span>` : ''}
      ${n || s ? h`<button class="tool tx-prob ${e ? 'bad' : ''}" data-k="prob" data-act="txprobs" aria-expanded="${X.probs}" title="${[e && many(e, 'error'), w && many(w, 'warning'), s && many(s, 'small one')].filter(Boolean).join(', ')}">${icon('warn')}<span class="num">${n || s}</span></button>` : ''}
      ${p ? h`${p.leaves.length ? h`<span class="tx-n num tx-pages" data-k="pages">${X.page} / ${p.leaves.length}</span><span class="tx-zoom" data-k="zoom">${tool('minus', 'Smaller', 'txzoom', h`data-v="-1"`)}${tool('plus', 'Larger', 'txzoom', h`data-v="1"`)}</span>` : ''}
        ${p.sync && !PIC.test(X.at) ? tool('aim', 'Show this line in the PDF', 'txseat') : ''}<a class="tool" data-k="save" href="${url('pdf=1&v=' + p.mark)}" download="${base(d.main).replace(/\.\w+$/, '')}.pdf" aria-label="Download PDF" title="Download PDF">${icon('dl1')}</a>` : ''}
      ${d.main ? h`${tool('chat', 'Ask an agent', 'txask')}${tool('again1', localStorage.texauto === '1' ? 'Typesets whenever you pause' : 'Typeset whenever I pause', 'txauto', h`aria-pressed="${localStorage.texauto === '1'}"`)}
      ${X.run ? h`<button class="btn quiet tx-go" data-k="go" data-act="txstop" title="${X.run.line || 'Stop'}"><i class="spin"></i>Stop</button>` : h`<button class="btn tx-go ${d.engine && (!p || p.old) ? 'go' : ''}" data-k="go" data-act="txmake" title="Ctrl Enter">Typeset</button>`}` : ''}` : ''}</header>`
}

// ---- the list: files, and below them what is in the paper
function list(d) {
  const mine = d.files.filter(f => f.p !== d.main.replace(/\.\w+$/, '.pdf')), dirs = [...new Set(mine.map(f => f.p.includes('/') ? f.p.slice(0, f.p.lastIndexOf('/')) : ''))].sort(), first1 = p => p === d.main ? 0 : PAPER.test(p) ? 1 : /\.bib$/i.test(p) ? 2 : PIC.test(p) ? 4 : 3
  const row = f => h`<a class="tx-f" data-k="${f.p}" href="${hrefOf(f.p)}" data-act="txfile" title="${f.p}" ${f.p === X.at ? h`aria-current="page"` : ''}>${signFor(f.p)}<span class="cut">${base(f.p)}</span></a>`
  const hits = h`<nav class="tx-files whole" data-k="hits" aria-label="Found">${X.hits?.length ? X.hits.map((x, i) => h`<button class="tx-hit1" data-k="${i}" data-act="txline" data-p="${x.p}" data-n="${x.line}"><small class="cut">${x.p}<span class="num">${x.line}</span></small><span class="cut">${x.text}</span></button>`) : h`<p class="tx-none">Nothing found</p>`}</nav>`
  const parts = d.outline.parts, low = Math.min(...parts.map(p => p.deep)), here = parts.findLastIndex(p => p.deep < 9 && p.file === X.at && p.line <= X.here + 1); let deep = 0
  return h`<aside class="tx-list" data-k="list" aria-label="Files and outline"><header><label class="tx-q">${icon('search')}<input type="text" id="txq" data-in="txq" value="${X.q}" placeholder="Search" aria-label="Search all files" autocomplete="off" spellcheck="false"></label>${two(X.key)[0].startsWith('old:') ? '' : tool('plus', 'New paper', 'txmenu', h`aria-expanded="${X.menu}"`)}</header>
    ${X.menu ? begin('menu') : X.q.trim() && X.hits ? hits : h`<nav class="tx-files" data-k="files" aria-label="Files">${dirs.map(dir => h`${dir ? h`<p class="tx-dir cut" data-k="d${dir}" title="${dir}">${dir}</p>` : ''}${mine.filter(f => (f.p.includes('/') ? f.p.slice(0, f.p.lastIndexOf('/')) : '') === dir).sort((a, b) => first1(a.p) - first1(b.p) || a.p.localeCompare(b.p)).map(row)}`)}</nav>
    ${parts.length ? h`<nav class="tx-out" data-k="out" aria-label="Outline">${parts.map((p, i) => { const float = p.deep === 9; if (!float) deep = p.deep - low; return h`<button data-k="${i}" data-act="txline" data-p="${p.file}" data-n="${p.line}" style="--d:${float ? deep + 1 : deep}" ${float ? h`class="tx-fl"` : ''} title="${p.text || p.kind}" ${i === here ? h`aria-current="true"` : ''}>${float ? icon(p.kind === 'table' ? 'grid' : p.kind === 'figure' ? 'image' : 'list') : ''}<span class="cut">${p.text || p.kind}</span></button>` })}</nav>` : ''}`}</aside>`
}

// ---- the source
function source(d) {
  if (PIC.test(X.at)) return h`<div class="tx-pic" data-k="pic${X.at}">${/\.eps$/i.test(X.at) ? h`<p>This kind of picture is only drawn in the PDF</p>` : /\.pdf$/i.test(X.at) ? h`<iframe src="${url('pic=' + enc(X.at))}#toolbar=0&navpanes=0&view=Fit" title="${X.at}"></iframe>` : h`<img src="${url('pic=' + enc(X.at))}" alt="${base(X.at)}">`}</div>`
  if (X.lost) return h`<div class="tx-say"><p>${X.lost}</p></div>`
  return h`<div data-k="top">${X.clash ? h`<p class="tx-clash" role="alert" data-k="clash">${icon('warn')}<span>Another program changed this file</span><button class="btn small" data-act="txtheirs">Use that one</button><button class="btn quiet small" data-act="txmine">Keep mine</button></p>` : ''}
    ${X.find != null ? h`<div class="tx-find" data-k="find">${icon('search')}<input type="text" id="txfind" data-in="txfind" value="${X.find}" placeholder="Find" aria-label="Find in this file" autocomplete="off" spellcheck="false"><span class="num">${X.find ? `${X.found?.[0] || 0} / ${X.found?.[1] || 0}` : ''}</span>${tool('up', 'Previous', 'txnext', h`data-v="-1"`)}${tool('down', 'Next', 'txnext', h`data-v="1"`)}${tool('x', 'Close', 'txfindoff')}</div>` : ''}</div>
    <div class="tx-ed" id="txed" data-own data-k="ed"></div>${X.probs && d.trouble.length ? problems(d) : ''}`
}
function problems(d) {
  const row = (x, i) => h`<div class="tx-p ${x.kind}" data-k="${i}" ${X.prob === i ? 'data-on' : ''}><button data-act="txprob" data-i="${i}" title="${x.more}"><i></i><span>${x.text}</span><small class="num">${x.file ? `${x.file}${x.line ? ':' + x.line : ''}` : ''}</small></button>${tool('chat', 'Ask an agent about this', 'txask', h`data-i="${i}"`)}</div>`
  const small = d.trouble.filter(x => x.kind === 'minor').length, all = d.trouble.map((x, i) => [x, i]), big = all.filter(([x]) => x.kind !== 'minor')
  return h`<section class="tx-probs" data-k="probs" aria-label="Problems"><div>${big.map(x => row(...x))}${small ? big.length && !X.small ? h`<button class="tx-more" data-act="txsmall">${many(small, 'smaller one')}</button>` : all.filter(([x]) => x.kind === 'minor').map(x => row(...x)) : ''}</div></section>`
}

// ---- a new one
const begin = k => h`<div class="tx-new" data-k="new${k}"><input type="text" id="txtitle" placeholder="Title" aria-label="Title" autocomplete="off" spellcheck="false">${Object.entries(X.d.styles).map(([k, w]) => h`<button data-act="txnew" data-v="${k}" data-k="${k}"><span>${w}</span>${icon('right')}</button>`)}</div>`
const first = t => t.old ? h`<div class="tx-say"><p>There is no paper here</p></div>` : h`<div class="tx-first"><h2>New paper</h2>${begin('first')}</div>`

// ---- the PDF
function paper(d) {
  const g = d.getting
  if (d.pdf) return h`<div class="tx-view" id="txpdf" data-own data-k="view" tabindex="0" aria-label="Pages"></div>${!d.engine ? h`<div class="tx-note" data-k="note">${lacks(g)}</div>` : ''}`
  return h`<div class="tx-say" data-k="none">${!d.engine ? lacks(g) : X.run ? h`${loader('Typesetting')}<p class="tx-line cut">${X.run.line}</p>` : !d.main ? '' : h`<p>${d.bad && d.why !== 'stopped' ? 'There is no PDF yet. The problems are listed' : 'Not typeset yet'}</p>`}</div>`
}
const lacks = g => g && !g.bad ? h`<p>Getting LaTeX${g.at ? ` ${Math.round(g.at * 100)}%` : ''}</p>` : h`<p>${g?.bad || 'LaTeX is not on this computer yet'}</p><button class="btn go" data-act="txget">Get it</button>`

let near = null
/** The pages, drawn by the server as pictures when you come near them. A new PDF takes their place without moving anything. */
function pages(host) {
  const p = X.d.pdf, k = [p.mark, X.zoom, X.key].join('|')
  if (!p.leaves.length) return reader(host, p)
  if (host.was === k) return
  const same = host.key === X.key && host.firstElementChild?.classList.contains('tx-sheets'), mid = same && host.zoom !== X.zoom ? (host.scrollTop + host.clientHeight / 2) / host.scrollHeight : null
  if (!same) { host.innerHTML = '<div class="tx-sheets"></div>'; host.scrollTop = 0; near?.disconnect(); near = new IntersectionObserver(l => { for (const x of l) { x.target.near = x.isIntersecting; if (x.isIntersecting) sheet(x.target) } }, { root: host, rootMargin: '700px' }) }
  Object.assign(host, { was: k, key: X.key, zoom: X.zoom })
  const all = host.firstElementChild
  all.style.setProperty('--z', X.zoom)
  while (all.children.length > p.leaves.length) all.lastElementChild.remove()
  p.leaves.forEach(([w, ht], i) => {
    const el = all.children[i] || all.appendChild(Object.assign(document.createElement('div'), { className: 'tx-sheet' }))
    el.style.aspectRatio = `${w} / ${ht}`; el.dataset.n = i + 1; near.observe(el); if (el.near) sheet(el)
  })
  if (mid != null) host.scrollTop = mid * host.scrollHeight - host.clientHeight / 2
}
function sheet(el) {
  const w = Math.min(3000, Math.ceil(el.clientWidth * devicePixelRatio / 200) * 200), src = url(`page=${el.dataset.n}&w=${w}&v=${X.d?.pdf?.mark}`)
  if (!X.d?.pdf || el.src === src) return
  el.src = src
  const pic = new Image(); pic.alt = `Page ${el.dataset.n}`; pic.src = src
  pic.decode().then(() => { if (el.src === src) { el.querySelector('img')?.remove(); el.prepend(pic) } }).catch(() => { if (el.src === src) el.src = '' })
}
/** Where pages can't be drawn, the browser shows the PDF. It is loaded anew only when it changed, and the old one stays until then. */
function reader(host, p) {
  const k = [p.mark, X.key, X.jump || 0].join('|')
  if (host.was === k) return
  if (host.key !== X.key) host.innerHTML = ''
  Object.assign(host, { was: k, key: X.key })
  const f = document.createElement('iframe'), old = [...host.children]
  f.title = 'PDF'; f.src = url(`pdf=1&v=${p.mark}&j=${X.jump || 0}`) + `#toolbar=0&page=${X.page}&navpanes=0&view=FitH`
  f.onload = () => setTimeout(() => old.forEach(x => x.remove()), 250)
  host.append(f)
}
document.addEventListener('scroll', e => {
  if (e.target.id !== 'txpdf') return
  const y = e.target.scrollTop + e.target.clientHeight * .4, l = [...e.target.querySelectorAll('.tx-sheet')], n = l.findLastIndex(x => x.offsetTop <= y) + 1 || 1
  if (n !== X.page) { X.page = n; changed() }
}, true)
document.addEventListener('dblclick', async e => {
  const bar1 = e.target.closest?.('.tx-bar'); if (bar1) { sizes[bar1.dataset.bar] = USUAL[bar1.dataset.bar]; return spread() }
  const el = e.target.closest?.('.tx-sheet'); if (!el || !X.d?.pdf?.sync) return
  const r = el.getBoundingClientRect(), [w, ht] = X.d.pdf.leaves[el.dataset.n - 1]
  try { const to = await ask({ do: 'find', page: +el.dataset.n, x: (e.clientX - r.left) / r.width * w, y: (e.clientY - r.top) / r.height * ht }); toLine(to.p, to.line) } catch (x) { say(x) }
})
async function seat() {
  if (!ed) return
  try {
    const to = await ask({ do: 'find', p: X.at, line: ed.lineOf(ed.t.selectionStart) + 1 }), before = X.page
    X.show = 'pdf'; X.page = to.page
    if (!X.d.pdf.leaves.length && before !== to.page) X.jump = (X.jump || 0) + 1
    changed()
    if (X.d.pdf.leaves.length) requestAnimationFrame(() => requestAnimationFrame(() => shine(to)))
  } catch (e) { say(e) }
}
function shine(to) {
  const host = $('txpdf'), el = host?.querySelector(`.tx-sheet[data-n="${to.page}"]`), [w, ht] = X.d.pdf.leaves[to.page - 1] || []
  if (!el || !w) return
  host.querySelectorAll('.tx-shine').forEach(x => x.remove())
  const i = document.createElement('i'); i.className = 'tx-shine'
  Object.assign(i.style, { left: to.x / w * 100 - .6 + '%', top: to.y / ht * 100 - .3 + '%', width: to.w / w * 100 + 1.2 + '%', height: Math.max(1.4, to.h / ht * 100 + .6) + '%' })
  el.append(i); i.onanimationend = () => i.remove()
  host.scrollTo({ top: el.offsetTop + to.y / ht * el.clientHeight - host.clientHeight * .35, behavior: 'smooth' })
}

// ---- after every drawing: the editor and the pages, which the drawing leaves alone
const offers = k => {
  const d = X.d, o = d.outline
  if (k === 'cite') return d.sources.map(s => [s.key, [s.who, s.year, s.title].filter(Boolean).join(', ')])
  if (k === 'ref') { const mine = [...ed.value.matchAll(/^[^%\n]*?\\label\{([^{}]+)\}/gm)].map(m => m[1]), had = new Map(o.labels.map(l => [l.key, l.text])); return [...new Set([...mine, ...o.labels.filter(l => l.file !== X.at).map(l => l.key)])].map(x => [x, had.get(x) || '']) }
  return d.files.filter(f => (k === 'pic' ? PIC : k === 'bib' ? /\.bib$/i : PAPER).test(f.p) && f.p !== X.at && f.p !== d.main).map(f => [k === 'pic' ? f.p : f.p.replace(/\.\w+$/, ''), ''])
}
const marks = () => ed?.mark((X.d?.trouble || []).filter(x => x.file === X.at && x.line && x.kind !== 'minor').map(x => [x.line, x.kind]))
let seen = null
const watch = new ResizeObserver(() => { const n = $('txroom')?.clientWidth || 0, was = mode(); if (n) { wide = n; if (mode() !== was) changed() } })
export function drawTex() {
  const room = $('txroom'), host = $('txed'), view = $('txpdf')
  if (room !== seen) { watch.disconnect(); seen = room; if (room) { wide = room.clientWidth; watch.observe(room); spread(); if (mode() !== room.dataset.mode) changed() } else if (ed) { keep(true) } }
  if (!room || !X.d) return
  if (host && X.text != null && host.at !== X.key + X.at) {
    const c = ed?.doc || { kept: X.text, m: X.first.m }
    ed = Object.assign(editor(host, { text: ed ? ed.value : X.text, bib: /\.bib$/i.test(X.at), can: true, say: () => keep(), moved: n => { if (n !== X.here) { X.here = n; changed() } }, offers }), { doc: c })
    host.at = X.key + X.at; marks()
    if (X.go) { const n = X.go; X.go = 0; ed.go(n) } else { const to = places[X.key + X.at]; if (to) ed.box.scrollTop = to }
    ed.box.addEventListener('scroll', () => { places[X.key + X.at] = ed.box.scrollTop }, { passive: true })
  } else if (host && X.text == null && host.at) { host.at = ''; host.innerHTML = '' }
  if (view && view.clientWidth) pages(view)
}
const places = {}

// ---- the dividers: dragged, or moved with the arrow keys; their places are remembered
const USUAL = { a: 210, b: 50 }, sizes = { a: +localStorage.texa || USUAL.a, b: +localStorage.texb || USUAL.b }
function spread() {
  sizes.a = Math.max(150, Math.min(380, sizes.a)); sizes.b = Math.max(25, Math.min(75, sizes.b))
  localStorage.texa = Math.round(sizes.a); localStorage.texb = sizes.b.toFixed(1)
  const s = document.documentElement.style; s.setProperty('--txa', sizes.a + 'px'); s.setProperty('--txb', sizes.b + 'fr'); s.setProperty('--txc', 100 - sizes.b + 'fr')
  for (const [k, v] of [['a', sizes.a / 5], ['b', sizes.b]]) document.querySelector(`.tx-bar[data-bar="${k}"]`)?.setAttribute('aria-valuenow', Math.round(v))
}
document.addEventListener('pointerdown', e => {
  const el = e.target.closest?.('.tx-bar'); if (!el || e.button) return
  e.preventDefault(); el.focus({ preventScroll: true }); document.body.classList.add('sizing')
  const room = $('txroom').getBoundingClientRect(), k = el.dataset.bar, from = document.querySelector('.tx-text').getBoundingClientRect().left
  const move = m => { sizes[k] = k === 'a' ? m.clientX - room.left : (m.clientX - from) / (room.right - from) * 100; spread() }
  const up = () => { for (const [n, f] of [['pointermove', move], ['pointerup', up], ['pointercancel', up]]) removeEventListener(n, f); document.body.classList.remove('sizing'); const v = $('txpdf'); if (v) v.was = ''; changed() }
  for (const [n, f] of [['pointermove', move], ['pointerup', up], ['pointercancel', up]]) addEventListener(n, f)
})
document.addEventListener('keydown', e => {
  const el = e.target.closest?.('.tx-bar'), k = el?.dataset.bar
  if (el && ['ArrowLeft', 'ArrowRight', 'Home'].includes(e.key)) { e.preventDefault(); sizes[k] = e.key === 'Home' ? USUAL[k] : sizes[k] + (e.key === 'ArrowLeft' ? -1 : 1) * (k === 'a' ? 16 : 3); return spread() }
  if (!X.d || !location.hash.startsWith('#/tex/')) return
  const cmd = (e.ctrlKey || e.metaKey) && !e.altKey, low = e.key.toLowerCase(), did = () => { e.preventDefault(); e.stopPropagation() }
  if (cmd && e.key === 'Enter') { did(); return make() }
  if (cmd && low === 's') { did(); return keep(true).then(ok => { if (ok && localStorage.texauto === '1') make() }) }
  if (cmd && low === 'f' && ed) { did(); const m = ed.marked(); if (m && !m.text.includes('\n')) X.find = m.text; else X.find ??= ''; X.show = 'text'; changed(); return setTimeout(() => { const f = $('txfind'); f?.focus(); f?.select(); look() }, 40) }
  if (e.target.id === 'txfind' && !e.isComposing) { if (e.key === 'Enter') { did(); look(e.shiftKey ? -1 : 1) } if (e.key === 'Escape') { did(); TEXACT.txfindoff() } }
  if (e.target.id === 'txq' && e.key === 'Escape') { did(); X.q = e.target.value = ''; X.hits = null; changed() }
  if (e.target.id === 'txtitle' && e.key === 'Enter') { did(); TEXACT.txnew(e, { v: 'article' }) }
}, true)
const look = (d = 0) => { X.found = ed?.find(X.find || '', d); changed() }

let hunt = 0
export const TEXACT = {
  txmake: make,
  txstop: () => { again = false; ask({ do: 'stop' }).then(load).catch(say) },
  txauto() { localStorage.texauto = localStorage.texauto === '1' ? '' : '1'; changed(); if (localStorage.texauto === '1' && (!X.d.pdf || X.d.pdf.old)) make() },
  txget: () => post('research', { do: 'start', id: 'latex' }).then(() => { last = 0 }).catch(say),
  txlist() { if (mode() === 'three') localStorage.texlist = localStorage.texlist === '0' ? '' : '0'; else X.list = !X.list; changed() },
  txshow(e, d) { X.show = d.v; changed() },
  txfile() { X.show = 'text'; X.list = false },
  txprobs() { X.probs = !X.probs; X.show = 'text'; changed() },
  txsmall() { X.small = true; changed() },
  txprob(e, d) { const x = X.d.trouble[+d.i]; X.prob = +d.i; changed(); if (x.file && PAPER.test(x.file) || /\.bib$/i.test(x.file)) toLine(x.file, x.line || 1) },
  txline: (e, d) => toLine(d.p, +d.n),
  txask(e, d) {
    const m = d.i == null && ed?.marked()
    if (m) return keep(true).then(() => hand(`\`${pathOf(X.at)}:${m.a}${m.b > m.a ? '-' + m.b : ''}\`\n\`\`\`latex\n${m.text.slice(0, 6000)}\n\`\`\`\n`))
    const x = X.d.trouble[d.i ?? X.prob ?? -1] || (d.i == null && X.d.trouble.find(x => x.kind === 'error'))
    keep(true).then(() => hand(x ? told(x) : `\`${pathOf(X.at)}\` `))
  },
  txseat: seat,
  txzoom(e, d) { X.zoom = Math.max(.5, Math.min(3, +(X.zoom * (d.v > 0 ? 1.2 : 1 / 1.2)).toFixed(3))); if (Math.abs(X.zoom - 1) < .05) X.zoom = 1; changed() },
  txtheirs() { const c = X.clash; X.clash = null; ed.set(c.text); Object.assign(ed.doc, { kept: c.text, m: c.m }); changed() },
  txmine() { ed.doc.m = X.clash.m; X.clash = null; changed(); keep(true) },
  txnext: (e, d) => look(+d.v),
  txfindoff() { X.find = null; ed?.find(''); changed(); ed?.t.focus({ preventScroll: true }) },
  txmenu() { X.menu = !X.menu; changed(); if (X.menu) setTimeout(() => $('txtitle')?.focus(), 40) },
  async txnew(e, d) {
    try { const r = await ask({ do: 'new', style: d.v, title: $('txtitle')?.value || '' }); X.menu = false; X.show = 'text'; const [who] = two(X.key), to = pathOf(r.p); if (!X.d.main) alias('tex', X.key, who + '|' + to); location.hash = texAt(who, to); if (who + '|' + to === X.key) load() } catch (x) { say(x) }
  },
}
export const TEXIN = {
  txq(v) { X.q = v; clearTimeout(hunt); if (!v.trim()) X.hits = null; else hunt = setTimeout(() => ask({ do: 'find', q: v }).then(r => { if (X.q === v) { X.hits = r.hits; changed() } }).catch(() => { }), 160); changed() },
  txfind(v) { X.find = v; look() },
}
