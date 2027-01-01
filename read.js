// A note read by its structure: every part under its own heading with what it says first, and what an agent makes of it
// (what kind of part it is, in one line). And the same note as a map that opens and folds.
import { h, icon, post, toast } from './core.js?v=d3e30099f3'
import { changed } from './store.js?v=7a4e8536ff'
import { V, NOTE, split } from './vault.js?v=a7da295bd3'

const HUE = ['#257de0', '#f47230', '#00b894', '#6a4ce2', '#ee7fac', '#c98a00', '#008a17', '#ec4647']
const $ = id => document.getElementById(id)
const KIND = { question: ['Question', '#6a4ce2'], background: ['Background', '#8b8a85'], claim: ['Claim', '#f47230'], method: ['Method', '#257de0'], finding: ['Finding', '#00b894'], example: ['Example', '#c98a00'], doubt: ['Open', '#ec4647'], next: ['Next', '#ee7fac'] }
const R = { p: '', of: '', d: null, busy: false, shut: new Set() }
const plain = s => s.replace(/!\[\[[^\]]*\]\]|!\[[^\]]*\]\([^)]*\)/g, '').replace(/\[\[([^\]|]*\|)?([^\]]*)\]\]/g, '$2').replace(/\[([^\]]*)\]\([^)]*\)/g, '$1').replace(/^\s*(?:#{1,6}|[-*+]|\d+[.)]|>)\s+/, '').replace(/\[[ xX]\]\s/, '').replace(/[*_`=~]+/g, '').trim()
/** The note as a tree of its headings. What stands before the first one belongs to the note itself. */
export function parts(text) {
  const out = [{ d: 0, w: '', l: [] }]
  for (const p of split(text)) { if (p.front || p.void) continue; const m = /^\s{0,3}(#{1,6})\s+(.*?)\s*#*$/.exec(p.s.split('\n')[0]); if (m) out.push({ d: m[1].length, w: plain(m[2]), l: [] }); else out.at(-1).l.push(p.s) }
  const top = Math.min(...out.slice(1).map(x => x.d)); if (out[1]?.d === top && out.filter(x => x.d === top).length === 1 && out.length > 2 && !out[0].l.length && out[1].w.toLowerCase() === NOTE.title(V.at).toLowerCase()) { out.shift(); out[0].w = ''; out[0].d = 0 }
  return out.filter(x => x.w || x.l.length)
}
const count = s => (s.match(/[\u3400-\u9fff]|[^\W\d_]+/g) || []).length
async function known(ask) {
  const p = V.at; if (ask) { R.busy = true; changed() }
  try { const d = await post('vault', { do: 'structure', ask, parts: parts(NOTE.now()).map(x => ({ w: x.w, text: x.l.join('\n\n') })) }); if (p === V.at) { R.d = d.parts ? d : null } } catch (e) { if (ask) toast(e.message, true) }
  R.busy = false; changed()
}
export function readPage() {
  const text = NOTE.now(), l = parts(text), n = V.d.notes.find(x => x.p === V.at)
  if (V.wait) return h`<div class="rd" data-k="rd0"></div>`
  if (R.p !== V.at || R.of !== n?.t + '') { if (R.p !== V.at) R.d = null; R.p = V.at; R.of = n?.t + ''; known() }
  const words = count(text), min = Math.max(1, Math.round(words / (/[\u3400-\u9fff]/.test(text) ? 400 : 230))), low = Math.min(...l.filter(x => x.w).map(x => x.d), 9), terms = R.d?.terms || []
  const nums = [], c = []; for (const x of l) { if (!x.w) { nums.push(''); continue } const d = x.d - low; c.length = d + 1; for (let i = 0; i <= d; i++) c[i] ||= 0; c[d]++; nums.push(c.join('.')) }
  const todo = (text.match(/^\s*[-*+]\s+\[ \]\s+.+$/gm) || []).map(plain)
  return h`<article class="rd" data-k="rd${V.at}"><header><h1>${NOTE.title(V.at)}</h1><button class="btn quiet" data-act="rdask" ${R.busy ? 'disabled' : ''}>${R.busy ? h`<i class="spin"></i>` : icon('parts')}${R.d ? 'Again' : 'What each part says'}</button><p><span class="num">${min} min</span><span class="num">${words.toLocaleString('en')} words</span><span class="num">${l.filter(x => x.w).length} parts</span></p></header>
    ${R.d?.gist ? h`<p class="rd-g" data-k="gist">${R.d.gist}</p>` : ''}
    ${terms.length || todo.length || R.d?.open?.length ? h`<div class="rd-k" data-k="keys">${terms.length ? h`<dl>${terms.map(t => h`<div><dt>${t.term}</dt><dd>${t.meaning}</dd></div>`)}</dl>` : ''}${R.d?.open?.length || todo.length ? h`<ul>${[...R.d?.open || [], ...todo].slice(0, 8).map(t => h`<li>${t}</li>`)}</ul>` : ''}</div>` : ''}
    ${l.map((x, i) => { const a = R.d?.parts.find(y => y.i === i), k = KIND[a?.kind], fold = R.shut.has(V.at + i); return h`<section data-k="s${i}" class="${fold ? 'shut' : ''} ${x.d - low > 0 && x.w ? 'low' : ''}"><button class="rd-l" data-act="rdfold" data-i="${i}" aria-expanded="${!fold}"><span class="num">${nums[i]}</span><b>${x.w || 'Beginning'}</b>${k ? h`<small><i style="background:${k[1]}"></i>${k[0]}</small>` : ''}</button><div class="rd-b">${a?.line ? h`<p class="rd-s">${a.line}</p>` : ''}${fold ? '' : h`<div class="md">${x.l.map(s => h`<div class="vpart">${NOTE.drawn(s)}</div>`)}</div>`}</div></section>` })}
  </article>`
}

// ---- the map
const M = { p: '', shut: new Set(), x: 0, y: 0, k: 1, sign: '' }
function treeOf(text) {
  const root = { w: NOTE.title(V.at), kids: [] }, way = [[0, root]]; let n = 0
  for (const x of parts(text)) {
    while (way.length > 1 && way.at(-1)[0] >= x.d) way.pop()
    let me = way.at(-1)[1]; if (x.w) { me.kids.push(me = { w: x.w, kids: [], id: ++n }); way.push([x.d, me]) }
    for (const s of x.l) { if (/^\s*(```|~~~|\||\$\$)/.test(s)) continue; const in1 = [[-1, me]]; for (const l of s.split('\n')) { const m = /^(\s*)(?:[-*+]|\d+[.)])\s+(.+)$/.exec(l); if (!m || n > 260) continue; const d = m[1].replace(/\t/g, '    ').length; while (in1.length > 1 && in1.at(-1)[0] >= d) in1.pop(); const k = { w: plain(m[2]), kids: [], id: ++n }; if (!k.w) continue; in1.at(-1)[1].kids.push(k); in1.push([d, k]) } }
    const s = x.l[0] || ''; if (!me.kids.length && s && !/^\s*(```|~~~|\||\$\$)/.test(s)) { const f = plain(s).split(/(?<=[.!?])\s|(?<=[。！？])/)[0]; if (f) me.kids.push({ w: f, kids: [], id: ++n }) }
  }
  return root
}
export const treePage = () => h`<div class="mm0" data-k="mm${V.at}"><svg id="mmap" data-own role="img" aria-label="${NOTE.title(V.at)} as a map"></svg><button class="tool" data-act="mmfit" aria-label="All of it" title="All of it">${icon('full')}</button></div>`
const pen = document.createElement('canvas').getContext('2d'), esc = s => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c])
/** Words in rows no wider than a hand. */
function rows(w, max) { const out = ['']; for (const x of w.match(/[\u3000-\u9fff\uff00-\uffef]|[^\s\u3000-\u9fff\uff00-\uffef]+\s*/g) || [w]) { if (out.at(-1) && pen.measureText((out.at(-1) + x).trimEnd()).width > max) out.push(''); out[out.length - 1] += x } if (out.length > 3) { out.length = 3; out[2] = out[2].trimEnd() + '…' } return out.map(x => x.trim()) }
export function drawTree() {
  const svg = $('mmap'); if (!svg || V.wait) return
  const text = NOTE.now(), sign = V.at + text.length + [...M.shut].join() + (V.d.notes.find(n => n.p === V.at)?.t || ''); if (svg._s === sign) return; const first = !svg._s || M.p !== V.at; svg._s = sign; M.p = V.at
  const root = treeOf(text), font = getComputedStyle(svg).fontFamily; let y = 0, out = '', lines = '', W = 0
  const place = (n, d, x) => {
    n.fs = d === 0 ? 18 : d === 1 ? 15 : 14; pen.font = `${d < 2 ? 600 : 450} ${n.fs}px ${font}`; n.r = rows(n.w, d === 0 ? 240 : 270); n.width = Math.max(...n.r.map(r => pen.measureText(r).width)); n.h = n.r.length * (n.fs + 6); n.x = x; n.d = d
    const kids = M.shut.has(V.at + n.id) ? [] : n.kids, next = x + n.width + (d === 0 ? 76 : 58)
    if (!kids.length) { n.y = y + n.h / 2; y += n.h + (d < 2 ? 18 : 10) } else { const y0 = y; kids.forEach((k, i) => { k.hue = d === 0 ? HUE[i % HUE.length] : n.hue; place(k, d + 1, next) }); n.y = (kids[0].y + kids.at(-1).y) / 2; if (n.h > y - y0) y = y0 + n.h + 12 }
    W = Math.max(W, x + n.width)
    const a = n.x + n.width + (d === 0 ? 14 : 8)
    for (const k of kids) { const b = k.x - 8, m = (a + b) / 2; lines += `<path stroke="${k.hue}" stroke-width="${d === 0 ? 2.4 : 1.6}" d="M${a} ${n.y}C${m} ${n.y} ${m} ${k.y} ${b} ${k.y}"/>` }
    const t = n.r.map((r, i) => `<text x="${n.x}" y="${n.y - n.h / 2 + (i + .5) * (n.fs + 6) + n.fs * .36}" font-size="${n.fs}" ${d < 2 ? 'font-weight="600"' : ''}>${esc(r)}</text>`).join('')
    out += `<g ${n.kids.length && d ? `data-f="${n.id}" tabindex="0" role="button" aria-expanded="${!!kids.length}"` : ''}>${d === 0 ? `<rect x="${n.x - 14}" y="${n.y - n.h / 2 - 9}" width="${n.width + 28}" height="${n.h + 18}" rx="10"/>` : ''}${t}${n.kids.length && d ? `<circle cx="${a + 1}" cy="${n.y}" r="${kids.length ? 3.5 : 8}" fill="${kids.length ? '#fff' : n.hue}" stroke="${n.hue}"/>${kids.length ? '' : `<text class="c" x="${a + 1}" y="${n.y + 3.6}">${n.kids.length}</text>`}` : ''}</g>`
  }
  place(root, 0, 14); svg._w = W + 30; svg._h = y
  svg.innerHTML = `<g class="mm1 ${first ? 'go' : ''}"><g class="ml">${lines}</g>${out}</g>`
  if (first) fit(svg); else at(svg)
  if (svg._on) return; svg._on = true
  new ResizeObserver(() => M.free ? at(svg) : fit(svg)).observe(svg)
  const fold = e => { const g = e.target.closest('[data-f]'); if (!g) return; const k = V.at + g.dataset.f; M.shut.has(k) ? M.shut.delete(k) : M.shut.add(k); drawTree() }
  svg.addEventListener('wheel', e => { e.preventDefault(); M.free = true; const r = svg.getBoundingClientRect(); if (e.ctrlKey || !e.shiftKey && Math.abs(e.deltaY) >= 40) { const k = Math.max(.2, Math.min(2.5, M.k * Math.exp(-e.deltaY / 700))), px = e.clientX - r.left, py = e.clientY - r.top; M.x = px - (px - M.x) * k / M.k; M.y = py - (py - M.y) * k / M.k; M.k = k } else { M.x -= e.deltaX || e.deltaY; M.y -= e.shiftKey ? 0 : e.deltaY } at(svg) }, { passive: false })
  let from = null; svg.onpointerdown = e => { from = [e.clientX, e.clientY, M.x, M.y, 0] }; svg.onpointermove = e => { if (!from || !e.buttons) return; const dx = e.clientX - from[0], dy = e.clientY - from[1]; if (!from[4] && Math.hypot(dx, dy) < 4) return; if (!from[4]) svg.setPointerCapture(e.pointerId); from[4] = 1; M.free = true; M.x = from[2] + dx; M.y = from[3] + dy; at(svg) }
  svg.onpointerup = e => { const moved = from?.[4]; from = null; if (!moved) fold(e) }; svg.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); fold(e) } }
}
const at = svg => svg.firstChild?.setAttribute('transform', `translate(${M.x} ${M.y}) scale(${M.k})`)
function fit(svg) { const w = svg.clientWidth, H = svg.clientHeight; if (!w || !svg._w) return; M.free = false; M.k = Math.max(.35, Math.min(1.15, (w - 48) / svg._w, (H - 48) / svg._h)); M.x = Math.max(24, (w - svg._w * M.k) / 2); M.y = Math.max(24, (H - svg._h * M.k) / 2); at(svg) }
export const READACT = {
  rdask: () => known(true),
  rdfold(e, d) { const k = V.at + d.i; R.shut.has(k) ? R.shut.delete(k) : R.shut.add(k); changed() },
  mmfit() { const s = $('mmap'); if (s) fit(s) },
}
