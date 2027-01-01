// Your projects on GitHub, and their issues: press one and it opens here; tick some issues and agents start on all of them.
import { ago, get, h, icon, md, post, toast } from './core.js?v=d3e30099f3'
import { S, all, changed, colonyOf, mark, sign, usable } from './store.js?v=7a4e8536ff'
import { sigil } from './sigil.js?v=9e8d544068'
import { github } from './github.js?v=f68c0c2b68'
import { projects } from './start.js?v=16f55e1c10'
import { botsNow } from './bots.js?v=ef6f660408'
import { empty } from './void.js?v=cf16714831'
import { TRACKERACT, trackerPage, trackerSource, trackerSwitch } from './trackers.js?v=717d75a3be'

export const HB = { l: null, i: {}, q: '', bad: '', on: {}, open: '', who: '', busy: '' }
const base = n => n.split('/')[1], when = t => t ? ago(Date.parse(t) / 1000) : ''
let poll = 0
async function load(fresh) {
  if (HB.busy === 'l') return
  HB.busy = 'l'
  try { const d = await get('hub' + (fresh ? '?now=1' : '')); HB.l = d.repos; HB.doing = d.doing; HB.at = d.on; HB.bad = '' } catch (e) { HB.bad = e.message; HB.l ||= [] }
  HB.busy = ''; changed()
  clearTimeout(poll)
  if (Object.values(HB.doing || {}).some(x => x.state === 'work')) poll = setTimeout(watch, 500)
}
async function watch() {
  const d = await get('hub').catch(() => null); if (!d) return
  HB.l = d.repos; HB.doing = d.doing; HB.at = d.on; changed()
  const x = HB.want && d.doing[HB.want]
  if (x?.state === 'ok') { HB.want = ''; location.hash = '#/' + colonyOf(x.path) } else if (x?.state === 'bad') { toast(x.why, true); HB.want = '' }
  if (Object.values(d.doing).some(x => x.state === 'work')) poll = setTimeout(watch, 500)
}
async function read(repo, fresh) {
  if (HB.i[repo] === 'busy') return
  HB.i[repo] ||= 'busy'
  try { HB.i[repo] = await get('issues?repo=' + encodeURIComponent(repo) + (fresh ? '&now=1' : '')) } catch (e) { HB.i[repo] = { bad: e.message, issues: [] } }
  changed()
}
const hit = (q, ...w) => !q || q.toLowerCase().split(/\s+/).every(x => w.join(' ').toLowerCase().includes(x))
const blank = (k, title, text = '', act = '') => empty({ k: 'hub' + k, title, text, act }), again = repo => h`<button class="vo6" data-act="hubnew" data-repo="${repo || ''}">${icon('again1')}Try again</button>`
const sorry = (w, repo) => /Sign in/.test(w) ? blank('in', 'Your projects on GitHub', 'Open one here, or hand its issues to agents.', h`<button class="vo6" data-act="hubsign">${icon('github')}Sign in to GitHub</button>`) : blank('bad', w, '', again(repo))
const rows = n => h`<div class="hbl" aria-label="Loading">${Array.from({ length: n }, (_, i) => h`<div class="hbr skl" data-k="s${i}"><i></i><b style="width:${30 + i * 37 % 40}%"></b></div>`)}</div>`

function repos1() {
  if (!HB.l) { load(); return rows(8) }
  if (HB.bad) return sorry(HB.bad)
  const l = HB.l.filter(r => hit(HB.q, r.name, r.about, r.lang))
  return l.length ? h`<div class="hbl">${l.map(r => { const d = HB.doing?.[r.name], at = d?.state === 'work'
    return h`<div class="hbr" data-k="${r.name}"><button class="hbn" data-act="hubopen" data-v="${r.name}" data-repo="${r.here}" ${at ? 'disabled' : ''}>${r.here ? sigil(r.here, [], 18) : icon(r.private ? 'lock' : 'repo')}<span class="hbt1"><b class="cut">${base(r.name)}</b>${r.about ? h`<small class="cut">${r.about}</small>` : ''}</span><span class="hb7 hide1">${r.lang}</span><span class="hb7 num">${when(r.pushed)}</span></button>
      ${at ? h`<span class="cz9 hbg"><i class="hbp"><em style="width:${Math.round(d.at * 100)}%"></em></i><span class="num">${Math.round(d.at * 100)}%</span></span>` : h`<button class="cz9" data-act="hubopen" data-v="${r.name}" data-repo="${r.here}">${icon(r.here ? 'to' : 'dl1')}${r.here ? 'Open' : 'Get'}</button>`}</div>` })}</div>` : blank('none', HB.q ? 'No project by that name' : 'No projects on GitHub yet')
}
const taskOf = (name, n) => all().filter(t => (t.issue?.source || 'github') === 'github' && t.issue?.n === n && t.issue.name === name && t.state !== 'discarded').at(-1)
function issues1(repo) {
  const d = HB.i[repo]
  if (!d) { read(repo); return rows(6) }
  if (d === 'busy') return rows(6)
  if (d.bad) return sorry(d.bad, repo)
  if (!d.name) return blank('off', 'This project is not on GitHub', '', h`<button class="vo6" data-act="hubtab" data-v="">Get one from GitHub</button>`)
  const l = d.issues.filter(x => hit(HB.q, '#' + x.n, x.title, x.labels.join(' '), x.by))
  return l.length ? h`<div class="hbl">${l.map(x => { const t = taskOf(d.name, x.n), k = repo + x.n, open = HB.open === k
    return h`<div class="hbi" data-k="${x.n}"><div class="hbr"><label class="hbc"><input type="checkbox" data-act="hubtick" data-v="${k}" ${HB.on[k] ? 'checked' : ''} aria-label="Choose #${x.n}"></label><button class="hbn" data-act="hubread" data-v="${k}" aria-expanded="${open}"><span class="num hb7">#${x.n}</span><span class="hbt1"><b class="cut">${x.title}</b></span>${x.labels.length ? h`<span class="hb7 hide1 cut">${x.labels.join(', ')}</span>` : ''}<span class="hb7 num">${when(x.t)}</span></button>${t ? h`<a class="cz9" href="#/task/${t.id}/talk">${sign(t)}${t.call}</a>` : h`<button class="cz9" data-act="hubgo" data-repo="${repo}" data-n="${x.n}" ${HB.busy ? 'disabled' : ''}>${icon('play')}Start</button>`}</div>
      <div class="foldy" ${open ? 'data-open' : ''}><div>${open ? h`<div class="hbb"><p class="hb7"><b>${x.by}</b> wrote</p><div class="md">${x.body ? md(x.body) : 'No description.'}</div>${x.says.map(c => h`<p class="hb7"><b>${c.by}</b> added</p><div class="md">${md(c.text)}</div>`)}<a class="hb7" href="${x.url}" target="_blank" rel="noreferrer">Open on GitHub${icon('out')}</a></div>` : ''}</div></div></div>` })}</div>` : blank('i' + repo, HB.q ? 'No issue like that' : 'No open issues', HB.q ? '' : 'What people report on GitHub shows up here.', HB.q ? '' : h`<a class="vo6" href="https://github.com/${d.name}/issues/new" target="_blank" rel="noreferrer">Write one on GitHub${icon('out')}</a>`)
}
export function hub(route) {
  const at = route[1] === 'issues' ? 'issues' : 'repos', source = at === 'issues' && trackerSource(route[2])
  const tabs = h`<nav class="us6" aria-label="GitHub"><button data-act="hubtab" data-v="" aria-pressed="${at === 'repos'}">Projects</button><button data-act="hubtab" data-v="/issues" aria-pressed="${at === 'issues'}">Issues</button></nav>`
  if (source) return trackerPage(source, tabs)
  if (!HB.l) load()
  const ps = projects().filter(([p]) => HB.at?.includes(p)), repo = at === 'issues' ? ps.find(([p]) => p === route[2])?.[0] || ps.find(([p]) => p === S.scope)?.[0] || ps[0]?.[0] || '' : ''
  const picks = Object.keys(HB.on).filter(k => HB.on[k] && k.startsWith(repo)).map(k => +k.slice(repo.length)), ready = [...botsNow(), ...S.agents.filter(usable)], who = ready.find(a => a.id === (HB.who || localStorage.who)) || ready[0]
  const body = HB.bad ? sorry(HB.bad) : at === 'issues' ? repo ? issues1(repo) : HB.l ? blank('open', 'Get a project first', 'Then its issues are here.', h`<button class="vo6" data-act="hubtab" data-v="">Your projects</button>`) : rows(6) : repos1(), bare = String(body).includes('class="void')
  return h`<div class="page wide hb0 ${bare ? 'hbv' : ''}"><header class="hbh">${tabs}${at === 'issues' ? trackerSwitch('github') : ''}
      ${at === 'issues' && ps.length ? h`<label class="sel">${icon('folder')}<select data-pick="hubrepo" aria-label="Project">${ps.map(([p, n]) => h`<option value="${p}" data-sig="${p}" ${p === repo ? 'selected' : ''}>${n}</option>`)}</select>${icon('down')}</label>` : ''}<span class="push"></span>
      ${at === 'issues' && who && !bare ? h`<label class="sel">${mark(who.id)}<select data-pick="hubwho" aria-label="Who works on them">${ready.map(a => h`<option value="${a.id}" data-logo="${a.id}" ${a.id === who.id ? 'selected' : ''}>${a.name}</option>`)}</select>${icon('down')}</label>` : ''}${picks.length ? h`<button class="cz9" data-act="hubgo" data-repo="${repo}" data-n="${picks.join(',')}" ${HB.busy ? 'disabled' : ''}>${icon('play')}Start ${picks.length}</button>` : ''}
      ${HB.bad || bare && !HB.q ? '' : h`<label class="hbs">${icon('search')}<input type="text" data-in="hubq" id="hubq" value="${HB.q}" placeholder="Search" aria-label="Search" autocomplete="off"></label>`}<button class="tool" data-act="hubnew" data-repo="${repo}" aria-label="Refresh" title="Refresh">${icon('again1')}</button></header>
    ${body}</div>`
}
export const HUBACT = {
  ...TRACKERACT,
  hubtab(e, d) { HB.q = ''; location.hash = '#/github' + d.v }, hubsign: () => github(() => { HB.l = null; HB.bad = ''; HB.i = {}; changed() }),
  hubnew(e, d) { if (d.repo) { delete HB.i[d.repo]; changed(); read(d.repo, true) } else { HB.l = null; HB.bad = ''; changed(); load(true) } },
  async hubopen(e, d) { if (d.repo) return void (location.hash = '#/' + colonyOf(d.repo)); HB.want = d.v; try { await post('hub', { do: 'open', name: d.v }); watch() } catch (x) { toast(x.message, true) } },
  hubread(e, d) { HB.open = HB.open === d.v ? '' : d.v; changed() }, hubtick(e, d) { HB.on[d.v] = e.target.checked; changed() },
  async hubgo(e, d) {
    const ready = [...botsNow(), ...S.agents.filter(usable)], a = ready.find(x => x.id === (HB.who || localStorage.who)) || ready[0], l = d.n.split(',').map(Number)
    if (!a) return toast('Connect an agent first', true)
    HB.busy = 'go'; changed()
    try { const r = await post('hub', { do: 'start', repo: d.repo, issues: l, ...(a.bot ? { bot: a.bot } : { engine: a.id }) }); HB.on = {}; if (r.ids.length === 1) location.hash = `#/task/${r.ids[0]}/talk` } catch (x) { toast(x.message, true) }
    HB.busy = ''; changed()
  },
  hubclose: async (e, d) => { try { await post('hub', { do: 'close', task: d.id }); toast('Closed on GitHub') } catch (x) { toast(x.message, true) } },
}
