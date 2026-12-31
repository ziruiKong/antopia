// Slides, documents, PDFs and pages, drawn here from what the file says. Sizes are shares of the slide's
// width, so a thumbnail and a full screen are the same drawing. Close to the original, not the same.
import { h, icon, loader, many } from './core.js?v=1fc1f17d13'
import { md } from './mdown.js?v=1fc1f17d13'
import { page2 } from './preview.js?v=1fc1f17d13'
import { changed } from './store.js?v=1fc1f17d13'

export const K1 = { at: {}, src: {}, size: {}, full: {} }
const u = n => (+n || 0) + 'cqw'
const CUT = { triangle: '50% 0,100% 100%,0 100%', rtTriangle: '0 0,100% 100%,0 100%', diamond: '50% 0,100% 50%,50% 100%,0 50%', chevron: '0 0,70% 0,100% 50%,70% 100%,0 100%,30% 50%', homePlate: '0 0,75% 0,100% 50%,75% 100%,0 100%',
  rightArrow: '0 25%,62% 25%,62% 0,100% 50%,62% 100%,62% 75%,0 75%', leftArrow: '100% 25%,38% 25%,38% 0,0 50%,38% 100%,38% 75%,100% 75%', downArrow: '25% 0,75% 0,75% 62%,100% 62%,50% 100%,0 62%,25% 62%', upArrow: '25% 100%,75% 100%,75% 38%,100% 38%,50% 0,0 38%,25% 38%',
  hexagon: '25% 0,75% 0,100% 50%,75% 100%,25% 100%,0 50%', parallelogram: '25% 0,100% 0,75% 100%,0 100%', trapezoid: '20% 0,80% 0,100% 100%,0 100%', pentagon: '50% 0,100% 38%,82% 100%,18% 100%,0 38%' }
const back1 = f => f ? f.startsWith('pic:') ? `background:url("${f.slice(4)}") center/cover` : `background:${f}` : ''

function words(t) {
  let n = 0
  return h`<div class="slt" style="justify-content:${t.v};padding:${t.pad.map(u).join(' ')};${t.wrap ? '' : 'white-space:pre;align-items:center'}">${t.p.map((p, i) => { n = p.bul === '1' ? n + 1 : 0; return h`<p style="text-align:${p.al};line-height:${(1.2 * p.lh).toFixed(3)};${i ? `margin-top:${u(p.top)};` : ''}padding-left:${u(p.in)};text-indent:${u(p.hang)};font-size:${u(p.s || p.runs[0]?.s || 1.4)}">${p.bul && p.runs.length ? h`<span style="display:inline-block;text-indent:0;min-width:${u(Math.max(0, -p.hang) || .8)};font-size:${u(p.runs[0].s)};color:${p.runs[0].c}">${p.bul === '1' ? n + '.' : /[\uf000-\uf0ff§]/.test(p.bul) ? '•' : p.bul}</span>` : ''}${p.runs.length ? p.runs.map(r => r.t === '\n' ? h`<br>` : h`<span style="font-size:${u(r.s)};color:${r.c};${r.b ? 'font-weight:700;' : ''}${r.i ? 'font-style:italic;' : ''}${r.u ? 'text-decoration:underline;' : ''}${r.f ? `font-family:'${r.f}',var(--sans)` : ''}">${r.t}</span>`) : h`<br>`}</p>` })}</div>`
}
function graph1(c, ar) {
  if (!c) return h`<span class="sln">Chart</span>`
  const W = 400, H = Math.max(90, Math.min(900, W / (ar || 1.6))), { kind, cats, series } = c, vals = series.flatMap(s => s.v).filter(v => v != null), n = Math.max(cats.length, ...series.map(s => s.v.length), 1)
  const legend = series.length > 1 && !/pie|doughnut/.test(kind), top = legend ? 26 : 8, low = 24, left = 38, text = (x, y, s, a = 'middle') => h`<text x="${x.toFixed(1)}" y="${y.toFixed(1)}" text-anchor="${a}">${String(s).slice(0, 18)}</text>`
  if (/pie|doughnut/i.test(kind)) {
    const v = (series[0]?.v || []).map(x => Math.max(0, x || 0)), sum = v.reduce((a, b) => a + b, 0) || 1, r = H / 2 - 10, cx = r + 14, cy = H / 2, col = i => series[0].pts[i] || c.acc[i % 6]
    let a = -Math.PI / 2
    return h`<svg viewBox="0 0 ${W} ${H}" style="fill:${c.ink}">${v.map((x, i) => { const b = a + Math.min(x / sum, .9999) * Math.PI * 2, d = `M${cx} ${cy}L${cx + r * Math.cos(a)} ${cy + r * Math.sin(a)}A${r} ${r} 0 ${b - a > Math.PI ? 1 : 0} 1 ${cx + r * Math.cos(b)} ${cy + r * Math.sin(b)}Z`; a = b; return h`<path d="${d}" fill="${col(i)}"/><rect x="${cx * 2 + 6}" y="${cy - v.length * 9 + i * 18}" width="9" height="9" rx="2" fill="${col(i)}"/><text x="${cx * 2 + 21}" y="${cy - v.length * 9 + i * 18 + 9}">${(cats[i] || '').slice(0, 26)}</text>` })}</svg>`
  }
  const sums = [...Array(n)].map((_, i) => series.reduce((a, s) => a + (s.v[i] || 0), 0)), hi = Math.max(0, ...(c.stack ? sums : vals)), lo = Math.min(0, ...vals), step = 10 ** Math.floor(Math.log10((hi - lo) || 1)), tick = [1, 2, 5, 10].map(k => k * step / 2).find(k => (hi - lo) / k <= 5) || step, max = Math.ceil(hi / tick) * tick || 1
  const ticks = []; for (let v = Math.floor(lo / tick) * tick; v <= max + 1e-9; v += tick) ticks.push(+v.toPrecision(6))
  const min = ticks[0], row = kind === 'row', gx = row ? 92 : left, pw = W - gx - 12, ph = H - top - low, at = v => (v - min) / (max - min), y = v => top + ph * (1 - at(v)), band = (row ? ph : pw) / n, k = c.stack ? 1 : series.length, bw = band * .66 / k
  const line = /line|scatter|area/i.test(kind), px = i => gx + (line && n > 1 ? pw * i / (n - 1) : band * (i + .5)), up = Array(n).fill(0)
  return h`<svg viewBox="0 0 ${W} ${H}" style="fill:${c.ink}">${ticks.map(v => row ? h`<path class="ax" d="M${gx + pw * at(v)} ${top}V${top + ph}"/>${text(gx + pw * at(v), H - 8, v)}` : h`<path class="ax" d="M${gx} ${y(v)}H${W - 12}"/>${text(gx - 6, y(v) + 4, v, 'end')}`)}
    ${series.map((s, j) => line ? h`<path d="${s.v.map((v, i) => v == null ? '' : `${i && s.v[i - 1] != null ? 'L' : 'M'}${px(i).toFixed(1)} ${y(v).toFixed(1)}`).join('')}" fill="none" stroke="${s.c}" stroke-width="2.500" stroke-linejoin="round"/>${s.v.map((v, i) => v == null || n > 24 ? '' : h`<circle cx="${px(i)}" cy="${y(v)}" r="3" fill="${s.c}"/>`)}`
      : s.v.map((v, i) => { if (v == null) return ''; const a = c.stack ? up[i] : 0, w = Math.abs(at(v) - at(0)), off = band * (i + .17) + (c.stack ? 0 : j * bw); up[i] += v; return row ? h`<rect x="${gx + pw * at(Math.min(a, a + v))}" y="${top + off}" width="${pw * w}" height="${bw * .92}" rx="2" fill="${s.pts[i] || s.c}"/>` : h`<rect x="${gx + off}" y="${y(Math.max(a, a + v))}" width="${bw * .92}" height="${ph * w}" rx="2" fill="${s.pts[i] || s.c}"/>` }))}
    ${cats.map((w, i) => n > 12 && i % Math.ceil(n / 12) ? '' : row ? text(gx - 6, top + band * (i + .5) + 4, w, 'end') : text(px(i), H - 7, w))}
    ${legend ? series.map((s, j) => h`<rect x="${gx + j * 110}" y="5" width="9" height="9" rx="2" fill="${s.c}"/>${text(gx + 14 + j * 110, 14, s.name, 'start')}`) : ''}</svg>`
}
function thing(o) {
  const spot = `left:${o.x}%;top:${o.y}%;width:${o.w}%;height:${o.h}%;${o.r ? `transform:rotate(${o.r}deg);` : ''}`, flip = o.fx || o.fy ? `transform:scale(${o.fx ? -1 : 1},${o.fy ? -1 : 1})` : '', ln = o.line
  if (o.table) return h`<div style="${spot}"><table class="slg"><colgroup>${o.table.cols.map(c => h`<col style="width:${c}%">`)}</colgroup>${o.table.rows.map(r => h`<tr style="height:${u(r.h)}">${r.cells.map(c => h`<td colspan="${c.cs}" rowspan="${c.rs}" style="vertical-align:${c.v};${c.fill ? `background:${c.fill};` : ''}${c.line ? `border-bottom:${u(.07)} solid ${c.line}` : ''}">${c.text ? words({ ...c.text, v: 'start' }) : ''}</td>`)}</tr>`)}</table></div>`
  if ('chart' in o) return h`<div class="slc" style="${spot}">${graph1(o.chart, o.ar)}</div>`
  if (o.note && !o.pic) return h`<div class="sln" style="${spot}">${o.note}</div>`
  if (o.g === 'line') return h`<svg style="${spot}overflow:visible" viewBox="0 0 100 100" preserveAspectRatio="none">${ln ? h`<path d="M${o.fx ? 100 : 0} ${o.fy ? 100 : 0}L${o.fx ? 0 : 100} ${o.fy ? 0 : 100}" vector-effect="non-scaling-stroke" fill="none" style="stroke:${ln[0]};stroke-width:${u(ln[1])};${ln[2] ? `stroke-dasharray:${u(ln[1] * 4)} ${u(ln[1] * 3)}` : ''}"/>` : ''}</svg>${ln?.[3] ? h`<i class="sla" style="left:${o.fx ? o.x : o.x + o.w}%;top:${o.fy ? o.y : o.y + o.h}%;border-left-color:${ln[0]};border-width:${u(.35)} 0 ${u(.35)} ${u(.65)};transform:translate(-90%,-50%) rotate(${Math.atan2((o.fy ? -1 : 1) * o.h * .5625, (o.fx ? -1 : 1) * o.w)}rad)"></i>` : ''}`
  const round = o.g === 'ellipse' ? 'border-radius:50%;' : o.rad ? `border-radius:${u(o.rad)};` : '', clip = CUT[o.g] ? `clip-path:polygon(${CUT[o.g]});` : '', [l = 0, t = 0, r = 0, b = 0] = o.crop || []
  return h`<div style="${spot}">${o.path ? h`<svg class="slp" viewBox="0 0 ${o.path.w} ${o.path.h}" preserveAspectRatio="none" style="${flip}"><path d="${o.path.d}" vector-effect="non-scaling-stroke" style="fill:${o.fill && !o.fill.startsWith('lin') ? o.fill : 'none'};${ln ? `stroke:${ln[0]};stroke-width:${u(ln[1])}` : ''}"/></svg>`
    : o.fill || ln || o.pic ? h`<div class="slf" style="${o.fill ? `background:${o.fill};` : ''}${round}${clip}${ln ? `box-shadow:inset 0 0 0 ${u(ln[1])} ${ln[0]};` : ''}${flip}">${o.pic ? h`<img src="${o.pic}" alt="" style="width:${100 / (1 - (l + r) / 100)}%;height:${100 / (1 - (t + b) / 100)}%;margin:0;left:${-l / (1 - (l + r) / 100)}%;top:${-t / (1 - (t + b) / 100)}%">` : ''}</div>` : ''}${o.text ? words(o.text) : ''}</div>`
}
export const slide = (s, ratio) => h`<div class="sld" style="aspect-ratio:${ratio};${back1(s.bg)}" lang="und">${s.items.map(o => thing('chart' in o ? { ...o, ar: o.w * ratio / o.h } : o))}</div>`

export const reads = c => c?.made === 'slides' || c?.made === 'paper' || c?.made === 'pdf'
/** A whole deck: the slide you are on, and all of them as small ones under it. */
function deck(c, key) {
  const n = c.slides.length, i = Math.min(K1.at[key] ?? 0, n - 1)
  if (!n) return h`<p class="mute none1">This file has no slides.</p>`
  return h`<div class="dk1" data-k="dk${key}" tabindex="0" data-deck="${key}" data-n="${n}"><div class="dks">${slide(c.slides[i], c.ratio)}</div>
    <div class="dkb"><button class="tool" data-act="slideto" data-id="${key}" data-i="${i - 1}" ${i ? '' : 'disabled'} aria-label="Slide before" title="Slide before">${icon('back')}</button><span class="num">${i + 1} / ${n}</span><button class="tool" data-act="slideto" data-id="${key}" data-i="${i + 1}" ${i < n - 1 ? '' : 'disabled'} aria-label="Next slide" title="Next slide">${icon('right')}</button>
      <span class="push mute" title="Drawn here from the file. Fonts, charts and effects can differ from PowerPoint">Simplified preview</span><button class="tool" data-act="slidefull" aria-label="Full screen" title="Full screen">${icon('full')}</button></div>
    ${n > 1 ? h`<div class="dkt">${c.slides.map((s, k) => h`<button data-k="${k}" data-act="slideto" data-id="${key}" data-i="${k}" ${k === i ? h`aria-current="true"` : ''} aria-label="Slide ${k + 1}">${slide(s, c.ratio)}<span class="num">${k + 1}</span></button>`)}</div>` : ''}${c.more ? h`<p class="mute small">${many(c.more, 'more slide')} not shown.</p>` : ''}</div>`
}
const runs1 = l => l.map(r => r.b || r.i || r.u ? h`<span style="${r.b ? 'font-weight:650;' : ''}${r.i ? 'font-style:italic;' : ''}${r.u ? 'text-decoration:underline' : ''}">${r.t}</span>` : h`${r.t}`)
const paper = c => h`<div class="pap1">${c.blocks.map(b => b.k === 'table' ? h`<div class="mdt"><table><tbody>${b.rows.map((r, i) => h`<tr>${r.map(x => i ? h`<td>${x.join('\n')}</td>` : h`<th>${x.join('\n')}</th>`)}</tr>`)}</tbody></table></div>` : b.k === 'pic' ? h`<img src="${b.src}" alt="">` : h`<p class="${b.k === 'h' ? `mdh h${Math.min(4, b.n)}` : b.k}" ${b.al ? h`style="text-align:${b.al}"` : ''}>${runs1(b.runs)}</p>`)}</div>`
const TXT = /\.txt$/i, MD = /\.(md|markdown)$/i, PAGE = /\.html?$/i
/** Text that is meant to be seen as something: a document, or a page. */
export const readable = p => TXT.test(p) || MD.test(p) || PAGE.test(p)
export const asCode = p => K1.src[p] ?? false
export const isPage = p => PAGE.test(p)
// On the public page a frame marked shut would pass by bridge.js, which brings the page. There the page's own rules, which
// always come with it, shut it in just the same.
const SHUT = document.querySelector('meta[name=program]') ? '' : h`sandbox="allow-scripts"`
/** A page as it was drawn, all of it at once; it runs shut in, see pages.py. `small` is the picture of it on a card. */
export function page1(url, key, wide, small) {
  const z = K1.size[key], fixed = wide || z?.fixed && [z.w, z.h], full = !small && K1.full[key]
  return h`<div class="pg1 ${fixed && !full ? 'fit1' : ''} ${full ? 'full1' : ''} ${z ? '' : 'wait1'}" data-k="pg${key}" style="${fixed ? `--w:${fixed[0]}px;--h:${small ? fixed[1] : Math.max(fixed[1], z?.h || 0)}px` : z ? `--h:${z.h}px` : ''}"><iframe ${SHUT} src="${url}" data-page="${key}" title="${small ? '' : 'Preview'}" ${small ? 'tabindex="-1" loading="lazy"' : ''}></iframe>${z || small ? '' : loader('Opening')}</div>`
}
addEventListener('message', e => {
  const l = e.data?.pageSize
  if (!Array.isArray(l) || !l.every(n => Number.isFinite(n) && n >= 0)) return
  const f = [...document.querySelectorAll('iframe[data-page]')].find(f => f.contentWindow === e.source)
  if (!f) return
  if (f.closest('.pv0:not(.auto,.fixed)') || f.classList.contains('next')) return
  const key = f.dataset.page, w = Math.min(6000, Math.round(l[0])), h = Math.min(20000, Math.max(200, Math.round(l[1]))), was = K1.size[key]
  K1.size[key] = { w: Math.max(w, was?.w || 0), h, fixed: was?.fixed || w > f.clientWidth + 24 }
  if (JSON.stringify(was) !== JSON.stringify(K1.size[key])) changed()
})
export function show1(c, key, path, src, url, t) {
  if (c.made === 'slides') return deck(c, key)
  if (c.made === 'paper') return paper(c)
  if (c.made === 'pdf') return h`<div class="pdf0">${loader('Opening')}<iframe class="pdf1" src="${src}#toolbar=0&navpanes=0&view=FitH" title="${path}"></iframe></div>`
  if (c.text != null && TXT.test(path)) return h`<div class="pap1 txt1">${c.text}</div>`
  if (c.text != null && MD.test(path)) return h`<div class="pap1 md">${md(c.text)}</div>`
  if (c.text != null && PAGE.test(path) && url) return page2(url, key, c.wide, SHUT, t)
  if (c.text != null && PAGE.test(path)) return h`<iframe class="pdf1" sandbox srcdoc="${c.text}" title="${path}"></iframe>`
  return ''
}
export const DECK = {
  slideto(e, d) { K1.at[d.id] = Math.max(0, +d.i); changed(); requestAnimationFrame(() => document.querySelector(`.dk1[data-deck="${CSS.escape(d.id)}"] .dkt [aria-current]`)?.scrollIntoView({ block: 'nearest', inline: 'nearest' })) },
  slidefull(e) { const b = (e.target.closest('.dk1') || document.querySelector('.dk1')); document.fullscreenElement ? document.exitFullscreen() : b?.requestFullscreen(); b?.focus() },
  zoom1(e, d) { K1.full[d.id] = !K1.full[d.id]; changed() },
  large1() { document.fullscreenElement ? document.exitFullscreen() : document.querySelector('.fcode :is(.pv0,.pg1,.mv1,.film1)')?.requestFullscreen().catch(() => {}) },
  srcview(e, d) { K1.src[d.path] = !asCode(d.path); changed() },
}
document.addEventListener('keydown', e => {
  const b = document.fullscreenElement?.closest?.('.dk1') || document.activeElement?.closest?.('.dk1')
  if (!b || !['ArrowLeft', 'ArrowRight', 'PageUp', 'PageDown', ' '].includes(e.key) || e.target.matches('input,textarea,select')) return
  e.preventDefault(); e.stopImmediatePropagation()
  const i = K1.at[b.dataset.deck] ?? 0, to = i + (['ArrowLeft', 'PageUp'].includes(e.key) ? -1 : 1)
  if (to >= 0 && to < +b.dataset.n) DECK.slideto(null, { id: b.dataset.deck, i: to })
}, true)
