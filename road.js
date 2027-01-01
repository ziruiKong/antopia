// The roadmap: every task on one time axis, what it waited for, and what has to be merged first.
// Hours in which nobody worked are folded together, so an evening's break doesn't flatten the work.
import { clock, dur, h, icon, many, now } from './core.js?v=d3e30099f3'
import { S, changed, plat } from './store.js?v=7a4e8536ff'
import { holdText } from './home.js?v=b30551bf2c'

export const R1 = { w: 1000 }
const ROW = 60, TOP = 46, BAR = 24, GAP = 46
const begun = t => t.phases.find(p => p[1] !== 'queued')?.[0]
const shut = t => ['merged', 'discarded', 'stopped', 'failed'].includes(t.state)
const work = t => t.phases.flatMap(([a, s], i) => ['running', 'waiting'].includes(s) ? [[a, t.phases[i + 1]?.[0] ?? now(), s]] : [])
/** When its work was last handed to you, or its end. */
const done = t => { const w = work(t).at(-1); return w && !['running', 'waiting'].includes(t.state) ? w[1] : null }

/** Real time to pixels, with long breaks cut out. */
function axis(tasks, usual, W) {
  const t1 = now(), iv = [...tasks.flatMap(work).map(([a, b]) => [a, b]), [t1 - 1, t1 + usual * 1.25]].sort((a, b) => a[0] - b[0]), total = iv.reduce((a, [x, y]) => a + y - x, 0), cut = Math.max(45, total * .1), seg = []
  for (const [a, b] of iv) { const l = seg.at(-1); l && a - l[1] < cut ? l[1] = Math.max(l[1], b) : seg.push([a, b]) }
  const len = seg.reduce((a, [x, y]) => a + y - x, 0) || 1, px = Math.max(80, W - 24 - (seg.length - 1) * GAP) / len
  let x = 8
  for (const s of seg) { s[2] = x; x += (s[1] - s[0]) * px + GAP }
  return { seg, px, x: t => { let i = seg.findLastIndex(s => t >= s[0]); if (i < 0) return seg[0][2]; const s = seg[i]; return t <= s[1] ? s[2] + (t - s[0]) * px : Math.min(s[2] + (s[1] - s[0]) * px + 10, seg[i + 1]?.[2] ?? 1e9) } }
}

export function road(all, order) {
  const tasks = all.filter(t => t.state !== 'discarded').slice().sort((a, b) => (begun(a) ?? Infinity) - (begun(b) ?? Infinity) || a.created - b.created)
  if (!tasks.length) return h`<div class="calm"><b>No tasks</b></div>`
  const took = tasks.filter(t => done(t)).map(t => work(t).reduce((a, [x, y, s]) => a + (s === 'running' ? y - x : 0), 0)).sort((a, b) => a - b), usual = Math.max(20, took[took.length >> 1] || 120)
  const t1 = now(), W = R1.w, ax = axis(tasks, usual * (tasks.some(t => t.state === 'queued') ? 2 : 1), W), X = ax.x, xn = X(t1), at = new Map()
  // Where each bar starts and ends; what has not begun is placed after what it needs.
  for (const t of tasks) {
    const a = begun(t), run = work(t), need = t.after.map(id => at.get(id)).filter(Boolean)
    if (a) { const e = done(t) ?? t1, left = ['running', 'waiting'].includes(t.state) ? Math.max(0, usual - run.reduce((s, [x, y, k]) => s + (k === 'running' ? y - x : 0), 0)) : 0; at.set(t.id, { a: X(a), b: X(e), end: Math.min(W - 4, X(e) + left * ax.px), run }) }
    else { const s = Math.max(xn, ...need.map(n => n.end)) + 10; at.set(t.id, { a: Math.min(s, W - 70), b: null, end: Math.min(W - 4, Math.max(s + 40, s + usual * ax.px)), run: [] }) }
  }
  const span = ax.seg.reduce((a, s) => a + s[1] - s[0], 0), step = [5, 10, 15, 30, 60, 120, 300, 600, 900, 1800, 3600, 7200, 21600].find(s => span / s <= Math.max(5, W / 88)) || 86400
  const ticks = []
  for (const s of ax.seg) for (let k = Math.ceil(s[0] / step) * step; k <= s[1]; k += step) { const x = X(k); if (!ticks.length || x - ticks.at(-1)[1] > 54) ticks.push([k, x]) }
  const y = i => TOP + i * ROW, idx = new Map(tasks.map((t, i) => [t.id, i])), lines = []
  for (const t of tasks) for (const d of t.after) {
    const p = at.get(d), q = at.get(t.id), i = idx.get(d), j = idx.get(t.id)
    if (!p || j <= i) continue
    const x1 = p.end, x2 = q.a, y1 = y(i) + 28 + BAR / 2, y2 = y(j) + 28 + BAR / 2, m = x2 - x1 > 24 ? x1 + Math.min(14, (x2 - x1) / 2) : x2 - 12, r = 6
    lines.push([t.id + d, x2 - x1 > 24 ? `M${x1} ${y1}H${m - r}q${r} 0 ${r} ${r}V${y2 - r}q0 ${r} ${r} ${r}H${x2}` : `M${Math.max(x2 + 6, Math.min(x1 - 8, x2 + 14))} ${y1 + BAR / 2}V${y2 - 22}q0 ${r} ${-r} ${r}H${m + r}q${-r} 0 ${-r} ${r}V${y2 - r}q0 ${r} ${r} ${r}H${x2}`, S.tasks[d]?.state === 'merged'])
  }
  const badge = t => ({ merged: ['ok', 'check', 'Merged'], review: ['you', 'you', 'Ready for you'], waiting: ['you', 'ask', 'Waits for your answer'], running: ['on', 'play', 'Working'], queued: ['', 'clock', 'Not started'], failed: ['bad', 'x', 'Failed'], stopped: ['', 'pause', 'Paused'] })[t.state]
  return h`<div class="road" id="road" data-k="road" style="height:${y(tasks.length) + 10}px">
    <div class="rdx">${ticks.map(([k, x]) => h`<span data-k="${k}" class="${Math.abs(x - xn) < 44 ? 'by' : ''}" style="left:${x.toFixed(1)}px">${step < 60 ? new Date(k * 1000).toLocaleTimeString('en-GB') : clock(k)}</span>`)}<b style="left:${xn.toFixed(1)}px">Now</b></div>
    ${ticks.map(([k, x]) => h`<i class="rdg" data-k="g${k}" style="left:${x.toFixed(1)}px"></i>`)}
    ${ax.seg.slice(1).map((s, i) => { const p = ax.seg[i], a = p[2] + (p[1] - p[0]) * ax.px, off = s[0] - p[1]; return h`<div class="rdc" data-k="c${i}" style="left:${(a + 8).toFixed(1)}px;width:${GAP - 16}px" title="Nobody worked for ${dur(off)}"><span>${off > 86400 ? Math.round(off / 86400) + 'd' : off > 3600 ? Math.round(off / 3600) + 'h' : Math.round(off / 60) + 'm'}</span></div>` })}
    <i class="rdn" style="left:${xn.toFixed(1)}px"></i>
    <svg class="rdl" width="${W}" height="${y(tasks.length)}" aria-hidden="true">${lines.map(([k, d, ok]) => h`<path data-k="${k}" class="${ok ? 'ok' : ''}" d="${d}"/>`)}</svg>
    ${tasks.map((t, i) => {
      const p = at.get(t.id), [tone, ic, word] = badge(t), late = t.state === 'review' ? now() - done(t) : 0, w = Math.max(5, (p.b ?? p.a) - p.a), tail = p.a > W - 380
      return h`<a class="rdt ${t.state}" data-k="${t.id}" href="#/task/${t.id}" style="top:${y(i)}px"><span class="rdh" style="${tail ? `right:${Math.max(0, W - p.end).toFixed(1)}px` : `left:${p.a.toFixed(1)}px`}">${plat(t).mark}<b class="cut">${t.title}</b><span class="rdb ${tone}" title="${word}">${icon(ic)}</span><span class="mute small">${t.call}</span></span>
        ${p.b != null ? h`<span class="rdr" style="left:${p.a.toFixed(1)}px;width:${w.toFixed(1)}px" title="${t.title}: ${dur(p.run.reduce((a, [x, y_]) => a + y_ - x, 0))}, ${clock(p.run[0]?.[0] ?? t.created)} to ${done(t) ? clock(done(t)) : 'now'}"></span>${p.run.filter(r => r[2] === 'waiting').map(([a, b]) => h`<i class="rdw" data-k="w${a}" style="left:${X(a).toFixed(1)}px;width:${Math.max(3, X(b) - X(a)).toFixed(1)}px" title="Waited ${dur(b - a)} for your answer"></i><i class="rdm" data-k="m${a}" style="left:${X(a).toFixed(1)}px" title="Asked you at ${clock(a)}"></i>`)}` : ''}
        ${p.b == null || ['running', 'waiting'].includes(t.state) && p.end - p.b > 3 ? h`<span class="rde" style="left:${(p.b ?? p.a).toFixed(1)}px;width:${(p.end - (p.b ?? p.a)).toFixed(1)}px" title="${p.b == null ? holdText(t) + '. ' : ''}Tasks here usually take ${dur(usual)}"></span>` : ''}
        ${late ? h`<span class="rdv" style="left:${p.b.toFixed(1)}px;width:${Math.max(26, Math.min(xn - p.b, 1e4)).toFixed(1)}px" title="Finished, waiting for your review for ${dur(late)}"></span>` : ''}</a>` })}
  </div><div class="rdk mute small"><span><i class="k1"></i>At work</span><span><i class="k2"></i>Waits for you</span><span><i class="k3"></i>Expected, from ${many(took.length, 'finished task')}</span><span><i class="k4"></i>Asked you</span></div>`
}
export function fitRoad() { const el = document.getElementById('road'), w = el && Math.floor(el.clientWidth); if (w > 300 && Math.abs(w - R1.w) > 1) { R1.w = w; setTimeout(changed) } }
