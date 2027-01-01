// The windows on the front page are the real interface, main.js and everything it needs, unchanged. What stands in for
// the server is this file: it plays a recorded practice run (record.py), and wherever that run needed a person, it waits
// for the visitor. Nothing is stored and nothing is sent.
const R = globalThis.TOUR || await (await fetch('tour.json?v=455afc7dba')).json()
const Q = Object.fromEntries(new URLSearchParams(globalThis.TOURQ ?? location.search))
const sec = () => Date.now() / 1000
import { NOTE, benchSample, browserSample, sample, vaultSample } from './sample.js?v=575db59b3e'
const inside = parent !== window && !globalThis.WHOLE       // a window on the front page, or the whole interface on a page of its own

// ---- a storage of its own, so that a window here never touches the settings of the real app on the same address
const kept = new Map(Object.entries({ theme: 'light', see: Q.see || 'live', colony: R.repo, looked: String(sec()), files: Q.files || '', around: Q.around ?? '1', slim: Q.slim || '', cursors: '0' }))
const store = new Proxy({}, {
  get: (_, k) => k === 'getItem' ? n => kept.get(n) ?? null : k === 'setItem' ? (n, v) => void kept.set(n, String(v)) : k === 'removeItem' ? n => void kept.delete(n) : kept.get(k),
  set: (_, k, v) => (kept.set(k, String(v)), true), deleteProperty: (_, k) => (kept.delete(k), true), has: (_, k) => kept.has(k),
})
for (const k of ['localStorage', 'sessionStorage']) Object.defineProperty(window, k, { value: store, configurable: true })

// ---- the page around it must not jump when something in here takes the focus or scrolls itself into view
let used = !inside
addEventListener('pointerdown', () => { used = true }, true)
// Someone scrolling down the page passes over a window: the page goes on. Once they have clicked in here, the window scrolls.
if (inside) {
  document.documentElement.addEventListener('pointerleave', () => { used = false })
  addEventListener('wheel', e => { if (used || e.ctrlKey) return; e.preventDefault(); e.stopImmediatePropagation(); parent.postMessage({ wheel: e.deltaY * (e.deltaMode === 1 ? 32 : e.deltaMode === 2 ? innerHeight : 1) }, '*') }, { capture: true, passive: false })
}
// The first press comes from the page around it, which lets the wheel pass until then.
if (inside) addEventListener('message', e => {
  if (e.source !== parent || !Array.isArray(e.data?.press)) return
  globalThis.HAND?.stop(); globalThis.HANDOFF?.()
  const [clientX, clientY] = e.data.press, t = document.elementFromPoint(clientX, clientY); if (!t) return
  used = true; const o = { bubbles: true, cancelable: true, composed: true, view: window, clientX, clientY, detail: 1, pointerType: 'mouse', isPrimary: true }
  t.dispatchEvent(new PointerEvent('pointerdown', { ...o, buttons: 1 })); t.dispatchEvent(new MouseEvent('mousedown', { ...o, buttons: 1 }))
  const field = t.closest('input,textarea,[contenteditable]'); field && focus.call(field, { preventScroll: true })
  t.dispatchEvent(new PointerEvent('pointerup', o)); t.dispatchEvent(new MouseEvent('mouseup', o)); t.click()
})
const focus = HTMLElement.prototype.focus
HTMLElement.prototype.focus = function () { if (used) focus.call(this, { preventScroll: true }) }
Element.prototype.scrollIntoView = function (o) {
  let p = this.parentElement
  while (p && !(p.scrollHeight > p.clientHeight + 1 && /auto|scroll/.test(getComputedStyle(p).overflowY))) p = p.parentElement
  if (!p) return
  const a = this.getBoundingClientRect(), b = p.getBoundingClientRect(), how = o?.block || (o === false ? 'end' : 'start')
  const d = how === 'center' ? a.top + a.height / 2 - b.top - b.height / 2 : how === 'end' ? a.bottom - b.bottom : how === 'nearest' ? a.top < b.top ? a.top - b.top : Math.max(0, a.bottom - b.bottom) : a.top - b.top
  if (d) p.scrollBy({ top: d, behavior: o?.behavior || 'auto' })
}

// ---- the server's memory
const M = { tasks: {}, spans: {}, own: {}, log: [], notes: [], room: [], swarms: [], rows: [], got: new Map(), settings: { limit: 3, repos: [R.repo], share: true, me: { id: 'you', name: 'You' } } }
const lines = new Set()
let batch = []
function tell(m) { batch.push(m); if (batch.length === 1) queueMicrotask(() => { const l = batch; batch = []; for (const s of lines) s.onmessage?.({ data: JSON.stringify(l) }) }) }
function take(m, loud) {
  if (m.type === 'task') { const t = M.tasks[m.id] = { ...M.tasks[m.id], ...m.set, ...M.own[m.id] }; m = { type: 'task', task: t } }
  else if (m.type === 'span') { const l = M.spans[m.task] ||= [], i = l.findIndex(s => s.id === m.span.id); i < 0 ? l.push(m.span) : l[i] = m.span }
  else if (m.type === 'log') M.log = [...M.log, m.entry].slice(-80)
  else if (m.type === 'notes') M.notes = m.notes
  else if (m.type === 'room') { if (!M.room.some(e => e.id === m.entry.id)) M.room.push(m.entry) }
  else if (m.type === 'swarm') { const i = M.swarms.findIndex(s => s.id === m.swarm.id); i < 0 ? M.swarms.push(m.swarm) : M.swarms[i] = m.swarm }
  else if (m.type === 'decision') M.rows.push(m.row)
  if (loud) tell(m)
}

// ---- time: every stretch between two waits keeps its own shift from recorded time to now
const parts = R.parts, from = k => k ? parts[k].at : 0, shift = parts.map(() => null)
const partOf = t => { let k = 0; while (k + 1 < parts.length && from(k + 1) <= t) k++; while (shift[k] == null && k) k--; return k }
const real = x => typeof x === 'number' ? x > 1e9 && x < 3e9 ? x + shift[partOf(x - R.zero)] : x : Array.isArray(x) ? x.map(real) : x && typeof x === 'object' ? Object.fromEntries(Object.entries(x).map(([k, v]) => [k, real(v)])) : x
function run(k, i, loud) {
  const e = parts[k].events[i]
  if (e[1] === 'get') M.got.set(e[2], [real(R.texts[e[3]])][0]); else take(real(e[2]), loud)
}

// Where this window comes in: every wait before it has been answered already.
const find = w => w === 'end' ? parts.length : +w ? +w : Math.max(1, parts.findIndex(p => p.on === w || p.mark === w))
let k = Q.at ? find(Q.at) : 1, ahead = +(Q.after || 0)
{
  const t1 = (parts[k]?.at ?? parts.at(-1).events.at(-1)[0] + 1), stop = Q.at ? t1 : ahead, t0 = sec() - R.zero - stop
  for (let j = 0; j < k; j++) { shift[j] = t0; parts[j].done = 0; while (parts[j].done < parts[j].events.length && parts[j].events[parts[j].done][0] <= stop) run(j, parts[j].done++, false) }
}
const busy = sample(M, R, sec, take)
const browser = Q.demo === 'browser' ? browserSample(M, tell, sec) : null
const vault = ['vault', 'bench'].includes(Q.demo) || Q.act === 'replay' ? vaultSample(sec, R.repo) : null
const bench = Q.demo === 'bench' ? benchSample(sec, tell) : null
if (browser) {
  localStorage.tabs = JSON.stringify(browser.www.tabs.map(t => ({ at: 'web', id: t.id, hash: '#/web/' + t.id })))
  // The browser's JPEG stream works without an RTC connection or an external page.
  window.RTCPeerConnection = undefined
  window.open = () => null
}
if (Q.demo === 'vault') {
  M.notes.push(vault.fact)
  localStorage.vaultopen = '["*library"]'
}
if (bench) {
  localStorage.benchdock = 'plots'
  localStorage.benchhigh = '215'
}
if (vault) globalThis.tourAsset = (path) => {
  const u = new URL(path, 'https://practice.invalid')
  return vault.image(u) || bench?.image(u) || ''
}
/** Play what follows an answer. Two stretches can run at once, as two agents do. */
const playing = new Set()
function play(j) { if (shift[j] != null && parts[j].done != null) return; parts[j].done = 0; shift[j] = sec() - R.zero - from(j); playing.add(j) }
if (!Q.at) playing.add(0)
const stopped = () => Q.at || !playing.size ? null : 1
let away = document.hidden ? sec() : 0, seen = true
setInterval(() => {
  browser?.tick(seen)
  if (!seen) return
  busy()
  for (const j of playing) {
    const p = parts[j], t = sec() - R.zero - shift[j]
    while (p.done < p.events.length && p.events[p.done][0] <= t) run(j, p.done++, true)
    if (p.done >= p.events.length) playing.delete(j)
  }
}, 60)
addEventListener('message', e => {
  if (e.source !== parent || typeof e.data?.seen !== 'boolean') return
  if (e.data.seen === seen) return
  seen = e.data.seen
  if (!seen) away = sec(); else for (const j of playing) shift[j] += sec() - away        // out of sight, the run stands still
})

// ---- what the interface asks for, and what it does
const REC = 'This window plays a recorded run'
const no = why => { throw Error(why) }
const gate = (on, id, req) => parts.findIndex((p, j) => shift[j] == null && p.on === on && p.task === id && (!req || p.req === req))
const push = (id, set) => { M.own[id] = { ...M.own[id], ...set }; take({ type: 'task', id, set: {} }, true) }
let made = 0
const ends = (id, state) => { const t = M.tasks[id]; push(id, { state, doing: null, phases: [...t.phases, [sec(), state]] }) }
const span = (id, o) => take({ type: 'span', task: id, span: { lane: 'main', name: '', label: '', ok: null, id: 'v' + ++made, t0: sec(), t1: sec(), ...o } }, true)
const later = (ms, f) => setTimeout(f, ms)
const DO = {
  ...vault?.post,
  ...browser && { www: browser.post },
  ...bench && { bench: bench.post },
  decide(b) {
    const j = gate('decide', b.task, b.req); if (j < 0) no('That was answered already')
    const p = parts[j], said = p.answers && Object.values(p.answers)[0], got = b.answers && Object.values(b.answers)[0]
    if (!!b.allow !== !!p.allow) no(`${REC}. In it, the answer was “${p.allow ? 'Allow' : 'Deny'}”`)
    if (said && String(got) !== said) no(`${REC}. In it, the answer was “${said}”`)
    play(j)
  },
  merge(b) {
    if (!parts.some(p => p.task === b.task)) { ends(b.task, 'merged'); return { ok: true } }
    const j = gate('merge', b.task), first = parts.findIndex((p, i) => shift[i] == null && p.on === 'merge')
    if (j < 0) no('That is merged already')
    if (parts[j].result && !parts[j].result.ok ? j !== first : parts.slice(0, j).some((p, i) => shift[i] == null && p.task === b.task)) no(`${REC}. In it, “${M.tasks[parts[first].task].title}” was merged first`)
    if (j === parts.length - 1 || parts[j + 1]) play(j)
    return parts[j].result
  },
  second(b) { const j = gate('second', b.task); if (j < 0) no(`${REC}. A second opinion needs a real agent`); play(j) },
  send(b) {
    const j = b.back ? gate('send', b.task) : -1
    if (j >= 0) return void play(j)
    span(b.task, { kind: 'user', text: b.text, label: b.text })
    later(1300, () => span(b.task, { kind: 'model', name: 'model', ok: true, text: 'I read your message. I’m a scripted practice agent, so I can’t act on free-form notes.' }))
  },
  sign(b) { const e = M.room.find(e => e.id === b.on); if (!e) return; const l = e.signs ||= [], i = l.findIndex(s => s.by === 'You' && s.sign === b.sign); i < 0 ? l.push({ sign: b.sign, by: 'You' }) : l.splice(i, 1); tell({ type: 'room', entry: e }) },
  chat(b) {
    const low = b.text.toLowerCase(), here = Object.values(M.tasks), to = here.filter(t => low.includes('@' + t.call.toLowerCase()) || /@(all|everyone)\b/.test(low))
    const say = o => take({ type: 'room', entry: { id: 'v' + ++made, t: sec(), repo: R.repo, engine: null, to: null, to_id: null, re: null, help: false, from_id: null, ...o } }, true)
    say({ kind: 'you', from: 'You', text: b.text, tos: to.map(t => t.id), att: [] })
    const type = (t, on) => tell({ type: 'typing', repo: R.repo, who: on ? { id: t.id, call: t.call, engine: t.plays } : null })
    const near = here.filter(t => t.repo === R.repo && ['running', 'review'].includes(t.state)), l = to.length ? to : near.slice(0, 3)
    const told = { 'Check every link on the site': '212 links read, one is broken: /visit-us. I\'m mending it now.', 'Make the product page load faster': 'The page is ready in 0.92 s, it was 2.70 s. I\'m on the last pictures.', 'Translate the checkout into French': 'The words are in. I\'m running the checkout once in French.', 'Show how many are left in stock': 'Done. The page says so once fewer than ten are left.', 'Add shipping fees': 'Ready. I\'d like to publish my branch, and I\'m waiting for your yes.' }, step = l.length > 3 ? 850 : 2200
    l.slice(0, 8).forEach((t, i) => { later(500 + i * step, () => type(t, true)); later((l.length > 3 ? 1100 : 2100) + i * step, () => { type(t, false); const n = t.changed.length, f = `${n} file${n === 1 ? '' : 's'} changed`; say({ kind: 'say', from: t.call, from_id: t.id, engine: t.plays, title: t.title, text: told[t.title] && to.length ? told[t.title] : ['review', 'merged'].includes(t.state) ? `Done with "${t.title}": ${f}${t.state === 'merged' ? ', and it is merged.' : ', and it waits for your review.'}` : `On it. I'm at "${t.title}", ${f} so far.` }) }) })
    return { to: to.length, started: [] }
  },
  settings(b) { Object.assign(M.settings, b); tell({ type: 'settings', settings: M.settings }) },
  addskill(b) { const x = SHELF.find(x => x.path === b.path); x.on = true; return x }, useskill(b) { SHELF.find(x => x.id === b.id).on = b.on }, dropskill(b) { SHELF.find(x => x.id === b.id).on = null },
  shelves(b) { M.settings.shelves = b.groups; tell({ type: 'settings', settings: M.settings }) },
  rename(b) { push(b.task, { call: b.name }) },
  seen(b) { push(b.task, { seen: sec() }) },
  viewed(b) { const t = M.tasks[b.task]; t.viewed = { ...t.viewed, [b.path]: b.on ? b.key : undefined } },
  notes(b) { M.tasks[b.task].notes = b.notes },
  launch(b) { return { ids: b.tasks.map(t => busy.start(b.repo, t.engine || b.engine, t.title, t.prompt)), repo: b.repo } },
  stop(b) { ends(b.task, 'stopped') }, discard(b) { ends(b.task, 'discarded') }, begin: () => ({ ok: true }),
  check() { return { ok: true } }, repo: b => ({ ok: true, path: b.path, name: 'corner-shop' }), offer: () => ({}),
}
for (const n of ['cursors', 'agents', 'teach']) DO[n] ||= () => {}
const usual = id => (M.spans[id] || []).map(s => ({ ...s, ...R.guess[id]?.[s.id] }))
/** Skills for practice: they show how the page works and are kept nowhere. */
const REPOS = [{ repo: 'practice/writing', text: 'Texts that people finish reading', stars: 4120 }, { repo: 'practice/web', text: 'Pages that hold up when they are used', stars: 2875 }, { repo: 'practice/data', text: 'From a messy file to a chart you can trust', stars: 960, born: true }]
const SHELF = [['release-notes', 'writing', 'Turn merged changes into notes a customer understands. Use before a release.', '1. Read the merged changes\n2. Keep what a customer notices\n3. Say what they can do now, and nothing about the code', 3, 0, true], ['plain-words', 'writing', 'Edit a text until each sentence says one thing.', '- Cut what repeats\n- Name who does what\n- Read it once more from the top', 1, 0, true],
  ['form-check', 'web', 'Test a form with wrong, empty and very long input. Use after changing one.', '1. Send it empty\n2. Send it with 5,000 letters\n3. Press the button twice', 4, 1, true], ['keyboard-only', 'web', 'Go through a page without a mouse and fix where you get stuck.', '- Tab through everything\n- The focus is always visible\n- Escape closes what is open', 2, 0, null],
  ['clean-table', 'data', 'Find doubled rows, broken dates and mixed units in a CSV file.', '1. Count before you change\n2. Keep the original\n3. Report what you removed', 5, 2, null], ['honest-chart', 'data', 'Choose a chart by the question and label it so it stands alone.', '- One question, one chart\n- Start bars at zero\n- Say where the numbers come from', 2, 0, null]]
  .map(([name, r, text, how, files, n, on]) => ({ id: name, name, repo: 'practice/' + r, path: 'skills/' + name, text, how, files, size: files * 2100, runs: Array(n).fill('check.py'), sha: 'a1b2c3d4e5f60718293a4b5c6d7e8f9012345678', on, used: [] }))
// Thirty days of made-up work for the pictures under the first page: more on weekdays, a little more each week.
const iso = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0')
const usage = () => {
  const rows = [], day = i => { const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() - i); return d }, WAVE = [.62, .9, .74, 1, .82, .55, .7]
  for (let i = 29; i >= 0; i--) { const d = day(i), k = (/0|6/.test(d.getDay()) ? .28 : 1) * (.55 + (29 - i) / 64) * WAVE[i % 7]; [['claude', 3.1e6], ['codex', 2.2e6], ['deepseek', .9e6]].forEach(([id, m], j) => { const v = Math.round(m * k * WAVE[(i + j * 3) % 7]); rows.push([iso(d), id, '', Math.round(v * .2), Math.round(v * .74), 0, Math.round(v * .06), +(v * 1.6e-6).toFixed(2), Math.round(v / 9e4)]) }) }
  return { since: iso(day(29)), today: iso(day(0)), rows, busy: false, all: 1, done: 1, asking: false, seen: {}, limits: { claude: { session: { mins: 300, reset: sec() + 7400, used: 22 }, week: { mins: 10080, reset: sec() + 262000, used: 46 } }, codex: { session: { mins: 300, reset: sec() + 9800, used: 11 }, week: { mins: 10080, reset: sec() + 341000, used: 31 } } } }
}
const GET = {
  usage, tables: () => [], commands: () => [],
  ...vault?.get,
  ...bench?.get,
  state: () => ({ now: sec(), terms: [], tasks: Object.values(M.tasks), settings: M.settings, agents: R.agents, log: M.log, notes: M.notes, room: M.room, far: {}, crew: R.crew, swarms: M.swarms, ...browser && { www: browser.www } }),
  task: q => ({ viewed: {}, notes: [], rules: [], wt: `C:\\work\\.antopia\\wt\\${q.id}`, ...M.tasks[q.id], spans: usual(q.id) }),
  activity: () => Object.keys(M.tasks).flatMap(id => usual(id).filter(s => s.t1 && ['tool', 'model'].includes(s.kind)).map(s => [s.t1, s.kind === 'tool' ? +(s.ok !== false) : 2, s.cost || 0, id])).concat(M.acts).sort((a, b) => a[0] - b[0]),
  decisions: () => M.rows, sessions: () => R.sessions || [],
  around: q => ({ pc: { cpu: 18, memory: 46, disk: 57 }, limits: {}, editors: [], folder: `C:\\work\\.antopia\\wt\\${q.id}`, copy: true }),
  files: () => [], where: q => ({ path: q.path }), skillnews: () => [],
  skills: () => SHELF.filter(x => x.on != null),
  skill: q => { const x = SHELF.find(x => q.id ? x.id === q.id : x.path === q.path); return { ...x, body: `# ${x.name}\n\n${x.text}\n\n${x.how}` } },
  skillfind: q => q.repo ? { repo: q.repo, skills: SHELF.filter(x => x.repo === q.repo).map(({ on, id, ...x }) => x) } : REPOS.filter(r => (r.repo + r.text).toLowerCase().includes((q.q || '').toLowerCase()) && (!q.new || r.born)),
}
const send = (d, code = 200) => new Response(JSON.stringify(d), { status: code, headers: { 'Content-Type': 'application/json' } })
const reach = window.fetch.bind(window)
window.fetch = async (url, o = {}) => {
  const u = new URL(typeof url === 'string' ? url : url.url, /^http/.test(location.href) ? location.href : 'http://here/'), m = u.pathname.match(/\/api\/(.+)$/)
  if (!m) return reach(url, o)
  try {
    if (o.method === 'POST') { await new Promise(r => setTimeout(r, 90)); return send((DO[m[1]] || (() => no(`${REC}. This works in ANTOPIA itself`)))(JSON.parse(o.body || '{}')) ?? { ok: true }) }
    const q = Object.fromEntries(u.searchParams)
    const asset = globalThis.tourAsset?.(u.href)
    if (asset) return reach(asset)
    if (GET[m[1]]) return send(GET[m[1]](q))
    const key = m[1] + '?' + Object.entries(q).map(([a, b]) => a + '=' + b).join('&')
    return M.got.has(key) ? send(M.got.get(key)) : send({ error: 'It is not there yet' }, 404)
  } catch (e) { return send({ error: e.message }, 400) }
}
window.EventSource = class extends EventTarget {
  constructor(path) {
    super()
    const u = new URL(path, 'https://practice.invalid')
    if (u.pathname === '/api/events') {
      lines.add(this)
      this.end = () => lines.delete(this)
    } else if (u.pathname === '/api/www' && !u.searchParams.has('film')) {
      this.end = browser?.stream(u.searchParams.get('id'), this)
    }
    this.readyState = 0
    this.opening = setTimeout(() => { this.readyState = 1; this.onopen?.() }, 0)
  }
  close() { clearTimeout(this.opening); this.readyState = 2; this.end?.() }
}
// Pictures are asked for by address, which nothing here can answer: they are put in place instead.
new MutationObserver(l => { for (const m of l) for (const i of m.type === 'attributes' ? [m.target] : [...m.addedNodes].flatMap(n => n.querySelectorAll ? [n, ...n.querySelectorAll('img')] : [])) {
  const s = i.nodeName === 'IMG' ? i.getAttribute('src') || '' : ''; if (s.startsWith('/api/picture')) { const p = new URLSearchParams(s.split('?')[1]).get('path'); if (R.pictures[p]) i.src = R.pictures[p] }
} }).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['src'] })

const task = n => Object.values(M.tasks).find(t => t.title.toLowerCase().includes(n))?.id
if (Q.go) location.hash = '#/' + Q.go.replace(/\{(.+?)\}/, (_, n) => task(n))
if (Q.demo === 'vault') location.hash = '#/data/n/' + encodeURIComponent(NOTE)

// ---- on the front page a window stays on its one page: what the page shows can be used, the sidebar, the tabs above it
// and links that lead elsewhere are only there to be seen
if (inside) {
  const page = u => { const p = (u.split('#')[1] || '/').slice(1).split('/'); return p[0] === 'task' ? p[0] + '/' + p[1] : p[0] }, on = () => globalThis.HAND; let home = location.hash, here = page(home)
  const css = document.createElement('style')
  const frozen = browser ? '.pane,.frame>:not(.work2,.strip),.strip > :not(.tabs),.strip .tabs button' : '.pane,.frame>:not(.work2)'
  css.textContent = frozen + '{pointer-events:none}a[data-shut]{cursor:default}'
  if (Q.demo === 'vault') css.textContent +=
    '.vroom:has(>.qm){grid-template-columns:170px minmax(0,1fr) 220px 245px}.vroom.v2:has(>.qm){grid-template-columns:170px minmax(0,1fr) 245px}.vroom>.qm{position:relative;width:auto;min-width:0;min-height:0}'
  if (bench) css.textContent += '.bn:has(.bn-pl) .bn-out .bn-f{display:none}'
  document.head.append(css)
  const shut = () => { for (const e of document.querySelectorAll(frozen)) e.inert = true }
  new MutationObserver(shut).observe(document.getElementById('app'), { childList: true, subtree: true })
  globalThis.HANDOFF = () => { globalThis.HAND = false; home = location.hash; here = page(home) }      // the visitor goes on where the hand was
  const allowed = url => {
    if (on()) return true
    if (Q.demo === 'vault') return /^#\/data(?:$|\/(?:n|graph|library)(?:\/|$))/.test(new URL(url).hash)
    if (browser) return browser.www.tabs.some(t => page(url) === 'web' && new URL(url).hash === '#/web/' + t.id)
    return page(url) === here
  }
  const leaves = a => a && !on() && !a.href.startsWith('data:') && (!a.getAttribute('href').startsWith('#') || !allowed(a.href))
  const stop = e => { e.preventDefault(); e.stopImmediatePropagation() }
  addEventListener('pointerover', e => { const a = e.target.closest?.('a[href]'); if (a) a.toggleAttribute('data-shut', leaves(a)) }, true)
  for (const n of ['click', 'auxclick']) addEventListener(n, e => { if (leaves(e.target.closest?.('a[href]'))) stop(e) }, true)
  addEventListener('hashchange', e => { if (!allowed(location.href)) { stop(e); history.replaceState(null, '', home) } }, true)
  addEventListener('keydown', e => {
    if (on()) return
    const box = e.target.closest?.('input,textarea,select,[contenteditable]'), mod = e.ctrlKey || e.metaKey
    if (mod ? !/^[acvxz]$|^Enter$/i.test(e.key) : !box && e.key.length === 1 && e.key !== ' ') { e.stopImmediatePropagation(); if (mod && /^[kjnpb]$/i.test(e.key)) e.preventDefault() }
  }, true)
}
await import('./main.js?v=81dbd463b0')
if (Q.demo === 'vault') {
  const { Q: mind } = await import('./mind.js?v=03e720a749')
  const { changed } = await import('./store.js?v=c024a580d3')
  Object.assign(mind, { on: true, m: vault.mind() })
  changed()
}
inside && parent.postMessage({ tour: 'ready' }, '*')
// The three buttons of the real window on Windows (own.js), at the right end of the top bar. Here they only show.
const sign = d => `<button type="button" tabindex="-1"><svg viewBox="0 0 16 16"><path d="${d}"/></svg></button>`, own = document.createElement('div')
own.id = 'own'; own.setAttribute('aria-hidden', 'true'); document.documentElement.classList.add('ownwin')
own.innerHTML = '<i></i>' + sign('M3.5 8h9') + sign('M4.6 3.5h6.8a1.1 1.1 0 0 1 1.1 1.1v6.8a1.1 1.1 0 0 1-1.1 1.1H4.6a1.1 1.1 0 0 1-1.1-1.1V4.6a1.1 1.1 0 0 1 1.1-1.1z') + sign('M4 4l8 8M12 4l-8 8').replace('type=', 'data-own="close" type=')
document.body.append(own)
// The laptop's camera sits in the middle of the top bar (portal.css, .cam). Tabs keep clear of it, as menus do on the real one: what would lie under it goes on to its right.
if (inside) {
  const rule = document.head.appendChild(document.createElement('style')), L = 606, END = 674; let due = 0
  const clear = () => {
    due = 0; rule.textContent = ''
    const m = new DOMMatrix(getComputedStyle(document.body).transform), x = v => (v - m.e) / m.a, k = [...document.querySelectorAll('.strip .tabs>*')], i = k.findIndex(e => { const r = e.getBoundingClientRect(); return r.width && x(r.right) > L && x(r.left) < END })
    if (i < 0) return
    const tab = k[i], r = tab.getBoundingClientRect()
    rule.textContent = `.strip .tabs>:nth-child(${i + 1}){margin-left:${Math.round(END - x(r.left) + (parseFloat(getComputedStyle(tab).marginLeft) || 0))}px!important}`
  }
  const soon = () => { due ||= requestAnimationFrame(clear) }
  new MutationObserver(soon).observe(document.getElementById('app'), { childList: true, subtree: true, characterData: true }); addEventListener('resize', soon); document.addEventListener('transitionend', e => e.target.closest?.('.pane,.strip') && soon()); soon()
}
if (inside && Q.act) { const hand = await import('./stagehand.js?v=a60a2ef5db'); globalThis.HAND = hand; hand.play(Q.act, () => seen).then(() => globalThis.HAND && globalThis.HANDOFF()) }
