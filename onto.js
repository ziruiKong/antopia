// Writing from a project's own page: to the task you were in last, to another one, or a new one.
import { ago, h, icon } from './core.js?v=6fda234961'
import { S, STATE, changed, mine } from './store.js?v=c024a580d3'
import { writer } from './crew1.js?v=f804db0865'
import { N, goBox, unaim, way1 } from './start.js?v=c224f4dcdf'

const TO = {}
/** Tasks you can write to: those still open, then those that are over, the latest first. One that has not started has nobody to read it yet. */
const open1 = () => mine().filter(t => !['queued', 'discarded'].includes(t.state)).sort((a, b) => (a.state === 'merged') - (b.state === 'merged') || b.last - a.last).slice(0, 14)
export function aimTo(v) {
  const m = document.getElementById('msg'), text = m?.value || N.text
  TO[S.scope] = v
  if (v === '+') { unaim(); way1(''); Object.assign(N, { repo: S.scope, from: null, text: text || N.text }) }
  changed()
  // What you had begun to write goes along to whoever you choose.
  requestAnimationFrame(() => { const e = document.getElementById('msg') || document.getElementById('newtext'); if (e) { if (e.id === 'msg' && text) e.value = text; e.focus() } })
}
export function onto() {
  const l = open1(), t = TO[S.scope] === '+' ? null : l.find(x => x.id === TO[S.scope]) || l[0]
  if (!t && N.repo !== S.scope) { unaim(); way1(''); Object.assign(N, { repo: S.scope, from: null }) }
  const pick = h`<label class="sel ont1">${icon(t ? 'chat' : 'plus')}<select data-pick="goto1" aria-label="Which conversation">${l.map(o => h`<option value="${o.id}" ${o === t ? 'selected' : ''} data-note="${STATE[o.state]}, ${ago(o.last)}">${o.title}</option>`)}<option value="+" ${t ? '' : 'selected'} ${l.length ? 'data-cut' : ''} data-ic="plus">New chat in this project</option></select>${icon('down')}</label>`
  return t ? writer(t, pick) : goBox(l.length ? pick : '')
}
