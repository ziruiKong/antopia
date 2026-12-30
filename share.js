// Working on one project with other people: who is here, what their agents are on, and what goes out.
// What comes from others is shown as text; nothing here runs because of it.
import { ago, h, icon, many, now, plainly, post, toast } from './core.js'
import { S, all, changed, face, mark, plat } from './store.js'

import { doing } from './home.js'
import { people } from './team.js'
import { projects } from './start.js'
import { sigil } from './sigil.js'

export const V = { on: false, busy: '', offer: {}, name: null, rm: null, facts: null, copied: false }
const LIVE = ['running', 'waiting']
export const far = repo => S.far?.[repo]
export const others = repo => far(repo)?.people || []
const HUE = ['#c2570c', '#2f5fd0', '#0b7f6c', '#8a3fc2', '#b3265e', '#5b6b1f', '#1f7a9c']
const hue = id => HUE[[...String(id)].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7) % HUE.length]
const letters = n => { const w = n.trim().split(/\s+/); return (w.length > 1 ? w[0][0] + w.at(-1)[0] : [...n].slice(0, 2).join('')).toUpperCase() }
/** Here while their page is open, away soon after. */
const here = p => now() - p.at < (far(p.repo)?.every || 90) * 2 + 20
export const avatar = (name, id, state = '') => h`<span class="av1" style="--c:${hue(id)}" title="${name}">${letters(name || '?')}${state ? h`<i class="${state}"></i>` : ''}</span>`
const stateOf = p => { const l = p.tasks.filter(t => LIVE.includes(t.state)); return !here(p) ? 'off' : l.some(t => t.state === 'waiting') ? 'ask' : 'on' }
const line = p => { const l = p.tasks.filter(t => LIVE.includes(t.state)), r = p.tasks.filter(t => t.state === 'review').length
  return !here(p) ? `Last here ${ago(p.at)}` : l.length === 1 ? `${l[0].call} is on ${l[0].title}` : l.length ? `${l.length} agents at work` : r ? `Reviewing ${many(r, 'change')}` : 'No agent at work' }

/** Files that one of yours and one of theirs both change, before either is merged. */
export function clashes(repo) {
  const mine = all().filter(t => t.repo === repo && [...LIVE, 'review'].includes(t.state)), out = []
  for (const p of others(repo)) for (const o of p.tasks) if ([...LIVE, 'review'].includes(o.state)) for (const t of mine) { const f = t.changed.map(x => x.path).filter(x => o.files.includes(x)); if (f.length) out.push({ p, o, t, f }) }
  return out
}
export const clash = t => { const c = clashes(t.repo).find(c => c.t.id === t.id); return c ? h`<p class="dst clash1" data-k="clash">${icon('warn')}<b>${c.o.call}</b><span class="cut">of ${c.p.name} edits ${c.f[0].split('/').at(-1)} too</span></p>` : '' }

const HERE1 = [...LIVE, 'review', 'stopped']
const mineAt = repo => all().filter(t => t.repo === repo && HERE1.includes(t.state)).sort((a, b) => HERE1.indexOf(a.state) - HERE1.indexOf(b.state))
/** Agents are square, people round, so nobody has to ask which is which. */
const faces = (repo, l, ps, n = 4) => { const all_ = [...ps.map(p => avatar(p.name, p.id)), ...l.map(t => h`<span class="av1 sq" title="${t.call}">${plat(t).mark}</span>`)]; return h`<span class="avs">${avatar(S.settings.me?.name || 'You', S.settings.me?.id || 'me')}${all_.slice(0, n)}${all_.length > n ? h`<span class="av1 more">+${all_.length - n}</span>` : ''}</span>` }
/** Everyone on this project, people and agents, on one button. Sharing with others starts here too. */
export function together(repo) {
  if (!repo) return ''
  const f = far(repo), on = S.settings.shared?.includes(repo), ps = others(repo).map(p => ({ ...p, repo })), l = mineAt(repo)
  return h`<span class="anchor sh1" data-k="share"><button class="btn mem1" data-act="shopen" data-repo="${repo}" aria-expanded="${V.on}" title="Who works on this">${faces(repo, l, ps, 3)}${on ? '' : 'Share'}${f?.err ? h`<i class="dot failed"></i>` : ''}</button>
    ${V.on ? h`<div class="shr glass" role="dialog" aria-label="Who works on this">${V.out && !on ? outside(repo) : members(repo, on, l, ps, f)}</div>` : ''}</span>`
}
const top = (repo, right) => { const l = projects(); return h`<header><button class="tool" data-act="shback" aria-label="Back" title="Back">${icon('back')}</button>${sigil(repo, l.map(([p]) => p), 20)}<b class="cut">${l.find(([p]) => p === repo)?.[1]}</b><span class="push">${right}</span></header>` }

/** No place for it yet: make one from here, in one step. */
function publishing(repo, o) {
  const l = projects(), busy = V.busy === 'pub', own = V.own || o.gh === 'missing', sec = o.secret?.[0]
  const pic = h`<div class="pb1 ${busy ? 'go' : V.sent ? 'ok' : ''}" aria-hidden="true"><span>${sigil(repo, l.map(([p]) => p), 26)}</span><svg viewBox="0 0 120 24" width="120" height="24"><path d="M2 12H118"/><path class="m" d="M2 12H118"/></svg><span>${icon('github')}</span></div>`
  const body = o.gh === 'offline' && !V.own ? h`<b class="pb2">GitHub can't be reached</b><button class="btn" data-act="shlook" data-repo="${repo}">Try again</button>`
    : o.gh === 'out' && !V.own ? h`<b class="pb2">Sign in to GitHub</b><button class="btn go" data-act="ghlogin" data-repo="${repo}">${icon('github')}Sign in</button>${V.wait ? h`<p class="mute pb3"><i class="spin"></i>Finish in the window that opened</p>` : ''}`
    : own ? h`<b class="pb2">Connect a repository</b>${o.gh === 'missing' ? h`<a class="btn" href="https://github.com/new" target="_blank" rel="noopener">${icon('github')}Create one on GitHub${icon('out')}</a>` : ''}<input type="text" id="shurl" data-in="shurl" class="mono" value="${V.url || ''}" placeholder="https://github.com/you/project.git" aria-label="Address of the repository" autocomplete="off" spellcheck="false"><button class="btn go" data-act="attach" data-repo="${repo}" ${busy || sec || !V.url?.trim() ? 'disabled' : ''}>${busy ? h`<i class="spin"></i>Sending` : 'Connect and send'}</button>`
    : h`<b class="pb2">Publish to GitHub</b><label class="pb4"><span class="mute">${o.login} /</span><input type="text" id="shas" data-in="shas" value="${V.as ?? o.as}" maxlength="100" aria-label="Name of the repository" autocomplete="off" spellcheck="false"></label>
      <div class="glide seg pb5" role="group" aria-label="Who can see it"><button data-act="shpriv" data-v="1" aria-pressed="${!V.open}">${icon('lock')}Private</button><button data-act="shpriv" data-v="" aria-pressed="${!!V.open}">${icon('eye')}Public</button></div>
      <button class="btn go" data-act="publish" data-repo="${repo}" ${busy || sec ? 'disabled' : ''}>${busy ? h`<i class="spin"></i>Publishing` : h`${icon('github')}Publish ${many(o.files, 'file')}`}</button>`
  return h`<div class="sho pb0">${pic}${body}${sec ? h`<p class="pb3">${icon('warn')}<span><b>${sec}</b> may hold a password or key. Take it out of the project first.</span></p>` : ''}${o.gh !== 'missing' ? h`<button class="link small mute" data-act="shown">${V.own ? 'Make a new one instead' : 'Use a repository I have'}</button>` : ''}</div>`
}

function outside(repo) {
  const o = V.offer[repo]
  if (!o) return h`${top(repo, '')}<p class="mute shp">Looking at its remote…</p>`
  if (!o.remote) return publishing(repo, o)
  return h`${top(repo, h`<span class="mute small cut">${o.remote}</span>`)}
    <div class="sho"><label class="lab">Your name for the others<input type="text" id="shname" data-in="shname" maxlength="40" value="${V.name ?? o.name}" autocomplete="off"></label>
      <dl><div><dt>${icon('eye')}They see</dt><dd>Task titles, file names, team messages, your name</dd></div><div><dt>${icon('lock')}They don't</dt><dd>Prompts, accounts, code that is not pushed</dd></div></dl>
      <button class="btn go" data-act="shon" data-repo="${repo}" ${V.busy ? 'disabled' : ''}>${V.busy ? h`<i class="spin"></i>Connecting` : 'Share with everyone who can push'}</button></div>`
}
const at1 = t => t.state === 'waiting' ? h`<span class="you">Needs your answer</span>` : t.state === 'review' ? 'Done, for you to review' : t.state === 'stopped' ? 'Paused' : t.doing ? plainly(doing(t.doing).split('\n')[0]).replace(/[`*]/g, '') : 'Starting'
function members(repo, on, l, ps, f) {
  const me = S.settings.me || {}, bad = clashes(repo), asks = l.filter(t => ['waiting', 'review'].includes(t.state)).length, room = !!document.getElementById('roommsg')
  const next = all().filter(t => t.repo === repo && t.state === 'queued'), free = room ? people(repo).filter(p => p.a) : [], ids = projects(), name = ids.find(([p]) => p === repo)?.[1]
  const row = (k, pic, a, b, right = '', href = '') => h`${href ? h`<a class="shw" data-k="${k}" href="${href}">${pic}<span><b class="cut">${a}</b><small class="cut">${b}</small></span>${right}</a>` : h`<div class="shw" data-k="${k}">${pic}<span><b class="cut">${a}</b><small class="cut">${b}</small></span>${right}</div>`}`
  const agent1 = (t, k, href, line_) => row(k, h`<span class="shm">${face({ call: t.call, engine: t.engine, plays: t.plays }, true)}</span>`, t.call, line_, '', href)
  const remote = f?.remote?.split('/').slice(-2).join('/')
  return h`<header><b class="cut">${name}</b><span class="push">${faces(repo, l, ps, 4)}</span></header>
    <div class="shl">${row('me', avatar(me.name || 'You', me.id || 'me', 'on'), me.name ? h`${me.name} <span class="mute">you</span>` : 'You', asks ? `${many(asks, 'thing')} to look at` : 'Nothing waits for you')}
      ${l.slice(0, 12).map(t => agent1(t, t.id, `#/task/${t.id}`, at1(t)))}
      ${ps.map(p => h`${row(p.id, avatar(p.name, p.id, stateOf(p)), p.name, line(p))}${p.tasks.filter(t => LIVE.includes(t.state)).slice(0, 4).map(t => agent1(t, p.id + t.id, '', t.state === 'waiting' ? `Waits for ${p.name.split(' ')[0]}` : t.title))}`)}
      ${next.slice(0, 4).map(t => agent1(t, t.id, `#/task/${t.id}`, `Next: ${t.title}`))}
      ${row('repo', h`<span class="av1 sq">${sigil(repo, ids.map(([p]) => p), 19)}</span>`, on ? remote || 'Remote' : name, f?.err ? h`<span class="bad">${f.err}</span>` : on ? `Repository, ${many(ps.length + 1, 'person', 'people')}, branch ${f?.branch || ''}` : 'Project, on this computer only', on && f && !f.err ? f.ahead ? h`<button class="btn small" data-act="shsend" data-repo="${repo}" ${V.busy ? 'disabled' : ''}>${V.busy === 'send' ? h`<i class="spin"></i>` : icon('send')}${f.ahead > 0 ? `Send ${many(f.ahead, 'commit')}` : 'Send branch'}</button>` : h`<span class="mute small">${f.behind ? `${f.behind} behind` : 'Up to date'}</span>` : '')}</div>
    ${bad.length ? h`<p class="shc">${icon('warn')}<span><b>${bad[0].f[0].split('/').at(-1)}</b> is being changed by ${bad[0].t.call} and by ${bad[0].o.call} of ${bad[0].p.name}</span></p>` : ''}
    ${free.length ? h`<div class="mem2"><span class="mute small">Bring in</span>${free.map(p => h`<button data-act="atname" data-v="${p.name}" title="${p.name}">${mark(p.a.id)}</button>`)}</div>` : ''}
    <footer>${on ? h`<button class="btn" data-act="shinvite" data-repo="${repo}">${icon(V.copied ? 'check' : 'copy')}${V.copied ? 'Copied' : 'Copy invite'}</button>${f?.web ? h`<a class="btn quiet" href="${f.web}" target="_blank" rel="noopener">Give access${icon('out')}</a>` : ''}<button class="btn quiet push" data-act="shoff" data-repo="${repo}">Stop sharing</button>` : h`<button class="btn mem3" data-act="shout" data-repo="${repo}">${icon('people')}Share with people</button>`}</footer>`
}

/** Other people's agents, under your own desks. */
export function elsewhere(repo) {
  const l = others(repo).flatMap(p => p.tasks.filter(t => [...LIVE, 'review'].includes(t.state)).map(t => ({ p, t })))
  return l.length ? h`<section class="els" data-k="els"><h2>On other computers</h2><div>${l.slice(0, 9).map(({ p, t }) => h`<div class="el1" data-k="${p.id + t.id}">${face({ call: t.call, engine: t.engine }, true)}<span><b class="cut">${t.call}</b><small class="cut">${t.title}</small></span>${avatar(p.name, p.id)}<footer class="mute small"><i class="dot ${t.state}"></i><span class="cut">${t.state === 'waiting' ? `Waits for ${p.name}` : t.state === 'review' ? 'Finished' : t.files.length ? `Edits ${t.files[0].split('/').at(-1)}` : 'Reading'}</span>${t.add || t.del ? h`<span class="pm push"><b>+${t.add}</b>${t.del ? h` <i>−${t.del}</i>` : ''}</span>` : ''}</footer></div>`)}</div></section>` : ''
}
/** What was said on other computers, to stand in line with your own room. */
export const farSaid = repo => others(repo).flatMap(p => p.said.map(e => ({ ...e, far: p, repo })))

// ---- taking a project out
export function removing() {
  if (!V.rm) return ''
  const l = projects(), name = l.find(([p]) => p === V.rm)?.[1], f = V.facts, demo = all().some(t => t.repo === V.rm && t.engine === 'demo')
  return h`<div class="scrim" data-act="rmshut"><div class="rm1 glass" role="alertdialog" aria-label="Remove ${name}"><header>${sigil(V.rm, l.map(([p]) => p), 34)}<h2 class="cut">Remove ${name}?</h2></header>
    ${f ? h`<ul><li>${icon('x')}${f.tasks ? `${many(f.tasks, 'task')} and what was said about ${f.tasks === 1 ? 'it' : 'them'}` : 'The entry in this list'}</li>${f.live ? h`<li class="you">${icon('stop')}${many(f.live, 'agent')} at work will be stopped</li>` : ''}
      ${demo ? h`<li>${icon('x')}The practice folder, which was made for this</li>` : h`<li class="keep">${icon('check')}The folder, its files and its Git history stay</li>${f.open.length ? h`<li class="keep">${icon('check')}Work you have not merged stays on ${f.open.length === 1 ? 'its branch' : `${f.open.length} branches`}</li>` : ''}`}</ul>` : h`<p class="mute">Looking…</p>`}
    <div class="row"><button class="btn" data-act="rmshut" data-v="1">Keep it</button><button class="btn danger2" data-act="rmgo" ${!f || V.busy ? 'disabled' : ''}>${V.busy === 'rm' ? h`<i class="spin"></i>Removing` : 'Remove'}</button></div></div></div>`
}

const ask = async (what, body, busy) => { V.busy = busy; changed(); try { return await post(what, body) } catch (e) { toast(e.message, true); return null } finally { V.busy = ''; changed() } }
const look = async repo => { V.offer[repo] = null; changed(); V.offer[repo] = await ask('offer', { repo }, '') || { remote: '', name: '' }; changed() }
let tick = 0
/** While you sign in elsewhere, look now and then, and go on by itself. */
function watch(repo) {
  clearInterval(tick); V.wait = true; changed()
  tick = setInterval(async () => {
    if (!V.on || !V.wait) { clearInterval(tick); V.wait = false; return }
    const o = await post('offer', { repo }).catch(() => null)
    if (o && o.gh !== 'out') { clearInterval(tick); V.wait = false; V.offer[repo] = o; changed() }
  }, 4000)
}
async function sent(repo, r) {
  if (!r) return
  V.sent = true; V.as = V.url = null; V.own = false; changed(); await new Promise(f => setTimeout(f, 900)); V.sent = false
  toast(`Published to ${r.remote}`); await look(repo)
}
export const SHARE = {
  shpriv(e, d) { V.open = !d.v; changed() },
  shown() { V.own = !V.own; changed() },
  async ghlogin(e, d) { if (await ask('ghlogin', {}, '') !== null) watch(d.repo) },
  async publish(e, d) { await sent(d.repo, await ask('publish', { repo: d.repo, as: (V.as ?? V.offer[d.repo].as).trim(), private: !V.open }, 'pub')) },
  async attach(e, d) { await sent(d.repo, await ask('attach', { repo: d.repo, url: V.url }, 'pub')) },
  shopen() { V.on = !V.on; V.out = false; changed() },
  shout(e, d) { V.out = true; V.name = V.as = null; V.own = V.open = V.wait = false; look(d.repo) },
  shback() { V.out = V.wait = false; changed() },
  shlook: (e, d) => look(d.repo),
  shon: (e, d) => ask('together', { repo: d.repo, on: true, name: V.name ?? V.offer[d.repo].name }, 'on'),
  async shoff(e, d) { if (await ask('together', { repo: d.repo, on: false }, 'off')) { V.on = false; toast('No longer shared') } },
  async shsend(e, d) { const r = await ask('sendcode', { repo: d.repo }, 'send'); if (r) r.ok ? toast('Sent') : toast(`${r.why}: ${r.files.join(', ')}. Nothing was changed. Merge the remote branch yourself, then send again.`, true) },
  async shinvite(e, d) {
    const o = V.offer[d.repo] || await post('offer', { repo: d.repo }), text = `Join me on ${far(d.repo)?.remote || o.remote}\n\n1. Accept the invitation to the repository.\n2. git clone ${o.clone}\n3. Open that folder in ANTOPIA and press Share.\n\nYou work with your own agents and your own accounts.`
    try { await navigator.clipboard.writeText(text) } catch { return toast('Your browser did not allow copying', true) }
    V.copied = true; changed(); setTimeout(() => { V.copied = false; changed() }, 1600)
  },
  async rmopen(e, d) { e?.preventDefault(); e?.stopPropagation(); V.rm = d.repo; V.facts = null; changed(); const f = await ask('leaving', { repo: d.repo }, ''); if (V.rm === d.repo) { V.facts = f; if (!f) V.rm = null } changed() },
  rmshut(e, d) { if (d.v || e.target.classList.contains('scrim')) { V.rm = null; changed() } },
  async rmgo() {
    const r = await ask('removeproject', { repo: V.rm }, 'rm')
    if (!r) return
    if (S.scope === V.rm || location.hash.includes(encodeURIComponent(V.rm))) location.hash = '#/'
    V.rm = null; toast(r.kept?.length ? `Removed. Kept ${many(r.kept.length, 'branch', 'branches')}: ${r.kept.join(', ')}` : 'Removed'); changed()
  },
}
