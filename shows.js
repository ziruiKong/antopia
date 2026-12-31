// What an answer draws beside its words: charts made of dots, cards, a timeline, and small pages you can try out.
// An agent writes them as fenced blocks. What can't be read stays visible as the text it is.
import { h, icon } from './core.js?v=efb9eed693'
import { S } from './store.js?v=efb9eed693'
import { DRAWN1 } from './mdown.js?v=efb9eed693'
import { page1 } from './deck.js?v=efb9eed693'

const num = v => typeof v === 'number' && Number.isFinite(v)
const say = (v, unit = '') => (Math.abs(v) >= 1e4 ? new Intl.NumberFormat('en', { notation: 'compact', maximumFractionDigits: 1 }).format(v) : String(+v.toFixed(2))) + (unit && (/^[%°]/.test(unit) ? unit : ' ' + unit))
const word = v => String(v ?? '').slice(0, 300)
const web = u => /^https?:\/\//i.test(u || '') ? u : ''
const TONES = ['a', 'b', 'c', 'd', 'e', 'f']
/** Reads a block. While it is still being written its place is kept. */
const read = draw => (src, of, whole) => {
  if (!whole) return h`<div class="sw0" aria-hidden="true">${[...Array(5)].map((_, i) => h`<i style="--i:${i}"></i>`)}</div>`
  try { return draw(JSON.parse(src), of) || null } catch { return null }
}

function legend(l) { return l.length > 1 ? h`<ul class="sw2">${l.map((s, i) => h`<li><i class="tn-${TONES[i]}"></i>${s.name}</li>`)}</ul>` : '' }
function frame(d, l, body, key, x, unit) {
  const as = S.wide[key]
  return h`<figure class="sw1" data-k="${key}"><figcaption><b>${word(d.title) || l[0].name || 'Chart'}</b>${d.type === 'share' ? '' : legend(l)}<button type="button" class="tool push" data-act="wide" data-id="${key}" data-was="" aria-pressed="${!!as}" aria-label="${as ? 'Show the chart' : 'Show the numbers'}" title="${as ? 'Show the chart' : 'Show the numbers'}">${icon(as ? 'cost' : 'list')}</button></figcaption>
    ${as ? h`<div class="mdt"><table><thead><tr><th></th>${l.map(s => h`<th class="num" style="text-align:right">${s.name || word(d.title)}</th>`)}</tr></thead><tbody>${x.map((w, i) => h`<tr><td>${w}</td>${l.map(s => h`<td class="num" style="text-align:right">${num(s.data[i]) ? say(s.data[i], unit) : ''}</td>`)}</tr>`)}</tbody></table></div>` : body}</figure>`
}
/** The next even number up, so that little of the height stays empty. */
const round = v => { const e = 10 ** Math.floor(Math.log10(v)); return [1, 1.2, 1.6, 2, 3, 4, 5, 6, 8, 10].map(m => m * e).find(m => m >= v - 1e-9) }
const W = 640, H = 220, L = 44, R = 12, T = 14, B = 26
function scale(l) {
  const all = l.flatMap(s => s.data).filter(num), hi = round(Math.max(...all, 0) || 1), lo = Math.min(...all, 0) < 0 ? -round(-Math.min(...all)) : 0
  return [lo, hi, v => T + (H - T - B) * (1 - (v - lo) / (hi - lo))]
}
const axis = (lo, hi, y, unit) => [lo, ...(lo < 0 ? [0] : [(lo + hi) / 2]), hi].map(v => h`<line x1="${L}" x2="${W - R}" y1="${y(v)}" y2="${y(v)}" class="${v === 0 ? 'z' : ''}"/><text x="${L - 8}" y="${y(v) + 4}" text-anchor="end">${say(v, unit === '%' ? '%' : '')}</text>`)
const names = (x, at) => { const step = Math.ceil(x.length / 9); return x.map((w, i) => i % step ? '' : h`<text x="${at(i)}" y="${H - 7}" text-anchor="middle">${w.length > 14 ? w.slice(0, 13) + '…' : w}</text>`) }
/** What stands above a place on the chart while you point at it. */
function tip(cx, i, x, l, unit) {
  const w = 26 + 7 * Math.max(x[i].length, ...l.map(s => (s.name || '').length + say(s.data[i] ?? 0, unit).length + 3)), tx = Math.max(L, Math.min(W - R - w, cx - w / 2))
  return h`<g class="tp" transform="translate(${tx.toFixed(1)} 0)"><rect width="${w}" height="${22 + l.length * 17}" rx="7"/><text x="11" y="16" class="m">${x[i]}</text>${l.map((s, k) => num(s.data[i]) ? h`<text x="11" y="${33 + k * 17}">${l.length > 1 ? h`<tspan class="tx-${TONES[k]}">● </tspan>${s.name} ` : ''}<tspan class="v">${say(s.data[i], unit)}</tspan></text>` : '')}</g>`
}

function chart(d, of) {
  const x = (d.x || []).slice(0, 60).map(word), unit = word(d.unit).slice(0, 12), l = (d.series || []).slice(0, 6).map(s => ({ name: word(s.name), data: (s.data || []).slice(0, 60).map(Number) }))
  if (!x.length || !l.length || !l.some(s => s.data.some(num))) return null
  const key = `sw${of?.id || ''}${of?.span || ''}${of ? of.n++ : word(d.title)}`
  if (d.type === 'share') {
    const v = x.map((_, i) => Math.max(0, l[0].data[i] || 0)), sum = v.reduce((a, b) => a + b, 0)
    if (!sum || x.length > 6) return null
    // A hundred dots, each one part in a hundred. What rounding leaves over goes to the largest rests.
    const raw = v.map(n => n / sum * 100), n = raw.map(Math.floor)
    raw.map((r, i) => [r - n[i], i]).sort((a, b) => b[0] - a[0]).slice(0, 100 - n.reduce((a, b) => a + b, 0)).forEach(([, i]) => n[i]++)
    const cells = n.flatMap((c, i) => Array(c).fill(i))
    return frame(d, l, h`<div class="sw3"><svg viewBox="0 0 200 200" role="img" aria-label="${x.map((w, i) => `${w} ${n[i]}%`).join(', ')}">${cells.map((c, i) => h`<circle class="fl-${TONES[c]}" cx="${10 + 20 * (i % 10)}" cy="${10 + 20 * Math.floor(i / 10)}" r="6.500" style="--i:${i}"/>`)}</svg><ul>${x.map((w, i) => h`<li><i class="tn-${TONES[i]}"></i><span>${w}</span><b class="num">${raw[i] < 1 && raw[i] ? '<1' : Math.round(raw[i])}%</b><small class="mute num">${say(v[i], unit)}</small></li>`)}</ul></div>`, key, x, unit)
  }
  const [lo, hi, y] = scale(l), wide = (W - L - R) / x.length, at = i => L + wide * (i + .5)
  let art
  if (d.type === 'line') art = l.map((s, k) => {
    const p = s.data.map((v, i) => num(v) && i < x.length ? [at(i), y(v)] : null), seg = p.map((q, i) => q && `${i && p[i - 1] ? 'L' : 'M'}${q[0].toFixed(1)} ${q[1].toFixed(1)}`).filter(Boolean).join('')
    return h`<path class="ln-${TONES[k]}" d="${seg}"/>${x.length <= 24 ? p.map(q => q && h`<circle class="pt-${TONES[k]}" cx="${q[0]}" cy="${q[1]}" r="3.500"/>`) : ''}`
  })
  else {      // columns of dots; each dot is the same amount for every column
    const cols = Math.min(4, Math.max(1, Math.floor(wide * .72 / l.length / 7))), p = 7, rows = Math.floor((H - T - B) / p), one = (hi - lo) / rows / cols
    art = l.map((s, k) => s.data.slice(0, x.length).map((v, i) => {
      if (!num(v) || !v) return ''
      const n = Math.max(1, Math.round(Math.abs(v) / one)), x0 = at(i) - (l.length * cols * p + (l.length - 1) * 3) / 2 + k * (cols * p + 3) + p / 2
      return h`<path class="ln-${TONES[k]} dt" d="${[...Array(n)].map((_, j) => `M${(x0 + j % cols * p).toFixed(1)} ${(y(0) - Math.sign(v) * (Math.floor(j / cols) + .5) * p).toFixed(1)}h0`).join('')}"/>`
    }))
  }
  return frame(d, l, h`<svg class="sw4" viewBox="0 0 ${W} ${H}" role="img" aria-label="${word(d.title)}">${axis(lo, hi, y, unit)}${names(x, at)}${art}${x.map((_, i) => h`<g class="ht"><rect class="hit" x="${L + wide * i}" y="0" width="${wide}" height="${H}"/>${d.type === 'line' ? h`<line class="cr" x1="${at(i)}" x2="${at(i)}" y1="${T}" y2="${H - B}"/>` : ''}${tip(at(i), i, x, l, unit)}</g>`)}</svg>`, key, x, unit)
}

const list = d => (Array.isArray(d) ? d : d.items || []).slice(0, 24)
function cards(d) {
  const l = list(d)
  return l.length ? h`<div class="sw5">${d.title ? h`<b>${word(d.title)}</b>` : ''}<div>${l.map((c, i) => { const u = web(c.link), in_ = h`${c.tag ? h`<small>${word(c.tag)}</small>` : ''}${c.value != null && c.value !== '' ? h`<strong class="num">${word(c.value)}</strong>` : ''}<b>${word(c.title)}</b>${c.text ? h`<p>${word(c.text)}</p>` : ''}`
    return u ? h`<a data-k="${i}" href="${u}" target="_blank" rel="noreferrer noopener">${in_}${icon('out')}</a>` : h`<article data-k="${i}">${in_}</article>` })}</div></div>` : null
}
function timeline(d) {
  const l = list(d)
  return l.length ? h`<ol class="sw6">${l.map((c, i) => h`<li data-k="${i}" class="${c.done ? 'on' : ''}"><i>${c.done ? icon('check') : ''}</i><small class="num">${word(c.when)}</small><b>${word(c.title)}</b>${c.text ? h`<p>${word(c.text)}</p>` : ''}</li>`)}</ol>` : null
}
Object.assign(DRAWN1, {
  chart: read(chart), cards: read(cards), timeline: read(timeline),
  widget(src, of, whole) {
    if (!whole) return read(null)('', of, false)
    if (!of?.span) return null
    const n = of.w = (of.w ?? -1) + 1, key = `wd${of.id}${of.span}${n}`
    return h`<div class="sw7" data-k="${key}">${page1(`/api/widget?id=${encodeURIComponent(of.id)}&span=${encodeURIComponent(of.span)}&n=${n}`, key)}</div>`
  },
})
