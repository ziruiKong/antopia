// Issue trackers on the GitHub page, with a project chosen here for each outside issue.
import { ago, get, h, icon, md, post, toast } from './core.js?v=d3e30099f3'
import { S, all, changed, mark, sign, taps, usable } from './store.js?v=7a4e8536ff'
import { botsNow } from './bots.js?v=ef6f660408'
import { projects } from './start.js?v=16f55e1c10'

const NAMES = { github: 'GitHub', linear: 'Linear', jira: 'Jira' }
const KEYS = { linear: 'https://linear.app/settings/account/security', jira: 'https://id.atlassian.com/manage-profile/security/api-tokens' }
const sources = Object.keys(KEYS)
const lists = {}
const working = new Set()
const closing = new Set()
const list = s => lists[s] ||= { picks: new Set(), q: '', open: '', bucket: '', repo: '', who: '' }
const path = s => '#/github/issues' + (s === 'github' ? '' : '/' + s)
export const trackerSource = s => S.trackers && sources.includes(s) ? s : ''

function connected(d) {
  for (const s of sources) if (S.trackers?.[s] !== d[s]) delete lists[s]
  S.trackers = d
  changed()
}
taps.add(m => { if (m.type === 'trackers' && S.trackers) connected(m.trackers) })

export const trackerSwitch = s => S.trackers ? h`<nav class="trk-switch" aria-label="Issue source">${Object.entries(NAMES).map(([k, name]) => h`<a data-k="${k}" href="${path(k)}" ${s === k ? 'aria-current="page"' : ''}>${name}</a>`)}</nav>` : ''

async function read(s, fresh = false) {
  const box = list(s)
  if (box.loading) return
  box.loading = true
  box.bad = ''
  changed()
  try {
    const d = await get('issues?source=' + s + (fresh ? '&now=1' : ''))
    box.rows = d.issues
    const keys = new Set(box.rows.map(i => i.key))
    for (const key of box.picks) if (!keys.has(key)) box.picks.delete(key)
  } catch (e) { box.bad = e.message }
  finally { box.loading = false; changed() }
}

function connectForm(s) {
  const busy = working.has(s)
  return h`<div class="trk-center" data-k="connect-${s}"><form class="trk-form" data-trk-connect="${s}" method="post" autocomplete="off">
    ${s === 'jira' ? h`<input name="site" type="text" placeholder="your-team.atlassian.net" aria-label="Jira site" required maxlength="300" spellcheck="false">
      <input name="email" type="email" placeholder="Email" aria-label="Email" required maxlength="254">` : ''}
    <input name="token" type="password" placeholder="${s === 'linear' ? 'API key' : 'API token'}" aria-label="${s === 'linear' ? 'API key' : 'API token'}" required maxlength="2048" autocomplete="new-password">
    <button class="trk-action" type="submit" ${busy ? 'disabled' : ''}>${busy ? 'Connecting…' : 'Connect'}</button>
    <a class="trk-link" href="${KEYS[s]}" target="_blank" rel="noreferrer">${s === 'linear' ? 'Get a key' : 'Get a token'}${icon('out')}</a>
  </form><p class="trk-error" role="status">${list(s).error}</p></div>`
}

const ready = () => [...botsNow(), ...S.agents].filter(usable)
const agentOf = (box, a) => a.find(x => x.id === (box.who || localStorage.who)) || a[0]
function repoOf(box, ps) {
  const current = box.rows?.find(i => i.bucket === box.bucket) || box.rows?.[0]
  const saved = current && S.settings.tracker_projects?.[current.bucket]
  return [box.repo, saved, S.scope].find(p => p && ps.some(([r]) => r === p)) || ps[0]?.[0] || ''
}

function issueRow(s, i, t, box, canStart) {
  const open = box.open === i.key, at = Date.parse(i.t) / 1000
  return h`<div class="hbi" data-k="${i.key}"><div class="hbr">
    <label class="hbc"><input type="checkbox" data-act="trackertick" data-source="${s}" data-key="${i.key}" ${box.picks.has(i.key) ? 'checked' : ''} aria-label="Choose ${i.key}"></label>
    <button class="hbn trk-row" data-act="trackerread" data-source="${s}" data-key="${i.key}" aria-expanded="${open}">
      <span class="trk-key">${i.key}</span><span class="trk-title"><b>${i.title}</b><span class="trk-meta">${[i.assignee || i.by, ...i.labels, Number.isFinite(at) ? ago(at) : ''].filter(Boolean).join(' · ')}</span></span>
    </button>
    ${t ? h`<a class="trk-action" href="#/task/${t.id}/talk">${sign(t)}<span class="cut">${t.call}</span></a>` : h`<button class="trk-action" data-act="trackerstart" data-source="${s}" data-key="${i.key}" ${canStart ? '' : 'disabled'}>${icon('play')}Start</button>`}
  </div>
  ${open ? h`<div class="hbb trk-detail">
    ${i.by || i.team ? h`<p class="trk-meta">${[i.by, i.team].filter(Boolean).join(' · ')}</p>` : ''}
    <div class="md">${i.body ? md(i.body, { untrusted: true }) : 'No description.'}</div>
    ${i.says.map((c, n) => h`<div data-k="${c.id || 'comment-' + n}"><p class="trk-meta">${c.by || 'Someone'} added</p><div class="md">${md(c.text, { untrusted: true })}</div></div>`)}
    ${i.url ? h`<a class="trk-link" href="${i.url}" target="_blank" rel="noreferrer">Open in ${NAMES[s]}${icon('out')}</a>` : ''}
  </div>` : ''}</div>`
}

export function trackerPage(s, tabs) {
  const box = list(s), on = S.trackers[s]
  if (on && !box.rows && !box.bad && !box.loading) read(s)
  const ps = projects(), repo = repoOf(box, ps), crew = ready(), who = agentOf(box, crew)
  const canStart = !box.starting && !box.loading && !!repo && !!who
  const words = box.q.trim().toLowerCase().split(/\s+/)
  const rows = box.rows?.filter(i => words.every(w => [i.key, i.title, i.by, i.assignee, i.team, ...i.labels].join(' ').toLowerCase().includes(w)))
  const tasks = new Map(all().filter(t => t.issue?.source === s && t.state !== 'discarded').map(t => [t.issue.url || t.issue.id, t]))
  return h`<div class="page wide hb0 trk-page" data-k="issues-${s}"><header class="trk-head">${tabs}${trackerSwitch(s)}</header>
    ${on ? h`<div class="trk-tools">
      ${ps.length ? h`<label class="trk-select">${icon('folder')}<select data-k="${box.bucket || box.rows?.[0]?.bucket}" data-trk-repo="${s}" aria-label="Project">${ps.map(([p, n]) => h`<option value="${p}" data-k="${p}" ${p === repo ? 'selected' : ''}>${n}</option>`)}</select></label>` : h`<a class="trk-link" href="#/github">Open a project</a>`}
      ${who ? h`<label class="trk-select">${mark(who.id)}<select data-trk-who="${s}" aria-label="Agent or bot">${crew.map(a => h`<option value="${a.id}" data-k="${a.id}" ${a.id === who.id ? 'selected' : ''}>${a.name}</option>`)}</select></label>` : h`<a class="trk-link" href="#/agents">Connect an agent</a>`}
      <label class="trk-search">${icon('search')}<input type="search" data-trk-search="${s}" aria-label="Search issues" placeholder="Search" value="${box.q}"></label>
      <button class="trk-action" data-act="trackerrefresh" data-source="${s}" aria-label="Refresh" title="Refresh" ${box.loading ? 'disabled' : ''}>${icon('again1')}</button>
      ${box.picks.size ? h`<button class="trk-action" data-act="trackerstart" data-source="${s}" ${canStart ? '' : 'disabled'}>${icon('play')}Start ${box.picks.size}</button>` : ''}
    </div>
    ${box.bad ? h`<p class="trk-error" role="status">${box.bad}</p>` : ''}
    ${box.loading && !box.rows ? h`<p class="trk-status" role="status">Loading issues…</p>` : ''}
    ${rows?.length ? h`<div class="hbl">${rows.map(i => issueRow(s, i, tasks.get(i.url || i.id), box, canStart))}</div>` : rows && !box.bad ? h`<p class="trk-status">${box.q ? 'No matching issues' : 'No open issues'}</p>` : ''}` : connectForm(s)}
  </div>`
}

export function trackerConnections(row) {
  return sources.filter(s => S.trackers?.[s]).map(s => row(NAMES[s] + ' issues', 'issue tracker', h`<button class="btn" data-act="trackerdisconnect" data-source="${s}" ${working.has(s) ? 'disabled' : ''}>Disconnect</button>`))
}

export function trackerIssue(t) {
  const i = t.issue, s = i.source || 'github', github = s === 'github', name = NAMES[s]
  const title = (github ? '#' + (i.key ?? i.n) : i.key) + ' ' + i.title
  return h`${i.url ? h`<a class="sb-row" href="${i.url}" target="_blank" rel="noreferrer" title="${i.title}">${icon(github ? 'github' : 'out')}<span class="cut">${title}</span>${github ? h`<span class="sb-end">${icon('out')}</span>` : ''}</a>` : h`<p class="sb-row"><span class="cut">${title}</span></p>`}
    ${i.closed ? h`<p class="sb-row sb-quiet">${icon('check')}${github ? 'Closed on GitHub' : 'Done in ' + name}</p>` : t.state === 'merged' && (github || !t.undone && S.trackers?.[s]) ? h`<button class="sb-row" data-act="${github ? 'hubclose' : 'trackerclose'}" data-id="${t.id}" ${closing.has(t.id) ? 'disabled' : ''}>${icon('check')}<span class="cut">${github ? 'Close it on GitHub' : 'Mark it done in ' + name}</span></button>` :
      t.state === 'merged' && !t.undone && S.trackers && name ? h`<a class="sb-row" href="${path(s)}">Connect ${name}</a>` : ''}`
}

async function changeConnection(s, body) {
  if (working.has(s)) return
  working.add(s)
  list(s).error = ''
  changed()
  try {
    const d = await post('trackers', { source: s, ...body })
    connected({ ...S.trackers, [s]: d[s] })
  } catch (e) {
    if (body.do === 'connect') list(s).error = e.message
    else toast(e.message, true)
  } finally { working.delete(s); changed() }
}

function chooseGroup(box, key) {
  const bucket = box.rows?.find(i => i.key === key)?.bucket
  if (bucket && !box.picks.size) box.bucket = bucket
}

export const TRACKERACT = {
  trackerrefresh(e, d) { read(d.source, true) },
  trackerread(e, d) {
    const box = list(d.source)
    chooseGroup(box, d.key)
    box.open = box.open === d.key ? '' : d.key
    changed()
  },
  trackertick(e, d) {
    const box = list(d.source)
    if (e.target.checked && box.picks.size >= 12) {
      e.target.checked = false
      return toast('Choose up to twelve issues', true)
    }
    if (e.target.checked) { chooseGroup(box, d.key); box.picks.add(d.key) }
    else box.picks.delete(d.key)
    changed()
  },
  async trackerstart(e, d) {
    const s = d.source, box = list(s), repo = repoOf(box, projects()), a = agentOf(box, ready())
    if (!repo || !a || box.starting) return
    const issues = d.key ? [d.key] : [...box.picks]
    box.starting = true
    const at = location.hash
    changed()
    try {
      const r = await post('trackers', { do: 'start', source: s, repo, issues, ...(a.bot ? { bot: a.bot } : { engine: a.id }) })
      for (const key of issues) box.picks.delete(key)
      box.repo = ''
      if (r.ids.length === 1 && location.hash === at) location.hash = '#/task/' + r.ids[0] + '/talk'
    } catch (x) { toast(x.message, true) }
    finally { box.starting = false; changed() }
  },
  trackerdisconnect(e, d) { changeConnection(d.source, { do: 'disconnect' }) },
  async trackerclose(e, d) {
    if (closing.has(d.id)) return
    closing.add(d.id)
    changed()
    try {
      const name = NAMES[S.tasks[d.id]?.issue?.source]
      await post('trackers', { do: 'close', task: d.id })
      toast('Marked done in ' + name)
    } catch (x) { toast(x.message, true) }
    finally { closing.delete(d.id); changed() }
  },
}

document.addEventListener('submit', e => {
  const s = e.target.dataset.trkConnect
  if (!s) return
  e.preventDefault()
  const f = new FormData(e.target)
  changeConnection(s, { do: 'connect', site: f.get('site'), email: f.get('email'), token: f.get('token') })
})
document.addEventListener('change', e => {
  const { trkRepo, trkWho } = e.target.dataset
  if (trkRepo) { list(trkRepo).repo = e.target.value; changed() }
  if (trkWho) { list(trkWho).who = e.target.value; changed() }
})
document.addEventListener('input', e => {
  const s = e.target.dataset.trkSearch
  if (s) { list(s).q = e.target.value; changed() }
})
