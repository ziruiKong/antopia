// What the page knows, and the words it uses for it.
import { genus } from './genus.js'
import { rekey, get, h, now, post, raw, setClock, toast, money } from './core.js'
import { ant } from './ant.js'
export { now }

export const S = {
  ready: false, lost: false, tasks: {}, settings: { limit: 0, repos: [] }, agents: [], bots: [], swarms: [], log: [], notes: [], room: [], saw: {}, told: {}, hand: null, wide: {},
  full: {}, diff: {}, decisions: null, sessions: null, sess: {},
  skip: [], focus: null, shownAt: 0,
}
/** Those who want every event as it comes, not only the state after it. */
export const taps = new Set()
let redraw = () => {}
export const onChange = f => { redraw = f }
let queued = 0, drawn = 0, took = 0, acted = -1e4
// What you do yourself shows in the next frame. What agents do comes many times a second, and each drawing keeps your
// clicks waiting: so those are gathered, the longer the drawing takes the more.
const act = () => { acted = performance.now(); if (queued > 1) { clearTimeout(queued - 1); soon() } }
for (const k of ['pointerdown', 'pointerup', 'click', 'keydown', 'input', 'hashchange', 'drop']) addEventListener(k, act, { capture: true, passive: true })
addEventListener('pointermove', e => { if (e.buttons) acted = performance.now() }, { capture: true, passive: true })
const run = () => { queued = 0; const t = performance.now(); try { redraw() } finally { drawn = performance.now(); took = took * .6 + (drawn - t) * .4 } }
const soon = () => { queued = 1; requestAnimationFrame(run) }
export function changed() {
  if (queued) return
  // A hidden tab gets no animation frames; it still has to keep its title right.
  if (document.hidden) { queued = 1; return setTimeout(run, 200) }
  const t = performance.now(), wait = t - acted < 500 ? 0 : drawn + Math.min(400, Math.max(80, took * 8)) - t
  wait > 8 ? queued = setTimeout(soon, wait) + 1 : soon()
}

const later = {}
export function refreshDiff(id, wait = 250) {
  clearTimeout(later[id])
  later[id] = setTimeout(async () => {
    try { S.diff[id] = await get('diff?id=' + id) } catch { }
    changed()
  }, wait)
}
export async function openTask(id, diff = true) {
  if (S.ready && !S.tasks[id]) return            // the page says so itself
  try {
    S.full[id] = await get('task?id=' + encodeURIComponent(id))
    if (diff) refreshDiff(id, 0)
  } catch (e) { toast(e.message, true) }
  changed()
}

function take(m, phone = false) {
  if (m.type === 'task') {
    const was = S.tasks[m.task.id]
    S.tasks[m.task.id] = m.task
    if (S.full[m.task.id]) {
      Object.assign(S.full[m.task.id], m.task)
      const print = t => t && t.state + t.verdict + t.verifying + JSON.stringify(t.changed)
      if (!phone && print(was) !== print(m.task)) refreshDiff(m.task.id)
    }
    if (was && !phone) nudge(m.task, was)
  } else if (m.type === 'sent') S.again?.(0)
  else if (m.type === 'now') {
    if (S.tasks[m.task]) S.tasks[m.task].now = m.now
    if (S.full[m.task]) S.full[m.task].now = m.now
  } else if (m.type === 'span') {
    const f = S.full[m.task]
    if (f) {
      const i = f.spans.findLastIndex(s => s.id === m.span.id)
      i < 0 ? f.spans.push(m.span) : f.spans[i] = m.span
    }
  } else if (m.type === 'log') { S.log = [...S.log, m.entry].slice(-80); S.moved?.() }
  else if (m.type === 'notes') S.notes = m.notes
  else if (m.type === 'bots') S.bots = m.bots
  else if (m.type === 'terms') S.terms = m.terms
  else if (m.type === 'www') { S.www = m.www; if (m.go && location.hash.startsWith('#/web/')) location.hash = '#/web/' + m.go }
  else if (m.type === 'room') { const i = S.room.findIndex(e => e.id === m.entry.id); S.room = i < 0 ? [...S.room, m.entry].slice(-200) : S.room.with ? S.room.with(i, m.entry) : S.room.map((e, k) => k === i ? m.entry : e) }
  else if (m.type === 'scout') { const old = S.scout?.lines.at(-1); S.scout = m.scout; if (!phone) told1(old) }
  else if (m.type === 'typing') S.typing = { ...S.typing, [m.repo]: m.who }
  else if (m.type === 'swarm') { const i = S.swarms.findIndex(s => s.id === m.swarm.id); i < 0 ? S.swarms.push(m.swarm) : S.swarms[i] = m.swarm }
  else if (m.type === 'settings') { S.settings = m.settings; if (m.owns) S.owns = m.owns }
  else if (m.type === 'acct') S.acct = m.acct
  else if (m.type === 'sync') S.sync = m.sync
  else if (m.type === 'agents') S.agents = m.agents
  else if (m.type === 'decision') S.decisions?.push(m.row)
  else if (m.type === 'sum') S.sums = [...(S.sums || []).filter(o => o.repo !== m.sum.repo), m.sum]
  else if (m.type === 'sumgone') S.sums = (S.sums || []).filter(o => o.repo !== m.repo)
  else if (m.type === 'far') S.far = m.far
  else if (m.type === 'left') { S.room = S.room.filter(e => e.repo !== m.repo); S.notes = S.notes.filter(n => n.repo !== m.repo); S.swarms = S.swarms.filter(x => x.repo !== m.repo) }
  else if (m.type === 'gone') { delete S.tasks[m.id]; delete S.full[m.id] }
  for (const f of taps) f(m)
}
/** The standing assistant wrote while you were in another window. News of a task is told by the task itself. */
function told1(old) {
  const e = S.scout.lines.at(-1)
  if (!e || e.id === old?.id || e.from !== 'scout' || e.news || !e.text || !document.hidden || localStorage.notify !== '1' || !S.linux?.notify && window.Notification?.permission !== 'granted') return
  if (S.linux?.notify) { post('linux-notify', { title: S.scout.name, body: e.text.slice(0, 160) }).catch(() => {}); return }
  const n = new Notification(S.scout.name, { body: e.text.slice(0, 160), tag: 'scout' })
  n.onclick = () => { window.focus(); localStorage.teamsee = 'scout'; location.hash = '#/team'; n.close() }
}
/** Something happened while you were in another window. Which of these you want to hear of is set in Settings. */
function nudge(t, was) {
  const [k, w] = t.state === 'waiting' && was.pending.length < t.pending.length ? ['ask', 'is waiting for you'] : t.state === was.state ? (t.remarks || 0) > (was.remarks || 0) ? ['visit', 'got a remark from another agent'] : [] : t.state === 'review' ? ['done', 'is ready for review'] : ['failed', 'stopped'].includes(t.state) ? ['fail', t.state === 'failed' ? 'ran into an error' : 'was stopped'] : []
  if (!k || S.told && !S.told(k)) return
  if (document.hidden || k !== 'visit') S.ding?.()
  if (!document.hidden || localStorage.notify !== '1' || !S.linux?.notify && window.Notification?.permission !== 'granted') return
  if (S.linux?.notify) { post('linux-notify', { title: `${t.call} ${w}`, body: t.title }).catch(() => {}); return }
  const n = new Notification(`${t.call} ${w}`, { body: t.title, tag: t.id })
  n.onclick = () => { window.focus(); location.hash = '#/task/' + t.id; n.close() }
}

/** ANTOPIA was updated while this page was open: load the page again, but never while you are writing. */
export const renew = () => { if (S.old && ![...document.querySelectorAll('textarea,input[type=text],input[type=email]')].some(x => x.value.trim())) location.reload() }
let look1 = 0
export function connect({ phone = false } = {}) {
  let closed = false, retry
  const load = async () => {
    if (S.lost && !phone) await rekey()
    const d = await get('state')
    if (closed) return
    setClock(d.now)
    if (S.made && d.made !== S.made) S.old = true
    S.made = d.made; if (!phone) renew()
    S.tasks = Object.fromEntries(d.tasks.map(t => [t.id, t]))
    S.trackers = d.trackers
    S.cliprogs = d.cliprogs
    S.linux = d.linux
    Object.assign(S, { sums: d.sums || [], bots: d.bots || [], terms: d.terms, www: d.www, crew: d.crew, settings: d.settings, owns: d.owns || {}, sync: d.sync, agents: d.agents, log: d.log, notes: d.notes, room: d.room, watches: d.watches, acct: d.acct, scout: d.scout || null, sites: d.sites || [], swarms: d.swarms || [], far: d.far || {}, voice: d.voice || null, update: d.update || null, phone: d.phone || null, ear: d.ear || null, typing: d.typing || {}, ready: true, lost: false })
    for (const id of Object.keys(S.full)) S.tasks[id] ? openTask(id, !phone) : delete S.full[id]
    changed()
  }
  const es = new EventSource('/api/events')
  // Open, but not answering yet: ask again until it does.
  es.onopen = () => load().catch(() => { if (!closed && es.readyState === 1) retry = setTimeout(() => !closed && es.readyState === 1 && es.onopen(), 1000) })
  es.onmessage = e => { for (const m of JSON.parse(e.data)) take(m, phone); changed() }
  es.onerror = () => {
    if (!S.lost) { S.lost = true; changed() }
    // The browser waits longer and longer between its own tries. One look a second finds the program as soon as it is back.
    if (phone) return
    es.close(); clearInterval(look1)
    look1 = setInterval(() => fetch('/lost.js', { cache: 'no-store' }).then(r => { if (r.ok && look1) { clearInterval(look1); look1 = 0; connect() } }).catch(() => { }), 1000)
  }
  return () => { closed = true; clearTimeout(retry); es.close() }
}

// ---- lists
export const all = () => Object.values(S.tasks).sort((a, b) => a.created - b.created)
/** The tasks of the project whose colony is open; on every other page, all of them. */
export const mine = () => S.scope ? all().filter(t => t.repo === S.scope) : all()
export const colonyOf = repo => repo ? 'in/' + encodeURIComponent(repo) : ''
export const tint = t => TINT[plat(t).id] || '#8a8f98'
export const OPEN = ['running', 'waiting', 'review', 'failed', 'stopped']
export const enteredState = t => t.phases.at(-1)[0]

/** Everything that needs a person. Stopped agents first, then the longest wait. */
/** A part that was handed in: whoever asked for it makes one piece of it, and that is what you review. */
export const handed = t => !!t.handed && t.state === 'review' && !!S.tasks[t.lead]
export function queue() {
  const q = []
  for (const t of all()) {
    if (handed(t)) continue
    if (t.state === 'waiting') for (const p of t.pending) q.push({ key: p.id, t, p, kind: p.kind, at: p.t, rank: 0 })
    if (t.state === 'failed') q.push({ key: t.id + enteredState(t), t, kind: 'failed', at: enteredState(t), rank: 1 })
    if (t.state === 'review') q.push({ key: t.id + enteredState(t), t, kind: 'review', at: enteredState(t), rank: 2 })
  }
  const late = x => S.skip.indexOf(x.key)
  return q.sort((a, b) => late(a) - late(b) || a.rank - b.rank || a.at - b.at)
}
/** A request in front of you stays until it is settled or skipped, so a click never
    lands on something else. A review gives way to a stopped agent, unless you chose it. */
export function current() {
  const every = queue(), own = every.filter(x => !S.scope || x.t.repo === S.scope), q = own.length ? own : every
  const held = q.find(x => x.key === S.focus)
  const cur = held && (!held.rank || q[0].rank || S.chosen === held.key) ? held : q[0]
  if ((cur?.key ?? null) !== S.focus) { S.focus = cur?.key ?? null; S.shownAt = now() }
  return { cur, rest: q.filter(x => x !== cur) }
}
export const meta = via => ({ shown: S.shownAt, via })

/** Seconds a task spent in a state since a moment. */
export function spent(t, state, from = 0) {
  let sum = 0
  t.phases.forEach(([a, s], i) => {
    const b = t.phases[i + 1]?.[0] ?? now()
    if (s === state && b > from) sum += b - Math.max(a, from)
  })
  return sum
}
export const midnight = () => new Date().setHours(0, 0, 0, 0) / 1000

// ---- who can do the work
/** A model's code as a name: gpt-6.2-sol is GPT-6.2 Sol. */
export const modelName = m => m.replace(/\[.*$/, '').replace(/^gpt-([\d.]+)-?/i, 'GPT-$1 ').replace(/^deepseek-/i, 'DeepSeek ').replace(/^claude-/, '').replace(/^([a-z]+)-(\d+)-(\d+)$/, '$1 $2.$3').replace(/-/g, ' ').replace(/(^| )([a-z])/g, (_, a, b) => a + b.toUpperCase()).trim()
export const usual = id => S.settings.usual?.[id] || ''
/** The models of a platform, the usual one first; that one has no value of its own. */
export const choices = a => [['', usual(a.id) ? modelName(usual(a.id)) : 'Default model'], ...a.models.filter(m => m !== usual(a.id)).map(m => [m, modelName(m)])]
export const models = (a, sel) => choices(a).map(([v, n]) => h`<option value="${v}" ${v === (sel === usual(a.id) ? '' : sel) ? 'selected' : ''}>${n}</option>`)
export const agent = id => S.agents.find(a => a.id === id) || { id, name: id === 'demo' ? 'Practice agent' : id, state: 'missing', models: [] }
export const usable = a => a.state === 'ready' || a.state === 'installed'
export const LOGOS = ['claude', 'codex', 'deepseek', 'local', 'antigravity', 'gemini', 'qwen', 'kimi', 'cursor', 'copilot', 'opencode', 'grok', 'codebuddy', 'qoder', 'goose', 'vibe']
export const ONE = ['local', 'cursor', 'copilot', 'goose', 'grok', 'opencode', 'kimi', 'qoder']       // drawn in one colour, so it follows the theme
/** The platform's own logo; the names and logos belong to their owners. */
/** A bot where there is only room for a sign: its face alone. */
const small1 = name => ant(name, 11)
export const mark = (id, off) => String(id).startsWith('bot:') ? h`<span class="mk antmk ${off ? 'off' : ''}">${small1(S.bots.find(b => 'bot:' + b.id === id)?.name || 'Atta')}</span>` : LOGOS.includes(id) ? h`<span class="mk logo ${ONE.includes(id) ? 'one' : ''} ${off ? 'off' : ''}" style="--src:url(${globalThis.LOGO?.[id] || `logos/${id}.svg`})" title="${agent(id).name}"></span>` : h`<span class="mk" title="${agent(id).name}">${agent(id).name.slice(0, 2)}</span>`
const TINT = { claude: '#d97757', codex: '#7a86f7', deepseek: '#4d6bfe', local: '#2f8f6b', antigravity: '#3f86f5', gemini: '#4285f4', qwen: '#6950ef', kimi: '#3a8fd0', copilot: '#8957e5', opencode: '#7d8590', vibe: '#fa6a1e', codebuddy: '#5b5bf0', qoder: '#22a06b', goose: '#8a8f98', cursor: '#8a8f98', grok: '#8a8f98' }
/** Who does a task. Small, it is the platform's logo; large, it is the ant itself, carrying that logo. */
export const face = (t, big) => big ? h`<span class="ant ${t.state || ''}" style="--b:${TINT[plat(t).id] || '#8a8f98'}" data-who="${t.call}" data-on="${t.bot ? '' : plat(t).name}" role="img" aria-label="${genus(t.call)}">${ant(t.bot ? t.call.replace(/ \d+$/, '') : t.call)}${t.bot ? '' : h`<span class="on1">${plat(t).mark}</span>`}</span>` : h`<span class="face" ${t.id ? h`data-ant="${t.id}"` : h`title="${plat(t).name}, ${t.call}"`}>${t.bot ? mark('bot:' + t.bot) : plat(t).mark}</span>`
/** How an agent is called in a sentence: its platform, then its own name, since two can share a platform. */
export const nm = t => `${agent(t.plays || t.engine).name} (${t.call})`
/** The platform an agent runs on. In practice a script plays one, and it says so. */
export const plat = t => { const id = t.plays || t.engine; return { id, name: agent(id).name + (t.engine === 'demo' && t.plays ? ' (practice)' : ''), mark: mark(id) } }
/** Planning and second opinions need an agent that can answer in a fixed form. */
const THINKERS = ['claude', 'codex', 'deepseek']
export function thinker(first, not) {
  const ok = THINKERS.filter(id => agent(id).state === 'ready')
  return ok.includes(first) && first !== not ? first : ok.find(id => id !== not) || ok[0] || null
}

// ---- words
export const STATE = {
  queued: 'Queued', running: 'Working', waiting: 'Waiting for you', review: 'Ready for review',
  failed: 'Failed', stopped: 'Stopped', merged: 'Merged', over: 'Finished', discarded: 'Discarded',
}
/** The one sign at the right edge of the sidebar: red waits for you, yellow goes on, green is new or done. Nothing to say, no light. */
/** Three states and no colours: black needs you, grey is finished, a turning ring of points is at work. */
export const lamp = (c, title) => c ? h`<i class="lamp ${c}" role="img" aria-label="${title}" title="${title}"></i>` : ''
export function taskLamp(t) {
  const st = t.pending.length ? 'waiting' : t.state
  return lamp({ waiting: 'red', failed: 'red', running: 'yellow', review: 'green' }[st], { waiting: 'Waits for your answer', failed: 'Failed', running: 'Working', review: 'Finished, ready for you' }[st])
}
/** The state of a task in one small flat sign; the same everywhere a row ends with it. */
export function sign(t) {
  const st = t.pending.length ? 'waiting' : t.state, w = { waiting: 'Waits for your answer', running: 'Working', review: 'Finished, ready for you', failed: 'Failed', stopped: 'Paused', queued: 'Starts later', merged: 'Merged', discarded: 'Discarded' }[st]
  if (/^(waiting|running|review|failed)$/.test(st)) return taskLamp(t)
  const p = { stopped: '<circle cx="8" cy="8" r="6.250"/><path d="M6.500 6v4M9.500 6v4"/>', queued: '<circle cx="8" cy="8" r="6.250" stroke-dasharray="1.900 2.030"/>', merged: '<circle cx="8" cy="8" r="6.250"/><path d="M5.500 8.200l1.800 1.700 3.200-3.600"/>', discarded: '<circle cx="8" cy="8" r="6.250"/><path d="M5.500 8h5"/>' }[st]
  return h`<svg class="sg1 ${st}" viewBox="0 0 16 16" role="img" aria-label="${w}" data-tip="${w}">${raw(p)}</svg>`
}
export const pill = t => h`<span class="pill"><i class="dot ${t.state}"></i>${t.verifying ? 'Running the check' : t.auto?.step === 'cross' && t.state === 'running' ? 'Being cross-checked' : t.auto?.step === 'merge' && t.state === 'running' ? 'Merging' : t.undone ? 'Merge undone' : STATE[t.state]}</span>`
export const VERDICT = {
  backed: ['work', 'Tests passed after the last edit'], stale: ['you', 'Tests ran before the last edit'],
  failed: ['bad', 'The check fails'], none: ['you', 'No test was run'], docs: ['mute', 'Only documents changed'],
}
export const median = l => { const s = l.slice().sort((a, b) => a - b), n = s.length; return n ? n % 2 ? s[(n - 1) / 2] : (s[n / 2 - 1] + s[n / 2]) / 2 : 0 }
export const verdict = (v, changedAny = true) => !changedAny ? ['mute', 'No files changed'] : VERDICT[v] || ['mute', 'Not checked yet']

/** What a request would do, as short capsules. What the rules can't tell is said once, not three times. */
export function facts(r) {
  const l = [], no = []
  r.scope === 'inside' ? l.push(['ok', 'In its own copy']) : r.scope === 'outside' ? l.push(['odd', !r.paths.length ? 'Outside its copy' : h`Outside its copy: <span class="mono" title="${r.paths.join('\n')}">${r.paths.slice(0, 2).map(p => p.split(/[\\/]/).filter(Boolean).slice(-2).join('/')).join(', ')}${r.paths.length > 2 ? ` and ${r.paths.length - 2} more` : ''}</span>`]) : no.push('where it acts')
  r.undo === 'yes' ? l.push(['ok', 'Can be undone']) : r.undo === 'no' ? l.push(['odd', "Can't be undone"]) : no.push('whether it can be undone')
  r.reach === 'local' ? l.push(['ok', 'Reaches no one else']) : r.reach === 'network' ? l.push(['odd', 'Uses the internet']) : r.reach === 'public' ? l.push(['odd', 'Others may see the result']) : no.push('who else it reaches')
  return { l, no }
}
const WHY = {
  owngit: 'It changes the history of its own branch only.', publish: 'It sends work off this computer.', network: 'It downloads or contacts something.', destroy: 'It deletes or rewrites things.',
  opaque: 'The full command can only be seen once it runs.', outside: 'It names a path outside the task.', desktop: 'It presses something that may send, delete, pay, agree or replace, or that can only be seen once it happens. This is asked every time.',
  window: 'One yes lasts for this program until the task ends: it may look, press, type and save there. Buttons that send, delete, pay, agree or replace still ask.', apps: 'It lists the programs that are open. One yes lasts for this task.', surf: 'It has a browser window of its own, signed in nowhere. One yes lasts for this task, and you see every step. Passwords and payments stay with you.', page: 'One yes lasts for this task. You see every step on the page and can stop it. Steps that start or change something still ask.', allof: 'One yes covers everything it does there in this task.',
  web: 'It reads the web.', fetch: 'Its script reads web pages.', tool: 'This tool is new to ANTOPIA.',
  'check:test': "It runs the project's own tests.", 'check:types': 'It checks types.', 'check:lint': 'It checks style.', 'check:build': "It runs the project's own build steps.",
}
WHY.steps = WHY.window
export const why = r => r.why.map(w => WHY[w]).filter(Boolean).join(' ')

/** What a command does in the window of a program: `desk act Calculator "press:Seven"`. Nothing when there is more to the command than that. */
export function desk(cmd) {
  const m = /^\s*(?:&\s*)?(?:desk|"[^"$`]*"\s+"[^"$`]*desk\.py")\s+(see|act|open|apps|do|stage)\b((?:\s+(?:"(?:[^"$`\\]|\\(?=[^"$`\\]))*"|[\w.:#=@+-]+))*)\s*$/.exec(cmd || '')
  if (!m) return null
  const [app = '', ...rest] = [...m[2].matchAll(/"([^"]*)"|(\S+)/g)].map(x => x[1] ?? x[2])
  return { verb: m[1], app, steps: m[1] === 'act' ? rest.map(x => { const [, v, a] = /^(press|type|choose|key|scroll):(.*)$/s.exec(x) || [, '', x], i = v === 'type' || v === 'choose' ? a.indexOf('=') : -1; return { v, on: (i < 0 ? a : a.slice(0, i)).replace(/^#/, ''), text: i < 0 ? '' : a.slice(i + 1) } }) : [], task: m[1] === 'do' ? rest.join(' ') : '' }
}
/** The same for ANTOPIA's own page. */
export function onPage(cmd) {
  const m = /(?:page|surf|web)(?:\.py")?\s+(see|go|act)\b(.*)$/s.exec(cmd || ''), d = m && desk(`desk act x ${m[1] === 'act' ? m[2] : ''}`)
  return m ? { verb: m[1], to: m[1] === 'go' ? m[2].trim().replace(/^"(.*)"$/s, '$1') : '', steps: d?.steps || [] } : null
}
/** Its steps in that window, one after the other. */
export const presses = d => d?.steps.length ? h`<ol class="stp1">${d.steps.map(s => h`<li>${s.v !== 'press' && s.text ? h`<span>${s.on}</span><b>${s.text}</b>` : h`<b>${s.on.replace(/(.)Button$/, '$1')}</b>`}</li>`)}</ol>` : d?.task ? h`<p class="dk2">${d.task}</p>` : ''

export function wants(tool, r) {
  if (tool === 'Bash' || tool === 'PowerShell') {
    if (r.why.includes('page')) return 'wants to use ANTOPIA'
    if (r.why.includes('surf')) return 'wants to use the web'
    if (r.why.includes('fetch')) return 'wants to read the web'
    if (r.why.includes('desktop')) return 'wants to work in a program on your computer'
    if (r.why.includes('steps')) return 'wants to work in a program on your computer'
    if (r.why.includes('apps')) return 'wants to see which programs are open'
    if (r.why.includes('window')) return 'wants to look at a program on your computer'
    if (r.why.includes('publish')) return 'wants to publish something'
    if (r.why.includes('check:test')) return 'wants to run the tests'
    if (r.why.includes('destroy')) return 'wants to run a command that deletes or rewrites'
    if (r.why.includes('network')) return 'wants to use the internet'
    return 'wants to run a command'
  }
  return { Permission: 'asks for your permission', Edit: 'wants to edit a file', Write: 'wants to write a file', Read: 'wants to read a file', WebFetch: 'wants to open a web page', WebSearch: 'wants to search the web', ExitPlanMode: 'wants you to approve its plan' }[tool] || `wants to use ${tool}`
}
export const FLAG = {
  unplanned: ['Not in the plan', ''], sensitive: ['Sensitive', ''], deleted: ['Deleted', 'bad'], 'tests-cut': ['Tests removed', 'bad'],
}
export const flags = f => f.flags.map(x => h`<span class="flag ${FLAG[x][1]}">${FLAG[x][0]}</span>`)

/** What a task has cost: as reported, or worked out from its text at list prices and then marked so. */
export const bill = t => t.cost ? money(t.cost) : t.est ? (t.guess && t.est >= .01 ? '≈ ' : '') + money(t.est) : ''

/** Scripts play the agents of a practice run, under the names and marks of real platforms. This says so. */
export const PRAC = 'A practice run: scripts play these agents. No account is used and nothing is charged.'
export const practice = t => t?.engine === 'demo' ? h`<span class="prac1" title="${PRAC}">Practice</span>` : ''
