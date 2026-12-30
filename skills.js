// Skills: ways of doing a job, written once and offered to every agent. New ones come from GitHub; you read one before you add it.
import { ago, get, h, icon, many, md, post, toast } from './core.js'
import { S, agent, changed, mark } from './store.js'
import { isMade, shelf } from './made.js'
import { APPS } from './apps.js'

export const SK = { tab: '', q: '', at: null, list: null, found: {}, repos: {}, open: new Set(), shut: new Set(), full: {}, busy: '', sure: '', why: '', news: null }
const key = x => x.repo + '|' + x.path, short = n => n >= 1000 ? (n / 1000).toFixed(n >= 100000 ? 0 : 1).replace(/\.0$/, '') + 'k' : String(n)
const mine = x => SK.list?.find(s => key(s) === key(x)), fail = e => toast(e.message, true)
const ask = () => 'skillfind?' + (SK.tab === 'new' ? 'new=1&' : '') + 'q=' + encodeURIComponent(SK.q.trim())
/** Asked for when the page opens. What has changed at its source is looked up once, behind it. */
export async function loadSkills(again) {
  if (loadSkills.on || SK.list && !again) return
  loadSkills.on = true; SK.none = 0
  try { SK.list = await get('skills') } catch { SK.list ||= [] }
  loadSkills.on = false; SK.tab ||= SK.list.length ? 'mine' : 'top'; if (SK.tab !== 'mine') search(); changed()
  if (SK.news == null && SK.list.length) { SK.news = []; get('skillnews').then(l => { SK.news = l; changed() }).catch(() => {}) }
}
/** The same list where you write or read a conversation; GitHub is not asked for that. */
export async function have() {
  if (SK.list || SK.none > Date.now() - 20000) return SK.list || []
  SK.none = Date.now()
  const l = await get('skills').catch(() => [])
  if (l.length && !SK.list) { SK.list = l; SK.tab ||= 'mine'; changed() }
  return SK.list || []
}
/** How a skill you picked stands at the start of a message. */
export const SAYS = /^Use the ([\w .-]{1,64}?) skill(?::\s*|\.\s*|$)/
export const says = x => `Use the ${x.name} skill: `
const called = id => SK.list?.find(x => x.id === id)?.name || id
export const pill = id => h`<button class="skp" data-act="skopen" data-id="${id}" data-k="p${id}" title="Open this skill">${icon('skill')}<span class="cut">${called(id)}</span></button>`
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
const wait = n => Array.from({ length: n }, (_, i) => h`<div class="lgr sk1 sk0" data-k="w${i}"><i style="--w:${[34, 26, 30, 22][i % 4]}%"></i><i style="--w:${[52, 44, 58, 40][i % 4]}%"></i></div>`)
const row = (x, end) => h`<div class="lgr sk1 ${SK.at && (SK.at.id ? SK.at.id === x.id : key(SK.at) === key(x)) ? 'on' : ''}" data-k="${x.id || key(x)}"><button data-act="skat" data-id="${x.id || ''}" data-repo="${x.repo}" data-path="${x.path}"><b class="cut">${x.name}</b><span class="cut mute">${x.text}</span></button>${end}</div>`
const sw = x => h`<input type="checkbox" class="switch" data-act="skuse" data-id="${x.id}" ${x.on ? 'checked' : ''} aria-label="Offer ${x.name} to the agents" title="${x.on ? 'Offered to every agent' : 'Not offered'}">`
const ours = x => x.repo && !x.repo.includes('/'), lacks = x => x?.needs && !x.ready, need = x => x.needs[0].toUpperCase() + x.needs.slice(1)
const fold = (repo, on, ends, body) => h`<div data-k="${repo}"><button class="lg3" data-act="skfold" data-v="${repo}" aria-expanded="${on}">${icon(repo.includes('/') ? 'github' : 'skill')}<b class="cut">${repo}</b>${ends}${icon('down')}</button>${on ? body() : ''}</div>`
function side() {
  const a = SK.at, k = a.id || key(a), x = { ...a, ...SK.full[k] }, got = mine(x), old = got && !a.id && got.sha !== x.sha && x.sha, uses = (a.id && got?.used || []).map(id => S.tasks[id]).filter(Boolean), busy = SK.busy === key(x), made = uses.filter(t => t.changed?.some(f => f.status !== 'deleted' && isMade(f.path))).slice(-3).reverse()
  return h`<aside class="lg4 sk4" data-k="side${k}"><div class="lg8"><header><span class="lg9">${ours(x) ? h`${icon('skill')}<span class="cut">Comes with ${x.repo}</span>` : h`${icon('github')}<a class="cut" href="https://github.com/${x.repo}${x.sha ? `/tree/${x.sha}/${x.path}` : ''}" target="_blank" rel="noreferrer">${x.repo}</a>`}</span><button class="tool" data-act="skshut" aria-label="Close" title="Close">${icon('x')}</button></header>
    <h3>${x.name}</h3><p class="lg7">${x.text}</p>
    <div class="sk5">${got && !old ? h`${lacks(got) ? h`<a class="btn go" href="#/tools" data-act="skneed" data-v="${got.needs}">Get ${need(got)}</a>` : got.on ? h`<button class="btn go" data-act="sktry" data-id="${got.id}">Use it</button>` : ''}<label class="sk6">${sw(got)}<span>${lacks(got) ? `Works once ${need(got)} is here` : got.on ? 'Every agent can use it' : 'Switched off'}</span></label>${SK.news?.includes(got.id) && a.id ? h`<button class="btn" data-act="sknew" data-id="${got.id}">See the new version</button>` : ''}`
      : h`<button class="btn go" data-act="skadd" ${x.sha && x.body != null && !x.hidden && !busy ? '' : 'disabled'}>${busy ? h`<i class="spin"></i>${old ? 'Updating' : 'Adding'}` : h`${icon('plus')}${old ? 'Update to this version' : 'Add for every agent'}`}</button>`}</div>
    <dl><dt>Files</dt><dd>${x.files}${x.size ? h`<span class="mute">${x.size < 1000 ? x.size + ' B' : x.size < 1e6 ? Math.round(x.size / 1000) + ' KB' : (x.size / 1e6).toFixed(1) + ' MB'}</span>` : ''}</dd>${x.left ? h`<dt>Left out</dt><dd>${many(x.left, 'large picture')}</dd>` : ''}<dt>Scripts</dt><dd>${x.runs?.length ? h`${x.runs.length}${got && a.id ? h`<label class="sk6 skr">${h`<input type="checkbox" class="switch" data-act="sktrust" data-id="${got.id}" ${got.trust ? 'checked' : ''} aria-label="Run its scripts without asking">`}<span>${got.trust ? 'Run without asking' : 'You are asked first'}</span></label>` : ''}` : 'None'}</dd>${x.sha && !ours(x) ? h`<dt>Version</dt><dd><code>${x.sha.slice(0, 7)}</code></dd>` : ''}</dl>
    ${x.hidden ? h`<p class="lg7">Its text holds characters nobody can see, so it can’t be added.</p>` : ''}
    ${made.length ? h`<h4>Made with it</h4><div class="skm">${made.map(t => shelf(t, t.changed, 4, 'sk' + t.id))}</div>` : ''}
    ${uses.length ? h`<h4>Where it was used</h4><div class="lg5">${uses.slice(-5).reverse().map(t => h`<a data-k="${t.id}" href="#/task/${t.id}">${mark(t.engine)}<span class="lgw"><span>${t.title}</span><small class="cut">${agent(t.engine).name}</small></span>${icon('right')}</a>`)}</div>` : ''}
    <h4>What the agents read</h4>${x.why ? h`<p class="lg7">${x.why}</p>` : x.body == null ? h`<div class="sk0 sk7">${[90, 74, 82, 60, 78].map(w => h`<i style="--w:${w}%"></i>`)}</div>` : h`<div class="md sk3">${md(flow(x.body))}</div>`}
    ${got && a.id && !ours(x) ? h`<footer><button class="lgx ${SK.sure === got.id ? 'bad' : ''}" data-act="skdrop" data-id="${got.id}">${icon('trash')}${SK.sure === got.id ? 'Remove it?' : 'Remove'}</button></footer>` : ''}</div></aside>`
}
function library() {
  const q = SK.q.trim().toLowerCase(), l = SK.list.filter(x => !q || (x.name + ' ' + x.text).toLowerCase().includes(q)), by = new Map(l.filter(ours).map(x => [x.repo, []]))        // what comes with the program stands first
  for (const x of l) by.set(x.repo, [...by.get(x.repo) || [], x])
  if (!l.length) return h`<div class="none1 sk8"><p>${q ? 'No skill by that name.' : 'No skills yet.'}</p><button class="btn" data-act="sktab" data-v="top">Find some on GitHub</button></div>`
  return [...by].map(([repo, x]) => fold(repo, !SK.shut.has(repo), h`<span class="num">${x.length}</span>`, () => x.map(s => row(s, h`${lacks(s) ? h`<span class="mm3">Needs ${need(s)}</span>` : ''}${SK.news?.includes(s.id) ? h`<span class="mm3 decision">New version</span>` : ''}<span class="sk2 num mute">${s.used?.length ? many(s.used.length, 'use') : ''}</span>${sw(s)}`))))
}
function discover() {
  const l = SK.found[ask()]
  if (SK.why) return h`<div class="none1 sk8"><p>${SK.why}</p><button class="btn" data-act="skretry">Try again</button></div>`
  if (!l) return wait(7)
  if (!l.length) return h`<div class="none1 sk8"><p>Nothing on GitHub by that name.</p></div>`
  return l.map(r => { const d = SK.repos[r.repo], in_ = SK.list.filter(x => x.repo === r.repo).length; return fold(r.repo, SK.open.has(r.repo), h`<span class="cut mute sk9">${r.text}</span>${in_ ? h`<span class="mm3 merged">${in_} added</span>` : ''}<span class="num">★ ${short(r.stars)}</span>`,
    () => d?.why ? h`<p class="mute sk8">${d.why}</p>` : !d?.skills ? wait(3) : d.skills.length ? d.skills.map(x => row(x, mine(x) ? h`<span class="mm3 merged">Added</span>` : '')) : h`<p class="mute sk8">No skills in it.</p>`) })
}
export function skills() {
  loadSkills()
  const tab = SK.tab || 'mine', on = tab === 'mine'
  return h`<div class="page wide mm0"><header class="bar1"><h1>Skills</h1><div class="glide seg" role="group" aria-label="Show">${[['mine', 'Library', SK.list?.length], ['top', 'Popular'], ['new', 'New this month']].map(([k, w, n]) => h`<button data-act="sktab" data-v="${k}" aria-pressed="${tab === k}">${w}${n ? h`<span class="num">${n}</span>` : ''}</button>`)}</div>
      <span class="push row"><label class="bq">${icon('search')}<input type="text" id="skq" data-in="skq" value="${SK.q}" placeholder="${on ? 'Search your skills' : 'Search GitHub'}" aria-label="${on ? 'Search your skills' : 'Search GitHub'}" autocomplete="off"></label></span></header>
    <div class="lg1 ${SK.at ? 'two skw' : ''}"><div class="lg2">${!SK.list ? wait(6) : on ? library() : discover()}</div>${SK.at ? side() : ''}</div></div>`
}
export const SKACT = {
  sktab(e, d) { if (SK.tab === d.v) return; SK.tab = d.v; SK.at = null; SK.q = ''; const i = document.getElementById('skq'); if (i) i.value = ''; changed(); if (d.v !== 'mine') search() },
  skretry: () => search(), skshut() { SK.at = null; changed() },
  skfold(e, d) { if (SK.tab === 'mine') { SK.shut.has(d.v) ? SK.shut.delete(d.v) : SK.shut.add(d.v); return changed() } if (SK.open.has(d.v)) { SK.open.delete(d.v); changed() } else unfold(d.v) },
  skat(e, d) { const x = d.id ? SK.list.find(s => s.id === d.id) : SK.repos[d.repo]?.skills?.find(s => s.path === d.path); if (x) show(x) },
  async skopen(e, d) { location.hash = '#/skills'; await loadSkills(); const x = SK.list.find(s => s.id === d.id); if (x) { SK.tab = 'mine'; SK.q = ''; show(x) } },
  skneed(e, d) { APPS.q = d.v; APPS.cat = '' },
  sknew(e, d) { const x = SK.list.find(s => s.id === d.id); if (x) show({ repo: x.repo, path: x.path, name: x.name, text: x.text, files: x.files, size: x.size, runs: x.runs }) },
  async skadd() {
    const x = { ...SK.at, ...SK.full[key(SK.at)] }; SK.busy = key(x); changed()
    try { const r = await post('addskill', { repo: x.repo, path: x.path, sha: x.sha }); delete SK.full[r.id]; SK.news = SK.news?.filter(i => i !== r.id) || null; await loadSkills(true); toast(`Every agent can use ${r.name} now`) } catch (e) { fail(e) }
    SK.busy = ''; changed()
  },
  async skuse(e, d) { const x = SK.list.find(s => s.id === d.id); x.on = !x.on; changed(); try { await post('useskill', { id: x.id, on: x.on }) } catch (e) { x.on = !x.on; changed(); fail(e) } },
  async sktrust(e, d) { const x = SK.list.find(s => s.id === d.id); x.trust = !x.trust; changed(); try { await post('trustskill', { id: x.id, on: x.trust }) } catch (e) { x.trust = !x.trust; changed(); fail(e) } },
  async skdrop(e, d) {
    if (SK.sure !== d.id) { SK.sure = d.id; return changed() }
    try { await post('dropskill', { id: d.id }); SK.at = null; SK.list = SK.list.filter(s => s.id !== d.id) } catch (e) { fail(e) }
    SK.sure = ''; changed()
  },
}
export const SKIN = { skq: v => { SK.q = v; changed(); clearTimeout(late); if (SK.tab !== 'mine') late = setTimeout(search, 600) } }
