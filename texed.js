// The source of a paper: a plain text field over a layer that holds the same letters in colour. The field keeps the
// browser's own undo; the layer gives the height, the line numbers and the place of the caret on the screen.
import { h, icon } from './core.js?v=6fda234961'

const TEX = /(%.*$)|(\\(?:begin|end)\s*)\{([^{}]*)\}|(\\(?:[a-zA-Z]*cite[a-zA-Z]*|[a-zA-Z]*ref|label|input|include|includegraphics|bibliography|bibliographystyle|addbibresource|usepackage|documentclass)\*?(?:\[[^\]]*\])*)\{([^{}]*)\}|(\$(?:\\.|[^$\\])*\$)|(\\(?:[a-zA-Z@]+\*?|.))|([{}[\]&])/g
const BIB = /(%.*$)|(@\w+)\s*\{\s*([^,{}\s]*)|(^\s*[\w-]+)(?=\s*=)|([{}])/g
const s = (k, t) => t ? h`<s class="${k}">${t}</s>` : ''
function coloured(line, bib) {
  const out = []; let at = 0
  for (const m of line.matchAll(bib ? BIB : TEX)) {
    out.push(line.slice(at, m.index)); at = m.index + m[0].length
    if (m[1]) out.push(s('c', m[1]))
    else if (bib) out.push(m[2] ? h`${s('w', m[2])}${m[0].slice(m[2].length, m[0].length - m[3].length)}${s('n', m[3])}` : m[4] ? s('w', m[4]) : s('p', m[5]))
    else out.push(m[2] ? h`${s('w', m[2])}${s('p', '{')}${s('n', m[3])}${s('p', '}')}` : m[4] ? h`${s('w', m[4])}${s('p', '{')}${s('n', m[5])}${s('p', '}')}` : m[6] ? s('q', m[6]) : m[7] ? s('w', m[7]) : s('p', m[8]))
  }
  return [...out, line.slice(at)]
}

const ENVS = ['abstract', 'align', 'align*', 'aligned', 'block', 'cases', 'center', 'columns', 'definition', 'description', 'document', 'enumerate', 'equation', 'equation*', 'figure', 'figure*', 'frame', 'gather', 'itemize', 'lemma', 'lstlisting', 'matrix', 'minipage', 'pmatrix', 'proof', 'quote', 'subfigure', 'table', 'table*', 'tabular', 'tabularx', 'theorem', 'tikzpicture', 'verbatim']
const CLOSE = { '{': '}', '[': ']', '(': ')', $: '$' }
const LISTS = /^(itemize|enumerate|description)$/

/**
 * One file in the editor. `say` is told of every change, `offers(kind)` gives what can be put into a \cite, a \ref or
 * the name of a file: [what is written, what it is].
 */
export function editor(host, { text, bib, can, say, moved, offers }) {
  host.innerHTML = String(h`<div class="tx-scroll"><div class="tx-doc"><div class="tx-lay ls" aria-hidden="true"></div><textarea class="tx-in" id="txin" spellcheck="false" autocomplete="off" autocapitalize="off" aria-label="Source" ${can ? '' : 'readonly'}></textarea><div class="tx-sug" role="listbox" aria-label="Suggestions" hidden></div></div></div>`)
  const box = host.firstElementChild, doc = box.firstElementChild, [lay, t, pop] = doc.children
  let lines = [], sug = null
  t.value = text

  // ---- the coloured layer: only the lines that differ are drawn again
  function paint() {
    const now = t.value.split('\n'), n = Math.min(now.length, lines.length)
    let a = 0, z = 0
    while (a < n && now[a] === lines[a]) a++
    while (z < n - a && now[now.length - 1 - z] === lines[lines.length - 1 - z]) z++
    for (let i = lines.length - z - 1; i >= a; i--) lay.children[i].remove()
    const holder = document.createElement('template')
    holder.innerHTML = String(h`${now.slice(a, now.length - z).map(l => h`<div class="tx-l">${coloured(l, bib)}</div>`)}`)
    lay.insertBefore(holder.content, lay.children[a] || null)
    lines = now
    doc.style.setProperty('--n', Math.max(3, String(now.length).length) + 'ch')
  }
  const lineOf = at => { let n = 0, i = -1; while ((i = t.value.indexOf('\n', i + 1)) >= 0 && i < at) n++; return n }
  const start = n => { let i = 0; for (let k = 0; k < n && k < lines.length - 1; k++) i += lines[k].length + 1; return i }
  /** The letters from a to z of one line, as a range in the layer. */
  function range(n, a, z) {
    const r = document.createRange(), el = lay.children[n]; let at = 0, open = false
    if (!el) return null
    r.selectNodeContents(el); r.collapse(true)
    for (const w = document.createTreeWalker(el, 4); w.nextNode();) {
      const node = w.currentNode, end = at + node.length
      if (!open && a <= end) { r.setStart(node, a - at); open = true }
      if (open && z <= end) { r.setEnd(node, z - at); break }
      at = end
    }
    return r
  }
  function show(n, a = 0, where = 'center') {
    const el = lay.children[n]; if (!el) return
    const y = (range(n, a, a)?.getClientRects()[0] || el.getBoundingClientRect()).top - box.getBoundingClientRect().top
    if (where === 'center' || y < 30 || y > box.clientHeight - 50) box.scrollTop += y - box.clientHeight * .36
  }

  // ---- writing, always as if typed, so that Ctrl Z takes it back
  const put = (text, back = 0) => { t.focus({ preventScroll: true }); document.execCommand(text ? 'insertText' : 'delete', false, text); if (back) t.setSelectionRange(t.selectionStart - back, t.selectionStart - back) }
  const over = (a, z, text, x, y = x) => { t.setSelectionRange(a, z); put(text); if (x != null) t.setSelectionRange(x, y) }
  const line = () => { const v = t.value, a = t.selectionStart, from = v.lastIndexOf('\n', a - 1) + 1, to = v.indexOf('\n', a); return { from, to: to < 0 ? v.length : to, before: v.slice(from, a), after: v.slice(a, to < 0 ? v.length : to) } }
  const count = (kind, env) => t.value.split(`\\${kind}{${env}}`).length

  /** The rows that are marked, each changed, with the mark kept on them. */
  function rows(f) {
    const v = t.value, from = v.lastIndexOf('\n', t.selectionStart - 1) + 1, z = Math.max(t.selectionEnd - (t.selectionEnd > t.selectionStart && v[t.selectionEnd - 1] === '\n'), t.selectionStart), e = v.indexOf('\n', z), to = e < 0 ? v.length : e
    const old = v.slice(from, to), one = t.selectionStart === t.selectionEnd, caret = to - t.selectionStart, l = f(old.split('\n')).join('\n')
    if (l !== old) over(from, to, l, one ? Math.max(from, from + l.length - caret) : from, one ? undefined : from + l.length)
  }
  function enter() {
    const { before, after } = line(), dent = /^\s*/.exec(before)[0], env = /\\begin\{([^{}]+)\}(?:\[[^\]]*\]|\{[^{}]*\})*\s*$/.exec(before)
    if (env && !after.trim() && count('begin', env[1]) > count('end', env[1])) {
      const tail = '\n' + dent + `\\end{${env[1]}}`
      return put('\n' + dent + '  ' + (LISTS.test(env[1]) ? '\\item ' : '') + tail, tail.length)
    }
    if (/^\s*\\item(\[[^\]]*\])?\s*$/.test(before) && !after.trim()) { const a = t.selectionStart; return over(a - before.length, a, dent) }
    if (/^\s*\\item\b/.test(before)) return put('\n' + dent + '\\item ')
    put('\n' + (env ? dent + '  ' : dent))
  }
  function pair(k) {
    const v = t.value, a = t.selectionStart, z = t.selectionEnd, next = v[z] || '', slash = v[a - 1] === '\\' && v[a - 2] !== '\\', close = CLOSE[k]
    if (a !== z) { if (slash) return false; const inside = v.slice(a, z); over(a, z, k + inside + close, a + 1, z + 1); return true }
    if (k === '$' && next === '$') { t.setSelectionRange(a + 1, a + 1); return true }
    if (k === '$' && slash || next && !/[\s}\]),.;:$\\]/.test(next)) return false
    put(slash ? k + '\\' + close : k + close, slash ? 2 : 1)
    return true
  }

  // ---- suggestions
  const ASKS = [[/\\[a-zA-Z]*cite[a-zA-Z]*\*?(?:\[[^\]]*\]){0,2}\{([^{}]*)$/, 'cite'], [/\\(?:[a-zA-Z]*ref|hyperref\[)\*?\{([^{}]*)$/, 'ref'], [/\\(?:input|include|subfile)\{([^{}]*)$/, 'tex'], [/\\includegraphics\*?(?:\[[^\]]*\])?\{([^{}]*)$/, 'pic'], [/\\(?:bibliography|addbibresource)\{([^{}]*)$/, 'bib'], [/\\begin\{([^{}]*)$/, 'env']]
  function suggest() {
    const { before } = line(), hit = can && t.selectionStart === t.selectionEnd && ASKS.map(([r, k]) => [r.exec(before), k]).find(x => x[0])
    if (!hit) return hush()
    const typed = hit[0][1].split(',').pop().trimStart(), q = typed.toLowerCase(), all = hit[1] === 'env' ? ENVS.map(e => [e, '']) : offers(hit[1])
    const l = all.map(x => { const k = x[0].toLowerCase(), i = k.indexOf(q); return [x, i === 0 ? 0 : i > 0 ? 1 : q.split(/\s+/).every(w => (k + ' ' + x[1]).toLowerCase().includes(w)) ? 2 : 9] }).filter(x => x[1] < 9).sort((a, b) => a[1] - b[1]).slice(0, 40).map(x => x[0])
    if (!l.length || l.length === 1 && l[0][0] === typed) return hush()
    sug = { l, i: 0, a: t.selectionStart - typed.length, env: hit[1] === 'env' }
    pop.innerHTML = String(h`${l.map((x, i) => h`<button type="button" role="option" tabindex="-1" data-i="${i}" aria-selected="${!i}"><b>${x[0]}</b><span>${x[1]}</span></button>`)}`)
    pop.hidden = false
    const n = lineOf(sug.a), r = range(n, sug.a - start(n), sug.a - start(n))?.getClientRects()[0], d = doc.getBoundingClientRect(), b = box.getBoundingClientRect()
    if (!r) return
    pop.style.left = Math.max(8, Math.min(r.left - d.left - 9, box.clientWidth - pop.offsetWidth - 10)) + 'px'
    pop.style.top = (r.bottom + pop.offsetHeight + 8 > b.bottom && r.top - pop.offsetHeight > b.top ? r.top - d.top - pop.offsetHeight - 4 : r.bottom - d.top + 4) + 'px'
  }
  function hush() { sug = null; pop.hidden = true }
  function choose(i) {
    const x = sug.l[i][0], z = t.selectionStart, shut = t.value[z] === '}', env = sug.env, a = sug.a
    hush(); over(a, z, x + (shut ? '' : '}')); if (shut && env) t.setSelectionRange(t.selectionStart + 1, t.selectionStart + 1)
    hush()
  }
  const step = d => { pop.children[sug.i].setAttribute('aria-selected', 'false'); sug.i = (sug.i + d + sug.l.length) % sug.l.length; const b = pop.children[sug.i]; b.setAttribute('aria-selected', 'true'); b.scrollIntoView({ block: 'nearest' }) }
  pop.onpointerdown = e => { e.preventDefault(); const b = e.target.closest('button'); if (b) choose(+b.dataset.i) }

  t.onkeydown = e => {
    if (e.isComposing || !can) return
    const cmd = (e.ctrlKey || e.metaKey) && !e.altKey, did = () => { e.preventDefault(); e.stopPropagation() }, a = t.selectionStart, z = t.selectionEnd, v = t.value
    if (sug) {
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { did(); return step(e.key === 'ArrowDown' ? 1 : -1) }
      if ((e.key === 'Enter' || e.key === 'Tab') && !cmd) { did(); return choose(sug.i) }
      if (e.key === 'Escape') { did(); return hush() }
    }
    if (cmd && (e.key === '/' || e.code === 'Slash')) { did(); return rows(l => l.every(x => !x.trim() || /^\s*%/.test(x)) ? l.map(x => x.replace(/^(\s*)% ?/, '$1')) : l.map(x => x.trim() ? '% ' + x : x)) }
    if (cmd) return
    if (e.key === 'Tab') { did(); return e.shiftKey ? rows(l => l.map(x => x.replace(/^( {1,2}|\t)/, ''))) : v.slice(a, z).includes('\n') ? rows(l => l.map(x => x && '  ' + x)) : put('  ') }
    if (e.key === 'Enter' && !e.shiftKey) { did(); return enter() }
    if (e.key === 'Backspace' && a === z && a && CLOSE[v[a - 1]] && CLOSE[v[a - 1]] === v[a] && v[a - 2] !== '\\') { did(); return over(a - 1, a + 1, '') }
    if (a === z && '}])'.includes(e.key) && v[a] === e.key) { did(); t.setSelectionRange(a + 1, a + 1); return hush() }
    if (e.key in CLOSE && pair(e.key)) { did(); suggest() }
  }
  t.oninput = () => { paint(); suggest(); say() }
  t.onblur = () => setTimeout(() => { if (document.activeElement !== t) hush() }, 100)
  const sel = () => { if (document.activeElement === t) { if (sug && t.selectionStart < sug.a) hush(); moved(lineOf(t.selectionStart)) } }
  t.onclick = () => { hush(); sel() }; t.onkeyup = sel

  // ---- find: what is found is marked in the layer, without touching the text
  const paintable = globalThis.Highlight && CSS.highlights
  let hits = [], cur = -1
  function find(q, d = 0) {
    hits = []
    if (q) { const low = q.toLowerCase(); lines.forEach((l, n) => { const x = l.toLowerCase(); for (let i = x.indexOf(low); i >= 0 && hits.length < 2000; i = x.indexOf(low, i + low.length)) hits.push([n, i]) }) }
    if (!hits.length) cur = -1
    else if (d && cur >= 0) cur = (cur + d + hits.length) % hits.length
    else { const at = lineOf(t.selectionStart); cur = Math.max(0, hits.findIndex(x => x[0] >= at)) }
    if (paintable) {
      const r = hits.slice(0, 600).map(([n, i]) => range(n, i, i + q.length)).filter(Boolean)
      CSS.highlights.set('txall', new Highlight(...r)); CSS.highlights.set('txone', new Highlight(...(cur >= 0 ? [range(hits[cur][0], hits[cur][1], hits[cur][1] + q.length)] : [])))
    }
    if (cur >= 0) { const [n, i] = hits[cur], a = start(n) + i; t.setSelectionRange(a, a + q.length); show(n, i, 'near') }
    return [cur + 1, hits.length]
  }

  paint()
  return {
    t, box, lineOf, find, hush,
    get value() { return t.value },
    set(text) { const a = t.selectionStart, y = box.scrollTop; t.value = text; paint(); t.setSelectionRange(a, a); box.scrollTop = y },
    /** Goes to a line, counted from one, and lets it shine for a moment. */
    go(n) { n = Math.max(0, Math.min(lines.length, n) - 1); const a = start(n); t.focus({ preventScroll: true }); t.setSelectionRange(a, a); show(n); const el = lay.children[n]; el.classList.remove('hit'); void el.offsetWidth; el.classList.add('hit'); moved(n) },
    /** The lines with something wrong in them. The mark stays on its line while you write above it. */
    mark(l) { lay.querySelectorAll('[data-bad]').forEach(x => { delete x.dataset.bad }); for (const [n, kind] of l) { const el = lay.children[n - 1]; if (el && el.dataset.bad !== 'error') el.dataset.bad = kind } },
    /** What is marked, with the lines it is on. */
    marked() { const a = t.selectionStart, z = t.selectionEnd; return a === z ? null : { text: t.value.slice(a, z), a: lineOf(a) + 1, b: lineOf(z - (t.value[z - 1] === '\n')) + 1 } },
  }
}
export const signFor = p => /\.(pdf|png|jpe?g|svg|eps)$/i.test(p) ? icon('image') : /\.bib$/i.test(p) ? icon('list') : /\.(tex|ltx|tikz)$/i.test(p) ? icon('doc') : icon('file')
