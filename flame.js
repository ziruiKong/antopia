// One run as a flame graph: who worked, inside that what the model did and which tools ran,
// as wide as they took in time, in words or in money. Press a block to go into it.
import { count, dur, h, icon, money, now, plainly } from './core.js?v=84b3e4f361'
import { changed, plat } from './store.js?v=84b3e4f361'
import { ant } from './ant.js?v=84b3e4f361'

export const L = { by: 'time', at: null, q: '', run: '' }
const H = 27
let view = null, want = null, raf = 0

/** Agents hold their steps; a helper sits under the step that started it. */
function tree(spans, live) {
  const t = now(), end = s => s.t1 ?? (live ? t : s.t0), kids = {}
  for (const s of spans) if (s.kind !== 'user' && s.kind !== 'note' && !s.by) (kids[s.lane] ||= []).push(s)
  const ids = new Set(spans.map(s => s.id)), size = s => L.by === 'time' ? 0 : L.by === 'cost' ? s.cost || 0 : (s.tok?.[0] || 0) + (s.tok?.[1] || 0) + (s.tok?.[3] || 0)
  const make = (s, d) => {
    const n = { id: s.id, s, d, t0: s.t0, t1: end(s), kids: [], own: size(s) }
    if (kids[s.id]) { const g = lane(s.id, d + 1, s.label || 'Helper'); n.kids.push(g); n.t0 = Math.min(n.t0, g.t0); n.t1 = Math.max(n.t1, g.t1) }
    n.w = n.own + n.kids.reduce((a, k) => a + k.w, 0)
    return n
  }
  const lane = (key, d, name) => {
    const list = (kids[key] || []).slice().sort((a, b) => a.t0 - b.t0), g = { id: '@' + key, name, d, agent: true, kids: [], steps: list.filter(s => s.kind === 'tool').length }
    // Tools sit under what the model said before them, as a call sits under its caller.
    let up = null
    for (const s of list) {
      if (s.kind === 'model') { up = make(s, d + 1); g.kids.push(up) }
      else if (up) { const k = make(s, d + 2); up.kids.push(k); up.t1 = Math.max(up.t1, k.t1); up.w += k.w }
      else g.kids.push(make(s, d + 1))
    }
    g.t0 = Math.min(...g.kids.map(k => k.t0)); g.t1 = Math.max(...g.kids.map(k => k.t1)); g.w = g.kids.reduce((a, k) => a + k.w, 0)
    return g
  }
  const root = lane('main', 0, 'Run'), lost = Object.keys(kids).filter(l => l !== 'main' && !ids.has(l) && kids[l].length)
  for (const l of lost) { const g = lane(l, 1, 'Helper'); root.kids.push(g); root.t0 = Math.min(root.t0, g.t0); root.t1 = Math.max(root.t1, g.t1); root.w += g.w }
  // By time every block stands where it happened. By words or money they stand in a row, each as wide as its share.
  const put = (n, x) => { if (L.by === 'time') { n.a = n.t0; n.b = Math.max(n.t1, n.t0 + .02) } else { n.a = x; n.b = x + n.w; x += n.own || 0 }
    let c = n.a, reach = -Infinity
    for (const k of n.kids) { if (L.by === 'time') { // side by side work never covers each other
      k.shift = k.t0 < reach - .05 ? (n.kids.indexOf(k) ? 1 : 0) : 0; reach = Math.max(reach, k.t1) }
      put(k, L.by === 'time' ? 0 : x); x += k.w; c = k.b }
  }
  put(root, 0)
  return root
}
const flat = n => [n, ...n.kids.flatMap(flat)]
const nameOf = n => n.agent ? n.name : n.s.kind === 'model' ? plainly(n.s.label) || 'Thinking' : n.s.kind === 'wait' ? 'Waits for you' : n.s.cmd ? n.s.label : `${n.s.name} ${n.s.label}`.trim()
let rough = false
const worth = (n, v = n.b - n.a) => L.by === 'time' ? dur(v) : (rough ? '≈ ' : '') + (L.by === 'cost' ? v > 0 && v < .01 ? '$' + v.toPrecision(2) : money(v) : count(Math.round(v)))
/** Round steps for the ruler. */
function marks(a, b, start) {
  const len = b - a, raw = len / 7, p = 10 ** Math.floor(Math.log10(raw || 1)), step = L.by === 'time' ? [.1, .2, .5, 1, 2, 5, 10, 15, 30, 60, 120, 300, 600, 900, 1800, 3600, 7200, 14400, 43200, 86400].find(s => s >= raw) || raw : [1, 2, 5, 10].map(k => k * p).find(s => s >= raw)
  const out = []
  for (let x = start + Math.ceil((a - start) / step - 1e-9) * step; x < b; x += step) out.push(x)
  return out
}

/** `t` is the task when it is one of ours, else null for a past session. */
export function flame(spans, live, t) {
  const run = t?.id || spans[0]?.id
  if (L.run !== run) { L.run = run; L.at = null; L.q = ''; view = want = null }
  rough = spans.some(s => s.guess)
  const root = tree(spans, live)
  if (!root.kids.length) return ''
  root.name = t ? t.call : 'Run'
  const all = flat(root), has = { time: true, tokens: spans.some(s => s.tok), cost: spans.some(s => s.cost) }
  if (!has[L.by]) { L.by = 'time'; return flame(spans, live, t) }
  const at = all.find(n => n.id === L.at) || root, path = []
  for (let n = at; n; n = all.find(p => p.kids.includes(n))) path.unshift(n)
  want = [at.a, Math.max(at.b, at.a + 1e-6)]
  if (!view) view = want.slice()
  const q = L.q.trim().toLowerCase(), hits = q ? new Set(all.filter(n => nameOf(n).toLowerCase().includes(q) || n.s?.input?.toLowerCase?.().includes(q)).map(n => n.id)) : null
  const [a, b] = view, X = v => (v - a) / (b - a) * 100, deep = Math.max(...all.map(n => n.d)) + 1
  const tok = spans.reduce((x, s) => x + (s.tok ? s.tok[0] + s.tok[1] + s.tok[3] : 0), 0), cost = spans.reduce((x, s) => x + (s.cost || 0), 0), start = L.by === 'time' ? root.a : 0
  const shown = all.filter(n => n.b > a && n.a < b && (n.b - n.a) / (b - a) > .0006 || n === root)
  return h`<section class="flame" data-k="flame"><header>${icon('flame')}<h2>${t ? t.title : 'This turn'}</h2>${live ? h`<span class="bdg s info"><i class="ring run"></i>Live</span>` : ''}<span class="push num mute small">${[dur(root.t1 - root.t0), tok && (rough ? '≈ ' : '') + count(tok) + ' tokens', cost && (rough ? '≈ ' : '') + money(cost)].filter(Boolean).join(' · ')}</span></header>
    <div class="fbar"><div class="glide seg">${['time', 'tokens', 'cost'].map(k => h`<button data-act="flameby" data-v="${k}" aria-pressed="${L.by === k}" ${has[k] ? '' : h`disabled title="${k === 'cost' ? 'No list price is known for this model' : 'This agent does not report it'}"`}>${k[0].toUpperCase() + k.slice(1)}</button>`)}</div>
      <nav class="fcr" aria-label="Zoom">${path.map((n, i) => h`${i ? icon('right') : ''}<button data-act="flameto" data-id="${n.id}" class="cut" ${n === at ? h`aria-current="true"` : ''}>${i ? nameOf(n) : 'Run'}</button>`)}${path.length === 1 ? h`<span class="mute small">Click a block to zoom in</span>` : ''}</nav>
      <span class="push fq">${icon('search')}<input type="text" id="flameq" data-in="flameq" placeholder="Search" value="${L.q}" aria-label="Search the steps">${hits ? h`<span class="num mute small">${hits.size}</span>` : ''}</span></div>
    <div class="ftime" aria-hidden="true">${marks(a, b, start).map(m => h`<i data-k="${m.toFixed(3)}" style="left:${X(m).toFixed(3)}%"><span class="num">${m - start < 1e-9 ? '0' : worth(null, m - start)}</span></i>`)}</div>
    <div class="fstack" style="height:${deep * H + 6}px">${marks(a, b, start).map(m => h`<u data-k="u${m.toFixed(3)}" style="left:${X(m).toFixed(3)}%"></u>`)}${shown.map(n => block(n, X, hits, at, t))}${live && L.by === 'time' ? h`<b class="nowl" style="left:${Math.min(100, X(now())).toFixed(3)}%"></b>` : ''}</div>
    <p class="fkey small mute"><span><i class="f-agent"></i>Agent</span><span><i class="f-model"></i>Model</span><span><i class="f-tool"></i>Tool</span><span><i class="f-wait"></i>Waits for you</span><span><i class="f-bad"></i>Failed</span>${rough ? h`<span class="push" title="Counted from the text of each step and priced as the platform's usual model. Its hidden instructions are not known, so the real number is higher.">${t?.engine === 'demo' ? 'Practice agents use no tokens. This is what the same work would take.' : '≈ is an estimate, this agent reports no tokens'}</span>` : ''}</p></section>`
}
function block(n, X, hits, at, t) {
  const l = Math.max(-2, X(n.a)), r = Math.min(102, X(n.b)), w = Math.max(0, r - l), kind = n.agent ? 'agent' : n.s.ok === false && n.s.kind === 'tool' ? 'bad' : n.s.kind
  const lead = n.agent ? h`<span class="fant">${ant(n.name === 'Run' ? 'Formica' : n.name, 13)}</span>` : n.s.kind === 'model' ? t ? plat(t).mark : icon('model') : icon(n.s.kind === 'wait' ? 'lock' : n.s.cmd ? 'terminal' : /Read|Edit|Write/.test(n.s.name) ? 'file' : 'gear')
  return h`<button class="fb f-${kind} ${n.s && n.s.t1 == null && !n.agent ? 'open1' : ''} ${hits && !hits.has(n.id) ? 'dim' : ''} ${n === at && L.at ? 'at' : ''}" data-k="${n.id}" data-act="flamein" data-id="${n.id}" style="left:${l.toFixed(3)}%;width:${w.toFixed(3)}%;top:${(n.d) * H}px" data-tip="${nameOf(n).slice(0, 120)}, ${worth(n)}">${w > 2.4 ? lead : ''}${w > 5 ? h`<span class="cut">${nameOf(n)}</span>` : ''}${w > 9 ? h`<small class="num">${worth(n)}</small>` : ''}</button>`
}
/** Zooming glides from where you are to where you go. */
export function paintFlame() {
  if (!want || !view || raf || !document.querySelector('.flame')) return
  if (Math.abs(view[0] - want[0]) + Math.abs(view[1] - want[1]) < (want[1] - want[0]) * 1e-4) { view = want.slice(); return }
  if (matchMedia('(prefers-reduced-motion:reduce)').matches || document.hidden) { view = want.slice(); return changed() }
  const from = view.slice(), t0 = performance.now()
  const go = t => {
    const p = Math.min(1, (t - t0) / 420), q = 1 - (1 - p) ** 4, wa = Math.log(from[1] - from[0]), wb = Math.log(want[1] - want[0]), w = Math.exp(wa + (wb - wa) * q)
    // The width changes by the same factor each moment, so going in and out feel alike.
    const k = Math.abs(wb - wa) < 1e-6 ? q : (w - Math.exp(wa)) / (Math.exp(wb) - Math.exp(wa)), a = from[0] + (want[0] - from[0]) * k
    view = p === 1 ? want.slice() : [a, a + w]
    raf = p < 1 ? requestAnimationFrame(go) : 0
    changed()
  }
  raf = requestAnimationFrame(go)
}
export const FLAME = {
  flameby: (e, d) => { L.by = d.v; L.at = null; view = null; changed() },
  flameto: (e, d) => { L.at = d.id.startsWith('@main') ? null : d.id; changed() },
  /** First press goes in; on the block you are in, one step out. */
  flamein(e, d, sel) { const same = L.at === d.id; if (!d.id.startsWith('@')) sel(d.id); L.at = same || d.id === '@main' ? null : d.id; changed() },
}
