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
