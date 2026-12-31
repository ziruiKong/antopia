// Who works for whom: whoever leads stands on top, those it handed work to hang below, and a line runs between them
// while the work does. Every figure on a card is on record; what a platform does not say is left out.
import { h, icon, many, plainly, raw, roll } from './core.js?v=a99a9d8ceb'
import { S, all, changed, modelName, plat } from './store.js?v=a99a9d8ceb'
import { build1, tint } from './ant.js?v=a99a9d8ceb'
import { sigil } from './sigil.js?v=a99a9d8ceb'
import { TOOLS, seated } from './graph.js?v=a99a9d8ceb'
import { say } from './herd.js?v=a99a9d8ceb'

const TAG = { running: ['work', 'Working'], waiting: ['ask', 'Needs you'], review: ['ok', 'Done'], merged: ['ok', 'Merged'], failed: ['bad', 'Failed'], stopped: ['', 'Stopped'], queued: ['', 'Queued'], discarded: ['', 'Set aside'], idle: ['', 'Idle'] }
const ORDER = ['running', 'waiting', 'review', 'failed', 'stopped', 'queued', 'merged']
const k1 = n => n < 1000 ? String(n) : n < 1e6 ? Math.round(n / 1000) + 'k' : (n / 1e6).toFixed(1) + 'M'
/** Nine points, some of them lit: which ones follows from the name, so an agent keeps its sign. */
const sign = name => { const x = build1(name); return h`<span class="trg" aria-hidden="true">${Array.from({ length: 9 }, (_, i) => h`<i class="${i === 4 || x >> i & 1 ? 'on' : ''}" style="--i:${(i * 5) % 9}"></i>`)}</span>` }

/** The agents of one project and how they hang together. */
function cast(repo) {
  const l = (S.swarms || []).filter(s => !s.shut && s.repo === repo), talks = l.findLast(s => ['reading', 'dividing'].includes(s.state))
  if (talks) return { s: talks, roots: seated(talks).slice(0, 8).map(a => ({ ...a, kids: [] })) }
  const s = l.findLast(s => s.state === 'working' && s.tasks.some(x => S.tasks[x.id] && !['merged', 'discarded'].includes(S.tasks[x.id].state)))
  const ts = all().filter(t => t.repo === repo && t.state !== 'discarded' && (!s || s.tasks.some(x => x.id === t.id) || s.tasks.some(x => x.id === t.lead)))
  const pick = [...ts].sort((a, b) => ORDER.indexOf(a.state) - ORDER.indexOf(b.state) || b.created - a.created).slice(0, 9), ids = new Set(pick.map(t => t.id))
  for (const t of [...pick]) if (t.lead && S.tasks[t.lead] && !ids.has(t.lead)) { ids.add(t.lead); pick.push(S.tasks[t.lead]) }
  const N = new Map(pick.map(t => [t.id, { t, call: t.call, plays: t.plays || t.engine, state: t.state, kids: [] }]))
  const roots = []
  for (const x of [...N.values()].sort((a, b) => a.t.created - b.t.created)) { const up = N.get(x.t.lead); up && up !== x ? up.kids.push(x) : roots.push(x) }
  const lead = s?.lead && roots.find(x => x.call === s.lead)
  if (lead) { lead.kids.push(...roots.filter(x => x !== lead)); return { s, roots: [lead] } }
  return { s, roots }
}
/** The last thing it was told, and by whom. */
const heard = x => { const e = x.t && S.room.findLast(e => e.to_id === x.t.id && e.text && e.from_id !== x.t.id); return e && { from: e.kind === 'you' ? 'You' : e.from, text: plainly(e.text).replace(/[`*]/g, '').slice(0, 90) } }
function card(x, small) {
  const t = x.t, [c, w] = x.word && x.state === 'running' ? ['work', x.word] : TAG[x.state] || TAG.idle, on = x.state === 'running', m = t?.model && t.model !== 'script' ? modelName(t.model) : plat({ engine: x.plays }).name
  const full = t?.window, now = t?.fill, part = full && now ? Math.min(1, now / full) : 0, from = heard(x), use = (x.t?.uses || []).filter(u => TOOLS[u]).slice(0, 4), does = on && t ? say(t) : ''
  const body = h`<header><span class="trt">${sign(x.call)}</span><span class="trn"><b>${x.call}</b><small>${plat({ engine: x.plays }).mark}<span class="cut">${m}</span></small></span><span class="trs ${c}" title="${w}">${on ? h`<i class="spin"></i>` : c === 'ok' ? icon('check') : c === 'bad' ? icon('x') : h`<i class="trd"></i>`}<span>${w}</span></span></header>
    ${t ? h`<p class="cut" title="${t.title}">${t.title}</p>` : ''}${part ? h`<div class="trc ${part > .8 ? 'full' : ''}" title="How much of its memory is in use"><span><i style="width:${(part * 100).toFixed(1)}%"></i></span><small class="num">${k1(now)} / ${k1(full)}</small></div>` : ''}
    ${use.length || from || does ? h`<footer>${use.length ? h`<span class="tru">${use.map(u => h`<span title="${TOOLS[u][0]}" data-k="${u}">${icon(TOOLS[u][1])}</span>`)}</span>` : ''}${does ? h`<span class="cut now">${does}</span>` : from ? h`<span class="cut">${icon('sub')}<b>${from.from}</b> ${from.text}</span>` : ''}</footer>` : ''}`
  const k = t?.id || x.key || x.call, a = `tr3 ${small ? 'sm' : ''} ${x.state}`
  return t ? h`<a class="${a}" data-k="${k}" data-n="${k}" data-ant="${t.id}" style="--h:${tint(x.call)}" href="#/task/${t.id}${x.state === 'review' ? '/review' : ''}">${body}</a>` : h`<div class="${a}" data-k="${k}" data-n="${k}" style="--h:${tint(x.call)}">${body}</div>`
}
const branch = (x, deep) => h`<div class="tr2 ${deep ? 'deep' : ''}" data-k="b${x.t?.id || x.call}">${card(x, deep)}${x.kids.length ? h`<div class="trk">${x.kids.map(k => branch(k, true))}</div>` : ''}</div>`
const flat = l => l.flatMap(x => [x, ...flat(x.kids)])
export function tree(repo, head = true) {
  const { s, roots } = cast(repo), l = flat(roots), on = l.filter(x => x.state === 'running').length, asks = l.filter(x => x.state === 'waiting').length
  if (!l.length) return ''
  const lead = roots.length === 1 && roots[0].kids.length ? roots[0] : null, kids = lead ? lead.kids : roots, room = innerWidth > 1560 ? 4 : innerWidth > 1040 ? 3 : innerWidth > 720 ? 2 : 1
  const n = Math.min(room, kids.length), cols = Array.from({ length: n }, (_, i) => kids.filter((_, j) => j % n === i)), name = s?.goal || kids.at(-1)?.t?.repo_name || repo.split(/[\\/]/).at(-1)
  return h`<section class="tr0" data-k="tree">${head ? h`<header class="tr1"><span class="cut">${s ? icon('swarm') : sigil(repo, [repo], 18)}<b class="cut">${name}</b></span><span class="num push">${on ? h`<em>${roll(on)} working</em>` : ''}${asks ? h`<em class="ask">${roll(asks)} ${asks === 1 ? 'needs' : 'need'} you</em>` : ''}<span>${many(l.length, 'agent')}</span></span></header>` : ''}
    <div class="tr4" id="tree"><svg id="trsvg" data-own aria-hidden="true"></svg>
      <div class="trl">${lead ? card(lead) : h`<div class="tr3 you" data-k="you" data-n="you"><header><span class="trt">${icon('you')}</span><span class="trn"><b>You</b><small>${many(kids.length, 'task')} given</small></span></header></div>`}</div>
      <div class="trr" style="--n:${n}">${cols.map((c, i) => h`<div class="trq" data-k="q${i}">${c.map(x => branch(x))}</div>`)}</div></div></section>`
}

// ---- the lines, measured where the cards stand
const R = 14
const bend = (a, b, c) => { const d = (p, q) => Math.hypot(q[0] - p[0], q[1] - p[1]), r = Math.min(R, d(a, b) / 2, d(b, c) / 2), to = (p, q) => { const l = d(p, q) || 1; return [q[0] + (p[0] - q[0]) * r / l, q[1] + (p[1] - q[1]) * r / l] }, [x, y] = to(a, b), [u, v] = to(c, b); return `L${x.toFixed(1)} ${y.toFixed(1)}Q${b[0].toFixed(1)} ${b[1].toFixed(1)} ${u.toFixed(1)} ${v.toFixed(1)}` }
const path = p => `M${p[0][0].toFixed(1)} ${p[0][1].toFixed(1)}` + p.slice(1, -1).map((b, i) => bend(p[i], b, p[i + 2])).join('') + `L${p.at(-1)[0].toFixed(1)} ${p.at(-1)[1].toFixed(1)}`
let was = ''
export function paintTree() {
  const st = document.getElementById('tree'), svg = document.getElementById('trsvg')
  if (!st) { was = ''; return }
  const o = st.getBoundingClientRect(), box = e => { const r = e.getBoundingClientRect(); return { x: r.x - o.x, y: r.y - o.y, w: r.width, h: r.height, on: e.classList.contains('running'), hue: getComputedStyle(e).getPropertyValue('--h') || '#5b8def' } }
  const top = st.querySelector('.trl>.tr3'), A = box(top), cx = A.x + A.w / 2, foot = A.y + A.h, cols = [...st.querySelectorAll('.trq')], out = [], ends = [[cx, foot, '']]
  const y0 = cols.length ? cols[0].getBoundingClientRect().y - o.y : foot, mid = y0 - 24
  for (const q of cols) [...q.children].forEach((b, i) => {
    const c = box(b.firstElementChild), x = c.x + c.w / 2, g = c.x - 13
    if (!i) out.push([Math.abs(x - cx) < 2 ? [[cx, foot], [x, c.y]] : [[cx, foot], [cx, mid], [x, mid], [x, c.y]], c.on, ''])
    else out.push([Math.abs(g - cx) < 2 ? [[cx, foot], [g, c.y + 34], [c.x, c.y + 34]] : [[cx, foot], [cx, mid], [g, mid], [g, c.y + 34], [c.x, c.y + 34]], c.on, ''])
  })
  for (const b of st.querySelectorAll('.tr2')) {
    const k = b.querySelector(':scope>.trk'); if (!k) continue
    const p = box(b.firstElementChild), x = p.x + 16
    ends.push([x, p.y + p.h, p.hue])
    for (const e of k.children) { const c = box(e.firstElementChild); out.push([[[x, p.y + p.h], [x, c.y + c.h / 2], [c.x, c.y + c.h / 2]], c.on, p.hue]) }
  }
  const html = out.map(([p, on, hue]) => { const d = path(p); return `<path d="${d}"${hue ? ` style="stroke:${hue}"` : ''}/>${on ? `<path class="go" d="${d}"${hue ? ` style="stroke:${hue}"` : ''}/>` : ''}` }).join('') + ends.map(([x, y, hue]) => `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="4"${hue ? ` style="stroke:${hue}"` : ''}/>`).join('')
  if (html !== was || !svg.firstChild) { was = html; svg.innerHTML = html }
}
let wide = innerWidth
addEventListener('resize', () => { if (document.getElementById('tree')) { if (wide !== innerWidth) { wide = innerWidth; changed() } paintTree() } })
