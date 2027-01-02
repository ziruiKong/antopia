// ANTOPIA on a phone: what waits for you, who works on what, a conversation, a new task. The agents stay on the computer.
import { T, again, forget, onTunnel, pair } from './tunnel.js'
import { livePage } from './live.js'
import { h, patch, icon, md, now, post, since, dur, clock, many, lean, toast } from './core.js'
import { LOGOS, ONE, S, all, queue, onChange, connect, changed, openTask, agent, usable, wants, facts, why, STATE } from './store.js'
import { ant } from './ant.js'
import { at as busy, using } from './now.js'
import { art, arts } from './arts.js'
import { press, release } from './hold.js'
import { wordmark } from './logo.js'
import { looks, past, chat, more, sheet, pics, took, clear, ACT1, HOLD1, FORM1, spent, search, pinned, listen1 } from './extra.js'

const app = document.getElementById('app')
let wire, view, disconnect, installPrompt, wireFailed
const standalone = matchMedia('(display-mode: standalone)')
const iphone = /iPhone|iPad|iPod/.test(navigator.userAgent) || navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1
const theme = matchMedia('(prefers-color-scheme: dark)')
function setTheme() {
  document.documentElement.dataset.theme = theme.matches ? 'dark' : 'light'
  document.querySelector('meta[name=theme-color]').content = theme.matches ? '#111113' : '#f4f4f1'
}
setTheme()
theme.addEventListener('change', setTheme)
standalone.addEventListener('change', changed)
addEventListener('beforeinstallprompt', event => {
  if (iphone || localStorage.getItem('antopia-install-dismissed')) return
  installPrompt = event
  changed()
})
addEventListener('appinstalled', dismissInstall)
function dismissInstall() {
  localStorage.setItem('antopia-install-dismissed', '1')
  installPrompt = null
  changed()
}
const U = { picks: {}, open: {}, sheet: null, busy: '', menu: '' }
listen1({ U, go: (...a) => go(...a), api: (...a) => api(...a), tile: t => tile(t), mark: i => mark(i), row: t => row(t), bar: (...a) => bar(...a), step: (...a) => step(...a), fit: (...a) => fit(...a) })
const route = () => {
  const [page, encoded = ''] = location.hash.replace(/^#\/?/, '').split('/', 2)
  try { return [page, decodeURIComponent(encoded)] }
  catch { return [page, ''] }
}
const real = () => all().filter(t => t.state !== 'discarded')
const mark = id => LOGOS.includes(id) ? h`<img src="logos/${id}.svg" class="${ONE.includes(id) ? 'one' : ''}" alt="">` : h`${ant(agent(id).name)}`
const tile = t => h`<span class="ph-tile">${mark(t.plays || t.engine)}</span>`
const proj = p => p.split(/[\\/]/).filter(Boolean).at(-1)
const seenAt = {}
const auto = s => s.replace(/\s+/g, ' ').trim()

// ---- one thing that waits for you
const step = (x, w, cls = '', o = '') => h`<button class="ph-button ${cls}" data-do="${x}" ${o}>${w}</button>`
function ask(x, inside) {
  const { t, p } = x, k = x.key; seenAt[k] ||= now()
  const head = (say, sub) => h`<a class="ph-request-head" href="#t/${encodeURIComponent(t.id)}">${tile(t)}<div><b>${say}</b>${sub ? h`<small>${sub}</small>` : ''}</div><i>${since(x.at)}</i></a>`
  const own = hint => h`<form class="ph-own" data-form="own" data-key="${k}"><input id="own${k}" data-k="own${k}" placeholder="${hint}" aria-label="${hint}" enterkeyhint="send" autocomplete="off"><button aria-label="Send">${icon('up2')}</button></form>`
  let body
  if (x.kind === 'permission') {
    const r = p.risk, hard = r.level === 'high', show = String(p.tool === 'Permission' ? p.input.description : p.input.command ?? p.input.file_path ?? p.input.url ?? p.input.plan ?? p.input.query ?? JSON.stringify(p.input, null, 1)), f = facts(r)
    body = h`${head(`${t.call} ${wants(p.tool, r)}`, p.tool !== 'Permission' && p.input.description || t.title)}
      <pre class="ph-cmd ${U.open[k] ? 'all' : ''}" data-do="more" data-id="${k}">${show}</pre>
      ${f.l.length ? h`<ul class="ph-facts">${f.l.map(([c, w]) => h`<li class="${c}">${w}</li>`)}</ul>` : ''}${why(r) ? h`<p class="ph-note">${why(r)}</p>` : ''}${p.grave ? h`<p class="ph-note">Hands off is on, but ${p.grave}, so this one is yours.</p>` : ''}
      <div class="ph-two">${step('deny', 'Deny', '', h`data-key="${k}"`)}${hard ? h`<button class="ph-button go hold" data-hold="allow" data-key="${k}">Hold to allow</button>` : step('allow', 'Allow', 'go', h`data-key="${k}"`)}</div>${own('Or say what it should do instead')}`
  } else if (x.kind === 'question') {
    const qs = p.input.questions || [], simple = qs.length === 1 && !qs[0].multiSelect, got = U.picks[p.id] || {}
    body = h`${head(qs[0]?.question || 'A question', `${t.call} asks you`)}${qs.map((q, i) => h`${i ? h`<b class="ph-question">${q.question}</b>` : ''}<div class="ph-opts">${(q.options || []).map(o => h`<button data-do="pick" data-key="${k}" data-q="${i}" data-v="${o.label}" aria-pressed="${(got[i] || []).includes(o.label)}"><b>${o.label}</b>${o.description ? h`<small>${o.description}</small>` : ''}</button>`)}</div>`)}
      ${own(simple ? 'Or answer in your own words' : 'Anything to add')}${simple ? '' : step('answer', 'Answer', 'go wide', h`data-key="${k}"`)}`
  } else if (x.kind === 'show') body = h`${head(`${t.call} shows you a sample`, p.input?.text)}<div class="ph-two">${step('no', 'Not like this', '', h`data-key="${k}"`)}${step('allow', 'Good, go on', 'go', h`data-key="${k}"`)}</div>${own('Or say what to change')}`
  else if (x.kind === 'parts') body = h`${head(`${t.call} would like help`, p.input?.text)}<div class="ph-two">${step('no', 'Do it alone', '', h`data-key="${k}"`)}${step('allow', many((p.input.parts || []).length, 'part'), 'go', h`data-key="${k}" aria-label="Share it out"`)}</div>`
  else if (x.kind === 'failed') body = h`${inside ? '' : head(t.title, `${t.call} could not go on`)}${t.error && inside ? h`<pre class="ph-cmd">${t.error}</pre>` : ''}<div class="ph-two">${inside ? step('handto', 'Hand over', '', h`data-id="${t.id}"`) : h`<a class="ph-button" href="#t/${encodeURIComponent(t.id)}">See why</a>`}${step('retry', 'Try again', 'go', h`data-id="${t.id}"`)}</div>`
  return h`<section class="ph-request" data-k="${k}">${body}</section>`
}

// ---- the first page
const WORD = { merged: 'Merged', review: 'Ready', failed: 'Failed', stopped: 'Stopped', queued: 'Waits its turn' }
function row(t) {
  const b = t.state === 'running' ? busy(t) : null
  return h`<a class="ph-r" data-k="${t.id}" href="#t/${encodeURIComponent(t.id)}">${tile(t)}<div><b>${t.title}</b><small class="${b ? 'on' : ''}">${b ? h`<i class="ph-pulse"></i>${b.say}${b.what ? h` <span>${b.what}</span>` : ''}` : `${t.call} · ${(t.undone ? 'Merge undone' : WORD[t.state]) || STATE[t.state] || t.state}`}</small></div><i>${b && b.t0 ? since(b.t0) : since(t.last || t.created, 'ago')}</i></a>`
}
function home() {
  const wait1 = queue(), q = wait1.filter(x => x.kind !== 'review'), ready = wait1.filter(x => x.kind === 'review').map(x => x.t), on = real().filter(t => t.state === 'running' || t.state === 'queued'), kept = real().filter(t => pinned().includes(t.id) && !wait1.some(x => x.t === t && x.kind !== 'review')), rest = real().filter(t => !on.includes(t) && !kept.includes(t) && !wait1.some(x => x.t === t)).sort((a, b) => (b.last || 0) - (a.last || 0))
  const line = q.length ? `${q.length} for you` : on.length ? `${on.length} working` : ready.length ? `${ready.length} ready` : 'All done'
  return h`<div class="ph-page" data-k="home"><header class="ph-top"><div><span class="ph-word">${wordmark}</span>${computer()}</div><h1>${line}</h1></header>
    ${q.map(x => ask(x))}
    ${kept.length ? h`<h2>Pinned</h2><div class="ph-list">${kept.map(row)}</div>` : ''}
    ${on.length ? h`<h2>Working</h2><div class="ph-list">${on.map(row)}</div>` : ''}
    ${ready.length ? h`<h2>Ready</h2><div class="ph-list">${ready.slice(0, U.open.ready ? 200 : 6).map(row)}</div>${ready.length > 6 && !U.open.ready ? step('more', `${ready.length - 6} more`, 'wide', h`data-id="ready"`) : ''}` : ''}
    ${rest.length ? h`<h2>Earlier</h2><div class="ph-list">${rest.slice(0, U.open.rest ? 200 : 8).map(row)}</div>${rest.length > 8 && !U.open.rest ? step('more', `${rest.length - 8} more`, 'wide', h`data-id="rest"`) : ''}` : ''}
    ${real().length ? '' : h`<a class="ph-button go wide" href="#new">Give the first task</a>`}${installHint()}</div>`
}

// ---- one conversation
const PIC = /\.(png|jpe?g|gif|webp|avif|bmp|svg)$/i, PAGE = /\.html?$/i
const api = (n, t, p) => wire.link(`/api/${n}?id=${encodeURIComponent(t.id)}&path=${encodeURIComponent(p)}`)
function files(t) {
  const l = t.changed.filter(f => f.status !== 'deleted'), pics = l.filter(f => PIC.test(f.path)), rest = l.filter(f => !PIC.test(f.path))
  if (!l.length) return ''
  return h`<div class="ph-files" data-k="files">${pics.length ? h`<div class="ph-pics ${pics.length > 3 ? 'n' : ''}">${pics.slice(0, 12).map(f => h`<button data-do="see" data-id="${t.id}" data-path="${f.path}" data-k="${f.path}" aria-label="${proj(f.path)}"><img src="${api('picture', t, f.path)}" alt="" loading="lazy"></button>`)}</div>` : ''}
    ${rest.slice(0, U.open['f' + t.id] ? 200 : 6).map(f => { const w = h`<span>${proj(f.path)}</span><i class="num"><b>+${f.add}</b>${f.del ? h` <em>−${f.del}</em>` : ''}</i>`; return h`<button class="ph-file" data-do="${PAGE.test(f.path) ? 'see' : 'diff'}" data-id="${t.id}" data-path="${f.path}">${w}${icon('right')}</button>` })}
    ${rest.length > 6 && !U.open['f' + t.id] ? h`<button class="ph-file" data-do="more" data-id="f${t.id}"><span>${rest.length - 6} more</span></button>` : ''}</div>`
}
function steps(l, last) {
  const k = 'st' + l[0].id, t1 = l.at(-1).t1 || now(), n = Math.min(l.length, 40)
  return h`<div class="ph-st" data-k="${k}"><button data-do="more" data-id="${k}" aria-expanded="${!!U.open[k]}"><span class="ph-dots" aria-hidden="true">${l.slice(-n).map(s => h`<i class="${s.ok === false ? 'bad' : s.t1 ? '' : 'on'}"></i>`)}</span><small>${many(l.length, 'step')} · ${dur(t1 - l[0].t0)}</small></button>
    ${U.open[k] ? h`<ol>${l.map(s => { const [a, b] = using(s.name, s.label, s.why); return h`<li class="${s.ok === false ? 'bad' : ''}">${a}${b ? h` <span>${String(b).slice(0, 90)}</span>` : ''}</li>` })}</ol>` : ''}</div>`
}
function talk(t) {
  const f = S.full[t.id]
  if (!f) return h`<p class="ph-note">Opening…</p>`
  const out = [], mine = (k, w) => h`<div class="ph-me" data-k="${k}">${w}</div>`
  let l = []
  const end = () => { if (l.length) out.push(steps(l)); l = [] }
  if (!f.spans.some(s => s.kind === 'user')) out.push(mine('first', t.prompt))
  for (const s of f.spans) {
    if ((s.lane || 'main') !== 'main') continue
    if (s.kind === 'tool') { l.push(s); continue }
    if (s.kind === 'user') { end(); out.push(mine(s.id, s.text)); continue }
    if (s.kind === 'model' && s.text?.trim()) { end(); const [say, notes] = looks(s.text, t.id); if (say) out.push(h`<div class="ph-say prose md" data-k="${s.id}">${md(say, { untrusted: true })}</div>`); if (notes) out.push(notes) }
  }
  end()
  return h`${out.slice(-60)}`
}
function one(id) {
  const t = Object.hasOwn(S.tasks, id) && S.tasks[id]
  if (!t) return h`<div class="ph-page" data-k="gone"><header class="ph-bar"><a href="#" aria-label="Back">${icon('back')}</a><div><b>That task is gone</b></div></header></div>`
  const b = t.state === 'running' ? busy(t) : null, q = queue().filter(x => x.t === t && x.kind !== 'review'), ready = t.state === 'review'
  return h`<div class="ph-page ph-t" data-k="t${id}"><header class="ph-bar"><a href="#" aria-label="Back">${icon('back')}</a>${tile(t)}<div><b>${t.title}</b><small>${t.call} · ${agent(t.engine).name}</small></div><button class="ph-ic" data-do="menu" data-id="${id}" aria-label="More">${icon('more')}</button></header>
    <div class="ph-talk">${talk(t)}${b ? h`<p class="ph-now"><i class="ph-pulse"></i>${b.say}${b.what ? h` <span>${b.what}</span>` : ''}${b.t0 ? since(b.t0) : ''}</p>` : ''}${t.unread?.length && t.state === 'running' ? step('cut', 'Read it now', 'wide', h`data-id="${id}"`) : ''}${files(t)}${q.map(x => ask(x, true))}
    ${ready && t.changed.length ? h`<button class="ph-button go wide hold" data-hold="merge" data-id="${id}">Hold to merge</button>` : t.state === 'merged' && t.changed.length ? h`<p class="ph-done">${t.undone ? 'Merge undone' : h`${icon('check')}Merged<button data-do="undo" data-id="${id}">Undo</button>`}</p>` : ''}</div>
    ${bar('say', id, `Message ${t.call}`)}</div>`
}
const bar = (what, id, hint) => h`<form class="ph-say1" data-form="${what}" data-id="${id}">${pics(what + id)}<textarea id="tx${what}${id}" data-k="tx${what}${id}" rows="1" placeholder="${hint}" aria-label="${hint}"></textarea><button aria-label="Send" ${U.busy === what ? 'disabled' : ''}>${icon('up2')}</button></form>`

// ---- a new task, and the room
const repos = () => [...new Set([...all().filter(t => t.engine !== 'demo').sort((a, b) => b.created - a.created).map(t => t.repo), ...(S.settings.repos || [])])]
function fresh() {
  const l = S.agents.filter(usable), who = l.some(a => a.id === U.who) ? U.who : l.some(a => a.id === localStorage.engine) ? localStorage.engine : l[0]?.id, rs = repos(); U.who = who; U.repo = rs.includes(U.repo) ? U.repo : rs[0]
  return h`<div class="ph-page ph-new" data-k="new"><header class="ph-top"><h1>New task</h1></header>
    <form class="ph-box" data-form="new">${pics('new', true)}<textarea id="ntext" data-k="ntext" rows="5" placeholder="What should ${agent(who).name} do?" aria-label="The task"></textarea>
      <div class="ph-who" role="radiogroup" aria-label="Who does it">${l.map(a => h`<button type="button" role="radio" data-do="who" data-id="${a.id}" aria-checked="${a.id === who}">${mark(a.id)}<span>${a.name}</span></button>`)}</div>
      <footer><label>${icon('folder')}<select data-pick="repo" aria-label="Project">${rs.map(r => h`<option value="${r}" ${r === U.repo ? 'selected' : ''}>${proj(r)}</option>`)}</select></label><button class="ph-send" aria-label="Start" ${U.busy || !rs.length || !l.length ? 'disabled' : ''}>${icon('up2')}</button></footer></form></div>`
}
const DID = { join: 'took on', done: 'finished', hand: 'took over' }
function room() {
  const rs = repos(), repo = U.room = rs.includes(U.room) ? U.room : S.room.at(-1)?.repo || rs[0], l = S.room.filter(e => e.repo === repo).filter((e, i, a) => !(DID[e.kind] && a[i - 1]?.kind === e.kind && a[i - 1].from === e.from && a[i - 1].title === e.title)).slice(-80), type = S.typing?.[repo] || []
  return h`<div class="ph-page ph-t" data-k="room"><header class="ph-bar flat"><label>${icon('chat')}<select data-pick="room" aria-label="Project">${rs.map(r => h`<option value="${r}" ${r === repo ? 'selected' : ''}>${proj(r)}</option>`)}</select>${icon('down')}</label></header>
    <div class="ph-talk">${l.length ? '' : h`<p class="ph-note">Nobody has said anything here yet.</p>`}${l.map(e => {
      if (e.kind === 'you' || !e.engine) return h`<div class="ph-me" data-k="${e.id}">${e.text}</div>`
      if (e.kind === 'join' || e.kind === 'hand') return h`<p class="ph-did" data-k="${e.id}"><b>${e.from}</b> ${DID[e.kind]} ${e.title || auto(e.text).slice(0, 80)}</p>`
      return h`<div class="ph-line" data-k="${e.id}">${tile({ call: e.from, engine: e.engine })}<div><small><b>${e.from}</b> ${clock(e.t)}</small><div class="prose md">${e.to && !e.text.trim().startsWith('@' + e.to) ? h`<b class="ph-to">@${e.to}</b> ` : ''}${md(e.text, { untrusted: true })}</div>${e.signs?.length ? h`<span class="ph-signs">${many(e.signs.length, 'reaction')}</span>` : ''}</div></div>` })}
      ${type.length ? h`<p class="ph-now"><i class="ph-pulse"></i>${type.map(x => x.call || x.from || x).join(', ')}</p>` : ''}</div>${bar('room', '', 'Message everyone')}</div>`
}
const delay = () => Number.isFinite(T.ms) ? `${T.ms} ms` : '—'
function connection(state) {
  const headline = { none: 'Pair your phone', away: 'Computer away', joining: 'Connecting' }[state]
  return h`<section class="ph-scan" data-k="connection"><span class="ph-word">${wordmark}</span>${art('reach', state === 'none' ? '' : state)}<h1>${headline}</h1>
    <p role="status">${state === 'none' ? T.why || (standalone.matches || navigator.standalone ? 'Point the camera at the code in Settings › Phone, hold the link, and copy it.' : 'Scan the code in Settings › Phone on your computer.') : state === 'away' ? T.why || 'Your computer is out of reach.' : T.name}</p>
    ${state === 'away' ? step('again', 'Reconnect') : state === 'none' && (standalone.matches || navigator.standalone) ? step('paste', 'Paste the link') : ''}${state === 'none' ? installHint() : ''}</section>`
}
const places = [['', 'Tasks', 'tasks'], ['past', 'Past', 'clock'], ['new', 'New', 'plus'], ['room', 'Room', 'chat'], ['live', 'Live', 'screen1']]
const nav = at => h`<nav class="ph-nav" aria-label="Pages">${places.map(([key, label, art]) => h`<a href="#${key}" class="${key === 'new' ? 'mid' : ''}" aria-label="${label}" ${at === key ? h`aria-current="page"` : ''}>${icon(art)}${key === 'new' ? '' : h`<span>${label}</span>`}</a>`)}</nav>`
function computer() {
  return h`<button type="button" class="ph-computer" data-do="computer" aria-label="Computer connection" aria-expanded="${!!U.computer}">${icon('screen1')}<span>${T.name}</span><small>${delay()}</small></button>`
}
function computerSheet() {
  return h`<div class="ph-scrim" data-do="closeComputer"><section class="ph-glass" role="dialog" aria-modal="true" aria-labelledby="computer-name">
    <header><div><h2 id="computer-name">${T.name}</h2><small>${delay()}</small></div><button class="ph-ic" data-do="closeComputer" aria-label="Close">${icon('x')}</button></header>
    ${step('again', 'Reconnect')}<button class="ph-button hold" data-hold="forget">Forget this computer</button><small class="ph-hold-note">Press and hold</small>
  </section></div>`
}
function installHint() {
  if (localStorage.getItem('antopia-install-dismissed') || standalone.matches || navigator.standalone || !iphone && !installPrompt) return ''
  return h`<aside class="ph-install" aria-label="Install ANTOPIA">${iphone
    ? h`<span>Share → Add to Home Screen</span>`
    : h`<button data-do="install">Add to Home Screen</button>`}
    <button class="ph-ic" data-do="dismissInstall" aria-label="Dismiss install hint">${icon('x')}</button></aside>`
}

let was = '', connectionState = ''
function draw() {
  const state = wireFailed ? 'away' : T.state
  const available = wire && (state === 'ready' || state === 'lost')
  const stale = state === 'lost' || S.lost
  const [at, id] = route(), key = at + '/' + (id || '')
  const onLive = available && !stale && at === 'live'
  if (view && !onLive) { view.dispose(); view = null }
  if (!available) {
    patch(app, h`${connection(state === 'ready' || state === 'lost' ? 'joining' : state)}`)
    arts(); was = ''; return
  }
  const low = document.querySelector('.ph-talk'), stick = !low || low.scrollHeight - low.scrollTop - low.clientHeight < 90
  if (at === 't' && !stale && S.ready && !Object.hasOwn(S.full, id) && Object.hasOwn(S.tasks, id) && U.asked !== id) {
    U.asked = id; openTask(id, false).finally(() => { U.asked = '' })
  }
  patch(app, h`<main class="ph-main ${stale ? 'is-stale' : ''}" data-k="${key}" ${stale || U.computer || U.menu ? 'inert' : ''}>${onLive ? h`<div class="live-root" data-own></div>`
    : at === 'live' ? h`<section class="live-gate"><div class="live-title"><h1>Live control</h1></div></section>`
    : !S.ready ? h`<section class="ph-await" role="status">Connecting</section>`
    : at === 't' ? one(id) : at === 'past' ? past() : at === 'p' ? chat(id) : at === 'new' ? fresh() : at === 'room' ? room() : home()}</main>
    ${U.sheet?.diff && !stale ? sheet() : U.sheet && !stale ? h`<div class="ph-sheet" data-k="sheet"><header><b>${proj(U.sheet.path)}</b><button class="ph-ic" data-do="shut" aria-label="Close">${icon('x')}</button></header>${PAGE.test(U.sheet.path) ? h`<iframe sandbox src="${U.sheet.url}" title="${proj(U.sheet.path)}"></iframe>` : h`<div><img src="${U.sheet.url}" alt="${proj(U.sheet.path)}"></div>`}</div>` : ''}
    ${stale ? h`<p class="ph-lost" role="status">Reconnecting</p>` : ''}
    ${at !== 't' && at !== 'p' ? nav(at) : ''}${U.computer ? computerSheet() : U.menu && at === 't' ? more(id) : ''}`)
  if (onLive) {
    if (view) view.refresh()
    else view = livePage(app.querySelector('.live-root'))
  }
  const el = document.querySelector('.ph-talk')
  if (el && (stick || was !== key)) { el.scrollTop = el.scrollHeight; if (was !== key) setTimeout(() => { el.scrollTop = el.scrollHeight }, 350) }
  if (was !== key) {
    const main = app.querySelector('.ph-main')
    if (!el) main.scrollTop = 0
    if (was) main.animate([
      { transform: `translateX(${at ? 18 : -18}px)`, opacity: .7 },
      { transform: 'translateX(0)', opacity: 1 },
    ], { duration: matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 200, easing: 'ease-out' })
    const draft = main.querySelector('#ntext')
    if (draft) draft.value = localStorage.draft || ''
    was = key
  }
}

function tunnelChanged() {
  if (!wire || connectionState === T.state) return
  connectionState = T.state
  disconnect?.()
  disconnect = undefined
  if (T.state === 'ready' || T.state === 'lost' && !S.ready) disconnect = connect({ phone: true })
  changed()
}

// ---- what you do
const find = k => queue().find(x => x.key === k)
const go = async (name, body) => { if (U.busy || T.state !== 'ready' || S.lost) return null; U.busy = name; try { return await post(name, body) } catch (e) { toast(e.message, true); return null } finally { U.busy = ''; changed() } }
const say = (k, allow, more = {}) => { const x = find(k); return x?.p && now() - seenAt[k] > .5 ? go('decide', { task: x.t.id, req: x.p.id, allow, meta: { shown: seenAt[k] }, ...more }) : null }
function answer(k, extra) {
  const x = find(k), qs = x?.p?.input.questions || [], got = U.picks[x?.p?.id] || {}, answers = {}
  for (const [i, q] of qs.entries()) { const a = [...(got[i] || [])]; if (extra && i === qs.length - 1) a.push(extra); if (!a.length) return toast('Answer every question first', true); answers[q.question] = a.join(', ') }
  return say(k, true, { answers })
}
const fit = async (r, w) => { r = await r; if (r && r.ok === false) toast(r.message || r.error || w, true) }
const DO = {
  more: d => { U.open[d.id] = !U.open[d.id]; changed() }, shut: () => history.back(), paste: async () => { try { if (!await pair(await navigator.clipboard.readText())) toast('That is not the code’s link', true) } catch { toast('The link could not be read', true) } }, again: () => { U.computer = false; again(); draw() },
  computer: () => {
    U.computer = !U.computer
    draw()
    if (U.computer) app.querySelector('.ph-glass [aria-label=Close]').focus()
  },
  closeComputer: () => { U.computer = false; draw(); app.querySelector('.ph-computer')?.focus() },
  dismissInstall,
  async install() { const prompt = installPrompt; dismissInstall(); await prompt?.prompt() },
  allow: d => say(d.key, true, find(d.key)?.kind === 'parts' ? { answers: { always: false, who: {}, skip: [] } } : {}), no: d => say(d.key, false), deny: d => say(d.key, false),
  pick(d) { const x = find(d.key); if (!x) return; const q = x.p.input.questions, m = q[d.q].multiSelect, p = U.picks[x.p.id] ||= {}, l = p[d.q] || []; p[d.q] = l.includes(d.v) ? l.filter(v => v !== d.v) : m ? [...l, d.v] : [d.v]; changed(); if (q.length === 1 && !m && p[d.q].length) answer(d.key) },
  answer: d => answer(d.key, document.getElementById('own' + d.key)?.value.trim()),
  who: d => { U.who = localStorage.engine = d.id; changed() }, undo: d => fit(go('undo', { task: d.id }), 'This can’t be undone without a clash. Look at it on the computer'), cut: d => go('cut', { task: d.id }),
  see: d => { U.sheet = { path: d.path, url: api(PAGE.test(d.path) ? 'page' : 'picture', S.tasks[d.id], d.path) }; history.pushState({ sheet: 1 }, ''); changed() },
}
const HELD = { forget: () => {
  U.computer = false; U.sheet = null
  S.ready = false; S.lost = false; S.tasks = {}; S.full = {}
  forget(); location.hash = ''; draw()
}, allow: d => say(d.key, true), merge: d => fit(go('merge', { task: d.id }), 'It clashes with newer work. Look at it on the computer'), stop: d => go('stop', { task: d.id }) }
const FORM = {
  async own(d, el) { const w = el.value.trim(), x = find(d.key); if (!w || !x) return; el.value = ''; if (!await (x.kind === 'question' ? answer(d.key, w) : say(d.key, false, { message: w }))) el.value ||= w },
  async say(d, el) { const w = el.value.trim(), t = S.tasks[d.id]; if (!w || !t) return; el.value = ''; size(el); if (await go('send', { task: d.id, files: took('say' + d.id), text: w, back: ['review', 'merged', 'failed', 'stopped'].includes(t.state) })) clear('say' + d.id); else { el.value ||= w; size(el) } },
  async room(d, el) { const w = el.value.trim(); if (!w) return; el.value = ''; size(el); if (await go('chat', { repo: U.room, text: w, files: took('room') })) clear('room'); else { el.value ||= w; size(el) } },
  async new(d, el) { const w = el.value.trim(); if (!w) return el.focus(); const r = await go('launch', { repo: U.repo, text: w, engine: U.who, files: took('new') }); if (r) { clear('new'); el.value = ''; delete localStorage.draft; location.hash = 't/' + encodeURIComponent(r.ids[0]) } },
}
const size = el => { if (el.id === 'ntext') return; el.style.height = 'auto'; el.style.height = Math.min(140, el.scrollHeight) + 'px' }
document.addEventListener('click', e => { const b = e.target.closest('[data-do]'); if (b?.classList.contains('ph-scrim') && e.target !== b) return; if (b && !b.disabled) (DO[b.dataset.do] || ACT1[b.dataset.do])?.(b.dataset) })
document.addEventListener('submit', e => { e.preventDefault(); const f = e.target; (FORM[f.dataset.form] || FORM1[f.dataset.form])?.(f.dataset, f.querySelector('textarea,input:not([type=file])')) })
document.addEventListener('change', e => { const p = e.target.dataset.pick; if (p) { U[p] = e.target.value; changed() } })
document.addEventListener('input', e => { if (e.target.nodeName === 'TEXTAREA' && !e.target.classList.contains('live-input')) size(e.target); if (e.target.id === 'ntext') localStorage.draft = e.target.value; if (e.target.id === 'psearch') search(e.target.value) })
document.addEventListener('pointerdown', e => { const b = e.target.closest('[data-hold]'); if (b && e.button === 0) {
  press(b, () => { if (!b.isConnected) return; navigator.vibrate?.(12); { spent(); (HELD[b.dataset.hold] || HOLD1[b.dataset.hold])(b.dataset) } })
} })
for (const k of ['pointerup', 'pointercancel']) document.addEventListener(k, release)
document.addEventListener('contextmenu', e => { if (e.target.closest('[data-hold]')) e.preventDefault() })
addEventListener('popstate', () => { if (U.sheet) { U.sheet = null; changed() } })
addEventListener('hashchange', () => { U.computer = false; U.menu = ''; draw() })
addEventListener('keydown', event => {
  if (event.key === 'Escape' && U.computer) DO.closeComputer()
  else if (event.key === 'Escape' && U.menu) ACT1.menu({})
  if ((event.key === ' ' || event.key === 'Enter') && event.target.matches?.('[data-hold=forget]') && !event.repeat) {
    event.preventDefault()
    const button = event.target
    press(button, () => { if (button.isConnected && U.computer) HELD.forget() })
  }
})
addEventListener('keyup', event => { if (event.key === ' ' || event.key === 'Enter') release() })
document.addEventListener('visibilitychange', () => { if (document.hidden) view?.hidden() })
addEventListener('pagehide', () => view?.hidden())
setInterval(() => { for (const el of document.querySelectorAll('[data-since]')) { const s = now() - el.dataset.since, w = el.dataset.style === 'ago' ? s < 60 ? 'now' : dur(s).replace(/ \d+[sm]$/, '') : dur(s); if (el.textContent !== w) el.textContent = w } }, 1000)

onChange(draw)
draw()
onTunnel(tunnelChanged)
import('./wire.js').then(module => { wire = module; tunnelChanged(); draw() }).catch(() => { wireFailed = true; draw() })
if ('serviceWorker' in navigator) {
  const workers = navigator.serviceWorker
  const cleanCache = () => workers.controller?.postMessage('phone-cache-ready')
  workers.addEventListener('controllerchange', cleanCache)
  workers.register('./sw.js').then(cleanCache).catch(() => {})
}
