// SSH machines in Settings and where a task is written or read.
import { get, h, icon, post, toast } from './core.js?v=d3e30099f3'
import { S, changed, mark } from './store.js?v=62200dc351'
import { openTerm } from './term.js?v=b97c434aa9'

const active = new Set()
const labels = { git: 'Git', python3: 'Python', claude: 'Claude Code', codex: 'Codex' }
const issues = { host: 'Verify the SSH host key', signin: 'SSH sign-in is needed', offline: 'Could not connect', python: 'Needs Python 3.8 or newer', check: 'Check failed' }
export const machinesAvailable = () => Array.isArray(S.settings?.machines)
export const machineHost = id => (S.settings?.machines || []).find(m => m.id === id)?.id || ''
export const machineAgent = id => id === 'claude' || id === 'codex'

export function machinePicker(value) {
  const rows = S.settings?.machines || []
  return rows.length ? h`<label class="sel mach-picker" data-k="machine-picker">${icon('terminal')}<select data-pick="machine" aria-label="Run on"><option value="" ${value ? '' : 'selected'}>This computer</option>${rows.map(m => h`<option data-k="${m.id}" value="${m.id}" ${value === m.id ? 'selected' : ''}>${m.name}</option>`)}</select>${icon('down')}</label>` : ''
}

const action = (kind, text, id, off = false) => h`<button type="button" class="btn" data-act="${kind}" data-id="${id}" ${off ? 'disabled' : ''}>${text}</button>`
let yours = null
const findYours = () => { if (yours) return; yours = []; get('machines').then(d => { yours = d.names || []; changed() }).catch(() => { }) }
const system = m => m.check?.system === 'Darwin' ? 'macOS' : m.check?.system || ''

function machineRow(m) {
  const on = active.has(m.id), t = Object.entries(m.check?.tools || {}).filter(([k, x]) => x && machineAgent(k)), look = ['host', 'signin'].includes(m.issue) || t.some(([, x]) => x.signed === false)
  const say = on ? '' : issues[m.issue] || (t.some(([, x]) => x.ready && x.signed !== false) ? '' : t.some(([, x]) => x.ready) ? 'No agent is signed in there' : m.check ? 'No agent is installed there' : 'Not checked yet')
  return h`<div class="pf4" data-k="${m.id}"><b class="pf3">${m.name}<em>${m.address}${system(m) ? ' · ' + system(m) : ''}</em></b><div class="pf2">
    ${on ? h`<span class="pf7"><i class="spin"></i></span>` : say ? h`<span class="pf7 mach-say"><i class="dot4 ${m.issue ? 'bad' : ''}"></i>${say}</span>` : h`<span class="mach-tools">${t.map(([k, x]) => h`<span data-k="${k}" title="${labels[k]}${x.version ? ' ' + x.version : ''}${x.signed === false ? ', not signed in' : ''}">${mark(k, !x.ready || x.signed === false)}</span>`)}</span>`}
    ${look ? action('machineTerminal', 'Sign in', m.id) : ''}
    <button type="button" class="tool" data-act="machineCheck" data-id="${m.id}" title="Check again" aria-label="Check ${m.name} again" ${on ? 'disabled' : ''}>${icon('again1')}</button><button type="button" class="tool" data-act="machineRemove" data-id="${m.id}" title="Remove" aria-label="Remove ${m.name}">${icon('x')}</button></div></div>`
}

export function machineSettings() {
  findYours()
  const l = S.settings.machines, have = new Set(l.map(m => m.address)), more = (yours || []).filter(n => !have.has(n))
  return h`<div class="page pf0" data-k="machines"><header><h1>Machines</h1></header>
    <section data-k="on"><div class="pf1">${l.map(machineRow)}<form id="machine-add" class="pf4 mach-add" data-k="add-machine" data-machine-add>${icon('plus')}<input name="address" aria-label="SSH address" placeholder="name@computer" maxlength="240" spellcheck="false" autocomplete="off" required><input name="name" aria-label="Name for it" placeholder="Name" maxlength="48"><button class="btn" ${active.has('add') ? 'disabled' : ''}>${active.has('add') ? h`<i class="spin"></i>` : 'Add'}</button></form></div></section>
    ${more.length ? h`<section data-k="yours"><h2>In your SSH settings</h2><div class="pf1">${more.map(n => h`<div class="pf4" data-k="${n}"><b class="pf3">${n}</b><div class="pf2"><button type="button" class="btn" data-act="machineYours" data-v="${n}" ${active.has('add') ? 'disabled' : ''}>Add</button></div></div>`)}</div></section>` : ''}</div>`
}

export const machineLabel = t => t.host ? h`<span class="mach-label" data-k="machine-label">on ${t.host_name}</span>` : ''

export function machineNotice(t) {
  if (!t.host) return ''
  return h`${t.remote_offline ? h`<div class="mach-notice" data-k="machine-offline" role="status">Reconnecting to ${t.host_name}</div>` : ''}
    ${['Verify the SSH host key in a terminal', 'SSH sign-in is needed'].includes(t.error) ? h`<div class="mach-notice" data-k="machine-signin">${action('machineTerminal', 'Open a terminal', t.host)}</div>` : ''}
    ${t.remote_conflict ? h`<div class="mach-notice" data-k="machine-conflict"><span>Both copies changed. Which copy should this task use?</span>${action('machineKeepLocal', 'This computer', t.id, t.remote_stop_pending)}${action('machineKeepRemote', t.host_name, t.id, t.remote_stop_pending)}</div>` : t.remote_sync_error ? h`<div class="mach-notice" data-k="machine-sync" role="status">${t.remote_sync_error}</div>` : ''}`
}

async function changeMachine(key, data, done) {
  if (active.has(key)) return
  active.add(key); changed()
  try { const r = await post('machines', data); done?.(); if (r?.id) setTimeout(() => changeMachine(r.id, { do: 'check', id: r.id })) } catch (error) { toast(error.message, true) }
  finally { active.delete(key); changed() }
}

const short = a => a.trim().split('@').at(-1).replace(/:\d+$/, '').replace(/^([^.]*[a-z][^.]*)\..*$/i, '$1').slice(0, 48)
export function machineAdd(form) {
  const fields = new FormData(form)
  return changeMachine('add', { do: 'add', name: fields.get('name').trim() || short(fields.get('address')), address: fields.get('address').trim() }, () => form.reset())
}

export const MACHINE_ACT = {
  machineYours: (e, d) => changeMachine('add', { do: 'add', name: d.v, address: d.v }),
  machineCheck: (e, d) => changeMachine(d.id, { do: 'check', id: d.id }),
  machineRemove: (e, d) => changeMachine(d.id, { do: 'remove', id: d.id }),
  machineTerminal: (e, d) => openTerm({ what: 'ssh:' + d.id }),
  machineKeepLocal: (e, d) => changeMachine(d.id, { do: 'resolve', task: d.id, keep: 'local' }),
  machineKeepRemote: (e, d) => changeMachine(d.id, { do: 'resolve', task: d.id, keep: 'machine' }),
}
