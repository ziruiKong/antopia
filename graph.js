// The colony as a graph: you, the agents and what they use, with every call and answer
// travelling along the line between them as it happens.
import { h, icon, money, now, roll } from './core.js?v=6fda234961'
import { S, STATE, mine, mark, taps } from './store.js?v=c024a580d3'
import { say } from './herd.js?v=d4eb28ed46'

export const TOOLS = {
  files: ['Files', 'file'], terminal: ['Terminal', 'terminal'], search: ['Search', 'search'], web: ['Web', 'globe'], tools: ['Other tools', 'gear'],
  helpers: ['Helpers', 'sub'], team: ['Shared notes', 'study'], project: ['Your project', 'repo'],
}
const USE = n => /Read|Edit|Write/.test(n) ? 'files' : /Bash|Check|Shell|Exec/i.test(n) ? 'terminal' : /Grep|Glob|Search$/.test(n) && !/Web/.test(n) ? 'search' : /Web/.test(n) ? 'web' : /^(Agent|Task)$/.test(n) ? 'helpers' : n === 'AskUserQuestion' ? 'you' : 'tools'

/** The swarm to show: one that talks now, else the latest whose tasks are still open. */
export function sw() {
  const l = (S.swarms || []).filter(s => !s.shut && (!S.scope || s.repo === S.scope))
  return l.findLast(s => ['reading', 'dividing'].includes(s.state)) || l.findLast(s => s.state === 'failed' && now() - s.t < 3600 || s.state === 'working' && s.tasks.some(x => S.tasks[x.id] && !['merged', 'discarded'].includes(S.tasks[x.id].state)))
}
/** Who is on the graph: at most seven, those still open first. */
function cast(s) {
  if (s && ['reading', 'dividing'].includes(s.state)) return s.members.map(m => ({ key: m.call, call: m.call, engine: s.demo ? 'demo' : m.engine, plays: m.engine, state: m.state === 'reading' || s.state === 'dividing' && s.lead === m.call ? 'running' : m.state === 'away' ? 'failed' : 'idle', word: m.state === 'reading' ? 'Reading' : m.state === 'spoke' ? s.lead === m.call && s.state === 'dividing' ? 'Dividing the work' : 'Has spoken' : m.state === 'away' ? 'Could not answer' : m.with ? `With ${m.with}` : 'Listens', uses: ['files'] }))
  const ts = mine(), last = ts.at(-1)
  if (!last) return []
  const these = ts.filter(t => s ? s.tasks.some(x => x.id === t.id) : t.repo === last.repo && t.state !== 'discarded')
  const open = these.filter(t => t.state !== 'merged'), over = these.filter(t => t.state === 'merged')
  return [...open, ...over.reverse()].slice(0, S.old ? 8 : s ? 7 : 6).sort((a, b) => a.created - b.created).map(t => ({ key: t.call, id: t.id, call: t.call, engine: t.engine, plays: t.plays, state: t.state, word: STATE[t.state], uses: t.uses || [], t }))
}
export const seated = s => cast(s)
function scene() {
  const s = sw(), all = cast(s).slice(0, 8), lead = s?.lead && all.find(a => a.call === s.lead), who = lead ? [lead, ...all.filter(a => a !== lead)] : all
  const N = { you: { kind: 'you' } }
  for (const a of who) N['a' + a.key] = { ...a, kind: 'agent', lead: a === lead }
  const used = new Set(who.flatMap(a => a.uses))
  if (S.room.some(e => e.kind === 'note' && who.some(a => a.id === e.from_id))) used.add('team')
  if (who.some(a => a.state === 'merged')) used.add('project')
  for (const k in TOOLS) if (used.has(k)) N[k] = { kind: 'tool', name: TOOLS[k][0], ic: TOOLS[k][1] }
  const E = [], add = (a, b) => { if (N[a] && N[b] && a !== b && !E.some(e => e[0] === a && e[1] === b || e[0] === b && e[1] === a)) E.push([a, b]) }
  for (const a of who) {
    const k = 'a' + a.key
    if (!a.t?.helper) add('you', k)
    for (const u of a.uses) add(k, u)
    if (a.state === 'merged') add(k, 'project')
    if (S.room.some(e => e.kind === 'note' && e.from_id === a.id)) add(k, 'team')
  }
  for (const e of S.room.slice(-30)) if (e.to_id) add('a' + e.from, 'a' + e.to)
  return { s, who, lead, N, E }
}

// ---- lines: from the side of one thing to the side of the next, never across a name
const box1 = k => { const e = document.querySelector(`#stage [data-n="${CSS.escape(k)}"]`); return e && { x: e.offsetLeft, y: e.offsetTop, w: e.offsetWidth, h: e.offsetHeight } }
/** Where the lines of one side leave: spread along it, in the order of where they go. */
function ports(E, B) {
  const P = {}
  for (const [a, b] of E) if (B[a] && B[b] && B[a].x !== B[b].x) { (P[a + 'r'] ||= []).push(b); (P[b + 'l'] ||= []).push(a) }
  for (const k in P) P[k].sort((x, y) => B[x].y - B[y].y)
  return (k, side, to) => { const l = P[k + side], o = B[k], gap = Math.min(9, (o.h - 24) / Math.max(1, l.length - 1)); return o.y + o.h / 2 + (l.indexOf(to) - (l.length - 1) / 2) * gap }
}
function curve(a, b, B, at) {
  const A = B[a], C = B[b]
  if (A.x === C.x) {        // one agent to another: a bow beside them
    const y = A.y + A.h / 2, z = C.y + C.h / 2, d = 22 + Math.min(30, Math.abs(z - y) * .1), x = A.x
    return [`M${x} ${y}C${x - d} ${y} ${x - d} ${z} ${x} ${z}`, `M${x} ${z}C${x - d} ${z} ${x - d} ${y} ${x} ${y}`]
  }
  const x = A.x + A.w, y = +at(a, 'r', b).toFixed(1), u = C.x, v = +at(b, 'l', a).toFixed(1), m = +((x + u) / 2).toFixed(1)
  return [`M${x} ${y}C${m} ${y} ${m} ${v} ${u} ${v}`, `M${u} ${v}C${m} ${v} ${m} ${y} ${x} ${y}`]
}

// ---- what is drawn
const calls = []
export function graph() {
  const g = scene(), minute = calls.filter(t => t > now() - 60).length, cost = g.who.reduce((a, x) => a + (x.t?.cost || x.t?.est || 0), 0), n = Object.values(g.N).filter(x => x.kind === 'tool').length
  const col = kind => Object.entries(g.N).filter(([, x]) => x.kind === kind).map(([k, x], i) => node(k, x, i))
  return h`<section class="graph" data-k="graph"><header>${icon('graph')}<h2>Agent graph</h2><p class="num"><span><b>${roll(g.who.length)}</b> ${g.who.length === 1 ? 'agent' : 'agents'}</span><span><b>${roll(n)}</b> ${n === 1 ? 'tool' : 'tools'}</span><span title="In the last minute"><b>${roll(minute)}</b> calls/min</span>${cost ? h`<b title="Reported by the platform, or worked out from its tokens at list price">${roll(money(cost))}</b>` : ''}</p></header>
    <div class="gbox"><div class="stage" id="stage"><svg id="gsvg" data-own aria-hidden="true"><g></g><g class="fly"></g></svg><div class="halos" id="halos" data-own></div>
      <div class="gcol gy">${col('you')}</div><div class="gcol ga">${col('agent')}</div><div class="gcol gt">${col('tool')}</div></div>
      <p class="legend">${[['call', 'Call'], ['answer', 'Answer'], ['needs', 'Needs you'], ['bad', 'Failed']].map(([k, w]) => h`<span><i class="k-${k}"></i>${w}</span>`)}</p></div></section>`
}
function node(k, n, i) {
  if (n.kind === 'tool') return h`<div class="nd util" data-k="${k}" data-n="${k}" style="--i:${i}"><span class="ntl">${icon(n.ic)}</span><b>${n.name}</b></div>`
  if (n.kind === 'you') return h`<div class="nd me" data-k="you" data-n="you" style="--i:0"><span class="ntl">${icon('you')}</span><b>You</b></div>`
  const word = n.t && n.state === 'running' ? say(n.t) || n.word : n.word
  const body = h`<span class="ntl">${mark(n.plays || n.engine)}</span><span class="nm"><b>${n.call}${n.lead ? h`<em>Leads</em>` : ''}</b><small class="cut">${word}</small></span>${n.state === 'running' ? h`<i class="bars1" aria-hidden="true"><i></i><i></i><i></i></i>` : n.state === 'waiting' ? h`<i class="ping"></i>` : ['review', 'merged', 'over'].includes(n.state) ? h`<i class="fin">${icon('check')}</i>` : ''}`
  return n.id ? h`<a class="nd agent ${n.state}" data-k="${k}" data-n="${k}" data-ant="${n.id}" href="#/task/${n.id}/${n.state === 'review' ? 'review' : 'talk'}" style="--i:${i}">${body}</a>` : h`<div class="nd agent ${n.state}" data-k="${k}" data-n="${k}" style="--i:${i}">${body}</div>`
}

let lines = {}, sig = ''
/** Places the lines where things stand now. Runs after every redraw. */
export function paintGraph() {
  const st = document.getElementById('stage')
  if (!st) { sig = ''; return }
  const g = scene(), B = {}
  for (const k in g.N) { const b = box1(k); if (b) B[k] = b }
  const E = g.E.filter(([a, b]) => B[a] && B[b]), key = JSON.stringify([E, B])
  if (key !== sig || !st.firstDrawn) {
    const had = new Set(st.firstDrawn ? Object.keys(lines) : []), at = ports(E, B)
    sig = key; st.firstDrawn = 1; lines = {}
    for (const [a, b] of E) lines[a + '>' + b] = curve(a, b, B, at)
    document.getElementById('gsvg').children[0].innerHTML = Object.entries(lines).map(([k, [d]]) => { const [a, b] = k.split('>'); return `<path pathLength="1" class="${had.has(k) ? '' : 'new'}" data-a="${a}" data-b="${b}" d="${d}"/>` }).join('')
  }
  lit()
}
/** The line and the tool in use right now stay lit for as long as the call takes. */
const busy = new Map()
function lit() {
  if (document.querySelector('.scn1')) return
  const on = new Map([...busy].map(([id, u]) => [name(id), u])), hot = new Set(on.values())
  document.querySelectorAll('#gsvg>g:first-child path').forEach(p => p.classList.toggle('use', on.get(p.dataset.a) === p.dataset.b))
  document.querySelectorAll('#stage .util').forEach(e => e.toggleAttribute('data-use', hot.has(e.dataset.n)))
}

// ---- something on its way
const calm = matchMedia('(prefers-reduced-motion:reduce)')
export function send(from, to, kind) {
  const l = lines[from + '>' + to]?.[0] || lines[to + '>' + from]?.[1], svg = document.getElementById('gsvg')
  if (!l || !svg || document.hidden) return
  if (calm.matches) return hit(to, kind)
  const g = document.createElementNS('http://www.w3.org/2000/svg', 'g'), TAIL = 90, N = 9
  g.setAttribute('class', 'k-' + kind)
  g.innerHTML = Array.from({ length: N }, () => `<path d="${l}"/>`).join('')
  svg.children[1].append(g)
  const len = g.firstChild.getTotalLength(), ms = Math.max(620, Math.min(1500, len * 2.5))
  // Nine dashes with one head and shorter and shorter tails: together, a tail that fades.
  ;[...g.children].forEach((p, i) => {
    const t = TAIL * (i + 1) / N
    p.style.strokeDasharray = `${t} ${len + TAIL * 2}`
    p.animate([{ strokeDashoffset: t }, { strokeDashoffset: t - len - TAIL }], { duration: ms * (len + TAIL) / len, easing: 'cubic-bezier(.45,.1,.4,1)', fill: 'both' })
  })
  setTimeout(() => hit(to, kind), ms * .82)
  setTimeout(() => g.remove(), ms * (len + TAIL) / len + 40)
}
function hit(k, kind) {
  const e = document.querySelector(`#stage [data-n="${CSS.escape(k)}"]`)
  if (!e) return
  const r = Object.assign(document.createElement('i'), { className: 'halo k-' + kind })
  r.style.cssText = `left:${e.offsetLeft}px;top:${e.offsetTop}px;width:${e.offsetWidth}px;height:${e.offsetHeight}px`
  document.getElementById('halos').append(r); setTimeout(() => r.remove(), 900)
}
const seen = new Map(), name = id => S.tasks[id] && 'a' + S.tasks[id].call
taps.add(m => {
  if (m.type === 'span') {
    const s = m.span, k = m.task + s.id, a = name(m.task)
    if (!a) return
    if (s.kind === 'tool') {
      const u = USE(s.name)
      if (s.t1 == null && u !== 'you') { busy.set(m.task, u); lit() } else if (busy.get(m.task) === u) setTimeout(() => { if (busy.get(m.task) === u) { busy.delete(m.task); lit() } }, 500)
      if (!seen.has(k)) { seen.set(k, 1); calls.push(now()); if (calls.length > 400) calls.splice(0, 200); u !== 'you' && send(a, u, 'call') }
      if (s.t1 != null && seen.get(k) === 1) { seen.set(k, 2); u !== 'you' && setTimeout(() => send(u, a, s.ok === false ? 'bad' : 'answer'), 420) }
    } else if (s.kind === 'user' && !seen.has(k)) { seen.set(k, 2); send('you', a, 'call') }
    else if (s.kind === 'wait' && s.t1 != null && !seen.has(k + 'w')) { seen.set(k + 'w', 2); send('you', a, s.ok === false ? 'bad' : 'answer') }
  } else if (m.type === 'room') {
    const e = m.entry, a = name(e.from_id)
    if (e.kind === 'you') return setTimeout(() => e.tos?.forEach((id, i) => setTimeout(send, i * 120, 'you', name(id), 'call')), 60)
    if (e.kind === 'say') return setTimeout(send, 60, a, 'you', 'answer')
    setTimeout(() => e.to_id ? send(a, name(e.to_id), e.kind === 'reply' ? 'answer' : 'call') : e.kind === 'note' && send(a, 'team', 'answer'), 60)
  } else if (m.type === 'task' && m.task.state === 'merged' && !seen.has(m.task.id + 'm')) { seen.set(m.task.id + 'm', 1); if (now() - m.task.phases.at(-1)[0] < 5) setTimeout(() => send('a' + m.task.call, 'project', 'answer'), 200) }
  else if (m.type === 'swarm') {
    const s = m.swarm
    for (const x of s.members) if (x.state === 'spoke' && !seen.has(s.id + x.call)) { seen.set(s.id + x.call, 1); setTimeout(() => send('afiles', 'a' + x.call, 'answer'), 0) }
    if (s.lead && s.state === 'dividing' && !seen.has(s.id + 'l')) { seen.set(s.id + 'l', 1); setTimeout(() => s.members.forEach((x, i) => x.call !== s.lead && setTimeout(send, i * 170, 'a' + x.call, 'a' + s.lead, 'call')), 700) }
    if (s.state === 'working' && !seen.has(s.id + 'w')) { seen.set(s.id + 'w', 1); setTimeout(() => s.tasks.forEach((x, i) => x.who !== s.lead && setTimeout(send, i * 170, 'a' + s.lead, 'a' + x.who, 'answer')), 400) }
  }
})
// Those who read, and those who wait for you, keep asking.
setInterval(() => {
  if (!document.getElementById('gsvg')) return
  const g = scene()
  for (const a of g.who) {
    if (a.state === 'waiting') send('a' + a.key, 'you', 'needs')
    else if (!a.id && a.state === 'running' && a.word === 'Reading') { calls.push(now()); send('a' + a.key, 'files', 'call'); setTimeout(send, 900, 'files', 'a' + a.key, 'answer') }
  }
}, 2100)
// Pointing at a node keeps its own lines and dims the rest.
document.addEventListener('pointerover', e => {
  const st = document.getElementById('stage')
  if (!st) return
  const k = e.target.closest?.('.nd')?.dataset.n
  if (st.hot === k) return
  st.hot = k
  const near = new Set([k])
  st.querySelectorAll('#gsvg>g:first-child path').forEach(p => { const on = k && (p.dataset.a === k || p.dataset.b === k); p.classList.toggle('hot', !!on); p.classList.toggle('dim', !!k && !on); if (on) near.add(p.dataset.a).add(p.dataset.b) })
  st.querySelectorAll('.nd').forEach(n => n.toggleAttribute('data-dim', !!k && !near.has(n.dataset.n)))
}, { passive: true })
addEventListener('resize', () => paintGraph())
