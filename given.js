// Work an agent gave to another from its command line. It stands under the work it came from, can be watched
// as it happens, stopped, and told something.
import { ago, h, icon, now, post, toEnd, toast } from './core.js?v=06a6512a7f'
import { S, agent, changed, lamp, mark } from './store.js?v=4742d021c3'
import { sends } from './calm.js?v=f19b84f326'

const G = { text: {}, busy: '', all: {} }
const plainly = r => r.title.split(/[\n:]|\.\s/)[0].slice(0, 90)
/** Every run that came from this conversation or task, those at work first. */
export function givenBy(up) {
  const out = []
  for (const f of S.sessions || []) {
    for (const c of f.chats) if (c.up === up && c.given) out.push(c)
    for (const j of [...f.jobs, ...f.chats.flatMap(c => c.jobs)]) for (const p of j.people) for (const r of p.runs) if (r.up === up && r.given) out.push(r)
  }
  return out.sort((a, b) => !!b.on - !!a.on || b.t - a.t)
}
const near = r => r.on || now() - r.t < 1800
const row = (r, at) => h`<a class="it" data-k="g${r.id}" href="#/traces/${encodeURIComponent(r.id)}" title="${agent(r.by).name}: ${plainly(r)}" ${at === r.id ? h`aria-current="true"` : ''}><span class="face">${mark(r.by)}</span><span class="cut">${plainly(r)}</span>${r.on ? lamp('yellow', 'Working') : lamp('green', 'Ended')}</a>`
/** In the sidebar, on the line that comes down from its parent. What ended long ago is left to the page itself. */
export const givenRows = (up, at, not = []) => givenBy(up).filter(r => (near(r) || r.id === at) && !not.includes(r.id)).slice(0, 6).map(r => h`<div data-k="k${r.id}">${row(r, at)}</div>`)
/** Above the message box of what gave it out. */
export function givenStrip(up) {
  const l = givenBy(up), on = l.filter(near), all = G.all[up], shown = all ? l.slice(0, 40) : on.slice(0, 3); if (!on.length) return ''
  return h`<section class="gv1" data-k="given" aria-label="Given to others">${shown.map(r => h`<a data-k="v${r.id}" href="#/traces/${encodeURIComponent(r.id)}">${mark(r.by)}<b class="cut">${plainly(r)}</b><span class="num">${r.on ? 'Working' : ago(r.t)}</span>${r.on ? lamp('yellow', 'Working') : icon('right')}</a>`)}${l.length > shown.length || all ? h`<button data-act="givenall" data-id="${up}">${all ? 'Show less' : `Show all ${l.length}`}</button>` : ''}</section>`
}
export const stopRun = i => i?.on && i.given ? h`<button class="btn small" data-act="givenstop" data-id="${i.id}" ${G.busy === i.id ? 'disabled' : ''}>Stop</button>` : ''
/** The box on the page of such a run. */
export function givenBox(i) {
  const a = agent(i.by), busy = G.busy === i.id, t = G.text[i.id] || ''
  return h`<div class="compose dock1" data-k="say">${toEnd()}<form class="newbox hb1 dk3"><div class="hbw"><textarea id="giventext" data-id="${i.id}" rows="1" placeholder="${i.on ? `Tell ${a.name} something` : `Go on with ${a.name}`}" aria-label="Message to ${a.name}">${t}</textarea>
    <div class="hb3"><span class="gv2">${i.on ? 'It stops, then goes on with what you said' : 'Goes on in the same folder'}</span><span class="push row"><button type="button" class="btn go round" data-act="givensay" data-id="${i.id}" aria-label="Send" ${busy || !t.trim() ? 'disabled' : ''}>${busy ? h`<i class="spin"></i>` : icon('send')}</button></span></div></div></form></div>`
}
async function tell(id, body) {
  if (G.busy) return false
  G.busy = id; changed(); let ok = false
  try { await post('sent', { id, ...body }); ok = true } catch (e) { toast(e.message, true) }
  G.busy = ''; await S.again?.(0); changed(); return ok
}
export const GIVEN = {
  givenall(e, d) { G.all[d.id] = !G.all[d.id]; changed() },
  givenstop: (e, d) => tell(d.id, { do: 'stop' }),
  async givensay(e, d) { const text = (G.text[d.id] || '').trim(); if (!text) return; if (await tell(d.id, { text })) { G.text[d.id] = ''; const el = document.getElementById('giventext'); if (el) el.value = ''; changed() } },
}
document.addEventListener('input', e => { if (e.target.id === 'giventext') { G.text[e.target.dataset.id] = e.target.value; changed() } })
document.addEventListener('keydown', e => { if (e.target.id === 'giventext' && e.key === 'Enter' && !e.isComposing && sends(e)) { e.preventDefault(); GIVEN.givensay(e, e.target.dataset) } })
