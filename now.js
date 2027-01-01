// What an agent does this moment, in plain words. One place for the conversation, the lists and the label at its pointer.
import { h, loader, dur, now } from './core.js?v=06a6512a7f'

const base = p => String(p || '').split(/[\\/]/).at(-1).slice(0, 48)
const page = u => { try { const x = new URL(u), p = decodeURIComponent(x.pathname).split('/').filter(Boolean).at(-1); return x.hostname.replace(/^www\./, '') + (p ? ` · ${p.replace(/_/g, ' ')}` : '') } catch { return String(u || '') } }
/** One tool in words: what is done, and to what. */
export function using(name, label = '', why = '') {
  const f = base(label)
  switch (name) {
    case 'Read': return ['Reading', f]
    case 'Edit': case 'MultiEdit': return ['Editing', f]
    case 'Write': return ['Writing', f]
    case 'Grep': case 'Glob': return ['Searching the project', label]
    case 'Bash': case 'PowerShell': return why ? [why, ''] : ['Running a command', label]
    case 'WebFetch': return ['Reading a web page', page(label)]
    case 'WebSearch': return ['Searching the web', label]
    case 'ToolSearch': return ['Getting its tools ready', '']
    case 'Skill': return ['Reading a skill', f]
    case 'AskUserQuestion': return ['Asking you', label]
    case 'TodoWrite': return ['Updating its list of steps', '']
    case 'Check': return ['Running the check', label]
    case 'Picture': return ['Making a picture', '']
  }
  const m = /^mcp__(.+?)__/.exec(name || '')
  return m ? [`Using ${m[1].replace(/^plugin_/, '').replace(/_/g, ' ')}`, ''] : [name ? `Using ${name}` : 'Working', label]
}
/** { say, what, t0, quiet }: `quiet` is how long nothing at all has come from it, when that is long. */
export function at(t) {
  const n = t.now || (t.doing?.kind === 'tool' && !t.doing.t1 ? { ...t.doing, k: 'tool' } : { t0: t.doing?.t1 }), last = Math.max(t.last || 0, n.beat || 0), idle = now() - last
  if (t.verifying) return { say: 'Running the check', what: t.check || '', t0: n.t0 }
  if (t.asks?.length) return { say: `Waiting for ${[...new Set(t.asks.map(a => a.to))].slice(0, 3).join(', ')}`, what: '', t0: t.asks[0].t }
  if (n.k === 'tool' && n.sub) {
    const [a, b] = n.sub.name ? using(n.sub.name, n.sub.label, n.sub.why) : ['Starting', '']
    return { say: 'Waiting for its helper', what: `${n.label} · ${n.sub.name && n.sub.t1 ? 'Thinking' : a + (b ? ' ' + b : '')}`, t0: n.t0, helper: true }
  }
  if (n.k === 'tool') {
    if (!n.label && n.lines !== undefined && ['Write', 'Edit', 'MultiEdit'].includes(n.name)) return { say: n.name === 'Write' ? 'Writing' : 'Editing', what: [base(n.file), n.lines ? `${n.lines} lines so far` : ''].filter(Boolean).join(' · '), t0: n.t0 }
    const [say, what] = using(n.name, n.label || '', n.why)
    return { say, what, t0: n.t0 }
  }
  if (n.k === 'say') return { say: 'Answering', what: '', t0: n.t0 }
  return { say: !t.steps && !t.doing ? 'Starting' : 'Thinking', what: '', t0: n.t0, quiet: idle > 90 ? idle : 0 }
}
/** The same in a few words, for a label. */
export const brief = t => { const a = at(t); return a.helper || a.say.length > 34 || !a.what || a.say.startsWith('Searching') || a.say.startsWith('Running') ? a.say.slice(0, 40) : `${a.say} ${a.what.split(' · ')[0]}`.slice(0, 40) }
/** The line at the end of a conversation while its agent works. */
export function live(t) {
  const a = at(t), s = a.t0 ? now() - a.t0 : 0
  return h`<div class="now1" data-k="now">${loader(a.say)}${a.what ? h`<span class="now2 cut" title="${a.what}">${a.what}</span>` : ''}${s >= 1 ? h`<span class="num now3">${dur(Math.floor(s))}</span>` : ''}${a.quiet ? h`<span class="now3">Nothing heard for ${dur(Math.floor(a.quiet))}</span>` : ''}</div>`
}
/** What you wrote and it has not read yet: when it will, and a way not to wait. */
export function waits(t) {
  const a = at(t), who = t.call || 'It'
  return h`<div class="now4" data-k="unread"><span>${t.state === 'waiting' ? `${who} reads this after you answer` : a.helper ? `${who} reads this when its helper is back` : `${who} reads this after the current step`}</span>${t.state === 'running' && t.engine !== 'demo' ? h`<button class="btn small" data-act="cutin" data-id="${t.id}" title="Drops the step it is on. What it wrote so far stays">Read it now</button>` : ''}</div>`
}
