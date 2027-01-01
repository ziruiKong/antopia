// The timeline of Pheromones: every note at the day it was made, on the trails of its tags. Newest on top. A trail runs
// as long as its tag kept coming back, so you see what you were at, when it began, and what ran beside it.
import { h, icon } from './core.js?v=06a6512a7f'
import { V, noteAt } from './vault.js?v=d3c4401810'

const HUE = ['#257de0', '#f47230', '#00b894', '#6a4ce2', '#ee7fac', '#c98a00', '#008a17', '#ec4647'], DAY = 864e5, LANE = 30, ROW = 30, LEFT = 74
const T = { only: '', sign: '', more: 1 }
const day0 = t => { const d = new Date(t); d.setHours(0, 0, 0, 0); return +d }, week0 = t => { const d = new Date(day0(t)); d.setDate(d.getDate() - (d.getDay() + 6) % 7); return +d }
const short = t => new Date(t).toLocaleDateString('en', { month: 'short', day: 'numeric' }), base = p => p.split('/').pop().replace(/\.md$/i, '')
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c])
export const timePage = () => h`<div class="tl" data-k="tl"><div class="tl-h" id="tlh" data-own></div><div class="tl-b" id="tlb" data-own></div></div>`

/** The trails: the tags that come back most, and where there are few, the folders. */
function lanes(notes) {
  const n = new Map(), add = k => n.set(k, (n.get(k) || 0) + 1)
  for (const x of notes) for (const t of new Set(x.tags.map(t => '#' + t.split('/')[0]))) add(t)
  let l = [...n].sort((a, b) => b[1] - a[1]).slice(0, 8)
  if (l.length < 8) { n.clear(); for (const x of notes) if (x.p.includes('/')) add(x.p.split('/')[0]); l = [...l, ...[...n].sort((a, b) => b[1] - a[1]).slice(0, 8 - l.length)] }
  return l.map(([k, c], i) => ({ k, c, hue: HUE[i], w: k.replace(/^#/, ''), has: k[0] === '#' ? x => x.tags.some(t => '#' + t.split('/')[0] === k) : x => x.p.startsWith(k + '/') }))
}
const pen = document.createElement('canvas').getContext('2d')
export function drawTime() {
  const box = document.getElementById('tlb'), top = document.getElementById('tlh'); if (!box || !V.d) return
  const W = box.clientWidth, sign = [V.sign, W, T.only, T.more].join('|'); if (!W || box._s === sign) return
  const fresh = !box._s; box._s = sign
  const all = V.d.notes.map(n => ({ ...n, c: (n.c || n.t) * 1000, m: n.t * 1000 })).sort((a, b) => b.c - a.c), ls = lanes(all), one = ls.find(l => l.k === T.only)
  const show = (one ? all.filter(one.has) : all).slice(0, T.more * 400), X = LEFT + ls.length * LANE + 14, now = Date.now()
  // ---- the weeks on top
  const n = Math.max(6, Math.min(26, Math.floor((W - 24) / 62))), w0 = week0(now), weeks = Array.from({ length: n }, (_, i) => { const d = new Date(w0); d.setDate(d.getDate() - 7 * (n - 1 - i)); return { t: +d, l: [] } })
  const at = t => Math.round((week0(t) - weeks[0].t) / (7 * DAY)); for (const x of show) weeks[at(x.c)]?.l.push(x)
  const most = Math.max(1, ...weeks.map(w => w.l.length)), active = new Set(all.map(x => day0(x.c))).size
  top.innerHTML = `<div class="tl-w">${weeks.map((w, i) => `<button data-w="${w.t}" title="${esc(`Week of ${short(w.t)}: ${w.l.length} ${w.l.length === 1 ? 'note' : 'notes'}`)}" ${w.l.length ? '' : 'data-0'}><span>${w.l.length || ''}</span><i style="height:${w.l.length ? Math.max(3, Math.round(w.l.length / most * 40)) : 1}px;${one ? `background:${one.hue}` : ''};--d:${i * 18}ms"></i><small>${i === n - 1 ? 'Now' : short(w.t)}</small></button>`).join('')}</div>
    <div class="tl-l"><div class="tl-t">${ls.map(l => { const c = weeks.map(w => w.l.filter(l.has).length), m = Math.max(1, ...c); return `<button data-l="${esc(l.k)}" aria-pressed="${l.k === T.only}" style="--c:${l.hue}"><i></i>${esc(l.w)}<svg width="${n * 2}" height="12" aria-hidden="true">${c.map((v, i) => v ? `<rect x="${i * 2}" y="${12 - Math.max(2, v / m * 12)}" width="1.5" height="${Math.max(2, v / m * 12)}"/>` : '').join('')}</svg></button>` }).join('')}</div><span class="num">${active} ${active === 1 ? 'day' : 'days'}, ${all.reduce((a, x) => a + x.words, 0).toLocaleString('en')} words</span><button data-now>Today</button><label title="Go to a day">${icon('clock')}<input type="date" aria-label="Go to a day"></label></div>`
  // ---- the days below: far apart in time is far apart on the page, up to a limit
  const days = []; for (const x of show) { const d = day0(x.c); if (days.at(-1)?.d === d) days.at(-1).l.push(x); else days.push({ d, l: [x] }) }
  pen.font = '500 14px ' + getComputedStyle(box).fontFamily
  const room = W - X - 26; let y = 30, was = day0(now)
  const chips = [], rows = []
  for (const g of days) {
    const gap = Math.round((was - g.d) / DAY); y += Math.max(gap ? 8 : 0, Math.min(120, gap * 9)); g.y = y + ROW / 2; let x = 0; was = g.d
    for (const n of g.l) {
      const dots = ls.filter(l => l.has(n)), w = Math.min(room, 24 + dots.length * 8 + Math.min(420, pen.measureText(base(n.p)).width) + 52)
      if (x && x + w > room) { x = 0; y += ROW }
      n.y = y + ROW / 2; n.dots = dots; chips.push(`<a class="tl-n" href="${esc(noteAt(n.p))}" data-n="${chips.length}" style="left:${X + 14 + x}px;top:${y}px;max-width:${room}px" title="${esc(n.p)}">${dots.map(l => `<i style="background:${l.hue}"></i>`).join('')}<b>${esc(base(n.p))}</b><small class="num">${short(n.c)}</small></a>`); x += w + 4
      if (rows.at(-1)?.y !== n.y) rows.push({ y: n.y, l: [] }); rows.at(-1).l.push(n)
    }
    y += ROW
  }
  const H = y + 60, first = days.at(-1)?.d ?? now
  const line = t => { if (!days.length) return 0; let a = { d: day0(now), y: 15 }; for (const g of days) { if (t >= g.d) return a.y + (a.d - t) / Math.max(DAY, a.d - g.d) * (g.y - a.y); a = g } return a.y }
  let ticks = '', last = -99
  const marksAt = new Map(); for (let t = week0(now); t >= first; t = week0(t - 3 * DAY)) marksAt.set(t, false)
  for (let d = new Date(now); d.setDate(1), +d > first; d.setDate(0)) marksAt.set(day0(d), true)
  const firsts = [...marksAt].filter(x => x[1]).map(([t]) => Math.round(line(t)) + .5)
  for (const [t, month] of [...marksAt].sort((a, b) => b[0] - a[0])) { const m = new Date(t), v = Math.round(line(t)) + .5; if (v < 32 || !month && (v - last < 26 || firsts.some(f => Math.abs(f - v) < 22))) continue; last = v; ticks += `<text x="${LEFT - 22}" y="${v + 4}" ${month ? 'class="m"' : ''}>${month ? m.toLocaleDateString('en', m.getMonth() ? { month: 'short' } : { year: 'numeric' }) : short(t)}</text><path class="g" d="M${LEFT - 10} ${v}H${X}"/>` }
  let trails = '', marks = ''
  ls.forEach((l, i) => {
    const x = LEFT + i * LANE + 8, l1 = show.filter(l.has); let a = null
    const end = () => { if (a) trails += `<rect data-t="${i}" x="${x - 4}" y="${a.y0 - 6}" width="8" height="${a.y1 - a.y0 + 12}" rx="4" fill="${l.hue}"/>` }
    for (const n of l1) { if (a && a.c - n.c < 21 * DAY) { a.y1 = n.y; a.c = n.c } else { end(); a = { y0: n.y, y1: n.y, c: n.c } } } end()
  })
  for (const r of rows) {
    const i = ls.findIndex(l => r.l.some(l.has)); marks += `<path class="r" d="M${i < 0 ? X : LEFT + i * LANE + 8} ${r.y}H${X + 10}"/>`
    ls.forEach((l, k) => { if (r.l.some(l.has)) marks += `<circle data-t="${k}" cx="${LEFT + k * LANE + 8}" cy="${r.y}" r="3.5" stroke="${l.hue}"/>` }); marks += `<circle class="s" cx="${X}" cy="${r.y}" r="1.8"/>`
  }
  box.innerHTML = `<div class="tl-i ${fresh ? 'tl-go' : ''}" style="height:${H}px"><svg width="${X + 14}" height="${H}" aria-hidden="true">${ticks}<path class="sp" d="M${X} 15V${H - 40}"/><g class="tr">${trails}</g>${marks}</svg><span class="tl-now" style="left:${LEFT - 10}px"><b>Today</b></span>${chips.join('')}${all.length > show.length && !one ? '<button class="tl-m">Earlier</button>' : ''}${!show.length ? '<p class="tl-0">Notes appear here on the day you write them.</p>' : ''}</div>`
  const list = rows.flatMap(r => r.l), root = box.firstChild
  const lit = f => { root.classList.toggle('dim', !!f); if (!f) return root.querySelectorAll('.lit').forEach(e => e.classList.remove('lit')); root.querySelectorAll('.tl-n').forEach(e => e.classList.toggle('lit', f(list[e.dataset.n]))) }
  const lane = i => root.querySelectorAll('[data-t]').forEach(e => e.classList.toggle('lit', i.includes(+e.dataset.t)))
  root.onpointerover = e => { const a = e.target.closest('.tl-n'), t = e.target.closest('[data-t]'); if (a) { const n = list[a.dataset.n]; lit(x => x === n); lane(ls.map((l, i) => l.has(n) ? i : -1)) } else if (t) { const i = +t.dataset.t; lit(ls[i].has); lane([i]) } else { lit(null) } }
  root.onpointerleave = () => lit(null)
  const go = t => box.scrollTo({ top: Math.max(0, line(t) - 60), behavior: 'smooth' })
  root.onclick = e => { const t = e.target.closest('[data-t]'); if (t) { const k = ls[+t.dataset.t].k; T.only = T.only === k ? '' : k; drawTime() } else if (e.target.closest('.tl-m')) { T.more++; drawTime() } }
  top.onclick = e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.w) go(+b.dataset.w + 6 * DAY); else if (b.dataset.l) { T.only = T.only === b.dataset.l ? '' : b.dataset.l; box.scrollTop = 0; drawTime() } else go(now) }
  top.onpointerover = e => { const b = e.target.closest('[data-l]'), i = b ? ls.findIndex(l => l.k === b.dataset.l) : -1; if (i >= 0) { lit(ls[i].has); lane([i]) } else lit(null) }; top.onpointerleave = () => lit(null)
  top.onchange = e => { const v = e.target.valueAsNumber; if (v) go(new Date(e.target.value + 'T00:00').getTime()) }
  if (!box._r) (box._r = new ResizeObserver(() => drawTime())).observe(box)
}
