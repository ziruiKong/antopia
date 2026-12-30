// Integrations: tools an agent can use while it works. A connection is written into the platform's own settings, by the platform's own command.
import { get, h, icon, many, post, toast } from './core.js'
import { agent, changed, mark, usable } from './store.js'
import { brand } from './brands.js'

export const APPS = { d: null, busy: false, at: 0, q: '', cat: '', doing: '', mine: false, name: '', url: '', engine: 'claude' }
export function loadApps(again) {
  if (APPS.busy || APPS.d && !again) return
  APPS.busy = true
  get('apps' + (again ? '?now=1' : '')).then(d => { APPS.d = d }).catch(e => { APPS.d ||= { catalog: [], on: [], bad: e.message } }).finally(() => { APPS.busy = false; changed() })
}
const HOSTS = ['claude', 'codex'], TINT = { claude: '#d97757', codex: '#4a7ff0' }, on = (id, e) => APPS.d.on.filter(x => x.app === id && (!e || x.engine === e))
function mine() {
  return h`<form class="app5" data-k="mine"><label>Name<input type="text" id="apname" data-in="apname" value="${APPS.name}" placeholder="my-tool" autocomplete="off" spellcheck="false"></label><label class="grow">Address<input type="text" id="apurl" data-in="apurl" value="${APPS.url}" placeholder="https://example.com/mcp" autocomplete="off" spellcheck="false"></label><div class="glide seg" role="group" aria-label="For">${HOSTS.map(e => h`<button type="button" data-act="aphost" data-v="${e}" aria-pressed="${APPS.engine === e}">${mark(e)}${agent(e).name}</button>`)}</div><button type="button" class="btn go" data-act="appown" ${APPS.name && /^https:\/\/\S+\.\S+/.test(APPS.url) && !APPS.doing ? '' : 'disabled'}>Add</button></form>`
}
/** Nine points: all lit when the tool answers, a hollow square when it does not. */
const lamp = ok => h`<svg class="ig5 ${ok ? '' : 'no'}" viewBox="0 0 12 12" aria-hidden="true">${[...Array(9)].map((_, i) => h`<circle cx="${2 + i % 3 * 4}" cy="${2 + Math.floor(i / 3) * 4}" r="1.5"/>`)}</svg>`
function cell(id, e, l) {
  const x = l[0], key = (id || x?.name || '') + e, off = x?.own ? h`<button class="tool" data-act="appdrop" data-id="${id || x.name}" data-v="${e}" data-n="${x.name}" aria-label="Remove from ${agent(e).name}" title="Remove from ${agent(e).name}">${icon('trash')}</button>` : ''
  const acc = id && APPS.d.catalog.find(a => a.id === id)?.page
  if (acc && (!x || x.state !== 'on') && !APPS.doing) return h`<span class="ig4" data-k="${e}"><a class="btn" href="${e === 'claude' ? 'https://claude.ai/customize/connectors' : 'https://chatgpt.com/apps'}" target="_blank" rel="noreferrer" title="Connected in your ${e === 'claude' ? 'Claude' : 'ChatGPT'} account; it then works in ${agent(e).name} too">${x ? 'Sign in' : 'Connect'}${icon('out')}</a></span>`
  return h`<span class="ig4" data-k="${e}">${APPS.doing === key ? h`<span class="on mute"><i class="spin"></i>${x ? 'Removing' : 'Connecting'}</span>` : !x ? id ? h`<button class="btn" data-act="appadd" data-id="${id}" data-v="${e}" aria-label="Connect to ${agent(e).name}">Connect</button>` : '' : x.state === 'signin' ? h`<button class="btn go" data-act="appsign" data-v="${e}" data-n="${x.name}">Sign in</button>${off}` : h`<span class="on ${x.state === 'on' ? '' : 'mute'}">${lamp(x.state === 'on')}${x.state === 'on' ? 'Connected' : 'No answer'}</span>${off}`}</span>`
}
/** Who can use what, as a board of wires: platforms at the left, the tools they reach at the right, points in between. */
function wires(tools) {
  const W = 1000, gap = Math.max(44, 250 / Math.max(tools.length, 1)), H = Math.max(190, tools.length * gap), Y = i => (i + .5) * H / tools.length, hosts = HOSTS.map((e, i) => [e, (i + 1) * H / (HOSTS.length + 1)])
  const dots = (y0, y1, ok, c) => { const n = 58; return [...Array(n)].map((_, i) => { const t = i / (n - 1), s = t * t * (3 - 2 * t); return h`<circle class="${ok ? 'p' : 'q'}" cx="${(196 + t * 520).toFixed(1)}" cy="${(y0 + (y1 - y0) * s).toFixed(1)}" r="${ok ? 2.4 : 1.6}"/>` }) }
  return h`<svg class="igw" viewBox="0 0 ${W} ${H}" role="img" aria-label="Which platform can use which tool">${hosts.flatMap(([e, y]) => tools.map((t, i) => { const x = t.by[e]; return x ? h`<g data-k="${e + t.key}" style="--c:${TINT[e]}">${dots(y, Y(i), x.state === 'on')}${x.state === 'on' ? h`<circle class="r" r="4.5" style="offset-path:path('M196,${y}C456,${y} 456,${Y(i)} 716,${Y(i)}');animation-delay:${-i * .7}s"/>` : ''}</g>` : '' }))}
    ${hosts.map(([e, y]) => h`<g data-k="${e}"><foreignObject x="0" y="${y - 15}" width="30" height="30"><span class="pf5">${mark(e)}</span></foreignObject><text x="42" y="${y - 1}">${agent(e).name}</text><text class="m" x="42" y="${y + 16}">${many(tools.filter(t => t.by[e]?.state === 'on').length, 'tool')}</text></g>`)}
    ${tools.map((t, i) => h`<g data-k="${t.key}"><foreignObject x="730" y="${Y(i) - 15}" width="30" height="30">${brand(t.app || t.key, t.name)}</foreignObject><text x="772" y="${Y(i) + 5}">${t.name.length > 26 ? t.name.slice(0, 25) + '…' : t.name}</text></g>`)}</svg>`
}
export function apps() {
  loadApps()
  const d = APPS.d, stat = (w, v, s = '') => h`<div><dt>${w}</dt><dd class="num">${v}</dd>${s ? h`<span>${s}</span>` : ''}</div>`
  const head = h`<header class="bar1"><h1 class="sr">Integrations</h1><label class="bq">${icon('search')}<input type="text" id="apq" data-in="apq" placeholder="Search tools" autocomplete="off" aria-label="Search tools" value="${APPS.q}"></label><div class="glide seg" role="group" aria-label="Which">${[['', 'All'], ['on', 'Connected'], ['free', 'No account']].map(([v, w]) => h`<button data-act="apcat" data-v="${v}" aria-pressed="${APPS.cat === v}">${w}</button>`)}</div><span class="push row" style="gap:6px"><button class="tool" data-act="apagain" aria-label="Check again" title="Check again">${APPS.busy ? h`<i class="spin"></i>` : icon('undo')}</button><button class="btn" data-act="appmine" aria-expanded="${APPS.mine}">${icon('plus')}Add your own</button></span></header>`
  if (!d) return h`<div class="page wide">${head}<p class="mute" role="status">Asking Claude Code and Codex what they can use…</p></div>`
  if (!d.catalog.length) return h`<div class="page wide">${head}<div class="calm"><b>This works with the agents on your computer</b>${d.bad || ''}</div></div>`
  const at = new Map(), nice = n => { const w = n.replace(/^claude\.ai /, '').replace(/^plugin:[^:]+:/, '').replace(/[_-]+/g, ' '); return w[0].toUpperCase() + w.slice(1) }
  for (const x of d.on) { const c = d.catalog.find(a => a.id === x.app), k = x.app || nice(x.name).toLowerCase(), t = at.get(k) || { key: k, app: x.app, name: c?.name || nice(x.name), by: {} }; if (!t.by[x.engine] || x.state === 'on') t.by[x.engine] = x; at.set(k, t) }
  const have = [...at.values()].sort((a, b) => Object.values(b.by).some(x => x.state === 'on') - Object.values(a.by).some(x => x.state === 'on') || a.name.localeCompare(b.name)), live = have.filter(t => Object.values(t.by).some(x => x.state === 'on')), wait = have.filter(t => Object.values(t.by).some(x => x.state === 'signin'))
  const q = APPS.q.trim().toLowerCase(), hit = a => (!q || `${a.name} ${a.group || ''} ${a.text || ''}`.toLowerCase().includes(q)) && (APPS.cat !== 'on' || at.has(a.id || a.key)) && (APPS.cat !== 'free' || a.free)
  const groups = [...new Set(d.catalog.map(a => a.group))].map(g => [g, d.catalog.filter(a => a.group === g && hit(a))]).filter(x => x[1].length), more = have.filter(t => !t.app && hit(t))
  const line = (a, l) => h`<div class="ig3" data-k="${a.key || a.id}">${brand(a.app || a.id || a.key, a.name)}<span class="nm"><b class="cut">${a.name}</b><small class="cut" title="${a.text || ''}">${a.text || (Object.values(a.by)[0].url ? new URL(Object.values(a.by)[0].url).host : 'A program on this computer')}</small></span>${l}</div>`
  const top = g => h`<div class="ig3 hd"><b>${g}</b>${HOSTS.map(e => h`<span>${mark(e)}${agent(e).name}</span>`)}</div>`
  // two columns of about the same length, in reading order
  const boxes = [...groups.map(([g, l]) => [l.length, h`<section class="ga1" data-k="${g}">${top(g)}${l.map(a => line(a, HOSTS.map(e => cell(a.id, e, on(a.id, e)))))}</section>`]), ...(more.length ? [[more.length, h`<section class="ga1" data-k="more">${top('Set up elsewhere')}${more.map(t => line(t, HOSTS.map(e => t.by[e] ? cell('', e, [t.by[e]]) : h`<span class="ig4"></span>`)))}</section>`]] : [])]
  const cols = [[], []], len = [0, 0]
  for (const [n, x] of boxes) { const i = len[0] <= len[1] ? 0 : 1; cols[i].push(x); len[i] += n + 1 }
  return h`<div class="page wide">${head}${APPS.mine ? mine() : ''}
    ${q || APPS.cat ? '' : h`<section class="ga1" data-k="top"><dl class="ga2 ig1">${stat('Connected', live.length)}${stat('Waiting for a sign-in', wait.length, wait.map(t => t.name).slice(0, 2).join(', '))}${HOSTS.map(e => stat(agent(e).name, live.filter(t => t.by[e]?.state === 'on').length, usable(agent(e)) ? 'tools it can use' : 'not signed in'))}</dl>${have.length ? h`<div class="ig2"><h2>Who can use what</h2>${wires(have.slice(0, 12))}</div>` : ''}</section>`}
    <div class="ig0">${cols.map((c, i) => h`<div data-k="c${i}">${c}</div>`)}</div>
    ${groups.length || more.length ? '' : h`<div class="calm"><b>${APPS.cat === 'on' ? 'Nothing connected yet' : 'No tool matches'}</b></div>`}</div>`
}
async function doing(key, name, b, good) {
  if (APPS.doing) return
  APPS.doing = key; changed()
  try { const x = await post(name, b); toast(x?.window ? `Finish signing in in the window that opened, then check again` : good) } catch (e) { toast(e.message, true) }
  APPS.doing = ''; loadApps(true)
}
export const APPACT = {
  appmine() { APPS.mine = !APPS.mine; changed() }, aphost(e, d) { APPS.engine = d.v; changed() },
  apcat(e, d) { APPS.cat = d.v; changed() }, apagain() { loadApps(true); changed() },
  appadd: (e, d) => doing(d.id + d.v, 'addapp', { engine: d.v, app: d.id }, 'Connected. New tasks can use it'),
  appown: () => doing('own', 'addapp', { engine: APPS.engine, name: APPS.name, url: APPS.url }, 'Added. New tasks can use it'),
  appsign: (e, d) => doing('sign', 'signapp', { engine: d.v, name: d.n }, 'Signed in'),
  appdrop: (e, d) => doing(d.id + d.v, 'dropapp', { engine: d.v, name: d.n }, 'Removed'),
}
export const APPIN = { apq: v => { APPS.q = v; changed() }, apname: v => { APPS.name = v.trim(); changed() }, apurl: v => { APPS.url = v.trim(); changed() } }
