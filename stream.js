// Where the written lines went: from each platform, past the tests, to where they ended.
// Every row of dots belongs to one task; bright dots move while its agent works.
import { h, icon, many, now } from './core.js?v=1b6b0837d3'
import { mark, midnight, mine, plat, tint } from './store.js?v=1b6b0837d3'

export const W1 = { span: 'all', hit: null }
const P = 7, SPANS = [['day', 'Today'], ['week', '7 days'], ['all', 'All']]
const END = { merged: ['Merged', 'check'], you: ['Waits for you', 'you'], work: ['In progress', 'clock'], drop: ['Dropped', 'x'] }
const MID = { backed: ['Tests pass', 'check'], open: ['Not proven', 'search'] }
let geo = null, raf = 0

const lines = t => t.changed.reduce((a, f) => a + f.add + f.del, 0)
function tasks() {
  const from = W1.span === 'day' ? midnight() : W1.span === 'week' ? now() - 7 * 86400 : 0
  return mine().filter(t => t.state !== 'queued' && t.phases.at(-1)[0] >= from && lines(t))
}
const endOf = t => t.undone || t.state === 'discarded' ? 'drop' : t.state === 'merged' ? 'merged' : t.state === 'running' ? 'work' : 'you'

function layout(W) {
  const ts = tasks(), sum = ts.reduce((a, t) => a + lines(t), 0)
  if (!ts.length) return null
  const rows = Math.max(16, Math.min(30, ts.length * 4))
  const l = ts.map(t => ({ t, n: Math.max(1, Math.round(lines(t) / sum * rows)), a: plat(t).id, m: t.verdict === 'backed' ? 'backed' : 'open', z: endOf(t) }))
  const X = [Math.min(170, W * .17), W * .46, W - Math.min(170, W * .17)]
  const col = (key, order, gap) => {
    const nodes = order.map(id => ({ id, n: l.filter(x => x[key] === id).reduce((a, x) => a + x.n, 0), used: 0 })).filter(n => n.n), H = nodes.reduce((a, n) => a + n.n * P, 0) + gap * (nodes.length - 1)
    return { nodes, H, gap }
  }
  const cols = [col('a', [...new Set(l.map(x => x.a))], 30), col('m', ['backed', 'open'], 54), col('z', ['merged', 'you', 'work', 'drop'], 42)], H = Math.max(...cols.map(c => c.H)) + 64
  for (const c of cols) { let y = (H - c.H) / 2 + 8; for (const n of c.nodes) { n.y = y; y += n.n * P + c.gap } }
  const strands = []
  const take = (i, id) => { const n = cols[i].nodes.find(n => n.id === id); return n.y + P * n.used++ + P / 2 }
  // Sort by where a strand goes next, so that fewer of them cross.
  const z = ['merged', 'you', 'work', 'drop'], m = ['backed', 'open'], left = [], right = []
  for (const x of [...l].sort((a, b) => m.indexOf(a.m) - m.indexOf(b.m) || z.indexOf(a.z) - z.indexOf(b.z))) for (let i = 0; i < x.n; i++) left.push({ x, y0: take(0, x.a) })
  cols[1].nodes.forEach(n => n.used = 0)
  for (const s of left) s.y1 = take(1, s.x.m)
  for (const s of left) { s.y2 = take(2, s.x.z); strands.push(s) }
  return { l, sum, W, H, X, cols, strands }
}

export function stream() {
  const g = geo = layout(geo?.W || 1000)
  const head = h`<div class="glide seg" role="group" aria-label="Period">${SPANS.map(([k, w]) => h`<button data-act="flowspan" data-v="${k}" aria-pressed="${W1.span === k}">${w}</button>`)}</div>`
  if (!g) return h`<section class="st1"><header><h2>Where the work went</h2><span class="push">${head}</span></header><p class="mute" style="padding:24px 0">No lines were written in this time.</p></section>`
  const n = f => g.l.filter(f).reduce((a, x) => a + lines(x.t), 0), pc = v => Math.round(v / g.sum * 100), merged = n(x => x.z === 'merged')
  const tag = (i, id, y, body, c = '') => h`<span class="st3 ${c}" data-k="${i}${id}" style="${i === 0 ? `right:${g.W - g.X[0] + 14}px` : i === 1 ? `left:${g.X[1]}px;translate:-50% 0` : `left:${g.X[2] + 14}px`};top:${y}px">${body}</span>`
  return h`<section class="st1"><header><h2>Where the work went</h2><span class="push">${head}</span></header>
    <p class="st2"><b class="num">${pc(merged)}<small>%</small></b><span class="mute">of ${many(g.sum, 'written line')} merged</span></p>
    <div class="st4" id="st4" style="height:${g.H}px"><canvas data-own></canvas>
      ${g.cols[0].nodes.map(x => tag(0, x.id, x.y + x.n * P / 2 - 15, h`${mark(x.id)}${plat(g.l.find(l => l.a === x.id).t).name.replace(' (practice)', '')}`))}
      ${g.cols[1].nodes.map(x => tag(1, x.id, x.y - 37, h`${icon(MID[x.id][1])}${MID[x.id][0]}`))}
      ${g.cols[2].nodes.map(x => tag(2, x.id, x.y + x.n * P / 2 - 15, h`${icon(END[x.id][1])}${END[x.id][0]}`, x.id))}
      ${W1.hit ? h`<span class="st5 glass" style="left:${W1.hit.x}px;top:${W1.hit.y}px"><b>${W1.hit.t.title}</b><small>${W1.hit.t.call}, ${many(lines(W1.hit.t), 'line')}</small></span>` : ''}</div>
    <dl class="st6"><div><dt>Tests pass</dt><dd class="num">${pc(n(x => x.m === 'backed'))}<small>%</small></dd></div><div><dt>Waits for you</dt><dd class="num">${n(x => x.z === 'you')}<small>lines</small></dd></div><div><dt>Dropped</dt><dd class="num">${pc(n(x => x.z === 'drop'))}<small>%</small></dd></div></dl></section>`
}

const ease = p => p * p * (3 - 2 * p)
const at = (s, x) => { const [a, b, c] = geo.X; return x <= b ? s.y0 + (s.y1 - s.y0) * ease(Math.max(0, (x - a) / (b - a))) : s.y1 + (s.y2 - s.y1) * ease(Math.min(1, (x - b) / (c - b))) }
const noise = (a, b) => { let n = Math.imul(a * 374761393 + b * 668265263 | 0, 1274126177); n = Math.imul(n ^ n >>> 13, 1103515245); return ((n ^ n >>> 16) >>> 0) / 4294967296 }

export function paintStream(changed) {
  const box = document.getElementById('st4')
  if (!box || !geo) return
  if (Math.abs(box.clientWidth - geo.W) > 1) { geo.W = box.clientWidth; return setTimeout(changed) }
  if (!raf) raf = requestAnimationFrame(frame)
}
function frame(time) {
  raf = 0
  const box = document.getElementById('st4'), cv = box?.querySelector('canvas'), g = geo
  if (!cv || !g?.strands) return
  const k = devicePixelRatio || 1, c = cv.getContext('2d'), css = getComputedStyle(cv), still = matchMedia('(prefers-reduced-motion:reduce)').matches, sec = still ? 0 : time / 1000
  if (cv.width !== Math.round(g.W * k) || cv.height !== Math.round(g.H * k)) { cv.width = Math.round(g.W * k); cv.height = Math.round(g.H * k) }
  c.setTransform(k, 0, 0, k, 0, 0); c.clearRect(0, 0, g.W, g.H)
  const dim = css.getPropertyValue('color'), red = css.getPropertyValue('outline-color'), bar = css.getPropertyValue('border-top-color'), [A, B, C] = g.X
  g.strands.forEach((s, r) => {
    const col = tint(s.x.t), busy = s.x.t.state === 'running', off = W1.hit && W1.hit.t.id !== s.x.t.id, drop = s.x.z === 'drop', go = sec * (busy ? 7 : 1.6)
    for (let x = A + 8, i = 0; x < C - 5; x += P, i++) {
      if (Math.abs(x - B) < 7) continue
      const v = noise(r + 1, Math.floor(i - go)), lit = v < (busy ? .3 : .17), y = at(s, x)
      c.globalAlpha = (off ? .22 : 1) * (lit ? .4 + noise(r + 9, Math.floor(i - go)) * .6 : 1)
      c.fillStyle = drop && x > B ? red : lit ? col : dim
      if (drop && x > B) c.fillRect(x, y - .7, 3, 1.4); else c.fillRect(x, y - 1.8, 3.6, 3.6)
    }
  })
  c.globalAlpha = 1
  g.cols.forEach((col, i) => col.nodes.forEach(n => { c.fillStyle = n.id === 'drop' ? red : bar; c.beginPath(); c.roundRect(g.X[i] - 1.5, n.y - 2, 3, n.n * P + 4, 1.5); c.fill() }))
  if (!still && !document.hidden) raf = requestAnimationFrame(frame)
}
/** The task under the pointer. */
export function streamAt(e) {
  const box = document.getElementById('st4')
  if (!box || !geo?.strands) return null
  const r = box.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top
  if (x < geo.X[0] || x > geo.X[2]) return null
  let best = null, d = 7
  for (const s of geo.strands) { const q = Math.abs(at(s, x) - y); if (q < d) { d = q; best = s } }
  return best && { t: best.x.t, x: Math.round(Math.min(geo.W - 130, Math.max(130, x))), y: Math.round(y) }
}
