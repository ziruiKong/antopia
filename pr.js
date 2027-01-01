// The pull request stays with the task while GitHub runs its checks.
import { h, icon, post, toast } from './core.js?v=6fda234961'
import { S, changed } from './store.js?v=c024a580d3'

const prSending = new Set()
const prDrafts = new Set()
const prEnabled = () => Object.hasOwn(S.settings || {}, 'pr_open')
const prLabel = { open: 'Open', merged: 'Merged', closed: 'Closed' }
const prResult = { passed: 'Passed', failed: 'Failed', pending: 'Pending' }

export const prPrefs = [
  ['pr_open', 'Open a pull request when a task is done'],
  ['pr_fix', 'Fix failed checks by itself']
]

export function prButtons(t) {
  const parent = S.tasks[t.aside]
  if (!prEnabled() || !t.pr_project || t.state !== 'review' || t.pr?.number || parent && parent.state !== 'merged') return ''
  return h`<span class="pr-open" data-k="pr-open">
    <button class="dc1 pr-button" data-act="prsend" data-id="${t.id}" data-v="open" ${prSending.has(t.id) ? 'disabled' : ''}>Open a pull request</button>
    <label><input type="checkbox" data-act="prdraft" data-id="${t.id}" ${prDrafts.has(t.id) ? 'checked' : ''}>Draft</label>
  </span>`
}

export function prPanel(t) {
  if (!prEnabled() || !t.pr) return ''
  const p = t.pr, c = p.checks
  const active = p.state === 'open' && ['review', 'stopped', 'failed'].includes(t.state)
  const disabled = prSending.has(t.id)
  const canUpdate = t.state === 'review' && ['backed', 'docs'].includes(t.verdict)
  const action = (v, words, held) => h`<button class="pr-button ${held ? 'hold' : ''}" data-k="${v}" data-act="prsend" data-id="${t.id}" data-v="${v}" data-hold="${held ? '1' : ''}" ${held ? h`title="Hold to merge on GitHub"` : ''} ${disabled ? 'disabled' : ''}>${words}</button>`
  return h`<section class="pr-panel" data-k="pull-request" aria-label="Pull request">
    ${p.number ? h`<div class="pr-row">
      <a href="${p.url}" target="_blank" rel="noopener noreferrer">${icon('graph')}<span>PR #${p.number}</span></a>
      <span>${p.draft && p.state === 'open' ? 'Draft' : prLabel[p.state]}</span>
      ${p.review === 'approved' ? h`<span>Approved</span>` : p.review === 'changes' ? h`<span>Changes requested</span>` : ''}
      ${p.conflict && p.state === 'open' ? h`<span class="pr-bad">Conflicts</span>` : ''}
    </div>
    ${c.list.length ? h`<div class="pr-dots" aria-label="${c.passed} passed, ${c.failed} failed, ${c.pending} pending">
      ${c.list.map(x => h`<span data-k="${x.id}" class="pr-dot pr-${x.result}" title="${x.name} · ${prResult[x.result]}"></span>`)}
    </div>` : c.pending ? h`<div>Checks pending</div>` : ''}
    ${c.list.filter(x => x.result === 'failed').map(x => h`<div class="pr-bad" data-k="failed-${x.id}">${x.link ? h`<a href="${x.link}" target="_blank" rel="noopener noreferrer">${x.name}</a>` : x.name}</div>`)}
    ${active ? h`<div class="pr-row">
      ${p.read && !p.draft && !c.failed && !c.pending ? action('merge', 'Merge on GitHub', true) : ''}
      ${c.failed ? action('fix', 'Fix it', false) : ''}
      ${canUpdate ? action('update', 'Update the pull request', false) : ''}
    </div>` : ''}
    ${p.comments.map(x => h`<div class="pr-comment" data-k="${x.id}"><b>${x.name}</b><div>${x.text}</div>
      ${active ? h`<button class="pr-button" data-act="prsend" data-id="${t.id}" data-v="comment" data-comment="${x.id}" ${disabled ? 'disabled' : ''}>Send to agent</button>` : ''}
    </div>`)}` : ''}
    ${p.error ? h`<div class="pr-bad" role="status">${p.error}</div>` : ''}
  </section>`
}

export const PRACT = {
  prdraft(e, d) {
    if (e.target.checked) prDrafts.add(d.id)
    else prDrafts.delete(d.id)
    changed()
  },
  async prsend(e, d, via) {
    if (!prEnabled() || prSending.has(d.id)) return
    prSending.add(d.id)
    changed()
    try {
      await post('pr', { task: d.id, do: d.v, draft: prDrafts.has(d.id), comment: d.comment, meta: { via } })
      if (d.v === 'open') prDrafts.delete(d.id)
    } catch (error) {
      toast(error.message, true)
    } finally {
      prSending.delete(d.id)
      changed()
    }
  }
}
