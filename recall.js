// What was said, in every session of every platform: asked while you type, in the quick search and on the
// page of sessions. Opening a find goes to the very message.
import { ago, get, h, many } from './core.js?v=06a6512a7f'
import { S, agent, changed, mark } from './store.js?v=4742d021c3'

export const R = { q: '', hits: [], on: false, done: 0, all: 0, more: false }
let wait = 0, jump = null
/** Ask for these words. What is there for the last ones stays until the new answer has come. */
export function recall(q) {
  q = q.trim(); if (q === R.q) return
  R.q = q; clearTimeout(wait)
  if (q.length < 2 || S.tour) { R.hits = []; return }
  R.busy = true; wait = setTimeout(() => load(q), 180)
}
const load = async q => {
  try { const r = await get('recall?q=' + encodeURIComponent(q)); if (q === R.q) { Object.assign(R, r, { busy: false, for: q }); changed(); if (r.on) wait = setTimeout(() => q === R.q && load(q), 2500) } }
  catch { if (q === R.q) { R.busy = false; R.hits = []; changed() } }
}
const named = id => { for (const f of S.sessions || []) for (const c of f.chats) { if (c.id === id) return c.title; for (const j of c.jobs) for (const p of j.people) { const r = p.runs.find(r => r.id === id); if (r) return r.title } } }
export const title = x => named(x.id) || x.title
/** The words that were looked for, standing out in a passage. */
export function lit(text, q = R.for || '') {
  const w = q.split(/\s+/).filter(Boolean).map(x => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')); if (!w.length) return text
  return text.split(RegExp(`(${w.join('|')})`, 'ig')).map((x, i) => i % 2 ? h`<mark>${x}</mark>` : x)
}
export function openHit(x, i = 0) {
  jump = { been: new Set(), open: '', t: Date.now(), q: R.q.toLowerCase().split(/\s+/), text: x.at[i]?.text.replace(/^…|…$/g, '').replace(/\s+/g, ' ').toLowerCase() || '' }
  location.hash = '#/traces/' + encodeURIComponent(x.id); setTimeout(land, 300)
}
/** Wait until the conversation stands there, then bring the message into view and let it light up once. */
function land() {
  if (!jump) return
  const flat = e => e.textContent.replace(/\s+/g, ' ').toLowerCase(), all = [...document.querySelectorAll('.old1 .me,.old1 .md,.old1 .foldy li')], part = jump.text.replace(/[*`#>|_]/g, '').slice(0, 400)
  const words = part.split(/[^\p{L}\p{N}]+/u).filter(w => w.length > 1), fit = e => { const s = flat(e); return jump.q.every(w => s.includes(w)) ? words.filter(w => s.includes(w)).length / (words.length || 1) : 0 }
  const best = all.map(e => [fit(e), e]).sort((a, b) => b[0] - a[0])[0]
  if (best?.[0] >= .7) { const e = best[1]; jump = null; e.scrollIntoView({ block: 'center' }); e.classList.add('lit1'); setTimeout(() => e.classList.remove('lit1'), 2600); return }
  // A fold that was just opened is still being read.
  if (jump.open && document.querySelector(`.old1 .tn2[data-id="${CSS.escape(jump.open)}"]`)?.parentElement.querySelector('.hush') && Date.now() - jump.t < 20000) return setTimeout(land, 120)
  // It can stand among the steps of a piece of work that is folded: look into those one after the other, the last first.
  const shut = all.length && Date.now() - jump.t > 1600 ? [...document.querySelectorAll('.old1 .tn2[aria-expanded=false]')].filter(b => !jump.been.has(b.dataset.id)) : []
  if (jump.open) { document.querySelector(`.old1 .tn2[aria-expanded=true][data-id="${CSS.escape(jump.open)}"]`)?.click(); jump.open = '' }
  const b = shut.at(-1); if (b) { jump.been.add(b.dataset.id); jump.open = b.dataset.id; b.click() }
  if (Date.now() - jump.t < 20000 && (b || Date.now() - jump.t < 9000)) setTimeout(land, b ? 120 : 250); else jump = null
}
/** The finds as a list, each conversation with up to three passages. */
export const finds = () => R.q.length < 2 || S.tour ? '' : h`<section class="rcl" data-k="said"><h3>In what was said${R.hits.length ? h`<span class="num">${R.more ? R.hits.length + '+' : R.hits.length}</span>` : ''}${R.on && R.all ? h`<small class="num">Reading your sessions, ${R.done} of ${R.all}</small>` : ''}</h3>
  ${R.hits.map(x => h`<article data-k="r${x.id}"><button class="rc1" data-act="rcopen" data-id="${x.id}" data-i="0"><span class="rc2">${mark(x.by)}</span><b class="cut">${title(x)}</b><span class="mute num">${x.n > 1 ? many(x.n, 'message') : ''}</span><time class="mute num">${ago(x.t)}</time></button>
    ${x.at.map((a, i) => h`<button class="rc3" data-act="rcopen" data-id="${x.id}" data-i="${i}"><span class="mute">${a.you ? 'You' : agent(x.by).name.split(' ')[0]}</span><span>${lit(a.text)}</span></button>`)}</article>`)}
  ${!R.hits.length && !R.busy ? h`<p class="mute">Nobody said that in any session.</p>` : ''}</section>`
export const RECALL = { rcopen: (e, d) => { const x = R.hits.find(x => x.id === d.id); if (x) openHit(x, +d.i) } }
