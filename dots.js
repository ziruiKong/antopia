// Amounts as columns of dots: one dot is a countable thing, the top of a column is darkest and it fades towards the line.
import { h } from './core.js'

const SHADE = [[0, 2], [2, 4], [4, 7], [7, 1e9]]
/** cols: { x, n, tone, down }. `y` is the line they stand on, `p` the distance between two dots. */
export function dots(cols, y, p) {
  const by = {}
  for (const c of cols) for (let i = 0; i < c.n; i++) {
    const deep = c.n - 1 - i, l = c.down ? 0 : SHADE.findIndex(([a, b]) => deep >= a && deep < b), k = c.tone + '|' + l
    by[k] = (by[k] || '') + `M${c.x.toFixed(1)} ${(y + (c.down ? 1 : -1) * (i + .5) * p).toFixed(1)}h0`
  }
  return h`<g class="dts" style="--p:${p.toFixed(2)}px">${Object.entries(by).sort(([a], [b]) => a < b ? 1 : -1).map(([k, d]) => { const [tone, l] = k.split('|'); return h`<path data-k="${k}" class="dt-${tone} l${l}" d="${d}"/>` })}</g>`
}
/** The next round number: 1, 2, 5, 10, 20 … */
export const round = v => { if (v <= 1) return 1; const e = 10 ** Math.floor(Math.log10(v)); return [1, 2, 5, 10].map(m => m * e).find(m => m >= v - 1e-9) }

/** Points set along a line at even distances, so that the outline stays readable however small it is. */
const along = (pts, gap, r) => {
  const len = pts.slice(1).map((p, i) => Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1])), all = len.reduce((a, b) => a + b, 0), n = Math.max(1, Math.round(all / gap)), shut = pts[0][0] === pts.at(-1)[0] && pts[0][1] === pts.at(-1)[1], out = []
  for (let k = 0; k < n + (shut ? 0 : 1); k++) {
    let at = all * k / n, i = 0
    while (i < len.length - 1 && at > len[i]) at -= len[i++]
    const f = at / len[i], a = pts[i], b = pts[i + 1]
    out.push([a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, r])
  }
  return out
}
const ring = Array.from({ length: 49 }, (_, i) => i === 48 ? [40, 22] : [22 + 18 * Math.cos(i * Math.PI / 24), 22 + 18 * Math.sin(i * Math.PI / 24)])
const SIGNS = {
  ok: [...along(ring, 3.77, 1.15), ...along([[14, 22.5], [19.8, 28.3], [30.5, 16.8]], 2.6, 1.75)],
  err: [...along(ring, 3.77, 1.15), ...along([[15.6, 15.6], [28.4, 28.4]], 2.6, 1.75), ...along([[28.4, 15.6], [15.6, 28.4]], 2.6, 1.75)],
  warn: [...along([[22, 4], [23.6, 5], [41, 35], [40, 38], [4, 38], [3, 35], [20.4, 5], [22, 4]], 3.75, 1.15), ...along([[22, 15.5], [22, 26]], 2.1, 1.9), [22, 32, 2.2]],
  file: [...along([[9, 3.500], [26, 3.500], [35, 12.5], [35, 40.500], [9, 40.500], [9, 3.500]], 3.7, 1.15), ...along([[15, 21], [29, 21]], 2.8, 1.6), ...along([[15, 29.500], [25, 29.500]], 2.5, 1.6)]
}
export const glyph = k => h`<svg class="gly ${k}" viewBox="0 0 44 44" aria-hidden="true">${SIGNS[k].map(([x, y, r], i) => h`<circle cx="${x.toFixed(2)}" cy="${y.toFixed(2)}" r="${r}" style="--d:${i * 9}ms"/>`)}</svg>`
