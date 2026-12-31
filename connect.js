// When an agent can't get somewhere, a card says what is missing and does as much of it as it may:
// a sign-in, a key, an MCP server, Git. The line between the two joins once it works.
import { h, icon, post, resetTime, toast } from './core.js?v=1fc1f17d13'
import { github } from './github.js?v=1fc1f17d13'
import { S, all, changed, mark, plat, taps, usable } from './store.js?v=1fc1f17d13'
import { tickd } from './core.js?v=1fc1f17d13'

const later = new Set(JSON.parse(localStorage.later || '[]')), key = x => (x.t?.repo || '') + '|' + x.need.kind + '|' + x.need.engine
export const C = { off: new Set(), own: null, state: '', why: '' }
/** Done here or in the browser, so there is no command to show. */
const quiet = n => n.kind === 'git-login' || n.kind === 'signin' && ['claude', 'codex'].includes(n.engine)
const ICON = { signin: 'lock', key: 'key', install: 'plug', mcp: 'plug', limit: 'clock', net: 'log' }
const asks = () => all().filter(t => t.need && !t.resume_at && !later.has(key({ t, need: t.need })))
/** The one on show: what you opened yourself, else the latest an agent ran into. */
const now1 = () => C.own ? { need: C.own } : asks().map(t => ({ t, need: t.need })).filter(x => !C.off.has(x.need.id)).sort((a, b) => b.need.t - a.need.t)[0]
export const missing = () => asks().length
taps.add(m => { if (m.type === 'need') { if (S.tasks[m.task]) S.tasks[m.task].need = m.need; C.state = C.why = ''; } })

function limitButtons(t, n, busy) {
  const other = S.agents.find(a => a.id !== n.engine && usable(a))
  return h`<div class="two1 limit1">
    ${n.until != null ? h`<button class="btn go" data-act="linkwhen" data-id="${t.id}" ${busy ? 'disabled' : ''}>Go on at ${resetTime(n.until)}</button>` : ''}
    ${other ? h`<button class="btn" data-act="linkhand" data-id="${t.id}" data-to="${other.id}" ${busy ? 'disabled' : ''}>Hand to ${other.name}</button>` : ''}
    <button class="btn quiet" data-act="linkskip">Not now</button>
  </div>`
}

export function connect() {
  const x = C.done || now1()
  if (!x) return ''
  const { t, need: n } = x, ok = C.state === 'ok', busy = C.state === 'busy', git = n.kind.startsWith('git')
  return h`<section class="link1 glass ${ok ? 'ok' : ''}" data-k="${n.id || n.engine + n.kind}" role="alertdialog" aria-label="${n.title}">
    <button class="btn quiet small x1" data-act="linkoff" aria-label="Later" title="Later">${icon('x')}</button>
    <div class="join" aria-hidden="true"><span class="end1">${t ? plat(t).mark : icon('colony')}</span><svg viewBox="0 0 120 26"><g class="pl"><path d="M-40 13H42"/><circle class="sp" r="2.2" cy="13"/><path class="pin" d="M51 9h6M51 17h6"/><path class="bd" d="M51 6h-4a7 7 0 0 0 0 14h4z"/></g><g class="so"><path d="M78 13H160"/><path class="bd" d="M69 6h4a7 7 0 0 1 0 14h-4z"/></g></svg><span class="end1">${ok ? tickd(true) : n.kind === 'signin' || n.kind === 'key' || n.kind === 'install' || n.kind === 'limit' || n.kind === 'net' ? mark(n.engine) : icon(git ? 'git' : ICON[n.kind] || 'plug')}</span></div>
    <h2>${ok ? 'Connected' : n.title}</h2>
    <p class="${C.why && !ok ? 'you shake' : 'mute'}" data-k="say${ok ? 'ok' : C.why ? C.n : ''}">${ok ? t ? `${t.call} goes on.` : 'Ready to work.' : C.why ? `${C.why}. ${n.step && n.kind !== 'key' && !quiet(n) ? 'Run the command, then check again.' : 'Finish it, then check again.'}` : n.why}</p>
    ${ok ? '' : t && n.kind === 'limit' ? limitButtons(t, n, busy) : h`${n.kind === 'git-name' ? h`<div class="gn1"><input type="text" id="gnname" maxlength="80" placeholder="Your name" aria-label="Your name" autocomplete="name"><input type="email" id="gnmail" maxlength="250" placeholder="you@example.com" aria-label="E-mail" autocomplete="email"></div>` : n.step && !quiet(n) ? h`<div class="cmd1"><pre>${n.step}</pre><button class="tool" data-act="linkcopy" aria-label="Copy" title="Copy">${icon(C.copied ? 'check' : 'copy')}</button></div>` : ''}
    <div class="two1"><button class="btn quiet" data-act="linkskip" title="${t ? `${t.call} goes on without it, and this stays closed` : 'Close'}">Not now</button>
      <button class="btn ${n.open || n.url ? '' : 'go'}" data-act="linkcheck" title="ANTOPIA only checks. It never sees your password or key." ${busy ? 'disabled' : ''}>${busy ? h`<i class="spin"></i>Checking` : 'Check again'}</button>
      ${n.open ? h`<button class="btn go" data-act="linkopen">${n.open === 'keys' ? 'Open settings' : n.kind === 'git-name' ? 'Save' : 'Sign in'}</button>` : n.url ? h`<a class="btn go" href="${n.url}" target="_blank" rel="noreferrer">${n.kind === 'install' ? 'How to install' : 'Open its page'}</a>` : ''}</div>`}</section>`
}
export const LINK = {
  linkwhen(e, d) { return limitAction('whenback', { task: d.id, on: true }) },
  linkhand(e, d) { return limitAction('handover', { task: d.id, engine: d.to, model: '', text: '' }) },
  async linkfor(e, d) { try { C.own = await post('need', { engine: d.id }); C.state = C.why = '' } catch (x) { toast(x.message, true) } changed() },
  linkshow() { C.off.clear(); C.state = C.why = ''; changed() },
  linkoff() { const x = now1(); if (C.own) C.own = null; else if (x) C.off.add(x.need.id); C.done = null; C.state = C.why = ''; changed() },
  async linkcopy() { try { await navigator.clipboard.writeText(now1().need.step) } catch { return toast('Your browser did not allow copying', true) } C.copied = true; changed(); setTimeout(() => { C.copied = false; changed() }, 1400) },
  async linkopen() {
    const { t, need: n } = now1()
    if (n.kind === 'git-login') return github(LINK.linkcheck)
    try {
      if (n.kind === 'git-name') { await post('gitname', { name: document.getElementById('gnname').value, email: document.getElementById('gnmail').value }); return LINK.linkcheck() }
      const r = await post('openstep', t ? { task: t.id } : { engine: n.engine })
      if (r?.at === 'browser') toast('Sign in on the page your browser opened')
    } catch (x) { toast(x.message, true) }
  },
async linkskip() {
    const x = now1(); if (!x || C.own) return LINK.linkoff()
    later.add(key(x)); localStorage.later = JSON.stringify([...later].slice(-60)); C.state = C.why = ''; changed()
    try { for (const t of all().filter(t => t.need && !t.resume_at && later.has(key({ t, need: t.need })))) await post('unneed', { task: t.id }) } catch (e) { toast(e.message, true) }
  },
  async linkcheck() {
    const x = now1(); C.state = 'busy'; changed()
    try {
      let r
      if (x.t) r = await post('connected', { task: x.t.id })
      else { S.agents = await post('agents'); r = { ok: S.agents.some(a => a.id === x.need.engine && ['ready', 'installed'].includes(a.state)), why: 'It is not connected yet' } }
      if (r.ok) { C.done = x; C.own = null; C.state = 'ok'; C.why = ''; setTimeout(() => { if (C.done === x) { C.done = null; C.state = ''; changed() } }, 2600) } else { C.state = ''; C.why = r.why; C.n = (C.n || 0) + 1 }
    } catch (e) { C.state = ''; toast(e.message, true) }
    changed()
  },
}

async function limitAction(action, body) {
  C.state = 'busy'; changed()
  try { await post(action, body) } catch (e) { toast(e.message, true) }
  C.state = ''; changed()
}
