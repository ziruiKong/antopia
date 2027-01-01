// Memory: everything the agents are told before they start, where each of it came from, and who has read it.
import { ago, h, icon, many, post, ticks, toast } from './core.js?v=d3e30099f3'
import { S, agent, changed, mark } from './store.js?v=7a4e8536ff'
import { projects } from './start.js?v=31237e95e1'
import { sigil } from './sigil.js?v=9e8d544068'

export const MM = { only: 'all', q: '', at: '', add: false, text: '', to: '', shut: new Set(), sure: '' }
const KIND = { you: ['you', 'You said', 'From you'], learned: ['search', 'Found out', 'Found by an agent'], decision: ['gate', 'You decided', 'From a decision'], merged: ['check', 'Merged', 'From a merge'] }
const ALL = '*', words = () => String(S.settings.words || '').split('\n').map(x => x.trim()).filter(Boolean)
export const facts = () => [...words().map((text, i) => ({ id: 'w' + i, i, text, repo: ALL, kind: 'you', by: 'You', read: [] })), ...S.notes.slice().reverse()]
/** What a memory says in short, and what comes after it: the reason before the command, the task before its report. */
const plain = x => x.replace(/\*\*|__/g, '').replace(/\[([^\]]*)\]\([^)]*\)?/g, '$1')
function say(n) {
  const no = n.kind === 'decision' && /^Denied ([\s\S]*?): ([\s\S]+)$/.exec(n.text), done = n.kind === 'merged' && /^Merged "([\s\S]*?)"\. ?([\s\S]*)$/.exec(n.text)
  return no ? [no[2][0].toUpperCase() + no[2].slice(1), '`' + no[1].replace(/`/g, '') + '`'] : done ? [done[1], plain(done[2])] : [plain(n.text), '']
}
const from = n => S.tasks[n.task], used = n => (n.read || []).filter(id => id !== n.task).map(id => S.tasks[id]).filter(Boolean)
/** One memory in full: how it came about, what it says, where it holds and who has read it. */
const row = (t, e, main, small) => h`<a data-k="${t.id}" href="#/task/${t.id}">${mark(e)}<span class="lgw"><span>${main}</span>${small ? h`<small class="cut">${small}</small>` : ''}</span>${icon('right')}</a>`
function side(n, names) {
  const t = from(n), l = used(n), k = KIND[n.kind] || KIND.you, [main, rest] = say(n), sum = f => t.changed.reduce((a, x) => a + x[f], 0), e = n.engine || t?.engine
  return h`<aside class="lg4" data-k="side${n.id}"><div class="lg8"><header><span class="lg9">${icon(k[0])}${k[2]}${n.t ? h`<time class="num">${ago(n.t).replace(/ \d+[sm] ago$/, ' ago')}</time>` : ''}</span><button class="tool" data-act="mmat" data-v="-" aria-label="Close" title="Close">${icon('x')}</button></header>
    <h3>${ticks(main)}</h3>${rest ? n.kind === 'decision' ? h`<p class="lgq">You refused<code>${rest.replace(/`/g, '')}</code></p>` : h`<p class="lg7">${ticks(rest)}</p>` : ''}
    <dl><dt>Applies to</dt><dd>${n.repo === ALL ? h`${icon('globe')}Every project` : h`${sigil(n.repo, [...names.keys()], 16)}${names.get(n.repo) || 'This project'}`}</dd><dt>Used</dt><dd>${n.repo === ALL ? 'In every new task' : l.length ? many(l.length, 'time') : 'Not yet'}</dd></dl>
    ${t ? h`<h4>Where it came from</h4><div class="lg5">${n.kind === 'merged' ? row(t, e, agent(e).name, t.changed.length ? h`${many(t.changed.length, 'file')} <i class="up num">+${sum('add')}</i> <i class="dn num">−${sum('del')}</i>` : '') : row(t, e, t.title, agent(e).name)}</div>` : ''}
    ${l.length ? h`<h4>Where it was used</h4><div class="lg5">${l.slice(-6).reverse().map(t => row(t, t.engine, t.title, agent(t.engine).name))}</div>` : ''}
    <footer><button class="lgx ${MM.sure === n.id ? 'bad' : ''}" data-act="mmdrop" data-id="${n.id}">${icon('trash')}${MM.sure === n.id ? 'Forget it for good?' : 'Forget'}</button></footer></div></aside>`
}
const shown = () => { const q = MM.q.trim().toLowerCase(); return facts().filter(n => (MM.only === 'all' || n.kind === MM.only) && (!q || n.text.toLowerCase().includes(q))) }
/** The remembered thing that is chosen. */
export const factAt = () => { const l = shown(); return MM.at === '-' ? null : l.find(n => n.id === MM.at) || (innerWidth > 1180 ? l[0] : null) || null }
export const factSide = () => { const n = factAt(); return n ? side(n, new Map(projects())) : '' }
export const factName = n => say(n)[0].replace(/`/g, '')
export function memory() {
  const names = new Map(projects()), all = facts(), q = MM.q.trim().toLowerCase(), l = all.filter(n => (MM.only === 'all' || n.kind === MM.only) && (!q || n.text.toLowerCase().includes(q))), at = MM.at === '-' ? null : l.find(n => n.id === MM.at) || (innerWidth > 1180 ? l[0] : null), groups = new Map()
  for (const n of l) { groups.has(n.repo) || groups.set(n.repo, []); groups.get(n.repo).push(n) }
  const to = MM.to || ALL, kinds = [['all', 'All'], ['you', 'From you'], ['learned', 'Found'], ['decision', 'Decided'], ['merged', 'Merged']].map(([k, w]) => [k, w, k === 'all' ? all.length : all.filter(n => n.kind === k).length]).filter(x => x[2] || x[0] === 'all')
  return h`<div class="page wide mm0"><header class="bar1"><h1 class="sr">Remembered</h1>${kinds.length > 2 ? h`<div class="glide seg" role="group" aria-label="Show">${kinds.map(([k, w, n]) => h`<button data-act="mmonly" data-v="${k}" aria-pressed="${MM.only === k}">${w}<span class="num">${n}</span></button>`)}</div>` : ''}
      <span class="push row"><button class="btn" data-act="mmadd" aria-expanded="${MM.add}">${icon('plus')}Remember</button></span></header>
    ${MM.add || !all.length ? h`<form class="mm1" data-k="add"><input type="text" id="mmtext" data-in="mmtext" value="${MM.text}" maxlength="400" placeholder="What should every agent know?" aria-label="What should every agent know?" autocomplete="off"><label class="sel">${icon(to === ALL ? 'globe' : 'folder')}<select data-pick="mmto" aria-label="Applies to"><option value="${ALL}">Every project</option>${[...names].map(([p, w]) => h`<option value="${p}" ${to === p ? 'selected' : ''}>${w}</option>`)}</select>${icon('down')}</label><button class="btn go" data-act="mmsave" ${MM.text.trim() ? '' : 'disabled'}>Remember</button></form>` : ''}
    ${all.length ? h`<div class="lg1"><div class="lg2">${[...groups].map(([repo, x]) => { const shut = MM.shut.has(repo); return h`<div data-k="${repo}"><button class="lg3" data-act="mmfold" data-v="${repo}" aria-expanded="${!shut}">${repo === ALL ? icon('globe') : sigil(repo, [...names.keys()], 16)}<b>${repo === ALL ? 'Every project' : names.get(repo) || repo.split(/[\\/]/).pop()}</b><span class="num">${x.length}</span>${icon('down')}</button>${shut ? '' : x.map(n => { const c = used(n).length; return h`<div class="lgr mm2 ${at === n ? 'on' : ''}" data-k="${n.id}"><button data-act="mmat" data-v="${n.id}" aria-pressed="${at === n}">${icon((KIND[n.kind] || KIND.you)[0])}<span class="cut">${ticks(say(n)[0])}${say(n)[1] ? h`<small class="mute">${ticks(say(n)[1])}</small>` : ''}</span><span class="mm3 ${n.kind in KIND ? n.kind : 'you'}">${n.kind === 'you' ? 'You' : (KIND[n.kind] || KIND.you)[1]}</span><span class="mm4 mute num" title="${c ? many(c, 'task') + ' used this' : ''}">${c ? c + '×' : ''}</span><time class="mute num">${n.t ? ago(n.t).replace(' ago', '') : ''}</time></button></div>` })}</div>` })}${l.length ? '' : h`<p class="mute lg6">Nothing matches.</p>`}</div></div>` : ''}</div>`
}
const fail = e => toast(e.message, true)
export const MEMACT = {
  mmonly(e, d) { MM.only = d.v; MM.at = ''; changed() }, mmat(e, d) { MM.at = d.v; MM.sure = ''; changed() },
  mmfold(e, d) { MM.shut.has(d.v) ? MM.shut.delete(d.v) : MM.shut.add(d.v); changed() },
  mmadd() { MM.add = !MM.add; changed(); if (MM.add) requestAnimationFrame(() => document.getElementById('mmtext')?.focus()) },
  async mmsave(e) {
    e?.preventDefault?.(); const text = MM.text.trim(), to = MM.to || ALL; if (!text) return
    try {
      if (to === ALL) { const w = [...words(), text].join('\n'); if (w.length > 4000) throw Error('There is no room left for every project. Forget something first'); await post('settings', { words: w }); S.settings.words = w } else await post('teach', { repo: to, text })
      MM.text = ''; MM.add = false; const i = document.getElementById('mmtext'); if (i) i.value = ''
    } catch (e) { fail(e) }
    changed()
  },
  async mmdrop(e, d) {
    if (MM.sure !== d.id) { MM.sure = d.id; return changed() }
    MM.sure = ''; const n = facts().find(n => n.id === d.id); if (!n) return changed()
    try { if (n.repo === ALL) { const w = words().filter((_, i) => i !== n.i).join('\n'); await post('settings', { words: w }); S.settings.words = w } else await post('unteach', { id: n.id }); MM.at = '' } catch (e) { fail(e) }
    changed()
  },
}
export const MEMIN = { mmq: v => { MM.q = v; changed() }, mmtext: v => { MM.text = v; changed() } }
