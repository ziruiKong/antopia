// Cloud choices, consent and links for work that continues away from this computer.
import { h, icon, post, since, toast } from './core.js?v=d3e30099f3'
import { S, changed, mark, usable } from './store.js?v=7a4e8536ff'
import { machinePicker } from './machines.js?v=07527b0ca0'

const services = { claude: ['Claude Code', 'Anthropic'], codex: ['Codex', 'OpenAI'] }
const projects = new Map()
let consent

export const cloudAvailable = () => !!S.settings?.cloud_consent
const knownService = id => Object.hasOwn(services, id)
export const cloudAgent = a => !a?.bot && knownService(a?.id)

function cloudProject(repo) {
  if (!cloudAvailable() || !repo) return null
  const cached = projects.get(repo)
  if (cached && cached.until > Date.now()) return cached.info
  const row = { info: cached?.info, until: Date.now() + 30000 }
  projects.set(repo, row)
  post('cloud', { do: 'project', repo }).then(info => { row.info = info; changed() })
    .catch(() => { row.info = {}; changed() })
  return row.info
}

/** Who can take a task to the cloud when the one chosen cannot. */
export const cloudOther = () => S.agents.find(a => usable(a) && knownService(a.id))?.id
export const cloudPlace = (repo, a, value) => value === 'cloud' && cloudAgent(a) && !!cloudProject(repo)?.name

export function cloudPicker(repo, a, host, on) {
  const local = machinePicker(host)
  if (!cloudAvailable() || !repo) return local
  const info = cloudProject(repo)
  if (info?.name && (cloudAgent(a) || cloudOther())) {
    return h`<label class="sel mach-picker cloud-picker" data-k="machine-picker">${icon(on ? 'globe' : 'terminal')}
      <select data-pick="machine" aria-label="Run on"><option value="" ${!host && !on ? 'selected' : ''}>This computer</option>
      <option value="cloud" data-k="cloud" ${on ? 'selected' : ''}>Cloud</option>
      ${(S.settings.machines || []).map(m => h`<option value="${m.id}" data-k="${m.id}" ${m.id === host ? 'selected' : ''}>${m.name}</option>`)}</select>${icon('down')}</label>`
  }
  return local
}

export async function cloudPermission(repo, service) {
  let info
  try { info = await post('cloud', { do: 'project', repo }) }
  catch (error) { toast(error.message, true); return false }
  if (!info.name) { toast('Cloud needs a GitHub project', true); return false }
  if (S.settings.cloud_consent[service]) {
    if (info.dirty) toast('The cloud will only see committed files')
    return true
  }
  if (consent) return false
  const allow = await new Promise(resolve => {
    consent = { service, dirty: info.dirty, resolve }
    changed()
    requestAnimationFrame(() => document.getElementById('cloud-cancel')?.focus())
  })
  if (!allow) return false
  try { await post('cloud', { do: 'consent', service, allow: true }); return true }
  catch (error) { toast(error.message, true); return false }
}

export function cloudDialog() {
  if (!consent) return ''
  const [name, company] = services[consent.service]
  return h`<div class="scrim" data-k="cloud-consent"><div class="rm1 cloud-dialog" role="dialog" aria-modal="true" aria-labelledby="cloud-question"><header>${mark(consent.service)}<h2>${name} in the cloud</h2></header>
    <p id="cloud-question">${consent.any ? `When you choose Cloud, the repository’s code goes to ${company} and the work runs under your ${name} subscription.` : `This repository’s code goes to ${company}, and the work runs under your ${name} subscription.`}</p>
    ${consent.dirty ? h`<p>The cloud will only see committed files.</p>` : ''}
    <div class="row"><button class="btn" id="cloud-cancel" data-act="cloudAnswer">Cancel</button><button class="btn go" data-act="cloudAnswer" data-v="yes">Allow</button></div></div></div>`
}

export function cloudSettings() {
  return h`<div class="page pf0" data-k="cloud"><header><h1>Cloud</h1></header><section><div class="pf1">
    ${Object.entries(services).map(([id, [name]]) => h`<div class="pf4" data-k="${id}"><span class="pf5">${mark(id)}</span><b class="pf3">${name}</b><div class="pf2">${S.settings.cloud_consent[id] ?
        h`<button class="btn" data-act="cloudRevoke" data-id="${id}" aria-label="Revoke access for ${name}">Revoke access</button>` :
        h`<button class="btn" data-act="cloudAllow" data-id="${id}" aria-label="Allow ${name}">Allow</button>`}</div></div>`)}
    </div></section></div>`
}

export function cloudLabel(t) {
  if (!cloudAvailable() || !t.cloud) return ''
  const { url, service } = t.cloud, name = services[service][0]
  return url ? h`<a class="cloud-label" href="${url}" target="_blank" rel="noreferrer">${icon('globe')}<span>${name} Cloud</span></a>` :
    h`<span class="cloud-label">${icon('globe')}<span>Cloud</span></span>`
}

export function cloudNotice(t) {
  if (!cloudAvailable() || !t.cloud) return ''
  const { terminal, message, question, started, resume, detached, environment, url, service_url } = t.cloud
  const stop = message.startsWith('Stop it on ')
  return h`<div class="cloud-status" data-k="cloud-status">
    ${started && t.state === 'running' ? h`<span data-k="elapsed">Started ${since(started, 'ago')}</span>` : ''}
    ${message && !stop ? h`<span data-k="message" role="status">${message}</span>` : ''}
    ${question ? h`<span data-k="question" role="status">${question}</span>` : ''}
    ${terminal && S.terms?.some(x => x.id === terminal) ? h`<a class="btn" href="#/term/${terminal}">Open terminal</a>` : ''}
    ${resume ? h`<button class="btn" data-act="cloudWatch" data-id="${t.id}">Watch again</button>` : ''}
    ${['stopped', 'failed'].includes(t.state) ? h`<a href="${url || service_url}" target="_blank" rel="noreferrer">${stop ? message : url ? 'Open session' : 'Open ' + services[t.cloud.service][0]}</a>` : ''}
    ${detached ? h`<button class="btn" data-act="cloudStopped" data-id="${t.id}">Stopped on the service</button>` : ''}
    ${environment ? h`<a href="${environment}" target="_blank" rel="noreferrer">Codex environments</a>` : ''}
    </div>`
}

export const CLOUD_ACT = {
  cloudAnswer(e, d) {
    if (!consent) return
    const { resolve } = consent
    consent = null
    changed()
    resolve(d.v === 'yes')
  },
  async cloudAllow(e, d) {
    if (consent) return
    const yes = await new Promise(resolve => { consent = { service: d.id, any: true, resolve }; changed(); requestAnimationFrame(() => document.getElementById('cloud-cancel')?.focus()) })
    if (yes) post('cloud', { do: 'consent', service: d.id, allow: true }).catch(error => toast(error.message, true))
  },
  cloudRevoke: (e, d) => post('cloud', { do: 'consent', service: d.id, allow: false }).catch(error => toast(error.message, true)),
  cloudWatch: (e, d) => post('cloud', { do: 'watch', task: d.id }).catch(error => toast(error.message, true)),
  cloudStopped: (e, d) => post('cloud', { do: 'stopped', task: d.id }).catch(error => toast(error.message, true)),
}

document.addEventListener('keydown', e => {
  if (!consent) return
  if (e.key === 'Escape') {
    e.preventDefault()
    e.stopImmediatePropagation()
    CLOUD_ACT.cloudAnswer(e, {})
  } else if (e.key === 'Tab') {
    const buttons = [...document.querySelectorAll('.cloud-dialog button')]
    if (!buttons.length) return
    e.preventDefault()
    buttons[document.activeElement === buttons[0] ? 1 : 0].focus()
  }
}, true)
