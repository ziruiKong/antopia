// Settings: one line for one thing, its control at the right, no explanations. Every line is a switch of something that works.
import { vpnRows } from './vpn.js?v=c5173eab52'
import { versionRow } from './update.js?v=a0a7596db7'
import { NAME, get, h, icon, now, post, raw, resetTime, since, solid, toast } from './core.js?v=06a6512a7f'
import { S, taps, changed, modelName, usable, usual, mark } from './store.js?v=4742d021c3'
import { H } from './herd.js?v=b076c46e62'
import { naturals, voiced } from './voice.js?v=c1893eedc7'
import { ATSTART, LIST, MAC, keys } from './keys.js?v=918934352c'
import { F } from './files.js?v=a6188e0996'
import { MICKEYS, mic } from './mic.js?v=808c466242'
import { commands } from './compose.js?v=6d0bf6b1f4'
import { botsNow } from './bots.js?v=7db2dce336'
import { prPrefs } from './pr.js?v=bcb8efa24a'
import { trackerConnections } from './trackers.js?v=b3b780c255'
import { linuxFolder } from './linux.js?v=8f4f718f3f'
import { labPage } from './lab.js?v=26900a9dfb'
import { machinesAvailable, machineSettings } from './machines.js?v=df2a941911'
import { cloudAvailable, cloudSettings } from './cloud.js?v=376aa541f9'
import { usersAvailable, usersPage } from './users.js?v=7a4908c2a4'
import { G, GG, begin, end, file as gfile, look as glook, steps as gsteps } from './google.js?v=5a1e197d80'

export const PF = { about: null, q: '', busy: false, cm: null, ce: null, mics: null }
/** A choice that belongs to this page alone. */
const ls = (k, name, find, opts, d = '') => r(name, find, sel('local', localStorage[k] ?? d, opts, k)), lsw = (k, name, find, d = true) => r(name, find, sw('pflocal', (localStorage[k] ?? (d ? '1' : '0')) === '1', k))
const who1 = () => [['', 'Last used'], ...[...botsNow(), ...S.agents.filter(usable)].map(a => [a.id, a.name])]
async function microphones() { if (PF.mics) return; PF.mics = []; const l = await navigator.mediaDevices?.enumerateDevices().catch(() => []) || []; PF.mics = l.filter(d => d.kind === 'audioinput' && d.deviceId && !['default', 'communications'].includes(d.deviceId)).map(d => [d.deviceId, d.label || 'Microphone']); changed() }
function readCommands(now) { if (PF.cm && !now) return; PF.cm ||= []; commands('', true).then(l => { PF.cm = l; changed() }) }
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
const EFFORT = [['', 'Usual thinking'], ['low', 'Thinks little'], ['medium', 'Thinks'], ['high', 'Thinks hard'], ['xhigh', 'Thinks hardest']]
/** The app in small, in the colours of one theme. */
const mini = () => { const at = (l, k) => h`<path class="${k}" d="${l.map(([x, y]) => `M${x} ${y}h0`).join('')}"/>`, up = [1, 2, 1, 3, 2, 1, 2, 4, 3, 4, 2, 1], off = [], on = [], now1 = []
  up.forEach((n, i) => { for (let y = 0; y < 4; y++) (4 - y > n ? off : i === 11 ? now1 : on).push([66.5 + i * 5, 75 + y * 5]) })
  return h`<svg viewBox="0 0 160 100" preserveAspectRatio="none" aria-hidden="true"><path class="s" d="M36 8h118a4 4 0 0 1 4 4v82a4 4 0 0 1-4 4H36a4 4 0 0 1-4-4V12a4 4 0 0 1 4-4z"/><rect class="n" x="4" y="11" width="24" height="8" rx="2.500"/><path class="l" d="M8 14h13v2H8zM8 25h16v2H8zM8 34h11v2H8zM8 43h14v2H8zM8 52h10v2H8z"/><rect class="c" x="52" y="25" width="86" height="36" rx="6"/><path class="l" d="M59 33h30v2.200H59z"/><rect class="a" x="115" y="46" width="16" height="9" rx="4.500"/>${at(off, 'd')}${at(on, 'o')}${at(now1, 't')}</svg>` }
const ACCENTS = [['orange', 'Orange'], ['blue', 'Blue'], ['green', 'Green'], ['purple', 'Purple'], ['pink', 'Pink'], ['ink', 'Black and white']]
const themes = () => h`<div class="th0" role="radiogroup" aria-label="Theme">${looks().map(([v, w]) => h`<button type="button" role="radio" data-act="theme" data-v="${v}" data-k="${v}" aria-checked="${(localStorage.theme || 'light') === v}"><span class="th1" data-theme="${v === 'auto' ? 'light' : v}">${mini()}${v === 'auto' ? h`<span class="th1" data-theme="dark">${mini()}</span>` : ''}</span><span class="cut">${w}</span></button>`)}</div>`
const accents = () => h`<div class="ac0" role="radiogroup" aria-label="Buttons and links">${ACCENTS.map(([v, w]) => h`<button type="button" role="radio" data-act="accent" data-v="${v}" data-k="${v}" data-accent="${v}" aria-checked="${(localStorage.accent || 'orange') === v}" aria-label="${w}" title="${w}"><i></i></button>`)}</div>`
const looks = () => [['light', 'White'], ['dark', 'Dark'], ['warm', 'Easy on the eyes'], ['auto', S.linux ? 'System default' : MAC ? 'Same as macOS' : 'Same as Windows']]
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
  browser: ['Browser', 'globe', () => [['VPN', vpnRows(r)]]],
  general: ['General', 'gear', () => [['', [
    r('Theme', 'appearance light white dark warm yellow eyes eye care 主题 白色 深色 护眼', themes(), { wide: true }),
    r('Buttons and links', 'theme accent colour color orange blue green purple pink 颜色 橙色 蓝色', accents()),
    r('Animations', 'motion dots calm', sw('pfmotion', localStorage.calm !== '1')),
    ls('read', 'Text size in conversations', 'font zoom bigger larger', [['.92', 'Small'], ['1', 'Normal'], ['1.1', 'Large'], ['1.22', 'Larger']], '1'),
    ls('openat', 'Open with', 'start first page', [['', 'New chat'], ['last', 'The page you left'], ['#/team', 'Scout'], ['#/github', 'GitHub']]),
    ...S.www ? [r('Open web links in', 'browser tab link', sel('set:links', st().links || 'here', [['here', 'ANTOPIA'], ['out', 'Your own browser']]))] : [],
    r('Cursors of agents at work', 'pointer', sw('cursors', H.on)),
    r(S.linux ? 'Open when you sign in' : ATSTART, 'autostart boot start windows mac linux', sw('startup', !!a1().startup, null, !('startup' in a1()))),
    ...(a1().browsers || []).length ? [r('Browser for agents', 'edge chrome web', a1().browsers.length > 1 ? sel('browser', st().browser || a1().browsers[0][0], a1().browsers) : val(a1().browsers[0][1]))] : []]],
    ['New chat', [
      r('Send with', 'enter key', sel('sendkey', localStorage.sendkey || 'enter', [['enter', 'Enter'], ['ctrl', MAC ? '⌘ + Enter' : 'Ctrl + Enter']])),
      ls('who1', 'Who gets it', 'agent platform default bot', who1()),
      ...S.terms ? [r('Opens as', 'terminal chat', sel('newin', localStorage.newin || 'chat', [['chat', 'Chat'], ['term', 'Terminal']]))] : []]],
    ['Projects', [
      r('New projects go to', 'folder location', h`<span class="pf7 path" title="${st().home || ''}">${st().home ? proj(st().home) : NAME}</span>${btn('pfhome', 'Change')}`),
      r('Read past conversations', 'claude code codex history sessions', sw('pfset', st().past !== false, 'past')),
      ...S.terms ? [r('Branches begin with', 'git prefix name', h`<input type="text" id="pfprefix" data-in="pfprefix" maxlength="24" autocomplete="off" spellcheck="false" placeholder="antopia" aria-label="Branches begin with" value="${st().prefix || ''}">`)] : [],
      r('Wrap long lines in files', 'code lines', sw('pfwrap', localStorage.wrap !== '', ''))]]]],
  profile: ['Personalization', 'you', () => [['', [
    ...account(),
    r('Your name', 'profile', h`<input type="text" id="pfname" data-in="pfname" maxlength="40" autocomplete="off" spellcheck="false" placeholder="${a1().github || 'Your name'}" aria-label="Your name" value="${st().me?.name || ''}">`),
    r('GitHub', 'account sign in publish', a1().github ? h`<span class="pf7">${icon('github')}${a1().github}</span>` : a1().github === '' ? btn('pflogin', 'Sign in') : h`<a class="btn" href="https://cli.github.com" target="_blank" rel="noreferrer">Get GitHub CLI</a>`),
    ...S.terms ? [r('Agents answer in', 'language chinese english', sel('set:tongue', st().tongue || '', [['', 'The language I write in'], ['en', 'English'], ['zh', '中文']]))] : [],
    ...S.www ? [
    r('Working style', 'tone academic rigorous careful', sel('set:style', st().style || '', [['', 'As it is'], ['careful', 'Careful scholar'], ['short', 'Brief'], ['teach', 'Explains as it goes'], ['bold', 'Many ideas']])),
    r('Reports as', 'format latex word pdf markdown deliver', sel('set:format', st().format || '', [['', 'What fits'], ['md', 'Markdown'], ['tex', 'LaTeX'], ['docx', 'Word'], ['pdf', 'PDF'], ['ipynb', 'Jupyter notebook'], ['html', 'Web page']])),
    r('Citations', 'reference style apa mla bibliography', sel('set:cite', st().cite || '', [['', 'What fits'], ['apa', 'APA'], ['mla', 'MLA'], ['chicago', 'Chicago'], ['ieee', 'IEEE'], ['gbt', 'GB/T 7714'], ['nature', 'Nature'], ['acm', 'ACM']])),
    r('Agents may look into my notes', 'notes vault obsidian private', sw('pfset', st().agentnotes !== false, 'agentnotes')),
    r('Go on after a dropped connection', 'retry again network offline resume', sw('pfset', st().retry !== false, 'retry')),
    r('Agents add the command lines they need', 'program cli install blender zotero', sw('pfset', st().agentadds !== false, 'agentadds'))] : [],
    r('Custom instructions', 'memory rules language', h`<textarea id="pfwords" data-in="pfwords" rows="6" maxlength="4000" aria-label="Custom instructions" placeholder="Answer in Chinese. Keep changes small. Never touch the database.">${st().words || ''}</textarea>`, { wide: true, end: PF.saved ? 'Saved' : '' })]]]],
  notifications: ['Notifications', 'chat', () => {
    const native = S.linux?.notify, on = localStorage.notify === '1' && (native || window.Notification?.permission === 'granted'), no = !native && window.Notification?.permission === 'denied'
    if (!native && !window.Notification) return [['', [r('Notifications', 'desktop', val('Not in this window'))]]]
    return [['', [r('Notifications', 'desktop', no ? val('Blocked by the browser') : sw('notify', on)), lsw('ping', 'Sound', 'ding chime', false)]], ['Tell me when', KINDS.map(([k, w]) => r(w, 'notify', sw('told', told(k), k, !on && localStorage.ping !== '1')))]]
  }],
  voice: ['Voice', 'say1', () => !S.voice ? [['', [r('Voice', '', val(S.linux?.voice || 'Needs Windows or a Mac'))]]] : [['Speaking', [
    r('Tell me aloud', 'speak announce read', sw('sayauto', localStorage.sayit === '1')),
    r('How often', 'announce', sel('sayoften', localStorage.sayoften || 'often', [['often', 'Often'], ['some', 'Now and then'], ['ends', 'Only the end']])),
    r('Voice', 'who speaks sound', sel('voiced', localStorage.voice || 'lively', [...naturals(), ...S.voice.ready ? [['lively', 'Lively'], ['even', 'Even'], ['deeper', 'Lively, deeper'], ['deep', 'Deep']] : []]), { ask: ['edge', 'This voice comes from Microsoft through Edge. What is read aloud is sent there to be spoken. It costs nothing.', 'Use it'] }),
    r('Pace', 'speed', sel('pace', localStorage.pace || '1', [['.85', 'Calm'], ['1', 'Normal'], ['1.2', 'Brisk'], ['1.4', 'Fast']])),
    r('Speaking model', 'download offline', ready(S.voice.say === 'Downloading' ? { ...S.voice, at: Math.min(1, S.voice.at / .85) } : S.voice, 'voice', 'sayget', 'saydrop'), { ask: ['saydrop', 'It is taken off this computer. Getting it again is a large download.', 'Remove'] })]],
    ['', []]]],
  listen: ['Voice input', 'mic', () => { microphones(); return !S.ear ? [['', [r('Voice input', '', val(S.linux?.voice || 'Needs Windows or a Mac'))]]] : [['', [
      r('Listening model', 'microphone dictation speech', ready(S.ear, 'ear', 'earget', 'eardrop'), { ask: ['eardrop', 'It is taken off this computer. Getting it again is a large download.', 'Remove'] }),
      ...S.ear?.ready ? [r('Your own words', 'names terms dictionary', h`<textarea id="pfheard" data-in="pfheard" rows="3" maxlength="2000" spellcheck="false" placeholder="Data Structures, Dr. Rivera, Figma" aria-label="Your own words">${st().heard || ''}</textarea>`, { wide: true })] : []]],
    ...S.ear.ready ? [['Speaking', [
      ls('micdev', 'Microphone', 'device headset input', [['', S.linux ? 'System default' : MAC ? 'The one macOS uses' : 'The one Windows uses'], ...PF.mics || []]),
      ls('mickey', 'Key to speak', 'shortcut push to talk hold', MICKEYS, 'ControlRight'),
      ls('micpause', 'A sentence ends after', 'pause silence', [['.5', 'A short pause'], ['.75', 'A pause'], ['1.3', 'A long pause']], '.75')]],
    ...S.terms ? [['Writing it down', [
      r('Leave out “um” and repeated words', 'filler clean', sw('pfear', st().ear?.clean !== false, 'clean')),
      r('Obey “new line”, “delete that”, “send”', 'spoken commands 换行 删掉这句 发送', sw('pfear', st().ear?.orders !== false, 'orders')),
      r('Tidy up what I said', 'ai rewrite polish', st().ear?.tidy ? sw('pfear', true, 'tidy') : sw('pfask', false, 'tidyon'), { ask: ['tidyon', 'Your words go to a small model of your Claude plan, which takes out false starts. A second or two more each time.', 'Turn on'] })]]] : [],
    ['Try it', [r('', '', h`<div class="pftry"><textarea id="pftry" data-repo="" rows="3" aria-label="Try it" placeholder="Press the microphone and speak"></textarea>${mic('pftry')}</div>`, { wide: true })]]] : []] }],
  shortcuts: ['Keyboard shortcuts', 'keys1', () => LIST.map(([w, l]) => [w, l.map(([a, k]) => r(a, 'key ' + k, keys(k)))])],
  agents: ['Agents', 'model', () => [['', S.agents.filter(near)], ['More platforms', S.agents.filter(a => !near(a))]].map(([w, l]) => [w, l.map(a => r(a.name, 'platform model account thinking effort', h`${usable(a) && S.terms && ['claude', 'codex'].includes(a.id) ? sel('effort', st().effort?.[a.id] || '', EFFORT, a.id) : ''}${usable(a) && a.models.length ? sel('usual', usual(a.id) || '', [['', 'Default model'], ...a.models.map(m => [m, modelName(m)])], a.id) : ''}${usable(a) || (st().off || []).includes(a.id) ? sw('pfagent', usable(a), a.id) : h`<a class="btn" href="#/agents">Connect</a>`}`, { lead: mark(a.id) }))])],
  work: ['Autonomy', 'gate', () => [['', [
    r('Hands off', 'approve approvals permission automatic', st().auto?.alone ? h`<button class="btn" data-act="apmode" data-v="">Take it back</button>` : PF.ask === 'alone' ? '' : btn('pfask', 'Hand over', h`data-v="alone"`), { ask: ['alone', 'Everything is approved for you and finished work is merged. Only deleting outside a project copy, sending, paying, passwords and the agents’ own rules still ask.', 'Hold to hand over', 'aloneon', true] }),
    ...AUTO.map(([k, w, f]) => r(w, f, sw('apset', st().auto?.[k] || k === 'cross' && st().auto?.merge, k, k === 'cross' && st().auto?.merge))),
    ...prPrefs.filter(([k]) => Object.hasOwn(st(), k)).map(([k, w]) => r(w, 'GitHub pull request', sw('pfset', st()[k], k)))]],
    ['Sharing work out', [
      r('Split big tasks', 'helpers parts', sel('helpers', st().helpers || 'ask', [['ask', 'Ask me first'], ['auto', 'On its own'], ['off', 'Never']])),
      r('Agents at once, per platform', 'limit parallel', h`<span class="pf6"><button data-act="pflimit" data-n="-1" aria-label="Fewer" ${st().limit === 1 ? 'disabled' : ''}>${icon('minus')}</button><b class="num ${st().limit ? '' : 'nolim'}">${st().limit || 'No limit'}</b><button data-act="pflimit" data-n="1" aria-label="More" ${st().limit ? '' : 'disabled'}>${icon('plus')}</button></span>`)]],
    ...S.terms ? [['While they work', [
      r('Stop a task that costs more than', 'budget money limit dollars', sel('set:cap', String(st().cap || 0), [['0', 'No limit'], ['1', '$1'], ['3', '$3'], ['5', '$5'], ['10', '$10'], ['25', '$25'], ['50', '$50']])),
      r('Keep this computer awake', 'sleep night', sw('pfset', !!st().awake, 'awake'))]]] : []]],
  security: ['Permissions', 'lock1', () => [
    ['Run safe commands without asking', (st().repos || []).map(p => r(proj(p), 'command project strict', sw('pfeasy', !(st().strict || []).includes(p), p)))],
    ['Always allowed commands', (st().allow || []).length ? st().allow.map(x => r(h`<code title="In ${proj(x.repo)}">${x.cmd}</code>`, x.cmd + proj(x.repo), btn('unrule', 'Take back', h`data-id="${x.id}"`))) : [r('None', '', '')]],
    ['Websites that may use your agents', S.sites?.length ? S.sites.map(o => r(o.split('://')[1], 'site', btn('pfask', 'Disconnect', h`data-v="${o}"`), { ask: [o, 'It can no longer reach the agents on this computer until you allow it again.', 'Disconnect', 'forgetsite', false, h`data-site="${o}"`] })) : [r('None', '', '')]]]],
  connections: ['Connections', 'plug', () => { const on = PF.apps || []
    const trackers = trackerConnections(r)
    return [['', [...on.map(x => r(x.name, 'app mcp integration', h`<a class="btn" href="#/tools">Manage</a>`, { lead: x.engine ? mark(x.engine) : '' })), ...trackers, r(on.length || trackers.length ? 'Add another' : 'No app connected', 'gmail notion slack canvas mcp integration', h`<a class="btn" href="#/tools">Browse apps</a>`)]]]
  }],
  usage: ['Usage', 'cost', () => [['Plans', S.agents.filter(usable).map(a => { const l = a1().limits?.[a.id]; return r(a.name, 'quota limit', l ? h`<span class="pf10">${l.session ? bar('Session', l.session) : ''}${l.week ? bar('Week', l.week) : ''}</span>` : val('Not reported'), { lead: mark(a.id) }) })],
    ['Last seven days', [r('Tasks', '', h`<b class="num pf11">${week().length}</b>`), r('Cost', 'money dollars', h`<b class="num pf11">$${week().reduce((x, t) => x + (t.cost || t.est || 0), 0).toFixed(2)}</b>`), r('By day and by agent', 'statistics', h`<a class="btn" href="#/agents">Open</a>`)]]]],
  commands: ['Commands', 'slash', () => { readCommands(); const l = PF.cm || [], e = PF.ce, W = { yours: 'Yours', claude: 'From Claude Code', codex: 'From Codex' }
    if (e) return [['', [
      r('Name', '', h`<input type="text" id="cmname" data-in="cmname" maxlength="40" autocomplete="off" spellcheck="false" placeholder="fix-issue" aria-label="Name" value="${e.name}">`),
      r('What it does', '', h`<input type="text" id="cmabout" data-in="cmabout" maxlength="160" autocomplete="off" aria-label="What it does" value="${e.about}">`),
      r('What to write after it', '', h`<input type="text" id="cmhint" data-in="cmhint" maxlength="80" autocomplete="off" placeholder="issue number" aria-label="What to write after it" value="${e.hint}">`),
      r('The request', '', h`<textarea id="cmtext" data-in="cmtext" rows="10" maxlength="50000" aria-label="The request" placeholder="Find the cause of issue $ARGUMENTS, fix it, and add a test.">${e.text}</textarea>`, { wide: true, end: '$ARGUMENTS, $1, $2' }),
      r('', '', h`<div class="pf13">${btn('cmsave', 'Save')}${btn('cmshut', 'Cancel')}<span class="push"></span>${e.was ? btn('cmdrop', 'Delete') : ''}</div>`, { wide: true })]]]
    return [['', [r('New command', 'slash prompt add', btn('cmnew', 'Write one'))]], ...Object.entries(W).map(([k, w]) => [w, l.filter(x => x.whose === k).map(x => r(h`<code>/${x.name}</code>`, x.name + ' ' + x.about, h`<span class="pf7 path">${x.about}</span>${k === 'yours' ? btn('cmedit', 'Edit', h`data-v="${x.name}"`) : ''}`))])]
  }],
  research: ['Research tools', 'lab1', () => labPage(r)],
  terminal: ['Terminal', 'terminal', () => [['', [
    ...(a1().shells || []).length ? [r('Shell', 'powershell bash cmd wsl', sel('set:shell', st().shell || '', [['', 'Automatic'], ...a1().shells]))] : [],
    ls('vtsize', 'Text size', 'font', ['12', '13', '13.5', '15', '17'].map(x => [x, x + ' px']), '13.5'),
    ls('vtcursor', 'Cursor', 'blink', [['blink', 'Blinks'], ['still', 'Stays']], 'blink')]]]],
  phone: ['Phone', 'phone1', () => { const p = S.phone || { phones: [] }, q = PF.qr, left = q ? Math.max(0, Math.ceil(q.until - now())) : 0
    return [['', [
      r('Let my phone connect', 'mobile wifi', h`${p.say || p.bad || p.open ? val(p.say || p.bad || p.at) : ''}${p.on ? sw('phoneon', true) : sw('pfask', false, 'phoneon')}`, { ask: ['phoneon', 'Turn it on only on a Wi-Fi you trust: what the phone shows crosses it readable.', 'Turn on'] }),
      ...p.open ? [r(left ? 'Point your phone’s camera at it' : 'Connect a phone', 'qr code', left ? h`<div class="qr0">${code(q.rows)}<i style="--left:${left / q.lasts}"></i></div>` : btn('phoneqr', 'Show the code'), { wide: !!left })] : []]],
      ['Your phones', p.phones.map(x => r(x.name, 'device', h`${val(since(x.seen, 'ago'))}${btn('pfask', 'Disconnect', h`data-v="${x.id}"`)}`, { ask: [x.id, 'It has to scan a new code before it can connect again.', 'Disconnect', 'phonedrop', false, h`data-id="${x.id}"`] }))]]
  }],
  privacy: ['Data and privacy', 'eye', () => [['', [
    r('Load pictures from the web in answers', 'images', sw('pfset', st().webpics !== false, 'webpics')),
    ...S.linux ? [r('Keys', 'keyring secret token storage', h`<span class="lx-value">${S.linux.keys}</span>`), r('Computer control', 'desktop windows', h`<span class="lx-value">${S.linux.control}</span>`)] : [],
    r('Your data', 'folder location', h`<span class="pf7 path" title="${home1()}">${home1() ? proj(home1()) : ''}</span>${btn('pfopen', 'Open folder')}`),
    r('Your decisions', 'export csv download approvals', h`<a class="btn" href="/api/decisions.csv" download>Export</a>`),
    ...S.acct?.on ? [r('Count the days I use ANTOPIA', 'account statistics telemetry', sw('pfset', st().usecount !== false, 'usecount')),
      r('Delete my account', 'remove erase google', btn('pfask', 'Delete', h`data-v="leave"`), { ask: ['leave', 'Your name, e-mail and days of use are deleted for good. Projects and tasks on this computer stay.', 'Delete my account', 'acctleave'] })] : [],
    r('What an account holds', 'privacy policy', h`<a class="btn" href="/privacy" target="_blank" rel="noopener">Open</a>`)]]]],
  about: ['About', 'folder', () => { const v = versionRow(); return [['', [
    r('Version', 'update', v ? h`${val(S.update.version)}${v[1]}` : val(a1().version || '')),
    r('Introduction', 'first steps tour welcome', btn('welcome', 'Start again')),
    r(`What ${NAME} can do`, 'tour', h`<a class="btn" href="${document.querySelector('meta[name=program]') ? '/' : '/home'}" target="_blank">Open</a>`)]]] }],
}
SECTIONS.machines = ['Machines', 'host1', () => []]
SECTIONS.cloud = ['Cloud', 'globe', () => []]
SECTIONS.people = ['Users', 'people', () => []]
const GROUPS = [['You', ['general', 'browser', 'profile', 'notifications', 'voice', 'listen', 'shortcuts']], ['Agents', ['agents', 'work', 'security', 'commands', 'connections', 'usage']], ['This computer', ['terminal', 'machines', 'cloud', 'phone', 'privacy', 'about']], ['ANTOPIA', ['people']]]
export const isSection = k => k in SECTIONS && (k !== 'browser' || !!S.www) && (k !== 'machines' || machinesAvailable()) && (k !== 'cloud' || cloudAvailable()) && (k !== 'people' || usersAvailable())

/** Who is signed in here. It can be left and taken up again; the work on this computer stays either way. */
function account() {
  const a = st().account || {}, back = () => changed()
  if (!GG.asked) { GG.asked = true; glook().then(back) }
  if (a.email) return [r('Account', 'google github sign out login e-mail profile picture', h`<span class="pf7 acc1">${st().face?.src ? h`<img src="${st().face.src}" alt="">` : a.via === 'google' ? G : icon('github')}<span class="cut">${a.email}</span></span>${btn('signout', 'Sign out')}`)]
  if (!GG.known && !GG.own) return []
  if (GG.at === 'wait') return [r('Account', 'google sign in login', h`<span class="pf7"><i class="spin"></i>${GG.url ? h`<a href="${GG.url}" target="_blank" rel="noopener noreferrer">Google’s page</a>` : 'Google'}</span>${btn('nogoogle', 'Cancel')}`)]
  return [r(h`Account<em>Signing in makes an ANTOPIA account. <a href="/privacy" target="_blank" rel="noopener">What it holds</a></em>`, 'google sign in login', h`<button class="btn" data-act="google">${G}Sign in with Google</button>`), ...PF.google ? [r(h`Google needs to know this app<em>Once, for everyone who will use it</em>`, 'google', gsteps(), { wide: true })] : [], ...GG.err ? [r(h`<span role="alert">${GG.err}</span>`, 'google', '')] : []]
}
const row = (x, i) => h`<div class="${x.wide ? 'pf4 wide' : 'pf4'}" data-k="${typeof x.name === 'string' ? x.name : i}">${x.lead ? h`<span class="pf5">${x.lead}</span>` : ''}<b class="pf3">${x.name}${x.end ? h`<em>${x.end}</em>` : ''}</b>${x.ctl ? h`<div class="pf2">${x.ctl}</div>` : ''}${x.ask && PF.ask === x.ask[0] ? h`<div class="pf12" role="alertdialog" aria-label="Before you go on"><p>${x.ask[1]}</p><button class="btn go ${x.ask[4] ? 'hold' : ''}" ${x.ask[4] ? h`data-hold="1"` : ''} data-act="${x.ask[3] || 'pfsure'}" ${x.ask[5] || ''}>${x.ask[2]}</button><button class="btn" data-act="pfask">Cancel</button></div>` : ''}</div>`
const lists = l => l.filter(([, rows]) => rows.length).map(([title, rows], i) => h`<section data-k="${title || 'c' + i}">${title ? h`<h2>${title}</h2>` : ''}<div class="pf1">${rows.map(row)}</div></section>`)

/** The list at the left while Settings is open. */
export function prefPane(at) {
  return h`<aside class="pane pfp"><div class="top1"><a class="pfback" href="${PF.from || '#/in'}" aria-label="Leave settings">${icon('back')}<span>Settings</span></a></div>
    <label class="bq pfq">${icon('search')}<input type="text" id="pfq" data-in="pfq" placeholder="Search" autocomplete="off" aria-label="Search settings" value="${PF.q}"></label>
    <div class="list">${GROUPS.map(([g, l]) => h`<div class="sgrp" data-k="${g}"><p class="gh pfg">${g}</p><nav class="glide nav" aria-label="${g}">${l.filter(k => isSection(k) && (S.terms || !['commands', 'terminal'].includes(k))).filter(k => S.www || k !== 'research').map(k => h`<a href="#/settings/${k}" ${at === k && !PF.q ? h`aria-current="page"` : ''}>${sign1(SECTIONS[k][1])}<span>${SECTIONS[k][0]}</span></a>`)}</nav></div>`)}</div></aside>`
}
const PLAIN = { host1: '<rect x="2.500" y="2.500" width="11" height="4.500" rx="1.200"/><rect x="2.500" y="9" width="11" height="4.500" rx="1.200"/><path d="M5 4.750h.01M5 11.250h.01"/>', lab1: '<path d="M6.300 2.400h3.400M7 2.400v4L3.300 12a1.200 1.200 0 0 0 1 1.900h7.400a1.200 1.200 0 0 0 1-1.900L9 6.400v-4M5 10h6"/>', keys1: '<rect x="1.800" y="4" width="12.400" height="8" rx="1.800"/><path d="M4.500 6.700h.01M7 6.700h.01M9.500 6.700h.01M11.800 6.700h.01M5.500 9.400h5"/>', lock1: '<rect x="3.400" y="7" width="9.200" height="6.400" rx="1.600"/><path d="M5.500 7V5.200a2.500 2.500 0 015 0V7"/>' }
const sign1 = n => PLAIN[n] ? raw(`<svg class="i" viewBox="0 0 16 16" aria-hidden="true">${PLAIN[n]}</svg>`) : String(icon(n)).includes('undefined') ? solid(n) : icon(n)
export function prefs(at) {
  about()
  if (PF.on !== at) { PF.on = at; PF.ask = ''; PF.ce = null; PF.cm = null }
  if (at === 'connections' && !PF.apps) { PF.apps = []; get('apps').then(d => { const seen = new Set(); PF.apps = [...(S.scout?.canvas?.on ? [{ name: 'Canvas' }] : []), ...(d.on || []).filter(x => !seen.has(x.name) && seen.add(x.name))]; changed() }).catch(() => { }) }
  const q = PF.q.trim().toLowerCase()
  if (at === 'machines' && machinesAvailable() && !q) return machineSettings()
  if (at === 'cloud' && cloudAvailable() && !q) return cloudSettings()
  if (at === 'people' && usersAvailable() && !q) return usersPage()
  if (q) {
    const hit = Object.entries(SECTIONS).filter(([k]) => isSection(k)).map(([k, s]) => [k, s, s[2]().flatMap(([t, rows]) => rows.filter(x => `${s[0]} ${t} ${typeof x.name === 'string' ? x.name : ''} ${x.find || ''}`.toLowerCase().includes(q)))]).filter(x => x[2].length)
    return h`<div class="page pf0" data-k="q"><header><h1>${hit.length ? PF.q : 'Nothing found'}</h1></header>${hit.map(([k, s, l]) => h`<section data-k="${k}"><h2><a href="#/settings/${k}" data-act="pfclear">${s[0]}${icon('right')}</a></h2><div class="pf1">${l.map(row)}</div></section>`)}</div>`
  }
  return h`<div class="page pf0" data-k="${at}"><header><h1>${SECTIONS[at][0]}</h1></header>${lists(SECTIONS[at][2]())}</div>`
}

let later
const save = b => { clearTimeout(later); later = setTimeout(() => post('settings', b).then(() => { PF.saved = 'words' in b; changed(); setTimeout(() => { PF.saved = false; changed() }, 1600) }).catch(e => toast(e.message, true)), 600) }
document.addEventListener('change', e => { if (e.target.dataset && 'gg' in e.target.dataset && !e.target.closest('#welcome')) gfile(e.target.files[0], () => { if (GG.known && !GG.err) { PF.google = false; begin(changed) } changed() }) })
export const PREF = {
  google() { if (GG.known) { PF.google = false; return begin(changed) } PF.google = !PF.google; GG.err = ''; changed() }, nogoogle() { end(); changed() },
  acctleave() { PF.ask = ''; changed(); post('people', { do: 'leave' }).then(() => toast('Your account is deleted')).catch(x => toast(x.message, true)) },
  signout() { end(); post('signout').catch(x => toast(x.message, true)) },
  pfset: (e, d) => post('settings', { [d.v]: e.target.checked }).then(() => { if (d.v === 'past') S.again?.() }).catch(x => toast(x.message, true)),
  pflimit: (e, d) => post('settings', { limit: (l => l > 12 ? 0 : l)(Math.max(1, (st().limit || 13) + +d.n)) }).catch(x => toast(x.message, true)),
  pfeasy: (e, d) => post('easy', { repo: d.v, on: e.target.checked }).catch(x => toast(x.message, true)),
  pfclear() { PF.q = '' },
  pflocal(e, d) { localStorage[d.v] = e.target.checked ? '1' : '0'; if (d.v === 'ping' && e.target.checked) ding(); apply(); changed() },
  pfwrap(e) { localStorage.wrap = e.target.checked ? '1' : ''; F.wrap = e.target.checked; changed() },
  pfear: (e, d) => post('settings', { ear: { [d.v]: e.target.checked } }).catch(x => toast(x.message, true)),
  cmnew() { PF.ce = { name: '', about: '', hint: '', text: '', was: '' }; changed() }, cmshut() { PF.ce = null; changed() },
  cmedit(e, d) { const x = PF.cm.find(x => x.name === d.v && x.whose === 'yours'); PF.ce = { ...x, was: x.name, about: x.about, text: x.text }; changed() },
  async cmsave() { const c = PF.ce; try { await post('command', { name: c.name, text: c.text, about: c.about, hint: c.hint, was: c.was }); PF.ce = null; readCommands(true) } catch (x) { toast(x.message, true) } },
  async cmdrop() { try { await post('command', { do: 'drop', name: PF.ce.was }); PF.ce = null; readCommands(true) } catch (x) { toast(x.message, true) } },
  pfask(e, d) { if (e?.target?.type === 'checkbox') e.target.checked = false; PF.ask = d.v === PF.ask ? '' : d.v || ''; changed() },
  pfsure() { const k = PF.ask; PF.ask = ''; if (k === 'edge') { localStorage.edgevoice = '1'; return voiced(PF.want) } changed(); if (k === 'tidyon') return post('settings', { ear: { tidy: true } }).catch(x => toast(x.message, true)); if (k === 'phoneon') return PREF.phoneon({ target: { checked: true } }); post(k === 'saydrop' ? 'voice' : 'ear', { do: 'drop' }).catch(x => toast(x.message, true)) },
  pfmotion(e) { localStorage.calm = e.target.checked ? '0' : '1'; location.reload() },
  pfhome: () => linuxFolder('projecthome')?.catch(x => toast(x.message, true)),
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
/** What you chose for this page alone takes effect at once. */
export function apply() { const s = document.documentElement; s.style.setProperty('--read', localStorage.read || '1'); s.style.setProperty('--vt', (localStorage.vtsize || '13.5') + 'px'); s.style.setProperty('--vtl', Math.round((+localStorage.vtsize || 13.5) * 1.41) + 'px'); s.toggleAttribute('data-vtstill', localStorage.vtcursor === 'still') }
apply()
export function setLocal(k, v) { localStorage[k] = v; if (k === 'who1' && v) localStorage.who = v; apply(); changed(); if (k === 'vtsize') dispatchEvent(new Event('vtsize')) }
let ac
/** Two short notes. */
export function ding() { try { ac ||= new AudioContext(); ac.resume(); [[659, 0], [988, .09]].forEach(([f, t]) => { const o = ac.createOscillator(), g = ac.createGain(), at = ac.currentTime + t; o.frequency.value = f; g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(.09, at + .012); g.gain.exponentialRampToValueAtTime(.0006, at + .42); o.connect(g).connect(ac.destination); o.start(at); o.stop(at + .45) }) } catch { } }
S.ding = () => localStorage.ping === '1' && ding()
export const PREFIN = {
  pfprefix: v => { clearTimeout(PF.t); PF.t = setTimeout(() => post('settings', { prefix: v }).catch(e => toast(e.message, true)), 700) },
  cmname: v => { PF.ce.name = v }, cmabout: v => { PF.ce.about = v }, cmhint: v => { PF.ce.hint = v }, cmtext: v => { PF.ce.text = v },
  pfq: v => { PF.q = v; changed() },
  pfname: v => { clearTimeout(PF.t); PF.t = setTimeout(() => v.trim() && post('myname', { name: v.trim() }).catch(e => toast(e.message, true)), 700) },
  pfwords: v => save({ words: v }), pfheard: v => save({ heard: v }),
}
