// Settings: one line for one thing, its control at the right, no explanations. Every line is a switch of something that works.
import { versionRow } from './update.js?v=57a86d63bd'
import { NAME, get, h, icon, now, post, raw, resetTime, since, solid, toast } from './core.js?v=57a86d63bd'
import { S, taps, changed, modelName, usable, usual, mark } from './store.js?v=57a86d63bd'
import { H } from './herd.js?v=57a86d63bd'
import { naturals, voiced } from './voice.js?v=57a86d63bd'
import { ATSTART, LIST, keys } from './keys.js?v=57a86d63bd'

export const PF = { about: null, q: '', busy: false }
/** What only the program knows: read when Settings opens. */
export function about(again) {
  if (PF.busy || PF.about && !again) return
  PF.busy = true
  get('about').then(d => { PF.about = d }).catch(() => { PF.about = {} }).finally(() => { PF.busy = false; changed() })
}
const st = () => S.settings, a1 = () => PF.about || {}
const sw = (act, on, v, off = false) => h`<input type="checkbox" class="switch" data-act="${act}" ${v == null ? '' : h`data-v="${v}"`} ${on ? 'checked' : ''} ${off ? 'disabled' : ''}>`
const sel = (pick, val, opts, id) => h`<label class="sel pf8"><select data-pick="${pick}" ${id ? h`data-id="${id}"` : ''} aria-label="Choose">${opts.map(([v, w, n]) => h`<option value="${v}" ${n ? h`data-note="${n}"` : ''} ${String(v) === String(val) ? 'selected' : ''}>${w}</option>`)}</select>${icon('down')}</label>`
const btn = (act, w, o = '') => h`<button class="btn" data-act="${act}" ${o}>${w}</button>`
const val = x => h`<span class="pf7">${x}</span>`
/** One line: its name, words it is also found by, the control. `ask` is said, with a yes and a no, before something that cannot simply be switched back. */
const r = (name, find, ctl, o = {}) => ({ name, find, ctl, ...o })
const proj = p => p.split(/[\\/]/).at(-1), home1 = () => a1().home || ''
const ready = (x, what, add, del) => x?.ready ? btn('pfask', 'Remove', h`data-v="${del}"`) : x?.say ? h`<span class="pf7"><i class="spin"></i>${x.say === 'Downloading' ? `${Math.round(x.at * 100)}%` : x.say}</span>` : h`<button class="btn" data-act="${add}" data-id="-">${x?.bad ? 'Try again' : `Get it, ${Math.round((x?.size || 0) / 1e6)} MB`}</button>`

const KINDS = [['ask', 'Something needs your yes'], ['done', 'A task is ready for review'], ['fail', 'A task failed or stopped'], ['visit', 'Another agent left a remark']]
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
const AUTO = [['fix', 'Fix failed tests', 'send failures back'], ['cross', 'Have another platform check changes', 'cross-check review'], ['merge', 'Merge what passes', 'automatic'], ['visit', 'Let agents comment on each other’s work', 'drop-by remark'], ['talk', 'Let agents talk in Team', 'room chat']]
const week = () => Object.values(S.tasks).filter(t => t.phases[0][0] > now() - 7 * 86400)
const SECTIONS = {
  general: ['General', 'gear', () => [['', [
    r('Appearance', 'theme light dark', sel('look1', localStorage.theme || 'light', LOOKS)),
    r('Animations', 'motion dots calm', sw('pfmotion', localStorage.calm !== '1')),
    r('Send with', 'enter key', sel('sendkey', localStorage.sendkey || 'enter', [['enter', 'Enter'], ['ctrl', 'Ctrl + Enter']])),
    r('Cursors of agents at work', 'pointer', sw('cursors', H.on)),
    r(ATSTART, 'autostart boot start windows mac', sw('startup', !!a1().startup, null, !('startup' in a1()))),
    ...(a1().browsers || []).length ? [r('Browser for agents', 'edge chrome web', a1().browsers.length > 1 ? sel('browser', st().browser || a1().browsers[0][0], a1().browsers) : val(a1().browsers[0][1]))] : []]],
    ['Projects', [
      r('New projects go to', 'folder location', h`<span class="pf7 path" title="${st().home || ''}">${st().home ? proj(st().home) : NAME}</span>${btn('pfhome', 'Change')}`),
      r('Read past conversations', 'claude code codex history sessions', sw('pfset', st().past !== false, 'past'))]]]],
  profile: ['Personalization', 'you', () => [['', [
    r('Your name', 'profile', h`<input type="text" id="pfname" data-in="pfname" maxlength="40" autocomplete="off" spellcheck="false" placeholder="${a1().github || 'Your name'}" aria-label="Your name" value="${st().me?.name || ''}">`),
    r('GitHub', 'account sign in publish', a1().github ? h`<span class="pf7">${icon('github')}${a1().github}</span>` : a1().github === '' ? btn('pflogin', 'Sign in') : h`<a class="btn" href="https://cli.github.com" target="_blank" rel="noreferrer">Get GitHub CLI</a>`),
    r('Custom instructions', 'memory rules language', h`<textarea id="pfwords" data-in="pfwords" rows="6" maxlength="4000" aria-label="Custom instructions" placeholder="Answer in Chinese. Keep changes small. Never touch the database.">${st().words || ''}</textarea>`, { wide: true, end: PF.saved ? 'Saved' : '' })]]]],
  notifications: ['Notifications', 'chat', () => {
    const on = localStorage.notify === '1' && window.Notification?.permission === 'granted', no = window.Notification?.permission === 'denied'
    if (!window.Notification) return [['', [r('Notifications', 'desktop', val('Not in this window'))]]]
    return [['', [r('Notifications', 'desktop', no ? val('Blocked by the browser') : sw('notify', on))]], ['Tell me when', KINDS.map(([k, w]) => r(w, 'notify', sw('told', told(k), k, !on)))]]
  }],
  voice: ['Voice', 'say1', () => !S.voice ? [['', [r('Voice', '', val('Needs Windows or a Mac'))]]] : [['Speaking', [
    r('Tell me aloud', 'speak announce read', sw('sayauto', localStorage.sayit === '1')),
    r('How often', 'announce', sel('sayoften', localStorage.sayoften || 'often', [['often', 'Often'], ['some', 'Now and then'], ['ends', 'Only the end']])),
    r('Voice', 'who speaks sound', sel('voiced', localStorage.voice || 'lively', [...naturals(), ...S.voice.ready ? [['lively', 'Lively'], ['even', 'Even'], ['deeper', 'Lively, deeper'], ['deep', 'Deep']] : []]), { ask: ['edge', 'This voice comes from Microsoft through Edge. What is read aloud is sent there to be spoken. It costs nothing.', 'Use it'] }),
    r('Pace', 'speed', sel('pace', localStorage.pace || '1', [['.85', 'Calm'], ['1', 'Normal'], ['1.2', 'Brisk'], ['1.4', 'Fast']])),
    r('Speaking model', 'download offline', ready(S.voice.say === 'Downloading' ? { ...S.voice, at: Math.min(1, S.voice.at / .85) } : S.voice, 'voice', 'sayget', 'saydrop'), { ask: ['saydrop', 'It is taken off this computer. Getting it again is a large download.', 'Remove'] })]],
    ['Listening', [
      r('Listening model', 'microphone dictation speech', ready(S.ear, 'ear', 'earget', 'eardrop'), { ask: ['eardrop', 'It is taken off this computer. Getting it again is a large download.', 'Remove'] }),
      ...S.ear?.ready ? [r('Your own words', 'names terms dictionary', h`<textarea id="pfheard" data-in="pfheard" rows="3" maxlength="2000" spellcheck="false" placeholder="Data Structures, Dr. Rivera, Figma" aria-label="Your own words">${st().heard || ''}</textarea>`, { wide: true })] : []]]]],
  shortcuts: ['Keyboard shortcuts', 'keys1', () => LIST.map(([w, l]) => [w, l.map(([a, k]) => r(a, 'key ' + k, keys(k)))])],
  agents: ['Agents', 'model', () => [['', S.agents.filter(near)], ['More platforms', S.agents.filter(a => !near(a))]].map(([w, l]) => [w, l.map(a => r(a.name, 'platform model account', h`${usable(a) && a.models.length ? sel('usual', usual(a.id) || '', [['', 'Default model'], ...a.models.map(m => [m, modelName(m)])], a.id) : ''}${usable(a) || (st().off || []).includes(a.id) ? sw('pfagent', usable(a), a.id) : h`<a class="btn" href="#/agents">Connect</a>`}`, { lead: mark(a.id) }))])],
  work: ['Autonomy', 'gate', () => [['', [
    r('Hands off', 'approve approvals permission automatic', st().auto?.alone ? h`<button class="btn" data-act="apmode" data-v="">Take it back</button>` : PF.ask === 'alone' ? '' : btn('pfask', 'Hand over', h`data-v="alone"`), { ask: ['alone', 'Everything is approved for you and finished work is merged. Only deleting outside a project copy, sending, paying, passwords and the agents’ own rules still ask.', 'Hold to hand over', 'aloneon', true] }),
    ...AUTO.map(([k, w, f]) => r(w, f, sw('apset', st().auto?.[k] || k === 'cross' && st().auto?.merge, k, k === 'cross' && st().auto?.merge)))]],
    ['Sharing work out', [
      r('Split big tasks', 'helpers parts', sel('helpers', st().helpers || 'ask', [['ask', 'Ask me first'], ['auto', 'On its own'], ['off', 'Never']])),
      r('Agents at once, per platform', 'limit parallel', h`<span class="pf6"><button data-act="pflimit" data-n="-1" aria-label="Fewer" ${st().limit === 1 ? 'disabled' : ''}>${icon('minus')}</button><b class="num ${st().limit ? '' : 'nolim'}">${st().limit || 'No limit'}</b><button data-act="pflimit" data-n="1" aria-label="More" ${st().limit ? '' : 'disabled'}>${icon('plus')}</button></span>`)]]]],
  security: ['Permissions', 'lock1', () => [
    ['Run safe commands without asking', (st().repos || []).map(p => r(proj(p), 'command project strict', sw('pfeasy', !(st().strict || []).includes(p), p)))],
    ['Always allowed commands', (st().allow || []).length ? st().allow.map(x => r(h`<code title="In ${proj(x.repo)}">${x.cmd}</code>`, x.cmd + proj(x.repo), btn('unrule', 'Take back', h`data-id="${x.id}"`))) : [r('None', '', '')]],
    ['Websites that may use your agents', S.sites?.length ? S.sites.map(o => r(o.split('://')[1], 'site', btn('pfask', 'Disconnect', h`data-v="${o}"`), { ask: [o, 'It can no longer reach the agents on this computer until you allow it again.', 'Disconnect', 'forgetsite', false, h`data-site="${o}"`] })) : [r('None', '', '')]]]],
  connections: ['Connections', 'plug', () => { const on = PF.apps || []
    return [['', [...on.map(x => r(x.name, 'app mcp integration', h`<a class="btn" href="#/tools">Manage</a>`, { lead: x.engine ? mark(x.engine) : '' })), r(on.length ? 'Add another' : 'No app connected', 'gmail notion slack canvas mcp integration', h`<a class="btn" href="#/tools">Browse apps</a>`)]]]
  }],
  usage: ['Usage', 'cost', () => [['Plans', S.agents.filter(usable).map(a => { const l = a1().limits?.[a.id]; return r(a.name, 'quota limit', l ? h`<span class="pf10">${l.session ? bar('Session', l.session) : ''}${l.week ? bar('Week', l.week) : ''}</span>` : val('Not reported'), { lead: mark(a.id) }) })],
    ['Last seven days', [r('Tasks', '', h`<b class="num pf11">${week().length}</b>`), r('Cost', 'money dollars', h`<b class="num pf11">$${week().reduce((x, t) => x + (t.cost || t.est || 0), 0).toFixed(2)}</b>`), r('By day and by agent', 'statistics', h`<a class="btn" href="#/agents">Open</a>`)]]]],
  phone: ['Phone', 'phone1', () => { const p = S.phone || { phones: [] }, q = PF.qr, left = q ? Math.max(0, Math.ceil(q.until - now())) : 0
    return [['', [
      r('Let my phone connect', 'mobile wifi', h`${p.say || p.bad || p.open ? val(p.say || p.bad || p.at) : ''}${p.on ? sw('phoneon', true) : sw('pfask', false, 'phoneon')}`, { ask: ['phoneon', 'Turn it on only on a Wi-Fi you trust: what the phone shows crosses it readable.', 'Turn on'] }),
      ...p.open ? [r(left ? 'Point your phone’s camera at it' : 'Connect a phone', 'qr code', left ? h`<div class="qr0">${code(q.rows)}<i style="--left:${left / q.lasts}"></i></div>` : btn('phoneqr', 'Show the code'), { wide: !!left })] : []]],
      ['Your phones', p.phones.map(x => r(x.name, 'device', h`${val(since(x.seen, 'ago'))}${btn('pfask', 'Disconnect', h`data-v="${x.id}"`)}`, { ask: [x.id, 'It has to scan a new code before it can connect again.', 'Disconnect', 'phonedrop', false, h`data-id="${x.id}"`] }))]]
  }],
  privacy: ['Data and privacy', 'eye', () => [['', [
    r('Load pictures from the web in answers', 'images', sw('pfset', st().webpics !== false, 'webpics')),
    r('Your data', 'folder location', h`<span class="pf7 path" title="${home1()}">${home1() ? proj(home1()) : ''}</span>${btn('pfopen', 'Open folder')}`),
    r('Your decisions', 'export csv download approvals', h`<a class="btn" href="/api/decisions.csv" download>Export</a>`)]]]],
  about: ['About', 'folder', () => { const v = versionRow(); return [['', [
    r('Version', 'update', v ? h`${val(S.update.version)}${v[1]}` : val(a1().version || '')),
    r('Introduction', 'first steps tour welcome', btn('welcome', 'Start again')),
    r(`What ${NAME} can do`, 'tour', h`<a class="btn" href="${document.querySelector('meta[name=program]') ? '/' : '/home'}" target="_blank">Open</a>`)]]] }],
}
const GROUPS = [['You', ['general', 'profile', 'notifications', 'voice', 'shortcuts']], ['Agents', ['agents', 'work', 'security', 'connections', 'usage']], ['This computer', ['phone', 'privacy', 'about']]]
export const isSection = k => k in SECTIONS

const row = (x, i) => h`<div class="${x.wide ? 'pf4 wide' : 'pf4'}" data-k="${typeof x.name === 'string' ? x.name : i}">${x.lead ? h`<span class="pf5">${x.lead}</span>` : ''}<b class="pf3">${x.name}${x.end ? h`<em>${x.end}</em>` : ''}</b>${x.ctl ? h`<div class="pf2">${x.ctl}</div>` : ''}${x.ask && PF.ask === x.ask[0] ? h`<div class="pf12" role="alertdialog" aria-label="Before you go on"><p>${x.ask[1]}</p><button class="btn go ${x.ask[4] ? 'hold' : ''}" ${x.ask[4] ? h`data-hold="1"` : ''} data-act="${x.ask[3] || 'pfsure'}" ${x.ask[5] || ''}>${x.ask[2]}</button><button class="btn" data-act="pfask">Cancel</button></div>` : ''}</div>`
const lists = l => l.filter(([, rows]) => rows.length).map(([title, rows], i) => h`<section data-k="${title || 'c' + i}">${title ? h`<h2>${title}</h2>` : ''}<div class="pf1">${rows.map(row)}</div></section>`)

/** The list at the left while Settings is open. */
export function prefPane(at) {
  return h`<aside class="pane pfp"><div class="top1"><a class="pfback" href="${PF.from || '#/in'}" aria-label="Leave settings">${icon('back')}<span>Settings</span></a></div>
    <label class="bq pfq">${icon('search')}<input type="text" id="pfq" data-in="pfq" placeholder="Search" autocomplete="off" aria-label="Search settings" value="${PF.q}"></label>
    <div class="list">${GROUPS.map(([g, l]) => h`<div class="sgrp" data-k="${g}"><p class="gh pfg">${g}</p><nav class="glide nav" aria-label="${g}">${l.map(k => h`<a href="#/settings/${k}" ${at === k && !PF.q ? h`aria-current="page"` : ''}>${sign1(SECTIONS[k][1])}<span>${SECTIONS[k][0]}</span></a>`)}</nav></div>`)}</div></aside>`
}
const PLAIN = { keys1: '<rect x="1.800" y="4" width="12.400" height="8" rx="1.800"/><path d="M4.500 6.700h.01M7 6.700h.01M9.500 6.700h.01M11.800 6.700h.01M5.500 9.400h5"/>', lock1: '<rect x="3.400" y="7" width="9.200" height="6.400" rx="1.600"/><path d="M5.500 7V5.200a2.500 2.500 0 015 0V7"/>' }
const sign1 = n => PLAIN[n] ? raw(`<svg class="i" viewBox="0 0 16 16" aria-hidden="true">${PLAIN[n]}</svg>`) : String(icon(n)).includes('undefined') ? solid(n) : icon(n)
export function prefs(at) {
  about()
  if (PF.on !== at) { PF.on = at; PF.ask = '' }
  if (at === 'connections' && !PF.apps) { PF.apps = []; get('apps').then(d => { const seen = new Set(); PF.apps = [...(S.scout?.canvas?.on ? [{ name: 'Canvas' }] : []), ...(d.on || []).filter(x => !seen.has(x.name) && seen.add(x.name))]; changed() }).catch(() => { }) }
  const q = PF.q.trim().toLowerCase()
  if (q) {
    const hit = Object.entries(SECTIONS).map(([k, s]) => [k, s, s[2]().flatMap(([t, rows]) => rows.filter(x => `${s[0]} ${t} ${typeof x.name === 'string' ? x.name : ''} ${x.find || ''}`.toLowerCase().includes(q)))]).filter(x => x[2].length)
    return h`<div class="page pf0" data-k="q"><header><h1>${hit.length ? PF.q : 'Nothing found'}</h1></header>${hit.map(([k, s, l]) => h`<section data-k="${k}"><h2><a href="#/settings/${k}" data-act="pfclear">${s[0]}${icon('right')}</a></h2><div class="pf1">${l.map(row)}</div></section>`)}</div>`
  }
  return h`<div class="page pf0" data-k="${at}"><header><h1>${SECTIONS[at][0]}</h1></header>${lists(SECTIONS[at][2]())}</div>`
}

let later
const save = b => { clearTimeout(later); later = setTimeout(() => post('settings', b).then(() => { PF.saved = 'words' in b; changed(); setTimeout(() => { PF.saved = false; changed() }, 1600) }).catch(e => toast(e.message, true)), 600) }
export const PREF = {
  pfset: (e, d) => post('settings', { [d.v]: e.target.checked }).then(() => { if (d.v === 'past') S.again?.() }).catch(x => toast(x.message, true)),
  pflimit: (e, d) => post('settings', { limit: (l => l > 12 ? 0 : l)(Math.max(1, (st().limit || 13) + +d.n)) }).catch(x => toast(x.message, true)),
  pfeasy: (e, d) => post('easy', { repo: d.v, on: e.target.checked }).catch(x => toast(x.message, true)),
  pfclear() { PF.q = '' },
  pfask(e, d) { if (e?.target?.type === 'checkbox') e.target.checked = false; PF.ask = d.v === PF.ask ? '' : d.v || ''; changed() },
  pfsure() { const k = PF.ask; PF.ask = ''; if (k === 'edge') { localStorage.edgevoice = '1'; return voiced(PF.want) } changed(); if (k === 'phoneon') return PREF.phoneon({ target: { checked: true } }); post(k === 'saydrop' ? 'voice' : 'ear', { do: 'drop' }).catch(x => toast(x.message, true)) },
  pfmotion(e) { localStorage.calm = e.target.checked ? '0' : '1'; location.reload() },
  pfhome: () => post('projecthome').catch(x => toast(x.message, true)),
  pfopen: () => post('openhome').catch(x => toast(x.message, true)),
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
