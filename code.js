// A small, serious code editor on top of a plain text field: colours, line numbers, names that can stand here, brackets, indents.
import { icon, h } from './core.js?v=d3e30099f3'

const WORDS = {
  python: ['False None True and as assert async await break class continue def del elif else except finally for from global if import in is lambda nonlocal not or pass raise return try while with yield match case', 'print len range list dict set tuple str int float bool open enumerate zip map filter sorted sum min max abs round any all isinstance type super self display input repr iter next reversed'],
  r: ['if else repeat while function for in next break TRUE FALSE NULL NA NA_integer_ NA_real_ Inf NaN', 'library require c list data.frame mean sd median summary lm glm t.test plot hist read.csv write.csv paste print cat length names nrow ncol apply sapply lapply factor subset merge aggregate table'],
}
const SET = Object.fromEntries(Object.entries(WORDS).map(([k, [a, b]]) => [k, [new Set(a.split(' ')), new Set(b.split(' '))]]))
const PARTS = /(#[^\n]*)|((?:[rRbBfFuU]{0,2})(?:"""[\s\S]*?(?:"""|$)|'''[\s\S]*?(?:'''|$)|"(?:\\.|[^"\\\n])*(?:"|$|(?=\n))|'(?:\\.|[^'\\\n])*(?:'|$|(?=\n))))|(\b(?:0[xX][\da-fA-F]+|\d[\d_]*\.?\d*(?:[eE][+-]?\d+)?[jL]?)\b)|(@[\w.]+)|([^\W\d][\w.]*)|(%[^%\s]*%|<-|\|>|->|[+\-*/=<>!&|^~%:]+)/gu
const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;')
function colour(src, lang) {
  const [key, own] = SET[lang] || [new Set(), new Set()]; let out = '', at = 0; const put = (k, s) => { out += k ? s.split('\n').map(x => `<b class="c-${k}">${esc(x)}</b>`).join('\n') : esc(s) }
  if (lang === 'text') return src.split('\n').map(l => /^#{1,6}\s/.test(l) ? `<b class="c-k">${esc(l)}</b>` : esc(l)).join('\n')
  for (const m of src.matchAll(PARTS)) {
    put('', src.slice(at, m.index)); at = m.index + m[0].length
    if (m[5]) { const w = m[5].split('.'); if (lang === 'python' && w.length > 1) { w.forEach((x, i) => { if (i) put('', '.'); put(!i && key.has(x) ? 'k' : i === w.length - 1 && src[at] === '(' ? 'f' : '', x) }) } else put(key.has(m[5]) ? 'k' : src[at] === '(' ? 'f' : own.has(m[5]) ? 'f' : '', m[5]) }
    else put(m[1] ? 'c' : m[2] ? 's' : m[3] ? 'n' : m[4] ? 'f' : 'o', m[0])
  }
  put('', src.slice(at)); return out
}
/** Draws the colours under the field and makes it as tall as what is in it. */
export function paint(t) {
  const box = t.parentElement, pre = box.firstElementChild, bad = +t.dataset.line || 0, now = t.value + '\0' + t.dataset.lang + bad
  if (pre._now === now) return
  pre._now = now
  pre.innerHTML = colour(t.value, t.dataset.lang).split('\n').map((l, i) => `<span class="${i + 1 === bad ? 'bad' : ''}">${l || ' '}</span>`).join('')
  box.style.setProperty('--n', String(t.value.split('\n').length).length)
}
const C = { t: null, l: [], i: 0, sig: null, n: 0, ask: null, from: 0 }
let pop, clock
/** who(lang, code, line, col) answers with { can: [[name, kind]…], sig: { say, at } }. */
export const setHelp = who => { C.ask = who }
const word = t => /[\p{L}\p{N}_]*$/u.exec(t.value.slice(0, t.selectionStart))[0]
export function closeHelp() { clearTimeout(clock); C.n++; C.l = []; C.sig = null; C.t = null; pop?.remove(); pop = null }
function draw() {
  if (!C.t?.isConnected || !C.l.length && !C.sig) { pop?.remove(); pop = null; return }
  if (!pop) { pop = document.createElement('div'); pop.className = 'c-pop'; document.body.append(pop); pop.addEventListener('mousedown', e => { e.preventDefault(); const b = e.target.closest('[data-i]'); if (b) { C.i = +b.dataset.i; take() } }) }
  const t = C.t, r = t.getBoundingClientRect(), up = t.value.slice(0, C.l.length ? C.from : t.selectionStart), line = up.split('\n').length - 1, s = getComputedStyle(t), m = draw.m ||= document.createElement('canvas').getContext('2d')
  m.font = s.font; const x = r.left + parseFloat(s.paddingLeft) + m.measureText(up.split('\n').at(-1)).width - t.scrollLeft, y = r.top + parseFloat(s.paddingTop) + (line + 1) * parseFloat(s.lineHeight)
  let sig = ''; if (C.sig) { const g = C.sig.say, a = g.indexOf('('), ps = []; let d = 0, q = '', from = a + 1; for (let i = a; i < g.length; i++) { const c = g[i]; if (q) { if (c === q) q = '' } else if (/['"]/.test(c)) q = c; else if (/[([{]/.test(c)) d++; else if (/[)\]}]/.test(c)) { if (!--d) { ps.push(g.slice(from, i)); break } } else if (c === ',' && d === 1) { ps.push(g.slice(from, i)); from = i + 1 } }
    const plain = p => p.trim().replace(/:\s*(?:'[^']*'|"[^"]*"|[^=]+)(?==|$)/, '').replace(/<no_default>/, '…'), i = C.sig.at, all = ps.map(plain), lo = Math.max(0, i - 3); sig = `<p>${esc(g.slice(0, a))}(${lo ? '…, ' : ''}${all.slice(lo, lo + 8).map((p, k) => k + lo === i ? `<b>${esc(p)}</b>` : esc(p)).join(', ')}${all.length > lo + 8 ? ', …' : ''})</p>` }
  pop.innerHTML = sig + (C.l.length ? `<ul>${C.l.slice(0, 40).map(([w, k], i) => `<li data-i="${i}" ${i === C.i ? 'data-on' : ''}><span>${esc(w)}</span><small>${esc({ function: 'fn', instance: 'value', statement: 'value', keyword: 'word' }[k] || k || '')}</small></li>`).join('')}</ul>` : '')
  const w = pop.offsetWidth, tall = pop.offsetHeight; pop.style.left = Math.max(8, Math.min(x - 10, innerWidth - w - 8)) + 'px'; pop.style.top = (y + tall + 6 > innerHeight ? y - tall - parseFloat(s.lineHeight) - 4 : y + 4) + 'px'
  pop.querySelector('[data-on]')?.scrollIntoView({ block: 'nearest' })
}
function take() {
  const t = C.t, w = C.l[C.i]?.[0]; if (!t || !w) return
  const kind = C.l[C.i][1]; t.setSelectionRange(C.from, t.selectionStart); insert(t, w + (kind === 'param' ? '=' : '')); C.l = []; C.sig = null; draw(); C.t = t
}
/** Typing by program that Ctrl+Z still takes back. */
function insert(t, s) { t.focus(); if (!document.execCommand('insertText', false, s)) { t.setRangeText(s, t.selectionStart, t.selectionEnd, 'end'); t.dispatchEvent(new Event('input', { bubbles: true })) } }
function help(t, forced) {
  const w = word(t), before = t.value.slice(0, t.selectionStart), dot = /[.$'":][\p{L}\p{N}_]*$/u.test(before), n = ++C.n; clearTimeout(clock)
  if (t.dataset.lang === 'text' || /#[^\n'"]*$/.test(before)) return closeHelp()
  if (!forced && !w && !dot && !/[(,]\s*$/.test(before)) { C.l = []; if (!/\([^)\n]*$/.test(before)) C.sig = null; return draw() }
  if (C.l.length && w && C.t === t) { const q = w.toLowerCase(), l = C.all.filter(([x]) => x.toLowerCase().startsWith(q) && x !== w); C.l = l; C.i = 0; draw() }
  clock = setTimeout(async () => {
    const line = before.split('\n').length, col = before.split('\n').at(-1).length, r = await C.ask?.(t.dataset.lang, t.value, line, col).catch(() => null)
    if (n !== C.n || document.activeElement !== t) return
    const had = new Set(), q = w.toLowerCase(), near = !dot && w ? [...WORDS[t.dataset.lang].join(' ').split(' ').map(x => [x, 'keyword']), ...[...new Set(t.value.match(/[\p{L}_][\p{L}\p{N}_]{2,}/gu) || [])].map(x => [x, ''])] : []
    C.all = [...(w || dot || forced ? r?.can || [] : []), ...near].filter(([x]) => x.toLowerCase().startsWith(q) && x !== w && !had.has(x) && had.add(x)); C.all.sort((a, b) => b[0].startsWith(w) - a[0].startsWith(w))
    Object.assign(C, { t, l: C.all, i: 0, sig: r?.sig || null, from: t.selectionStart - w.length }); draw()
  }, forced ? 0 : 90)
}
const PAIR = { '(': ')', '[': ']', '{': '}', '"': '"', "'": "'" }
document.addEventListener('input', e => { const t = e.target; if (!t.matches?.('.c-in')) return; t.dataset.line = ''; paint(t); if (e.inputType?.startsWith('history') || e.isComposing) return closeHelp(); help(t) })
document.addEventListener('focusout', e => { if (e.target === C.t) setTimeout(() => { if (document.activeElement !== C.t) closeHelp() }, 80) })
document.addEventListener('scroll', e => { if (!pop?.contains(e.target)) { if (e.target.matches?.('.c-in')) e.target.previousElementSibling.scrollLeft = e.target.scrollLeft; if (C.t) closeHelp() } }, true)
addEventListener('hashchange', closeHelp)
/** The keys of an editor. True when the key is dealt with. */
export function keys(e) {
  const t = e.target, a = t.selectionStart, b = t.selectionEnd, v = t.value, tab = t.dataset.lang === 'r' ? '  ' : '    ', start = v.lastIndexOf('\n', a - 1) + 1, done = () => { e.preventDefault(); return true }
  if (e.isComposing) return false
  if (C.l.length && C.t === t) {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { C.i = (C.i + (e.key === 'ArrowDown' ? 1 : -1) + Math.min(40, C.l.length)) % Math.min(40, C.l.length); draw(); return done() }
    if ((e.key === 'Tab' || e.key === 'Enter') && !e.shiftKey && !e.ctrlKey) { take(); return done() }
  }
  if (e.key === 'Escape') { t._out = !C.l.length && !C.sig; closeHelp(); e.stopImmediatePropagation(); return done() }     // a second Escape lets Tab leave the field
  if (e.key === 'Tab' && t._out) return false
  t._out = false
  if (e.ctrlKey && e.key === ' ') { help(t, true); return done() }
  if (t.dataset.lang === 'text') return false
  const many = f => { const end = v.indexOf('\n', Math.max(a, b - (b > a ? 1 : 0))), to = end < 0 ? v.length : end, old = v.slice(start, to), s = f(old.split('\n')).join('\n'); t.setSelectionRange(start, to); insert(t, s); t.setSelectionRange(old.includes('\n') ? start : Math.max(start, a + s.length - old.length), old.includes('\n') ? start + s.length : Math.max(start, a + s.length - old.length)); closeHelp(); return done() }
  if (e.key === 'Tab') { if (e.shiftKey) return many(l => l.map(x => x.replace(new RegExp('^ {1,' + tab.length + '}'), ''))); if (v.slice(a, b).includes('\n')) return many(l => l.map(x => x && tab + x)); if (/[\p{L}\p{N}_.$]$/u.test(v.slice(0, a)) && a === b) { help(t, true); return done() } insert(t, tab); return done() }
  if ((e.ctrlKey || e.metaKey) && e.key === '/') return many(l => l.every(x => !x.trim() || /^\s*#/.test(x)) ? l.map(x => x.replace(/^(\s*)# ?/, '$1')) : l.map(x => x.trim() ? x.replace(/^(\s*)/, '$1# ') : x))
  if (e.key === 'Enter' && !e.shiftKey && !e.ctrlKey && !e.metaKey) { const pad = /^[ \t]*/.exec(v.slice(start, a))[0], open = /[:({[]\s*$/.test(v.slice(start, a)) && (t.dataset.lang === 'python' || !/:\s*$/.test(v.slice(start, a))), shut = open && /^[)\]}]/.test(v.slice(b)); insert(t, '\n' + pad + (open ? tab : '') + (shut ? '\n' + pad : '')); if (shut) { const p = t.selectionStart - pad.length - 1; t.setSelectionRange(p, p) } closeHelp(); return done() }
  if (e.ctrlKey || e.altKey || e.metaKey) return false
  if (PAIR[e.key]) { const q = PAIR[e.key] === e.key; if (a !== b) { const s = v.slice(a, b); insert(t, e.key + s + PAIR[e.key]); t.setSelectionRange(a + 1, a + 1 + s.length); return done() } if (q && v[a] === e.key) { t.setSelectionRange(a + 1, a + 1); return done() } if (/^[\s)\]},:]?$/.test(v[a] || '') && !(q && /[\p{L}\p{N}_'"]$/u.test(v.slice(0, a).replace(/\b[rbfu]{1,2}$/i, '')))) { insert(t, e.key + PAIR[e.key]); t.setSelectionRange(a + 1, a + 1); help(t); return done() } }
  if (/[)\]}]/.test(e.key) && a === b && v[a] === e.key) { t.setSelectionRange(a + 1, a + 1); closeHelp(); return done() }
  if (e.key === 'Backspace' && a === b && a && PAIR[v[a - 1]] && PAIR[v[a - 1]] === v[a]) { t.setSelectionRange(a - 1, a + 1); insert(t, ''); return done() }
  return false
}
export const editor = ({ lang, line = '', attrs, hint = '' }) => h`<div class="c-ed" data-lang="${lang}"><pre class="c-pre" data-own aria-hidden="true"></pre><textarea class="c-in" ${attrs} data-lang="${lang}" data-line="${line || ''}" rows="1" spellcheck="false" autocomplete="off" autocapitalize="off" placeholder="${hint}" aria-label="Code"></textarea></div>`
keys.open = () => C.l.length > 0
