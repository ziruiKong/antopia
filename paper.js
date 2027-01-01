// Reading a paper closely: its pages, marks in four colours, and beside them each mark with its translation, an agent's remark and your own.
import { get, h, icon, post, toast } from './core.js?v=d3e30099f3'
import { changed, taps } from './store.js?v=62200dc351'
import { MINDACT } from './mind.js?v=00aa23cd2d'

export const P = { key: '', d: null, lines: {}, sel: null, busy: '', at: '', off: new Set(), zoom: 1 }
const C = { yellow: ['#e3b11d', 'Claim'], blue: ['#4a7fe0', 'Method'], green: ['#31a06d', 'Finding'], red: ['#dc5a4a', 'Doubt'] }
const enc = encodeURIComponent, id = m => m.page + '|' + m.text, box = () => document.getElementById('ppages')
const ask = b => post('library', { do: 'read', key: P.key, ...b })
async function open(key) {
  Object.assign(P, { key, d: null, lines: {}, sel: null, busy: '', at: '', why: '' })
  try { const d = await get('library?read=' + enc(key)); if (P.key === key) P.d = d } catch (e) { if (P.key === key) P.why = e.message }
  changed()
}
/** The pages when they can be drawn here; nothing when the browser's own viewer has to do. */
export function pages(key) {
  if (P.key !== key) open(key)
  if (P.why || P.d && !P.d.drawn) return null
  return h`<div class="pp" id="ppages" data-own data-k="pp${key}" data-key="${key}" tabindex="0" aria-label="The pages"></div>
    ${P.sel ? h`<div class="pp-t" data-k="ppt" style="left:${P.sel.x}px;top:${P.sel.y}px" role="toolbar" aria-label="Mark it">${Object.entries(C).map(([c, [v, w]]) => h`<button data-act="ppmark" data-v="${c}" title="${w}" aria-label="Mark as ${w}"><i style="background:${v}"></i></button>`)}<button data-act="ppmark" data-v="yellow" data-ex="1" title="Mark and translate" aria-label="Mark and translate">${icon('globe')}</button><button data-act="ppask" title="Ask AI about it" aria-label="Ask AI about it">${icon('chat')}</button><button data-act="ppcopy" title="Copy" aria-label="Copy">${icon('copy')}</button></div>` : ''}`
}
/** What was marked, in the order of the paper. */
export function marked() {
  const l = P.d?.marks || []
  if (!P.d?.drawn) return ''
  const some = l.filter(m => !P.off.has(m.color)), bare = l.filter(m => !m.zh).length
  return h`<section class="pp-m" data-k="ppm"><header>${l.length ? Object.entries(C).map(([c, [v, w]]) => { const n = l.filter(m => m.color === c).length; return n ? h`<button data-act="ppoff" data-v="${c}" data-k="${c}" aria-pressed="${!P.off.has(c)}" title="${w}"><i style="background:${v}"></i><span class="num">${n}</span></button>` : '' }) : ''}
      <span class="li-g">${bare ? h`<button class="tool li-w" data-act="ppall" ${P.busy ? 'disabled' : ''}>${P.busy === 'explain' ? h`<i class="spin"></i>` : ''}Translate</button>` : ''}<button class="tool li-w" data-act="ppclose" ${P.busy ? 'disabled' : ''} title="An agent reads all of it and marks what carries it">${P.busy === 'closely' ? h`<i class="spin"></i>` : ''}Read closely</button></span></header>
    ${some.map(m => h`<article data-act="ppgo" data-v="${id(m)}" data-k="${id(m)}" class="${P.at === id(m) ? 'on' : ''}" style="--c:${C[m.color][0]}"><blockquote>${m.text}</blockquote>${m.zh ? h`<p>${m.zh}</p>` : ''}${m.ai ? h`<p class="pp-ai">${m.ai}</p>` : ''}
      <footer><textarea rows="1" data-in="ppnote" data-v="${id(m)}" placeholder="Your note" aria-label="Your note" data-now="${m.note}"></textarea><small class="num">${m.page}</small><button class="tool" data-act="ppdrop" data-v="${id(m)}" aria-label="Take the mark away" title="Take the mark away">${icon('trash')}</button></footer></article>`)}</section>`
}

// ---- the pages themselves are drawn by hand: hundreds of lines that must not be compared at every change
const near = new IntersectionObserver(l => { for (const e of l) if (e.isIntersecting) { near.unobserve(e.target); fill(e.target) } }, { rootMargin: '900px 0px' })
async function fill(pg) {
  const n = +pg.dataset.n, im = new Image(); im.alt = 'Page ' + n; im.draggable = false; im.onload = () => pg.classList.add('there'); im.onerror = () => { if (pg.isConnected && !im._again) { im._again = 1; setTimeout(() => im.src = src + '&again=1', 1500) } }
  const path = `/api/library?read=${enc(P.key)}&page=${n}`, src = globalThis.tourAsset?.(path) || path; im.src = src; pg.prepend(im)
  const key = P.key; let l; try { l = (await get(`library?read=${enc(key)}&words=${n}`)).lines } catch { return }
  if (P.key !== key) return
  P.lines[n] = l; const t = pg.querySelector('.pp-w'), g = document.createElement('canvas').getContext('2d'); g.font = '100px Georgia,serif'
  t.append(...l.map(([x, y, w, hh, s], i) => { const e = document.createElement('span'); e.textContent = s; e.dataset.i = i; const [pw, ph] = P.d.sizes[n - 1], fit = w * pw / (g.measureText(s).width / 100 * hh * ph * .85 || 1); e.style.cssText = `left:${x * 100}%;top:${y * 100}%;font-size:${hh * ph / pw * 85}cqw;line-height:${hh * ph / pw * 100}cqw;transform:scaleX(${fit.toFixed(4)})`; return e }))
}
export function drawPaper() {
  const b = box(); if (!b || !P.d || b.dataset.key !== P.key) return
  if (!b._on) {
    b._on = true; b.style.setProperty('--z', P.zoom)
    b.append(...P.d.sizes.map(([w, hh], i) => { const e = document.createElement('div'); e.className = 'pp-p'; e.dataset.n = i + 1; e.style.aspectRatio = w + '/' + hh; e.innerHTML = '<div class="pp-h"></div><div class="pp-w"></div>'; near.observe(e); return e }))
    b.addEventListener('pointerup', () => setTimeout(chosen)); b.addEventListener('pointerdown', () => { if (P.sel) { P.sel = null; changed() } })
    b.addEventListener('scroll', () => { if (P.sel) { P.sel = null; changed() } }, { passive: true })
    b.addEventListener('wheel', e => { if (!e.ctrlKey) return; e.preventDefault(); const f = b.scrollTop / b.scrollHeight; P.zoom = Math.max(.5, Math.min(2.5, P.zoom * (e.deltaY < 0 ? 1.1 : .91))); b.style.setProperty('--z', P.zoom); b.scrollTop = f * b.scrollHeight }, { passive: false })
  }
  b.classList.toggle('scan', P.busy === 'closely')
  const sign = JSON.stringify([P.d.marks.map(m => [id(m), m.color, m.at]), P.at, [...P.off]])
  if (b._marks !== sign) {
    b._marks = sign
    for (const pg of b.children) {
      const l = P.d.marks.filter(m => m.page === +pg.dataset.n && !P.off.has(m.color))
      pg.firstChild.closest('.pp-p').querySelector('.pp-h').replaceChildren(...l.flatMap(m => m.at.map(([x, y, w, hh]) => { const e = document.createElement('i'); e.className = P.at === id(m) ? 'on' : ''; e.style.cssText = `left:${x * 100}%;top:${(y - hh * .06) * 100}%;width:${w * 100}%;height:${hh * 112}%;--c:${C[m.color][0]}`; return e })))
    }
  }
  for (const e of document.querySelectorAll('.pp-m textarea')) { if (document.activeElement !== e && e._now !== e.dataset.now) e.value = e._now = e.dataset.now; e.style.height = 'auto'; e.style.height = e.scrollHeight + 'px' }
}
/** What was drawn over, or which mark was pressed. */
function chosen() {
  const s = getSelection(), b = box(); if (!b || !s.rangeCount) return
  const r = s.getRangeAt(0), pg = (r.startContainer.nodeType === 3 ? r.startContainer.parentNode : r.startContainer).closest?.('.pp-p')
  if (s.isCollapsed || !pg) { const e = event_; if (!e) return; const p = e.target.closest?.('.pp-p'); if (!p) return; const q = p.getBoundingClientRect(), x = (e.clientX - q.x) / q.width, y = (e.clientY - q.y) / q.height, m = P.d.marks.find(m => m.page === +p.dataset.n && m.at.some(a => x >= a[0] && x <= a[0] + a[2] && y >= a[1] && y <= a[1] + a[3])); if (m) { P.at = id(m); changed(); setTimeout(() => document.querySelector('.pp-m article.on')?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }), 60) } return }
  let text = ''
  for (const e of pg.querySelectorAll('.pp-w span')) { if (!r.intersectsNode(e.firstChild)) continue; const t = e.textContent, a = r.startContainer === e.firstChild ? r.startOffset : 0, z = r.endContainer === e.firstChild ? r.endOffset : t.length, part = t.slice(a, z); if (!part) continue; text = !text ? part : /[a-z]-$/.test(text) && /^[a-z]/.test(part) ? text.slice(0, -1) + part : /[\u3400-\u9fff]$/.test(text) && /^[\u3400-\u9fff]/.test(part) ? text + part : text + ' ' + part }
  text = text.replace(/\s+/g, ' ').trim(); if (text.length < 2) return
  const l = r.getClientRects(), q = l[l.length - 1], o = b.parentNode.getBoundingClientRect(); P.sel = { page: +pg.dataset.n, text, x: Math.max(100, Math.min(o.width - 100, q.right - o.x - q.width / 2)), y: Math.min(o.height - 50, q.bottom - o.y + 8) }; changed()
}
let event_ = null
document.addEventListener('pointerup', e => { event_ = e.target.closest?.('.pp') ? e : null }, true)

async function doing(b, busy) {
  const key = P.key; if (busy) { P.busy = busy; changed() }
  try { const d = await ask(b); if (P.key === key) P.d = d; return d } catch (e) { toast(e.message, true) } finally { if (P.key === key) { if (busy) P.busy = ''; changed() } }
}
const at = v => { const i = v.indexOf('|'); return { page: +v.slice(0, i), text: v.slice(i + 1) } }
const later = {}
export const PAPERACT = {
  ppask() { const t = P.sel?.text; P.sel = null; MINDACT.miabout(null, { v: t }) },
  async ppmark(e, d) { const s = P.sel; if (!s) return; P.sel = null; getSelection().removeAllRanges(); P.at = s.page + '|' + s.text; await doing({ how: 'mark', color: d.v, ...s, explain: !!d.ex }, d.ex ? 'explain' : ''); if (document.querySelector('.li-read [data-lipick=status]')?.value === 'to read') post('library', { do: 'status', keys: [P.key], status: 'reading' }).catch(() => { }); setTimeout(() => document.querySelector('.pp-m article.on')?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }), 60) },
  ppcopy() { navigator.clipboard.writeText(P.sel?.text || '').then(() => toast('Copied')).catch(() => toast('Your browser did not allow copying', true)); P.sel = null; changed() },
  ppgo(e, d) { if (e?.target.closest?.('textarea')) return; P.at = d.v; changed(); const m = P.d.marks.find(m => id(m) === d.v), b = box(), pg = b?.children[m?.page - 1]; if (pg) b.scrollTo({ top: pg.offsetTop + (m.at[0]?.[1] || 0) * pg.offsetHeight - b.clientHeight * .33, behavior: 'smooth' }) },
  ppdrop: (e, d) => { const m = P.d.marks.find(m => id(m) === d.v); return doing({ how: 'drop', ...at(d.v) }).then(r => r && m && toast('Mark taken away', false, ['Undo', () => doing({ how: 'mark', color: m.color, ...at(d.v) }).then(() => doing({ how: 'set', ...at(d.v), note: m.note, zh: m.zh, ai: m.ai }))])) },
  ppoff(e, d) { P.off.has(d.v) ? P.off.delete(d.v) : P.off.add(d.v); changed() },
  ppall: () => doing({ how: 'explain' }, 'explain'),
  async ppclose() { const r = await doing({ how: 'closely' }, 'closely'); if (r?.lost) toast(`${r.lost} left out: not word for word in the paper`) },
}
export const PAPERIN = { ppnote(v, d) { const key = P.key; clearTimeout(later[d.v]); later[d.v] = setTimeout(async () => { if (P.key === key) { try { await ask({ how: 'set', ...at(d.v), note: v }); const m = P.d.marks.find(m => id(m) === d.v); if (m) m.note = v } catch (e) { toast(e.message, true) } } }, 700) } }
// An AI changed something in this paper: the page follows at once.
taps.add(async m => { if (m.type !== 'mind' || !P.key || !P.d) return; const n = m.mind.log.reduce((n, x) => n + x.steps.length, 0) + (m.mind.busy ? 0 : .5); if (P.seen === n) return; P.seen = n; const key = P.key; try { const d = await get('library?read=' + enc(key)); if (P.key === key) { P.d = d; changed() } } catch { } })
