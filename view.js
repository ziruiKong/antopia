// What the agents of one colony did, and when.
// Every dot is something on record. Nothing here is made up to fill the picture.
import { clock, get, h, icon, many, money, now } from './core.js?v=a99a9d8ceb'
import { S, changed, mark, median, midnight, mine } from './store.js?v=a99a9d8ceb'
import { dots, round } from './dots.js?v=a99a9d8ceb'
import { id } from './score.js?v=a99a9d8ceb'
import { actions } from './log.js?v=a99a9d8ceb'

export const O1 = { span: 'all', from: 0, to: 0, pick: 'steps', by: 'line', data: null, at: 0, w: 900, hit: null, open: false, a: 0, b: 0, month: 0 }
const SPANS = [['all', 'Since the start', 0], ['hour', 'Last hour', 3600], ['day', 'Last 24 hours', 86400], ['week', 'Last 7 days', 7 * 86400], ['month', 'Last 30 days', 30 * 86400]]
const UNITS = [5, 10, 15, 30, 60, 120, 300, 600, 900, 1800, 3600, 7200, 10800, 21600, 43200, 86400, 2 * 86400, 7 * 86400]
const DAY = 86400, PAD = 40, DOWN = 46, TOP = 34
/** The chart has the page to itself, so it is as high as the window allows. */
const high = () => Math.round(Math.max(180, Math.min(520, innerHeight - 410)))
const began = () => Math.min(now() - 240, ...mine().map(t => t.phases[0]?.[0] || t.created))
const midday = t => { const d = new Date(t * 1000); return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime() / 1000 }
const plus = (t, n) => { const d = new Date(t * 1000); return new Date(d.getFullYear(), d.getMonth(), d.getDate() + n).getTime() / 1000 }
const date = (t, y) => new Date(t * 1000).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', ...y ? { year: 'numeric' } : {} })
const span = () => O1.span === 'own' ? [O1.from, Math.min(plus(O1.to, 1), Math.max(now(), O1.from + DAY))] : O1.span === 'all' ? [began(), now()] : [now() - SPANS.find(s => s[0] === O1.span)[2], now()]
const label = () => O1.span === 'own' ? O1.from === O1.to ? date(O1.from) : `${date(O1.from)} to ${date(O1.to)}` : SPANS.find(s => s[0] === O1.span)[1]

async function load() {
  O1.at = now()
  try { [O1.data, S.decisions] = await Promise.all([get('activity'), S.decisions || get('decisions').catch(() => [])]) } catch { O1.data ||= [] }
  changed()
}
export const viewMoved = () => { if (now() - O1.at > 4) load() }
const lines = t => t.changed.reduce((a, f) => a + f.add + f.del, 0)

/** What each measure counts, as [time, amount, bad] for every task and step. */
function marks(pick, ts, rows) {
  const own = new Set(ts.map(t => t.id))
  if (pick === 'steps') return rows.filter(r => r[1] < 2 && own.has(r[3])).map(r => [r[0], 1, !r[1], r[3]])
  if (pick === 'failed') return rows.filter(r => !r[1] && own.has(r[3])).map(r => [r[0], 1, false, r[3]])
  if (pick === 'cost') return rows.filter(r => r[2] && own.has(r[3])).map(r => [r[0], r[2], false, r[3]])
  if (pick === 'asks') return ts.flatMap(t => t.phases.filter(p => p[1] === 'waiting').map(p => [p[0], 1, false, t.id]))
  return ts.filter(t => t.state === 'merged').map(t => [t.phases.at(-1)[0], lines(t), false, t.id])
}
const TONE = { steps: 'ok', failed: 'bad', cost: 'rev', asks: 'you', merged: 'ok' }
const ONE = { steps: v => `${v} ${v === 1 ? 'step' : 'steps'}`, failed: v => `${v} failed ${v === 1 ? 'step' : 'steps'}`, asks: v => `${v} ${v === 1 ? 'stop' : 'stops'} for you`, merged: v => `${v} ${v === 1 ? 'line' : 'lines'}`, cost: v => v < .1 ? `$${+v.toFixed(3)}` : money(v) }

function plot(ts, rows) {
  const W = O1.w, wide = W - PAD - 6, [a, b] = span(), round24 = O1.by === 'clock', ms = marks(O1.pick, ts, rows), full = high(), cent = O1.pick === 'cost'
  // Little on record gets large dots and wide columns, much of it small ones: the picture is never lost in its frame.
  const unit1 = d => UNITS.find(u => (b - a) / u <= wide / d) || Math.ceil((b - a) / DAY / (wide / d)) * DAY
  const most = u => { const o = {}; for (const m of ms) if (m[0] >= a && m[0] <= b && !m[2]) { const i = Math.floor((m[0] - a) / u); o[i] = (o[i] || 0) + m[1] } return Math.max(0, ...Object.values(o)) }
  const size = round24 ? 7.4 : cent ? 12 : [18, 15, 12, 10, 8.500].find(d => most(unit1(d)) * d <= full * .8) || 7, u = unit1(size)
  const UP = round24 || cent ? Math.min(full, 260) : Math.round(Math.min(full, Math.max(190, most(u) * size + 40)))
  // Bins end on round clock times; whole days start at midnight here, not in Greenwich.
  const off = midnight() % DAY, end = Math.ceil((b - off) / u) * u + off, n = Math.max(1, Math.ceil((end - a) / u)), start = end - n * u
  const got = ms.filter(m => m[0] >= (round24 ? a : start) && m[0] < end)
  const bins = Array.from({ length: round24 ? 24 : n }, () => ({ v: 0, bad: 0, who: {} }))
  for (const m of got) { const x = bins[round24 ? new Date(m[0] * 1000).getHours() : Math.floor((m[0] - start) / u)]; if (!x) continue; m[2] ? x.bad += m[1] : x.v += m[1]; const w = id(S.tasks[m[3]]); x.who[w] = (x.who[w] || 0) + m[1] }
  const pitch = wide / bins.length, per = round24 ? Math.max(1, Math.floor((pitch - 8) / 7.4)) : 1, p = round24 ? 7.4 : Math.min(size, Math.max(6.6, pitch)), rowsUp = Math.floor(UP / p), rowsDown = Math.floor(DOWN / p)
  const top = Math.max(...bins.map(x => x.v), 0), need = Math.max(top / per / rowsUp, Math.max(...bins.map(x => x.bad)) / per / rowsDown), k = cent ? round(Math.max(need, .001) * 1000) / 1000 : round(need)
  const x = i => PAD + (i + .5) * pitch, n_ = v => v > 0 ? Math.max(1, Math.round(v / k)) : 0
  // Hours of the day are wide, so each fills up row by row.
  const cols = bins.flatMap((c, i) => [[c.v, TONE[O1.pick], false], [c.bad, 'bad', true]].flatMap(([v, tone, down]) => { const all_ = n_(v); return Array.from({ length: Math.min(per, all_) }, (_, j) => ({ x: x(i) + (j - (per - 1) / 2) * 7.4, n: Math.min(down ? rowsDown : rowsUp, Math.ceil((all_ - j) / per)), tone, down })) }))
  // A normal day: what was usual at this time on the days before. It needs three days of work to mean anything.
  let usual = ''
  if (!round24 && O1.span === 'day' && ['steps', 'cost', 'asks'].includes(O1.pick)) {
    const days = [1, 2, 3, 4, 5, 6, 7].map(d => ms.filter(m => m[0] >= start - d * DAY && m[0] < end - d * DAY)).map((l, d) => l.length ? l.reduce((o, m) => { const i = Math.floor((m[0] + (d + 1) * DAY - start) / u); o[i] = (o[i] || 0) + m[1]; return o }, {}) : null).filter(Boolean)
    if (days.length > 2) usual = dots(bins.map((c, i) => ({ x: x(i), n: Math.max(0, Math.min(rowsUp, n_(median(days.map(d => d[i] || 0)))) - n_(c.v)), tone: 'usual', y0: n_(c.v) })).filter(c => c.n).map(c => ({ ...c, n: c.n + c.y0 })), TOP + UP, p)
  }
  const base = TOP + UP, H = base + (bins.some(c => c.bad) ? DOWN : 8) + 24, step = [1, 2, 5, 10, 20].find(s => rowsUp / s <= 5), unit = v => cent ? '$' + +v.toFixed(3) : v >= 1000 ? `${+(v / 1000).toFixed(1)}k` : v
  const every = Math.ceil(bins.length / 6), tick = i => round24 ? String(i).padStart(2, '0') + ':00' : u >= DAY || b - a > 2.5 * DAY ? date(start + i * u) : clock(start + i * u) + (u < 60 ? new Date((start + i * u) * 1000).toTimeString().slice(5, 8) : '')
  const last = !round24 && ts.filter(t => t.state === 'merged' && t.phases.at(-1)[0] >= start && t.phases.at(-1)[0] < end).sort((p, q) => q.phases.at(-1)[0] - p.phases.at(-1)[0])[0], lx = last && PAD + (last.phases.at(-1)[0] - start) / u * pitch
  const at = bins[O1.hit], hx = at && x(O1.hit), legend = [[TONE[O1.pick], { steps: 'Worked', failed: 'Failed', cost: 'Spent', asks: 'Stopped to ask you', merged: 'Lines merged' }[O1.pick]], ...O1.pick === 'steps' ? [['bad', 'Failed']] : [], ...usual ? [['usual', 'Normal day']] : []]
  Object.assign(O1, { n: bins.length })
  return h`<div class="ovp" id="ovplot" style="height:${H}px"><svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="${O1.pick} over ${label()}">
      ${Array.from({ length: Math.floor(rowsUp / step) + 1 }, (_, i) => i * step).map(r => h`<text x="${PAD - 14}" y="${(base - r * p + 4).toFixed(1)}" text-anchor="end">${unit(r * k)}</text>`)}
      ${at ? h`<rect class="ovh" x="${(hx - pitch / 2).toFixed(1)}" y="${TOP - 6}" width="${pitch.toFixed(1)}" height="${H - 24 - TOP + 6}" rx="${Math.min(4, pitch / 3)}"/>` : ''}
      <line x1="${PAD}" x2="${W - 6}" y1="${base}" y2="${base}"/>${usual}${dots(cols, base, p)}
      ${bins.map((_, i) => i % every || i > bins.length - every * .6 ? '' : h`<text x="${(round24 ? x(i) : PAD + i * pitch).toFixed(1)}" y="${H - 6}" text-anchor="${round24 ? 'middle' : 'start'}">${tick(i)}</text>`)}
      ${!round24 && end > now() ? h`<text x="${W - 6}" y="${H - 6}" text-anchor="end">Now</text>` : ''}
      ${last ? h`<line class="ovm" x1="${lx.toFixed(1)}" x2="${lx.toFixed(1)}" y1="2" y2="${H - 24}"/>` : ''}</svg>
    ${last ? h`<a class="ovl ${lx > W / 2 ? 'left' : ''}" style="${lx > W / 2 ? `right:${(W - lx).toFixed(0)}px` : `left:${lx.toFixed(0)}px`}" href="#/task/${last.id}/run"><b>${last.title}</b><span>${clock(last.phases.at(-1)[0])}, merged</span></a>` : ''}
    ${at && (at.v || at.bad) ? h`<div class="ovt glass" style="left:${Math.min(W - 110, Math.max(110, hx)).toFixed(0)}px"><b class="num">${round24 ? `${tick(O1.hit)} to ${String((O1.hit + 1) % 24).padStart(2, '0')}:00` : u >= DAY ? tick(O1.hit) : `${b - a > 2.5 * DAY ? date(start + O1.hit * u) + ', ' : ''}${clock(start + O1.hit * u)} to ${clock(start + (O1.hit + 1) * u)}`}</b><span>${ONE[O1.pick](at.v)}${at.bad ? h`, <i class="bad">${at.bad} failed</i>` : ''}</span><span class="ovw">${Object.entries(at.who).sort((p, q) => q[1] - p[1]).map(([w, v]) => h`${mark(w)}<i class="num">${cent ? ONE.cost(v) : v}</i>`)}</span></div>` : ''}</div>
    <p class="ovk"><span>1 dot is ${ONE[O1.pick](k)}${round24 ? '' : `, 1 column is ${u < 60 ? many(u, 'second') : u < 3600 ? many(u / 60, 'minute') : u < DAY ? many(u / 3600, 'hour') : many(u / DAY, 'day')}`}</span><span class="push row">${legend.map(([c, w]) => h`<span class="ovc"><i class="${c}"></i>${w}</span>`)}</span></p>`
}

function range() {
  const m = new Date((O1.month || now()) * 1000), y = m.getFullYear(), mo = m.getMonth(), lead = (new Date(y, mo, 1).getDay() + 6) % 7, today = midnight(), a = Math.min(O1.a, O1.b || O1.a), b = Math.max(O1.a, O1.b || O1.a)
  const days = Array.from({ length: Math.ceil((lead + new Date(y, mo + 1, 0).getDate()) / 7) * 7 }, (_, i) => new Date(y, mo, 1 - lead + i))
  return h`<div class="ovr glass" role="dialog" aria-label="Period"><div>${SPANS.map(([k, w]) => h`<button data-act="ovspan" data-v="${k}" aria-pressed="${O1.span === k && !O1.a}">${w}</button>`)}</div>
    <div class="ovd"><header><b>${m.toLocaleDateString('en-GB', { month: 'long', year: 'numeric' })}</b><button class="tool push" data-act="ovmonth" data-v="-1" aria-label="Month before">${icon('left')}</button><button class="tool" data-act="ovmonth" data-v="1" aria-label="Next month" ${new Date(y, mo + 1, 1) > new Date() ? 'disabled' : ''}>${icon('right')}</button></header>
      <div class="ovg">${['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'].map(d => h`<small>${d}</small>`)}${days.map(d => { const t = d.getTime() / 1000, on = O1.a && t >= a && t <= b; return h`<button class="num ${d.getMonth() !== mo ? 'out' : ''} ${on ? 'on' : ''} ${on && (t === a || t === b) ? 'end' : ''} ${on && t === a ? 'first' : ''} ${on && t === b ? 'last' : ''} ${t === today ? 'now' : ''}" data-act="ovday" data-v="${t}" ${t > today ? 'disabled' : ''} aria-label="${d.toDateString()}">${d.getDate()}</button>` })}</div>
      <footer><span class="mute">${O1.a ? `${date(a)}${b > a ? ` to ${date(b)}` : ''}, ${many(Math.round((b - a) / DAY) + 1, 'day')}` : 'Pick a first and a last day'}</span><button class="btn go push" data-act="ovapply" ${O1.a ? '' : 'disabled'}>Apply</button></footer></div></div>`
}

/** Under the desks: every step, stop, merge and cent as dots over time. */
export function activity() {
  const ts = mine()
  if (!ts.length) return ''
  if (!O1.data) { if (now() - O1.at > 2) load() } else if (now() - O1.at > 20) load()
  const rows = O1.data || [], [a, b] = span(), sum = k => marks(k, ts, rows).filter(m => m[0] >= a && m[0] <= b), st = sum('steps'), co = sum('cost').reduce((s, m) => s + m[1], 0)
  const picks = [['steps', 'Steps', st.length], ['asks', 'Stopped for you', sum('asks').length], ['failed', 'Failed steps', st.filter(m => m[2]).length], ['merged', 'Merged', sum('merged').length], ['cost', 'Spent', co ? co < .1 ? '$' + co.toFixed(3) : money(co) : '$0']]
  return h`<section class="act1" data-k="activity"><header><div class="act2" role="group" aria-label="What the dots count">${picks.map(([k, w, v]) => h`<button data-k="${k}" data-act="ovpick" data-v="${k}" aria-pressed="${O1.pick === k}"><b class="num">${v}</b><span>${w}</span></button>`)}</div>
      <span class="push row"><span class="glide seg" role="group" aria-label="Arrange by">${[['line', 'log', 'Over time'], ['clock', 'clock', 'By hour of the day']].map(([k, ic, w]) => h`<button data-act="ovby" data-v="${k}" aria-pressed="${O1.by === k}" aria-label="${w}" title="${w}">${icon(ic)}</button>`)}</span>
      <span class="ovq"><button class="sel" data-act="ovopen" aria-expanded="${O1.open}"><span>${label()}</span>${icon('down')}</button>${O1.open ? range() : ''}</span></span></header>
    ${O1.data ? plot(ts, rows) : h`<div class="ovp" id="ovplot" style="height:290px"></div>`}</section>${actions()}`
}
export const VIEW = {
  ovpick(e, d) { O1.pick = d.v; changed() }, ovby(e, d) { O1.by = d.v; O1.hit = null; changed() },
  ovopen() { O1.open = !O1.open; O1.a = O1.span === 'own' ? O1.from : 0; O1.b = O1.span === 'own' ? O1.to : 0; O1.month = O1.a || now(); changed() },
  ovspan(e, d) { O1.span = d.v; O1.a = O1.b = 0; O1.open = false; O1.hit = null; changed() },
  ovmonth(e, d) { const m = new Date(O1.month * 1000); O1.month = new Date(m.getFullYear(), m.getMonth() + +d.v, 1).getTime() / 1000; changed() },
  ovday(e, d) { const t = +d.v; if (!O1.a || O1.b) { O1.a = t; O1.b = 0 } else O1.b = t; changed() },
  ovapply() { const l = [O1.a, O1.b || O1.a].sort((p, q) => p - q); Object.assign(O1, { from: midday(l[0]), to: midday(l[1]), span: 'own', open: false, hit: null }); changed() },
}
/** The column under the pointer. */
export function viewAt(e) {
  const b = document.getElementById('ovplot')?.getBoundingClientRect(); if (!b || !O1.n) return null
  const i = Math.floor((e.clientX - b.left - PAD) / ((O1.w - PAD - 6) / O1.n))
  return i >= 0 && i < O1.n ? i : null
}
export function fitView() { const el = document.getElementById('ovplot'); if (!el) return; const w = Math.floor(el.clientWidth); if (w > 200 && Math.abs(w - O1.w) > 1) { O1.w = w; setTimeout(changed) } }
document.addEventListener('pointermove', e => { const on = e.target.closest?.('#ovplot'); if (!on && O1.hit == null) return; const i = on ? viewAt(e) : null; if (i !== O1.hit) { O1.hit = i; changed() } })
document.addEventListener('pointerdown', e => { if (O1.open && !e.target.closest('.ovq')) { O1.open = false; changed() } })
