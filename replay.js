// One goal played back: what each agent was doing at every moment, and what
// they sent each other. The line above and the messages below share one clock.
import { empty } from './void.js?v=abd96cabd5'
import { h, icon, many, now, plainly } from './core.js?v=6fda234961'
import { S, agent, face, mine, openTask, tint } from './store.js?v=c024a580d3'

export const Y = { at: null, goal: null, play: null, w: 0 }
const LANE = 62, GAP = 5, ASKED = new Set()
const base = p => String(p || '').split(/[\\/]/).at(-1)
const mmss = s => { s = Math.max(0, Math.round(s)); const m = Math.floor(s / 60), hr = Math.floor(m / 60); return hr ? `${hr}:${String(m % 60).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}` : `${m}:${String(s % 60).padStart(2, '0')}` }
const cut = (s, n) => (s = plainly(String(s || '')).replace(/[`*#]/g, '').replace(/\s+/g, ' ').trim(), s.length > n ? s.slice(0, n - 1).trimEnd() + '…' : s)
const TEST = /\b(unittest|pytest|jest|vitest|mocha|tests?)\b/i

export const goals = () => [...new Map(mine().filter(t => t.state !== 'discarded').map(t => [t.goal?.id || t.id, t.goal?.text || t.title]))]
function cast() {
  const l = goals(), id = l.some(g => g[0] === Y.goal) ? Y.goal : l.at(-1)?.[0]
  return [id, mine().filter(t => t.state !== 'discarded' && (t.goal?.id || t.id) === id && t.phases.some(p => p[1] !== 'queued')).slice(0, 7)]
}
/** Tool calls of one task, with their times. The page asks for the full record once. */
function steps(t) {
  const f = S.full[t.id]
  if (!f && !ASKED.has(t.id)) { ASKED.add(t.id); openTask(t.id) }
  const l = f ? f.spans.filter(s => s.kind === 'tool' && s.lane === 'main').map(s => ({ id: s.id, name: s.name, label: s.label, a: s.t0, b: s.t1, ok: s.ok, out: s.out, test: s.check === 'test' }))
    : (t.trail || []).map(([id, , name, label, a, b, ok]) => ({ id, name, label, a, b, ok }))
  return l.sort((x, y) => x.a - y.a)
}
/** When it worked and when it stood still. */
const spells = t => t.phases.map(([a, st], i) => ({ a, b: t.phases[i + 1]?.[0] ?? (['running', 'waiting'].includes(st) ? now() : a), st, open: !t.phases[i + 1] })).filter(p => ['running', 'waiting'].includes(p.st))

/** Real time to shown time: stretches where nobody worked shrink to a few seconds. */
function clockOf(from, busy) {
  const l = []
  for (const [a, b] of busy.sort((x, y) => x[0] - y[0])) l.length && a <= l.at(-1)[1] + GAP ? l.at(-1)[1] = Math.max(l.at(-1)[1], b) : l.push([a, b])
  const parts = []; let v = 0, was = from
  for (const [a, b] of l) {
    if (a > was) { const g = Math.min(GAP, a - was); parts.push([was, a, v, v + g]); v += g }
    parts.push([a, b, v, v + b - a]); v += b - a; was = b
  }
  const to = t => { const p = parts.find(p => t <= p[1]) || parts.at(-1); return p ? p[1] === p[0] ? p[2] : p[2] + Math.max(0, Math.min(1, (t - p[0]) / (p[1] - p[0]))) * (p[3] - p[2]) : 0 }
  const back = x => { const p = parts.find(p => x <= p[3]) || parts.at(-1); return p ? p[3] === p[2] ? p[0] : p[0] + Math.max(0, Math.min(1, (x - p[2]) / (p[3] - p[2]))) * (p[1] - p[0]) : from }
  return { to, back, end: v, cuts: parts.filter(p => p[1] - p[0] > (p[3] - p[2]) + 20) }
}

function story(ts, sw) {
  const ev = [], on = (t, x) => ts.filter(o => o.id !== t.id && spells(o).some(s => s.a <= x && s.b >= x))
  const lead = sw && ts.find(t => t.call === sw.lead)
  if (sw && lead) { ev.push({ t: sw.t, from: 'you', to: lead.id, text: sw.goal, k: 'g' }); ev.push({ t: ts[0].created - .01, from: lead.id, to: lead.id, text: 'Divides the work', k: 'plan', href: null }) }
  for (const t of ts) {
    const run = t.phases.find(p => p[1] === 'running')
    if (run && !t.helper) ev.push({ t: run[0], from: lead ? lead.id : 'you', to: t.id, text: lead === t ? 'Takes ' + t.title[0].toLowerCase() + t.title.slice(1) : t.title, k: 's' + t.id, task: t.id, open: true })
    let edits = null
    for (const s of steps(t)) {
      if (['Edit', 'MultiEdit', 'Write'].includes(s.name)) {
        if (edits) { if (!edits.files.includes(base(s.label))) edits.files.push(base(s.label)) } else ev.push(edits = { t: s.a, from: t.id, to: t.id, files: [base(s.label)], k: 'e' + s.id, task: t.id })
        continue
      }
      if (!['Bash', 'PowerShell', 'Check'].includes(s.name)) continue
      if (s.test ?? TEST.test(s.label)) {
        edits = null
        ev.push({ t: s.a, from: t.id, to: 'tests', text: s.label, code: true, k: 't' + s.id, task: t.id })
        const n = String(s.out || '').match(/Ran (\d+) test|(\d+) passed/)
        if (s.b != null) ev.push({ t: s.b, from: 'tests', to: t.id, back: true, ok: s.ok !== false, text: s.ok === false ? 'Not all pass' : n ? `${n[1] || n[2]} tests pass` : 'Pass', k: 'r' + s.id, task: t.id })
      } else if (/^\s*git\b/.test(s.label)) { edits = null; ev.push({ t: s.a, from: t.id, to: 'git', text: s.label, code: true, ok: s.ok !== false, k: 'c' + s.id, task: t.id }) }
    }
    t.phases.forEach(([a, st], i) => {
      const was = t.phases[i - 1]?.[1]
      if (st === 'waiting') ev.push({ t: a, from: t.id, to: 'you', text: i === t.phases.length - 1 && t.pending[0]?.kind === 'question' ? 'Asks you' : 'Needs you', k: 'w' + t.id + i, task: t.id, need: true })
      if (was === 'waiting' && st === 'running') ev.push({ t: a, from: 'you', to: t.id, back: true, text: 'Answered', k: 'a' + t.id + i, task: t.id })
      if (st === 'review' || st === 'over' && !t.helper) ev.push({ t: a, from: t.id, to: 'you', text: 'Finished', k: 'f' + t.id + i, task: t.id })
      if (st === 'failed') ev.push({ t: a, from: t.id, to: 'you', text: 'Failed', ok: false, k: 'f' + t.id + i, task: t.id })
      if (st === 'merged') ev.push({ t: a, from: t.auto?.merged ? t.id : 'you', to: 'git', text: t.auto?.merged ? 'Merged by itself' : 'Merged', ok: true, k: 'm' + t.id + i, task: t.id })
    })
  }
  for (const e of S.room) {
    const t = ts.find(t => t.id === e.from_id)
    if (e.kind === 'you') { for (const id of (e.tos || []).filter(id => ts.some(t => t.id === id)).slice(0, 3)) ev.push({ t: e.t, from: 'you', to: id, text: e.text, k: e.id + id, task: id }); continue }
    if (!t || ['join', 'done', 'hand'].includes(e.kind)) continue
    if (e.to_id) ts.some(o => o.id === e.to_id) && ev.push({ t: e.t, from: t.id, to: e.to_id, text: e.text, back: !!e.re, k: e.id, task: t.id })
    else { const o = on(t, e.t); o.length ? ev.push({ t: e.t, from: t.id, to: o.map(x => x.id), text: e.text, k: e.id, task: t.id }) : ev.push({ t: e.t, from: t.id, to: t.id, text: e.text, k: e.id, task: t.id }) }
  }
  return ev.sort((a, b) => a.t - b.t)
}

/** A line that rises for work and rises further for a tool, with rounded shoulders. */
function wave(pts, floor) {
  let d = `M${pts[0][0].toFixed(1)} ${floor}`, y = floor
  const step = (x, to, room) => { if (to === y) return; const r = Math.min(5, Math.abs(to - y) / 2, Math.max(.1, room / 2)), s = Math.sign(to - y); d += `L${(x - r).toFixed(1)} ${y}Q${x.toFixed(1)} ${y} ${x.toFixed(1)} ${(y + s * r).toFixed(1)}L${x.toFixed(1)} ${(to - s * r).toFixed(1)}Q${x.toFixed(1)} ${to} ${(x + r).toFixed(1)} ${to}`; y = to }
  pts.forEach(([a, b, l], i) => step(a + (i ? 0 : 5), l, Math.min(b - a, i ? pts[i - 1][1] - pts[i - 1][0] : 99)))
  const end = pts.at(-1)[1]; step(end, floor, end - pts.at(-1)[0])
  return d
}
/** The stretches of one spell: thinking, and tools; those too short to see join their neighbour. */
function hills(sp, st, X, y) {
  const out = [], a = X(sp.a), b = Math.max(X(sp.b), a + 4), l = []
  for (const s of st.filter(s => s.a >= sp.a - .5 && s.a <= sp.b - (sp.open ? 0 : .7))) { const p = X(s.a), q = Math.max(X(Math.min(s.b ?? sp.b, sp.b)), p + 3); l.length && p - l.at(-1).q < 5 ? (l.at(-1).q = Math.max(q, l.at(-1).q), l.at(-1).n++) : l.push({ p: Math.max(p, a), q, n: 1, s }) }
  let x = a
  for (const t of l) { if (t.p - x > 2) out.push([x, t.p, y - 24]); else t.p = x; if (t.q > t.p) out.push([t.p, t.q = Math.min(t.q, b), y - 42, t]); x = t.q }
  if (b - x > 2 || !out.length) out.push([x, b, y - 24])
  return out
}

export function replay() {
  const [id, ts] = cast()
  if (!ts.length) return empty({ k: 'replay', part: true, title: 'Nothing to play back yet', text: 'Once agents start on a goal, you can watch it here moment by moment.' })
  const sw = S.swarms.find(s => s.id === ts[0].swarm), st = new Map(ts.map(t => [t.id, steps(t)])), sp = new Map(ts.map(t => [t.id, spells(t)]))
  const from = Math.min(sw && sw.t > ts[0].created - 600 ? sw.t : Infinity, ...ts.map(t => sp.get(t.id)[0]?.a ?? t.created)), live = ts.some(t => t.state === 'running')
  const busy = [...sp.values()].flat().map(s => s.st === 'running' ? [s.a, s.b] : [s.a, Math.min(s.b, s.a + GAP)])
  if (sw && from === sw.t) busy.push([sw.t, ts[0].created])
  const ev = story(ts, sw), C = clockOf(from, [...busy, ...ev.map(e => [e.t, e.t])]), end = Math.max(C.end, 1)
  Object.assign(Y, { end, live })
  const at = Y.at == null ? end : Math.min(Y.at, end), real = C.back(at), W = Math.max(520, (Y.w || 1000) - 148 - 18), full = live ? end * 1.12 : end, X = t => C.to(t) / full * W, px = at / full * W
  const tools = [...st.values()].flat().filter(s => s.a <= real).length, H = (ts.length + 1) * LANE + 8
  const tick = [1, 2, 5, 10, 15, 30, 60, 120, 300, 600, 900, 1800, 3600].find(n => full / n <= W / 105) || 7200
  const lanes = ts.map((t, i) => {
    const y = (i + 2) * LANE - 6, mineSt = st.get(t.id), spl = sp.get(t.id), nowIn = spl.find(s => s.a <= real && (s.open && Y.at == null || s.b > real)), tool = nowIn?.st === 'running' && mineSt.findLast(s => s.a <= real && (s.b == null || s.b >= real))
    const word = nowIn?.st === 'waiting' ? 'Waits for you' : tool ? tool.name === 'Bash' ? 'Runs a command' : `${tool.name} ${base(tool.label)}` : nowIn ? 'Thinking' : spl[0] && spl[0].a > real ? 'Not started' : 'Idle'
    const o = t.after?.length ? ts.findIndex(x => x.id === t.after.at(-1)) : sw && sw.lead !== t.call ? ts.findIndex(x => x.call === sw.lead) : -1, sx = spl[0] ? X(spl[0].a) : 0, oy = o < 0 ? LANE - 6 : (o + 2) * LANE - 6
    const runs = spl.filter(s => s.st === 'running').map(s => [s, hills(s, mineSt, X, y)])
    return { t, y, word, busy: !!nowIn, svg: h`<g style="--b:${tint(t)}"><path class="rw0" d="M${sx.toFixed(1)} ${oy}V${y - 4}"/>${runs.map(([, r]) => { const d = wave(r, y); return h`<path class="rwf" d="${d}Z"/><path class="rwl" d="${d}"/>` })}${spl.filter(s => s.st === 'waiting').map(s => h`<path class="rww" d="M${X(s.a).toFixed(1)} ${y - 12}H${Math.max(X(s.b), X(s.a) + 6).toFixed(1)}"/>`)}<circle class="rwc" cx="${sx.toFixed(1)}" cy="${y}" r="3"/></g>`,
      tags: runs.flatMap(([, r]) => r).filter(r => r[3] && r[1] - r[0] > 34).map(([a, b, , k]) => h`<span class="rwt" style="left:${a.toFixed(1)}px;top:${y - 40}px;width:${(b - a).toFixed(1)}px;--b:${tint(t)}" title="${k.s.name} ${k.s.label}${k.n > 1 ? `, and ${k.n - 1} more` : ''}">${k.n > 1 && b - a > 74 ? `${k.n} steps` : ['Bash', 'PowerShell'].includes(k.s.name) ? cut(k.s.label, 40) : base(k.s.label) || k.s.name}</span>`) }
  })
  const G = goals()
  return h`<section class="rp1" id="rp">
    <header>${S.old?.pick || (G.length > 1 ? h`<label class="sel rpw" title="${G.find(g => g[0] === id)?.[1]}"><b class="cut">${G.find(g => g[0] === id)?.[1]}</b><span class="small mute num">${G.findIndex(g => g[0] === id) + 1} of ${G.length}</span><select data-pick="replay" aria-label="Which goal">${G.map(([g, w]) => h`<option value="${g}" ${g === id ? 'selected' : ''}>${cut(w, 80)}</option>`)}</select>${icon('down')}</label>` : h`<b class="cut" title="${G.find(g => g[0] === id)?.[1]}">${G.find(g => g[0] === id)?.[1]}</b>`)}<span class="push row small mute num"><span class="nob"><b>${tools}</b> ${tools === 1 ? 'tool call' : 'tool calls'}</span>${Y.at != null && live ? h`<button class="link" data-act="rplive">Back to now</button>` : ''}<button class="btn small" data-act="rpplay">${icon(Y.play ? 'pause' : 'play')}${Y.play ? 'Pause' : 'Play'}</button></span></header>
    <div class="rp2"><div class="rpn"><div class="rpy" style="height:${LANE}px"><span class="youp">${icon('you')}</span><b>You</b></div>${lanes.map(l => h`<a href="#/task/${l.t.id}/trace" data-k="${l.t.id}" style="height:${LANE}px">${face(l.t)}<span><b>${l.t.call}</b><small class="cut ${l.busy ? 'on' : ''}" style="--b:${tint(l.t)}">${l.word}</small></span></a>`)}</div>
      <div class="rpc" id="rpc" role="slider" tabindex="0" aria-label="Moment shown" aria-valuemin="0" aria-valuemax="${Math.round(end)}" aria-valuenow="${Math.round(at)}" aria-valuetext="${mmss(real - from)}" style="height:${H + 26}px">
        <svg width="${W}" height="${H}" aria-hidden="true">${Array.from({ length: Math.floor(full / tick) }, (_, i) => h`<path class="rpg" d="M${((i + 1) * tick / full * W).toFixed(1)} 0V${H - 8}"/>`)}${[0, ...ts].map((_, i) => h`<path class="rpb" d="M0 ${(i + 1) * LANE - 6}H${W}"/>`)}${lanes.map(l => l.svg)}</svg>${lanes.map(l => l.tags)}
        <div class="rpv" style="left:${px.toFixed(1)}px"></div>
        ${C.cuts.map(c => { const x = (c[2] + c[3]) / 2 / full * W; return h`<i class="rpx" style="left:${x.toFixed(1)}px" title="Nobody worked for ${mmss(c[1] - c[0])}"></i>` })}
        <div class="rpt num">${Array.from({ length: Math.floor(full / tick) + 1 }, (_, i) => { const x = i * tick / full * W; return Math.abs(x - px) < 42 || x > W - 14 || i * tick > end ? '' : h`<span style="left:${x.toFixed(1)}px">${mmss(C.back(i * tick) - from)}</span>` })}<b style="left:${Math.max(16, Math.min(W - 16, px)).toFixed(1)}px">${mmss(real - from)}</b></div>
        <div class="rph" style="left:${px.toFixed(1)}px"></div></div></div></section>
    ${sequence(ts, ev, real, from)}`
}

function sequence(ts, ev, real, from) {
  const who = [{ id: 'you', name: 'You', ic: icon('you') }, ...ts.map(t => ({ id: t.id, t, name: t.call, ic: face(t) })), ...(ev.some(e => [e.from, e.to].includes('tests')) ? [{ id: 'tests', name: 'Tests', ic: icon('check') }] : []), ...(ev.some(e => e.to === 'git') ? [{ id: 'git', name: 'Git', ic: icon('git') }] : [])]
  const W = Math.max(640, Y.w || 1000), L = 58, col = (W - L - 14) / who.length, x = id => L + col * (who.findIndex(w => w.id === id) + .5), ROW = 41, y = i => i * ROW + 33, H = ev.length * ROW + 26
  const past = ev.filter(e => e.t <= real + .001).length, hue = id => { const t = ts.find(t => t.id === id); return t ? tint(t) : id === 'tests' ? '#2fa56f' : '#7d8590' }
  const bars = ts.map(t => { const own = ev.map((e, i) => [e, i]).filter(([e]) => e.from === t.id || e.to === t.id || Array.isArray(e.to) && e.to.includes(t.id)).map(p => p[1]); return { t, a: own[0] ?? 0, b: Math.max(own[0] ?? 0, Math.min(own.at(-1) ?? 0, Math.max(past - 1, own[0] ?? 0))) } })
  // Where at least two of them work, the rows sit in one frame.
  const two = ev.map((e, i) => [i, ts.filter(t => spells(t).some(s => s.st === 'running' && s.a <= e.t + .01 && s.b >= e.t)).length]).filter(p => p[1] > 1).map(p => p[0]), box = two.length > 1 && ts.length > 1 ? [y(two[0]) - 30, y(two.at(-1)) + 12] : null
  return h`<section class="sq1"><header><h2>What they sent each other</h2><span class="push small mute num">${past} of ${many(ev.length, 'message')}</span></header>
    <div class="sqw">${who.map(w => h`<span class="sqp" data-k="${w.id}" style="left:${x(w.id).toFixed(1)}px">${w.t ? h`<a href="#/task/${w.id}">${w.ic}${w.name}</a>` : h`<span>${w.ic}${w.name}</span>`}</span>`)}</div>
    <div class="sqb" style="height:${H}px"><svg width="${W}" height="${H}" aria-hidden="true">${who.map(w => h`<path class="sql" d="M${x(w.id).toFixed(1)} 0V${H}"/>`)}${box ? h`<rect class="sqr" x="${(x(ts[0].id) - 26).toFixed(1)}" y="${box[0]}" width="${(x(who.at(-1).id) - x(ts[0].id) + 52).toFixed(1)}" height="${box[1] - box[0]}" rx="9"/>` : ''}
      ${bars.map(({ t, a, b }) => a >= past ? '' : h`<rect class="sqa ${t.state === 'running' && Y.at == null ? 'on' : ''}" style="--b:${tint(t)}" x="${(x(t.id) - 3.5).toFixed(1)}" y="${y(a)}" width="7" height="${Math.max(12, y(b) - y(a) + 10)}" rx="3.5"/>`)}
      ${ev.map((e, i) => { const X0 = x(e.from), far = [].concat(e.to), cls = `sqm ${e.back ? 'bk' : ''} ${i >= past ? 'later' : i === past - 1 ? 'new' : ''} ${e.ok === false ? 'no' : e.need ? 'need' : ''}`
    if (e.from === e.to) return h`<path class="${cls}" style="--b:${hue(e.from)}" d="M${(X0 + 5).toFixed(1)} ${y(i) - 8}h9q6 0 6 6v5q0 6-6 6h-9"/>`
    return far.map(to => { const X1 = x(to), s = Math.sign(X1 - X0); return h`<path class="${cls}" style="--b:${hue(e.from)}" d="M${(X0 + s * 5).toFixed(1)} ${y(i)}H${(X1 - s * 5).toFixed(1)}m${-s * 4.5} -3.2l${s * 4.5} 3.2l${-s * 4.5} 3.2"/>` }) })}</svg>
      ${box ? h`<span class="sqk" style="right:${(W - x(who.at(-1).id) - 20).toFixed(1)}px;top:${box[0] + 6}px">In parallel</span>` : ''}
      ${ev.map((e, i) => { const X0 = x(e.from), ends = [].concat(e.to).map(x), self = e.from === e.to, lo = Math.min(X0, ...ends), hi = Math.max(X0, ...ends), text = e.files ? `Edits ${e.files[0]}${e.files.length > 1 ? ` and ${e.files.length - 1} more` : ''}` : e.text
    const mid = self ? X0 + 26 : (lo + hi) / 2, wide = self ? W - mid - 8 : Math.max(120, Math.min(320, 2 * Math.min(mid - L + 8, W - mid - 4)))
    return h`<span class="sqt num ${i >= past ? 'later' : ''}" data-k="n${e.k}" style="top:${y(i) - 9}px">${mmss(e.t - from)}</span><a class="sqx ${self ? 'self' : ''} ${i >= past ? 'later' : ''} ${e.code ? 'mono' : ''} ${e.ok === false ? 'no' : e.need ? 'need' : ''}" data-k="${e.k}" href="#/task/${e.task || ts[0].id}/${e.code ? 'trace' : 'talk'}" title="${plainly(text)}" style="--b:${hue(e.from)};left:${mid.toFixed(1)}px;top:${self ? y(i) - 10 : y(i) - 24}px;max-width:${Math.min(wide, 340).toFixed(0)}px">${cut(text, self ? 60 : 52)}</a>` })}</div></section>`
}

/** Measure, and keep the played part moving. */
export function paintReplay(changed) {
  const el = document.getElementById('rp')
  if (!el) { Y.play = null; return }
  const w = el.clientWidth - 36
  if (Math.abs(w - Y.w) > 2) { Y.w = w; setTimeout(changed) }
  if (Y.play && !Y.raf) Y.raf = requestAnimationFrame(t => {
    Y.raf = 0
    if (!Y.play) return
    const dt = Y.play.t ? Math.min(.1, (t - Y.play.t) / 1000) : 0
    Y.play.t = t; Y.at = (Y.at ?? 0) + dt * Math.max(1, Y.end / 16)
    if (Y.at >= Y.end) { Y.at = null; Y.play = null }
    changed()
  })
}
export function seek(x) {
  const el = document.getElementById('rpc'), r = el.getBoundingClientRect(), full = Y.live ? Y.end * 1.12 : Y.end
  Y.play = null; Y.at = Math.max(0, (x - r.left) / (r.width) * full)
  if (Y.at >= Y.end * .995) Y.at = null
}
