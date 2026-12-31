// Settings: a page of its own with its own list at the left. Every row here is a switch of something that works.
import { NAME, get, h, icon, now, post, raw, resetTime, since, solid, toast } from './core.js?v=dd5ed42e60'
import { S, taps, changed, modelName, usable, usual, mark } from './store.js?v=dd5ed42e60'
import { H } from './herd.js?v=dd5ed42e60'

export const PF = { about: null, q: '', busy: false }
/** What only the program knows: read when Settings opens. */
export function about(again) {
  if (PF.busy || PF.about && !again) return
  PF.busy = true
  get('about').then(d => { PF.about = d }).catch(() => { PF.about = {} }).finally(() => { PF.busy = false; changed() })
}
const ic = n => String(icon(n)).includes('undefined') ? solid(n) : icon(n)
const st = () => S.settings, a1 = () => PF.about || {}
const sw = (act, on, v, off = false) => h`<input type="checkbox" class="switch" data-act="${act}" ${v == null ? '' : h`data-v="${v}"`} ${on ? 'checked' : ''} ${off ? 'disabled' : ''}>`
const sel = (pick, val, opts, id) => h`<label class="sel pf8"><select data-pick="${pick}" ${id ? h`data-id="${id}"` : ''} aria-label="Choose">${opts.map(([v, w, n]) => h`<option value="${v}" ${n ? h`data-note="${n}"` : ''} ${String(v) === String(val) ? 'selected' : ''}>${w}</option>`)}</select>${icon('down')}</label>`
const btn = (act, w, ic, o = '') => h`<button class="btn" data-act="${act}" ${o}>${ic ? icon(ic) : ''}${w}</button>`
/** name, what it does, the control */
const r = (name, text, ctl, lead) => ({ name, text, ctl, lead })
const proj = p => p.split(/[\\/]/).at(-1)

const KINDS = [['ask', 'Something needs your yes', 'An agent stopped at a command, a question or a plan.'], ['done', 'A task is ready for review', 'It finished and is waiting for you to look.'], ['fail', 'A task failed or stopped', 'So that you can start it again or change the request.'], ['visit', 'Another agent left a remark', 'Someone dropped by and had something to say.']]
export const told = k => { try { return JSON.parse(localStorage.told || '{}')[k] ?? true } catch { return true } }
const LOOKS = [['light', 'Light'], ['dark', 'Dark'], ['auto', 'Same as Windows']]
const bar = (w, x) => { const p = Math.round(x?.used || 0); return h`<span class="pf9"><span>${w}</span><i><em style="width:${p}%" class="${p > 85 ? 'hi' : ''}"></em></i><b class="num">${p}%</b><small>${x?.reset > now() ? `until ${resetTime(x.reset)}` : ''}</small></span>` }

/** The code as points; the three corners stay whole, since a camera looks for them first. */
const code = rows => {
  const n = rows.length, eye = (r, c) => (r < 7 || r > n - 8) && c < 7 || r < 7 && c > n - 8, dots = rows.flatMap((l, r) => [...l].map((v, c) => v === '1' && !eye(r, c) ? `M${c + .5},${r + .5}h0` : '')).join('')
  const ring = ([x, y]) => `<rect x="${x + .5}" y="${y + .5}" width="6" height="6" rx="1.700" fill="none" stroke="#000"/><rect x="${x + 2}" y="${y + 2}" width="3" height="3" rx=".9"/>`
  return raw(`<svg class="qr1" viewBox="-3 -3 ${n + 6} ${n + 6}" role="img" aria-label="Code for your phone"><path d="${dots}" stroke="#000" stroke-width=".92" stroke-linecap="round"/>${[[0, 0], [n - 7, 0], [0, n - 7]].map(ring).join('')}</svg>`)
}
let ticks
taps.add(m => { if (m.type !== 'phone') return; if (m.phone.phones.length > (PF.had ?? 99)) { PF.qr = null; PF.had = 99; toast('Your phone is connected') } S.phone = m.phone; changed() })
const near = a => a.state !== 'missing' || (st().off || []).includes(a.id)
const SECTIONS = {
  profile: ['Profile', 'you', 'Your name, and the account your work is published under', () => [['', [
    r('Your name', 'Agents and people you share a project with see it.', h`<input type="text" id="pfname" data-in="pfname" maxlength="40" autocomplete="off" spellcheck="false" placeholder="${a1().github || 'Your name'}" aria-label="Your name" value="${st().me?.name || ''}">`),
    r('GitHub', a1().github ? 'Used to publish projects and to share them.' : a1().github === '' ? 'Sign in to publish and share projects. GitHub shows you what it allows.' : 'GitHub CLI is not installed on this computer.', a1().github ? h`<span class="pf7">${icon('github')}${a1().github}</span>` : a1().github === '' ? btn('pflogin', 'Sign in', 'github') : h`<a class="btn" href="https://cli.github.com" target="_blank" rel="noreferrer">Get it</a>`)]],
    ['What agents know about you', [{ wide: true, name: 'Custom instructions', text: 'Goes along with every new task, on every platform.', ctl: h`<textarea id="pfwords" data-in="pfwords" rows="5" maxlength="4000" placeholder="Answer in Chinese. Keep changes small. Never touch the database.">${st().words || ''}</textarea><footer class="row"><small class="mute" id="pfsaved">${PF.saved ? 'Saved' : ''}</small></footer>` }]]]],
  preferences: ['Preferences', 'gear', 'How the site looks and how work is shared out', () => [['Work', [
    r('When a task is big enough to share', 'Other platforms can take parts of it, each in a copy of its own.', sel('helpers', st().helpers || 'ask', [['ask', 'Ask me first', 'You choose who takes which part'], ['auto', 'Bring in helpers', 'Uses the accounts of the other platforms'], ['off', 'Never', 'One agent does it all']])),
    r('Agents of one platform at once', 'Platforms never wait for each other.', h`<span class="pf6"><button data-act="pflimit" data-n="-1" aria-label="Fewer" ${st().limit === 1 ? 'disabled' : ''}>${icon('minus')}</button><b class="num ${st().limit ? '' : 'nolim'}">${st().limit || 'No limit'}</b><button data-act="pflimit" data-n="1" aria-label="More" ${st().limit ? '' : 'disabled'}>${icon('plus')}</button></span>`),
    ...(a1().browsers || []).length ? [r('Browser', 'Opened when an agent has to use the web, or when you say “open the browser”. It is a window of its own, without your sign-ins.', a1().browsers.length > 1 ? sel('browser', st().browser || a1().browsers[0][0], a1().browsers) : h`<span class="pf7">${a1().browsers[0][1]}</span>`)] : [],
    r('Hands off', 'Every request is approved for you, also on your computer, and finished work is merged. Only this still asks: deleting outside their copy, sending something out, paying, keys and passwords, and the agents’ own rules.', st().auto?.alone ? h`<button class="btn" data-act="apmode" data-v="">Take it back</button>` : h`<button class="btn hold apb" data-hold="1" data-act="aloneon">Hold to hand over</button>`),
    ...[['fix', 'Fix failed tests', 'Runs the tests after each task and sends failures back, twice at most.'], ['visit', 'Drop-by', 'After an answer, an agent on another platform has a quick look and leaves a remark. Uses that account.'], ['talk', 'Talk in the room', 'Agents answer you and each other in Team, briefly, on a small model. At most 24 turns an hour that you didn’t ask for.'], ['cross', 'Cross-check', 'An agent on another platform reads each change, except up to 40 lines whose tests pass. Files for sign-in, payment or setup are always read. Uses that account.'], ['merge', 'Merge what passes', 'Only tested, low-risk changes, and larger ones once they are cross-checked. You can undo each one.']].map(([k, w, t]) => r(w, t, sw('apset', st().auto?.[k] || k === 'cross' && st().auto?.merge, k, k === 'cross' && st().auto?.merge)))]],
    ['Look', [
      r('Appearance', 'Applies to this browser.', sel('look1', localStorage.theme || 'light', LOOKS)),
      r('A cursor for every agent at work', 'Shows where in the page each of them is busy.', sw('cursors', H.on)),
      r('Keyboard shortcuts', 'Every key the site listens to.', btn('shortcuts', 'Show', ''))]]]],
  notifications: ['Notifications', 'chat', 'What reaches you while you are in another window', () => {
    const on = localStorage.notify === '1' && window.Notification?.permission === 'granted'
    return [['', [r('Notifications on this computer', window.Notification?.permission === 'denied' ? 'Your browser blocks them for this page. Allow them in its site settings.' : 'Shown by your browser, and only while this tab is hidden.', sw('notify', on, null, window.Notification?.permission === 'denied'))]],
      ['Tell me when', KINDS.map(([k, w, t]) => r(w, t, sw('told', told(k), k, !on)))]]
  }],
  privacy: ['Privacy', 'eye', 'What the site reads, and what stays on this computer', () => [['', [
    r('Read past conversations', 'Lists what you did in Claude Code and Codex before, so that you can go on with it. Nothing is copied or sent.', sw('pfset', st().past !== false, 'past')),
    r('Pictures from the web in answers', 'When an answer points to pictures, this computer fetches and shows them, without cookies.', sw('pfset', st().webpics !== false, 'webpics'))]],
    ['Your data', [
      r('Where it lies', a1().home || 'In your user folder.', a1().home ? btn('evcopy', S.copied === a1().home ? 'Copied' : 'Copy path', S.copied === a1().home ? 'check' : 'copy', h`data-v="${a1().home}"`) : ''),
      r('Your decisions', 'Every answer you gave an agent, with how long it waited.', h`<a class="btn" href="/api/decisions.csv" download>${icon('file')}Download</a>`)]]]],
  voice: ['Voice', 'say1', 'Speaking and listening, on this computer', () => [['', !S.voice ? [r('Not on this computer', 'The voice needs Windows on an ordinary 64-bit processor.', '')] : [
    r('Read answers aloud', 'The answer you have open is read when it is done. Of other work you hear that it is done, or that it waits for you.', sw('sayauto', localStorage.sayit === '1')),
    r('Pace', 'How fast it speaks.', sel('pace', localStorage.pace || '1', [['.85', 'Calm'], ['1', 'Normal'], ['1.2', 'Brisk'], ['1.4', 'Fast']])),
    r('The voice', S.voice.ready ? 'On this computer. What it reads never leaves it.' : S.voice.say ? (S.voice.say === 'Downloading' ? `Getting it, ${Math.round(S.voice.at / .85 * 100)}%` : S.voice.say) : S.voice.bad || `Fetched once, ${Math.round(S.voice.size / 1e6)} MB. After that it needs no internet.`,
      S.voice.ready ? h`${btn('sayhear', 'Hear it', 'say1')}${btn('saydrop', 'Remove', '')}` : S.voice.say ? h`<i class="spin"></i>` : btn('sayget', 'Get it', 'dl1', h`data-id="-"`)),
    r('Listening', S.ear?.ready ? 'On this computer. It knows the names of your agents, projects, courses and skills. The sound is not kept.' : S.ear?.say ? `${S.ear.say === 'Downloading' ? 'Getting it' : S.ear.say}, ${Math.round(S.ear.at * 100)}%` : S.ear?.bad || `Writes down what you say into the message box. Fetched once, ${Math.round((S.ear?.size || 0) / 1e6)} MB.`,
      S.ear?.ready ? btn('eardrop', 'Remove', '') : S.ear?.say ? h`<i class="spin"></i>` : btn('earget', 'Get it', 'dl1')),
    ...S.ear?.ready ? [{ wide: true, name: 'Your own words', text: 'Names and terms it should write exactly as they stand here.', ctl: h`<textarea id="pfheard" data-in="pfheard" rows="2" maxlength="2000" spellcheck="false" placeholder="Data Structures, Dr. Rivera, Figma" aria-label="Your own words">${st().heard || ''}</textarea>` }] : []]]]],
  phone: ['Phone', 'phone1', 'Answer, talk and start tasks from your phone, on the same Wi-Fi', () => { const p = S.phone || { phones: [] }, q = PF.qr, left = q ? Math.max(0, Math.ceil(q.until - now())) : 0
    return [['', [
      r('Let my phone connect', p.say || p.bad || (p.open ? `Open on ${p.at}` : 'Off. Turn it on only on a Wi-Fi you trust: what the phone shows crosses it readable.'), sw('phoneon', p.on)),
      ...p.open ? [{ wide: true, name: left ? 'Point your phone’s camera at it' : 'Connect a phone', text: left ? 'If Windows asks whether Python may use the network, that is this door.' : '', ctl: left ? h`<div class="qr0">${code(q.rows)}<i style="--left:${left / q.lasts}"></i></div>` : btn('phoneqr', 'Show the code', '') }] : []]],
      ['Your phones', p.phones.map(x => r(x.name, h`Last here ${since(x.seen, 'ago')}`, btn('phonedrop', 'Disconnect', '', h`data-id="${x.id}"`), h`<span class="pf5">${icon('phone1')}</span>`))]]
  }],
  general: ['General', 'folder', 'This program and your projects', () => [['', [
    r('Start with Windows', 'Runs quietly in the background. The site’s Start button can open it too.', sw('startup', !!a1().startup, null, !('startup' in a1()))),
    r('New projects go to', st().home || `A folder named ${NAME} in your user folder. It changes when you choose another one for a new project.`, ''),
    r(`What ${NAME} can do`, 'A tour of the whole site.', h`<a class="btn" href="${document.querySelector('meta[name=program]') ? '/' : '/home'}" target="_blank">Open ${icon('out')}</a>`),
    r('First steps', 'Go through the introduction once more.', btn('welcome', 'Start', ''))]]]],
  agents: ['Agents', 'model', 'Which platforms work for you, and with which model', () => [['', S.agents.filter(near)], ['More platforms', S.agents.filter(a => !near(a))]].map(([w, l]) => [w, l.map(a => r(a.name, a.state === 'ready' ? 'Signed in on this computer.' : (st().off || []).includes(a.id) ? 'Turned off here. Its own program is not touched.' : a.state === 'missing' ? 'Not on this computer yet.' : usable(a) ? 'Ready.' : a.signin || 'Not signed in.',
    h`${usable(a) && a.models.length ? sel('usual', usual(a.id) || '', [['', 'Its own default'], ...a.models.map(m => [m, modelName(m)])], a.id) : ''}${usable(a) || (st().off || []).includes(a.id) ? sw('pfagent', usable(a), a.id) : h`<a class="btn" href="#/agents">Connect</a>`}`, h`<span class="pf5">${mark(a.id)}</span>`))])],
  security: ['Security', 'gate', 'What may happen without your yes', () => [
    ['Commands that stay in the copy', (st().repos || []).map(p => r(proj(p), (st().strict || []).includes(p) ? 'Asks about every command.' : 'What cannot leave the copy goes ahead without asking.', sw('pfeasy', !(st().strict || []).includes(p), p)))],
    ['Always allowed', (st().allow || []).length ? st().allow.map(x => r(h`<code>${x.cmd}</code>`, `In ${proj(x.repo)}`, h`<button class="btn" data-act="unrule" data-id="${x.id}">Take back</button>`)) : [r('Nothing yet', 'When you allow a command, you can choose to always allow it in that project.', '')]],
    ['Websites that may use the agents here', S.sites?.length ? S.sites.map(o => r(o.split('://')[1], 'You said yes to it in a window of this computer.', h`<button class="btn" data-act="forgetsite" data-site="${o}">Disconnect</button>`)) : [r('None', 'A site has to ask, and you say yes in a window on this computer.', '')]]]],
  usage: ['Usage', 'cost', 'How much of each plan is used up', () => [['Plans', S.agents.filter(usable).map(a => { const l = a1().limits?.[a.id]; return r(a.name, l ? '' : a.id === 'claude' ? 'Claude Code shows it while a task runs.' : 'This platform does not report it.', l ? h`<span class="pf10">${l.session ? bar('Session', l.session) : ''}${l.week ? bar('Week', l.week) : ''}</span>` : '', h`<span class="pf5">${mark(a.id)}</span>`) })],
    ['This week', [r('Tasks', 'Started in the last seven days.', h`<b class="num pf11">${week().length}</b>`), r('Cost', 'Reported by the platforms, or worked out from their prices.', h`<b class="num pf11">$${week().reduce((x, t) => x + (t.cost || t.est || 0), 0).toFixed(2)}</b>`), r('By day and by agent', 'Who worked when, on what, and how it went.', h`<a class="btn" href="#/agents">Open Agents</a>`)]]]],
}
const week = () => Object.values(S.tasks).filter(t => t.phases[0][0] > now() - 7 * 86400)
const GROUPS = [['Personal', ['profile', 'preferences', 'voice', 'phone', 'notifications', 'privacy']], ['Workspace', ['general', 'agents', 'security', 'usage']]]
export const isSection = k => k in SECTIONS

const row = (x, i) => h`<div class="${x.wide ? 'pf4 wide' : 'pf4'}" data-k="${typeof x.name === 'string' ? x.name : i}">${x.lead || ''}<div class="pf3"><b>${x.name}</b>${x.text ? h`<small>${x.text}</small>` : ''}</div>${x.ctl ? h`<div class="pf2">${x.ctl}</div>` : ''}</div>`
const cards = l => l.filter(([, rows]) => rows.length).map(([title, rows], i) => h`<section data-k="${title || 'c' + i}">${title ? h`<h2>${title}</h2>` : ''}<div class="pf1">${rows.map(row)}</div></section>`)

/** The list at the left while Settings is open. */
export function prefPane(at) {
  const me = st().me?.name || a1().github || 'You'
  return h`<aside class="pane pfp"><div class="top1"><a class="pfback" href="${PF.from || '#/in'}" aria-label="Leave settings">${icon('back')}<span>Settings</span></a></div>
    <label class="bq pfq">${icon('search')}<input type="text" id="pfq" data-in="pfq" placeholder="Search settings" autocomplete="off" aria-label="Search settings" value="${PF.q}"></label>
    <div class="list">${GROUPS.map(([g, l]) => h`<div class="sgrp" data-k="${g}"><p class="gh pfg">${g}</p><nav class="glide nav" aria-label="${g}">${l.map(k => h`<a href="#/settings/${k}" ${at === k && !PF.q ? h`aria-current="page"` : ''}>${ic(SECTIONS[k][1])}<span>${SECTIONS[k][0]}</span></a>`)}</nav></div>`)}</div>
    <div class="foot"><a class="ic" href="#/settings/profile"><span class="pfme" aria-hidden="true">${me[0].toUpperCase()}</span><span class="cut">${me}</span></a></div></aside>`
}
export function prefs(at) {
  about()
  const q = PF.q.trim().toLowerCase()
  if (q) {
    const hit = Object.entries(SECTIONS).map(([k, s]) => [k, s, s[3]().flatMap(([t, rows]) => rows.filter(x => `${s[0]} ${t} ${typeof x.name === 'string' ? x.name : ''} ${typeof x.text === 'string' ? x.text : ''}`.toLowerCase().includes(q)))]).filter(x => x[2].length)
    return h`<div class="page pf0" data-k="q"><header><h1>${hit.length ? 'Found' : 'Nothing found'}</h1><p>${hit.length ? `“${PF.q}”` : 'Try another word.'}</p></header>${hit.map(([k, s, l]) => h`<section data-k="${k}"><h2><a href="#/settings/${k}" data-act="pfclear">${s[0]}${icon('right')}</a></h2>${l.length ? h`<div class="pf1">${l.map(row)}</div>` : ''}</section>`)}</div>`
  }
  const [name, , line, body] = SECTIONS[at]
  return h`<div class="page pf0" data-k="${at}"><header><h1>${name}</h1><p>${line}</p></header>${cards(body())}</div>`
}

let later
const save = b => { clearTimeout(later); later = setTimeout(() => post('settings', b).then(() => { PF.saved = 'words' in b; changed(); setTimeout(() => { PF.saved = false; changed() }, 1600) }).catch(e => toast(e.message, true)), 600) }
export const PREF = {
  pfset: (e, d) => post('settings', { [d.v]: e.target.checked }).then(() => { if (d.v === 'past') S.again?.() }).catch(x => toast(x.message, true)),
  pflimit: (e, d) => post('settings', { limit: (l => l > 12 ? 0 : l)(Math.max(1, (st().limit || 13) + +d.n)) }).catch(x => toast(x.message, true)),
  pfeasy: (e, d) => post('easy', { repo: d.v, on: e.target.checked }).catch(x => toast(x.message, true)),
  pfclear() { PF.q = '' },
  async pfagent(e, d) { const a = await post('useagent', { engine: d.v, on: e.target.checked }).catch(x => toast(x.message, true)); if (a) S.agents = a; changed() },
  async startup(e) { const on = e.target.checked; try { await post('startup', { on }); about(true) } catch (x) { toast(x.message, true); e.target.checked = !on } },
  phoneon(e) { PF.qr = null; post('phone', { on: e.target.checked }).then(p => { S.phone = p; changed() }).catch(x => { toast(x.message, true); e.target.checked = false }) },
  async phoneqr() {
    PF.qr = await post('phone', { do: 'show' }).catch(x => toast(x.message, true)); PF.had = S.phone.phones.length; changed(); clearInterval(ticks)
    ticks = setInterval(() => { if (!PF.qr || PF.qr.until < now()) { PF.qr = null; clearInterval(ticks) } changed() }, 1000)
  },
  phonedrop: (e, d) => post('phone', { do: 'drop', id: d.id }).then(p => { S.phone = p; changed() }).catch(x => toast(x.message, true)),
  told(e, d) { let o = {}; try { o = JSON.parse(localStorage.told || '{}') } catch { } localStorage.told = JSON.stringify({ ...o, [d.v]: e.target.checked }); changed() },
}
export const PREFIN = {
  pfq: v => { PF.q = v; changed() },
  pfname: v => { clearTimeout(PF.t); PF.t = setTimeout(() => v.trim() && post('myname', { name: v.trim() }).catch(e => toast(e.message, true)), 700) },
  pfwords: v => save({ words: v }), pfheard: v => save({ heard: v }),
}
