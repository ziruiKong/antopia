// A conversation held earlier, drawn like any other: your words, what it did, its answer. The same turns
// stand on the old session's own page and above whatever goes on from it, so going on never leaves them.
import { clock, dur, get, h, icon, many, md, now, unfold, waits } from './core.js?v=06a6512a7f'
import { S, changed, mark, midnight, plat } from './store.js?v=4742d021c3'
import { ownWords, step, steps } from './run.js?v=582a2db0eb'
import { inner } from './talk.js?v=d85f5a7915'
import { oldOne } from './files.js?v=a6188e0996'
import { linked, shelf, webPics } from './made.js?v=95f76b5ada'
import './shows.js?v=7dfd6e98bd'

export const B1 = {}
const whenDay = t => t >= midnight() ? 'Today' : new Date(t * 1000).toLocaleDateString('en-GB', { day: 'numeric', month: 'long' })
const key1 = (id, until) => id + '|' + (until || '')
const url = (id, x) => 'session?id=' + encodeURIComponent(id) + x
export const had = (id, until) => !!B1[key1(id, until)]?.l
async function load(id, until, end) {
  const k = key1(id, until), b = B1[k] ||= { spans: {} }
  if (b.busy) return
  b.busy = true
  try {
    const r = await get(url(id, `&talk=1${until ? '&until=' + until : ''}${end != null ? '&end=' + end : ''}`))
    b.l = end != null ? [...r.turns, ...b.l] : r.turns
    b.left = r.left; b.cut = r.cut; b.t = now(); b.error = ''
    if (r.part && !b.part) { b.part = true; whole(id, until) }
  } catch (e) { b.error = e.message }
  b.busy = false
}
/** A long one shows its last turns at once. Then all of it is read, and what you opened stays open and in its place. */
async function whole(id, until) {
  const b = B1[key1(id, until)]
  try {
    const r = await get(url(id, `&talk=1&whole=1${until ? '&until=' + until : ''}`)), end = b.l.at(-1), same = r.turns.find(g => g.t0 === end?.t0), spans = {}
    if (same) for (const g of b.l) {
      const n = g.n + same.n - end.n, was = 'bt' + id + g.n
      if (b.spans[g.n]) spans[n] = b.spans[g.n]
      if (S.wide[was] != null) { S.wide['bt' + id + n] = S.wide[was]; if (n !== g.n) delete S.wide[was] }
    }
    for (const k in b) if (/^w\d/.test(k)) delete b[k]
    Object.assign(b, { l: r.turns, left: r.left, cut: r.cut, spans, t: now(), part: false })
  } catch { b.part = false; b.cut = true }
  const m = document.getElementById('main'), low = m && m.scrollHeight - m.scrollTop
  changed()
  if (m) requestAnimationFrame(() => requestAnimationFrame(() => { m.scrollTop = m.scrollHeight - low }))
}
/** Read it again when you come back to it: it may have gone on elsewhere. */
export async function readOn(id) { const b = B1[key1(id)]; if (!b || b.error || now() - b.t > 20 && b.l?.length <= 12) { await load(id); changed() } }

/** One that is at work is read again every few seconds while you look at it; only its newest turns change. */
let eye = 0
export function follow(id) {
  if (eye) return
  eye = setTimeout(async () => {
    const b = B1[key1(id)], here = () => decodeURIComponent(location.hash).endsWith('/' + id)
    if (here() && !document.hidden && b?.l && !b.busy && !b.part) try {
      const r = await get(url(id, '&talk=1')), part = r.part ? '&part=1' : '', m = document.getElementById('main'), low = m && m.scrollHeight - m.scrollTop - m.clientHeight < 90, was = JSON.stringify(b.l.at(-1))
      for (const g of r.turns) { const i = b.l.findIndex(x => x.t0 === g.t0); if (i < 0) { if (g.t0 > (b.l.at(-1)?.t0 || 0)) b.l.push({ ...g, n: (b.l.at(-1)?.n ?? -1) + 1 }) } else b.l[i] = { ...g, n: b.l[i].n } }
      const end = b.l.at(-1), from = r.turns.at(-1); b.t = now(); b.live = true
      if (from && end?.t0 === from.t0 && (S.wide['bt' + id + end.n] ?? true) && (!b.spans[end.n] || was !== JSON.stringify(end))) b.spans[end.n] = (await get(url(id, '&turn=' + from.n + part))).spans
      if (here() && was !== JSON.stringify(b.l.at(-1))) { changed(); if (low) requestAnimationFrame(() => requestAnimationFrame(() => { m.scrollTop = m.scrollHeight })) }
    } catch { }
    eye = 0; if (here()) changed()
  }, 2500)
}

/** What you wrote. Something long that you pasted is folded, with a way to see all of it. */
export function mine1(key, text, draw = x => x) {
  const long = text.length > 1400 || text.split('\n').length > 16, all = S.wide[key]
  return h`<div class="prose ${long && !all ? 'lng1' : ''}">${draw(text)}</div>${long ? h`${unfold(key, all)}` : ''}`
}
const files1 = (id, g) => { const t = oldOne(id), l = linked(t, g.said), a = (g.art || []).map(p => ({ path: 'earlier:/' + p.replace(/\\/g, '/') })), all = [...a, ...l.filter(x => !a.some(y => y.path.toLowerCase() === x.path.toLowerCase()))]; return all.length ? shelf(t, all, 24, 'b' + g.n) : '' }
const only = g => g.art?.length ? ownWords(g.said).split('\n').filter(x => !g.art.includes(x.trim())).join('\n') : ownWords(g.said)
function turn1(id, b, g) {
  const key = 'bt' + id + g.n, live = b.live && g === b.l.at(-1), open = S.wide[key] ?? live, l = b.spans[g.n], final = l?.findLast(s => s.kind === 'model' && s.lane === 'main' && ownWords(s.text))
  if (open && !l && !b['w' + g.n]) { b['w' + g.n] = true; const part = !!b.part; get(url(id, '&turn=' + g.n + (part ? '&part=1' : ''))).then(r => { if (part === !!b.part) b.spans[g.n] = r.spans; changed() }).catch(() => { b.spans[g.n] = [] }) }
  const t = { id: 'b' + id, state: 'merged', changed: [], pending: [] }
  return h`${g.auto ? '' : h`<div class="mine" data-k="bm${g.n}"><div class="me">${mine1('bl' + id + g.n, g.ask?.replace(/\\$/gm, '') || (g.pics ? '' : 'No words'))}${g.pics ? h`<p class="pic2 row small mute">${icon('image')}${many(g.pics, 'picture')}</p>` : ''}</div></div>`}
    ${g.tools ? h`<section class="rub tn1 ${open ? 'opn1' : ''}" data-k="${key}"><button class="tn2" data-act="wide" data-id="${key}" data-was="${live ? 1 : ''}" aria-expanded="${open}"><b>${live && !g.said ? 'Working' : 'Worked'}</b><span class="num">${dur(g.secs)}</span><span class="num tn5">${many(g.tools, 'action')}</span>${icon('down')}</button>
      <div class="foldy" ${open ? 'data-open' : ''}><div>${!open ? '' : l ? h`<ol>${steps(t, l.filter(s => s !== final), l, false).map(x => step(t, x, inner))}</ol>` : h`<div class="hush"><i></i><i></i><i></i></div>`}</div></div></section>` : ''}
    ${g.said ? h`${webPics('old:' + id, g.sid, g.said, g.ask)}<div class="saidit" data-k="bs${g.n}"><div class="it-says md">${md(only(g), { id: 'old:' + id, span: g.sid })}</div></div>` : ''}${g.said || g.art?.length ? files1(id, g) : ''}`
}
/** Its turns, the last ones first to load and the earlier ones on request. */
export function earlier(id, until) {
  const b = B1[key1(id, until)]
  if (!b) { queueMicrotask(async () => { await load(id, until); changed() }) }
  if (b?.error) return h`<p class="hnd1" data-k="bx"><span>The earlier conversation can't be read. ${b.error}</span></p>`
  if (!b?.l) return waits()
  let d = ''
  return h`${b.part ? h`<button class="cap1 frm1" data-k="bmore" disabled><i class="spin"></i>Earlier turns</button>` : b.left ? h`<button class="cap1 frm1" data-k="bmore" data-act="earlier1" data-id="${id}" data-until="${until || ''}" ${b.busy ? 'disabled' : ''}>${b.busy ? h`<i class="spin"></i>` : icon('up')}${many(b.left, 'earlier turn')}</button>` : b.cut ? h`<p class="hnd1" data-k="bcut"><span>This one is very long, so only its end is read</span></p>` : ''}${b.l.map(g => {
    const w = whenDay(g.t0), new_ = w !== d; d = w
    return h`${new_ ? h`<div class="hnd1 jn1" data-k="bd${g.n}"><span>${w}</span></div>` : ''}${turn1(id, b, g)}`
  })}`
}
/** Where the old part ends and the new one begins. */
export const joint = (t, by = t.goes_on.id.startsWith('codex/') ? 'codex' : 'claude') => h`<div class="hnd1 jn1" data-k="bj">${by === t.engine ? h`<span>${icon('undo')}Continued ${clock(t.created)}</span>` : h`<span>Handed over ${clock(t.created)}</span>${[by, t.engine].map((x, i) => h`${i ? icon('right') : ''}<span class="hnd2">${mark(x)}${plat({ engine: x }).name}</span>`)}`}${t.moved ? h`<span>in a new project, <b>${t.repo_name}</b></span>` : ''}</div>`

export const BEFORE = {
  async earlier1(e, d) {
    const b = B1[key1(d.id, d.until)], m = document.getElementById('main'), low = m.scrollHeight - m.scrollTop
    const go = load(d.id, d.until, b.left); changed(); await go; changed()
    // What you were reading stays where it was.
    requestAnimationFrame(() => requestAnimationFrame(() => { m.scrollTop = m.scrollHeight - low }))
  },
}
