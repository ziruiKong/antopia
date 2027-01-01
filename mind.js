// Say what you want done with what is kept, and watch an AI do it: it finds, reads, writes, marks papers, fills tables and runs code. All of it can be taken back.
import { h, icon, post, toast } from './core.js?v=06a6512a7f'
import { S, changed, taps } from './store.js?v=4742d021c3'
import { ASK, fig } from './bench.js?v=6c05ac985d'
import { loadBase } from './base.js?v=5bd8003c32'

export const Q = { on: false, m: null, quote: '', at: null, draw: s => s }
const $ = id => document.getElementById(id), fail = e => toast(e.message, true), enc = encodeURIComponent
taps.add(m => { if (m.type === 'mind' && Q.m?.id === m.mind.id) { Q.m = m.mind; if (!m.mind.busy && m.mind.log.at(-1)?.steps.some(s => s.do === 'table')) loadBase(true); changed() } })
const IC = { find: 'search', list: 'search', read: 'eye', write: 'write', move: 'folder', remove: 'trash', paper: 'skill', mark: 'write', unmark: 'write', remember: 'drop', forget: 'drop', table: 'grid', run: 'play', bench: 'eye' }
const WORD = { find: 'Looked for', list: 'Looked through', read: 'Read', bench: 'Looked at the workbench' }
const link = to => !to ? '' : to.startsWith('*tables:') ? '#/data/tables/' + enc(to.slice(8)) : to.startsWith('*lab:') ? '#/data/lab' : /\.md$/i.test(to) ? '#/data/n/' + enc(to) : '#/data/library/read/' + enc(to)
const step = (s, i) => { const w = s.bad ? s.what : WORD[s.do] ? WORD[s.do] + (s.do === 'bench' ? '' : ' ' + s.what) : s.what, to = link(s.to), c = h`${icon(IC[s.do] || 'eye')}<span class="cut">${w}</span>`; return h`${to ? h`<a class="qm-s" href="${to}" data-k="s${i}" title="${w}">${c}</a>` : h`<span class="qm-s ${s.bad ? 'bad' : ''}" data-k="s${i}" title="${w}">${c}</span>`}${(s.figs || []).map(f => h`<a class="qm-f" href="${fig(f)}" target="_blank" data-k="f${f}"><img src="${fig(f)}" alt="Figure"></a>`)}` }
export function mindPanel() {
  if (!Q.on) return ''
  const m = Q.m, l = m?.log || []
  return h`<aside class="qm ${l.length ? '' : 'bare'}" data-k="mind" aria-label="Ask AI">${l.length ? h`<header data-k="hd"><button class="tool" data-act="minew" ${m.busy ? 'disabled' : ''} aria-label="Start afresh" title="Start afresh">${icon('plus')}</button><button class="tool" data-act="mind" aria-label="Close" title="Close">${icon('x')}</button></header>` : ''}<div class="qm-l" id="mil" data-k="l">${l.map((x, i) => h`<section data-k="q${i}"><p class="qm-q">${x.quote ? h`<q>${x.quote}</q>` : ''}${x.say}</p>${x.steps.map(step)}${x.answer ? h`<div class="md qm-a ${x.bad ? 'bad' : ''}">${Q.draw(x.answer)}</div>` : h`<i class="qm-w" aria-label="At work"></i>`}${i === l.length - 1 && m.undo && !m.busy ? h`<button class="tool li-w" data-act="miundo">${icon('undo')}Undo</button>` : x.back ? h`<small>Taken back</small>` : ''}</section>`)}</div>
    <form class="qm-g" data-k="g" data-mind>${Q.quote ? h`<q data-k="qq"><span>${Q.quote}</span><button type="button" class="tool" data-act="miquote" aria-label="Without the quotation">${icon('x')}</button></q>` : ''}<textarea id="miq" data-own rows="1" placeholder="${l.length ? 'Go on' : 'Ask, or say what to do'}" aria-label="Ask, or say what to do"></textarea>${m?.busy ? h`<button type="button" class="tool" data-act="mistop" aria-label="Stop" title="Stop">${icon('stop')}</button>` : h`<button class="tool" aria-label="Send" title="Send">${icon('send')}</button>`}${l.length ? '' : h`<button type="button" class="tool" data-act="mind" data-k="x" aria-label="Close" title="Close">${icon('x')}</button>`}</form></aside>`
}
export function drawMind() {
  const l = $('mil'); if (!l) return
  const n = JSON.stringify(Q.m?.log.map(x => [x.steps.length, x.answer.length])); if (l._n !== n) { l._n = n; l.scrollTop = l.scrollHeight }
}
export async function askMind(say) {
  say = say.trim(); if (!say) return
  Q.on = true
  try { const quote = Q.quote; Q.quote = ''; Q.m = await post('mind', { say, quote, at: Q.at?.() || '', ...(Q.m ? { id: Q.m.id } : {}) }); const t = $('miq'); if (t) { t.value = ''; t.style.height = '' } } catch (e) { fail(e) }
  changed()
}
addEventListener('submit', e => { if (e.target.matches?.('[data-mind]')) { e.preventDefault(); askMind($('miq').value) } }, true)
document.addEventListener('keydown', e => { if (e.target.id !== 'miq') return; if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); if (!Q.m?.busy) askMind(e.target.value) } if (e.key === 'Escape') { Q.on = false; changed() } })
document.addEventListener('input', e => { if (e.target.id === 'miq') { e.target.style.height = 'auto'; e.target.style.height = e.target.scrollHeight + 'px' } })
ASK.say = (say, quote, go) => { Q.on = true; Q.quote = quote; changed(); if (say && !Q.m?.busy) return askMind(say); requestAnimationFrame(() => { const t = $('miq'); if (t) { t.value = say; t.focus() } }) }
export const MINDACT = {
  mind() { Q.on = !Q.on; changed(); if (Q.on) requestAnimationFrame(() => $('miq')?.focus()) },
  minew() { Q.m = null; Q.quote = ''; changed(); requestAnimationFrame(() => $('miq')?.focus()) },
  miquote() { Q.quote = ''; changed() },
  mistop: () => post('mind', { stop: Q.m.id }).catch(fail),
  async miundo() { try { Q.m = await post('mind', { undo: Q.m.id }); changed() } catch (e) { fail(e) } },
  miabout(e, d) { Q.quote = d.v || ''; Q.on = true; changed(); requestAnimationFrame(() => $('miq')?.focus()) },
}
