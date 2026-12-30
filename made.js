// What an agent made that is not code: pictures, tables, notebooks and documents, shown where you read its answer.
import { h, icon, many, md } from './core.js'
import { asCode, isPage, page1, readable, reads, show1, slide } from './deck.js'
import { code } from './floor.js'
import { sort, text } from './files.js'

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
export const what = (p, c) => /\.zip$/i.test(p) && c?.sheets ? many(c.sheets[0].total - 1, 'file') : c?.made === 'table' && c.sheets?.[0] ? `${many(c.sheets[0].total, 'row')}${c.sheets.length > 1 ? `, ${c.sheets.length} sheets` : ''}` : c?.made === 'slides' ? many(c.slides.length + c.more, 'slide') : c?.made === 'notebook' ? many(c.cells.length + c.more, 'cell') : size(c?.size)

/** Only pictures are worth showing as small as a line of a list. */
export const thumbs = (t, p, c) => PIC.test(p) && c?.made ? h`<img src="${src(t, p, c)}" alt="" loading="lazy">` : ''
/** A small picture of the thing itself. */
function thumb(t, p, c) {
  if (PIC.test(p)) return c?.made ? h`<img src="${src(t, p, c)}" alt="" loading="lazy">` : ''
  if (c?.made === 'table') return h`<span class="md2">${(c.sheets[0]?.rows || []).slice(0, 7).map(r => h`<span>${[0, 1, 2, 3].map(i => h`<i class="${num(r[i] || '') ? 'num' : ''}">${r[i] || ''}</i>`)}</span>`)}</span>`
  if (c?.made === 'notebook') { const pic = c.cells.flatMap(x => x.out).find(o => o.pic); return pic ? h`<img src="${pic.pic}" alt="">` : h`<span class="md3 ls">${c.cells.filter(x => x.kind === 'code').flatMap(x => x.text.split('\n')).slice(0, 8).join('\n')}</span>` }
  if (c?.made === 'slides' && c.slides[0]) return h`<span class="md5">${slide(c.slides[0], c.ratio)}</span>`
  if (isPage(p) && c?.text != null) return h`<span class="md7">${page1(ask1('page', t, p) + '&s=1', 's' + t.id + p, c.wide || [1280, 900], true)}</span>`
  if (c?.made === 'film' && FILM.test(p)) return h`<video src="${ask1('play', t, p)}#t=1" preload="metadata" muted tabindex="-1"></video>`
  if (c?.made === 'paper') return h`<span class="md6">${c.blocks.filter(b => b.runs).slice(0, 9).map(b => h`<span class="${b.k}">${b.runs.map(r => r.t).join('').slice(0, 120)}</span>`)}</span>`
  return h`<span class="md4">${ext(p).toUpperCase()}</span>`
}
export function shelf(t, of = t.changed, most = 12) {
  const l = of.filter(f => f.status !== 'deleted' && isMade(f.path)).slice(0, most)
  if (!l.length) return ''
  return h`<section class="md0" data-k="made">${l.map(f => { const p = f.path, c = DRAWN.test(p) ? text(t, p) : null
    return h`<article data-k="${p}"><button class="md1" data-act="file" data-id="${t.id}" data-path="${p}" aria-label="Open ${base(p)}">${thumb(t, p, c)}</button>
      <footer>${sort(p)}<span><b class="cut" title="${p}">${base(p)}</b><small>${WORD[ext(p)] || 'Picture'}${c ? h` <span class="num">${what(p, c)}</span>` : ''}</small></span><button class="tool" data-act="reveal" ${t.old || was(p) ? h`data-old="${t.id}"` : ''} data-id="${t.id}" data-path="${p}" aria-label="Show ${base(p)} in its folder" title="Show in its folder">${icon('folder')}</button></footer></article>` })}</section>`
}

const letter = i => (i > 25 ? String.fromCharCode(64 + Math.floor(i / 26)) : '') + String.fromCharCode(65 + i % 26)
/** The whole thing, in the file panel. */
export function look(t, p, c) {
  if (reads(c) || c?.text != null && readable(p) && !asCode(p)) return h`<div class="mv4" data-k="v${p}">${show1(c, t.id + p, p, src(t, p, c), isPage(p) && ask1('page', t, p) + '&v=' + encodeURIComponent(c.v || ''))}</div>`
  if (c?.made === 'film') return h`<div class="mv1 film1" data-k="v${p}">${FILM.test(p) ? h`<video controls src="${ask1('play', t, p)}"></video>` : h`<audio controls src="${ask1('play', t, p)}"></audio>`}</div>`
  if (!c?.made) return ''
  if (c.made === 'picture') return h`<div class="mv1" data-k="v${p}"><img src="${src(t, p, c)}" alt="${base(p)}"></div>`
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
