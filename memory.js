// Memory: everything the agents are told before they start, where each of it came from, and who has read it.
import { ago, h, icon, many, post, ticks, toast } from './core.js?v=06a6512a7f'
import { S, agent, changed, mark } from './store.js?v=4742d021c3'
import { projects } from './start.js?v=065ec1481f'
import { sigil } from './sigil.js?v=53d131741d'

export const MM = { only: 'all', q: '', at: '', text: '', to: '', open: new Set(), sure: '' }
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
/** Where it came from on the left, who used it on the right, and the trails between. */
const who = (t, e) => h`<a data-k="${t.id}" href="#/task/${t.id}" title="${t.title}">${mark(e)}<span class="cut">${t.title}</span></a>`
function way(n) {
  const t = from(n), l = used(n).slice(-6), m = Math.max(1, l.length), y = i => 17 + i * 34, mid = y((m - 1) / 2)
  return t || l.length ? h`<div class="kp5 ${t && l.length ? '' : 'one'}" style="--m:${m}">${t ? h`<div><small>From</small>${who(t, n.engine || t.engine)}</div>` : ''}${t && l.length ? h`<svg viewBox="0 0 84 ${m * 34}" aria-hidden="true">${l.map((x, i) => h`<path d="M2 ${mid}C42 ${mid} 42 ${y(i)} 82 ${y(i)}"/>`)}</svg>` : ''}${l.length ? h`<div><small>Used in</small>${l.map(x => who(x, x.engine))}</div>` : ''}</div>` : ''
}
const shown = () => { const q = MM.q.trim().toLowerCase(); return facts().filter(n => (MM.only === 'all' || n.kind === MM.only) && (!q || n.text.toLowerCase().includes(q))) }
/** The remembered thing that is chosen. */
export const factAt = () => { const l = shown(); return MM.at === '-' ? null : l.find(n => n.id === MM.at) || null }
export const factName = n => say(n)[0].replace(/`/g, '')
const MANY = 8, DAYS = 80, HIGH = 5, G = 11
const uses = n => n.repo === ALL ? [] : used(n)
/** The last eighty days in points: what was kept on a day, and on top of it how often what is kept was used. */
function past(l) {
  const end = new Date(); end.setHours(24, 0, 0, 0)
  const d = Array.from({ length: DAYS }, () => [0, 0]), put = (t, k) => { const x = DAYS - 1 - Math.floor((end / 1000 - t) / 86400); if (t && d[x]) d[x][k]++ }
  for (const n of l) { put(n.t, 0); for (const t of uses(n)) put(Math.max(t.created, n.t || 0), 1) }
  const top = Math.max(HIGH, ...d.map(x => x[0] + x[1])), P = ['', '', ''], up = v => v ? Math.max(1, Math.round(v / top * HIGH)) : 0
  d.forEach(([a, b], x) => { const i = up(a), j = Math.min(HIGH, i + up(b)); for (let y = 0; y < HIGH; y++) P[y < i ? 1 : y < j ? 2 : 0] += `M${x * G + 5.5} ${(HIGH - 1 - y) * G + 5.5}h0` })
  const say = ([a, b], x) => `${new Date(end - (DAYS - x - .5) * 864e5).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}${a ? '\n' + a + ' remembered' : ''}${b ? '\n' + many(b, 'use') : ''}`
  return h`<div class="kpd" role="img" aria-label="What was remembered and used in the last ${DAYS} days"><div><svg viewBox="1.7 0 ${DAYS * G - 3.4} ${HIGH * G}" aria-hidden="true">${P.map((p, i) => h`<path class="${['', 'on', 'use'][i]}" d="${p}"/>`)}</svg>${d.map((v, x) => h`<i data-k="${x}" style="--x:${x}" data-tip="${say(v, x)}"></i>`)}</div></div>`
}
export function memory() {
  const names = new Map(projects()), all = facts(), l = shown(), at = factAt(), groups = new Map()
  for (const n of l) { groups.has(n.repo) || groups.set(n.repo, []); groups.get(n.repo).push(n) }
  const to = MM.to || ALL, kinds = [['you', 'From you'], ['learned', 'Found'], ['decision', 'Decided'], ['merged', 'Merged']].map(([k, w]) => [k, w, all.filter(n => n.kind === k).length]).filter(x => x[2])
  const one = n => {
    const [main, rest] = say(n), c = n.repo === ALL ? 0 : used(n).length, on = at === n, k = KIND[n.kind] || KIND.you
    return h`<article class="kp3" data-k="${n.id}" ${on ? 'data-on' : ''}><button data-act="mmat" data-v="${n.id}" aria-expanded="${on}"><span title="${k[2]}">${icon(k[0])}</span><span><b>${ticks(main)}</b>${rest && n.kind !== 'decision' ? h`<span class="kp4">${ticks(rest)}</span>` : rest ? h`<span class="kp4">You refused ${ticks(rest)}</span>` : ''}</span><span class="kpu" ${c ? h`title="Used in ${many(c, 'task')}"` : ''}>${Array.from({ length: Math.min(c, 9) }, () => h`<i></i>`)}</span><time class="num">${n.t ? ago(n.t).replace(/ \d+s ago$| ago$/, '') : ''}</time></button>
      ${on ? h`<div class="kp6">${way(n)}<button class="kp7 ${MM.sure === n.id ? 'bad' : ''}" data-act="mmdrop" data-id="${n.id}">${icon('trash')}${MM.sure === n.id ? 'Forget it for good?' : 'Forget'}</button></div>` : ''}</article>`
  }
  return h`<div class="kp0"><header class="kp1"><b class="num">${l.length}</b><p><span>${MM.only === 'all' ? 'remembered' : kinds.find(x => x[0] === MM.only)?.[1].toLowerCase() || 'remembered'}</span>${all.length ? h`<span class="kpt">${many(l.reduce((a, n) => a + uses(n).length, 0), 'use')}</span>` : ''}</p><h1 class="sr">Remembered</h1>
      ${kinds.length > 1 ? h`<div class="sk-l" role="group" aria-label="Show">${kinds.map(([k, w, n]) => h`<button data-act="mmonly" data-v="${MM.only === k ? 'all' : k}" data-k="${k}" aria-pressed="${MM.only === 'all' || MM.only === k}">${icon(KIND[k][0])}${w}<small class="num">${n}</small></button>`)}</div>` : ''}${past(l)}</header>
    <form class="kp8" data-k="add">${icon('plus')}<input type="text" id="mmtext" data-in="mmtext" value="${MM.text}" maxlength="400" placeholder="What should every agent know?" aria-label="What should every agent know?" autocomplete="off"><label class="sel">${icon(to === ALL ? 'globe' : 'folder')}<select data-pick="mmto" aria-label="Applies to"><option value="${ALL}">Every project</option>${[...names].map(([p, w]) => h`<option value="${p}" ${to === p ? 'selected' : ''}>${w}</option>`)}</select>${icon('down')}</label>${MM.text.trim() ? h`<button class="btn go" data-act="mmsave">Remember</button>` : ''}</form>
    ${[...groups].map(([repo, x]) => { const open = MM.open.has(repo) || x.indexOf(at) >= MANY; return h`<section class="kp2" data-k="${repo}"><h2>${repo === ALL ? icon('globe') : sigil(repo, [...names.keys()], 18)}<span>${repo === ALL ? 'Every project' : names.get(repo) || repo.split(/[\\/]/).pop()}</span></h2><div>${(open ? x : x.slice(0, MANY)).map(one)}${open || x.length <= MANY ? '' : h`<button class="kp9" data-act="mmfold" data-v="${repo}">Show ${x.length - MANY} more</button>`}</div></section>` })}${all.length && !l.length ? h`<p class="mute kp2">Nothing matches.</p>` : ''}</div>`
}
const fail = e => toast(e.message, true)
export const MEMACT = {
  mmonly(e, d) { MM.only = d.v; MM.at = ''; changed() }, mmat(e, d) { MM.at = MM.at === d.v ? '' : d.v; MM.sure = ''; changed() },
  mmfold(e, d) { MM.open.add(d.v); changed() },
  mmadd() { requestAnimationFrame(() => document.getElementById('mmtext')?.focus()) },
  async mmsave(e) {
    e?.preventDefault?.(); const text = MM.text.trim(), to = MM.to || ALL; if (!text) return
    try {
      if (to === ALL) { const w = [...words(), text].join('\n'); if (w.length > 4000) throw Error('There is no room left for every project. Forget something first'); await post('settings', { words: w }); S.settings.words = w } else await post('teach', { repo: to, text })
      MM.text = ''; const i = document.getElementById('mmtext'); if (i) i.value = ''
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
