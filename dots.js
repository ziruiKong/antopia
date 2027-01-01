// Amounts as columns of dots: one dot is a countable thing, the top of a column is darkest and it fades towards the line.
import { h } from './core.js?v=06a6512a7f'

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

/** Large figures set in points, thinning out towards the foot; units stay in type. */
const DIGITS = ['01110 10001 10001 10001 10001 10001 01110', '00100 01100 00100 00100 00100 00100 01110', '01110 10001 00001 00110 01000 10000 11111', '11110 00001 00001 01110 00001 00001 11110', '00010 00110 01010 10010 11111 00010 00010', '11111 10000 11110 00001 00001 10001 01110', '01110 10000 10000 11110 10001 10001 01110', '11111 00001 00010 00100 00100 01000 01000', '01110 10001 10001 01110 10001 10001 01110', '01110 10001 10001 01111 00001 00001 01110'].map(d => d.split(' '))
const PT = 5.6, pt = (x, y) => `M${x.toFixed(1)} ${y.toFixed(1)}h0`
export const figure = text => h`<span class="fg0" role="img" aria-label="${text}">${[...String(text).matchAll(/([\d,.]+)|([^\d\s,.]+)/g)].map(([, n, u]) => u ? h`<small aria-hidden="true">${u}</small>` : (() => {
  let x = 0; const row = Array(7).fill('')
  for (const c of n) {
    if (!/\d/.test(c)) { row[6] += pt(x + PT / 2, 6.5 * PT); x += PT * 1.7; continue }
    DIGITS[c].forEach((l, j) => [...l].forEach((o, i) => { if (o === '1') row[j] += pt(x + (i + .5) * PT, (j + .5) * PT) }))
    x += PT * 6.3
  }
  const w = x - PT * 1.3
  return h`<svg viewBox="0 0 ${w.toFixed(1)} ${PT * 7}" width="${w.toFixed(1)}" height="${PT * 7}" aria-hidden="true">${row.map((d, j) => h`<path d="${d}" stroke-width="${(5.24 - j * .28).toFixed(2)}" style="--d:${j * 34}ms"/>`)}</svg>`
})())}</span>`
const inks = (l, w, tall) => { const by = {}; for (const [t, x, y] of l) by[t] = (by[t] || '') + pt(x, y); return h`<svg class="ink0" viewBox="0 0 ${w} ${tall}" width="${w}" height="${tall}" aria-hidden="true">${Object.entries(by).map(([t, d]) => h`<path data-k="${t}" class="${t}" d="${d}"/>`)}</svg>` }
/** A small picture in points under a figure: columns of `n` points out of five; `tone` marks the ones the figure is about. */
export const mini = cols => inks(cols.flatMap(({ n, tone = 'ink' }, i) => Array.from({ length: Math.max(1, n) }, (_, j) => [n ? tone : 'none', i * 7 + 3.5, 30.5 - j * 6.6])), cols.length * 7, 34)
/** An amount as a field of points, five across and three up, filled from the foot. */
export const field = (n, tone = 'rev') => inks(Array.from({ length: 15 }, (_, i) => [i < n ? tone : 'rest', i % 5 * 7 + 3.5, 16.7 - Math.floor(i / 5) * 6.7]), 35, 20)
