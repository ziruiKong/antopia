// Skills: ways of doing a job, written once and offered to every agent. New ones come from GitHub; you read one before you add it.
import { apps } from './apps.js?v=c149041019'
import { CLIPACT, cliPrograms } from './cliprogs.js?v=05cd2dedb5'
import { ago, get, h, icon, many, md, post, raw, toast } from './core.js?v=06a6512a7f'
import { S, agent, changed, mark } from './store.js?v=4742d021c3'
import { isMade, shelf } from './made.js?v=95f76b5ada'
import { KIND, emblem, emblems, kindOf } from './emblem.js?v=20110d64bf'
import { SHOP, SHOPACT, from, maybe, pretty, row, shop, some, stock } from './shop.js?v=8a87f7c8e0'

export const SK = { tab: '', q: '', kind: '', at: null, list: null, found: {}, repos: {}, open: new Set(), shut: new Set(), full: {}, busy: '', sure: '', why: '', news: null }
const key = x => x.repo + '|' + x.path
export const short = n => n >= 1000 ? (n / 1000).toFixed(n >= 100000 ? 0 : 1).replace(/\.0$/, '') + 'k' : String(n)
export const mine = x => SK.list?.find(s => key(s) === key(x)), fail = e => toast(e.message, true)
const ask = () => 'skillfind?' + (SK.tab === 'new' ? 'new=1&' : '') + 'q=' + encodeURIComponent(SK.q.trim())
/** Asked for when the page opens. What has changed at its source is looked up once, behind it. */
export async function loadSkills(again) {
  if (loadSkills.on || SK.list && !again) return
  loadSkills.on = true; SK.none = 0
  try { SK.list = await get('skills') } catch { SK.list ||= [] }
  loadSkills.on = false; SK.tab ||= 'top'; changed()
  if (SK.news == null && SK.list.length) { SK.news = []; get('skillnews').then(l => { SK.news = l; changed() }).catch(() => {}) }
}
/** The same list where you write or read a conversation; GitHub is not asked for that. */
export async function have() {
  if (SK.list || SK.none > Date.now() - 20000) return SK.list || []
  SK.none = Date.now()
  const l = await get('skills').catch(() => [])
  if (l.length && !SK.list) { SK.list = l; changed() }
  return SK.list || []
}
/** How a skill you picked stands at the start of a message. */
export const SAYS = /^Use the ([\w .-]{1,64}?) skill(?::\s*|\.\s*|$)/
export const says = x => `Use the ${x.name} skill: `
/** The skill you picked for the message you are writing, one for each box. It goes out in front of your words. */
export const PICK = {}
export const lift = (k, v) => { const m = /^Use the ([\w .-]{1,64}?) skill:\s*/.exec(v || ''); if (!m) return v; PICK[k] = m[1]; have(); return v.slice(m[0].length) }
export const spoken = (k, v) => PICK[k] ? says({ name: PICK[k] }) + v : v
/** A skill as a small thing of its own: its picture, its name, its kind. */
export const cell = (name, end = '', id = '') => {
  emblems()
  const x = SK.list?.find(s => id ? s.id === id : s.name.toLowerCase() === name.toLowerCase()) || { name, text: '' }, k = kindOf(x), in_ = h`${emblem(k)}<span><b class="cut">${x.name}</b><small>${KIND[k][0]}</small></span>`
  return h`<span class="skx" data-k="sx${name}" style="--kc:${KIND[k][1]}">${x.id ? h`<a href="#/skills/${x.id}" title="Open this skill">${in_}</a>` : h`<span>${in_}</span>`}${end}</span>`
}
export const picked = k => PICK[k] ? h`<div class="skx0" data-k="pick">${cell(PICK[k], h`<button type="button" data-act="unpick" data-v="${k}" aria-label="Write without ${PICK[k]}" title="Write without it">${icon('x')}</button>`)}</div>` : ''
const called = id => SK.list?.find(x => x.id === id)?.name || id
export const pill = id => cell(called(id), '', id)
/** The skills opened in these steps, and those a small model was given whole. */
export function opened(t, l, first, said) {
  const ids = new Set(first || SAYS.test(said || '') ? t.given || [] : [])
  for (const s of l) if (s.kind === 'tool') for (const m of `${s.label} ${s.input ? JSON.stringify(s.input) : ''}`.matchAll(/[\\/]skills[\\/]+([a-z0-9-]+)[\\/]/g)) if (t.skills?.includes(m[1])) ids.add(m[1])
  if (ids.size) have()
  return [...ids]
}
/** The skill whose own scripts a command would run, while those are still asked about. */
export function scripted(cmd) {
  const id = /[\\/]skills[\\/]+([a-z0-9-]+)[\\/]/.exec(cmd || '')?.[1]
  if (id) have()
  return SK.list?.find(x => x.id === id && x.runs?.length && !x.trust)
}
let late = 0
async function search() {
  const a = ask(); SK.why = ''
  if (!SK.found[a]) {
    changed()
    try { SK.found[a] = await get(a) } catch (e) { if (a === ask()) SK.why = e.message }
  }
  if (a !== ask()) return
  const first = SK.found[a]?.[0]?.repo; if (first && !SK.found[a].some(r => SK.open.has(r.repo))) unfold(first); changed()
}
async function unfold(repo) {
  SK.open.add(repo); changed(); if (SK.repos[repo]?.skills) return
  SK.repos[repo] = {}
  try { SK.repos[repo] = await get('skillfind?repo=' + encodeURIComponent(repo)) } catch (e) { SK.repos[repo] = { why: e.message } }
  changed()
}
async function show(x) {
  SK.at = x; SK.sure = ''; changed(); const k = x.id || key(x); if (SK.full[k]) return
  try { SK.full[k] = await get(x.id ? 'skill?id=' + x.id : `skill?repo=${encodeURIComponent(x.repo)}&path=${encodeURIComponent(x.path)}`) } catch (e) { SK.full[k] = { why: e.message } }
  changed()
}
/** Texts on GitHub are often broken at 80 letters; here a paragraph runs on. */
const flow = t => t.split(/(^```[\s\S]*?^```.*$)/m).map((x, i) => i % 2 ? x : x.replace(/([^\n])\n(?!\s*\n|\s*(?:[-*+#>|]|\d+[.)]\s|<|```))[ \t]*(?=\S)/g, (m, a, at, all) => /^\s*(#|\|)/.test(all.slice(all.lastIndexOf('\n', at) + 1, at + 1)) ? m : a + ' ')).join('')
const wait = n => Array.from({ length: n }, (_, i) => h`<div class="skc sk0" data-k="w${i}" style="--at:${i * -.17}s">${emblem('wait')}<i style="--w:${[46, 34, 58, 40][i % 4]}%"></i><i style="--w:${[94, 88, 97, 91][i % 4]}%"></i><i style="--w:${[62, 74, 48, 66][i % 4]}%"></i></div>`)
/** Every skill has a page and an address of its own: by its name here, or by where it lies on GitHub. */
export const link = x => '#/skills/' + (x.id || [x.repo, ...x.path ? [x.path] : []].map(encodeURIComponent).join('/'))
const keepPlace = () => { SK.y = document.getElementById('main')?.scrollTop || 0 }
/** One skill: its moving picture, its name, what it is for, who has used it. */
const card = (x, end, from) => { const k = kindOf(x), used = (x.used || []).map(i => S.tasks[i]).filter(Boolean), who = [...new Set(used.map(t => t.plays || t.engine))]; return h`<article class="skc ${x.id && !x.on ? 'off' : ''}" style="--kc:${KIND[k][1]}" data-k="${x.id || key(x)}"><a href="${link(x)}">${emblem(k, '', x.id && !x.on)}<b class="cut">${pretty(x.name)}</b><span class="skt">${x.text}</span></a>
  ${from ? h`<footer>${who.length ? h`<span class="skw1">${who.slice(0, 4).map(e => mark(e))}</span><span class="num">${many(x.used.length, 'use')}</span>` : h`<span class="skw1">${icon(ours(x) ? 'skill' : 'github')}</span><span class="cut">${x.repo === LEARNED ? 'Learned here' : ours(x) ? 'Comes with ' + x.repo : x.repo}</span>`}<span class="push">${end}</span></footer>` : end ? h`<span class="skz">${end}</span>` : ''}</article>` }
export const kinds = (l, on) => h`<div class="skk ${on ? 'one' : ''}" role="group" aria-label="Kinds">${l.map(([k, n]) => h`<button data-act="skkind" data-v="${k}" data-k="${k}" aria-pressed="${on === k}" title="${KIND[k][0]}" style="--kc:${KIND[k][1]}">${emblem(k, 'em2')}<span><b>${SHORT[k]}</b>${n ? h`<small class="num">${n}</small>` : ''}</span></button>`)}</div>`
export const SHORT = { computer: 'Computer', space: '3D', art: 'Design', media: 'Media', papers: 'Docs', data: 'Data', safety: 'Safety', research: 'Research', writing: 'Writing', plan: 'Business', links: 'Apps', code: 'Code', other: 'Other' }
// A tick, printed in the same fine points.
export const TICK = (() => {
  const near = (x, y, ax, ay, bx, by) => { const t = Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / ((bx - ax) ** 2 + (by - ay) ** 2))); return Math.hypot(x - ax - t * (bx - ax), y - ay - t * (by - ay)) }
  let o = ''
  for (let y = 0; y < 9; y++) for (let x = 0; x < 11; x++) { const d = Math.min(near(x, y, 1.4, 4.6, 4, 7.2), near(x, y, 4, 7.2, 9.4, 1.2)), r = d < .72 ? .41 : d < 1.25 ? .24 : 0; if (r) o += `<circle cx="${x + .5}" cy="${y + .5}" r="${r}"/>` }
  return raw(`<svg viewBox="0 0 11 9" aria-hidden="true">${o}</svg>`)
})()
const sw = x => h`<input type="checkbox" class="switch" data-act="skuse" data-id="${x.id}" ${x.on ? 'checked' : ''} aria-label="Offer ${x.name} to the agents" title="${x.on ? 'Offered to every agent' : 'Not offered'}">`
const LEARNED = 'learned here'
const ours = x => x.repo && !x.repo.includes('/')
const fold = (repo, on, ends, body) => h`<section class="skr1" data-k="${repo}"><button data-act="skfold" data-v="${repo}" aria-expanded="${on}">${icon('github')}<b class="cut">${repo}</b>${ends}${icon('down')}</button>${on ? body() : ''}</section>`
function one() {
  const a = SK.at, k = a.id || key(a), x = { ...a, ...SK.full[k] }, got = mine(x), old = got && !a.id && got.sha !== x.sha && x.sha, uses = (a.id && got?.used || []).map(id => S.tasks[id]).filter(Boolean), busy = SK.busy === key(x), stars = SHOP.d?.skills.find(y => y.repo === x.repo)?.stars, near = (SK.repos[x.repo]?.skills || SHOP.d?.skills.filter(y => y.repo === x.repo) || []).filter(y => y.path !== x.path).slice(0, 6), made = uses.filter(t => t.changed?.some(f => f.status !== 'deleted' && isMade(f.path))).slice(-3).reverse()
  return h`<div class="page wide mm0"><header class="bar1 skn1"><a class="tool" href="#/skills" aria-label="Back to skills" title="Back">${icon('back')}</a><a class="skn2" href="#/skills">Skills</a><span class="lg9">${ours(x) ? h`${icon('skill')}<span class="cut">${x.repo === LEARNED ? 'Learned from a task of yours' : 'Comes with ' + x.repo}</span>` : h`${icon('github')}<a class="cut" href="https://github.com/${x.repo}${x.sha ? `/tree/${x.sha}/${x.path}` : ''}" target="_blank" rel="noreferrer">${x.repo}</a>`}</span></header>
  <article class="sk4" data-k="one${k}"><div class="skh"><div class="skb" data-k="b${k}">${emblem(x.name ? kindOf(x) : 'wait', '', got && !got.on)}</div><div><h1 title="${x.name || ''}">${pretty(x.name || x.path?.split('/').pop() || x.repo)}</h1><p>${x.text || ''}</p>
    <div class="sk5">${got && !old ? h`${got.on ? h`<button class="btn go" data-act="sktry" data-id="${got.id}">Use it</button>` : ''}<label class="sk6">${sw(got)}<span>${got.on ? 'Every agent can use it' : 'Switched off'}</span></label>${SK.news?.includes(got.id) && a.id ? h`<button class="btn" data-act="sknew" data-id="${got.id}">See the new version</button>` : ''}`
      : h`<button class="btn go" data-act="skadd" ${x.sha && x.body != null && !x.hidden && !busy ? '' : 'disabled'}>${busy ? h`<i class="spin"></i>${old ? 'Updating' : 'Adding'}` : h`${icon('plus')}${old ? 'Update to this version' : 'Add for every agent'}`}</button>`}</div></div></div>
    ${x.hidden ? h`<p class="lg7">Its text holds characters nobody can see, so it can’t be added.</p>` : ''}
    <dl class="shop-d">${stars ? h`<div><dt>Stars</dt><dd class="num">${short(stars)}</dd></div>` : ''}<div><dt>Kind</dt><dd>${x.name ? SHORT[kindOf(x)] : ''}</dd></div><div><dt>Files</dt><dd class="num">${x.files || ''}</dd></div><div><dt>Size</dt><dd class="num">${x.size ? x.size < 1000 ? x.size + ' B' : x.size < 1e6 ? Math.round(x.size / 1000) + ' KB' : (x.size / 1e6).toFixed(1) + ' MB' : ''}</dd></div><div><dt>Scripts</dt><dd class="num">${x.runs?.length || 'None'}</dd></div>${x.left ? h`<div><dt>Left out</dt><dd>${many(x.left, 'large picture')}</dd></div>` : ''}${x.sha && !ours(x) ? h`<div><dt>Version</dt><dd><code>${x.sha.slice(0, 7)}</code></dd></div>` : ''}</dl>
    <div class="skq"><div>${made.length ? h`<h4>Made with it</h4><div class="skm">${made.map(t => shelf(t, t.changed, 4, 'sk' + t.id))}</div>` : ''}
    <h4>What the agents read</h4>${x.why ? h`<p class="lg7">${x.why}</p>` : x.body == null ? h`<div class="sk0 sk7">${[90, 74, 82, 60, 78].map(w => h`<i style="--w:${w}%"></i>`)}</div>` : h`<div class="md sk3">${md(flow(ours(x) ? x.body.replace(/"[^"\n]*python[^"\n]*" "[^"\n]*[\\/](\w+\.py)"/g, '$1') : x.body))}</div>`}</div><aside>${got && a.id && x.runs?.length ? h`<label class="sk6 skr"><input type="checkbox" class="switch" data-act="sktrust" data-id="${got.id}" ${got.trust ? 'checked' : ''} aria-label="Run its scripts without asking"><span>${got.trust ? 'Its scripts run without asking' : 'You are asked before its scripts run'}</span></label>` : ''}${near.length ? h`<h4>More from this collection</h4><div class="shop-l one1">${near.map(y => row(y))}</div>` : ''}
    ${uses.length ? h`<h4>Where it was used</h4><div class="lg5">${uses.slice(-5).reverse().map(t => h`<a data-k="${t.id}" href="#/task/${t.id}">${mark(t.engine)}<span class="lgw"><span>${t.title}</span><small class="cut">${agent(t.engine).name}</small></span>${icon('right')}</a>`)}</div>` : ''}
    ${got && a.id && (!ours(x) || x.repo === LEARNED) ? h`<footer><button class="lgx ${SK.sure === got.id ? 'bad' : ''}" data-act="skdrop" data-id="${got.id}">${icon('trash')}${SK.sure === got.id ? 'Remove it?' : 'Remove'}</button></footer>` : ''}</aside></div></article></div>`
}
function library() {
  const q = SK.q.trim().toLowerCase(), l = SK.list.filter(x => !q || (x.name + ' ' + x.text + ' ' + KIND[kindOf(x)][0]).toLowerCase().includes(q))
  if (!l.length) return h`<div class="none1 sk8"><p>${q ? 'No skill by that name.' : 'No skills yet.'}</p><button class="btn" data-act="sktab" data-v="top">Find some on GitHub</button></div>`
  const order = Object.keys(KIND), n = {}; for (const x of l) n[kindOf(x)] = (n[kindOf(x)] || 0) + 1
  const here = order.filter(k => n[k]).map(k => [k, n[k]]), pick = n[SK.kind] ? SK.kind : ''
  const show = l.filter(x => !pick || kindOf(x) === pick).sort((a, b) => b.on - a.on || (b.used?.length || 0) - (a.used?.length || 0))
  return h`${here.length > 1 ? kinds(here, pick) : ''}<div class="skg">${show.map(s => card(s, h`${SK.news?.includes(s.id) ? h`<span class="mm3 decision">New version</span>` : ''}${sw(s)}`, 1))}</div>`
}
const ALL = Object.keys(KIND).filter(k => k !== 'other').map(k => [k])
function discover() {
  const l = SK.found[ask()]
  if (SK.why) return h`<div class="none1 sk8"><p>${SK.why}</p><button class="btn" data-act="skretry">Try again</button></div>`
  const q = SK.q.trim().toLowerCase(), near = q && SHOP.d ? some(SHOP.d.skills.filter(x => q.split(/\s+/).every(w => (x.name.replace(/[-_]/g, ' ') + ' ' + x.text).toLowerCase().includes(w))).sort((a, b) => b.name.toLowerCase().includes(q) - a.name.toLowerCase().includes(q)), 12, 3) : [], top = near.length ? h`<div class="shop shop-f" data-k="near"><section><header class="shop-h"><h2>Skills</h2></header><div class="shop-l two">${near.map(x => row(x))}</div></section></div>` : ''
  if (!l) return h`${top}<div class="skg">${wait(6)}</div>`
  if (!l.length) return top || h`<div class="none1 sk8"><p>Nothing on GitHub by that name.</p></div>`
  return h`${top}${SHOP.d ? h`<header class="shop-h"><h2>Collections on GitHub</h2></header>` : kinds(ALL, SK.kind)}${l.map(r => { const d = SK.repos[r.repo], in_ = SK.list.filter(x => x.repo === r.repo).length; return fold(r.repo, SK.open.has(r.repo), h`<span class="cut mute sk9">${r.text}</span>${in_ ? h`<span class="sky" title="${many(in_, 'skill')} in your library">${TICK}${in_ > 1 ? in_ : ''}</span>` : ''}<span class="num">★ ${short(r.stars)}</span>`,
    () => d?.why ? h`<p class="mute sk8">${d.why}</p>` : !d?.skills ? h`<div class="skg">${wait(3)}</div>` : d.skills.length ? h`<div class="skg">${d.skills.map(x => card(x, mine(x) ? h`<span class="sky" title="In your library" role="img" aria-label="In your library">${TICK}</span>` : ''))}</div>` : h`<p class="mute sk8">No skills in it.</p>`) })}`
}
/** `route` holds what stands after #/skills in the address: nothing, a name, or a place on GitHub. */
export function skills(route = []) {
  const programs = S.cliprogs && route[0] === 'skills' && route[1] === 'programs'
  if (!programs) { loadSkills(); emblems() }
  if (route[1] === 'from' && route[2]) { if (!SK.repos[route[2]] && SK.from !== route[2]) { SK.from = route[2]; stock(); queueMicrotask(() => unfold(route[2])) } return from(route[2]) }
  if (!programs && route[1] && SK.list) {
    const [, a, b = ''] = route, x = a.includes('/') ? { repo: a, path: b, ...SK.repos[a]?.skills?.find(s => s.path === b) } : SK.list.find(s => s.id === a), is = SK.at && (SK.at.id || key(SK.at))
    if (!x) return h`<div class="page"><div class="none1 sk8"><p>That skill is not in your library.</p><a class="btn" href="#/skills">See your skills</a></div></div>`
    if (is !== (x.id || key(x))) { SK.at = x; SK.sure = ''; queueMicrotask(() => show(x)) }
    return one()
  }
  SK.at = null
  if (SK.y) { const y = SK.y; SK.y = 0; requestAnimationFrame(() => document.getElementById('main')?.scrollTo(0, y)) }
  const tab = programs ? 'programs' : route[0] === 'tools' ? 'tools' : SK.tab || 'top', on = tab === 'mine', find = programs ? 'Search programs' : on ? 'Search your skills' : tab === 'tools' ? 'Search tools' : 'Search the shop', front = !on && tab === 'top' && !SK.q.trim() && SK.list ? shop() : null
  return h`<div class="page wide ${route[0] === 'tools' ? '' : 'mm0'}"><header class="bar1 skhd9"><h1 class="sr">Skills</h1><div class="glide seg" role="group" aria-label="Show">${[['top', 'Shop'], ['mine', 'Library', SK.list?.length], ['tools', 'Tools'], ...(S.cliprogs ? [['programs', 'Programs']] : [])].map(([k, w, n]) => h`<button data-act="sktab" data-v="${k}" aria-pressed="${tab === k}">${w}${n ? h`<span class="num">${n}</span>` : ''}</button>`)}</div>
      <span class="push row"><label class="bq">${icon('search')}<input type="text" id="skq" data-in="skq" value="${SK.q}" placeholder="${find}" aria-label="${find}" autocomplete="off"></label></span></header>
    ${programs ? cliPrograms(SK.q) : tab === 'tools' ? apps(route, SK.q) : h`<div class="lg1"><div class="lg2">${!SK.list ? h`<div class="skg">${wait(6)}</div>` : on ? h`${library()}${SK.q.trim() ? '' : maybe()}` : front || (queueMicrotask(() => { if (!SK.found[ask()] && !SK.why) search() }), discover())}</div></div>`}</div>`
}
const ASK = { computer: 'browser', space: '3d', art: 'design', media: 'video', papers: 'pdf', data: 'data', safety: 'security', research: 'research', writing: 'writing', plan: 'marketing', links: 'mcp', code: 'code' }
export const SKACT = {
  ...SHOPACT, ...CLIPACT,
  unpick(e, d) { delete PICK[d.v]; changed(); setTimeout(() => document.getElementById(d.v.startsWith('msg') ? 'msg' : d.v)?.focus()) },
  /** In your library a kind narrows what you see; elsewhere it is what GitHub is asked for. */
  skkind(e, d) {
    SK.kind = SK.kind === d.v ? '' : d.v; if (SK.tab === 'mine' || SK.tab === 'top' && SHOP.d && !SK.q.trim()) { if (SK.tab === 'top') SHOP.all = ''; return changed() }
    SK.q = SK.kind ? ASK[SK.kind] : ''; const i = document.getElementById('skq'); if (i) i.value = SK.q
    changed(); search()
  },
  sktab(e, d) {
    const at = location.hash.startsWith('#/tools'), programs = location.hash === '#/skills/programs'
    if (d.v === 'tools' ? at : d.v === 'programs' ? programs : !at && !programs && SK.tab === d.v) return
    if (d.v === 'tools' || d.v === 'programs') location.hash = d.v === 'tools' ? '#/tools' : '#/skills/programs'
    else { if (at || programs) location.hash = '#/skills'; SK.tab = d.v }
    SK.kind = ''; SK.q = ''; const i = document.getElementById('skq'); if (i) i.value = ''; changed(); clearTimeout(late)
    if (d.v !== 'mine' && d.v !== 'tools' && d.v !== 'programs') search()
  },
  skretry: () => search(),
  skfold(e, d) { if (SK.tab === 'mine') { SK.shut.has(d.v) ? SK.shut.delete(d.v) : SK.shut.add(d.v); return changed() } if (SK.open.has(d.v)) { SK.open.delete(d.v); changed() } else unfold(d.v) },
  skopen(e, d) { location.hash = '#/skills/' + d.id },
  sknew(e, d) { const x = SK.list.find(s => s.id === d.id); if (x) location.hash = link({ repo: x.repo, path: x.path }) },
  async skadd() {
    const x = { ...SK.at, ...SK.full[key(SK.at)] }; SK.busy = key(x); changed()
    try { const r = await post('addskill', { repo: x.repo, path: x.path, sha: x.sha }); delete SK.full[r.id]; SK.news = SK.news?.filter(i => i !== r.id) || null; await loadSkills(true); toast(`Every agent can use ${r.name} now`) } catch (e) { fail(e) }
    SK.busy = ''; changed()
  },
  async skuse(e, d) { const x = SK.list.find(s => s.id === d.id); x.on = !x.on; changed(); try { await post('useskill', { id: x.id, on: x.on }) } catch (e) { x.on = !x.on; changed(); fail(e) } },
  async sktrust(e, d) { const x = SK.list.find(s => s.id === d.id); x.trust = !x.trust; changed(); try { await post('trustskill', { id: x.id, on: x.trust }) } catch (e) { x.trust = !x.trust; changed(); fail(e) } },
  async skdrop(e, d) {
    if (SK.sure !== d.id) { SK.sure = d.id; return changed() }
    try { await post('dropskill', { id: d.id }); SK.list = SK.list.filter(s => s.id !== d.id); location.hash = '#/skills' } catch (e) { fail(e) }
    SK.sure = ''; changed()
  },
}
export const SKIN = { skq: v => { SK.q = v; if (location.hash.startsWith('#/tools') || location.hash === '#/skills/programs') return changed(); if (SK.tab !== 'mine') SK.kind = ''; changed(); clearTimeout(late); if (SK.tab !== 'mine') late = setTimeout(search, 600) } }
// Back from a skill you stand where you were in the list.
document.addEventListener('click', e => { if (e.target.closest?.('.skc>a')) keepPlace() }, true)
