// One past session. Above: what it used, and every turn as a bar in the order it happened.
// Below: the turns on the left, and on the right the one you picked, so nothing sends you back and forth.
import { empty } from './void.js?v=590ada289d'
import { fileList, filesPage } from './shown.js?v=b1ac0f8037'
import { oldOne } from './files.js?v=a6188e0996'
import { ago, count, day, dur, h, icon, many, md, money, now, unfold, waits } from './core.js?v=06a6512a7f'
import { S, changed, mark, usable } from './store.js?v=4742d021c3'
import { called, seek, waterfall } from './trace.js?v=37cfdf4ef2'
import { head } from './head.js?v=6325725aff'
import { earlier, follow } from './before.js?v=a078993086'
import { handTo } from './floor.js?v=03a97bc7c1'
import { N, aim1, goBox, unaim } from './start.js?v=065ec1481f'
import { OLDV, scene1 } from './scene.js?v=e2eb3ed4df'
import { givenBox, givenStrip, stopRun } from './given.js?v=eeb6b14256'

const homeOf = id => (S.sessions || []).find(f => f.chats.some(c => c.id === id) || [...f.jobs, ...f.chats.flatMap(c => c.jobs)].some(j => j.people.some(p => p.runs.some(r => r.id === id))))
/** The same views as a project has, one row of them under the name. */
const seg1 = (id, at, n) => [...OLDV, [String(n ?? 0), 'dots', 'Usage']].map(([x, ic, w]) => h`<a href="#/traces/${encodeURIComponent(id)}${x && '/' + x}" data-k="${w}" ${w.toLowerCase() === at.toLowerCase() ? h`aria-current="true"` : ''} title="${w}">${icon(ic)}<span>${w}</span>${w === 'Files' && fileList(oldOne(id)).length ? h`<small class="num">${fileList(oldOne(id)).length}</small>` : ''}</a>`)
/** Its top: the session it was started from comes first, then its project. */
function top1(id, info, name, at, n, more) {
  const f = homeOf(id), task = info?.up?.startsWith('task:') && S.tasks[info.up.slice(5)], up = info?.up && (task ? { id: task.id, title: task.title, task } : seek(info.up))
  return head({ k: id, title: name, who: info ? mark(info.by) : '', back: h`<a class="tool" href="#/data/sessions" aria-label="All sessions" title="All sessions">${icon('back')}</a>`,
    state: info && (info.on || now() - info.t < 90) ? h`<span class="sta1 live1"><i class="dot running"></i>${info.on ? 'Working' : 'Open now'}</span>` : '',
    facts: [up && h`<a href="${up.task ? '#/task/' + up.id : '#/traces/' + encodeURIComponent(up.id)}" title="Given out by this one">${icon('up1')}<span class="cut">${up.title}</span></a>`, f && !f.titled && h`<span class="cut">${f.name}</span>`, more],
    time: info && !more ? ago(info.t) : '',
    tabs: seg1(id, at, n),
    acts: info?.given ? stopRun(info) : info && f ? handTo({ id, act: 'handchat', list: S.agents.filter(a => a.id !== info.by && usable(a)), busy: N.busy, say: 'It reads this whole conversation and goes on from here.' }) : '' })
}
/** Points the box at this conversation, so that what is sent next goes on from it. */
export function aimAt(id) {
  const info = seek(id), f = homeOf(id)
  if (info && f) aim1({ id, title: called(info)[0], by: info.by, path: f.path, place: f.place })
  return !!(info && f)
}
const V = { by: 'cost', only: 'all', q: '', max: 200, end: false }
const size = b => b > 1e9 ? (b / 1e9).toFixed(1) + ' GB' : b > 1e6 ? Math.round(b / 1e6) + ' MB' : Math.max(1, Math.round(b / 1e3)) + ' KB'
const DAYS1 = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short' }), date = t => DAYS1.format(t * 1000)
const HOURS1 = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit' }), hour = t => HOURS1.format(t * 1000)
const to = (id, n) => `#/traces/${encodeURIComponent(id)}/${n}`
/** What you typed, without the pictures' placeholders and the folder an app puts in front. */
function asked(t) {
  const pics = (t.label.match(/\[image[^\]]*\]/gi) || []).length
  const text = t.label.replace(/\[image[^\]]*\]/gi, ' ').replace(/^\s*[A-Za-z]:\\\S+\s+(?=\S)/, '').replace(/\\(?=\s|$)/g, '').replace(/\s+/g, ' ').trim()
  return { text, pics }
}
/** The same with its lines kept, for the place where it is read in full. */
const bare = s => s.replace(/\[image[^\]]*\]/gi, ' ').replace(/^\s*[A-Za-z]:\\\S+\s+(?=\S)/, '').replace(/\\$/gm, '').replace(/\n{3,}/g, '\n\n').trim()
const VALUE = { cost: t => t.cost || 0, time: t => t.secs, steps: t => t.tools, failed: t => t.errors || 0 }
const SAY = { cost: t => money(t.cost), time: t => dur(t.secs), steps: t => many(t.tools, 'step'), failed: t => many(t.errors || 0, 'failed step') }

/** The turn shown when none is chosen: the one that used the most. */
export const first = s => s.turns.reduce((a, t) => (t.cost || 0) > (a?.cost ?? -1) ? t : a, null)?.n ?? null
function rows(s) {
  const q = V.q.trim().toLowerCase()
  const l = s.turns.filter(t => (V.only !== 'failed' || t.errors) && (!q || (t.label + ' ' + (t.said || '')).toLowerCase().includes(q)))
  return V.only === 'most' ? l.sort((a, b) => VALUE[V.by](b) - VALUE[V.by](a)) : V.end ? l.reverse() : l
}

/** The conversation itself, with the box to go on right under it. */
function reading(id, v) {
  const made = v === 'files'
  const info = seek(id), [name] = called(info), f = homeOf(id), s = S.sess[id], ok = f && info
  if (info?.given || !aimAt(id)) unaim()
  if (info && !v && (info.on || now() - info.t < 90)) follow(id)
  return h`<div class="page old1" data-k="o${id}">${top1(id, info, name, v || 'Conversation', s?.turns && first(s))}
    ${made ? filesPage(oldOne(id)) : v ? scene1(id, v) : h`<div class="bench one1"><div class="chat">${earlier(id)}</div></div>
    ${info?.given ? givenBox(info) : ok ? h`${givenStrip(id)}${goBox()}` : ''}`}</div>`
}
export function session(id, n) {
  if (typeof n !== 'number') return reading(id, n)
  const s = S.sess[id], info = seek(id), [name] = called(info)
  if (!s) return h`<div class="page">${waits()}</div>`
  if (s.error) return empty({ k: id, title: 'This session can’t be read', text: s.error })
  const ts = s.turns
  if (!ts.length) return empty({ k: id, title: 'Nothing was asked here', text: 'This session holds no messages.' })
  const sum = k => ts.reduce((a, t) => a + (t[k] || 0), 0), cost = sum('cost'), secs = sum('secs'), steps = sum('tools'), bad = sum('errors'), hit = ts.filter(t => t.errors).length
  const top = ts.map(t => t.cost || 0).sort((a, b) => b - a).slice(0, 10).reduce((a, c) => a + c, 0), long = Math.max(...ts.map(t => t.secs))
  const from = date(ts[0].t0), till = date(ts.at(-1).t0), pick = n ?? first(s)
  return h`<div class="pst1" data-k="s${id}">${top1(id, info, name, 'Usage', pick, h`<span class="num">${from === till ? from : `${from} to ${till}`}, ${many(ts.length, 'turn')}${info ? `, ${size(info.size)}` : ''}${s.cut ? ', only the end is read' : ''}</span>`)}
    ${chart(id, ts, pick, [['cost', 'Cost', money(cost), ts.length > 10 ? `${Math.round(top / (cost || 1) * 100)}% in ten turns` : 'At list price'], ['time', 'Time', dur(secs), `Longest ${dur(long)}`], ['steps', 'Steps', count(steps), `${Math.round(steps / ts.length)} a turn`], ['failed', 'Failed', count(bad), `In ${many(hit, 'turn')}`]])}
    <div class="psb"><section class="psl"><div class="psq"><span class="fq">${icon('search')}<input type="text" id="pastq" data-in="pastq" placeholder="Search what you asked" value="${V.q}" aria-label="Search this session"></span>
        <div class="glide seg">${[['all', 'All'], ['most', 'Most'], ['failed', 'Failed']].map(([k, w]) => h`<button data-act="pastonly" data-v="${k}" aria-pressed="${V.only === k}" title="${{ all: 'In the order they happened', most: `Most ${{ cost: 'expensive', time: 'time', steps: 'steps', failed: 'failed steps' }[V.by]} first`, failed: 'With a failed step' }[k]}">${w}</button>`)}</div></div>
        <div class="psr" id="pastrows">${list(id, s, pick)}</div></section>
      <section class="psd" id="pastone" data-k="one">${one(id, s, pick)}</section></div></div>`
}

/** The totals are the switch of the chart under them: press one and the dots show it, turn by turn. */
function chart(id, ts, pick, figs) {
  const f = VALUE[V.by], big = Math.max(...ts.map(f), 1e-9), groups = []
  for (const t of ts) { const d = date(t.t0); if (groups.at(-1)?.[0] !== d) groups.push([d, []]); groups.at(-1)[1].push(t) }
  return h`<div class="psc"><div class="psk" role="group" aria-label="What the bars show">${figs.map(([k, w, v, x]) => h`<button data-act="pastby" data-v="${k}" aria-pressed="${V.by === k}"><b class="num ${k === 'failed' && v !== '0' ? 'bad' : ''}">${v}</b><span>${w}</span><small>${x}</small></button>`)}</div>
    <div class="psbars ${V.by === 'failed' ? 'red1' : ''}">${groups.map(([d, l]) => h`<div style="flex:${l.length} 1 0" data-k="${d}"><div>${l.map(t => h`<a href="${to(id, t.n)}" data-k="b${t.n}" class="${t.errors && f(t) ? 'bad1' : f(t) ? '' : 'nil1'}" ${t.n === pick ? 'data-on' : ''} style="--n:${f(t) ? Math.max(1, Math.round(f(t) / big * 8)) : 0}" data-tip="${hour(t.t0)}, ${SAY[V.by](t)}. ${asked(t).text.slice(0, 70) || 'A picture'}" aria-label="Turn ${t.n + 1}"></a>`)}</div><span class="mute small cut">${l.length / ts.length > .03 ? d : ''}</span></div>`)}</div></div>`
}

function list(id, s, pick) {
  const l = rows(s), shown = l.slice(0, V.max), f = VALUE[V.by], big = Math.max(...s.turns.map(f), 1e-9)
  let d = ''
  return h`${l.length ? '' : h`<p class="mute small none3">${V.q ? 'No turn matches.' : 'No step failed in this session.'}</p>`}${shown.map(t => {
    const { text, pics } = asked(t), most = V.only === 'most', new_ = !most && date(t.t0) !== d, n = f(t) ? Math.max(1, Math.round(f(t) / big * 10)) : 0; d = date(t.t0)
    const more = [pics ? h`<span title="${many(pics, 'picture')}">${icon('image')}${pics}</span>` : '', t.files ? h`<span title="${many(t.files, 'file')} changed">${icon('file')}${t.files}</span>` : '', t.errors && V.by !== 'failed' ? h`<span class="bad" title="${many(t.errors, 'step')} failed">${icon('warn')}${t.errors}</span>` : ''].filter(String)
    return h`${new_ ? h`<h3 data-k="d${d}">${d}</h3>` : ''}<a class="ps1" data-k="t${t.n}" href="${to(id, t.n)}" ${t.n === pick ? h`aria-current="true"` : ''}><span class="ps3 num">${hour(t.t0)}${most ? h`<small>${date(t.t0)}</small>` : ''}</span><i class="ps4"></i><span class="ps2"><b class="two">${text || (t.said || '').replace(/[*`#]+/g, '') || 'A picture'}</b><span class="ps5 num"><span class="ps6 ${V.by === 'failed' ? 'red1' : ''}" aria-hidden="true">${[...Array(10)].map((_, i) => h`<i class="${i < n ? 'on' : ''}"></i>`)}</span><em>${SAY[V.by](t)}</em>${more}</span></span></a>`
  })}${l.length > V.max ? h`<button class="btn small" data-act="pastmore" style="margin:10px">Show ${Math.min(300, l.length - V.max)} more</button>` : ''}`
}

/** The turn you picked: what you asked, what came of it, and where the time went. */
function one(id, s, n) {
  const t = s.turns.find(t => t.n === n), spans = s.spans?.[n]
  if (!t) return h`<p class="mute">That turn is not in this session.</p>`
  const { text, pics } = asked(t), i = s.turns.indexOf(t), near = [[-1, 'back', 'Previous turn'], [1, 'right', 'Next turn']]
  const said = spans?.findLast(x => x.kind === 'model' && x.lane === 'main' && x.text)?.text || t.said
  const whole = spans?.find(x => x.kind === 'user')?.text, words = (whole ? bare(whole) : text) || '', key = 'ask' + n, long = words.length > 360 || words.split('\n').length > 9, all = S.wide[key]
  return h`<div data-k="n${n}" class="rise"><div class="row pso"><span class="mute small num">Turn ${i + 1} of ${s.turns.length}, ${day(t.t0)}</span><span class="push row" style="gap:2px">${near.map(([k, ic, w]) => s.turns[i + k] ? h`<a class="tool" href="${to(id, s.turns[i + k].n)}" aria-label="${w}" title="${w}">${icon(ic)}</a>` : h`<span class="tool" aria-disabled="true">${icon(ic)}</span>`)}</span></div>
    <div class="psa"><div class="md ${long && !all ? 'clip2' : ''}">${words ? md(words) : h`<p>A picture</p>`}</div>${long ? h`${unfold(key, all)}` : ''}</div>${pics ? h`<p class="mute small row pic2">${icon('image')}With ${many(pics, 'picture')}</p>` : ''}
    <p class="chips1 num"><span>${money(t.cost)}</span><span>${dur(t.secs)}</span><span>${many(t.tools, 'step')}</span>${t.errors ? h`<span class="bad">${t.errors} failed</span>` : ''}${t.files ? h`<span>${many(t.files, 'file')} changed</span>` : ''}${t.subs ? h`<span>${many(t.subs, 'helper')}</span>` : ''}</p>
    ${said ? h`<h3>What came of it</h3><div class="md psm ${said.length > 700 && !S.wide['say' + n] ? 'clip1' : ''}">${md(said)}</div>${said.length > 700 ? h`${unfold('say' + n, S.wide['say' + n])}` : ''}` : ''}
    <h3>Where the time went</h3>${spans ? waterfall(spans, false) : h`<div class="hush"><i></i><i></i><i></i></div>`}</div>`
}

export const PAST = {
  pastby(e, d) { V.by = d.v; changed() },
  pastonly(e, d) { V.only = d.v; V.max = 200; document.getElementById('pastrows')?.scrollTo(0, 0); changed() },
  pastmore() { V.max += 300; changed() },
}
export const pastq = v => { V.q = v; V.max = 200; changed() }
/** Arrow keys walk through the turns. */
export function pastKey(e) {
  if (!['ArrowDown', 'ArrowUp'].includes(e.key) || !document.querySelector('.pst1') || e.target.matches('input,textarea,select')) return false
  const l = [...document.querySelectorAll('.ps1')], i = l.findIndex(a => a.hasAttribute('aria-current')), a = l[Math.max(0, Math.min(l.length - 1, i + (e.key === 'ArrowDown' ? 1 : -1)))]
  if (a) { location.hash = a.hash; a.scrollIntoView({ block: 'nearest' }) }
  return true
}
