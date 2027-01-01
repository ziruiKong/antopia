// Integrations: tools an agent can use while it works. A connection is written into the platform's own settings, by the platform's own command.
import { empty } from './void.js?v=abd96cabd5'
import { get, h, icon, many, post, toast } from './core.js?v=6fda234961'
import { agent, changed, mark, usable } from './store.js?v=c024a580d3'
import { brand, known } from './brands.js?v=0270ad7531'
import { MAC } from './keys.js?v=cc06e13d26'

export const APPS = { d: null, busy: false, wait: new Set(), cat: '', doing: '', name: '', url: '', engine: '', sure: '', sign: new Set() }
/** The list is there at once. Each platform then says what it has; that takes it some seconds, so they answer one by one. */
export function loadApps(again) {
  if (APPS.busy || APPS.d && !again) return
  APPS.busy = true
  const ask = e => { APPS.wait.add(e); return get('apps?engine=' + e + (again ? '&now=1' : '')).then(r => { APPS.d.on = [...APPS.d.on.filter(x => x.engine !== e), ...r.on] }).catch(() => {}).finally(() => { APPS.wait.delete(e); changed() }) }
  const first = APPS.d ? Promise.resolve() : get('apps').then(d => { APPS.d = d })
  first.then(() => { const l = HOSTS.map(ask); changed(); return Promise.all(l) }).catch(e => { APPS.d ||= { catalog: [], on: [], bad: e.message } }).finally(() => { APPS.busy = false; changed() })
}
const HOSTS = ['claude', 'codex'], TINT = { claude: '#d97757', codex: '#4a7ff0' }, on = (id, e) => APPS.d.on.filter(x => x.app === id && (!e || x.engine === e))
const HTTP = 'https://', bare = u => u.replace(/^https?:\/\//, '').replace(/\/$/, '')
const part = (k, w, x, note) => h`<section data-k="${k}"><h2>${w}</h2>${x}${note ? h`<p>${note}</p>` : ''}</section>`
function mine() {
  const fine = /^https:\/\/\S+\.\S+/.test(APPS.url)
  return h`<form class="cn0" data-k="mine"><header><span class="cn1">${icon('plug')}</span><div><h1>${APPS.name || 'Your own tool'}</h1><p>Any tool that speaks MCP</p></div></header>
    ${part('n', 'Name', h`<label class="cn2"><input type="text" id="apname" data-in="apname" value="${APPS.name}" placeholder="my-tool" aria-label="Name" autocomplete="off" spellcheck="false"></label>`)}
    ${part('u', 'Address', h`<label class="cn2"><span>${HTTP}</span><input type="text" id="apurl" data-in="apurl" value="${bare(APPS.url)}" placeholder="example.com/mcp" aria-label="Address" autocomplete="off" spellcheck="false">${fine ? h`<i class="ok">${icon('check')}</i>` : icon('link')}</label>`)}
    ${part('f', 'Who can use it', h`<div class="glide seg" role="group" aria-label="For">${['', ...HOSTS].map(e => h`<button type="button" data-act="aphost" data-v="${e}" aria-pressed="${APPS.engine === e}">${e ? mark(e) : ''}${e ? agent(e).name : 'Both'}</button>`)}</div>`)}
    <footer><button type="button" class="btn go" data-act="appown" ${APPS.name && fine && !APPS.doing ? '' : 'disabled'}>${APPS.doing === 'own' ? h`<i class="spin"></i>Connecting` : 'Connect'}</button></footer></form>`
}
/** Nine points: all lit when the tool answers, a hollow square when it does not. */
const lamp = ok => h`<svg class="ig5 ${ok ? '' : 'no'}" viewBox="0 0 12 12" aria-hidden="true">${[...Array(9)].map((_, i) => h`<circle cx="${2 + i % 3 * 4}" cy="${2 + Math.floor(i / 3) * 4}" r="1.5"/>`)}</svg>`
const here = () => HOSTS.filter(e => usable(agent(e))), asking = e => APPS.wait.has(e) && !APPS.d.on.some(x => x.engine === e)
const cell = (e, k, x) => h`<span class="ig4" data-k="${e + k}">${x}</span>`, turning = w => h`<span class="on mute"><i class="spin"></i>${w}</span>`
/** One platform's place in a tool's line. `give` is what it takes to put the tool there. */
function place(t, e, x, give) {
  if (!x && asking(e)) return cell(e, 'w', h`<i class="ig6" aria-label="Asking ${agent(e).name}"></i>`)
  const key = (t.id || t.key) + e
  if (APPS.doing === key) return cell(e, '', turning('Wait'))
  if (t.page && x?.state !== 'on') return cell(e, '', h`<a class="btn" href="${e === 'claude' ? 'https://claude.ai/customize/connectors' : 'https://chatgpt.com/apps'}" target="_blank" rel="noreferrer" title="Connected in your ${e === 'claude' ? 'Claude' : 'ChatGPT'} account; it then works in ${agent(e).name} too">${x ? 'Sign in' : 'Connect'}${icon('out')}</a>`)
  if (!x) return cell(e, '', give && usable(agent(e)) ? h`<button class="btn" data-act="appadd" data-id="${t.id || t.key}" data-v="${e}" data-n="${give.name || ''}" data-u="${give.url || ''}" title="Give it to ${agent(e).name} too">Connect</button>` : '')
  // One control for one state: what is on is pressed to turn it off, and a sign-in that is under way is pressed to call it off.
  const drop = (cls, words) => h`<button class="${cls}" data-act="appdrop" data-id="${t.id || t.key}" data-v="${e}" data-n="${x.name}" title="Disconnect from ${agent(e).name}">${words}</button>`, sure = APPS.sure === key
  if (x.state === 'signin') return cell(e, '', x.asking && x.own ? drop('btn', 'Cancel') : h`<button class="btn" data-act="appsign" data-id="${t.id || t.key}" data-v="${e}" data-n="${x.name}">Sign in</button>`)
  const is = x.state === 'on' ? 'Connected' : 'No answer', cls = x.state === 'on' ? '' : 'mute'
  return cell(e, '', x.own ? drop(`on igo ${cls} ${sure ? 'sure' : ''}`, h`${lamp(x.state === 'on')}<span class="igs"><span>${is}</span><span>${sure ? 'Sure?' : 'Disconnect'}</span></span>`) : h`<span class="on ${cls}">${lamp(x.state === 'on')}${is}</span>`)
}
/** How far a download is, asked until it is over. */
const follow = async () => {
  const d = await get('apps').catch(() => null); if (!d || !APPS.d) return
  APPS.d.catalog = d.catalog; changed()
  if (d.catalog.some(a => a.doing && !a.doing.bad)) setTimeout(follow, 700)
}
/** A program that ANTOPIA fetches itself: every agent reaches it, so it has one state, not one for each platform. */
const local = a => h`<span class="ig4 ig7" data-k="all">${a.ready ? h`<button class="on igo ${APPS.sure === a.id ? 'sure' : ''}" data-act="progdrop" data-id="${a.id}" title="Remove it from this computer">${lamp(true)}<span class="igs"><span>Ready</span><span>${APPS.sure === a.id ? 'Sure?' : 'Remove'}</span></span></button>` : a.doing && !a.doing.bad ? turning(a.doing.say === 'Downloading' ? `${Math.round(a.doing.at / .9 * 100)}%` : a.doing.say) : h`<button class="btn" data-act="progadd" data-id="${a.id}" title="${a.doing?.bad || 'Downloads 33 MB and sets it up. Nothing is installed into Windows'}">${a.doing?.bad ? 'Try again' : 'Set up'}</button>`}</span>`
/** The person's own Canvas: only Scout reads it, so it has one state too. It is listed on this computer alone. */
const school = a => h`<span class="ig4 ig7" data-k="all">${a.school.on && !a.school.ended ? h`<button class="on igo ${APPS.sure === a.id ? 'sure' : ''}" data-act="schooldrop" title="Disconnect ${a.school.host}">${lamp(true)}<span class="igs"><span>Connected</span><span>${APPS.sure === a.id ? 'Sure?' : 'Disconnect'}</span></span></button>` : h`<a class="btn" href="#/tools/${a.id}">${a.school.ended ? 'New token' : 'Connect'}</a>`}</span>`
function aboutSchool(a) {
  const s = a.school, on = s.on && !s.ended
  return h`<form class="cn0" data-k="${on ? 'school' : 'join'}"><header><span class="cn1">${brand('canvas', 'Canvas')}</span><div><h1>Canvas</h1><p>${on ? s.name || a.text : a.text}</p></div>${on ? h`<input type="checkbox" class="switch" data-act="schooloff" aria-label="Disconnect Canvas" title="Disconnect" checked>` : ''}</header>
    ${on ? h`${part('u', 'Address', h`<div class="cn2"><span>${HTTP}</span><b class="cut">${s.host}</b><i class="ok" title="It answers">${icon('check')}</i></div>`)}${part('w', 'Who can use it', h`<a class="cn2" href="#/team" data-act="toscout">${mark('claude')}<b>Scout</b>${icon('right')}</a>`, 'It only reads. Agents that work on tasks never see it.')}`
      : h`${part('u', 'School address', h`<label class="cn2"><span>${HTTP}</span><input type="text" id="cvwhere" value="${s.host || ''}" placeholder="canvas.school.edu" aria-label="School address" autocomplete="off" autocapitalize="off" spellcheck="false"></label>`)}
    ${part('t', 'Access token', h`<label class="cn2"><input type="password" id="cvkey" aria-label="Access token" autocomplete="new-password" spellcheck="false"></label>`, s.storage || 'Make one in Canvas under Account, Settings, New access token. It is only used to read and stays on this computer, locked to your ' + (MAC ? 'Mac' : 'Windows') + ' account.')}
    <footer>${APPS.bad ? h`<p class="bad" role="alert">${APPS.bad}</p>` : ''}<button class="btn go" data-act="schooljoin" ${APPS.doing ? 'disabled' : ''}>${APPS.doing === 'school' ? h`<i class="spin"></i>Connecting` : 'Connect'}</button></footer>`}</form>`
}
/** The key goes from the field straight to this computer's ANTOPIA. It is not kept on the page. */
async function toSchool(b) {
  if (APPS.doing) return
  APPS.doing = 'school'; APPS.bad = APPS.sure = ''; changed()
  try { const d = await post('canvas', b); APPS.d.catalog = APPS.d.catalog.map(a => a.school ? { ...a, school: d } : a); toast(d.on ? 'Connected. Ask Scout about your courses' : 'Disconnected') } catch (e) { APPS.bad = e.message }
  APPS.doing = ''; changed()
}
/** A tool from the list: one press gives it to every platform here. */
function places(a) {
  if (a.program) return local(a)
  if (a.school) return school(a)
  if (a.here) return h`<span class="ig4 ig7" data-k="all"><a class="btn" href="${a.here}" target="_blank" rel="noreferrer" title="Set up in ANTOPIA on this computer, where the token stays">Connect${icon('out')}</a></span>`
  const by = Object.fromEntries(HOSTS.map(e => [e, on(a.id, e).sort((x, y) => (y.state === 'on') - (x.state === 'on'))[0]]))
  if (!a.page && !HOSTS.some(e => by[e] || asking(e))) return h`<span class="ig4 ig7" data-k="all">${APPS.doing === a.id ? turning('Connecting') : h`<button class="btn" data-act="appadd" data-id="${a.id}" data-v="" ${here().length ? '' : 'disabled'} title="For ${here().map(e => agent(e).name).join(' and ')}">Connect</button>`}</span>`
  return HOSTS.map(e => place(a, e, by[e], {}))
}
/** One that was set up elsewhere can go to the other platform too, unless it belongs to an account. */
function others(t) {
  const x = Object.values(t.by)[0], name = t.key.replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40), give = !/^claude\.ai /.test(x.name) && /^https:\/\/[A-Za-z0-9.-]+(:\d{1,5})?(\/[A-Za-z0-9._~\/-]*)?$/.test(x.url) && name ? { name, url: x.url } : null
  return HOSTS.map(e => place(t, e, t.by[e], give))
}
/** A tool's own mark; one that comes from a platform here wears that platform's. */
const tile = (id, name, t) => {
  const own = /^(claude|codex)\b/i.exec(name)?.[1].toLowerCase(), box = x => h`<span class="br1" aria-hidden="true">${x}</span>`
  return own ? box(mark(own)) : t?.by && !t.app && !known(id) && !Object.values(t.by)[0].url ? box(icon('prompt')) : brand(t?.by && !t.app && !known(id) && APPS.d.catalog.find(a => name.toLowerCase().startsWith(a.name.toLowerCase() + ' '))?.id || id, name)
}
/** One tool on a page of its own: what it is, one switch, where it lives, and who may use it. */
function about(a, t) {
  const by = t?.by || {}, l = Object.values(by), on1 = a.program ? a.ready : l.some(x => x.state === 'on'), n = l.filter(x => x.state === 'on').length, url = a.url || l[0]?.url || '', name = a.name, need = HOSTS.filter(e => by[e]?.state === 'signin'), fixed = on1 && !a.program && !l.some(x => x.own), go = a.program ? a.doing && !a.doing.bad : APPS.doing
  return h`<div class="cn0" data-k="${a.id || a.key}"><header><span class="cn1">${tile(a.app || a.id || a.key, name, t || a)}</span><div><h1>${name}${n ? h`<span class="num">${many(n, 'agent')}</span>` : ''}</h1><p>${a.text || (url ? bare(url).split('/')[0] : 'A program on this computer')}</p></div>${go ? h`<i class="spin"></i>` : h`<input type="checkbox" class="switch" data-act="appflip" data-id="${a.id || a.key}" aria-label="${on1 ? 'Disconnect' : 'Connect'} ${name}" title="${fixed ? 'Connected in your account. It is switched off there' : on1 ? 'Disconnect' : 'Connect'}" ${on1 ? 'checked' : ''} ${fixed || !on1 && !a.id ? 'disabled' : ''}>`}</header>
    ${need.length ? part('s', 'Sign-in', need.map(e => a.page ? h`<a class="cn2 key" data-k="${e}" href="${e === 'claude' ? 'https://claude.ai/customize/connectors' : 'https://chatgpt.com/apps'}" target="_blank" rel="noreferrer">Sign in for ${agent(e).name}${icon('out')}</a>` : h`<button class="cn2 key" data-k="${e}" data-act="appsign" data-id="${a.id || a.key}" data-v="${e}" data-n="${by[e].name}">Sign in for ${agent(e).name}${icon('lock')}</button>`)) : ''}
    ${url ? part('u', 'Address', h`<div class="cn2"><span>${HTTP}</span><b class="cut">${bare(url)}</b>${on1 ? h`<i class="ok" title="It answers">${icon('check')}</i>` : icon('link')}</div>`) : ''}
    ${a.program ? '' : part('w', 'Who can use it', HOSTS.map(e => h`<div class="cn2" data-k="${e}">${mark(e)}<b>${agent(e).name}</b>${place(a, e, by[e], a.id ? {} : null)}</div>`))}</div>`
}
/** Who can use what, as a board of wires: platforms at the left, the tools they reach at the right, points in between. */
function wires(tools) {
  const none = !tools.length, slots = none ? [...Array(Math.min(12, Math.max(4, +localStorage.tools || 6))).keys()].map(i => ({ key: 'slot' + i, by: {} })) : tools; tools = slots
  const W = 1000, gap = Math.max(44, 250 / Math.max(tools.length, 1)), H = Math.max(190, tools.length * gap), Y = i => (i + .5) * H / tools.length, hosts = HOSTS.map((e, i) => [e, (i + 1) * H / (HOSTS.length + 1)])
  const dots = (y0, y1, ok, c) => { const n = 58; return [...Array(n)].map((_, i) => { const t = i / (n - 1), s = t * t * (3 - 2 * t); return h`<circle class="${ok ? 'p' : 'q'}" cx="${(196 + t * 520).toFixed(1)}" cy="${(y0 + (y1 - y0) * s).toFixed(1)}" r="${ok ? 2.4 : 1.6}"/>` }) }
  return h`<svg class="igw" viewBox="0 0 ${W} ${H}" role="img" aria-label="Which platform can use which tool">${hosts.flatMap(([e, y]) => tools.map((t, i) => { const x = t.by[e]; return !x && asking(e) && none ? h`<g data-k="${e + t.key}" class="ask" style="--c:${TINT[e]}">${dots(y, Y(i), false)}<circle class="r" r="3.4" style="offset-path:path('M196,${y}C456,${y} 456,${Y(i)} 716,${Y(i)}');animation-duration:1.7s;animation-delay:${-(i * .34 + (e === 'codex' ? .17 : 0)).toFixed(2)}s"/></g>` : x ? h`<g data-k="${e + t.key}" style="--c:${TINT[e]}">${dots(y, Y(i), x.state === 'on')}${x.state === 'on' ? h`<circle class="r" r="4.5" style="offset-path:path('M196,${y}C456,${y} 456,${Y(i)} 716,${Y(i)}');animation-delay:${-i * .7}s"/>` : ''}</g>` : '' }))}
    ${hosts.map(([e, y]) => h`<g data-k="${e}"><foreignObject x="0" y="${y - 15}" width="30" height="30"><span class="pf5">${mark(e)}</span></foreignObject><text x="42" y="${y - 1}">${agent(e).name}</text><text class="m" x="42" y="${y + 16}">${asking(e) ? 'Asking' : many(tools.filter(t => t.by[e]?.state === 'on').length, 'tool')}</text></g>`)}
    ${none ? tools.map((t, i) => h`<g data-k="${t.key}" class="slot" style="--n:${i}">${[...Array(16)].map((_, j) => h`<circle cx="${736 + j % 4 * 6}" cy="${(Y(i) - 9 + Math.floor(j / 4) * 6).toFixed(1)}" r="1.9"/>`)}${[...Array(11 + i * 7 % 6)].map((_, j) => h`<circle cx="${775 + j * 6}" cy="${Y(i).toFixed(1)}" r="1.9"/>`)}</g>`) : tools.map((t, i) => h`<g data-k="${t.key}"><foreignObject x="730" y="${Y(i) - 15}" width="30" height="30">${tile(t.app || t.key, t.name, t)}</foreignObject><text x="772" y="${Y(i) + 5}">${t.name.length > 26 ? t.name.slice(0, 25) + '…' : t.name}</text></g>`)}</svg>`
}
/** The tools: a tab of the page of skills, or one of them on a page of its own. */
export function apps(route = [], seek = '') {
  loadApps()
  const d = APPS.d, stat = (w, v, s = '') => h`<div><dt>${w}</dt><dd class="num">${v}</dd>${s ? h`<span title="${s}">${s}</span>` : ''}</div>`
  const q0 = seek.trim().toLowerCase(), head = h`<div class="agt" data-k="agt"><div class="glide seg" role="group" aria-label="Which">${[['', 'All'], ['on', 'Connected'], ['free', 'No account']].map(([v, w]) => h`<button data-act="apcat" data-v="${v}" aria-pressed="${APPS.cat === v}">${w}</button>`)}</div><a class="btn push" href="#/tools/new">${icon('plus')}Add your own</a></div>`
  if (!d) return route[1] ? h`<div class="page wide"></div>` : head
  if (!d.catalog.length) return h`<div class="${route[1] ? 'page wide' : ''}" data-k="tools">${head}<div class="calm"><b>This works with the agents on your computer</b>${d.bad || ''}</div></div>`
  const at = new Map(), nice = n => { const w = n.replace(/^claude\.ai /, '').replace(/^plugin:[^:]+:/, '').replace(/[_-]+/g, ' '); return w[0].toUpperCase() + w.slice(1) }
  for (const x of d.on) { const c = d.catalog.find(a => a.id === x.app), k = x.app || nice(x.name).toLowerCase(), t = at.get(k) || { key: k, app: x.app, name: c?.name || nice(x.name), by: {} }; if (!t.by[x.engine] || x.state === 'on') t.by[x.engine] = x; at.set(k, t) }
  const have = [...at.values()].sort((a, b) => Object.values(b.by).some(x => x.state === 'on') - Object.values(a.by).some(x => x.state === 'on') || a.name.localeCompare(b.name)), live = have.filter(t => Object.values(t.by).some(x => x.state === 'on')), wait = have.filter(t => Object.values(t.by).some(x => x.state === 'signin'))
  if (route[1]) {
    const c = d.catalog.find(a => a.id === route[1]), t = have.find(t => t.key === route[1] || c && t.app === c.id), back = h`<header class="bar1"><a class="tool" href="#/tools" aria-label="All tools" title="All tools">${icon('back')}</a><h1 class="sr">Tools</h1></header>`
    return h`<div class="page wide">${back}<div class="cnp">${route[1] === 'new' ? mine() : c?.school ? aboutSchool(c) : c?.here ? empty({ k: 'tool', part: true, title: 'Canvas is set up on this computer', act: h`<a class="vo6" href="${c.here}" target="_blank" rel="noreferrer">Open it there</a>` }) : c || t ? about(c || t, t) : HOSTS.some(asking) ? h`<i class="ig6 big"></i>` : empty({ k: 'tool', part: true, title: 'No tool with this name', act: h`<a class="vo6" href="#/tools">All tools</a>` })}</div></div>`
  }
  const q = q0, hit = a => (!q || `${a.name} ${a.group || ''} ${a.text || ''}`.toLowerCase().includes(q)) && (APPS.cat !== 'on' || at.has(a.id || a.key) || a.school?.on) && (APPS.cat !== 'free' || a.free)
  const groups = [...new Set(d.catalog.map(a => a.group))].map(g => [g, d.catalog.filter(a => a.group === g && hit(a))]).filter(x => x[1].length), more = have.filter(t => !t.app && hit(t))
  let row = 0
  const line = (a, l) => h`<div class="ig3" data-k="${a.key || a.id}" style="--n:${row++ % 14}">${tile(a.app || a.id || a.key, a.name, a)}<a class="nm" href="#/tools/${encodeURIComponent(a.id || a.app || a.key)}"><b class="cut">${a.name}</b><small class="cut" title="${a.text || ''}">${a.text || (Object.values(a.by)[0].url ? new URL(Object.values(a.by)[0].url).host : 'A program on this computer')}</small></a>${l}</div>`
  const top = g => h`<div class="ig3 hd"><b>${g}</b>${HOSTS.map(e => h`<span>${mark(e)}${agent(e).name}</span>`)}</div>`
  if (!APPS.wait.size && have.length) localStorage.tools = have.length
  const still = HOSTS.some(asking), held = h`<i class="ig6 big"></i>`
  // two columns of about the same length, in reading order
  const boxes = [...groups.map(([g, l]) => [l.length, h`<section class="ga1" data-k="${g}">${top(g)}${l.map(a => line(a, places(a)))}</section>`]), ...(more.length ? [[more.length, h`<section class="ga1" data-k="more">${top('Set up elsewhere')}${more.map(t => line(t, others(t)))}</section>`]] : [])]
  const cols = [[], []], len = [0, 0]
  for (const [n, x] of boxes) { const i = len[0] <= len[1] ? 0 : 1; cols[i].push(x); len[i] += n + 1 }
  return h`<div data-k="tools">${head}
    ${q || APPS.cat ? '' : h`<section class="ga1" data-k="top"><dl class="ig1">${stat('Connected', still && !live.length ? held : live.length + d.catalog.filter(a => a.school?.on).length, 'Ready to use')}${stat('Waiting for a sign-in', still && !wait.length ? held : wait.length, wait.length ? wait[0].name + (wait.length > 1 ? ` and ${wait.length - 1} more` : '') : 'Nothing left to do')}${HOSTS.map(e => stat(h`${mark(e)}${agent(e).name}`, asking(e) ? held : live.filter(t => t.by[e]?.state === 'on').length, asking(e) ? 'Being asked' : usable(agent(e)) ? 'Tools it can use' : 'Not signed in'))}</dl>${have.length || still ? h`<div class="ig2" role="status"><h2>Who can use what</h2>${wires(have.slice(0, 12))}</div>` : ''}</section>`}
    <div class="ig0">${cols.map((c, i) => h`<div data-k="c${i}">${c}</div>`)}</div>
    ${groups.length || more.length ? '' : h`<div class="calm"><b>${APPS.cat === 'on' ? 'Nothing connected yet' : 'No tool matches'}</b></div>`}</div>`
}
async function doing(key, name, b, good) {
  if (APPS.doing) return
  APPS.doing = key; changed(); let n1 = 0
  try { const x = await post(name, b), n = +x?.window || 0; n1 = n; toast(n > 1 ? `Your browser opened ${n} pages. Allow each` : n ? 'Allow it on the page your browser opened' : x?.missed?.length ? `${good}. ${x.missed.join(', ')} did not take it` : good) } catch (e) { toast(e.message, true) }
  APPS.doing = ''; loadApps(true); return n1
}
export const APPACT = {
  schooljoin() { const v = id => document.getElementById(id)?.value.trim() || '', where = v('cvwhere'), key = v('cvkey'); if (where && key) return toSchool({ do: 'join', where, key }); document.getElementById(where ? 'cvkey' : 'cvwhere')?.focus() },
  schooloff: () => toSchool({ do: 'leave' }), toscout() { localStorage.teamsee = 'scout'; location.hash = '#/team' },
  schooldrop() { if (APPS.sure === 'canvas') return toSchool({ do: 'leave' }); APPS.sure = 'canvas'; changed() },
  aphost(e, d) { APPS.engine = d.v; changed() },
  apcat(e, d) { APPS.cat = d.v; changed() }, apagain() { loadApps(true); changed() },
  async progadd(e, d) { await post('addprogram', { id: d.id }).catch(x => toast(x.message)); follow() },
  async progdrop(e, d) { if (APPS.sure !== d.id) { APPS.sure = d.id; return changed() } APPS.sure = ''; await post('dropprogram', { id: d.id }).catch(x => toast(x.message)); follow() },
  async appadd(e, d) { const { id, v } = d; if (await doing(id + v, 'addapp', d.u ? { engine: v, name: d.n, url: d.u } : { engine: v, app: id }, 'Connected. New tasks can use it')) { for (const e of v ? [v] : HOSTS) APPS.sign.add(id + e); changed() } },
  /** The switch: on for every agent here, or off for every one that ANTOPIA can switch off. */
  async appflip(e, d) {
    const c = APPS.d.catalog.find(a => a.id === d.id), l = APPS.d.on.filter(x => x.own && (c ? x.app === c.id : x.name.toLowerCase().replace(/[_-]+/g, ' ') === d.id))
    if (c?.program) { await post(c.ready ? 'dropprogram' : 'addprogram', { id: d.id }).catch(x => toast(x.message, true)); return follow() }
    if (!l.some(x => x.state === 'on')) { if (c?.page) { open('https://claude.ai/customize/connectors', '_blank', 'noreferrer'); return changed() } return APPACT.appadd(e, { id: d.id, v: '' }) }
    for (const x of l) await doing(d.id, 'dropapp', { engine: x.engine, name: x.name }, 'Disconnected')
  },
  appown: () => doing('own', 'addapp', { engine: APPS.engine, name: APPS.name, url: APPS.url }, 'Added. New tasks can use it'),
  async appsign(e, d) { const { id, v } = d; if (await doing(id + v, 'signapp', { engine: v, name: d.n }, 'Signed in')) { APPS.sign.add(id + v); changed() } },
  appdrop(e, d) {
    const k = d.id + d.v, off = APPS.d.on.some(x => x.engine === d.v && x.name === d.n && x.asking)
    if (!off && APPS.sure !== k) { APPS.sure = k; return changed() }
    APPS.sure = ''; APPS.sign.delete(k); return doing(k, 'dropapp', { engine: d.v, name: d.n }, off ? 'Sign-in called off' : 'Disconnected')
  },
}
export const APPIN = { apname: v => { APPS.name = v.trim(); changed() }, apurl: v => { v = v.trim(); const el = document.getElementById('apurl'); if (el && /^https?:\/\//.test(v)) el.value = v.replace(/^https?:\/\//, ''); APPS.url = v && HTTP + v.replace(/^https?:\/\//, ''); changed() } }

// Back from the window you signed in at: look again by itself.
addEventListener('focus', () => {
  if (APPS.d?.on.some(x => x.asking)) loadApps(true)
})

/** The way to the tools from under the message box, with the marks of those already there. */
export const reach = () => { const l = [...new Set((APPS.d?.on || []).filter(x => x.state === 'on').map(x => x.app).filter(known))], show = (l.length ? l : ['gmail', 'slack', 'notion']).slice(0, 4); return h`<a class="hba" href="#/tools"><span>${l.length ? 'Apps' : 'Connect apps'}</span><i>${show.map(id => h`<span data-k="${id}">${brand(id, id)}</span>`)}</i></a>` }
