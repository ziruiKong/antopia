// What was done before, by every agent on this computer: ANTOPIA's own finished tasks and the
// conversations Claude Code, Codex and the others keep themselves, in one list, newest first.
import { get, h, icon, many, now, solid, toast } from './core.js'
import { S, agent, all, changed, mark, midnight, plat, sign } from './store.js'
import { sigil } from './sigil.js'

export const Y = { by: '', max: 40, at: 0, busy: false }
/** Ask again when the last answer is old. Agents outside ANTOPIA don't tell it when they work. */
export async function again(age = 90) {
  if (Y.busy || S.sessions && now() - Y.at < age) return
  Y.busy = true
  try { S.sessions = await get('sessions'); Y.at = now() } catch (e) { toast(e.message, true) }
  Y.busy = false; changed()
}
const shut = t => ['merged', 'discarded'].includes(t.state)
const same = (a, b) => a.replaceAll('/', '\\').replace(/\\+$/, '').toLowerCase() === b.replaceAll('/', '\\').replace(/\\+$/, '').toLowerCase()
export const chatsIn = path => (S.sessions || []).filter(f => same(f.path, path)).flatMap(f => f.chats).sort((a, b) => b.t - a.t)
const TEMP = /[\\/](Temp|tmp)[\\/]/i
/** Where these agents worked before, by platform. A chat held without a folder has a workspace of its own and counts too. */
export function foundHere(open) {
  const by = new Map()
  for (const f of S.sessions || []) if (f.place !== 'gone' && f.chats.length && !TEMP.test(f.path) && !open.some(p => same(p, f.path))) by.set(f.chats[0].by, [...(by.get(f.chats[0].by) || []), f])
  return [...by].sort((a, b) => b[1][0].t - a[1][0].t)
}
/** One platform's projects, the latest first. */
export function foundOf([id, l], at) {
  const key = 'at' + id, on = S.wide[key] ?? true, max = Y['m' + id] || 6
  return h`<div data-k="${key}" class="sgrp projs"><div class="gh2"><button class="gh" data-act="wide" data-id="${key}" data-was="1" aria-expanded="${on}"><span class="hy7">${mark(id)}${agent(id).name}</span><span class="num">${l.length}</span>${icon('down')}</button></div><div class="foldy" ${on ? 'data-open' : ''}><div>${l.slice(0, max).map(f => {
    const k = 'f' + f.key, wide = S.wide[k] ?? false, fam = family(f.chats), one = fam.length === 1, c = fam[0].c, in_ = h`${sigil(f.path, l.map(x => x.path))}<span class="cut">${f.name}</span><span class="row small mute num"><span>${one ? '' : fam.length}</span></span>`
    return h`<div data-k="${k}"><div class="pj">${one ? h`<a class="it" href="#/traces/${encodeURIComponent(c.id)}" title="${c.title}" ${at === c.id ? h`aria-current="true"` : ''}>${in_}</a>` : h`<button class="it" data-act="wide" data-id="${k}" data-was="" aria-expanded="${wide}" title="${f.path}">${in_}</button>`}<button class="tool add" data-act="goon1" data-path="${f.path}" data-place="${f.place}" aria-label="New chat in ${f.name}" title="New chat here">${icon('plus')}</button></div>${one ? kidRows(fam[0].under, at) : h`<div class="foldy" ${wide ? 'data-open' : ''}><div class="in3">${wide ? fam.slice(0, 12).map(x => famRow(x, at)) : ''}</div></div>`}</div>`
  })}${l.length > max ? h`<button class="hy5" data-act="fhmore" data-id="${id}" data-k="more">${icon('down')}<span>Show more</span><span class="num">${l.length - max}</span></button>` : ''}</div></div></div>`
}

/** Conversations as a tree: one that was started from another stands under it. Newest activity first. */
export function family(l) {
  const have = new Set(l.map(c => c.id)), kids = new Map(), tops = []
  for (const c of l) c.up && c.up !== c.id && have.has(c.up) ? kids.set(c.up, [...(kids.get(c.up) || []), c]) : tops.push(c)
  const all_ = c => { const out = [], seen = new Set([c.id]), walk = (x, n) => { for (const k of (kids.get(x.id) || []).sort((a, b) => b.t - a.t)) if (!seen.has(k.id)) { seen.add(k.id); out.push([k, n]); walk(k, n + 1) } }; walk(c, 1); return out }
  return tops.map(c => { const under = all_(c); return { c, under, t: Math.max(c.t, ...under.map(([k]) => k.t)) } }).sort((a, b) => b.t - a.t)
}
/** The sessions started from one, on a line that comes down from it. */
export const kidRows = (under, at) => under.length ? h`<div class="kids1">${under.slice(0, 12).map(([k, n]) => h`<div data-k="k${k.id}" ${n > 1 ? 'data-deep' : ''}>${chatRow(k, at)}</div>`)}</div>` : ''
const famRow = (f, at) => h`<div data-k="fm${f.c.id}">${chatRow(f.c, at)}${kidRows(f.under, at)}</div>`

const when = t => { const d = new Date(t * 1000); return t >= midnight() ? d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }) : d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }) }
/** Once you went on with it here, the row leads to where it goes on. */
const onward = c => all().find(t => t.goes_on?.id === c.id && t.state !== 'discarded')
export const chatRow = (c, at) => h`<a class="it" data-k="c${c.id}" href="#/${onward(c) ? `task/${onward(c).id}/talk` : `traces/${encodeURIComponent(c.id)}`}" title="${agent(c.by).name}: ${c.title}" ${at === c.id ? h`aria-current="true"` : ''}><span class="face">${mark(c.by)}</span><span class="cut">${c.title}</span>${now() - c.t < 90 ? h`<i class="dot running" title="Open now"></i>` : h`<span class="hy3 num">${when(c.t)}</span>`}</a>`
const taskRow = (t, at) => h`<a class="it" data-k="n${t.id}" href="#/task/${t.id}" title="${t.call}: ${t.title}" ${at === t.id ? h`aria-current="true"` : ''}><span class="face">${plat(t).mark}</span><span class="cut">${t.title}</span>${sign(t)}</a>`

export function history1(at) {
  const tasks = all().filter(shut).map(t => ({ t: t.phases.at(-1)[0], by: plat(t).id, task: t }))
  const chats = family((S.sessions || []).flatMap(f => f.chats).filter(c => !onward(c))).map(f => ({ t: f.t, by: f.c.by, chat: f }))
  const every = [...tasks, ...chats].sort((a, b) => b.t - a.t), who = new Map()
  for (const x of every) who.set(x.by, (who.get(x.by) || 0) + 1)
  if (Y.by && !who.has(Y.by)) Y.by = ''
  const l = Y.by ? every.filter(x => x.by === Y.by) : every, m = midnight(), shown = l.slice(0, Y.max)
  const head = t => t >= m ? 'Today' : t >= m - 86400 ? 'Yesterday' : t >= m - 6 * 86400 ? 'This week' : new Date(t * 1000).toLocaleDateString('en-GB', { month: 'long', ...(new Date(t * 1000).getFullYear() === new Date().getFullYear() ? {} : { year: 'numeric' }) })
  let was = ''
  return h`<div class="rise" data-k="hist"><div class="hy1"><div class="hy2" role="group" aria-label="Whose work"><button data-act="hby" data-v="" aria-pressed="${!Y.by}">All</button>${[...who].sort((a, b) => b[1] - a[1]).map(([id, n]) => h`<button data-act="hby" data-v="${id}" aria-pressed="${Y.by === id}" aria-label="${agent(id).name}" data-tip="${agent(id).name}, ${n}">${mark(id)}</button>`)}</div><a class="tool" href="#/traces" aria-label="Show as folders" title="Show as folders">${solid('folder')}</a></div>
    ${!S.sessions ? h`<p class="mute small hy4"><i class="spin"></i>Looking for past work</p>` : !l.length ? h`<p class="mute small hy4">Nothing yet</p>` : ''}
    ${shown.map(x => { const w = head(x.t), new_ = w !== was; was = w; return h`${new_ ? h`<h3 data-k="h${w}">${w}</h3>` : ''}${x.task ? taskRow(x.task, at) : famRow(x.chat, at)}` })}
    ${l.length > Y.max ? h`<button class="hy5" data-act="hmore" data-k="more">${icon('down')}<span>Show more</span><span class="num">${l.length - Y.max}</span></button>` : tasks.length && !Y.by ? h`<button class="link small mute hy5" data-act="tidy" title="The work itself stays in your projects">Clear ${many(tasks.length, 'finished task')}</button>` : ''}</div>`
}
export const HIST = {
  fhmore(e, d) { Y['m' + d.id] = (Y['m' + d.id] || 6) + 20; changed() },
  hby(e, d) { Y.by = d.v; Y.max = 40; changed() },
  hmore() { Y.max += 80; changed() },
}
