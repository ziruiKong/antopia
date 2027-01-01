// What every platform used: a ring at the foot of the side bar, and a page by day and by model. The counts come from
// usage.py, which reads the platforms' own records on this computer.
import { get, h, icon, now, resetTime } from './core.js?v=6fda234961'
import { points } from './pulse.js?v=37f8e4e918'
import { S, agent, changed, mark, modelName, usable } from './store.js?v=c024a580d3'

/** What was read last time, so that the first page has its picture at once. */
const before = () => { try { const d = JSON.parse(localStorage.usage || ''); return Array.isArray(d.rows) && d.limits && d.today ? { ...d, busy: false, asking: false } : null } catch { return null } }
export const U = { d: before(), days: 30, by: 'cost', at: 0, busy: false }
const HUE = { codex: 1, claude: 2, antigravity: 3, gemini: 3, deepseek: 4, opencode: 5, copilot: 6, cursor: 7, kimi: 8 }
export const hue = id => `var(--u${HUE[id] || 5})`
export function loadUsage(soon) {
  if (U.busy || !soon && Date.now() - U.at < 60000 || document.hidden || !S.ready || !S.terms) return
  U.busy = true; U.at = Date.now()
  get('usage?days=30' + (soon === 'now' ? '&now=1' : '')).then(d => { U.d = d; if (!d.busy) try { localStorage.usage = JSON.stringify(d) } catch { }; if (d.busy || d.asking) setTimeout(() => loadUsage(true), d.asking ? 1200 : 2500) }).catch(() => { U.d ||= { rows: [], limits: {}, seen: {} } }).finally(() => { U.busy = false; changed() })
}
setInterval(() => loadUsage(), 60000)
const big = n => n >= 1e9 ? (n / 1e9).toFixed(1) + 'B' : n >= 1e6 ? (n / 1e6).toFixed(n < 1e7 ? 1 : 0) + 'M' : n >= 1e3 ? Math.round(n / 1e3) + 'K' : String(Math.round(n))
const usd = n => n >= 1000 ? '$' + Math.round(n).toLocaleString('en-US') : n >= 100 ? '$' + n.toFixed(0) : '$' + n.toFixed(2)
/** The windows of a plan: the session, the week, and a model that has a week of its own. */
const windows = l => [['Session', l?.session], ['Week', l?.week], ...Object.values(l || {}).filter(x => x.name).map(x => [x.name, x])]
const tokens = r => r[3] + r[4] + r[5] + r[6]
/** A ring beside Settings: how much of the fullest plan is used. Pressed, it says it for each platform. */
export function meter() {
  loadUsage()
  const d = U.d
  if (!d || !S.terms) return ''
  const day = {}; for (const r of d.rows) if (r[0] === d.today) day[r[1]] = (day[r[1]] || 0) + (r[7] || 0)
  const on = S.agents.filter(a => usable(a) && (d.limits[a.id] || day[a.id]))
  if (!on.length) return ''
  const most = Math.min(100, Math.max(0, ...on.flatMap(a => [d.limits[a.id]?.session?.used || 0, d.limits[a.id]?.week?.used || 0])))
  return h`<div class="um" data-k="um"><button class="nz0 um0" data-act="usageopen" aria-expanded="${!!U.open}" aria-label="Usage" title="Usage"><svg viewBox="0 0 17 17" aria-hidden="true"><circle cx="8.5" cy="8.5" r="6.5"/>${most ? h`<circle class="um1" cx="8.5" cy="8.5" r="6.5" pathLength="100" stroke-dasharray="${Math.max(3, most)} 100" transform="rotate(-90 8.5 8.5)"/>` : ''}</svg></button>
    ${U.open ? h`<div class="um2" role="group" aria-label="Usage">${on.map(a => { const l = d.limits[a.id]
    return h`<section data-k="${a.id}"><h3>${mark(a.id)}<span class="cut">${a.name}</span>${day[a.id] ? h`<small class="num" title="At API list prices">${usd(day[a.id])} today</small>` : ''}</h3>${windows(l).map(([w, x]) => x ? h`<p><span class="cut">${w}</span>${points(x.used)}<b class="num">${Math.round(x.used)}%</b>${x.reset > now() ? h`<small>Resets ${resetTime(x.reset)}</small>` : ''}</p>` : '')}</section>` })}<a href="#/settings/usage">All usage${icon('right')}</a></div>` : ''}</div>`
}
const shutMeter = () => { if (U.open) { U.open = false; changed() } }
document.addEventListener('pointerdown', e => { if (!e.target.closest('.um')) shutMeter() })
document.addEventListener('keydown', e => { if (e.key === 'Escape') shutMeter() })
addEventListener('hashchange', () => { shutMeter(); U.page = false })

const dates = (d, n = U.days) => { const out = [], end = new Date(d.today + 'T12:00'); for (let i = n - 1; i >= 0; i--) { const x = new Date(end); x.setDate(x.getDate() - i); out.push(`${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`) } return out }
const nice = m => { if (!(m > 0)) return 1; const p = 10 ** Math.floor(Math.log10(m)), f = m / p; return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 4 ? 4 : f <= 5 ? 5 : 10) * p }
const short = s => new Date(s + 'T12:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })
/** What was used on each of the last days, all platforms together, in the unit the usage page is set to. */
export function daily(d, n) {
  const cost = U.by === 'cost', of = r => cost ? r[7] || 0 : tokens(r), say = x => cost ? usd(x) : big(x) + ' tokens', sum = new Map(dates(d, n).map(x => [x, {}]))
  for (const r of d.rows) { const x = sum.get(r[0]); if (x) x[r[1]] = (x[r[1]] || 0) + of(r) }
  const days = [...sum].map(([x, l]) => [x, Object.values(l).reduce((a, b) => a + b, 0)]), all = days.reduce((a, x) => a + x[1], 0)
  return { days, all, say, top: Math.max(...days.map(x => x[1])) || 1, tip: x => `${short(x)}\n${Object.entries(sum.get(x)).filter(y => y[1]).map(([p, v]) => `${agent(p).name}  ${say(v)}`).join('\n') || 'Nothing'}` }
}
const seg = (act, on, l) => h`<div class="us6" role="group">${l.map(([v, w]) => h`<button data-act="${act}" data-v="${v}" aria-pressed="${on === v}">${w}</button>`)}</div>`
export function usagePage() {
  if (!U.page) { U.page = true; loadUsage('now') } else loadUsage(!U.d)
  const d = U.d
  const head = h`<header class="us4"><h1>Usage</h1>${seg('usby', U.by, [['cost', 'Cost'], ['tokens', 'Tokens']])}${seg('usdays', String(U.days), [['7', '7 days'], ['30', '30 days']])}</header>`
  if (!d) return h`<div class="page pf0" data-k="usage">${head}</div>`
  const cost = U.by === 'cost', of = r => cost ? r[7] || 0 : tokens(r), say = n => cost ? usd(n) : big(n), ds = dates(d), rows = d.rows.filter(r => ds.includes(r[0]))
  const plats = [...new Set(rows.map(r => r[1]))].sort((a, b) => (HUE[a] || 9) - (HUE[b] || 9)), sum = l => l.reduce((a, r) => a + of(r), 0), per = Object.fromEntries(ds.map(x => [x, plats.map(p => sum(rows.filter(r => r[0] === x && r[1] === p)))]))
  const top = nice(Math.max(...ds.map(x => per[x].reduce((a, b) => a + b, 0)))), all = sum(rows)
  const models = new Map(); for (const r of rows) { const k = r[1] + '|' + r[2], m = models.get(k) || [r[1], r[2], 0, 0, 0, 0, null]; m[2] += r[8]; m[3] += r[4]; m[4] += r[3] + r[5] + r[6]; m[5] += of(r); if (r[7] != null) m[6] = (m[6] || 0) + r[7]; models.set(k, m) }
  const list = [...models.values()].sort((a, b) => b[5] - a[5]), most = list[0]?.[5] || 1
  const plans = S.agents.filter(a => usable(a) && d.limits[a.id])
  return h`<div class="page pf0" data-k="usage">${head}
    <div class="us7"><div><b class="num">${say(all)}</b><span>${cost ? 'at API list prices' : 'tokens read and written'}</span></div><div><b class="num">${say(per[d.today]?.reduce((a, b) => a + b, 0) || 0)}</b><span>today</span></div>${d.busy ? h`<div class="us8"><i class="spin"></i>Reading records${d.all ? h` <span class="num">${d.done} / ${d.all}</span>` : ''}</div>` : ''}</div>
    ${rows.length ? h`<section data-k="chart"><div class="us9" role="img" aria-label="${cost ? 'Cost' : 'Tokens'} by day">${[1, .5, 0].map(f => h`<span class="usg" style="bottom:${f * 100}%"><em class="num">${cost ? usd(top * f).replace(/\.00$/, '') : big(top * f)}</em></span>`)}
      <div class="usd">${ds.map(x => { const v = per[x], n = v.reduce((a, b) => a + b, 0); return h`<div data-k="${x}" tabindex="0" data-tip="${short(x)}${n ? '\n' + plats.map((p, i) => v[i] ? `${agent(p).name}  ${say(v[i])}` : '').filter(Boolean).join('\n') + (v.filter(Boolean).length > 1 ? `\nTogether  ${say(n)}` : '') : '\nNothing'}">${plats.map((p, i) => v[i] ? h`<i data-k="${p}" style="height:${v[i] / top * 100}%;background:${hue(p)}"></i>` : '')}</div>` })}</div></div>
      <div class="usx">${ds.map((x, i) => h`<span>${i % (U.days > 7 ? 7 : 1) === (U.days - 1) % (U.days > 7 ? 7 : 1) ? short(x) : ''}</span>`)}</div>
      ${plats.length > 1 ? h`<div class="usl">${plats.map(p => h`<span data-k="${p}"><i style="background:${hue(p)}"></i>${agent(p).name}<b class="num">${say(sum(rows.filter(r => r[1] === p)))}</b></span>`)}</div>` : ''}</section>
    <section data-k="models"><h2>By model</h2><div class="ust" role="table"><div role="row" class="usth"><span role="columnheader">Model</span><span role="columnheader">Answers</span><span role="columnheader">Read</span><span role="columnheader">Written</span><span role="columnheader">Cost</span></div>${list.map(m => h`<div role="row" data-k="${m[0]}${m[1]}"><span role="cell">${mark(m[0])}<span class="cut">${modelName(m[1]) || agent(m[0]).name}</span><i class="usb"><em style="width:${Math.max(1, m[5] / most * 100)}%;background:${hue(m[0])}"></em></i></span><span role="cell" class="num">${m[2].toLocaleString('en-US')}</span><span role="cell" class="num">${big(m[4])}</span><span role="cell" class="num">${big(m[3])}</span><span role="cell" class="num">${m[6] == null ? '–' : usd(m[6])}</span></div>`)}</div></section>` : d.busy ? '' : h`<p class="mute">Nothing was used in these days.</p>`}
    ${plans.length ? h`<section data-k="plans"><h2>Plans</h2><div class="pf1">${plans.map(a => { const l = d.limits[a.id]; return h`<div class="usp" data-k="${a.id}">${mark(a.id)}<b>${a.name}</b>${windows(l).map(([w, x], i) => x ? h`<span class="us5${i > 1 ? ' us5b' : ''}"><span class="cut">${w}</span>${points(x.used)}<b class="num">${Math.round(x.used)}%</b><small>${x.reset > now() ? `until ${resetTime(x.reset)}` : ''}</small></span>` : h`<span class="us5"></span>`)}</div>` })}</div></section>` : ''}</div>`
}
export const USAGE = { usageopen() { U.open = !U.open; changed(); if (U.open) loadUsage('now') }, usby(e, d) { U.by = d.v; changed() }, usdays(e, d) { U.days = +d.v; changed() } }
