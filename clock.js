// Work that starts by itself: a time set in the message box, and the list of what is planned below it.
import { h, icon } from './core.js?v=d3e30099f3'
import { S, all, mark } from './store.js?v=62200dc351'

export const T1 = { every: '', at: localStorage.clockat || '09:00', day: new Date().getDay() || 7 }
const WHEN = [['', 'Now', 'Starts when you send it'], ['once', 'Once', 'At the next time you set'], ['hour', 'Every hour', ''], ['day', 'Every day', ''], ['work', 'Weekdays', 'Monday to Friday'], ['week', 'Every week', 'On one day']]
const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']
/** The choice of a time, in the row under the message. */
export const when = () => h`<span class="clk1" data-k="when"><label class="sel ${T1.every ? 'on' : ''}">${icon('clock')}<select data-pick="when" aria-label="When it starts">${WHEN.map(([v, w, d]) => h`<option value="${v}" ${v === T1.every ? 'selected' : ''} data-note="${d}">${w}</option>`)}</select>${icon('down')}</label>${T1.every === 'week' ? h`<label class="sel on"><select data-pick="whenday" aria-label="Day">${DAYS.map((d, i) => h`<option value="${i + 1}" ${T1.day === i + 1 ? 'selected' : ''}>${d}</option>`)}</select>${icon('down')}</label>` : ''}${!T1.every ? '' : T1.every === 'hour' ? h`<label class="sel on"><select data-pick="whenmin" aria-label="Minute">${['00', '15', '30', '45'].map(m => h`<option value="${m}" ${T1.at.slice(3) === m ? 'selected' : ''}>at :${m}</option>`)}</select>${icon('down')}</label>` : h`<input type="time" class="clk2 num" data-when value="${T1.at}" aria-label="Time" required>`}</span>`
export function whenPick(p, v) {
  if (p === 'when') { T1.every = v; if (v === 'hour' && !['00', '15', '30', '45'].includes(T1.at.slice(3))) T1.at = T1.at.slice(0, 3) + '00' } else if (p === 'whenday') T1.day = +v
  else if (p === 'whenmin') T1.at = T1.at.slice(0, 3) + v
  else if (/^\d\d:\d\d$/.test(v)) localStorage.clockat = T1.at = v
}
const word = s => s.every === 'once' ? 'Once' : s.every === 'hour' ? `Every hour at :${s.at.slice(3)}` : `${{ day: 'Every day', work: 'Weekdays', week: 'Every ' + DAYS[s.day] }[s.every]} ${s.at}`
/** When it starts next, as one says it. */
export function soon(t) {
  const d = new Date(t * 1000), a = new Date(), day = Math.round((new Date(d.getFullYear(), d.getMonth(), d.getDate()) - new Date(a.getFullYear(), a.getMonth(), a.getDate())) / 864e5), at = `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`
  return day <= 0 ? `Today ${at}` : day === 1 ? `Tomorrow ${at}` : day < 7 ? `${DAYS[(d.getDay() + 6) % 7]} ${at}` : `${d.toLocaleDateString('en', { month: 'short', day: 'numeric' })} ${at}`
}
/** What is planned, the next one first. */
export function planned() {
  const l = [...S.settings?.clock || []].sort((a, b) => (a.next || 9e12) - (b.next || 9e12))
  if (!l.length) return ''
  return h`<section class="clk0" data-k="clk0" aria-label="Schedule"><ul>${l.map(s => { const t = s.last && all().find(x => x.id === s.last.task)
    return h`<li data-k="${s.id}" class="${s.on ? '' : 'off1'}">${mark(s.engine)}<span class="clk3"><b class="cut" title="${s.prompt}">${s.title}</b><small class="cut">${word(s)}${s.note ? h` <span class="clk5">${icon('warn')}${s.note}</span>` : ''}</small></span>
      ${t ? h`<a class="clk6" href="#/task/${t.id}/talk" title="${t.title}">Last run${icon('right')}</a>` : ''}<span class="clk4 num">${s.on && s.next ? soon(s.next) : s.every === 'once' && s.runs ? 'Done' : 'Off'}</span>
      <button type="button" class="tool" data-act="clockrun" data-id="${s.id}" aria-label="Start ${s.title} now" title="Start it now">${icon('play')}</button><button type="button" class="tool" data-act="clockdrop" data-id="${s.id}" aria-label="Remove ${s.title}" title="Remove">${icon('x')}</button><input type="checkbox" class="switch" data-act="clockon" data-id="${s.id}" ${s.on ? 'checked' : ''} aria-label="${s.title} starts by itself"></li>` })}</ul></section>`
}
