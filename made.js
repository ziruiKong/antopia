// What an agent made that is not code: pictures, tables, notebooks and documents, shown where you read its answer.
import { h, icon, many, md } from './core.js?v=6fda234961'
import { asCode, isPage, page1, readable, reads, show1, slide } from './deck.js?v=4f8608db3c'
import { code } from './floor.js?v=26fc3bcfb9'
import { sort, text, tree } from './files.js?v=605624622f'
import { S, changed } from './store.js?v=c024a580d3'
import { figure } from './marks.js?v=b2bf984aa2'

const PIC = /\.(png|jpe?g|gif|webp|avif|bmp|ico|svg)$/i, DRAWN = /\.(png|jpe?g|gif|webp|avif|bmp|ico|svg|xlsx|csv|tsv|zip|ipynb|pptx|docx|pdf|html?|mp4|webm|mov|mp3|wav|m4a|ogg)$/i, FILM = /\.(mp4|webm|mov)$/i
export const isMade = p => DRAWN.test(p)
export const was = p => p.startsWith('earlier:/')
const opens = p => !/\.(svg|html?)$/i.test(p)
export const V1 = { sheet: {} }
const base = p => p.slice(p.lastIndexOf('/') + 1), ext = p => base(p).split('.').pop().toLowerCase()
export const WORD = { zip: 'Archive', xlsx: 'Spreadsheet', csv: 'Table', tsv: 'Table', ipynb: 'Notebook', pdf: 'PDF', docx: 'Document', pptx: 'Slides', html: 'Page', htm: 'Page', webm: 'Video', mov: 'Video', m4a: 'Sound', ogg: 'Sound', mp4: 'Video', mp3: 'Sound', wav: 'Sound' }
const size = n => n == null ? '' : n < 1024 ? `${n} B` : n < 1048576 ? `${Math.round(n / 1024)} KB` : `${(n / 1048576).toFixed(1)} MB`
const ask1 = (what, t, p) => `/api/${what}?id=${encodeURIComponent(t.id)}&path=${encodeURIComponent(p)}`
const src = (t, p, c) => `/api/picture?id=${encodeURIComponent(t.id)}&path=${encodeURIComponent(p)}&v=${encodeURIComponent(c?.v || '')}`
const num = v => /^-?[\d.,]+%?$/.test(v) && /\d/.test(v)
export const what = (p, c) => /\.zip$/i.test(p) && c?.sheets ? many(c.sheets[0].total - 1, c.pics?.length === c.sheets[0].total - 1 ? 'picture' : 'file') : c?.made === 'table' && c.sheets?.[0] ? `${many(c.sheets[0].total, 'row')}${c.sheets.length > 1 ? `, ${c.sheets.length} sheets` : ''}` : c?.made === 'slides' ? many(c.slides.length + c.more, 'slide') : c?.made === 'notebook' ? many(c.cells.length + c.more, 'cell') : size(c?.size)

/** Only pictures are worth showing as small as a line of a list. */
export const thumbs = (t, p, c) => PIC.test(p) && c?.made ? h`<img src="${src(t, p, c)}" alt="" loading="lazy">` : ''
/** A small picture of the thing itself. */
function thumb(t, p, c) {
  if (PIC.test(p)) return c?.made ? h`<img src="${src(t, p, c)}" alt="" loading="lazy">` : ''
  if (c?.pics?.length) return h`<span class="zp2">${c.pics.slice(0, 12).map(n => { const k = 'in' + keyOf(t, p, c) + n, s = SHAPE.get(k), r = s ? s[0] / s[1] : 1; return h`<span data-k="${n}" class="${s ? '' : 'wt'}" style="--r:${r.toFixed(4)};flex:${r.toFixed(3)} 1 ${Math.round(120 * r)}px"><img src="${src(t, p, c)}&in=${encodeURIComponent(n)}" data-pic="${k}" alt="${n}"></span>` })}${c.pics.length > 12 ? h`<b class="num">+${c.pics.length - 12}</b>` : ''}</span>`
  if (/\.zip$/i.test(p) && c?.sheets) { const l = c.sheets[0].rows.slice(1); return h`<span class="zp3">${l.slice(0, 6).map(r => h`<span>${sort(r[0])}<span class="cut">${r[0]}</span><small class="num">${r[1]}</small></span>`)}</span>` }
  if (c?.made === 'table') return h`<span class="md2">${(c.sheets[0]?.rows || []).slice(0, 7).map(r => h`<span>${[0, 1, 2, 3].map(i => h`<i class="${num(r[i] || '') ? 'num' : ''}">${r[i] || ''}</i>`)}</span>`)}</span>`
  if (c?.made === 'notebook') { const pic = c.cells.flatMap(x => x.out).find(o => o.pic); return pic ? h`<img src="${pic.pic}" alt="">` : h`<span class="md3 ls">${c.cells.filter(x => x.kind === 'code').flatMap(x => x.text.split('\n')).slice(0, 8).join('\n')}</span>` }
  if (c?.made === 'slides' && c.slides[0]) return h`<span class="md5">${slide(c.slides[0], c.ratio)}</span>`
  if (isPage(p) && c?.text != null) return h`<span class="md7">${page1(ask1('page', t, p) + '&s=1', 's' + t.id + p, c.wide || [1280, 900], true)}</span>`
  if (c?.made === 'film' && FILM.test(p)) return h`<video src="${ask1('play', t, p)}#t=1" preload="metadata" muted tabindex="-1"></video>`
  if (c?.made === 'paper') return h`<span class="md6">${c.blocks.filter(b => b.runs).slice(0, 9).map(b => h`<span class="${b.k}">${b.runs.map(r => r.t).join('').slice(0, 120)}</span>`)}</span>`
  return h`<span class="md4">${ext(p).toUpperCase()}</span>`
}
const HREF = /\]\((<[^<>\n]+>|[^()\s<>]+(?:\([^()\s]*\)[^()\s<>]*)?)/g
/** The files an answer links to, among those that belong to the conversation. */
export function linked(t, words) {
  const to = [...String(words || '').matchAll(HREF)].map(m => m[1].replace(/^<|>$/g, '')).filter(u => /^(file:|\/?[a-z]:[\\/])/i.test(u) || !/^([a-z][\w+.-]*:|#|\/\/)/i.test(u)).map(u => {
    try { u = decodeURIComponent(u) } catch { }
    return u.replace(/\\/g, '/').replace(/^file:\/+/i, '').replace(/^(\.{0,2}\/)+/, '').replace(/(\.\w{1,8})[:#]L?\d+(-L?\d+)?$/, '$1').toLowerCase()
  }).filter(isMade)
  if (!to.length) return []
  const all = [...new Set([...t.changed.filter(f => f.status !== 'deleted').map(f => f.path), ...(tree(t)?.files || [])])], out = new Map()
  for (const u of to) {
    const p = all.filter(p => ('/' + p.toLowerCase()).endsWith('/' + u)).sort((a, b) => a.length - b.length)[0]
    if (p) out.set(p, { path: p })
  }
  return [...out.values()]
}
const both = (t, p) => h`${opens(p) ? h`<button class="tool" data-act="openmade" ${t.old || was(p) ? h`data-old="${t.id}"` : ''} data-id="${t.id}" data-path="${p}" aria-label="Open the original of ${base(p)}" title="Open the original">${icon('out')}</button>` : ''}<button class="tool" data-act="reveal" ${t.old || was(p) ? h`data-old="${t.id}"` : ''} data-id="${t.id}" data-path="${p}" aria-label="Show ${base(p)} in its folder" title="Show in its folder">${icon('folder')}</button>`
// A picture's frame has the shape of the picture. Its shape is known once it has loaded, and kept.
export const SHAPE = new Map()
export const GONE = new Set()
/** Pixel art is drawn small on purpose: it is shown several times as large, each dot kept square. */
const grid = i => { const w = i.naturalWidth, h = i.naturalHeight; return /\.(png|gif)/i.test(i.alt) && Math.min(w, h) <= 96 && Math.max(w, h) <= 640 ? Math.max(1, Math.min(5, Math.floor(Math.min(200 / h, 800 / w)))) : 1 }
document.addEventListener('load', e => { const i = e.target; if (i.dataset?.pic && i.naturalWidth && !SHAPE.has(i.dataset.pic)) { const k = grid(i); SHAPE.set(i.dataset.pic, [i.naturalWidth * k, i.naturalHeight * k, k]); changed() } }, true)
document.addEventListener('error', e => { const i = e.target; if (i.dataset?.pic && !GONE.has(i.dataset.pic)) { GONE.add(i.dataset.pic); changed() } }, true)
/** One picture stands alone, at most its own size. Several stand in rows of one height, each as wide as its shape asks for. */
function frame1(key, l) {
  const s = SHAPE.get(key), r = s ? s[0] / s[1] : 1, one = l.length < 2
  if (one) return `--r:${r.toFixed(4)};width:min(100%,${s ? Math.round(Math.min(430 * Math.sqrt(r), 520 * r, 820, Math.max(s[0], 48))) : 380}px)`
  const rs = l.map(x => SHAPE.get(x.key)).filter(Boolean).map(x => x[0] / x[1]), mid = rs.length ? rs.reduce((x, y) => x + y, 0) / rs.length : 1, tall = mid < .8 ? 300 : mid < 1.25 ? 220 : 165
  return `--r:${r.toFixed(4)};flex:${r.toFixed(3)} 1 ${Math.round(tall * r)}px;max-width:min(100%,${Math.round(Math.min(tall * 1.5 * r, s ? Math.max(s[0], 48) : 900))}px)`
}
/** l: { key, src, name, act, more }. */
export function gallery(l, k) {
  l = l.filter(x => !GONE.has(x.key))
  return l.length ? h`<section class="pz0" data-k="pz${k}">${l.map(x => h`<figure data-k="${x.key}" class="${SHAPE.has(x.key) ? '' : 'wt'} ${x.page ? 'pz4' : ''}" style="${frame1(x.key, l)}">${x.act(x.body || h`<img src="${x.src}" data-pic="${x.key}" alt="${x.name}" class="${SHAPE.get(x.key)?.[2] > 1 ? 'px1' : ''}">`)}<figcaption><span class="cut" title="${x.name}">${x.name}</span>${x.more || ''}</figcaption></figure>`)}</section>` : ''
}
/** Pictures an answer found on the web: those it shows, and for a request about pictures also the pages it names. */
const EYE = /参考|图片|图集|海报|灵感|配图|照片|壁纸|插画|\b(pictures?|images?|photos?|posters?|inspiration|moodboard|references?|illustrations?|wallpapers?)\b/i
export function webPics(id, span, words, ask) {
  if (S.settings.webpics === false || !span) return ''
  const found = new Map(), put = (u, name, page) => { if (!found.has(u) && found.size < 16) found.set(u, { name: name.replace(/[*_`]/g, '').trim() || new URL(u).hostname, page }) }
  const w = String(words || '')
  for (const m of w.matchAll(/(?:\[)?!\[([^\]\n]*)\]\((https?:\/\/[^()\s]+(?:\([^()\s]*\)[^()\s]*)?)[^()\n]*\)(?:\]\((https?:\/\/[^()\s]+)\))?/g)) put(m[2], m[1], m[3] || m[2])
  if (EYE.test(ask || '')) for (const m of w.matchAll(/(?<!!)\[([^\]\n!]+)\]\((https?:\/\/[^()\s]+(?:\([^()\s]*\)[^()\s]*)?)[^()\n]*\)/g)) if (!/\.(pdf|zip)([#?]|$)/i.test(m[2]) && ![...found.values()].some(x => x.page === m[2])) put(m[2], m[1], m[2])
  return gallery([...found].map(([u, x]) => ({ key: u, name: x.name, src: `/api/webpic?id=${encodeURIComponent(id)}&span=${encodeURIComponent(span)}&u=${encodeURIComponent(u)}`,
    act: img => h`<a href="${x.page}" target="_blank" rel="noreferrer noopener" aria-label="Open the page ${x.name} comes from">${img}</a>`, more: h`<small class="mute cut">${new URL(x.page).hostname.replace(/^www\./, '')}</small>` })), 'w' + span)
}
/** Pictures made with a platform's own picture tool, and one that is still being made. */
export function art(t, l, key) {
  const now_ = l.filter(s => s.name === 'Picture' && s.t1 == null && t.state === 'running')
  return h`${now_.map((s, i) => h`<div class="pz2 ${now_.length > 1 ? 'many' : ''}" data-k="mk${s.id}" role="img" aria-label="Making a picture"><canvas class="scene9" data-own data-n="${i * 3 + (parseInt(s.id.slice(-2), 36) || 0)}"></canvas></div>`)}${pics(t, l.flatMap(s => s.art || []).map(p => 'earlier:/' + p.replace(/\\/g, '/')), 'a' + key)}`
}
// Files with pages of a fixed size are shown like pictures: their first page, in a frame of that page's shape.
const PAGED = /\.(pdf|pptx|docx|html?)$/i, keyOf = (t, p, c) => t.id + p + (c?.v || '')
/** The first page drawn here, with its size, for the files the browser has no picture of. */
function first1(t, p, c) {
  if (c?.made === 'slides' && c.slides[0]) return [[Math.round(c.ratio * 960), 960], slide(c.slides[0], c.ratio)]
  if (c?.made === 'paper' && c.blocks.length) return [[c.page[0] / 15, c.page[1] / 15], h`<span class="pz5"><span>${c.blocks.slice(0, 60).map(b => b.k === 'table' ? h`<span class="tb">${b.rows.slice(0, 14).map(r => h`<span>${r.slice(0, 8).map(x => h`<i>${x.join(' ').slice(0, 60)}</i>`)}</span>`)}</span>` : b.k === 'pic' ? h`<img src="${b.src}" alt="">` : h`<span class="${b.k} ${b.k === 'h' && b.n < 2 ? 'h1' : ''}" ${b.al ? h`style="text-align:${b.al}"` : ''}>${b.runs.map(r => r.b ? h`<b>${r.t.slice(0, 700)}</b>` : r.t.slice(0, 700))}</span>`)}</span></span>`]
  if (isPage(p) && c?.text != null) { const w = c.wide || [1280, 900]; return [w, h`<span class="pz6">${page1(ask1('page', t, p) + '&s=1', 's' + t.id + p, w, true)}</span>`] }
  return null
}
const paged = (t, p, c) => PAGED.test(p) && !GONE.has(keyOf(t, p, c)) && (!c || c.made === 'pdf' || !!first1(t, p, c))
const pics = (t, l, key) => gallery(l.map(p => { const c = text(t, p), one = PIC.test(p) ? null : first1(t, p, c), k = keyOf(t, p, c)
  if (one) SHAPE.set(k, one[0])
  return { key: k, name: base(p), body: one ? one[1] : PIC.test(p) || c ? null : h`<span></span>`, page: !PIC.test(p), src: src(t, p, c) + (/\.pdf$/i.test(p) ? '&as=cover' : ''), act: img => h`<button data-act="file" data-id="${t.id}" data-path="${p}" aria-label="Open ${base(p)}">${img}</button>`, more: both(t, p) } }), key)
export function shelf(t, of = t.changed, most = 12, key = '') {
  const every = of.filter(f => f.status !== 'deleted' && isMade(f.path)).slice(0, most), like = f => PIC.test(f.path) || paged(t, f.path, text(t, f.path)), l = every.filter(f => !like(f)), p = every.filter(like).map(f => f.path)
  if (!every.length) return ''
  return h`${p.length ? pics(t, p, 's' + key) : ''}${l.length ? cards1(t, l, key) : ''}`
}
function cards1(t, l, key) {
  return h`<section class="md0 ${key ? 'md9' : ''}" data-k="made${key}">${l.map(f => { const p = f.path, c = DRAWN.test(p) ? text(t, p) : null
    return h`<article data-k="${p}" class="${c?.pics?.length ? 'zip1' : /\.zip$/i.test(p) ? 'zip2' : ''}"><button class="md1" data-act="file" data-id="${t.id}" data-path="${p}" aria-label="Open ${base(p)}">${thumb(t, p, c)}</button>
      <footer>${sort(p)}<span><b class="cut" title="${p}">${base(p)}</b><small>${WORD[ext(p)] || 'Picture'}${c ? h` <span class="num">${what(p, c)}</span>` : ''}</small></span>${both(t, p)}</footer></article>` })}</section>`
}

const letter = i => (i > 25 ? String.fromCharCode(64 + Math.floor(i / 26)) : '') + String.fromCharCode(65 + i % 26)
/** The whole thing, in the file panel. */
export function look(t, p, c) {
  if (reads(c) || c?.text != null && readable(p) && !asCode(p)) return h`<div class="mv4" data-k="v${p}">${show1(c, t.id + p, p, src(t, p, c), isPage(p) && ask1('page', t, p) + '&v=' + encodeURIComponent(c.mark || c.v || ''), t)}</div>`
  if (c?.made === 'film') return h`<div class="mv1 film1" data-k="v${p}">${FILM.test(p) ? h`<video controls src="${ask1('play', t, p)}"></video>` : h`<audio controls src="${ask1('play', t, p)}"></audio>`}</div>`
  if (!c?.made) return ''
  if (c.made === 'picture') return figure(t, p, c, src(t, p, c))
  if (c.pics?.length) { const rest = c.sheets[0].rows.slice(1).filter(r => !c.pics.includes(r[0]))
    return h`<div class="zp1" data-k="v${p}">${c.pics.map(n => h`<figure data-k="${n}"><img src="${src(t, p, c)}&in=${encodeURIComponent(n)}" alt="${n}" loading="lazy"><figcaption class="cut">${n}</figcaption></figure>`)}${rest.map(r => h`<p data-k="${r[0]}">${sort(r[0])}<span class="cut">${r[0]}</span><span class="mute num push">${r[1]}</span></p>`)}</div>` }
  if (c.made === 'table') {
    const at = Math.min(V1.sheet[p] || 0, c.sheets.length - 1), s = c.sheets[at]
    if (!s?.rows.length) return h`<p class="mute none1">This table is empty.</p>`
    const w = Math.min(s.wide, 40)
    return h`<div class="mv2" data-k="v${p}${at}"><div><table><thead><tr><th></th>${[...Array(w)].map((_, i) => h`<th>${letter(i)}</th>`)}</tr></thead><tbody>${s.rows.map((r, y) => h`<tr><th class="num">${y + 1}</th>${[...Array(w)].map((_, i) => h`<td class="${num(r[i] || '') ? 'num' : ''}">${r[i] || ''}</td>`)}</tr>`)}</tbody></table></div>
      <footer>${c.sheets.length > 1 ? c.sheets.map((x, i) => h`<button data-act="sheet" data-path="${p}" data-i="${i}" aria-pressed="${i === at}">${x.name}</button>`) : ''}<span class="mute num push" style="flex:none;white-space:nowrap">${s.total > s.rows.length || s.wide > w ? /\.zip$/i.test(p) ? many(s.total - 1, 'file') : `First ${s.rows.length} of ${many(s.total, 'row')}` : /\.zip$/i.test(p) ? many(s.total - 1, 'file') : many(s.total, 'row')}</span></footer></div>`
  }
  return h`<div class="mv3" data-k="v${p}">${c.cells.map((x, i) => h`<section class="${x.kind}" data-k="${i}">${x.kind === 'markdown' ? h`<div class="md">${md(x.text)}</div>` : h`<span class="mute num">${x.n ?? ''}</span><pre class="ls">${x.text.split('\n').map((l, k) => h`${k ? '\n' : ''}${code(l)}`)}</pre>`}${x.out.map(o => o.pic ? h`<img src="${o.pic}" alt="Output of cell ${i + 1}">` : h`<pre class="out ${o.bad ? 'bad' : ''}">${o.bad || o.text}</pre>`)}</section>`)}${c.more ? h`<p class="mute none1">${many(c.more, 'more cell')} not shown.</p>` : ''}</div>`
}
export const openers = (t, p, c) => c?.kept ? '' : isMade(p) ? h`${opens(p) ? h`<button class="tool" data-act="openmade" ${t.old || was(p) ? h`data-old="${t.id}"` : ''} data-id="${t.id}" data-path="${p}" aria-label="Open with its program" title="Open with its program">${icon('out')}</button>` : ''}<button class="tool" data-act="reveal" ${t.old || was(p) ? h`data-old="${t.id}"` : ''} data-id="${t.id}" data-path="${p}" aria-label="Show in its folder" title="Show in its folder">${icon('folder')}</button>` : ''
