// The menu of the right mouse button: on a tab, and on a note wherever its name stands.
import { h, icon, patch, toast } from './core.js?v=d3e30099f3'
import { changed } from './store.js?v=7a4e8536ff'
import { beside } from './split.js?v=63e6fe13f0'
import { NOTE, V, noteAt } from './vault.js?v=a7da295bd3'
import { TABS } from './tabs.js?v=9d3c3bc3ee'

let box = null, items = [], back = null
const enc = encodeURIComponent
const win = to => open(location.pathname + to, '_blank', `popup,width=${Math.min(1200, screen.availWidth - 80)},height=${Math.min(860, screen.availHeight - 80)}`)
const copied = (s, w) => navigator.clipboard.writeText(s).then(() => toast(w + ' copied')).catch(() => toast('It could not be copied', true))
export function shutMenu() { if (!box) return; box.remove(); box = null; if (back?.isConnected) back.focus({ preventScroll: true }) }

/** What can be done with a note. */
function ofNote(p) {
  const n = V.d?.notes.find(x => x.p === p), name = NOTE.title(p), t = `#/data/`, full = (V.d.root + '/' + p).replace(/\//g, V.d.root.includes('\\') ? '\\' : '/')
  const near = [...new Set([...(n?.to || []).filter(x => x[0] !== '?' && /\.md$/i.test(x)), ...V.d.notes.filter(x => x.to.includes(p)).map(x => x.p)])].slice(0, 30)
  const dirs = ['', ...V.d.folders].filter(f => f !== NOTE.folder(p) && !f.startsWith('Library')).slice(0, 300), rest = V.d.notes.filter(x => x.p !== p && !x.p.startsWith('Library/')).sort((a, b) => b.t - a.t).slice(0, 600)
  return [
    [['cols', 'Split right', () => beside(noteAt(p))], ['rows', 'Split down', () => beside(noteAt(p), true)], ['out', 'Open in a new window', () => win(noteAt(p))], ['link', 'Linked notes', near.map(x => ['doc', NOTE.title(x), () => location.hash = noteAt(x)]), near.length]],
    [['parts', 'Structured reading', () => location.hash = t + 'read/' + enc(p)], ['side', 'Structured reading beside', () => { location.hash = noteAt(p); beside(t + 'read/' + enc(p), false, 'read') }], ['tree', 'Mind map beside', () => { location.hash = noteAt(p); beside(t + 'tree/' + enc(p), false, 'tree') }], ['say1', 'Read aloud', () => NOTE.say(p)]],
    [['pen', 'Rename', () => NOTE.rename(p)], ['folder', 'Move to', dirs.map(f => ['folder', f || V.d.name, () => NOTE.moved(p, (f ? f + '/' : '') + p.split('/').pop())])], ['twin', 'Duplicate', () => NOTE.twin(p)], ['relay', 'Merge into', rest.map(x => ['doc', NOTE.title(x.p), () => NOTE.merge(p, x.p)])], ['list', 'Add a property', () => NOTE.prop(p)], ['star', NOTE.pinned(p) ? 'Take off the top' : 'Keep on top', () => NOTE.pin(p)]],
    [['search', 'Find and replace', () => NOTE.find(p)], ['send', 'Give it to an agent', () => NOTE.ask(p)], ['file', 'Print or save as PDF', () => NOTE.print(p)]],
    [['copy', 'Copy', [['link', 'Link', () => copied(`[[${name}]]`, 'The link')], ['folder', 'Path', () => copied(full, 'The path')], ['doc', 'Text', () => NOTE.text(p).then(s => copied(s, 'The text'))]]], ['full', 'Open in its own program', () => NOTE.outside(p)], ['grid', 'Show the file', () => NOTE.reveal(p)]],
    [['trash', 'Move to the bin', () => NOTE.drop(p), 0, 'bad']],
  ]
}
/** What can be done with a tab, whatever it shows. */
function ofTab(i) {
  const o = TABS.at(i), n = TABS.count(), p = o.at === 'note' ? o.id : '', shut = f => () => TABS.shut(f), split = down => () => { TABS.leave(i); beside(o.hash, down) }
  const l = [[['x', 'Close', shut((x, k) => k === i)], ['x', 'Close the others', shut((x, k) => k !== i && !x.pin), n > 1], ['right', 'Close to the right', shut((x, k) => k > i && !x.pin), i < n - 1], ['x', 'Close all', shut(x => !x.pin)]], [['pin', o.pin ? 'Unpin' : 'Pin', () => TABS.pin(i)]]]
  if (p && V.d) return [...l, ...ofNote(p)]
  return [...l, [['cols', 'Split right', split(false)], ['rows', 'Split down', split(true)], ['out', 'Open in a new window', () => win(o.hash)]], [['copy', 'Copy the name', () => copied(TABS.name(o), 'The name')], ...(TABS.url(o) ? [['link', 'Copy the address', () => copied(TABS.url(o), 'The address')]] : [])]]
}
const row = ([ic, w, does, some, cls], k) => some === 0 && cls !== 'bad' || some === false ? '' : h`<button type="button" role="menuitem" data-m="${k}" class="${cls || ''}" ${Array.isArray(does) ? h`aria-haspopup="menu" aria-expanded="false" ${does.length ? '' : 'disabled'}` : ''}>${icon(ic)}<span class="cut">${w}</span>${Array.isArray(does) ? icon('right') : ''}</button>`
function sheet(sets, x, y, root) {
  const n = document.createElement('div'); n.className = 'mn'; n.setAttribute('role', 'menu'); const k0 = items.length; let k = k0
  const drawn = sets.map(s => s.map(i => { items.push(i); return row(i, k++) })).filter(s => s.some(Boolean))
  patch(n, h`${root === box && box.firstChild && k - k0 > 12 ? h`<input type="text" placeholder="Find" aria-label="Find" autocomplete="off" spellcheck="false">` : ''}${drawn.map((s, i) => h`${i ? h`<hr>` : ''}${s}`)}`); root.append(n)
  const r = n.getBoundingClientRect(); n.style.left = Math.max(6, Math.min(x, innerWidth - r.width - 6)) + 'px'; n.style.top = Math.max(6, Math.min(y, innerHeight - r.height - 6)) + 'px'
  const f = n.querySelector('input'); if (f) f.oninput = () => { const q = f.value.trim().toLowerCase(); for (const b of n.querySelectorAll('[data-m]')) b.hidden = !b.textContent.toLowerCase().includes(q) }
  return n
}
let sub = null, wait = 0
function under(b) {
  if (sub?._b === b) return; sub?._b.setAttribute('aria-expanded', 'false'); sub?.remove(); sub = null; const does = b && items[b.dataset.m][2]; if (!Array.isArray(does) || !does.length) return
  const r = b.getBoundingClientRect(); sub = sheet([does], r.right - 2, r.top - 6, box); if (sub.offsetLeft < r.right - 8) sub.style.left = Math.max(6, r.left - sub.offsetWidth + 2) + 'px'; sub._b = b; b.setAttribute('aria-expanded', 'true'); sub.querySelector('input')?.focus({ preventScroll: true })
}
function menu(sets, x, y) {
  shutMenu(); back = document.activeElement; items = []; sub = null; box = document.createElement('div'); box.className = 'mn0'; document.body.append(box); const m = sheet(sets, x, y, box)
  box.onpointerover = e => { const b = e.target.closest('[data-m]'); if (!b) return; clearTimeout(wait); if (b.parentNode === m) wait = setTimeout(() => box && under(b), 110); if (!sub?.querySelector('input') || b.parentNode !== sub) b.focus({ preventScroll: true }) }
  box.onclick = e => { const b = e.target.closest('[data-m]'); if (!b) return; const f = items[b.dataset.m][2]; if (Array.isArray(f)) return under(b); shutMenu(); back = null; Promise.resolve(f()).catch(e => toast(e.message, true)); changed() }
  box.onkeydown = e => {
    if (e.target.matches('input') && !['ArrowDown', 'ArrowUp', 'Escape', 'Enter'].includes(e.key)) return e.stopPropagation()
    if (e.target.matches('input') && e.key === 'Enter') { e.preventDefault(); return e.target.closest('.mn').querySelector('[data-m]:not([hidden])')?.click() }
    const at = document.activeElement, own = at?.closest('.mn') || m, l = [...own.querySelectorAll('[data-m]:not(:disabled):not([hidden])')], i = l.indexOf(at), k = e.key
    if (k === 'ArrowDown' || k === 'ArrowUp') l.at((i + (k === 'ArrowDown' ? 1 : i < 0 ? 0 : -1)) % l.length).focus()
    else if (k === 'ArrowRight' && own === m) { under(at); sub?.querySelector('[data-m]')?.focus() } else if (k === 'ArrowLeft' && sub) { const b = sub._b; under(null); b.focus() } else if (k === 'Escape') shutMenu(); else if (k.length === 1) l.find((x, j) => j > i && x.textContent.trim().toLowerCase().startsWith(k.toLowerCase()))?.focus(); else return
    e.preventDefault(); e.stopPropagation()
  }
  m.tabIndex = -1; m.focus({ preventScroll: true })
}
const noteOf = t => { const a = t.closest('a[href^="#/data/n/"],a[href^="#/note/"]'); return a ? decodeURIComponent(a.getAttribute('href').replace(/^#\/(data\/n|note)\//, '')) : t.closest('.vhead') ? V.at : '' }
document.addEventListener('contextmenu', e => {
  if (e.target.closest?.('.mn0')) return e.preventDefault()
  if (!e.target.closest || e.target.closest('input,textarea,[contenteditable]')) return
  const t = e.target.closest('.tab,.ful1'), i = t ? +t.querySelector('[data-i]')?.dataset.i : -1, p = t ? '' : noteOf(e.target)
  if (!(i >= 0) && !(p && V.d?.notes.some(n => n.p === p))) return
  e.preventDefault(); const r = (t || e.target).getBoundingClientRect(); menu(t ? ofTab(i) : ofNote(p), e.clientX || r.left + 12, e.clientY || r.bottom)
})
document.addEventListener('pointerdown', e => { if (box && !e.target.closest?.('.mn0')) shutMenu() }, true)
for (const n of ['unmenu', 'blur', 'resize', 'hashchange']) addEventListener(n, shutMenu)
