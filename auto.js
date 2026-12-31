// What runs by itself after an agent finishes, and what it did for one task.
import { h, icon, many } from './core.js?v=a99a9d8ceb'
import { S, agent, handed, mine, mark, verdict } from './store.js?v=a99a9d8ceb'

export const A = { on: false, ask: null }       // ask: which of the two you are looking at, when it is not the one that is on
const START = { fix: true, cross: false, merge: false, visit: true, talk: true, alone: false }
export const auto = () => ({ ...START, ...S.settings.auto })
const ROWS = [
  ['fix', 'Fix failed tests', 'Failures go back, twice at most', 'Runs the tests after each task and sends failures back, twice at most.'],
  ['visit', 'Drop-by', 'Another agent leaves a remark', 'After an answer, an agent on another platform has a quick look and leaves a remark. Uses that account, on a small model.'],
  ['cross', 'Cross-check', 'Another platform reads larger changes', 'An agent on another platform reads each change, except small ones whose tests pass. Uses that account.'],
  ['merge', 'Merge what passes', 'Tested and low risk', 'Only tested, low-risk changes, and larger ones once they are cross-checked. You can undo each one.'],
]
/** Work that passed everything and only needs your yes. */
export const passed = () => mine().filter(t => t.state === 'review' && !handed(t) && t.auto?.ok)

/** The switches, next to the button for new work. */
export function autopilot(small) {
  const s = auto(), all = s.alone, on = k => s[k] || k === 'cross' && s.merge || all && k !== 'visit', n = ROWS.filter(r => on(r[0])).length
  return h`<span class="anchor ap1" data-k="autop"><button type="button" class="${small ? 'aph' : 'btn'}" data-act="apopen" aria-label="Autopilot" aria-expanded="${A.on}" title="${all ? 'Hands off: only deleting, sending and paying wait for you' : small ? `Autopilot, ${n} of ${ROWS.length} on` : 'What runs without you'}"><span class="ap3" aria-hidden="true">${ROWS.map(([k]) => h`<i class="${on(k) ? 'on' : ''}"></i>`)}</span>${all ? h`<b class="ap4">Hands off</b>` : small ? '' : h`Autopilot<span class="mute num">${n} of ${ROWS.length}</span>`}</button>
    ${A.on ? h`<div class="ap2 ap7" role="dialog" aria-label="Autopilot">${A.ask ?? all ? h`<div class="ap9" data-k="aphands"><div class="ap6"><canvas class="scene9" data-own data-only="pass"></canvas>${all ? '' : h`<button type="button" data-act="apmode" data-v="" aria-label="Back">${icon('left')}</button>`}</div><h3>Hands off</h3><dl><div><dt>Requests, questions</dt><dd>Approved, they decide</dd></div><div><dt>Finished work</dt><dd>Merged, can be undone</dd></div><div><dt>Deleting, sending, paying</dt><dd>Asks you</dd></div></dl>
        ${all ? h`<button type="button" class="btn apb" data-act="apmode" data-v="">Take it back</button>` : h`<button type="button" class="btn hold apb" data-hold="1" data-act="aloneon">Hold to hand over</button>`}</div>`
      : h`<div class="ap0" data-k="aprows">${ROWS.map(([k, w, d, tip]) => h`<label data-k="${k}" aria-description="${tip}"><b>${w}</b><input type="checkbox" class="switch" data-act="apset" data-v="${k}" ${on(k) ? 'checked' : ''} ${k === 'cross' && s.merge ? 'disabled title="Merging needs it"' : ''}></label>`)}<button type="button" class="ap5" data-k="alone" data-act="apmode" data-v="1"><span><b>Hands off</b><small>Runs to the end without you</small></span><canvas class="scene9" data-own data-only="pass"></canvas></button></div>`}</div>` : ''}</span>`
}
export const mergeAll = () => { const n = passed().length; return n ? h`<button class="btn mg1" data-k="mergeall" data-act="mergechecked" aria-label="Merge ${n} checked ${n === 1 ? 'task' : 'tasks'}" title="${n === 1 ? 'One task is' : n + ' tasks are'} checked. Each is tested once more on top of the others">Merge<span>${n}</span></button>` : '' }

/** The way one task went through the gate, and why it stops with you. */
export function gate(t) {
  const a = t.auto, r = t.review
  if (!a || !['running', 'review', 'merged'].includes(t.state)) return ''
  if (t.state === 'merged' && !a.merged && !a.fixes && !r) return ''        // the sign beside the title says it already
  const now = t.verifying ? 'test' : a.step, tested = ['backed', 'docs'].includes(t.verdict)
  // What the page below says anyway is left out: the strip is there for work in progress, and for a reason you would not see otherwise.
  const said = a.ok || !a.why || a.why === verdict(t.verdict)[1] || /^(No files changed|Several tried this)/.test(a.why), busy = now || r || a.fixes
  if (t.state === 'review' && !busy && said) return ''
  const stage = (k, st, w, ic) => h`<li class="${st}" data-k="${k}">${st === 'at' ? h`<i class="spin"></i>` : ic || icon(st === 'ok' ? 'check' : st === 'no' ? 'x' : 'ask')}<span>${w}</span></li>`
  const l = t.state === 'review' && !busy ? [] : [stage('test', now === 'test' ? 'at' : tested ? 'ok' : t.verdict === 'failed' ? 'no' : 'off', now === 'test' ? 'Testing' : t.verdict === 'docs' ? 'Only documents' : tested ? 'Tests pass' : t.verdict === 'failed' ? 'Tests fail' : 'Not tested')]
  if (a.fixes) l.push(stage('fix', 'ok', a.fixes > 1 ? `Fixed itself, ${a.fixes} tries` : 'Fixed itself', icon('undo')))
  if (now === 'cross' || r) l.push(stage('cross', now === 'cross' ? 'at' : r.findings.length ? 'no' : 'ok', now === 'cross' ? `${agent(a.by).name} is reading it` : r.findings.length ? `${agent(r.by).name} raises ${many(r.findings.length, 'point')}` : `${agent(r.by).name} agrees`, now === 'cross' ? '' : mark(r.by)))
  else if (a.small && l.length) l.push(stage('cross', 'off', 'Small, no second reader', ' '))
  if (t.state === 'merged') l.push(stage('end', 'ok', a.merged ? 'Merged by itself' : 'Merged by you'))
  else if (now === 'merge') l.push(stage('end', 'at', 'Merging'))
  else if (t.state === 'review' && (a.ok || !said)) l.push(stage('end', a.ok ? 'go' : 'you', a.ok ? 'Ready to merge' : a.why, icon(a.ok ? 'check' : 'you')))
  return h`<ol class="apg" data-k="gate" aria-label="Automatic checks">${l}</ol>`
}
/** One line for a small place: what happens now, or why it is yours. */
export const gateWord = t => t.verifying ? 'Testing' : t.auto?.step === 'cross' ? `${agent(t.auto.by).name} is reading it` : t.auto?.step === 'merge' ? 'Merging' : ''
