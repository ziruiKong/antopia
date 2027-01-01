// A mail the assistant wrote, in the conversation: to be read, changed, and sent or put into your drafts when you say so.
import { h, icon, toast } from './core.js?v=d3e30099f3'
import { S, changed } from './store.js?v=62200dc351'

const own = {}            // what you typed and is not saved yet
let sure = ''            // the mail you are being asked about
const val = (d, k) => own[d.id]?.[k] ?? d[k] ?? ''
export function letter(a) {
  const d = a.mail
  if (!d) return h`<p class="scou3">${icon('pen')}<span class="mute">Writing</span><span class="cut">${a.label}</span><i class="spin"></i></p>`
  if (d.bad && !d.body) return h`<p class="scou3 bad"><b>${d.bad}</b></p>`
  const st = d.state, over = st === 'sent', busy = ['saving', 'sending'].includes(st), lock = over || busy || st === 'saved' || sure === d.id, f = (k, n, ph = '') => h`<label data-k="${k}"><span>${n}</span><input type="text" data-letter="${d.id}" data-f="${k}" data-own data-k="${k}${d.id}${lock}" value="${val(d, k)}" placeholder="${ph}" ${lock ? 'readonly' : ''} spellcheck="false" autocomplete="off"></label>`
  return h`<section class="ltr" data-k="${d.id}" aria-label="Draft: ${d.subject}">${d.about ? h`<p class="mute cut">Answers ${d.about}</p>` : ''}${f('to', 'To', 'Address')}${d.cc ? f('cc', 'Cc') : ''}${f('subject', 'Subject')}
    <textarea data-letter="${d.id}" data-f="body" data-own data-k="b${d.id}${lock}" aria-label="Text of the mail" rows="${Math.min(18, Math.max(5, d.body.split('\n').length + Math.floor(d.body.length / 90) + 1))}" ${lock ? 'readonly' : ''}>${val(d, 'body')}</textarea>
    ${d.missing && !over ? h`<p class="ltr-m">${d.missing}</p>` : ''}${d.bad ? h`<p class="ltr-m bad">${d.bad}</p>` : ''}
    <footer>${over ? h`<a class="btn quiet" href="${d.url}" target="_blank" rel="noopener noreferrer">Open in Gmail</a><span class="mute">Sent to ${d.to}</span>`
      : busy ? h`<button type="button" class="btn go" disabled><i class="spin"></i></button><span class="mute">${st === 'sending' ? 'Sending' : 'Saving'}</span>`
      : sure === d.id ? h`<button type="button" class="btn go" data-act="lettergo" data-id="${d.id}">Send to ${[val(d, 'to'), val(d, 'cc')].filter(Boolean).join(', ')}</button><button type="button" class="btn quiet" data-act="letterno">Not yet</button>`
      : h`${d.can ? h`<button type="button" class="btn go" data-act="lettersend" data-id="${d.id}">Send</button>${st === 'saved' ? h`<a class="btn quiet" href="${d.url}" target="_blank" rel="noopener noreferrer">Open in Gmail</a>` : h`<button type="button" class="btn quiet" data-act="lettersave" data-id="${d.id}">Save as draft</button>`}` : ''}<button type="button" class="btn ${d.can ? 'quiet' : 'go'}" data-act="lettercopy" data-id="${d.id}">Copy</button>${st === 'saved' ? h`<span class="mute">In your drafts</span>` : ''}`}</footer></section>`
}
const find = id => S.scout.lines.flatMap(e => e.acts || []).find(a => a.mail?.id === id)?.mail
const all = d => Object.fromEntries(['to', 'cc', 'subject', 'body'].map(k => [k, val(d, k)]))
async function post1(run, id, how) { const d = find(id); if (!d) return; const v = all(d); sure = ''; if (await run('scout', { do: 'letter', id, ...how, ...v })) { Object.assign(d, v); delete own[id] } changed() }
export const letterActs = run => ({
  lettersave: (e, x) => post1(run, x.id, { save: true }),
  lettersend(e, x) { const d = find(x.id); if (!val(d, 'to').trim()) { toast('Say who it goes to', true); return document.querySelector(`[data-letter="${x.id}"][data-f=to]`)?.focus() } sure = x.id; changed() },
  letterno() { sure = ''; changed() },
  lettergo: (e, x) => post1(run, x.id, { send: true }),
  async lettercopy(e, x) { const d = find(x.id); if (d) await navigator.clipboard.writeText(`${val(d, 'subject')}\n\n${val(d, 'body')}`).then(() => toast('Copied')).catch(() => toast('Your browser did not allow copying', true)) },
})
document.addEventListener('input', e => { const id = e.target.dataset?.letter; if (id) (own[id] ||= {})[e.target.dataset.f] = e.target.value })
