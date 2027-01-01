// The Markdown agents write, drawn: headings, lists in lists, tables, tasks, quotes, code, links.
// Everything is escaped. Pictures and other pages are never loaded from it; a link opens only when you click it.
import { h, icon } from './core.js?v=6fda234961'

/** Blocks that are drawn instead of shown as code: name -> (what it holds, where it stands, whether it is complete). */
export const DRAWN1 = {}
let of1 = null

const TOKEN1 = new RegExp([
  /(`+)([\s\S]*?[^`])\1(?!`)/, /!\[([^\]\n]*)\]\(([^()\s]+)[^()\n]*\)/, /\[([^\]\n]+)\]\((<[^<>\n]+>|[^()\s<>]+(?:\([^()\s]*\)[^()\s<>]*)?)(?:\s+"[^"\n]*")?\)/,
  /\*\*(?=\S)([\s\S]+?)\*\*(?!\*)/, /(?<!\w)__(?=\S)([^\n]+?)__(?!\w)/, /(?<![\w*])\*(?=[^\s*])([^*\n]+?)\*(?!\w)/, /(?<!\w)_(?=[^\s_])([^_\n]+?)_(?!\w)/,
  /~~(?=\S)([^~\n]+?)~~/, /(https?:\/\/[^\s<>"'`|]+)/, /\\([\\`*_{}[\]()#+\-.!|~>])/, /(<br\s*\/?>)/].map(r => r.source).join('|'), 'g')
/** In a note there is more: links between notes, marks, tags and remarks to yourself. */
const TOKEN2 = new RegExp([TOKEN1.source, /(!?)\[\[([^\[\]\n]+)\]\]/.source, /==(?=\S)([^=\n]+?)==/.source, /(?<![\w/&#])#([^\s#.,;:!?'"()[\]{}<>`|=+*&%$@^\\]+)/.source, /(%%[\s\S]*?%%)/.source].join('|'), 'g')
const web1 = u => /^(https?:\/\/|mailto:)/i.test(u)
/** A link to a file on this computer opens it beside the conversation. */
const file1 = u => /^(file:|\/?[a-z]:[\\/])/i.test(u) || !/^([a-z][\w+.-]*:|#|\/\/)/i.test(u) && /[^/\\]\.\w{1,8}([:#]L?\d+)?$/.test(u)
const near1 = (u, w) => h`<button type="button" class="flk" data-act="openlink" data-path="${u}" title="${u.split(/[\\/]/).pop()}">${w}</button>`
const out1 = (u, w) => h`<a href="${u}" target="_blank" rel="noreferrer noopener" title="${u}">${w}</a>`
export function inline1(s) {
  s = String(s)
  const out = []
  let at = 0
  for (const m of s.matchAll(of1?.vault ? TOKEN2 : TOKEN1)) {
    if (m.index > at) out.push(h`${s.slice(at, m.index)}`)
    at = m.index + m[0].length
    if (m[2] != null) out.push(h`<code>${m[2].replace(/^ (.+) $/, '$1')}</code>`)
    else if (m[16] != null) out.push(of1.vault.link(m[16], !!m[15]))
    else if (m[17]) out.push(h`<mark>${inline1(m[17])}</mark>`)
    else if (m[18]) out.push(/^[\d/_-]+$/.test(m[18]) ? h`${m[0]}` : of1.vault.tag(m[18]))
    else if (m[19]) continue
    else if (of1?.vault && (m[4] != null && !web1(m[4]) || m[6] != null && !web1(m[6].replace(/^<|>$/g, '')))) out.push(of1.vault.link(decodeURIComponent((m[4] ?? m[6]).replace(/^<|>$/g, '').replace(/%(?![\da-f]{2})/gi, '%25')) + (m[5] && m[4] == null ? '|' + m[5] : ''), m[4] != null))
    else if (m[4] != null) out.push(web1(m[4]) ? out1(m[4], m[3] || m[4]) : !of1?.untrusted && file1(m[4]) ? near1(m[4], m[3] || m[4].split(/[\\/]/).pop()) : h`<code title="${m[4]}">${m[3] || m[4]}</code>`)
    else if (m[6] != null) { const u = m[6].replace(/^<|>$/g, ''); out.push(web1(u) ? out1(u, inline1(m[5])) : !of1?.untrusted && file1(u) ? near1(u, inline1(m[5])) : h`<code title="${u}">${m[5].replace(/`/g, '')}</code>`) }
    else if (m[7] ?? m[8]) out.push(h`<b>${inline1(m[7] ?? m[8])}</b>`)
    else if (m[9] ?? m[10]) out.push(h`<em>${inline1(m[9] ?? m[10])}</em>`)
    else if (m[11]) out.push(h`<del>${inline1(m[11])}</del>`)
    else if (m[12]) {       // a full stop or a bracket at the end belongs to the sentence
      let u = m[12].replace(/[.,;:!?*_~，。；：！？、）】》]+$/, '')
      if (u.endsWith(')') && !u.includes('(')) u = u.slice(0, -1)
      at = m.index + u.length
      out.push(out1(u, u.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '')))
    } else if (m[13]) out.push(h`${m[13]}`)
    else out.push(h`<br>`)
  }
  // A shortened link gives back what it left out, so go over the rest once more from there.
  if (at < s.length) out.push(h`${s.slice(at)}`)
  return out
}

const LI = /^(\s*)([-*+•]|\d{1,9}[.)])(\s+)(.*)$/, RULE = /^\s*\|?\s*:?-+:?\s*(\|\s*:?-+:?\s*)*\|?\s*$/, FENCE = /^(\s*)(`{3,}|~{3,})\s*([\w+#.-]*)[^`]*$/
const wide1 = s => s.match(/^\s*/)[0].replace(/\t/g, '    ').length
function cells(l) {
  const out = ['']
  let code = false
  l = l.trim().replace(/^\|/, '').replace(/(?<!\\)\|$/, '')
  for (let i = 0; i < l.length; i++) {
    if (l[i] === '\\' && l[i + 1] === '|') { out[out.length - 1] += '|'; i++; continue }
    if (l[i] === '`') code = !code
    if (l[i] === '|' && !code) out.push(''); else out[out.length - 1] += l[i]
  }
  return out.map(c => c.trim())
}
const starts = (l, next) => FENCE.test(l) || /^\s{0,3}#{1,6}\s/.test(l) || /^\s{0,3}>/.test(l) || LI.test(l) || /^\s{0,3}([-*_])(\s*\1){2,}\s*$/.test(l) || l.includes('|') && next != null && next.includes('-') && RULE.test(next)

function blocks(ls, deep = 0) {
  const out = []
  let i = 0
  while (i < ls.length) {
    const l = ls[i], f = FENCE.exec(l)
    if (!l.trim()) { i++; continue }
    if (f) {
      const body = [], cut = f[1].length, name = f[3].toLowerCase()
      for (i++; i < ls.length && !(ls[i].trim().startsWith(f[2]) && !ls[i].trim().replaceAll(f[2][0], '')); i++) body.push(ls[i].slice(0, cut).trim() ? ls[i] : ls[i].slice(cut))
      const whole = i < ls.length
      i++
      const pic = !deep && !of1?.untrusted && DRAWN1[name]?.(body.join('\n'), of1, whole)
      if (pic) { out.push(pic); continue }
      out.push(h`<div class="mdc">${f[3] ? h`<span class="mute">${f[3]}</span>` : ''}<button type="button" class="tool" data-act="copycode" aria-label="Copy the code" title="Copy">${icon('copy')}</button><pre class="cmd">${body.join('\n')}</pre></div>`)
      continue
    }
    const hd = /^\s{0,3}(#{1,6})\s+(.*?)\s*#*\s*$/.exec(l)
    if (hd) { out.push(h`<p class="mdh h${Math.min(4, hd[1].length)}" role="heading" aria-level="${hd[1].length + 1}">${inline1(hd[2])}</p>`); i++; continue }
    if (/^\s{0,3}([-*_])(\s*\1){2,}\s*$/.test(l)) { out.push(h`<hr>`); i++; continue }
    if (l.includes('|') && ls[i + 1]?.includes('-') && RULE.test(ls[i + 1]) && cells(ls[i + 1]).length === cells(l).length) {
      const al = cells(ls[i + 1]).map(c => /^:-+:$/.test(c) ? 'center' : /-:$/.test(c) ? 'right' : ''), hd = cells(l), rows = []
      for (i += 2; i < ls.length && ls[i].includes('|') && ls[i].trim(); i++) rows.push(cells(ls[i]))
      const nums = hd.map((_, c) => rows.length && rows.every(r => !r[c] || /^[-+$€£¥≈~]?\s*[\d.,]+\s*(%|ms|s|k|KB|MB)?$/.test(r[c]))), at = c => h`${al[c] || nums[c] ? h`style="text-align:${al[c] || 'right'}"` : ''} class="${nums[c] ? 'num' : ''}"`
      out.push(h`<div class="mdt"><table><thead><tr>${hd.map((c, k) => h`<th ${at(k)}>${inline1(c)}</th>`)}</tr></thead><tbody>${rows.map(r => h`<tr>${hd.map((_, k) => h`<td ${at(k)}>${inline1(r[k] || '')}</td>`)}</tr>`)}</tbody></table></div>`)
      continue
    }
    if (/^\s{0,3}>/.test(l)) {
      const q = []
      while (i < ls.length && (/^\s{0,3}>/.test(ls[i]) || q.length && ls[i].trim() && !starts(ls[i], ls[i + 1]))) q.push(ls[i++].replace(/^\s{0,3}> ?/, ''))
      const co = of1?.vault && /^\[!([\w-]+)(?:\|[^\]]*)?\][-+]?\s*(.*)$/.exec(q[0])
      if (co) { const k = co[1].toLowerCase(); out.push(h`<div class="vk" data-t="${/^(warn|caution|attention|danger|error|bug|fail|missing)/.test(k) ? 'warn' : /^(tip|hint|success|check|done|important)/.test(k) ? 'tip' : /^(quote|cite)/.test(k) ? 'quote' : 'note'}"><b>${inline1(co[2] || k[0].toUpperCase() + k.slice(1))}</b>${q.slice(1).some(x => x.trim()) && deep < 8 ? blocks(q.slice(1), deep + 1) : ''}</div>`); continue }
      out.push(h`<blockquote>${deep < 8 ? blocks(q, deep + 1) : q.join('\n')}</blockquote>`)
      continue
    }
    const li = LI.exec(l)
    if (li) {
      const base = wide1(l), num = /\d/.test(li[2]), items = []
      while (i < ls.length) {
        const m = LI.exec(ls[i]), w = wide1(ls[i])
        if (!ls[i].trim()) {      // a gap stays inside the list only if the list goes on after it
          let k = i; while (k < ls.length && !ls[k].trim()) k++
          if (k < ls.length && (wide1(ls[k]) > base || LI.test(ls[k]) && wide1(ls[k]) >= base && /\d/.test(LI.exec(ls[k])[2]) === num)) { items.at(-1).l.push(''); i = k; continue }
          break
        }
        if (m && w <= base + 1) { if (w < base || /\d/.test(m[2]) !== num) break; items.push({ n: parseInt(m[2]), in: m[1].length + m[2].length + Math.min(m[3].length, 4), l: [m[4]] }); i++; continue }
        if (w <= base && starts(ls[i], ls[i + 1])) break
        const it = items.at(-1), s = ls[i].replace(/\t/g, '    ')
        it.l.push(s.slice(Math.min(it.in, wide1(s)))); i++
      }
      out.push(h`<ul>${items.map(it => {
        const t = /^\[([ xX])\]\s+/.exec(it.l[0]), l = t ? [it.l[0].slice(t[0].length), ...it.l.slice(1)] : it.l
        let k = 1; while (k < l.length && l[k].trim() && !starts(l[k], l[k + 1])) k++
        const more = l.slice(k)
        return h`<li ${num ? h`class="n" data-n="${it.n}"` : t ? h`class="tk ${t[1] === ' ' ? '' : 'on'}"` : ''}>${t && of1?.vault ? h`<button type="button" class="tkb" data-act="vtick" data-n="${of1.k++}" role="checkbox" aria-checked="${t[1] !== ' '}" aria-label="Done">${t[1] === ' ' ? '' : icon('check')}</button>` : t ? h`<i class="tkb" role="img" aria-label="${t[1] === ' ' ? 'To do' : 'Done'}">${t[1] === ' ' ? '' : icon('check')}</i>` : ''}${inline1(l.slice(0, k).join('\n'))}${more.some(x => x.trim()) && deep < 8 ? blocks(more, deep + 1) : ''}</li>` })}</ul>`)
      continue
    }
    const p = [l.trim()]
    for (i++; i < ls.length && ls[i].trim() && !starts(ls[i], ls[i + 1]); i++) p.push(ls[i].trimEnd())
    out.push(h`<p>${inline1(p.join('\n'))}</p>`)
  }
  return out
}
/** `of` names the message, { id, span }, so that what it holds can be asked for. */
export const md = (text, of) => {
  of1 = of ? { ...of, n: 0, k: 0 } : null
  // Small models put their whole answer into one fence; it is read as the text it is.
  text = String(text ?? '').replace(/^\s*```(?:markdown|md)\b[^\n]*\n(?:\s*<!--[^\n]*-->\s*\n)?([\s\S]*)$/, (all, x) => { const b = x.replace(/\n```\s*$/, ''); return /^```(.*)$/m.exec(b)?.[1].trim() === '' ? all : b })
  // Notes for machines are not part of the text; inside a fence they stay.
  try { return blocks(String(text ?? '').replace(/\r\n?/g, '\n').replace(/(^|\n)([ \t]*(```|~~~)[\s\S]*?\n[ \t]*\3)|^[ \t]*<!--[\s\S]*?-->[ \t]*(\n|$)/gm, (all, a, fence) => fence ? all : '').split('\n')) } finally { of1 = null }
}
