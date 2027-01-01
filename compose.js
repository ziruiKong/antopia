// Writing to an agent: @ finds a file, / a skill or a ready-made request, arrow up what you sent before.
import { get, h, icon, post, toast, raw } from './core.js?v=6fda234961'
import { PICK, have, lift, says, spoken } from './skills.js?v=8388e1888e'
import { S, changed } from './store.js?v=c024a580d3'

const READY = [
  ['Run the tests', 'Run the whole test suite after your last edit, and tell me exactly what passed and what failed.'],
  ['Explain the change', 'Explain what you changed and why, file by file. Do not edit anything.'],
  ['Look for problems', 'Read your own change as a strict reviewer. List the problems with file and line, worst first. Do not edit anything.'],
  ['Make it smaller', 'Look at your change again and remove whatever the task does not need. Keep the tests passing.'],
  ['Add a test', 'Add a test that fails without your change and passes with it, then run the suite.'],
]
const load = k => { try { return JSON.parse(localStorage[k] || '[]') } catch { return [] } }
const keep = (k, v) => { localStorage[k] = JSON.stringify(v) }
/** Remember what was sent, for arrow up. */
export function sent(text) { keep('sent', [text, ...load('sent').filter(x => x !== text)].slice(0, 40)) }

export const tools = id => h`<span class="ctools"><button type="button" data-act="insert" data-to-field="${id}" data-v="@" aria-label="Mention a file" title="Mention a file, @">${icon('at')}</button><button type="button" data-act="insert" data-to-field="${id}" data-v="/" aria-label="Skills and ready-made requests" title="Skills and ready-made requests, /">${icon('skill')}</button></span>`

const box = Object.assign(document.createElement('div'), { id: 'finder', className: 'glass', hidden: true })
box.setAttribute('role', 'listbox')
document.body.append(box)
let field = null, items = [], at = 0, from = 0, back = -1
const files = {}
/** Your own commands and the project's: files, read again when they may have changed. */
const CM = {}
export async function commands(repo, now) { const c = CM[repo || '']; if (!S.terms) return []; if (!now && c && Date.now() - c.at < 4000) return c.l; const l = await get('commands' + (repo ? '?repo=' + encodeURIComponent(repo) : '')).catch(() => get('commands').catch(() => [])); CM[repo || ''] = { l, at: Date.now() }; return l }

function shut() { box.hidden = true; items = []; field = null }
function show() {
  box.innerHTML = String(items.length ? h`${items.map((x, i) => h`<button type="button" role="option" aria-selected="${i === at}" data-i="${i}">${icon(x.icon)}<span class="cut"><b>${x.name}</b> <span class="mute">${x.more}</span></span>${x.own ? h`<i data-drop="${x.name}" title="Remove">${icon('x')}</i>` : ''}</button>`)}` : h`<p class="mute small">No file by that name</p>`)
  box.hidden = false
  const r = field.getBoundingClientRect(), w = Math.max(280, Math.min(460, r.width))
  box.style.width = w + 'px'
  box.style.left = Math.min(r.left, innerWidth - w - 10) + 'px'
  const up = r.top > box.offsetHeight + 16
  box.style.top = (up ? r.top - box.offsetHeight - 8 : r.bottom + 8) + 'px'
  box.querySelector('[aria-selected=true]')?.scrollIntoView({ block: 'nearest' })
}
/** The letters of what you typed, in order; a hit in the file's own name comes first. */
function match(path, q) {
  const p = path.toLowerCase(), name = p.slice(p.lastIndexOf('/') + 1)
  if (!q) return p.split('/').length
  if (name.startsWith(q)) return 0
  if (name.includes(q)) return 1
  if (p.includes(q)) return 2
  let i = 0
  for (const c of p) if (c === q[i]) i++
  return i === q.length ? 4 + p.length / 100 : -1
}
const skilled = async q => (await have()).filter(x => x.on && (!q || (x.name + ' ' + x.name.replace(/-/g, ' ')).toLowerCase().includes(q))).slice(0, 12).map(x => ({ icon: 'skill', name: x.name, more: x.text.slice(0, 110), text: says(x) }))
/** With words already written, a skill goes in front of them. */
async function front(el) {
  field = el; at = 0
  const l = await skilled('')
  if (field !== el) return
  items = l.map(x => ({ ...x, front: true })); l.length ? show() : (shut(), toast('No skills yet. Find some on the Skills page'))
}
async function look(el) {
  const head = el.value.slice(0, el.selectionStart), f = head.match(/(?:^|\s)@([\w./-]*)$/), s = head.match(/^\/([\w .:-]{0,40})$/)
  if (!f && !s) return shut()
  field = el; at = 0
  if (s) {
    from = 0
    const q = s[1].toLowerCase(), own = load('prompts'), [sk, cm] = await Promise.all([skilled(q), commands(el.dataset.repo)])
    if (field !== el || !el.value.startsWith('/')) return
    items = [...cm.filter(x => x.name.toLowerCase().includes(q)).map(x => ({ icon: 'slash', name: '/' + x.name, more: [x.hint, x.about].filter(Boolean).join('  '), text: '/' + x.name + ' ' })), ...sk, ...[...own.map(([n, t]) => ({ name: n, text: t, own: true })), ...READY.map(([n, t]) => ({ name: n, text: t }))].filter(x => x.name.toLowerCase().includes(q)).map(x => ({ ...x, icon: x.own ? 'star' : 'list', more: x.text.replace(/\s+/g, ' ').slice(0, 90) }))]
    return items.length ? show() : shut()
  }
  const repo = el.dataset.repo, q = f[1].toLowerCase()
  from = head.length - f[1].length - 1
  if (!repo) return shut()
  // An open task has files of its own, some of them new; they are read again each time you start a mention.
  const task = el.dataset.task, key = task || repo
  if (!files[key] || task && !q) try { files[key] = await get(task ? 'tree?id=' + task : 'files?repo=' + encodeURIComponent(repo)) } catch { files[key] = [] }
  if (field !== el) return
  items = files[key].map(p => [match(p, q), p]).filter(x => x[0] >= 0).sort((a, b) => a[0] - b[0] || a[1].length - b[1].length).slice(0, 8)
    .map(([, p]) => ({ icon: 'file', name: p.split('/').pop(), more: p.split('/').slice(0, -1).join('/'), text: '`' + p + '` ' }))
  show()
}
function take(i) {
  const x = items[i], el = field
  if (!x) return
  if (x.front) { el.setRangeText(x.text, 0, 0); el.setSelectionRange(el.value.length, el.value.length) }
  else el.setRangeText(x.text, from, el.selectionStart, 'end')
  shut(); el.focus()
  el.dispatchEvent(new Event('input', { bubbles: true }))
}
const boxOf = el => el.dataset.task ? 'msg' + el.dataset.task : el.id
// A skill picked with /, or in an old message, leaves the words and stands in front of them.
document.addEventListener('input', e => {
  const el = e.target
  if (!ours(el)) return
  const v = lift(boxOf(el), el.value)
  if (v !== el.value) { el.value = v; el.setSelectionRange(v.length, v.length); setTimeout(changed) }
}, true)
const ours = el => el?.matches?.('textarea[data-repo]')
document.addEventListener('input', e => { if (ours(e.target)) { back = -1; look(e.target) } })
addEventListener('hashchange', () => { if (!field?.isConnected || document.activeElement !== field) shut() })
document.addEventListener('focusout', e => { if (e.target === field) setTimeout(() => { if (document.activeElement !== field) shut() }, 120) })
box.addEventListener('pointerdown', e => {
  e.preventDefault()
  const x = e.target.closest('[data-drop]')
  if (x) { keep('prompts', load('prompts').filter(p => p[0] !== x.dataset.drop)); return look(field) }
  const b = e.target.closest('[data-i]'); if (b) take(+b.dataset.i)
})
document.addEventListener('keydown', e => {
  const el = e.target
  if (!ours(el) || e.isComposing) return
  const stop = () => { e.preventDefault(); e.stopImmediatePropagation() }
  if (!box.hidden && field === el) {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { stop(); at = (at + (e.key === 'ArrowDown' ? 1 : -1) + items.length) % (items.length || 1); return show() }
    if ((e.key === 'Enter' || e.key === 'Tab') && items.length) { stop(); return take(at) }
    if (e.key === 'Escape') { stop(); return shut() }
  }
  if (e.key === 'Backspace' && PICK[boxOf(el)] && !el.selectionStart && !el.selectionEnd) { stop(); delete PICK[boxOf(el)]; return changed() }
  const old = load('sent')
  if ((e.key === 'ArrowUp' && (!el.value || back >= 0 && old[back] === spoken(boxOf(el), el.value)) || e.key === 'ArrowDown' && back >= 0) && old.length) {
    const n = back + (e.key === 'ArrowUp' ? 1 : -1)
    if (n >= old.length) return
    stop()
    delete PICK[boxOf(el)]; el.value = n < 0 ? '' : old[n]
    changed()
    el.dispatchEvent(new Event('input', { bubbles: true }))
    back = n; shut()
  }
}, true)

export function insert(id, v) {
  const el = document.getElementById(id)
  if (!el) return
  el.focus()
  if (v === '/') { if (el.value.trim() && !el.value.startsWith('/')) return front(el); el.value = '/' ; el.setSelectionRange(1, 1) }
  else el.setRangeText((el.selectionStart && !/\s/.test(el.value[el.selectionStart - 1]) ? ' ' : '') + v, el.selectionStart, el.selectionEnd, 'end')
  el.dispatchEvent(new Event('input', { bubbles: true }))
}
export async function save(text) {
  const name = text.split('\n')[0].slice(0, 40), slug = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '')
  if (S.terms && slug) try { const r = await post('command', { name: slug, text }); return toast(`Kept as /${r.name}`) } catch { }
  keep('prompts', [[name, text], ...load('prompts').filter(p => p[0] !== name)].slice(0, 30))
  toast('Kept. Type / in an empty message to use it again')
}

/** Everything that goes into a message besides words, behind one plus. */
export const P2 = { on: '' }
const ink = d => raw(`<svg class="i" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`)
export const plus = (field, file = true) => h`<span class="anchor pl1" data-k="plus"><button type="button" class="pl2" data-act="plusopen" data-v="${field}" aria-expanded="${P2.on === field}" aria-label="Add" title="Files, mentions and skills">${ink('<path d="M12 5v14M5 12h14"/>')}</button>
  ${P2.on === field ? h`<div class="pl3" role="menu">${file ? h`<button type="button" role="menuitem" data-act="attach" data-v="${field === 'msg' ? file : field}" data-to-field="${field}">${icon('clip')}Attach files</button>` : ''}${field === 'scoutmsg' ? '' : h`<button type="button" role="menuitem" data-act="insert" data-to-field="${field}" data-v="@">${icon('at')}${field === 'roommsg' ? 'Name someone' : 'Mention a file'}<kbd>@</kbd></button>`}${['roommsg', 'scoutmsg'].includes(field) ? '' : h`<button type="button" role="menuitem" data-act="insert" data-to-field="${field}" data-v="/">${icon('skill')}Use a skill<kbd>/</kbd></button>`}</div>` : ''}</span>`
