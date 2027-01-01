// Where today's agent time went: threads from each task to what the time was spent on.
import { dur, h, many, roll, tile } from './core.js?v=d3e30099f3'
import { weave } from './loom.js?v=d987fbf136'
import { S, agent, mine, midnight, now, spent } from './store.js?v=7a4e8536ff'

const N = 72                                       // threads in all; each is an equal share of time
const TINT = ['--t1', '--t2', '--t3', '--t4', '--t5']

/** Share n threads out so that they add up and nobody with any time gets none. */
function deal(parts, n) {
  const sum = parts.reduce((a, b) => a + b, 0)
  const out = parts.map(p => p ? Math.max(1, Math.floor(p / sum * n)) : 0)
  const need = parts.map((p, i) => [p / sum * n - out[i], i]).sort((a, b) => b[0] - a[0])
  for (let left = n - out.reduce((a, b) => a + b, 0), k = 0; left > 0; left--, k++) out[need[k % need.length][1]]++
  return out
}

export function where() {
  const from = midnight(), rows = []
  for (const t of mine()) {
    const run = spent(t, 'running', from), ask = spent(t, 'waiting', from), rev = spent(t, 'review', from)
    if (run + ask + rev >= 1) rows.push({ id: t.id, name: t.title, href: `#/task/${t.id}`, demo: t.engine === 'demo', to: { [t.plays || t.engine]: run, ask, rev }, sum: run + ask + rev })
  }
  const total = rows.reduce((a, r) => a + r.sum, 0)
  const to = k => rows.reduce((a, r) => a + (r.to[k] || 0), 0)
  return { rows, total, to, ask: to('ask'), rev: to('rev') }
}

export function threads(w) {
  if (!w.total) return h`<section class="box" data-k="threads"><h2>Where the time goes</h2><p class="mute">Threads appear here as soon as an agent has worked for a second.</p></section>`
  let left = [...w.rows].sort((a, b) => b.sum - a.sum)
  if (left.length > 6) {
    const rest = left.slice(5), to = {}
    for (const r of rest) for (const k in r.to) to[k] = (to[k] || 0) + r.to[k]
    left = [...left.slice(0, 5), { id: 'rest', name: many(rest.length, 'other task'), href: '#/', to, sum: rest.reduce((a, r) => a + r.sum, 0) }]
  }
  const engines = [...new Set(left.flatMap(r => Object.keys(r.to)))].filter(k => k !== 'ask' && k !== 'rev' && w.to(k))
  const right = [...engines.map((k, i) => ({ k, name: `${agent(k).name} working`, tint: TINT[i % TINT.length] })),
    { k: 'ask', name: 'Stopped until you answer', tint: '--tyou' }, { k: 'rev', name: 'Finished, waiting for review', tint: '--trev' }].filter(d => w.to(d.k))
  const cells = left.flatMap(r => right.map(d => r.to[d.k] || 0)), dealt = deal(cells, Math.max(N, cells.filter(Boolean).length))
  const n = (i, j) => dealt[i * right.length + j]
  left.forEach((r, i) => { r.n = right.reduce((a, d, j) => a + n(i, j), 0) })
  right.forEach((d, j) => { d.n = left.reduce((a, r, i) => a + n(i, j), 0) })

  // Each end gets room for its two lines of text; what is left sets how far apart threads lie.
  const H = Math.max(296, 58 * Math.max(left.length, right.length)), slot = 44, gap = 14
  const tall = (side, s) => side.reduce((a, e) => a + Math.max(slot, e.n * s) + gap, -gap)
  let s = 4.2
  while (s > 1.2 && Math.max(tall(left, s), tall(right, s)) > H) s -= .05
  for (const side of [left, right]) {
    let y = (H - tall(side, s)) / 2
    for (const e of side) { const room = Math.max(slot, e.n * s); e.mid = y + room / 2; e.y = e.mid - e.n * s / 2; e.at = e.y + s / 2; y += room + gap }
  }
  const lines = []
  left.forEach((r, i) => right.forEach((d, j) => {
    const live = S.tasks[r.id]?.state === { ask: 'waiting', rev: 'review' }[d.k] || (S.tasks[r.id]?.state === 'running' && S.tasks[r.id].engine === d.k)
    for (let k = 0; k < n(i, j); k++, r.at += s, d.at += s) lines.push({ k: `${r.id} ${d.k} ${k}`, a: r.at, b: d.at, from: r.id, to: d.k, tint: d.tint, live })
  }))
  setTimeout(weave, 0, lines)
  const bar = (e, c, tint) => h`<i class="bar ${c}" ${tint ? h`data-end="b" data-id="${e.k}"` : ''} data-k="b${e.id || e.k}" style="top:${e.y.toFixed(1)}px;height:${(e.n * s).toFixed(1)}px;${tint ? `--h2:var(${tint})` : ''}"></i>`
  return h`<section class="box threads" data-k="threads"><h2>${tile('flow', '--t2')}Where the time goes<span>Today</span></h2>
    <div class="ends" style="height:${H}px"><div class="a">${left.map(r => h`<a class="end" data-k="${r.id}" data-end="a" data-id="${r.id}" href="${r.href}" style="top:${r.mid.toFixed(1)}px"><b class="cut block">${r.name}</b><span class="mute small num">${dur(r.sum)}</span></a>`)}${left.map(r => bar(r, 'l'))}</div>
      <div id="loom" data-own aria-hidden="true"></div>
      <div class="b">${right.map(d => bar(d, 'r', d.tint))}${right.map(d => h`<div class="end" data-k="${d.k}" data-end="b" data-id="${d.k}" style="top:${d.mid.toFixed(1)}px">${tile(d.k === 'ask' ? 'ask' : d.k === 'rev' ? 'check' : 'terminal', d.tint)}<span style="flex:1"><b class="cut block">${d.name}</b><span class="mute small num">${dur(w.to(d.k))}</span></span><strong>${roll(Math.round(w.to(d.k) / w.total * 100) + '%')}</strong></div>`)}</div></div>
    <p class="mute small">Each thread is about ${dur(w.total / N)} of agent time. Point at either end to follow it.${left.some(r => r.demo) ? ' Practice agents play these platforms.' : ''}</p></section>`
}

/** One dot for each time an agent stood still for you. */
export function stops() {
  const from = midnight(), all_ = []
  for (const t of mine()) t.phases.forEach(([a, st], i) => { if (st === 'waiting') { const b = t.phases[i + 1]?.[0]; if ((b ?? now()) > from) all_.push({ s: (b ?? now()) - a, open: !b, who: t.call }) } })
  const done = all_.filter(x => !x.open).map(x => x.s).sort((a, b) => a - b)
  const max = [15, 30, 60, 120, 300, 600, 1800, 3600, 14400, 86400].find(m => all_.every(x => x.s <= m)) || 86400, col = {}
  return h`<section class="box" data-k="stops"><h2>${tile('clock', '--t3')}Your response time<span>${many(all_.length, 'stop')}</span></h2>
    <p>${done.length ? h`Half were over within <b>${roll(dur(done[Math.floor((done.length - 1) / 2)]))}</b>. The longest took <b>${roll(dur(done.at(-1)))}</b>.` : all_.length ? 'No request is answered yet.' : 'No agent has stopped for you today.'}</p>
    <div class="swarm">${all_.map((x, i) => { const c = Math.min(27, Math.floor(x.s / max * 28)); const k = col[c] = (col[c] ?? -1) + 1; return h`<i data-k="${i}" class="${x.open ? 'still' : ''}" style="--i:${i};left:${(c / 28 * 100).toFixed(2)}%;bottom:${Math.min(k, 8) * 10}px" data-tip="${x.who} ${x.open ? 'is waiting' : 'waited'} ${dur(x.s)}"></i>` })}</div>
    <div class="scale mute small num"><span>0</span><span>${dur(max / 2)}</span><span>${dur(max)}</span></div></section>`
}

/** How much of what changed has a passing test run behind it. */
export function proof() {
  const kinds = [['backed', 'work', 'Tests passed after the last edit'], ['old', 'you', 'No test run since the last edit'], ['failed', 'bad', 'The check fails'], ['docs', 'off', 'Documents only']]
  const n = { backed: 0, old: 0, failed: 0, docs: 0 }
  for (const t of mine()) if (t.state !== 'discarded' && !t.undone) n[t.verdict in n ? t.verdict : 'old'] += t.changed.reduce((a, f) => a + f.add + f.del, 0)
  const sum = Object.values(n).reduce((a, b) => a + b, 0)
  return h`<section class="box" data-k="proof"><h2>${tile('check', '--t1')}What is proven<span>${many(sum, 'line')}</span></h2>
    <p>${sum ? h`<b>${roll(Math.round(n.backed / sum * 100))} in 100</b> changed lines come from tasks whose tests passed after the last edit.` : 'Nothing has changed yet.'}</p>
    ${sum ? h`<div class="split">${kinds.map(([k, c]) => n[k] ? h`<i data-k="${k}" style="flex:${n[k]};background:var(--${c}${c === 'off' ? '' : '2'})"></i>` : '')}</div>${kinds.map(([k, c, word]) => n[k] ? h`<div class="row small" data-k="r${k}"><i class="dot" style="background:var(--${c}${c === 'off' ? '' : '2'})"></i><span>${word}</span><span class="push num">${n[k]}</span></div>` : '')}` : ''}</section>`
}
