// The first visit: who you are, what the site may do on this computer, your agents, a project, how much goes on without you.
// The public page connects to the program on your computer before anything else: the sign-in and the agents live there. The program asks you there itself.
import { copyCode, letters } from './github.js?v=1b6b0837d3'
import { NAME, get, h, icon, patch, post } from './core.js?v=1b6b0837d3'
import { S, mark, usable } from './store.js?v=1b6b0837d3'
import { wordmark } from './logo.js?v=1b6b0837d3'
import { sheet } from './printout.js?v=1b6b0837d3'

const W = { on: false, at: 'signin', link: null, acc: null, mail: '', state: '', err: '', left: 90, past: true, start: true, note: false, can: { fix: true, visit: true }, from: '', repo: '', mk: null, busy: '', found: [], done: null, kit: null }
const NAMES = { connect: 'Connect', signin: 'Sign in', account: 'Account', allow: 'Permissions', agents: 'Agents', project: 'Project', autonomy: 'Autonomy', kit: 'Set up' }
const order = () => Object.keys(NAMES).slice(W.link ? 0 : 1), place = () => order().indexOf(W.at)      // the program's own page needs no connection
const HOW = [['ask', 'Ask me', {}], ['help', 'Help each other', { fix: true, visit: true }], ['auto', 'Autopilot', { fix: true, visit: true, cross: true, merge: true }]]
const CAN = [['fix', 'Fix failed tests', 'Without waiting for you'], ['visit', 'Drop by', 'Another agent leaves a remark on each answer'], ['cross', 'Check each other', 'Before a larger change reaches you'], ['merge', 'Merge low-risk work', 'Tested, and you can undo it']]
const root = Object.assign(document.createElement('div'), { id: 'welcome' }), left = document.createElement('div'), art = Object.assign(document.createElement('canvas'), { className: 'wlart' })
left.className = 'wlhost'; art.setAttribute('aria-hidden', 'true')
let show = null, tick = 0, poll = 0
const base = p => p.split(/[\\/]/).at(-1)
const go = (w, act, off, busy) => h`<button class="wlgo" data-w="${act}" ${off || busy ? 'disabled' : ''}>${busy ? h`<i class="spin"></i>${w}` : h`${w}<svg class="i" viewBox="0 0 16 16" aria-hidden="true"><path d="M2.5 8h11M9 3.500 13.500 8 9 12.500"/></svg>`}</button>`
const sw = (k, on, act = 'tog', w = k) => h`<input type="checkbox" class="switch" data-w="${act}" data-v="${k}" aria-label="${w}" ${on ? 'checked' : ''}>`
const row = (w, t, end, ic = '') => h`<div class="wlr1" data-k="${w}">${ic}<div><b>${w}</b>${t ? h`<small>${t}</small>` : ''}</div>${end}</div>`
const seg = (label, l, at, act) => h`<div class="wl3" data-k="${label}"><span>${label}</span><div class="wlseg" role="radiogroup" aria-label="${label}" style="--n:${l.length};--i:${l.findIndex(x => x[0] === at)}">${l.map(([k, w]) => h`<button role="radio" aria-checked="${k === at}" data-w="${act}" data-v="${k}">${w}</button>`)}</div></div>`
const head = (w, t) => h`<ol class="wlbars" aria-label="Step ${place() + 1} of ${order().length}">${order().map((x, i) => h`<li class="${i <= place() ? 'ok' : ''}"></li>`)}</ol><h1>${w}</h1><p class="wl2">${t}</p>`
const bad = (w, t = '') => w ? h`<p class="wlbad" role="alert"><b>${w}</b>${t ? h` ${t}` : ''}</p>` : ''
const box = (label, v, ok) => h`<div class="wl3" data-k="${label}"><span>${label}</span><div class="wlbox"><span class="cut">${v}</span>${ok ? h`<i class="wlok">${icon('check')}</i>` : ''}</div></div>`

/** What the sheet at the right prints: the steps the program really takes, the current one first. */
function TEXT() {
  const ready = S.agents.filter(usable).map(a => `  ${a.id.padEnd(12)} ready`)
  return [{
    connect: W.state === 'window' ? ['> waiting for your yes', '', '  window     open', '  key        not yet made', ''] : ['> antopia start', '', `  program    ${W.err === 'off' ? 'not running' : W.state === 'ok' ? 'connected' : '...'}`, '  address    this computer', '  asks       once', ''],
    signin: ['> antopia login', '', '  identity   github', '  password   never asked', '  kept in    ~/.antopia', ''],
    allow: ['> antopia allow', '', '  agents     run', '  projects   in a copy', `  history    ${W.past ? 'read' : 'off'}`, `  startup    ${W.start ? 'on' : 'off'}`, `  notify     ${W.note ? 'on' : 'off'}`, ''],
    account: ['> gh api user/emails', '', `  login      ${W.acc?.login ? 'ok' : '...'}`, `  e-mail     ${W.acc?.emails?.length ? 'verified' : '...'}`, '  scope      user:email, read', ''],
    agents: ['> antopia agents', '', ...(ready.length ? ready : ['  looking']), ''],
    project: ['> git worktree add', '', '  main', '  |-- antopia/atta-task-f9c3', '  |-- antopia/lasius-count-3b4e', "  '-- antopia/myrmica-deck-bbc9", ''],
    kit: ['> antopia fetch', '', ...KIT.map(([k, w]) => `  ${w.toLowerCase().padEnd(18)}${!W.kit ? '...' : !W.kit[k] ? 'not for this system' : W.kit[k].ready ? 'ready' : W.kit[k].bad ? 'failed' : Math.round((W.kit[k].at || 0) * 100) + '%'}`), '  checked by  sha256', ''],
    autonomy: ['> antopia open', '', ...Object.entries({ fix: 0, visit: 0, cross: 0, merge: 0, ...W.can }).map(([k, v]) => `  ${k.padEnd(11)}${v ? 'on' : 'off'}`), ''],
  }[W.at], CODE].flat()
}
const CODE = `def pair(site):
    """A new key, if the person agrees."""
    if site not in SITES:
        raise ValueError("can't connect")
    if not ask(site):
        said_no[site] = time.time()
        raise ValueError("Not allowed")
    key = secrets.token_urlsafe(32)
    keep(site, sha256(key.encode()))
    return key

def start(task):
    wt = worktree(task.repo, task.branch)
    with lock:
        busy = [t for t in tasks if t.on]
        if len(busy) >= limit:
            return queue(task)
    run(task.engine, wt, task.prompt)

def passes(tool, inp, wt):
    if leaves(wt, tool, inp):
        return ask_person(tool, inp)
    return True

def merge(task):
    if not tests(task.wt):
        return send_back(task)
    git("merge", "--no-ff", task.branch)
    note(task, "merged", undo=True)`.split('\n')
function signin() {
  return h`${head(`Sign in to ${NAME}`, 'With your GitHub account.')}<button class="wlgo" data-w="github">${icon('github')}Continue with GitHub</button>`
}
/** The window that Windows will show, drawn before it comes, so that nobody presses an unknown one. */
const picture = () => h`<div class="wlwin" aria-hidden="true"><header><span>${NAME}</span><i>${icon('x')}</i></header><p><em>?</em><span>Let antopia.site use the agents on this computer?</span></p><footer><b>Yes</b><span>No</span></footer></div>`
/** The agents run on a computer, and a page on a phone has no way to it. */
const PHONE = /iPhone|iPad|Android/.test(navigator.userAgent) || /Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1
function connect() {
  if (PHONE) return head('Open it on your computer', `${NAME} and your agents run there. To follow them from this phone, open Settings, Phone on the computer and scan the code.`)
  if (W.state === 'window') return h`${head('Choose Yes in the window', `It is open on your screen. ${W.left} s left.`)}${picture()}<button class="wlback" data-w="cancel">Cancel</button>`
  if (W.err === 'off' && !W.state) return h`${head(`Start ${NAME}`, 'It runs on this computer. You sign in after that.')}
    <a class="wlgo" href="antopia:start" data-w="start">${W.began ? h`<i class="spin"></i>Starting` : `Start ${NAME}`}</a>${W.late ? bad('It has not started yet.', `Open ${NAME} on this computer yourself, and this page goes on.`) : ''}`
  return h`${head('Connect to this computer', 'This page may then start your agents and see your projects.')}
    ${W.err === 'browser' ? bad('Your browser said no.', 'Allow access to this device in its site settings.') : bad(W.err)}${W.state === 'ok' ? h`<button class="wlgo" disabled data-ok>${icon('check')}Connected</button>` : go(W.busy !== 'join' ? 'Connect' : W.asks ? 'Choose Allow in your browser' : 'Connecting', 'join', false, W.busy === 'join')}`
}
/** What is still to be fetched. The installer brings most of it along. */
function need() {
  if (!W.kit) return ''
  const n = KIT.reduce((s, [k]) => s + (W.kit[k] && !W.kit[k].ready ? W.kit[k].size || 0 : 0), 0)
  return n ? `Fetches ${Math.max(1, Math.round(n / 1e6))} MB, once` : 'Already here'
}
function allow() {
  return h`${head(`What may ${NAME} use?`, 'You can change this in Settings.')}
    ${row('Run your agents', 'With your own sign-ins', h`<em>Required</em>`)}${row('Edit projects you choose', 'In a copy, until you merge', h`<em>Required</em>`)}
    ${row('Voice, listening and computer control', need(), h`<em>Required</em>`)}${row('Read past conversations', 'From Claude Code and Codex', sw('past', W.past, 'tog', 'Read past conversations'))}${row('Start with Windows', '', sw('start', W.start, 'tog', 'Start with Windows'))}${row('Notify me', '', sw('note', W.note, 'tog', 'Notify me'))}
    ${bad(W.err)}
    ${go('Allow access', 'allow', false, W.busy === 'allow')}`
}
/** The sign-in itself. GitHub's own tool does it, in a window and a page of its own; this only looks at the outcome. */
function account() {
  const a = W.acc
  if (!a) return h`${head('Verify your e-mail', 'Asking GitHub.')}<div class="wlwait"><i class="spin"></i></div>${bad(W.err)}`
  if (!a.tool) return h`${head('GitHub’s tool is missing', 'The sign-in needs it.')}<a class="wlgo" href="https://cli.github.com" target="_blank" rel="noreferrer">Get GitHub CLI${icon('out')}</a><button class="wlback" data-w="acc">Look again</button>`
  if (!a.login || !a.emails) return h`${head(a.login ? 'Verify your e-mail' : 'Sign in at GitHub', W.err ? 'GitHub gives you a code for this.' : 'Enter this code on GitHub’s page.')}
    ${a.login ? box('GitHub', a.login, true) : ''}${bad(W.err)}${W.err ? go('Get a new code', 'gh') : h`${letters(W.code)}<a class="wlgo" href="${W.url || '#'}" target="_blank" rel="noreferrer" data-w="open" ${W.code ? '' : 'aria-disabled="true"'}>${W.sent ? h`<i class="spin"></i>Waiting for GitHub` : h`Copy code and open GitHub${icon('out')}`}</a>${W.sent ? h`<button class="wlback" data-w="gh">Get a new code</button>` : ''}`}`
  if (!a.emails.length) return h`${head('Verify your e-mail', 'GitHub has no verified address of yours yet.')}${box('GitHub', a.login, true)}<a class="wlgo" href="https://github.com/settings/emails" target="_blank" rel="noreferrer">Open GitHub settings${icon('out')}</a><button class="wlback" data-w="acc">Look again</button>`
  return h`${head('Is this you?', 'Verified by GitHub.')}${box('GitHub', a.login, true)}
    ${a.emails.length === 1 ? box('E-mail', a.emails[0], true) : h`<div class="wl3" data-k="mails"><span>E-mail</span><div class="wlpick" role="radiogroup" aria-label="E-mail">${a.emails.slice(0, 5).map(e => h`<button role="radio" aria-checked="${W.mail === e}" data-w="mail" data-v="${e}" data-k="${e}"><span class="cut">${e}</span><i></i></button>`)}</div></div>`}
    ${bad(W.err)}${go('Continue', 'keep', !W.mail, W.busy === 'keep')}`
}
function agents_() {
  const l = S.agents.filter(a => a.state !== 'missing'), n = l.filter(usable).length
  if (W.busy === 'look') return h`${head('Which agents work here?', 'Looking on this computer.')}<div class="wlwait"><i class="spin"></i></div>`
  return h`${head('Which agents work here?', n ? 'Found on this computer.' : 'None is ready yet. Install one and sign in to it.')}
    ${l.map(a => row(a.name, usable(a) || a.state === 'off' ? '' : a.signin || 'Not signed in', usable(a) || a.state === 'off' ? sw(a.id, usable(a), 'agent', a.name) : '', h`<span class="wl5">${mark(a.id)}</span>`))}
    ${go('Continue', 'next')}<button class="wlback" data-w="look">Look again</button>`
}
const from = () => W.from || (W.repo || S.settings.repos?.length ? 'old' : 'new')
function project() {
  const l = [...new Set([W.repo, ...S.settings.repos || [], ...W.found].filter(Boolean))].slice(0, 4), at = from()
  return h`${head('Where should they start?', 'A project is a folder.')}
    ${seg('Project', [['old', 'Existing'], ['new', 'New']], at, 'from')}
    ${at === 'new' ? h`<label class="wl3" data-k="new"><span>Name</span><input type="text" id="wmk" maxlength="60" spellcheck="false" autocomplete="off" value="${W.mk || ''}" placeholder="my-project"></label>` : h`<div class="wl3" data-k="old"><span>Folder</span><div class="wlpick" role="radiogroup" aria-label="Folder">${l.map(p => h`<button role="radio" aria-checked="${W.repo === p}" data-w="repo" data-v="${p}" data-k="${p}" title="${p}"><span class="cut">${base(p)}</span><i></i></button>`)}<button data-w="pick" data-k="pick"><span>Choose a folder</span>${icon('folder')}</button></div></div>`}
    ${bad(W.err)}${go('Continue', 'project', at === 'new' ? !W.mk?.trim() : !W.repo, W.busy === 'mk')}`
}
function autonomy() {
  const same = HOW.find(([, , x]) => CAN.every(([k]) => !!x[k] === !!W.can[k]))
  return h`${head('How much on their own?', 'What leaves the copy always asks you.')}
    ${seg('Autonomy', HOW, same?.[0], 'how')}${CAN.map(([k, w, t]) => row(w, t, sw(k, W.can[k], 'can', w)))}
    ${go('Continue', 'end', false, W.busy === 'end')}`
}
const KIT = [['voice', 'Voice', 'Reads answers aloud, on this computer'], ['ear', 'Listening', 'Writes down what you say, on this computer'], ['control', 'Computer control', 'Lets an agent work in your programs when you ask']]
const settled = x => !x || x.ready || x.bad
/** The last step waits until everything has arrived. What can't be had is said, and holds nobody up. */
function kit() {
  const k = W.kit, all = k && KIT.every(([n]) => settled(k[n])), miss = k && KIT.filter(([n]) => k[n]?.bad)
  return h`${head(miss?.length && all ? miss.length > 1 ? 'Ready to begin' : 'Ready, with one thing missing' : all ? 'Everything is here' : 'Getting the last things', miss?.length && all ? 'What is missing can be fetched later in Settings.' : all ? 'You can take them off again in Settings.' : 'Downloaded once, for this computer only.')}
    ${KIT.map(([n, w, t]) => { const x = k?.[n], at = x?.ready ? 1 : x?.at || 0; return h`<div class="wlk" data-k="${n}"><div><b>${w}</b><span>${!k ? '' : !x ? 'Not for this system yet' : x.ready ? h`<i class="wlok">${icon('check')}</i>` : x.bad ? '' : `${x.say || 'Waiting'} ${Math.round(at * 100)}%`}</span></div><small>${x?.bad || t}</small><i class="wlp" role="progressbar" aria-label="${w}" aria-valuenow="${Math.round(at * 100)}"><em style="width:${(at * 100).toFixed(1)}%"></em></i></div>` })}
    ${go(all ? `Open ${NAME}` : 'One moment', 'open1', !all, W.busy === 'end')}${miss?.length && all ? h`<button class="wlback" data-w="refetch">Try again</button>` : ''}`
}
const fetchKit = async () => { W.kit = await get('kit').catch(() => W.kit); for (const [n, go1] of [['voice', () => post('voice', { do: 'get' })], ['ear', () => post('ear', { do: 'get' })], ['control', () => post('addprogram', { id: 'freefall' })]]) if (W.kit?.[n] && !W.kit[n].ready && !W.kit[n].say) go1().catch(() => {}) }
let watch = 0
const follow = async () => { clearTimeout(watch); if (!W.on || W.at !== 'kit') return; W.kit = await get('kit').catch(() => W.kit); draw(); if (!KIT.every(([n]) => settled(W.kit?.[n])) || !W.kit) watch = setTimeout(follow, 500) }
function draw() {
  if (!W.on) return
  const body = { connect, signin, account, allow, agents: agents_, project, autonomy, kit }[W.at]
  const back = place() > (W.link ? 1 : 0)      // a connection that stands is not made again
  patch(left, h`<div class="wl0" role="dialog" aria-modal="true" aria-label="${NAMES[W.at]}"><header>${wordmark}${W.again ? h`<button class="wlback" data-w="shut">Close</button>` : ''}</header>
    <section class="wl1" data-k="s${W.at}${W.state === 'window' ? 1 : ''}">${body()}${back ? h`<button class="wlback" data-w="back">Back</button>` : ''}</section></div>`)
  show ||= sheet(art)
  show.say(TEXT())
}
const load = async () => { const d = await get('state'); Object.assign(S, { settings: d.settings, agents: d.agents }); W.repo ||= d.settings.repos?.[0] || '' }
async function look() {
  W.busy = 'look'; draw()
  const [a] = await Promise.all([post('agents').catch(() => null), new Promise(r => setTimeout(r, 1100))])
  if (a) S.agents = a
  W.busy = ''; draw()
  get('sessions').then(l => { W.found = (Array.isArray(l) ? l : []).filter(f => f.path && base(f.path).toLowerCase() === String(f.name).toLowerCase()).map(f => f.path).slice(0, 5); draw() }).catch(() => {})
}
const to = n => { W.at = n; W.err = ''; W.state = ''; draw(); clearTimeout(ask); if (W.code) { W.code = ''; post('ghstop').catch(() => {}) } if (n === 'account') { W.acc = null; W.busy = ''; draw(); who() } if (n === 'agents') look(); if (n === 'allow') get('kit').then(k => { W.kit = k; draw() }, () => {}); if (n === 'kit') { W.busy = ''; fetchKit().then(() => setTimeout(follow, 300)) } root.querySelector('.wl1')?.scrollTo(0, 0) }

let ask = 0
/** Looks who is signed in. When nobody is, GitHub is asked for a code at once. */
async function who() {
  const a = await get('account').catch(e => { W.err = e.message; return null })
  if (!W.on || W.at !== 'account') return
  if (a) { W.acc = a; W.mail = a.emails?.includes(W.mail) ? W.mail : a.emails?.[0] || '' }
  if (a?.login && a.emails) { W.busy = ''; W.err = '' } else if (a?.tool && !W.err) return DO.gh()
  draw()
}
/** While GitHub's page is open. */
async function wait() {
  const s = await get('ghstate').catch(() => null)
  if (!W.on || W.at !== 'account' || !W.code) return
  if (s?.state === 'ok') { W.code = ''; W.acc = null; W.busy = ''; draw(); return who() }
  if (s && s.state !== 'wait') { W.code = W.busy = ''; W.err = s.why || 'This code no longer works.'; return draw() }
  ask = setTimeout(wait, 2000)
}
/** Before all else on the public page: the browser asks, then Windows, each only once. */
async function join() {
  clearTimeout(poll); W.err = ''; W.busy = 'join'; W.state = 'browser'; W.asks = await W.link.asks(); draw()
  try {
    const known = await W.link.hello()
    if (!known) {
      W.left = 90; tick = setInterval(() => { W.left = Math.max(0, W.left - 1); if (W.left < 89) W.state = 'window'; draw() }, 1000)      // only a browser that does not ask by itself gets a window
      await W.link.pair()
      clearInterval(tick)
    }
    if (!W.on) return
    W.began = W.late = false; W.state = 'ok'; draw(); W.link.open(); await new Promise(r => setTimeout(r, 700))
    await load()
    W.busy = ''
    known && S.settings.met ? W.done?.() : to('signin')        // this browser has been here before: straight on
  } catch (e) {
    clearInterval(tick); W.busy = ''; W.state = ''
    W.err = e.why || e.message
    if (W.err === 'off') again()
    draw()
  }
}
/** Everything on the list at once. */
async function permit() {
  W.err = ''; W.busy = 'allow'; draw()
  try {
    await load()
    await post('settings', { past: W.past }).catch(() => {})
    await post('startup', { on: W.start }).catch(() => {})
    if (W.note) localStorage.notify = await Notification.requestPermission().catch(() => '') === 'granted' ? '1' : '0'
    fetchKit()          // it arrives while the next questions are answered
    W.busy = ''; to('agents')
  } catch (e) { W.busy = ''; W.err = e.message; draw() }
}
/** The program is not running: looks for it until it does, and goes on by itself. */
const again = () => { clearTimeout(poll); poll = setTimeout(async () => { if (!W.on || W.at !== 'connect' || W.err !== 'off' || W.busy) return; await W.link.there() ? join() : again() }, 2000) }
async function finish(auto) {
  W.busy = 'end'; draw()
  await post('settings', { auto: { fix: false, visit: false, cross: false, merge: false, ...auto } }).catch(() => {})
  await post('settings', { met: true }).catch(() => {})
  localStorage.met = '1'
  close()
  W.done?.(W.repo)
}
function close() { W.on = false; clearInterval(tick); clearTimeout(poll); show?.stop(); show = null; root.classList.add('out'); document.body.classList.remove('wl'); setTimeout(() => { root.remove(); left.textContent = ''; root.className = '' }, 450) }

const DO = {
  github() { to('account') }, join, start() { W.began = true; W.late = false; setTimeout(draw, 50); setTimeout(() => { if (W.on && W.err === 'off') { W.began = false; W.late = true; draw() } }, 15000) }, acc() { W.acc = null; draw(); who() }, mail(b) { W.mail = b.dataset.v; draw() },
  async gh(b) { clearTimeout(ask); W.err = W.code = ''; W.sent = false; W.busy = 'gh'; draw(); try { const r = await post('ghlogin', { fresh: !!b }); if (!W.on || W.at !== 'account') return; W.code = r.code; W.url = r.url; draw(); wait() } catch (e) { W.busy = ''; W.err = e.message; draw() } },
  open() { if (W.code) { copyCode(W.code); W.sent = true; setTimeout(draw, 50) } },
  async keep() { W.busy = 'keep'; draw(); try { await post('account', { email: W.mail }); W.busy = ''; W.link && S.settings.met ? W.done?.() : to('allow') } catch (e) { W.busy = ''; W.err = e.message; draw() } }, back() { to(order()[place() - 1]) }, next() { to(order()[place() + 1]) },
  allow: permit, cancel() { clearInterval(tick); W.state = ''; W.busy = ''; draw() }, look,
  shut: () => close(),
  repo(b) { W.repo = b.dataset.v; W.err = ''; draw() }, how(b) { W.can = { ...HOW.find(x => x[0] === b.dataset.v)[2] }; draw() }, from(b) { W.from = b.dataset.v; W.err = ''; draw(); if (W.from === 'new') root.querySelector('#wmk')?.focus() },
  async pick() {
    const i = await post('pick').catch(e => ({ why: 'x', text: e.message }))
    if (i.why === 'cancelled') return
    if (i.path && !i.ok && i.why !== 'missing') await post('begin', { path: i.path }).catch(e => { W.err = e.message })
    if (i.path && !W.err) { W.repo = i.path; W.found = [i.path, ...W.found] } else W.err ||= i.text || 'That folder can’t be used'
    draw()
  },
  async project() {
    if (from() === 'new') { W.busy = 'mk'; draw(); try { W.repo = (await post('newproject', { name: W.mk.trim() })).path; W.busy = ''; to('autonomy') } catch (e) { W.busy = ''; W.err = e.message; draw() } } else to('autonomy')
  },
  end: () => to('kit'), open1: () => finish(W.can), refetch: () => fetchKit().then(() => setTimeout(follow, 300)),
}
root.addEventListener('click', e => { const b = e.target.closest('[data-w]'); if (!b || b.disabled || b.matches('input')) return; e.stopPropagation(); if (b.getAttribute('aria-disabled') === 'true') return e.preventDefault(); DO[b.dataset.w]?.(b) })
root.addEventListener('input', e => { if (e.target.id === 'wmk') { W.mk = e.target.value; draw() } })
root.addEventListener('change', async e => {
  const { w, v } = e.target.dataset
  if (w === 'can') { W.can = { ...W.can, [v]: e.target.checked }; draw() }
  if (w === 'tog') { W[v] = e.target.checked; draw() }
  if (w === 'agent') { const a = await post('useagent', { engine: v, on: e.target.checked }).catch(() => null); if (a) S.agents = a; draw() }
})
root.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Enter' && e.target.matches('input[type=text]')) root.querySelector('.wlgo:not(:disabled)')?.click() })
document.addEventListener('keydown', e => { if (W.on && !root.contains(e.target)) e.stopImmediatePropagation() }, true)

/** link: how the public page reaches the program; without it this is the program's own page. */
export function welcome(o = {}) {
  Object.assign(W, { on: true, at: o.link ? 'connect' : 'signin', began: false, late: false, link: o.link || null, done: o.done, again: !!S.settings?.met, err: o.err || '', state: '', busy: '', past: S.settings?.past !== false })
  root.append(left, art); document.body.append(root); document.body.classList.add('wl')
  draw()
  if (W.err === 'off') again()
}
