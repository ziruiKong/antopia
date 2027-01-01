// The card beside a word of a page: rest the pointer on it, or mark it, and it says what an encyclopedia, a dictionary
// and your own notes know of it (wiki.py). Only the word is looked up; the sentence stays here until you ask an agent.
import { h, icon, post, toast } from './core.js?v=6fda234961'
import { S, changed } from './store.js?v=c024a580d3'
import { noteAt } from './vault.js?v=ee878584e8'

const C = { d: null, i: 0, mean: '', busy: '', kept: '' }
let asked = 0, wait = 0, off = 0, ask = null
const near = (r, p, m = 5) => r && p.x >= r.x - m && p.x < r.x + r.w + m && p.y >= r.y - m && p.y < r.y + r.h + m
export const cards = () => S.settings?.wordcards !== false
export function shut() { clearTimeout(wait); clearTimeout(off); asked++; if (C.d) { C.d = null; changed() } }
/** The pointer moved. `go` asks the page. Something already open closes only once you are clearly away from it. */
export function rest(p, go) {
  clearTimeout(wait); ask = go
  if (C.d && (near(C.d.at, p) || C.held)) return clearTimeout(off)
  if (C.d) { clearTimeout(off); off = setTimeout(shut, 420) }
  if (cards()) wait = setTimeout(() => look(p), 320)
}
export const leave = () => { clearTimeout(wait); if (C.d) { clearTimeout(off); off = setTimeout(() => !C.held && shut(), 420) } }
export async function look(p, marked, go = ask) {
  if (!cards() && !marked) return
  const n = ++asked, r = await go({ do: 'word', ...p, marked: !!marked })
  if (n !== asked || !r?.word || C.held) return
  clearTimeout(off); Object.assign(C, { d: r, i: 0, mean: '', busy: '', kept: '' }); changed()
}
const zh = () => /^zh/.test(navigator.language) || /[\u3400-\u9fff]/.test(C.d.line)
const b64 = () => ({ word: C.d.word, card: C.d.all[C.i], dict: C.d.dict, around: C.d.line, page: C.d.page, at: C.d.url, mean: C.mean, zh: zh() })
export function card(W, H) {
  const d = C.d; if (!d) return ''
  const a = d.at, c = d.all[C.i], w = Math.min(392, W - 16), low = H - a.y - a.h - 18, up = a.y - 18, under = low >= Math.min(360, up), x = Math.round(Math.max(8, Math.min(a.x - 14, W - w - 8)))
  const note = C.kept || d.notes[0]?.p
  return h`<i class="wk-w" data-k="wkw" style="left:${Math.round(a.x - 2)}px;top:${Math.round(a.y - 1)}px;width:${Math.round(a.w + 4)}px;height:${Math.round(a.h + 2)}px"></i>
  <article class="wk" data-k="wk${d.word}" id="wkcard" role="dialog" aria-label="${d.word}" style="left:${x}px;width:${w}px;${under ? `top:${Math.round(a.y + a.h + 8)}px` : `bottom:${Math.round(H - a.y + 8)}px`};max-height:${Math.round(Math.max(180, Math.min(440, under ? low : up)))}px">
    <div class="wk-b">${c?.key ? h`<img src="/api/wiki?pic=${c.key}" alt="" data-k="${c.key}" onerror="this.remove()">` : ''}
      <h3>${c?.title || d.dict?.word || d.word}</h3>${c?.what ? h`<p class="wk-s">${c.what}</p>` : ''}
      ${d.dict ? h`<p class="wk-d">${d.dict.say ? h`<span>/${d.dict.say}/</span>` : ''}${d.dict.means.map(m => { const k = /^([a-z]{1,5}\.)\s*(.*)$/s.exec(m); return h`<span>${k ? h`<i>${k[1]}</i>${k[2]}` : m}</span>` })}</p>` : ''}
      ${c ? h`<p class="wk-t">${c.say}</p>` : ''}
      ${c?.facts.length ? h`<dl>${c.facts.map(([n, v]) => h`<dt>${n}</dt><dd>${v}</dd>`)}</dl>` : ''}
      ${C.mean ? h`<p class="wk-m">${C.mean}</p>` : ''}</div>
    <footer>${d.all.map((x, i) => h`<button data-act="wkfrom" data-i="${i}" aria-pressed="${i === C.i}" title="${i === C.i ? 'Open the whole article' : 'Show ' + x.from}">${x.from}${i === C.i ? icon('out') : ''}</button>`)}${!d.all.length && d.dict ? h`<span>有道词典</span>` : ''}
      <span class="push"></span><button class="tool" data-act="wkmean" aria-label="Explain in this sentence" title="Explain it in this sentence">${C.busy === 'mean' ? h`<i class="spin"></i>` : icon('chat')}</button>${note ? h`<a class="tool" href="${noteAt(note)}" aria-label="Open your note" title="Open your note">${icon('doc')}</a>` : h`<button class="tool" data-act="wkkeep" aria-label="Keep as a note" title="Keep as a note">${icon('toNote')}</button>`}</footer></article>`
}
document.addEventListener('pointerover', e => { const on = !!e.target.closest?.('#wkcard'); if (on === !!C.held) return; C.held = on; if (on) { clearTimeout(off); clearTimeout(wait) } else if (C.d) { clearTimeout(off); off = setTimeout(() => !C.held && shut(), 420) } })
document.addEventListener('keydown', e => { if (e.key === 'Escape' && C.d) { e.stopImmediatePropagation(); C.held = false; shut() } }, true)
export const WIKIACT = {
  wkfrom(e, d) { const i = +d.i; if (i === C.i) { const u = C.d.all[i].url; C.held = false; shut(); return dispatchEvent(new CustomEvent('openweb', { detail: u })) } C.i = i; changed() },
  async wkmean() { if (C.busy) return; const n = asked; C.busy = 'mean'; changed(); try { const r = await post('wiki', { do: 'mean', ...b64() }); if (n === asked && C.d) C.mean = r.say } catch (x) { toast(x.message, true) } C.busy = ''; changed() },
  async wkkeep() { try { const r = await post('wiki', { do: 'keep', ...b64() }); C.kept = r.p; changed(); toast('Kept as a note', false, ['Open', () => location.hash = noteAt(r.p)]) } catch (x) { toast(x.message, true) } },
}
