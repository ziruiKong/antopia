// The agents at work in a file: each has a cursor of its own on the lines it touches. What it replaces is struck
// out, what it writes appears letter by letter. For a finished file the same can be played again.
import { h, icon } from './core.js'
import { S, all, changed, plat } from './store.js'
import { arrow, spent } from './herd.js'
import { tint } from './ant.js'

const calm = matchMedia('(prefers-reduced-motion:reduce)')
export const P1 = { on: '', stop: null }
const seen = new Map()
const wait = ms => new Promise(r => setTimeout(r, ms))
const rowsOf = el => Object.fromEntries([...el.querySelectorAll('.cl[data-n]')].map(x => [x.dataset.n, x]))
/** The edits of a file, one after the other: which lines went, which came, and after which line that is. */
export function edits(id, path) {
  const out = []
  for (const k of S.diff[id]?.files.find(f => f.path === path)?.hunks || []) {
    let e = null, last = 0
    for (const [s, , b, w] of k.lines) {
      if (s === ' ') { e = null; last = b; continue }
      if (!e) out.push(e = { del: [], add: [], at: last })
      s === '+' ? (e.add.push(b), last = b) : e.del.push(w)
    }
  }
  return out
}
/** Struck-out lines, placed before the ones that took their place. */
export function strike(el, list) {
  const rows = rowsOf(el)
  for (const e of list) {
    if (!e.del.length) continue
    const next = rows[e.add[0]] || rows[e.at]?.nextElementSibling || null, box = document.createElement('div')
    box.className = 'gone1'
    box.innerHTML = String(h`${e.del.map(w => h`<div class="cl d"><span></span><span>${w || ' '}</span></div>`)}`)
    next ? next.before(box) : el.append(box)
    e.box = box
  }
}
const label = (t, say) => arrow(t.call, tint(t.call), say, spent(t))
const DOES = { Read: 'Reading', Edit: 'Editing', MultiEdit: 'Editing', Write: 'Writing' }
const say = (t, line) => DOES[t.doing?.name] ? DOES[t.doing.name] + (line ? ` line ${line}` : '') : t.thinking ? 'Thinking' : 'Working'
/** Everyone who has this file in hand: the owner of the panel, and others in the same project. */
function who(t, path) {
  const near = all().filter(x => x !== t && x.repo === t.repo && x.state === 'running' && (x.doing?.label === path || x.changed.some(c => c.path === path)))
  return [...t.state === 'running' && (t.changed.some(c => c.path === path) || t.doing?.label === path) ? [t] : [], ...near].slice(0, 4)
}
function put(cur, el, row, end) {
  const r = row.lastElementChild.getBoundingClientRect(), o = el.getBoundingClientRect(), g = document.createRange()
  g.selectNodeContents(row.lastElementChild)
  const q = [...g.getClientRects()].at(-1) || r, x = Math.min((end ? q.right : r.left + 60) - o.left + 3, el.parentElement.clientWidth + el.parentElement.scrollLeft - 210), y = (end ? q.top : r.top) - o.top + 9
  cur.style.translate = `${Math.max(46, x).toFixed(1)}px ${y.toFixed(1)}px`
}
/** Called after each drawing of the panel. `t` owns it; `el` holds the lines. */
export function cursors(t, el, path) {
  const layer = el.nextElementSibling
  layer.style.top = el.offsetTop + 'px'
  if (P1.on) return
  const list = path && el.children.length ? who(t, path) : [], rows = rowsOf(el), have = new Set(list.map(x => x.id))
  for (const c of [...layer.children]) if (!have.has(c.dataset.id)) c.remove()
  list.forEach((x, i) => {
    let c = [...layer.children].find(c => c.dataset.id === x.id)
    const last = x === t ? edits(t.id, path).at(-1) : null, word = say(x, last?.add.at(-1)), key = word + x.state
    if (!c) { layer.insertAdjacentHTML('beforeend', label(x, word)); c = layer.lastElementChild; c.dataset.id = x.id; c.key = key }
    if (c.key !== key) { c.key = key; c.querySelector('small').textContent = word }
    c.classList.add('busy1')
    const e = x === t ? edits(t.id, path).at(-1) : null, n = e?.add.at(-1) || e?.at || Math.min(el.children.length, 3 + i * 4), row = rows[n] || el.querySelector('.cl[data-n]')
    if (row) put(c, el, row, !!e)
  })
  // New lines of an agent at work are written before your eyes, once.
  const id = t.id + '|' + path, now = edits(t.id, path).flatMap(e => e.add), was = seen.get(id)
  seen.set(id, new Set(now))
  if (was && t.state === 'running' && !calm.matches && !document.hidden) { const fresh = now.filter(n => !was.has(n)); if (fresh.length && fresh.length < 40) fresh.forEach((n, i) => rows[n] && type(rows[n], i * 90)) }
}
function type(row, delay = 0) {
  const w = row.lastElementChild, n = Math.max(1, w.textContent.length)
  return w.animate([{ clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0 0 0 0)' }], { duration: Math.min(900, 120 + n * 16), delay, easing: `steps(${Math.min(60, n)})`, fill: 'backwards' })
}
/** Plays the edits of a file from first to last. A second press ends it. */
export async function play(t, path) {
  if (P1.on) { P1.stop?.(); return }
  const el = document.getElementById('fcode'), list = edits(t.id, path)
  if (!el || !list.length || calm.matches) return
  const layer = el.nextElementSibling, rows = rowsOf(el), boxes = [...el.querySelectorAll('.gone1')]
  let over = false
  P1.on = t.id + '|' + path; P1.stop = () => { over = true }
  layer.innerHTML = label(t, 'Reading'); const c = layer.firstElementChild, small = c.querySelector('small'), scroll = el.parentElement
  changed()
  const adds = list.flatMap(e => e.add).map(n => rows[n]).filter(Boolean)
  adds.forEach(r => r.classList.add('yet')); boxes.forEach(b => b.classList.add('yet'))
  put(c, el, rows[Math.max(1, list[0].at)] || el.querySelector('.cl[data-n]'), true)
  let k = 0
  for (const e of list) {
    if (over || !el.isConnected) break
    const box = boxes.find(b => e.box === b) || (e.del.length ? boxes[k++] : null), first = rows[e.add[0]] || rows[e.at]
    if (first) { const y = first.offsetTop; if (y < scroll.scrollTop + 40 || y > scroll.scrollTop + scroll.clientHeight - 120) scroll.scrollTo({ top: Math.max(0, y - scroll.clientHeight / 3), behavior: 'smooth' }) }
    if (box) {
      box.classList.replace('yet', 'before'); small.textContent = 'Replacing'
      for (const r of box.children) { put(c, el, r, true); await wait(260); r.classList.add('cut1'); await wait(200); if (over) break }
      box.classList.remove('before')
    }
    small.textContent = 'Writing'
    for (const n of e.add) {
      const r = rows[n]; if (!r || over) break
      r.classList.remove('yet')
      const a = type(r), w = r.lastElementChild, from = w.getBoundingClientRect(), o = el.getBoundingClientRect(), g = document.createRange()
      g.selectNodeContents(w)
      const q = [...g.getClientRects()].at(-1) || from
      c.style.transitionDuration = '.09s'; c.style.translate = `${from.left - o.left + 2}px ${from.top - o.top + 9}px`
      await wait(80)
      c.style.transitionDuration = a.effect.getTiming().duration + 'ms'; c.style.transitionTimingFunction = 'linear'
      c.style.translate = `${q.right - o.left + 3}px ${q.top - o.top + 9}px`
      await a.finished.catch(() => {}); c.style.transitionDuration = c.style.transitionTimingFunction = ''
    }
    await wait(over ? 0 : 320)
  }
  el.querySelectorAll('.yet,.before').forEach(x => x.classList.remove('yet', 'before')); el.querySelectorAll('.cut1').forEach(x => x.classList.remove('cut1'))
  layer.innerHTML = ''; P1.on = ''; P1.stop = null
  changed()
}
export const playButton = (t, path) => edits(t.id, path).length ? h`<button class="tool" data-act="playfile" data-id="${t.id}" data-path="${path}" aria-pressed="${!!P1.on}" title="${P1.on ? 'Stop' : `Watch ${t.call} write this`}" aria-label="${P1.on ? 'Stop' : 'Watch the edits'}">${icon(P1.on ? 'stop' : 'play')}</button>` : ''
