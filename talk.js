// One task as a conversation: your words, its answer, and between them one card with the steps.
import { givenStrip } from './given.js?v=eeb6b14256'
import { clock, dur, grew, h, icon, many, md, now, tickd, ticks, unfold } from './core.js?v=06a6512a7f'
import { noted } from './design.js?v=49a73ffedb'
import { marked } from './marks.js?v=26635bf68d'
import { S, all, mark, plat, queue, verdict } from './store.js?v=4742d021c3'
import { next } from './home.js?v=6f8e4728af'
import { edited, lines } from './floor.js?v=03a97bc7c1'
import { making } from './peek.js?v=cd000b014b'
import { course } from './course.js?v=71e85e9ebf'
import { R, broke } from './task.js?v=ce889877cd'
import { F, sort } from './files.js?v=a6188e0996'
import { isPage } from './deck.js?v=4a5ddf65f5'
import { attached } from './attach.js?v=c300c8323b'
import { shown, writer } from './crew1.js?v=8e509c34df'
import { art, isMade, linked, shelf, webPics } from './made.js?v=95f76b5ada'
import './shows.js?v=7dfd6e98bd'
import { ownWords, steps } from './run.js?v=582a2db0eb'
import { E, around } from './around.js?v=047949bb05'
import { earlier, joint, mine1 } from './before.js?v=a078993086'
import { looking, passedOn, remark } from './visit.js?v=f333762afe'
import { SAYS, cell, opened, pill } from './skills.js?v=4de3abc5ad'
import { listen } from './voice.js?v=c1893eedc7'
import { lanes } from './lanes.js?v=fdc6713dd2'
import { live as working, using, waits } from './now.js?v=fbbf5445c0'

const NAME = { WebFetch: ['globe', 'Open page'], WebSearch: ['search', 'Search web'], Bash: ['terminal', 'Run'], PowerShell: ['terminal', 'Run'] }
const KIND = { Read: 'r', Grep: 'r', Glob: 'r', Edit: 'e', Write: 'e', MultiEdit: 'e' }
const file = p => p.split(/[\\/]/).at(-1)
const isOpen = (k, first) => S.wide[k] ?? first

/** One step as a card: what it was, how it went, and what came of it behind a fold. */
function tool(s, live) {
  const k = KIND[s.name] || 'x', bad = s.ok === false, busy = s.t1 == null
  const rows = k === 'e' ? edited(s.input) : [], out = (s.out || '').trim().split('\n').filter(Boolean)
  const open = isOpen(s.id, k === 'e' || bad || busy && k === 'x'), n = k === 'e' && !bad ? rows.length : out.length, cap = 10, all = S.wide[s.id + '+']
  const add = rows.filter(r => r[0] === 'a').length, del = rows.filter(r => r[0] === 'd').length, long = n > cap + 2
  const cut = l => long && !all ? k === 'x' ? l.slice(-cap) : l.slice(0, cap) : l
  return h`<div class="tc" data-k="${s.id}" ${open ? 'data-open' : ''}><button data-act="wide" data-id="${s.id}" data-was="${open ? 1 : ''}" aria-expanded="${open}">${icon(k === 'r' ? 'search' : k === 'e' ? 'file' : NAME[s.name]?.[0] || 'terminal')}<span class="nm">${k === 'r' ? 'Read' : k === 'e' ? 'Edit' : NAME[s.name]?.[1] || 'Use'}</span><span class="sm ${NAME[s.name]?.[0] === 'terminal' ? 'mono' : ''} cut">${k !== 'x' ? file(s.label) : s.name === 'WebFetch' ? using(s.name, s.label)[1] : NAME[s.name] ? s.label : `${using(s.name, '')[0].replace(/^Using /, '')} ${s.label}`}</span>
    <span class="st2">${k === 'e' && !bad ? grew(add, del) : ''}${busy ? 'Running' : h`<span class="row" style="gap:6px" data-k="d">${tickd(!bad)}${dur(s.t1 - s.t0)}</span>`}</span><span class="chev">${icon('down')}</span></button>
    <div class="fd"><div><div class="in2">${k === 'e' && !bad ? h`<div class="pn ${long && !all ? 'capd' : ''}">${lines(cut(rows))}</div>` : h`<pre class="pn ${bad ? 'err' : ''} ${long && !all && k !== 'x' ? 'capd' : ''}">${out.length ? cut(out).join('\n') : busy ? 'Waiting for output' : 'No output'}</pre>`}${long ? unfold(s.id + '+', all, `${n} lines`, h`data-was="${all ? 1 : ''}"`) : ''}</div></div></div></div>`
}
/** What you can do with one message. A checkpoint is kept each time you write, so its files can come back. */
const acts = (s, t) => h`<div class="mact ${t || !S.voice ? '' : 'keep1'}">${t ? '' : listen(s.id)}<button data-act="copy" data-id="${s.id}" aria-label="Copy" title="Copy">${icon(S.copied === s.id ? 'check' : 'copy')}</button>${t ? h`<button data-act="keepmsg" data-id="${s.id}" aria-label="Keep as a ready-made request" title="Keep as a ready-made request">${icon('star')}</button><button data-act="again" data-id="${s.id}" aria-label="Write this again" title="Edit and send again">${icon('pen')}</button>${s.cp && ['review', 'stopped', 'failed'].includes(t.state) ? h`<button data-act="rewind" data-id="${s.id}" title="Put the files back to how they were before this message">${icon('undo')}<span>Go back to here</span></button>` : ''}` : ''}</div>`
/** What one step used: the edits and commands themselves, or the words that were exchanged. */
export const inner = (g, all) => h`<div class="tgl">${all.map(s => s.kind === 'tool' && s.name !== 'AskUserQuestion' ? tool(s) : h`<div class="pn2 ${s.kind === 'wait' ? 'mono' : ''}" data-k="${s.id}">${s.kind === 'model' ? md(ownWords(s.text)) : s.name === 'brief' ? h`<pre>${s.text}</pre>` : ticks(s.label)}</div>`)}</div>`

/** What the steps of a turn were, counted: files read and changed, commands, pages. */
function did(l, n) {
  const c = { r: new Set(), e: new Set(), x: 0, w: 0 }
  for (const s of l) if (s.kind === 'tool' && s.name !== 'AskUserQuestion' && s.name !== 'Check') { const k = KIND[s.name]; if (k === 'e' || s.name === 'Read') c[k].add(s.label); else if (/^Web/.test(s.name)) c.w++; else if (/^(Bash|PowerShell)$/.test(s.name)) c.x++ }
  const out = [c.r.size && `Read ${many(c.r.size, 'file')}`, c.e.size && `Changed ${many(c.e.size, 'file')}`, c.x && `Ran ${many(c.x, 'command')}`, c.w && `Looked up ${many(c.w, 'page')}`].filter(Boolean)
  return out.length ? out : [many(n, 'step')]
}
/** Files a turn touched, counted from its own edits. */
function touched(l) {
  const m = new Map()
  for (const s of l) if (s.kind === 'tool' && KIND[s.name] === 'e' && s.ok !== false) { const r = edited(s.input), x = m.get(s.label) || { path: s.label, add: 0, del: 0 }; x.add += r.filter(y => y[0] === 'a').length; x.del += r.filter(y => y[0] === 'd').length; m.set(s.label, x) }
  return [...m.values()]
}
/** Who can't start before this work is in the project. */
function held(t) {
  const l = all().filter(x => x.state === 'queued' && x.after?.includes(t.id))
  return l.length ? h`<p class="held1">${icon('clock')}<span>${l.map((x, i) => h`${i ? ', ' : ''}<a href="#/task/${x.id}">${x.title}</a>`)} ${l.length > 1 ? 'start' : 'starts'} once ${t.verdict === 'docs' ? 'you keep this' : 'this is merged'}</span></p>` : ''
}
/** Files the answer names that are not shown under it as changed anyway. */
const refs = (t, s, end) => { const l = linked(t, ownWords(s.text)).filter(f => !end || !t.changed.some(c => c.path === f.path)); return l.length ? shelf(t, l, 8, s.id) : '' }
/** An answer that is only the address of a picture shown below it says nothing more. */
export const wordsOnly = (w, l) => { const shown = new Set(l.flatMap(s => s.art || [])); return shown.size ? w.split('\n').filter(x => !shown.has(x.trim().replace(/^`|`$/g, ''))).join('\n') : w }
function turn(t, f, g, last, live, tail, news, near) {
  const busy = last && live, end = g.l.findLast(s => s.kind === 'model' && ownWords(s.text)), after = end && g.l.slice(g.l.indexOf(end) + 1).some(s => s.kind === 'tool' && s.name !== 'Check' || s.kind === 'wait')
  const final = end && !after ? end : null, ss = steps(t, g.l.filter(s => s !== final), f.spans, busy && !final), n = ss.filter(x => x.k !== 'say').length
  const key = 'tn' + g.id, open = S.wide[key] ?? (busy || near), wait = ss.filter(x => x.k === 'you').reduce((a, x) => a + (x.t1 ?? now()) - x.t0, 0), el = ss.length ? (ss.at(-1).t1 ?? now()) - ss[0].t0 - wait : 0
  const files = last && !live ? t.changed : [], [vc, vw] = verdict(t.verdict, t.changed.length), sum = k => files.reduce((a, x) => a + x[k], 0), small = (last || tail) && !live ? [] : touched(g.l)
  const own = SAYS.exec(g.said1 || (g.first ? t.prompt : ''))?.[1].toLowerCase(), sk = opened(t, g.l, g.first, g.said1).filter(x => x !== own?.replace(/[^a-z0-9]+/g, '-'))
  return h`${g.top}${news ? h`<div class="news1" data-k="new" title="Came while you were away, since ${clock(news)}"><span><i></i>New<small>since ${clock(news)}</small></span></div>` : ''}${g.chain ? h`<div class="hnd1" data-k="c${g.id}"><span>Handed over</span>${g.chain.map((x, i) => h`${i ? icon('right') : ''}<span class="hnd2">${mark(x)}${plat({ engine: x }).name}</span>`)}</div>` : ''}
    ${sk.length ? h`<p class="skps" data-k="sk${g.id}">${sk.map(pill)}</p>` : ''}
    ${n ? h`<section class="tn1 cz ${open ? 'opn1' : ''}" data-k="${key}"><button class="tn2" data-act="wide" data-id="${key}" data-was="${busy || near ? 1 : ''}" aria-expanded="${open}"><b>${busy ? 'Working' : 'Worked'}</b><span class="num">${dur(Math.max(0, el))}</span>${did(g.l, n).map(w => h`<span class="num tn5">${w}</span>`)}${icon('down')}</button>
      <div class="foldy" ${open ? 'data-open' : ''}><div>${open ? course(t, ss, inner, busy) : ''}</div></div></section>` : ''}
    ${final ? h`${webPics(t.id, final.id, final.text, t.prompt + ' ' + g.said1)}<div class="saidit" data-k="${final.id}"><div class="it-says md">${md(wordsOnly(ownWords(final.text), g.l), { id: t.id, span: final.id })}</div>${acts(final)}</div>${refs(t, final, last && !live)}` : ''}
    ${art(t, g.l, g.id)}
    ${g.q ? h`<p class="ask1" data-k="q${g.q.id}">${g.q.label}</p>` : ''}
    ${last && !live ? shelf(t, t.changed) : ''}
    ${files.length ? h`<section class="rub fnl1" data-k="fin"><header><h2>${many(files.length, 'file')} changed</h2>${sum('add') + sum('del') ? grew(sum('add'), sum('del')) : ''}${t.verdict === 'docs' ? h`<span class="push"></span>` : h`<span class="push mute small">${vw}</span>`}${t.state !== 'review' ? '' : t.verdict === 'docs' ? h`<a class="cz9" href="#/task/${t.id}/review">${icon('eye')}Compare</a>${S.tasks[t.aside] && !['merged', 'discarded'].includes(S.tasks[t.aside].state) ? '' : h`<button class="cz9" data-act="merge" data-id="${t.id}" data-hold="" title="Puts ${files.length === 1 ? 'it' : 'them'} into ${t.repo_name}. You can undo it.">${icon('check')}Keep</button>`}` : h`<a class="cz9" href="#/task/${t.id}/review">${icon('eye')}Review</a>`}</header><div class="ruf">${files.filter(x => !isMade(x.path) || F.auto && isPage(x.path)).slice(0, 6).map(x => h`<button data-act="file" data-id="${t.id}" data-path="${x.path}" data-k="${x.path}">${sort(x.path)}<span class="cut">${file(x.path)} <span class="mute">${x.path.split('/').slice(0, -1).join('/')}</span></span>${grew(x.add, x.del)}</button>`)}</div>${t.state === 'review' ? held(t) : ''}</section>`
      : small.length && final && !busy ? h`<p class="cps" data-k="sm${g.id}">${small.map(x => h`<button class="cap1" data-act="file" data-id="${t.id}" data-path="${x.path}" data-k="${x.path}">${file(x.path)} <span class="pm"><b>+${x.add}</b>${x.del ? h` <i>−${x.del}</i>` : ''}</span></button>`)}</p>` : ''}
    ${g.v.map(s => remark(s, t))}${last ? looking(t) : ''}`
}

/** Turns: your words, one card with how it got there, then its answer. A question and your reply are a turn too. */
export function talk(t, f) {
  const from = R.from?.[t.id], turns = [], live = ['running', 'waiting'].includes(t.state)
  let cur = null
  const later = []
  const start = (id, top) => { cur = { id, top, l: [], v: [], q: null, said1: '', first: !turns.length }; turns.push(cur) }
  const mine = (id, body, s) => {
    const fix = /^There is a merge conflict with (\S+) in: (.+?)\. Merge/.exec(body)
    if (fix) return h`<section class="rub bk1" data-k="m${id}"><button class="tn2" disabled>${icon('graph')}<b>Asked to settle a conflict with ${fix[1]}</b><span class="cps">${fix[2].split(', ').map(x => h`<code>${x.split('/').pop()}</code>`)}</span></button></section>`
    const heard = passedOn(id, body)
    if (heard) return heard
    const settled = /^(?:This is settled now: (.+?)\. Try that step|The connection that was missing is set up now)/.exec(body)
    if (settled) return h`<div class="hnd1" data-k="m${id}"><span>${settled[1] ? `Set up: ${settled[1]}` : 'Connection set up'}</span></div>`
    // Sent back from the review: one line for what is wrong, the output behind a fold.
    const back = /^Your work was reviewed\.[^\n]*\n+/.exec(body)
    if (back) {
      const [say, ...rest] = body.slice(back[0].length).split(/\n\n+/), more = rest.join('\n\n').trim(), key = 'bk' + id, open = S.wide[key], cmd = /^This check fails: (.+)$/.exec(say)
      return h`<section class="rub bk1" data-k="m${id}"><button class="tn2" data-act="wide" data-id="${key}" aria-expanded="${!!open}" ${more ? '' : 'disabled'}>${icon('back')}<b>${cmd ? 'Sent back, a check fails' : 'Sent back'}</b>${cmd ? h`<span class="cps"><code>${cmd[1]}</code></span>` : h`<span class="mute cut">${say}</span>`}<span class="push"></span>${more ? icon('down') : ''}</button><div class="foldy" ${open ? 'data-open' : ''}><div>${open ? h`<pre class="bk2">${more}</pre>` : ''}</div></div></section>`
    }
    const dn = noted(body) || marked(body)
    if (dn) return h`<div class="mine" data-k="m${id}">${dn}${s ? acts(s, t) : ''}</div>`
    const pk = SAYS.exec(body)
    return h`<div class="mine" data-k="m${id}"><div class="me">${pk ? cell(pk[1]) : ''}${mine1('ml' + id, String(body).replace(SAYS, ''), ticks)}</div>${attached(s?.att)}${s ? acts(s, t) : ''}</div>`
  }
  if (!f.spans.some(s => s.kind === 'user')) start('first', mine('first', t.prompt))
  for (const s of f.spans.filter(s => s.lane === 'main').sort((a, b) => a.t0 - b.t0)) {
    if (s.kind === 'user' && t.unread?.includes(s.id)) { later.push(mine(s.id, s.text, s)); continue }
    if (s.kind === 'user') { start(s.id, mine(s.id, s.text, s)); cur.said1 = s.text; continue }
    if (s.kind === 'tool' && s.name === 'AskUserQuestion' || s.kind === 'wait' && s.t1 == null || s.kind === 'tool' && s.t1 == null && t.pending.some(p => p.span === s.id)) continue
    if (!cur) start('open', '')
    if (s.name === 'visit') { cur.v.push(s); continue }
    if (s.name === 'show' && (s.kind === 'wait' || s.kind === 'note')) { start(s.id, shown(s, t)); continue }
    if (s.kind === 'note' && s.name === 'again') { start(s.id, h`<div class="hnd1" data-k="c${s.id}"><span>${s.label}</span></div>`); continue }
    if (s.kind === 'wait' && s.name === 'question') {
      let said = s.text || ''
      try { said = Object.values(JSON.parse(said)).join(', ') } catch { }
      cur.q = s; start(s.id, mine(s.id, said || 'No answer')); continue
    }
    if (s.kind === 'note' && s.name === 'hand') { if (!cur?.chain || cur.l.length) { start(s.id, ''); cur.chain = [s.by] } cur.chain.push(s.label); continue }
    if (s.kind === 'note' && ['auto', 'rewind', 'compact'].includes(s.name)) { start(s.id, h`<div class="hnd1" data-k="c${s.id}"><span>${s.label}</span>${s.cp ? h`<button class="link" data-act="rewind" data-id="${s.id}">Undo</button>` : ''}</div>`); cur.note = s.name === 'compact'; continue }
    cur.l.push(s)
  }
  // Room made after the last answer is no new turn: the files are shown once, under it.
  const tail = turns.findLastIndex(g => g.l.length)
  // New is only what came while you were away: an answer after your own last words and before you came back.
  const spoke = Math.max(from || 0, ...f.spans.filter(s => s.kind === 'user' && s.t0 < S.shownAt).map(s => s.t0))
  const news = from ? turns.find(g => g.l.some(s => s.kind === 'model' && s.t0 > spoke && s.t1 < S.shownAt && ownWords(s.text))) : null
  const x = queue().find(x => x.t.id === t.id && x.p), open = t.state !== 'queued'
  return h`<div class="bench ${E.on && !F.out ? '' : 'one1'}"><div class="chat">${t.goes_on && !t.aside ? h`${earlier(t.goes_on.id, t.created)}${joint(t)}` : ''}${turns.map((g, i) => turn(t, f, g, i === turns.length - 1, live, i === tail && turns.slice(i + 1).every(g => g.note), g === news && i ? from : 0, i > turns.length - 7))}
    ${x ? h`<div class="solo" data-k="ask" style="--hue:var(--focus)">${next(x, 0, true)}</div>` : ''}
    ${lanes(t)}${t.state === 'running' ? h`${making(t)}${working(t)}` : ''}${later.length ? h`${later}${waits(t)}` : ''}${broke(t)}</div>
    ${around(t, f)}</div>
    ${open ? h`${givenStrip('task:' + t.id)}${writer(t)}` : ''}`
}
