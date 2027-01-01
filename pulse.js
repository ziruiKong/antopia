// The last thirty days and what is left of each plan, drawn in points under the first page's field.
import { h, now, resetTime } from './core.js?v=6fda234961'
import { S, agent, mark, usable } from './store.js?v=c024a580d3'
import { U, daily, loadUsage } from './usage.js?v=f6687e34e9'

const R = 7, G = 11, N = 10
const at = l => l.map(([x, y]) => `M${x * G + 5.5} ${y * G + 5.5}h0`).join('')
/** So much of a hundred as points in a row. */
export const points = (v, n = N) => { const k = v > 0 ? Math.max(1, Math.round(Math.min(100, v) / 100 * n)) : 0, all = [...Array(n).keys()].map(i => [i, 0])
  return h`<svg class="pt0 ${v > 85 ? 'hi' : ''}" viewBox="0 0 ${n * G} ${G}" aria-hidden="true"><path d="${at(all.slice(k))}"/><path class="on" d="${at(all.slice(0, k))}"/></svg>` }
/** What is used of a plan, as points that rise from the floor: the fuller of its two windows. Both are said when the pointer rests. */
function level(a, l, w) {
  const two = [['Week', l.week], ['Session', l.session]].filter(x => x[1]).sort((x, y) => y[1].used - x[1].used), [name, x] = two[0]
  const n = w * R, k = x.used > 0 ? Math.max(1, Math.round(Math.min(100, x.used) / 100 * n)) : 0, all = [...Array(n).keys()].map(i => [i % w, R - 1 - Math.floor(i / w)])
  const say = [agent(a.id).name, ...two.map(([m, v]) => `${m} ${Math.round(v.used)}% used${v.reset > now() ? `, until ${resetTime(v.reset)}` : ''}`)]
  return h`<div data-k="${a.id}" class="${x.used > 85 ? 'hi' : ''}" role="img" aria-label="${say.join(', ')}" data-tip="${say.join('\n')}"><h2>${mark(a.id)}<b class="num">${Math.round(x.used)}%</b><span>${name.toLowerCase()}</span></h2>
    <svg viewBox="0 0 ${w * G} ${R * G}" aria-hidden="true"><path d="${at(all.slice(k))}"/><path class="on" d="${at(all.slice(0, k))}"/></svg></div>`
}
export function pulse() {
  loadUsage()
  const d = U.d
  if (!d || !S.terms) return ''
  const { days, top, all, say, tip } = daily(d, 30), plans = S.agents.filter(a => usable(a) && d.limits[a.id] && (d.limits[a.id].session || d.limits[a.id].week)).slice(0, 3)
  if (!all && !plans.length) return ''
  const off = [], on = [], today = []
  days.forEach(([, v], x) => { const k = v > 0 ? Math.max(1, Math.round(v / top * R)) : 0; for (let y = 0; y < R; y++) (R - y > k ? off : x === days.length - 1 ? today : on).push([x, y]) })
  return h`<section class="hp0 ${all && plans.length ? '' : 'one'}" data-k="pulse" aria-label="Usage">
    ${all ? h`<a class="hp1" href="#/settings/usage" aria-label="${say(all)} in 30 days"><h2><b class="num">${say(all)}</b><span>30 days</span></h2><div class="hp2"><svg viewBox="0 0 ${days.length * G} ${R * G}" aria-hidden="true"><path d="${at(off)}"/><path class="on" d="${at(on)}"/><path class="day" d="${at(today)}"/></svg><div>${days.map(([x]) => h`<i data-k="${x}" data-tip="${tip(x)}"></i>`)}</div></div></a>` : ''}
    ${plans.length ? h`<a class="hp3" style="--n:${plans.length}" href="#/settings/usage" aria-label="Plans">${plans.map(a => level(a, d.limits[a.id], [30, 14, 8][plans.length - 1]))}</a>` : ''}</section>`
}
