// What happened while you were away, and a card with an agent's state when you point at its logo.
import { badge, dur, grew, h, icon, many, now, patch, since } from './core.js?v=84b3e4f361'
import { S, STATE, face, plat, queue, spent, mine, verdict } from './store.js?v=84b3e4f361'
import { md } from './mdown.js?v=84b3e4f361'
import { doing, next as ask } from './home.js?v=84b3e4f361'
import { brief } from './now.js?v=84b3e4f361'

const GONE = 600
const NOW = { review: ['ok', 'Finished'], waiting: ['warn', 'Needs you'], failed: ['err', 'Failed'], merged: ['ok', 'Merged'], running: ['info', 'Working'], stopped: ['', 'Stopped'], discarded: ['', 'Discarded'], queued: ['', 'Queued'] }

/** Notice when nobody has looked for a while. */
export function watch() {
  const t = now(), last = +localStorage.looked || t
  if (document.hidden) return
  if (t - last > GONE) S.away = { from: last, to: t }
  localStorage.looked = t
}
export function recap() {
  if (!S.away) return ''
  const { from, to } = S.away, moved = mine().filter(t => t.phases.some(p => p[0] > from && p[0] < to + 5))
  const facts = S.notes.filter(n => n.t > from && n.t < to && n.kind === 'learned').length, talks = S.room.filter(e => e.t > from && e.t < to && e.kind === 'ask').length
  if (!moved.length && !facts) return ''
  const n = s => moved.filter(t => t.state === s).length
  const sum = [n('review') && `${n('review')} finished`, n('waiting') && `${n('waiting')} waiting for you`, n('failed') && `${n('failed')} failed`, talks && `${many(talks, 'question')} between agents`, facts && `${many(facts, 'new fact')} about the project`].filter(Boolean)
  const rank = ['waiting', 'failed', 'review', 'running']
  const l = moved.sort((a, b) => (rank.indexOf(a.state) + 9) % 9 - (rank.indexOf(b.state) + 9) % 9)
  return h`<section class="recap" data-k="recap"><header>${icon('clock')}<b>While you were away</b><span class="mute">${dur(to - from)}${sum.length ? ': ' + sum.join(', ') : ''}</span><button class="btn quiet small push" data-act="seenaway" aria-label="Close">${icon('x')}</button></header>
    <div>${l.slice(0, 6).map(t => h`<a data-k="${t.id}" href="#/task/${t.id}/${t.state === 'review' ? 'review' : 'talk'}">${face(t)}<span class="cut">${t.title}</span><span class="mute small cut">${t.state === 'review' ? (t.final || '').split('\n')[0] : t.state === 'failed' ? t.error : t.doing ? doing(t.doing) : ''}</span>${badge(...(NOW[t.state] || ['', STATE[t.state]]))}</a>`)}</div></section>`
}

// ---- the card
// When it opens, stays and closes follows affectUI's Hover Card (MIT, see licenses.txt), written again without React:
// it waits before it opens, stays while the pointer is on its way into it, opens for the keyboard too,
// closes with Escape or a press elsewhere, never opens for touch, and lies above everything else.
const OPEN = 420, CLOSE = 260
const card = Object.assign(document.createElement('div'), { id: 'antcard', popover: 'manual' })
document.body.append(card)
let timer = 0, on = null, next = null, way = null, blocked = false, drawn = ''
const isOpen = () => card.matches(':popover-open')
const later = (f, ms) => { clearTimeout(timer); timer = setTimeout(f, ms) }
const shut = () => { clearTimeout(timer); way = null; on = next = null; if (isOpen()) card.hidePopover() }
const stay = () => { clearTimeout(timer); way = null }
/** The smallest shape around some points, and whether a point lies in it. */
function hull(p) {
  p = p.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1])
  const turn = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]), half = l => { const o = []; for (const q of l) { while (o.length > 1 && turn(o.at(-2), o.at(-1), q) <= 0) o.pop(); o.push(q) } return o.slice(0, -1) }
  return [...half(p), ...half(p.reverse())]
}
const inside = (l, x, y) => l.every((a, i) => { const b = l[(i + 1) % l.length]; return (b[0] - a[0]) * (y - a[1]) - (b[1] - a[1]) * (x - a[0]) >= -1 })
const target = e => e.target.closest?.('[data-ant]')
document.addEventListener('pointerover', e => {
  if (e.pointerType === 'touch') return
  if (card.contains(e.target) || isOpen() && e.target.closest?.('.drop')) return stay()
  const el = target(e)
  if (!el) { if (!isOpen()) { clearTimeout(timer); next = null } blocked = false; return }
  if (el === on) return stay()
  if (blocked || el === next) return
  if (way && inside(way, e.clientX, e.clientY)) return
  next = el; later(() => show(el), isOpen() ? 160 : wants(el) ? 140 : OPEN)
})
document.addEventListener('pointerout', e => {
  if (!isOpen() || e.pointerType === 'touch') return
  const from = card.contains(e.target) ? card : on?.contains(e.target) ? on : null, to = e.relatedTarget
  if (!from || to && (card.contains(to) || on?.contains(to) || to.closest?.('.drop')) || card.contains(document.activeElement)) return
  if (from === on) { const r = card.getBoundingClientRect(); way = hull([[e.clientX, e.clientY], [r.left, r.top], [r.right, r.top], [r.right, r.bottom], [r.left, r.bottom]]) } else later(shut, CLOSE)
})
document.addEventListener('pointermove', e => { if (way && !inside(way, e.clientX, e.clientY)) { way = null; if (!next || next === on) later(shut, CLOSE) } }, { passive: true })
document.addEventListener('pointerdown', e => { if (card.contains(e.target) || e.target.closest?.('.drop')) return; blocked = !!target(e); shut() }, true)
document.addEventListener('focusin', e => { const el = target(e); if (el?.matches(':focus-visible')) { next = el; later(() => show(el), OPEN) } else if (isOpen() && !card.contains(e.target) && e.target !== document.body) shut() })
addEventListener('keydown', e => { if (e.key === 'Escape' && isOpen()) { e.preventDefault(); e.stopPropagation(); const back = card.contains(document.activeElement) && on; shut(); back?.focus?.({ preventScroll: true }) } }, true)
addEventListener('scroll', e => { if (isOpen() && !card.contains(e.target)) place() }, true)
addEventListener('resize', () => isOpen() && place())
addEventListener('hashchange', shut)

/** What waits for you behind this element: one task's request, or with * the one that has waited longest. */
const wants = el => el.dataset.ant === '*' ? queue()[0] : queue().find(x => x.t.id === el.dataset.ant)
function show(el) {
  if (!wants(el) && !S.tasks[el.dataset.ant] || !el.isConnected) return
  on = el; next = null; drawn = ''; way = null
  if (isOpen()) card.hidePopover()
  paintCard(); card.showPopover(); place()
}
/** While it is open it keeps up with the agent. */
/** Finished work, said briefly: who, what came out, and the one thing to do. */
function finished({ t, key, at }, more) {
  const add = t.changed.reduce((a, f) => a + f.add, 0), del = t.changed.reduce((a, f) => a + f.del, 0), [c, v] = verdict(t.verdict, t.changed.length)
  return h`<section class="next fin2" data-k="fin2"><header>${plat(t).mark}<b>${t.call}</b><span>finished ${since(at, 'ago')}</span></header>
    <div class="prose md">${md(t.final)}</div>
    ${t.changed.length ? h`<p class="fin3">${many(t.changed.length, 'file')}${add + del ? h` ${grew(add, del)}` : ''}<span class="${c}">${v}</span></p>` : ''}
    ${t.clash.map(c => h`<p class="fin3">Also changed by ${c.call}: ${c.paths.join(', ')}</p>`)}
    <footer><a href="#/task/${t.id}/review">${t.changed.length ? 'Review the change' : 'Read the answer'}</a>${more ? h`<button data-act="skip" data-key="${key}">Later</button>` : ''}</footer></section>`
}
export function paintCard() {
  if (!on) return
  const x = wants(on), t = x?.t || S.tasks[on.dataset.ant]
  if (!t || !on.isConnected && isOpen()) return shut()
  // It can be answered here, without going to its page.
  card.toggleAttribute('data-ask', !!x)
  if (x) { drawn = ''; if (!card.querySelector('.next')) card.innerHTML = ''; const n = queue().length; const more = on.dataset.ant === '*' ? n - 1 : 0; patch(card, x.kind === 'review' ? finished(x, more) : ask(x, more)); return isOpen() ? place() : null }
  const n = k => t.changed.reduce((a, f) => a + f[k], 0), told = S.notes.filter(x => x.task === t.id && x.kind === 'learned').length, read = S.notes.filter(x => x.read.includes(t.id)).length, busy = ['running', 'waiting'].includes(t.state)
  const s = String(h`<div class="row">${face(t, true)}<div style="flex:1;min-width:0"><b class="cut block">${t.call}</b><span class="mute small cut block">${plat(t).name}${t.model ? `, ${t.model}` : ''}</span></div><span class="push">${badge(...(NOW[t.state] || ['', t.state]))}</span></div><p>${t.title}</p>${t.doing && busy ? h`<p class="mute small cut">${brief(t)}</p>` : ''}
    <dl><div><dt>At work</dt><dd>${dur(spent(t, 'running'))}</dd></div><div><dt>Changed</dt><dd>${t.changed.length ? grew(n('add'), n('del')) : 'Nothing'}</dd></div><div><dt>Told the team</dt><dd>${told}</dd></div><div><dt>Learned</dt><dd>${read}</dd></div></dl>
    <div class="go2"><a class="btn small" href="#/task/${t.id}/talk">Open chat</a>${t.changed.length ? h`<a class="btn small" href="#/task/${t.id}/review">See the changes</a>` : h`<a class="btn small" href="#/task/${t.id}/trace">See the steps</a>`}</div>`)
  if (s !== drawn && !(getSelection().toString() && card.contains(getSelection().anchorNode))) { card.innerHTML = s; drawn = s }
}
function place() {
  if (!on?.isConnected) return shut()
  const r = on.getBoundingClientRect(), w = card.offsetWidth, k = card.offsetHeight, up = r.bottom + 8 + k > innerHeight - 8 && r.top - k - 8 > 8, x = Math.max(8, Math.min(innerWidth - w - 8, r.left - 6)), y = up ? r.top - k - 8 : Math.min(innerHeight - k - 8, r.bottom + 8)
  if (r.bottom < 0 || r.top > innerHeight) return shut()
  card.style.left = x + 'px'; card.style.top = Math.max(8, y) + 'px'
  card.style.setProperty('--ox', Math.max(0, Math.min(w, r.left + r.width / 2 - x)) + 'px'); card.style.setProperty('--oy', up ? '100%' : '0'); card.style.setProperty('--sy', up ? '4px' : '-4px')
}
