// What is said in the team's room, drawn as a conversation: yours at the right, theirs at the left with a face, what they
// answer above it, signs under it, and who is typing at the foot.
import { brief1, clock, dur, h, icon, now, plainly, ticks } from './core.js?v=1fc1f17d13'
import { S, all, face, plat } from './store.js?v=1fc1f17d13'
import { avatar, mePic } from './share.js?v=1fc1f17d13'
import { attached } from './attach.js?v=1fc1f17d13'
import { proofs, source } from './team.js?v=1fc1f17d13'
import { SIGNS, signName, signPic } from './signs.js?v=1fc1f17d13'

export const RM = { re: null, pick: '' }
export const DID = { join: 'took on', done: 'finished', hand: 'took over' }
const tidy = s => brief1(String(s || '')).replace(/(^|\s)[-–•] (?=\S)/g, '$1').replace(/(^|[^\w*])\*([^*\n]+)\*(?=[^\w*]|$)/g, '$1$2').replace(/(^|\W)_(\w[^_]*)_(?=\W|$)/g, '$1$2').replace(/\s+/g, ' ')
export const said = text => plainly(String(text)).split(/(@[\w.'-]+(?: Code| CLI)?)/).map((x, i) => i % 2 ? h`<span class="atn">${x}</span>` : ticks(x))
/** Whom a line is for, as a name with an @ in front of it. It is not written twice when the text begins with it too. */
const at1 = e => { if (!e.to || /^you$/i.test(e.to)) return ''; const t = S.tasks[e.to_id]; return h`<span class="atn">${t ? plat(t).mark : ''}@${e.to}</span> ` }
const words = e => { const t = String(e.text), n = e.to && !/^you$/i.test(e.to) ? e.to.toLowerCase() : '', m = n && /^\s*@?([\w.'-]+)\s*[,，:：]?\s*/.exec(t); return m && m[1].toLowerCase() === n ? t.slice(m[0].length) : t }
/** What became of a question: answered, still open, or nobody could. */
function came(e, l) {
  const r = l.find(r => r.kind === 'reply' && r.t > e.t && r.from_id === e.to_id && r.to_id === e.from_id && String(r.re).slice(0, 200) === e.text.slice(0, 200)), t = S.tasks[e.to_id]
  if (r) return ''
  return t && all().find(x => x.id === e.from_id)?.asks?.some(a => a.to_id === e.to_id) ? h`<p class="ans1">${icon('clock')}Waiting for ${t.call}</p>` : ''
}
/** The line it answers, unless that is the one right above it. */
const quote = (e, prev) => e.re && !(prev && String(prev.text).slice(0, 80) === String(e.re).slice(0, 80)) ? h`<p class="tq4"><b>${e.re_from || e.to || ''}</b><span>${tidy(plainly(e.re)).replace(/`/g, '')}</span></p>` : ''
const signs = e => { const by = {}; for (const s of e.signs || []) (by[s.sign] ||= []).push(s.by); return Object.keys(by).length ? h`<span class="tq5">${Object.entries(by).map(([k, w]) => h`<button data-act="signit" data-id="${e.id}" data-v="${k}" data-k="${k}" aria-pressed="${w.includes('You')}" title="${w.join(', ')}">${signPic(k)}<span>${w.length > 1 ? w.length : ''}</span></button>`)}</span>` : '' }
const tools = e => h`<div class="tq6">${SIGNS.map(k => h`<button data-act="signit" data-id="${e.id}" data-v="${k}" title="${signName(k)}" aria-label="${signName(k)}">${signPic(k)}</button>`)}<i></i><button data-act="reto" data-id="${e.id}" title="Answer" aria-label="Answer">${icon('reply')}</button></div>`
/** An offer to do something. Nothing begins before you press it. */
function offer(e) {
  if (!/[\p{L}\d]/u.test(e.job?.title || '')) return ''
  const t = S.tasks[e.job.on]
  return t ? h`<a class="tq7 on" href="#/task/${t.id}/talk"><span class="cut">${e.job.title}</span><b>${{ running: 'At work', waiting: 'Waits for you', review: 'Done', merged: 'Merged', queued: 'Next in line', stopped: 'Stopped' }[t.state] || 'Open'}</b></a>`
    : h`<button class="tq7" data-act="takejob" data-id="${e.id}" title="${e.from} does it" aria-label="Let ${e.from} do it: ${e.job.title}" ${e.job.on ? 'disabled' : ''}><span class="cut">${e.job.title}</span>${e.job.on ? h`<i class="spin"></i>` : icon('send')}</button>`
}

export function line1(e, same, l, prev) {
  same &&= !e.signs?.length          // the signs stand at the end of the line with the name
  if (e.far) {
    const mine = e.kind === 'you', p = e.far, did = DID[e.kind]
    return h`<div class="tq1 ${same ? 'on1st' : ''}" data-k="${e.id}">${same ? h`<span></span>` : mine ? avatar(p.name, p.id) : face({ call: e.from, engine: e.engine }, true)}<div>${same ? '' : h`<p class="tq2"><b>${mine ? p.name : e.from}</b><span class="tq3">${mine ? '' : `with ${p.name}`}${did ? `, ${did} ${e.title || ''}` : ''}</span><time>${clock(e.t)}</time></p>`}${did === 'took over' ? '' : h`<p>${said(tidy(e.text))}</p>`}</div></div>`
  }
  if (e.kind === 'you') return h`<div class="tq1 tqy ${same ? 'on1st' : ''}" data-k="${e.id}"><div>${same ? '' : h`<p class="tq2"><time>${clock(e.t)}</time>${signs(e)}</p>`}<div class="tq8">${quote(e, prev)}<p>${said(e.text)}</p></div>${attached(e.att)}${e.seen?.length && !l.some(x => x.kind === 'you' && x.t > e.t) ? h`<p class="tq9" title="Read by ${e.seen.map(s => s.call).join(', ')}">${e.seen.slice(-5).map(s => h`<span data-k="${s.call}">${plat(s).mark}</span>`)}</p>` : ''}</div></div>`
  const did = DID[e.kind], t = S.tasks[e.from_id], name = e.title || t?.title
  if (e.kind === 'join' || e.kind === 'hand') return h`<p class="tqa" data-k="${e.id}">${face({ call: e.from, engine: e.engine })}<span class="cut"><b>${e.from}</b> ${did} <a href="#/task/${e.from_id}">${name}</a></span><time>${clock(e.t)}</time></p>`
  return h`<div class="tq1 ${same ? 'on1st' : ''}" data-k="${e.id}">${same ? h`<span></span>` : face({ call: e.from, engine: e.engine }, true)}<div>
    ${same ? '' : h`<p class="tq2"><b>${e.from}</b>${did ? h`<span class="tq3">finished <a href="#/task/${e.from_id}">${name}</a></span>` : ''}<time>${clock(e.t)}</time>${signs(e)}</p>`}
    ${quote(e, prev)}<p class="${did ? 'tqb' : ''}">${did ? ticks(tidy(e.text)) : h`${at1(e)}${said(words(e))}`}</p>${offer(e)}${e.kind === 'ask' ? came(e, l) : ''}${attached(e.att)}
    ${e.kind === 'note' ? source(e) : ''}${did ? proofs(e) : ''}${tools(e)}</div></div>`
}
/** Somebody is reading or writing right now. */
export const writing = w => h`<div class="tq1 tqt" data-k="t${w.call}" role="status" aria-label="${w.call} is typing">${face(w, true)}<div><p class="tq2"><b>${w.call}</b></p><p class="tqc"><i></i><i></i><i></i></p></div></div>`
/** What you are answering, over the box. */
export const answering = () => { const e = RM.re && S.room.find(e => e.id === RM.re); return e ? h`<div class="tqd" data-k="re"><span class="cut"><b>${e.from}</b> ${tidy(plainly(e.text)).replace(/`/g, '')}</span><button type="button" data-act="reto" data-id="" aria-label="Don’t answer this line">${icon('x')}</button></div>` : '' }
