// Terminals: a shell or an agent's own program, as in any terminal, in the folder of a project or a task. Each is a tab.
import { MAC } from './keys.js?v=123a7032a5'
import { h, icon, post, toast } from './core.js?v=d3e30099f3'
import { S, changed, mark, usable } from './store.js?v=62200dc351'
import { Screen, VT } from './vt.js?v=b414409a1d'

export const TM = { repo: '', list: null }
const live = new Map()          // id → { vt, at, es, ended }: what each has written, kept while the page is open
const el = () => document.getElementById('vt'), one = id => (S.terms || []).find(t => t.id === id)
const folder = p => p.split(/[\\/]/).at(-1)
export const termName = id => { const t = one(id); return t ? t.name : 'Terminal' }
export const termSign = id => { const t = one(id); return t && t.what !== 'shell' && !t.what.startsWith('ssh:') ? mark(t.what) : icon('terminal') }
export const termGone = id => S.terms && !one(id)

let screen = null, on = '', keys = Promise.resolve(), wait = '', sizing
/** What is typed goes out in order; what comes while one is on its way goes together. */
function type(id, text) {
  if (!text) return
  if (wait) { wait += text; return }
  wait = text
  keys = keys.then(() => { const t = wait; wait = ''; return post('term', { do: 'type', id, text: t }) }).catch(e => { if (!live.get(id)?.ended) toast(e.message, true) })
}
function hear(id) {
  const x = live.get(id)
  if (x.es || x.ended) return
  const read = x.read ||= new TextDecoder(), es = x.es = new EventSource(`/api/term?id=${id}&from=${x.at}`)
  es.onmessage = e => {
    const [from, b64] = JSON.parse(e.data), raw = atob(b64), b = new Uint8Array(raw.length)
    for (let i = 0; i < raw.length; i++) b[i] = raw.charCodeAt(i)
    if (from > x.at) x.vt.write('\x1bc')          // what stood between is gone
    x.at = from + b.length
    x.vt.write(read.decode(b, { stream: true }))
    if (on === id) screen.want()
  }
  es.addEventListener('end', () => { es.close(); x.es = null; x.ended = true; changed() })
  es.onerror = () => { es.close(); x.es = null; if (!x.ended && on === id && one(id)) setTimeout(() => on === id && hear(id), 800) }
}
function fit() {
  const box = el(), x = live.get(on)
  if (!box || !x) return
  const [w, l] = screen.measure(), cols = Math.max(20, Math.floor((box.clientWidth - 36) / w)), rows = Math.max(5, Math.floor((box.clientHeight - 24) / l))
  if (cols === x.vt.cols && rows === x.vt.rows) return
  x.vt.size(cols, rows); screen.want()
  clearTimeout(sizing); sizing = setTimeout(() => post('term', { do: 'size', id: on, cols, rows }).catch(() => { }), 60)
}
const seen = new ResizeObserver(fit)
addEventListener('vtsize', fit)
/** Called after every drawing of the page: joins the screen to the terminal the page is at, or lets go. */
export function termAt(id) {
  const box = el()
  if (!id || !box) { if (on) { const x = live.get(on); x?.es?.close(); if (x) x.es = null; on = ''; seen.disconnect() } return }
  for (const k of live.keys()) if (!one(k)) { live.get(k).es?.close(); live.delete(k) }
  if (!one(id)) return
  if (on === id && screen?.el === box) return
  if (on && on !== id) { const x = live.get(on); x?.es?.close(); if (x) x.es = null }
  if (screen?.el !== box) { screen = new Screen(box); join(box) }
  on = id
  if (!live.has(id)) live.set(id, { vt: new VT(100, 30, t => type(id, t)), at: 0 })
  fit(); screen.attach(live.get(id).vt); hear(id)
  seen.disconnect(); seen.observe(box)
  document.getElementById('vtkeys')?.focus({ preventScroll: true })
}

const NAMED = { ArrowUp: 'A', ArrowDown: 'B', ArrowRight: 'C', ArrowLeft: 'D', Home: 'H', End: 'F' }, TILDE = { Insert: 2, Delete: 3, PageUp: 5, PageDown: 6, F5: 15, F6: 17, F7: 18, F8: 19, F9: 20, F10: 21, F11: 23, F12: 24 }, SS3 = { F1: 'P', F2: 'Q', F3: 'R', F4: 'S' }
/** What a key says to a program. */
export function said(e, mode) {
  const k = e.key, m = 1 + (e.shiftKey ? 1 : 0) + (e.altKey ? 2 : 0) + (e.ctrlKey ? 4 : 0)
  if (NAMED[k]) return m > 1 ? `\x1b[1;${m}${NAMED[k]}` : (mode.keys ? '\x1bO' : '\x1b[') + NAMED[k]
  if (TILDE[k]) return m > 1 ? `\x1b[${TILDE[k]};${m}~` : `\x1b[${TILDE[k]}~`
  if (SS3[k]) return m > 1 ? `\x1b[1;${m}${SS3[k]}` : '\x1bO' + SS3[k]
  if (k === 'Enter') return e.shiftKey || e.altKey ? '\x1b\r' : '\r'
  if (k === 'Backspace') return (e.altKey ? '\x1b' : '') + (e.ctrlKey ? '\x08' : '\x7f')
  if (k === 'Tab') return e.shiftKey ? '\x1b[Z' : '\t'
  if (k === 'Escape') return '\x1b'
  if (e.ctrlKey && !e.altKey && k.length === 1) {
    const c = k.toUpperCase().charCodeAt(0)
    if (c >= 64 && c < 96) return String.fromCharCode(c & 31)
    return { ' ': '\0', '/': '\x1f', '2': '\0', '6': '\x1e', '-': '\x1f' }[k] ?? ''
  }
  if (e.altKey && !e.ctrlKey && k.length === 1) return '\x1b' + k
  return ''
}
function paste(text) { const m = live.get(on)?.vt.mode; text = text.replace(/\r?\n/g, '\r').replaceAll('\x1b', ''); type(on, m?.paste ? `\x1b[200~${text}\x1b[201~` : text); screen.el.scrollTop = screen.el.scrollHeight }
/** What is marked, with the empty ends of the lines left out. */
const marked = () => { const s = getSelection(); return s.isCollapsed || !screen.el.contains(s.anchorNode) ? '' : s.toString().split('\n').map(l => l.trimEnd()).join('\n') }
function join(box) {
  const field = document.getElementById('vtkeys')
  let ime = false
  field.onkeydown = e => {
    if (e.isComposing || ime || e.key === 'Process') return
    const ctrl = e.ctrlKey && !e.altKey, k = e.key.toLowerCase(), pick = marked()
    if (MAC && e.metaKey && k === 'c' && pick) { e.preventDefault(); navigator.clipboard.writeText(pick); return }
    if (ctrl && k === '`' && !MAC || e.metaKey) return
    e.stopPropagation()
    if (!MAC && ctrl && (k === 'c' && (pick || e.shiftKey))) { e.preventDefault(); if (pick) { navigator.clipboard.writeText(pick); getSelection().removeAllRanges(); field.focus() } return }
    if (!MAC && ctrl && k === 'v') return            // the paste follows
    if (e.shiftKey && (e.key === 'PageUp' || e.key === 'PageDown')) { e.preventDefault(); box.scrollTop += (e.key === 'PageUp' ? -1 : 1) * box.clientHeight * .9; return }
    const t = said(e, live.get(on)?.vt.mode || {})
    if (!t) return
    e.preventDefault()
    if (live.get(on)?.ended) return
    getSelection().removeAllRanges(); type(on, t); box.scrollTop = box.scrollHeight
  }
  field.oninput = () => { if (ime) return; const v = field.value; field.value = ''; if (v && !live.get(on)?.ended) { type(on, v); box.scrollTop = box.scrollHeight } }
  field.addEventListener('compositionstart', () => { ime = true })
  field.addEventListener('compositionend', () => { ime = false; field.oninput() })
  field.onpaste = e => { e.preventDefault(); paste(e.clipboardData.getData('text/plain')) }
  const v = () => live.get(on)?.vt, cell = e => { const r = box.children[1].getBoundingClientRect(); return [Math.max(1, Math.min(v().cols, Math.floor((e.clientX - r.left) / screen.w) + 1)), Math.max(1, Math.min(v().rows, Math.floor((e.clientY - r.top) / screen.h) + 1))] }
  const tell = (b, e, end) => { const [x, y] = cell(e); type(on, v().mode.sgr ? `\x1b[<${b};${x};${y}${end ? 'm' : 'M'}` : x < 224 && y < 224 ? `\x1b[M${String.fromCharCode(32 + (end ? 3 : b), 32 + x, 32 + y)}` : '') }
  let down = -1
  box.onpointerdown = e => { if (v()?.mode.mouse && !e.shiftKey && e.button < 3) { e.preventDefault(); down = e.button; tell(down, e); field.focus({ preventScroll: true }) } }
  box.onpointermove = e => { if (down >= 0 && v()?.mode.mouse >= 1002) tell(32 + down, e) }
  box.onpointerup = e => { if (down >= 0) { tell(down, e, true); down = -1; return } if (!marked()) field.focus({ preventScroll: true }) }
  box.onwheel = e => {
    const m = v()
    if (!m || e.ctrlKey || !m.mode.mouse && !m.other) return
    e.preventDefault()
    const n = Math.max(1, Math.min(5, Math.round(Math.abs(e.deltaY) / 40)))
    for (let i = 0; i < n; i++) m.mode.mouse ? tell(e.deltaY < 0 ? 64 : 65, e) : type(on, said({ key: e.deltaY < 0 ? 'ArrowUp' : 'ArrowDown' }, m.mode))
  }
  box.oncontextmenu = e => { const t = marked(); if (t) { e.preventDefault(); navigator.clipboard.writeText(t); getSelection().removeAllRanges() } }
}

export async function openTerm(b) {
  const r = await post('term', { do: 'open', cols: 110, rows: 32, ...b }).catch(e => toast(e.message, true))
  if (r?.id) location.hash = '#/term/' + r.id
}
/** Closing its tab ends it. */
export const shutTerm = id => { S.terms = (S.terms || []).filter(t => t.id !== id); post('term', { do: 'close', id }).catch(() => { }) }
export const TERMACT = {
  termopen: (e, d) => openTerm({ what: d.v, repo: TM.repo || S.scope || undefined }),
  termtask: (e, d) => openTerm({ what: d.v, task: d.id, goon: d.on === '1' }),
  termagain: (e, d) => { const t = one(d.id); if (!t) return; post('term', { do: 'close', id: t.id }).catch(() => { }); openTerm(t.task ? { what: t.what, task: t.task } : { what: t.what, repo: t.repo || undefined }) },
  termfocus: () => document.getElementById('vtkeys')?.focus(),
}
/** Which program, in which folder; or the one that is open. */
export function term(id) {
  if (id) {
    const t = one(id)
    if (!t) return h`<div class="page tm0"><p class="tm5">This terminal is closed.</p><a class="btn" href="#/term">Open another</a></div>`
    return h`<div class="tm1" data-k="screen"><div id="vt" class="vt" data-own role="log" aria-label="${t.name}"></div><textarea id="vtkeys" aria-label="Type into ${t.name}" autocomplete="off" autocapitalize="off" spellcheck="false"></textarea>${t.ended ? h`<div class="tm4" role="status"><span>Ended</span><button class="btn" data-act="termagain" data-id="${t.id}">Start again</button></div>` : ''}</div>`
  }
  const l = [{ id: 'shell', name: navigator.platform.startsWith('Win') ? 'PowerShell' : 'Shell' }, ...S.agents.filter(a => usable(a) && !['deepseek', 'local', 'vibe', 'demo'].includes(a.id))], repos = S.settings.repos || []
  if (!repos.includes(TM.repo)) TM.repo = repos.includes(S.scope) ? S.scope : ''
  return h`<div class="page tm0"><label class="sel tm3">${icon('folder')}<select data-pick="termrepo" aria-label="Folder"><option value="">Home</option>${repos.map(r => h`<option value="${r}" ${r === TM.repo ? 'selected' : ''}>${folder(r)}</option>`)}</select>${icon('down')}</label>
    <div class="tm2">${l.map(a => h`<button data-act="termopen" data-v="${a.id}" data-k="${a.id}">${a.id === 'shell' ? icon('terminal') : mark(a.id)}<b>${a.name}</b>${icon('right')}</button>`)}</div></div>`
}
