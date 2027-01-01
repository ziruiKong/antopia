// Places on web pages that are looked at for you: point at one in the browser, say when you want to hear of it, and see what it did since.
import { h, icon, post, toast } from './core.js?v=d3e30099f3'
import { S, changed, taps } from './store.js?v=62200dc351'
import { soon } from './clock.js?v=08261dde2c'

const X = { id: '', step: '', got: null, when: 'change', want: '', every: 'hour', busy: false }
const here = () => location.hash.split('/')[2], tab = () => S.www?.tabs.find(t => t.id === X.id)
const EVERY = [['quarter', 'Every 15 minutes'], ['hour', 'Every hour'], ['six', 'Every 6 hours'], ['day', 'Once a day']]
const WHEN = { change: 'When it changes', less: 'When it goes down', below: 'When it is below', above: 'When it is above', says: 'When it says' }
export const aiming = () => X.step === 'aim'
taps.add(m => { if (m.type === 'watches') { S.watches = m.watches; changed() } })
const ask = b => post('www', { id: X.id, ...b })
const fail = e => { toast(e.message, true); X.step = ''; changed() }
async function aim() { Object.assign(X, { id: here(), step: 'aim', got: null }); changed(); try { await ask({ do: 'apart', how: 'aim' }) } catch (e) { fail(e) } }
export function leave1() { if (X.step === 'aim') ask({ do: 'apart', how: 'stop' }).catch(() => { }); X.step = ''; X.got = null }
// The press lands on the page itself; a moment later the page knows what was pressed.
document.addEventListener('pointerup', e => {
  if (X.step !== 'aim' || !e.target.closest?.('#wbox')) return
  let n = 0
  const see = async () => {
    if (X.step !== 'aim') return
    const r = await ask({ do: 'apart', how: 'chosen' }).catch(() => null)
    if (!r?.part) return ++n < 6 && setTimeout(see, 160)
    try { X.got = await ask({ do: 'spot' }); Object.assign(X, { step: 'set', when: 'change', want: '', busy: false }) } catch (x) { toast(x.message, true); return aim() }
    changed()
  }
  setTimeout(see, 90)
}, true)

/** What a number did, in points: one column for each stretch of time, the last one lit. */
export function track(log, cols = 28, rows = 7) {
  const l = log.filter(x => x[1] != null)
  if (l.length < 2) return ''
  const a = l[0][0], z = Math.max(l.at(-1)[0], a + 1), v = []
  for (let i = 0, k = 0; i < cols; i++) { const t = a + (z - a) * i / (cols - 1); while (k < l.length - 1 && l[k + 1][0] <= t) k++; v.push(l[k][1]) }
  const lo = Math.min(...v), hi = Math.max(...v), y = n => hi === lo ? rows >> 1 : Math.round((hi - n) / (hi - lo) * (rows - 1)), G = 5
  return h`<svg class="wt-t" preserveAspectRatio="xMinYMid" viewBox="0 0 ${cols * G} ${rows * G}" role="img" aria-label="From ${l[0][1]} to ${l.at(-1)[1]}">${v.map((n, i) => { const p = y(n), x = i * G + 2.5; return h`${Array.from({ length: rows }, (_, r) => r > p ? h`<circle cx="${x}" cy="${r * G + 2.5}" r=".9" class="lo"/>` : '')}<circle cx="${x}" cy="${p * G + 2.5}" r="1.9" ${i === cols - 1 ? h`class="hot"` : ''}/>` })}</svg>`
}
const until = w => w.note ? w.note : w.busy ? 'Looking' : !w.on ? 'Off' : w.next ? soon(w.next).replace(/^Today /, 'Next at ') : ''
const says = w => ({ change: w.whole ? 'New on the page' : 'Any change', less: 'Going down', below: `Below ${w.want}`, above: `Above ${w.want}`, says: `Says “${w.want}”` })[w.when]
/** One watched place on a line, in the browser and on the page of goals. */
export const row = w => h`<li class="wt-r ${w.on ? '' : 'off1'}" data-k="${w.id}"><button type="button" class="wt-o" data-act="weblink" data-url="${w.url}" title="${w.title}, ${w.site}"><b class="cut">${w.title}</b><small class="cut">${says(w)}, ${until(w)}</small></button>${track(w.log)}${w.text && !w.whole ? h`<span class="wt-v num" title="${w.text}">${w.text}</span>` : ''}<input type="checkbox" class="switch" data-act="spoton" data-id="${w.id}" ${w.on ? 'checked' : ''} aria-label="Watch ${w.title}"><button type="button" class="tool" data-act="spotdrop" data-id="${w.id}" aria-label="Stop watching ${w.title}" title="Remove">${icon('trash')}</button></li>`

export function spot(t) {
  if (X.id !== t.id && X.step) { X.step = ''; X.got = null }
  const l = S.watches || [], g = X.got
  if (X.step === 'aim') return h`<div class="wb-empty ap-0"><p>Press what you want watched</p><small>A price, a number, a line of text. Alt and the wheel choose more or less of it</small><button class="btn quiet" data-act="spotpage">The whole page</button></div>`
  if (X.step === 'set') {
    const num = g.n != null && !g.whole, can = g.whole ? ['change', 'says'] : num ? ['change', 'less', 'below', 'above', 'says'] : ['change', 'says'], field = ['below', 'above', 'says'].includes(X.when)
    return h`<div class="wb6 wt-1"><p class="wt-g ${g.text.length > 40 || g.whole ? 'long' : ''}">${g.whole ? g.title : g.text.slice(0, 240)}</p>
      <label class="cl-p"><span>Tell me</span><label class="wb-sz"><select data-spot="when" aria-label="When you want to hear of it">${can.map(k => h`<option value="${k}" ${k === X.when ? 'selected' : ''}>${WHEN[k]}</option>`)}</select>${icon('down')}</label></label>
      ${field ? h`<label class="cl-p" data-k="want"><span>${X.when === 'says' ? 'Words' : 'Number'}</span><input type="text" id="spotwant" data-spot="want" data-own data-k="w${X.when}" value="${X.want}" placeholder="${X.when === 'says' ? 'in stock' : g.n}" autocomplete="off" spellcheck="false"></label>` : ''}
      <label class="cl-p"><span>Look</span><label class="wb-sz"><select data-spot="every" aria-label="How often it is looked at">${EVERY.map(([k, w]) => h`<option value="${k}" ${k === X.every ? 'selected' : ''}>${w}</option>`)}</select>${icon('down')}</label></label></div>
      <footer class="ap-g"><button class="btn quiet" data-act="spotaim">Another place</button><button class="btn go" data-act="spotkeep" ${X.busy || field && !X.want.trim() ? 'disabled' : ''}>Watch</button></footer>`
  }
  return h`<div class="wb6 wt-1">${l.length ? h`<ul class="wt-l">${l.map(row)}</ul>` : ''}</div><footer class="ap-g one"><button class="btn go" data-act="spotaim">Watch a place here</button></footer>`
}
export const SPOTACT = side => ({
  webspot() { if (side() === 'spot') { leave1(); side(''); return changed() } side('spot'); X.id = here(); if ((S.watches || []).some(w => w.url === tab()?.url)) { X.step = ''; changed() } else aim() },
  spotaim: aim,
  spotpage() { const t = tab(); ask({ do: 'apart', how: 'stop' }).catch(() => { }); Object.assign(X, { step: 'set', when: 'change', want: '', got: { whole: true, ways: [], url: t.url, title: t.title, text: '' } }); changed() },
  async spotkeep() {
    const g = X.got; X.busy = true; changed()
    const r = await post('watch', { do: 'add', url: g.url, ways: g.ways, title: g.title, text: g.whole ? undefined : g.text, when: X.when, want: X.want.trim(), every: X.every }).catch(e => { toast(e.message, true) })
    X.busy = false; if (r) { X.step = ''; X.got = null }
    changed()
  },
  spoton: (e, d) => post('watch', { do: 'on', id: d.id, on: e.target.checked }).catch(x => toast(x.message, true)),
  spotdrop: (e, d) => post('watch', { do: 'drop', id: d.id }).catch(x => toast(x.message, true)),
})
document.addEventListener('input', e => { if (e.target.dataset?.spot === 'want') { X.want = e.target.value; const b = document.querySelector('[data-act=spotkeep]'); if (b) b.disabled = !X.want.trim() } })
document.addEventListener('change', e => { const k = e.target.dataset?.spot; if (k && k !== 'want') { X[k] = e.target.value; changed(); if (k === 'when') setTimeout(() => document.getElementById('spotwant')?.focus(), 40) } })
document.addEventListener('keydown', e => { if (e.target.id === 'spotwant' && e.key === 'Enter' && !e.isComposing) { e.preventDefault(); document.querySelector('[data-act=spotkeep]')?.click() } })
