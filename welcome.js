// The first visit: who you are, what the site may do on this computer, your agents, a project, how much goes on without you.
// The public page connects to the program on your computer before anything else: the sign-in and the agents live there. The program asks you there itself.
import { copyCode, letters } from './github.js?v=054b457bd1'
import { G, GG, begin, end as endGoogle, file as gfile, look as glook, steps as gsteps } from './google.js?v=0cc9d9eb31'
import { NAME, get, h, icon, patch, post, raw } from './core.js?v=6fda234961'
import { LOGOS, S, mark, usable } from './store.js?v=c024a580d3'
import { linuxFolder } from './linux.js?v=6b1d57ed22'
import { ATSTART, MAC } from './keys.js?v=cc06e13d26'
import { wordmark } from './logo.js?v=b824ffa4f6'
import { film, hush, land, opened, picture as pic, start } from './opening.js?v=5f66fdf6b2'

const W = { on: false, at: 'signin', link: null, acc: null, mail: '', state: '', err: '', left: 90, past: true, start: true, note: false, can: { fix: true, visit: true }, from: '', repo: '', mk: null, busy: '', found: [], done: null, kit: null }
const NAMES = { connect: 'Connect', signin: 'Sign in', account: 'GitHub', allow: 'Permissions', agents: 'Agents', project: 'Project', autonomy: 'Autonomy', kit: 'Set up' }
const order = () => W.must ? ['signin', 'account'] : Object.keys(NAMES).slice(W.link ? 0 : 1), place = () => order().indexOf(W.at)      // the program's own page needs no connection
const HOW = [['ask', 'Ask me', {}], ['help', 'Help each other', { fix: true, visit: true }], ['auto', 'Autopilot', { fix: true, visit: true, cross: true, merge: true }]]
const CAN = [['fix', 'Fix failed tests', 'Without waiting for you'], ['visit', 'Drop by', 'Another agent leaves a remark on each answer'], ['cross', 'Check each other', 'Before a larger change reaches you'], ['merge', 'Merge low-risk work', 'Tested, and you can undo it']]
const root = Object.assign(document.createElement('div'), { id: 'welcome' }), left = document.createElement('div'), art = Object.assign(document.createElement('canvas'), { className: 'wlart' }), skip = Object.assign(document.createElement('button'), { className: 'wlskip', textContent: 'Skip' })
left.className = 'wlhost'; art.setAttribute('aria-hidden', 'true')
let F = null, tick = 0, poll = 0, run = 0, signs = '', ran = null
/** The figure of points that belongs to each step. */
const FIG = { connect: 'link', signin: 'print', account: 'print', allow: 'gate', agents: 'crew', project: 'tree', autonomy: 'orbit', kit: 'count' }
const sleep = s => new Promise(r => setTimeout(r, s * 1000))
/** What the person chose; the figure follows it. */
function shape() {
  if (!F) return
  const K = F.K, a = W.acc, l = shown()
  K.join = W.state === 'ok' ? 1 : 0; K.scan = W.busy === 'join' || W.at === 'account' && !a?.emails?.length ? 1 : 0; K.known = W.at === 'account' && a?.emails?.length ? 1 : 0
  K.past = +W.past; K.start = +W.start; K.note = +W.note; K.look = W.busy === 'look' ? 1 : 0; l.forEach((x, i) => { K.on[i] = usable(x) ? 1 : 0 })
  K.old = from() === 'old' ? 1 : 0; K.typed = Math.min(1, (W.mk || '').trim().length / 16); K.free = CAN.reduce((s, [k]) => s + (W.can[k] ? 1 : 0), 0) / 2; K.load = part()
}
const shown = () => S.agents.filter(a => a.state !== 'missing' && LOGOS.includes(a.id)).slice(0, 9)
async function crewed() {
  const l = shown(), key = l.map(a => a.id).join()
  if (!F || key === signs) return
  signs = key; const p = await Promise.all(l.map(a => pic(globalThis.LOGO?.[a.id] || `logos/${a.id}.svg`)))
  if (key === signs && F) { F.signs(p.map(x => x || new Image(1, 1))); shape() }
}
async function figure(from) {
  const mine = ++run, at = W.at, K = F?.K
  if (!F) return
  F.quiet(1); K.open = 0
  if (at === 'project') K.grow = F.now.grow = 0
  if (at === 'agents') await crewed()
  if (mine !== run || !F) return
  shape(); await F.morph(at === 'kit' && ran ? 'ant' : FIG[at], { from })
  if (mine === run && at === 'project') K.grow = 1
}
const base = p => p.split(/[\\/]/).at(-1)
const go = (w, act, off, busy) => h`<button class="wlgo" data-w="${act}" ${off || busy ? 'disabled' : ''}>${busy ? h`<i class="spin"></i>${w}` : h`${w}<svg class="i" viewBox="0 0 16 16" aria-hidden="true"><path d="M2.5 8h11M9 3.500 13.500 8 9 12.500"/></svg>`}</button>`
const sw = (k, on, act = 'tog', w = k) => h`<input type="checkbox" class="switch" data-w="${act}" data-v="${k}" aria-label="${w}" ${on ? 'checked' : ''}>`
const row = (w, t, end, ic = '') => h`<div class="wlr1" data-k="${w}">${ic}<div><b>${w}</b>${t ? h`<small>${t}</small>` : ''}</div>${end}</div>`
const seg = (label, l, at, act) => h`<div class="wl3" data-k="${label}"><span>${label}</span><div class="wlseg" role="radiogroup" aria-label="${label}" style="--n:${l.length};--i:${l.findIndex(x => x[0] === at)}">${l.map(([k, w]) => h`<button role="radio" aria-checked="${k === at}" data-w="${act}" data-v="${k}">${w}</button>`)}</div></div>`
const head = (w, t) => h`<ol class="wlbars" aria-label="Step ${place() + 1} of ${order().length}">${order().map((x, i) => h`<li class="${i < place() ? 'ok' : i === place() ? 'on' : ''}"></li>`)}</ol><h1>${w}</h1><p class="wl2">${t}</p>`
const bad = (w, t = '') => w ? h`<p class="wlbad" role="alert"><b>${w}</b>${t ? h` ${t}` : ''}</p>` : ''
const box = (label, v, ok) => h`<div class="wl3" data-k="${label}"><span>${label}</span><div class="wlbox"><span class="cut">${v}</span>${ok ? h`<i class="wlok">${icon('check')}</i>` : ''}</div></div>`

function signin() {
  if (W.setup) return h`${head('Google needs to know this app', 'Once, for everyone who will use it.')}${gsteps()}${bad(GG.err)}<button class="wlback" data-w="nosetup">Back</button>`
  if (GG.at === 'wait') return h`${head('Choose your account', 'Google’s page is open in your browser.')}<div class="wlwait"><i class="spin"></i></div>${GG.url ? h`<a class="wlback wla" href="${GG.url}" target="_blank" rel="noopener noreferrer">Open the page again</a>` : ''}<button class="wlback" data-w="nogoogle">Cancel</button>`
  if (GG.at === 'ok') { const a = S.settings?.account || {}; return h`${head(`Hello${a.name ? `, ${a.name}` : ''}`, 'Signed in with Google.')}${box('E-mail', a.email || '', true)}${go('Continue', 'gdone')}` }
  const kept = S.settings?.account || {}
  return h`${head(`Sign in to ${NAME}`, GG.known ? 'GitHub comes after that.' : 'With an account you already have.')}<div class="wl2b">${GG.known || GG.own ? h`<button data-w="google">${G}<span>Google</span>${icon('right')}</button>` : ''}${GG.known ? '' : h`<button data-w="github">${icon('github')}<span>GitHub</span>${icon('right')}</button>`}</div>${GG.known || GG.own ? h`<p class="wlnt">Signing in with Google makes an ANTOPIA account with your name, e-mail and days of use. <a href="/privacy" target="_blank" rel="noopener">Privacy</a></p>` : ''}${bad(GG.err)}${kept.email && (!GG.known || kept.via === 'google') ? h`<button class="wlback cut" data-w="gdone">Go on as ${kept.email}</button>` : ''}`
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
  const startupLabel = S.linux ? 'Open when you sign in' : ATSTART
  return h`${head(`What may ${NAME} use?`, 'You can change this in Settings.')}
    ${row('Run your agents', 'With your own sign-ins', h`<em>Required</em>`)}${row('Edit projects you choose', 'In a copy, until you merge', h`<em>Required</em>`)}
    ${S.linux ? h`${row('Voice and listening', S.linux.voice || need(), '')}${row('Computer control', S.linux.control, '')}` : row(MAC ? 'Voice and listening' : 'Voice, listening and computer control', need(), h`<em>Required</em>`)}${row('Read past conversations', 'From Claude Code and Codex', sw('past', W.past, 'tog', 'Read past conversations'))}${row(startupLabel, '', sw('start', W.start, 'tog', startupLabel))}${(S.linux?.notify || window.Notification) ? row('Notify me', '', sw('note', W.note, 'tog', 'Notify me')) : ''}
    ${bad(W.err)}
    ${go('Allow access', 'allow', false, W.busy === 'allow')}`
}
/** The sign-in itself. GitHub's own tool does it, in a window and a page of its own; this only looks at the outcome. */
const viaG = () => S.settings?.account?.via === 'google', later = () => viaG() ? h`<button class="wlback" data-w="ghnext">Later</button>` : ''
function account() {
  const a = W.acc, g = viaG()
  if (g && a?.login) return h`${head('GitHub is connected', 'For your repositories and pull requests.')}${box('GitHub', a.login, true)}${go('Continue', 'ghnext')}`
  if (g && !a) return h`${head('Connect GitHub', 'For your repositories and pull requests.')}<div class="wlwait"><i class="spin"></i></div>${bad(W.err)}${later()}`
  if (!a) return h`${head('Verify your e-mail', 'Asking GitHub.')}<div class="wlwait"><i class="spin"></i></div>${bad(W.err)}`
  if (!a.tool) return h`${head('GitHub’s tool is missing', 'The sign-in needs it.')}<a class="wlgo" href="https://cli.github.com" target="_blank" rel="noreferrer">Get GitHub CLI${icon('out')}</a><button class="wlback" data-w="acc">Look again</button>${later()}`
  if (!a.login || !a.emails) return h`${head(a.login ? 'Verify your e-mail' : g ? 'Connect GitHub' : 'Sign in at GitHub', W.err ? 'GitHub gives you a code for this.' : 'Enter this code on GitHub’s page.')}
    ${a.login ? box('GitHub', a.login, true) : ''}${bad(W.err)}${W.err ? go('Get a new code', 'gh') : h`${letters(W.code)}<a class="wlgo" href="${W.url || '#'}" target="_blank" rel="noreferrer" data-w="open" ${W.code ? '' : 'aria-disabled="true"'}>${W.sent ? h`<i class="spin"></i>Waiting for GitHub` : h`Copy code and open GitHub${icon('out')}`}</a>${W.sent ? h`<button class="wlback" data-w="gh">New code</button>` : ''}`}${later()}`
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
/** Talking and listening belong to the program: they are fetched from the first page on, and it does not open without them. */
const MUST = ['voice', 'ear'], here = n => { const x = W.kit?.[n]; return !!W.kit && (MUST.includes(n) ? !x || x.ready : settled(x)) }
const part = () => { const l = KIT.map(([n]) => W.kit?.[n]).filter(Boolean), all = l.reduce((s, x) => s + (x.size || 1), 0); return !W.kit ? 0 : !all ? 1 : l.reduce((s, x) => s + (x.size || 1) * (x.ready ? 1 : x.at || 0), 0) / all }
/** The last step waits until everything has arrived. What can't be had is said, and holds nobody up. */
function kit() {
  const k = W.kit, all = k && KIT.every(([n]) => here(n)), miss = k && KIT.filter(([n]) => k[n]?.bad), stuck = miss?.some(([n]) => MUST.includes(n))
  return h`${head(stuck ? 'The voice did not arrive' : miss?.length && all ? 'Ready, with one thing missing' : all ? 'Everything is here' : 'Getting the last things', stuck ? 'It is needed. Check your connection, then try again.' : miss?.length && all ? 'It can be fetched later in Settings.' : all ? 'Talking and listening work on this computer.' : 'Downloaded once, for this computer only.')}
    ${KIT.map(([n, w, t]) => { const x = k?.[n], at = x?.ready ? 1 : x?.at || 0; return h`<div class="wlk" data-k="${n}"><div><b>${w}</b><span>${!k ? '' : !x ? 'Not for this system yet' : x.ready ? h`<i class="wlok">${icon('check')}</i>` : x.bad ? '' : `${x.say || 'Waiting'} ${Math.round(at * 100)}%`}</span></div><small>${x?.bad || t}</small><i class="wlp" role="progressbar" aria-label="${w}" aria-valuenow="${Math.round(at * 100)}"><em style="width:${(at * 100).toFixed(1)}%"></em></i></div>` })}
    ${stuck ? go('Try again', 'refetch') : go(all ? `Open ${NAME}` : 'One moment', 'open1', !all, W.busy === 'end')}${miss?.length && all ? h`<button class="wlback" data-w="refetch">Try again</button>` : ''}`
}
const fetchKit = async (only = KIT.map(k => k[0])) => { W.kit = await get('kit').catch(() => W.kit); for (const [n, go1] of [['voice', () => post('voice', { do: 'get' })], ['ear', () => post('ear', { do: 'get' })], ['control', () => post('addprogram', { id: 'freefall' })]]) if (only.includes(n) && W.kit?.[n] && !W.kit[n].ready && !W.kit[n].say) go1().catch(() => {}) }
let watch = 0
const follow = async () => { clearTimeout(watch); if (!W.on) return; W.kit = await get('kit').catch(() => W.kit); draw(); const done = W.kit && KIT.every(([n]) => settled(W.kit[n])); if (!done) { ran = null; watch = setTimeout(follow, W.at === 'kit' ? 500 : 1500) } else if (W.at === 'kit' && KIT.every(([n]) => here(n)) && !ran) { ran = 1; await sleep(.6); if (W.at === 'kit') figure() } }
/** What can be pressed stands in one line at the end: the next step first, the quiet ones beside it. */
function inrow(body) {
  const l = [], rest = String(body).replace(/<(a|button) class="(?:wlgo|wlback)\b[\s\S]*?<\/\1>/g, m => (l.push(m), ''))
  l.sort((a, b) => /^<\w+ class="wlback/.test(a) - /^<\w+ class="wlback/.test(b))
  return raw(rest + (l.length ? `<div class="wlact" data-k="act">${l.join('')}</div>` : ''))
}
function draw() {
  if (!W.on) return
  const body = { connect, signin, account, allow, agents: agents_, project, autonomy, kit }[W.at]
  const back = place() > (W.link ? 1 : 0)      // a connection that stands is not made again
  patch(left, h`<div class="wl0" role="dialog" aria-modal="true" aria-label="${NAMES[W.at]}"><header>${wordmark}</header>
    <section class="wl1" data-k="s${W.at}${W.state === 'window' ? 1 : ''}">${!W.must && (back || W.again) ? h`<button class="wlbk" data-w="${back ? 'back' : 'shut'}" aria-label="Back" title="Back">${icon('back')}</button>` : ''}${inrow(body())}</section><p class="wlv">${W.at !== 'kit' && W.kit && !MUST.every(here) ? MUST.some(n => W.kit[n]?.bad) ? 'The voice is not here yet. It is tried again at the end.' : h`<i style="--at:${Math.round(part() * 100)}%"></i>Voice and listening are on their way, ${Math.round(part() * 100)}%` : ''}</p></div>`)
  shape()
}
const load = async () => { const d = await get('state'); Object.assign(S, { settings: d.settings, agents: d.agents }); crewed(); W.repo ||= d.settings.repos?.[0] || '' }
async function look() {
  W.busy = 'look'; draw()
  const [a] = await Promise.all([post('agents').catch(() => null), new Promise(r => setTimeout(r, 1100))])
  if (a) S.agents = a
  await crewed(); W.busy = ''; draw()
  get('sessions').then(l => { W.found = (Array.isArray(l) ? l : []).filter(f => f.path && base(f.path).toLowerCase() === String(f.name).toLowerCase()).map(f => f.path).slice(0, 5); draw() }).catch(() => {})
}
const to = n => { if (n === 'signin') glook().then(draw); W.at = n; W.err = ''; W.state = ''; draw(); figure(W.from1); W.from1 = null; clearTimeout(ask); if (W.code) { W.code = ''; post('ghstop').catch(() => {}) } if (n === 'account') { W.acc = null; W.busy = ''; draw(); who() } if (n === 'agents') look(); if (n === 'allow') get('kit').then(k => { W.kit = k; draw() }, () => {}); if (n === 'kit') { W.busy = ''; fetchKit().then(() => setTimeout(follow, 300)) } root.querySelector('.wl1')?.scrollTo(0, 0) }

let ask = 0
/** Looks who is signed in. When nobody is, GitHub is asked for a code at once. */
async function who() {
  const a = await get('account').catch(e => { W.err = e.message; return null })
  if (!W.on || W.at !== 'account') return
  if (a) { W.acc = a; W.mail = a.emails?.includes(W.mail) ? W.mail : a.emails?.[0] || '' }
  if (a?.login && viaG() && W.must) return DO.ghnext()
  if (a?.login && (a.emails || viaG())) { W.busy = ''; W.err = '' } else if (a?.tool && !W.err) return DO.gh()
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
    W.began = W.late = false; W.state = 'ok'; draw(); W.link.open(); fetchKit(MUST); follow(); await new Promise(r => setTimeout(r, 700))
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
    if (W.note && S.linux?.notify) localStorage.notify = '1'
    else if (W.note && window.Notification) localStorage.notify = await Notification.requestPermission().catch(() => '') === 'granted' ? '1' : '0'
    fetchKit()          // it arrives while the next questions are answered
    if (F) { F.K.open = 1; await sleep(1) }
    W.busy = ''; to('agents')
  } catch (e) { W.busy = ''; W.err = e.message; draw() }
}
/** The program is not running: looks for it until it does, and goes on by itself. */
const again = () => { clearTimeout(poll); poll = setTimeout(async () => { if (!W.on || W.at !== 'connect' || W.err !== 'off' || W.busy) return; await W.link.there() ? join() : again() }, 2000) }
async function finish(auto) {
  W.busy = 'end'; draw()
  await post('settings', { auto: { fix: false, visit: false, cross: false, merge: false, ...auto } }).catch(() => {})
  await post('settings', { met: true }).catch(() => {})
  localStorage.met = '1'; opened()
  clearInterval(tick); clearTimeout(poll); clearTimeout(watch); W.on = false
  if (!F || F.calm) { close(); return W.done?.(W.repo) }
  left.classList.add('gone'); endGoogle()
  if (W.link) { sessionStorage.land = '1'; await sleep(.3); return W.done?.(W.repo) }
  hush(); document.body.classList.remove('wl'); W.done?.(W.repo)
  const f = F; F = null; await land(f, root, { from: W.from1 }); clear()
}
function close() { if (W.code) { W.code = ''; post('ghstop').catch(() => {}) } clearTimeout(ask); W.on = false; endGoogle(); clearInterval(tick); clearTimeout(poll); clearTimeout(watch); run++; root.classList.add('bye'); document.body.classList.remove('wl'); setTimeout(() => { F?.stop(); F = null; root.remove(); clear() }, 450) }
const clear = () => { left.textContent = ''; left.className = 'wlhost'; root.className = ''; signs = ''; ran = null }

const DO = {
  github() { endGoogle(); to('account') }, google() { if (!GG.known) { W.setup = true; return draw() } begin(draw) }, nosetup() { W.setup = false; GG.err = ''; draw() }, nogoogle() { endGoogle(); draw() }, gdone() { endGoogle(); viaG() ? to('account') : W.link && S.settings.met ? W.done?.() : to('allow') }, ghnext() { W.must ? close() : W.link && S.settings.met ? W.done?.() : to('allow') }, join, start() { W.began = true; W.late = false; setTimeout(draw, 50); setTimeout(() => { if (W.on && W.err === 'off') { W.began = false; W.late = true; draw() } }, 15000) }, acc() { W.acc = null; draw(); who() }, mail(b) { W.mail = b.dataset.v; draw() },
  async gh(b) { clearTimeout(ask); W.err = W.code = ''; W.sent = false; W.busy = 'gh'; draw(); try { const r = await post('ghlogin', { fresh: !!b }); if (!W.on || W.at !== 'account') return; W.code = r.code; W.url = r.url; draw(); wait() } catch (e) { W.busy = ''; W.err = e.message; draw() } },
  open() { if (W.code) { copyCode(W.code); W.sent = true; setTimeout(draw, 50) } },
  async keep() { W.busy = 'keep'; draw(); try { await post('account', { email: W.mail }); W.busy = ''; W.link && S.settings.met ? W.done?.() : to('allow') } catch (e) { W.busy = ''; W.err = e.message; draw() } }, back() { to(order()[place() - 1]) }, next() { to(order()[place() + 1]) },
  allow: permit, cancel() { clearInterval(tick); W.state = ''; W.busy = ''; draw() }, look,
  shut: () => close(),
  repo(b) { W.repo = b.dataset.v; W.err = ''; draw() }, how(b) { W.can = { ...HOW.find(x => x[0] === b.dataset.v)[2] }; draw() }, from(b) { W.from = b.dataset.v; W.err = ''; draw(); if (W.from === 'new') root.querySelector('#wmk')?.focus() },
  async pick() {
    const i = await linuxFolder('pick')?.catch(e => ({ why: 'x', text: e.message })) || { why: 'cancelled' }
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
root.addEventListener('click', e => { const b = e.target.closest('[data-w]'); if (!b || b.disabled || b.matches('input')) return; e.stopPropagation(); if (b.getAttribute('aria-disabled') === 'true') return e.preventDefault(); const q = b.getBoundingClientRect(); W.from1 = { x: q.left + q.width / 2, y: q.top + q.height / 2 }; F?.wave(W.from1.x, W.from1.y); if (b.dataset.w === 'repo' && F) { F.now.grow = .42; F.K.grow = 1 } DO[b.dataset.w]?.(b) })
root.addEventListener('input', e => { if (e.target.id === 'wmk') { W.mk = e.target.value; draw() } })
root.addEventListener('change', async e => {
  if ('gg' in e.target.dataset) return gfile(e.target.files[0], () => { if (GG.known && !GG.err) { W.setup = false; begin(draw) } draw() })
  const { w, v } = e.target.dataset, q = e.target.getBoundingClientRect(); F?.wave(q.left + q.width / 2, q.top + q.height / 2, .5)
  if (w === 'can') { W.can = { ...W.can, [v]: e.target.checked }; draw() }
  if (w === 'tog') { W[v] = e.target.checked; draw() }
  if (w === 'agent') { const a = await post('useagent', { engine: v, on: e.target.checked }).catch(() => null); if (a) S.agents = a; draw() }
})
root.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Escape' && W.again && !W.must) return close(); if (e.key === 'Enter' && e.target.matches('input[type=text]')) root.querySelector('.wlgo:not(:disabled)')?.click() })
document.addEventListener('keydown', e => { if (W.on && !root.contains(e.target)) e.stopImmediatePropagation() }, true)

/** link: how the public page reaches the program; without it this is the program's own page. */
export function welcome(o = {}) {
  endGoogle(); W.setup = false
  Object.assign(W, { on: true, at: o.link ? 'connect' : 'signin', began: false, late: false, link: o.link || null, done: o.done, must: !!o.must, again: !!S.settings?.met, err: o.err || '', state: '', busy: '', past: S.settings?.past !== false })
  root.append(art, left, skip); document.body.append(root); document.body.classList.add('wl')
  const first = !localStorage.filmed && !W.err && !W.must; localStorage.filmed = '1'
  if (first) root.classList.add('film')
  draw()
  if (W.err === 'off') again()
  if (!W.link) { glook().then(draw); fetchKit(MUST).then(() => setTimeout(follow, 300)); }
  let go2; const hurry = new Promise(r => { go2 = r }); skip.onclick = () => go2()
  start(art).then(async f => {
    if (!W.on) return f?.stop()
    F = f
    if (F && first && !F.calm) await film(F, false, hurry)
    crewed(); figure(); setTimeout(() => root.classList.remove('film'), first ? 850 : 0)      // the questions come when the points have left their place
  })
}

/** Nobody works here without a Google account, once Google knows the app. Whoever came before that is asked now; their tasks go on meanwhile. */
export function googled() {
  if (W.on || !S.settings || S.settings.met !== true || !S.acct?.known || S.settings.account?.via === 'google' || GG.at === 'wait') return
  welcome({ must: true })
}
