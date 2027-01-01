// Scout, the standing assistant, as a conversation of its own: what you wrote, what it did, and what it brings you by itself.
// Its goals and what it remembers have a page beside it. Both can be read and taken away, one by one.
import { mic } from './mic.js?v=462915a15b'
import { clock, h, icon, now, plainly, ticks, toEnd } from './core.js?v=d3e30099f3'
import { S, agent, changed, face, mark } from './store.js?v=7a4e8536ff'
import { plus } from './compose.js?v=45c812e55a'
import { attached, tray, U1, uploading, lift } from './attach.js?v=ddb382518f'
import { projects } from './start.js?v=16f55e1c10'
import { said } from './room.js?v=9cabae9241'
import { soon } from './clock.js?v=2424c08d7e'
import { brand } from './brands.js?v=d8ba5c7dfc'
import { fan } from './fan.js?v=74319b7f51'
import { letter, letterActs } from './letter.js?v=e59df8d5af'
import { row, track } from './watch.js?v=9774b71244'

export const C2 = { text: '', repo: '', busy: false, on: '' }
const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']
const DID = { hands: 'On this computer', start: 'Started', tell: 'Sent on', goal: 'New goal', goal_done: 'Goal closed', schedule: 'Scheduled', remember: 'Remembers', forget: 'Forgot', rename: 'New name', page: 'On this page', watch: 'Watches', unwatch: 'No longer watches', draft: 'Mail' }
const KIND = { grade: 'Grade', course: 'Course', due: 'Due', message: 'Message', mail: 'Mail' }
const STATE = { queued: 'Next in line', running: 'At work', waiting: 'Waits for you', review: 'Done', merged: 'Merged', failed: 'Failed', stopped: 'Stopped', discarded: 'Set aside' }
const base = p => String(p || '').split(/[\\/]/).at(-1)
export const scoutName = () => S.scout?.name || 'Scout'
export const scoutFace = big => face({ call: scoutName(), engine: S.scout?.engine || S.scout?.can?.[0] || 'claude' }, big)
/** Lines it wrote since you last looked. */
export const unreadScout = () => (S.scout?.lines || []).filter(e => e.from === 'scout' && e.t > (+localStorage.scoutseen || 0)).length
export const readScout = () => { const t = S.scout?.lines.at(-1)?.t; if (t && !document.hidden && t > (+localStorage.scoutseen || 0)) localStorage.scoutseen = t }

/** One thing it did, on one line, with what became of it. */
function act(a) {
  if (a.what === 'draft') return letter(a)
  const t = S.tasks[a.task], body = h`<span class="mute">${a.bad ? 'Did not work' : DID[a.what]}</span><span class="cut">${t && a.what === 'start' ? t.title : a.label}</span>`
  return a.bad ? h`<p class="scou3 bad" title="${a.bad}">${body}<b>${a.bad}</b></p>` : t ? h`<a class="scou3" href="#/task/${t.id}/talk">${face(t)}${body}<b>${STATE[t.state]}</b></a>` : h`<p class="scou3">${body}</p>`
}
/** What it did. Jobs that one sentence began stand side by side. */
function several(e) {
  const l = e.acts || [], own = a => a.what === 'start' && !a.bad && S.tasks[a.task], jobs = l.filter(own)
  return jobs.length < 2 ? l.map(act) : h`${fan(jobs.map(a => S.tasks[a.task]))}${l.filter(a => !own(a)).map(act)}`
}
function line(e, same) {
  if (e.from === 'you') return h`<div class="tq1 tqy ${same ? 'on1st' : ''}" data-k="${e.id}"><div>${same ? '' : h`<p class="tq2"><time>${clock(e.t)}</time></p>`}<div class="tq8"><p>${said(e.text)}</p></div>${attached(e.att)}</div></div>`
  const t = e.news && S.tasks[e.task]
  return h`<div class="tq1 ${same ? 'on1st' : ''}" data-k="${e.id}">${same ? h`<span></span>` : scoutFace(true)}<div>${same ? '' : h`<p class="tq2"><b>${scoutName()}</b><time>${clock(e.t)}</time></p>`}${e.text ? h`<p class="scou4">${plainly(e.text).split('\n').filter(x => x.trim()).map((x, i) => h`${i ? h`<br>` : ''}${ticks(x)}`)}</p>` : ''}${e.offer && e.offer.said == null && e === S.scout.lines.at(-1) ? h`<p class="offr"><button type="button" class="btn go" data-act="scoutoffer" data-id="${e.id}" data-v="1">${/[\u4e00-\u9fff]/.test(e.text) ? '好，帮我做' : 'Yes, do it'}</button><button type="button" class="btn" data-act="scoutoffer" data-id="${e.id}">${/[\u4e00-\u9fff]/.test(e.text) ? '先不用' : 'Not now'}</button></p>` : ''}${e.watch ? h`${track(e.watch.log)}<p class="offr"><button type="button" class="btn" data-act="weblink" data-url="${e.watch.url}">${icon('globe')}${/[\u4e00-\u9fff]/.test(e.text) ? '打开' : 'Open'}</button></p>` : ''}${several(e)}${(e.mail || []).map(m => { const b = h`<span class="mute">${KIND[m.kind]}</span><span class="cut">${m.title}</span><b>${m.from}</b>`; return m.url ? h`<a class="scou3" href="${m.url}" target="_blank" rel="noreferrer" title="${m.when}">${b}</a>` : h`<p class="scou3" title="${m.when}">${b}</p>` })}${e.join && e.join !== 'canvas' ? h`<a class="scou3" href="#/tools">${brand('gmail', 'Gmail')}<span class="cut">Connect Gmail</span></a>` : ''}${e.join && S.scout.canvas && (e.join === 'canvas' || !S.scout.canvas.on) ? h`<a class="scou3" href="${/^(localhost|127\.)/.test(location.hostname) ? '#/tools/canvas' : S.scout.canvas.at}">${brand('canvas', 'Canvas')}<span class="cut">Connect Canvas</span></a>` : ''}${t ? h`<a class="scou3" href="#/task/${t.id}/${t.state === 'review' ? 'review' : 'talk'}">${face(t)}<span class="cut">${t.title}</span><b>${STATE[t.state]}</b></a>` : ''}</div></div>`
}
const when = g => !g.on ? g.note || 'Paused' : !g.every ? g.note || (g.tasks.length ? `${g.tasks.length} ${g.tasks.length === 1 ? 'task' : 'tasks'} so far` : 'About to begin') : g.next ? `${{ once: '', hour: 'Hourly, ', day: 'Daily, ', work: 'Weekdays, ', week: DAYS[g.day] + 's, ' }[g.every]}${g.every === 'once' ? soon(g.next) : 'next ' + soon(g.next).replace(/^T/, 't')}` : g.note || 'Done'
/** What it keeps going and what it knows, on a page of its own below Scout in the menu. */
export function scoutKeeps() {
  const s = S.scout
  const goal = g => h`<li data-k="${g.id}" class="${g.on ? '' : 'off1'}"><span><b title="${g.text}">${g.text}</b><small>${g.repo ? base(g.repo) + ', ' : ''}${when(g)}</small></span><input type="checkbox" class="switch" data-act="scouton" data-id="${g.id}" ${g.on ? 'checked' : ''} aria-label="Keep going: ${g.text}"><button type="button" class="tool" data-act="scoutdrop" data-id="${g.id}" aria-label="Remove this goal" title="Remove">${icon('x')}</button></li>`
  const fact = f => h`<li data-k="${f.id}"><span>${f.text}</span><button type="button" class="tool" data-act="scoutforget" data-id="${f.id}" aria-label="Forget this" title="Forget">${icon('x')}</button></li>`
  return h`<div class="tm1" data-k="keeps"><section class="tmc"><div class="kps">${[['Goals', s.goals, goal, 'Tell ' + s.name + ' what to keep going'], ...(S.watches ? [['Watches', S.watches, row, 'Open a page here and press the eye to have a place on it watched']] : []), ['Remembers', s.facts, fact, 'Nothing yet']].map(([w, l, f, no]) => h`<section data-k="${w}"><h2>${w}</h2>${l.length ? h`<ul>${l.map(f)}</ul>` : h`<p class="mute">${no}</p>`}</section>`)}</div></section></div>`
}
const ASK = () => { const p = projects()[0]?.[1]; return ['What needs me right now?', p ? `Keep going until every test in ${p} passes.` : 'Which of my projects needs work?', 'Compare three note apps, draft a mail to my tutor, and list my open tasks.', 'Remember that I like short answers.'] }

export function scoutRoom() {
  const s = S.scout, l = s.lines, ps = projects(), days = []
  for (const e of l) { const k = new Date(e.t * 1000).toDateString(); if (k !== days.at(-1)?.k) days.push({ k, t: e.t, l: [] }); days.at(-1).l.push(e) }
  const call = d => d.k === new Date().toDateString() ? 'Today' : d.k === new Date(Date.now() - 864e5).toDateString() ? 'Yesterday' : new Date(d.t * 1000).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' })
  readScout()
  const ready = s.can.length, eng = s.engine && s.can.includes(s.engine) ? s.engine : ''
  return h`<div class="tm1" data-k="scout"><section class="tmc scou1">
    <div class="msgs" id="msgs"><div>${l.length ? days.map(d => h`<section class="day1" data-k="d${d.k}"><div class="dayl"><button disabled><b>${call(d)}</b></button></div>${d.l.map((e, i) => line(e, i > 0 && !e.news && !e.goal && d.l[i - 1].from === e.from && e.t - d.l[i - 1].t < 240))}</section>`)
      : h`<div class="hello1"><div class="troop">${scoutFace(true)}</div><h2>${s.name} looks after all your projects</h2><p class="mute">It remembers what you tell it, puts your agents to work, and writes when something needs you.</p><div>${ASK().map(x => h`<button data-act="scoutfill" data-v="${x}">${x}</button>`)}</div></div>`}
      ${s.busy ? h`<div class="tq1 tqt" data-k="typing" role="status" aria-label="${s.name} is thinking">${scoutFace(true)}<div><p class="tq2"><b>${s.name}</b></p><p class="tqc"><i></i><i></i><i></i></p></div></div>` : ''}</div></div>
    <div class="compose dock1 tqbox" data-k="say">${toEnd()}<div class="newbox hb1 dk3"><div class="hbw">${tray('scoutmsg')}<textarea id="scoutmsg" data-files data-in="scoutmsg" rows="1" placeholder="${ready ? `Message ${s.name}` : 'Connect Claude Code, Codex or DeepSeek first'}" aria-label="Write to ${s.name}">${C2.text}</textarea>
      <div class="hb3">${plus('scoutmsg')}<span class="push row">${mic('scoutmsg')}${s.busy && !C2.text.trim() ? h`<button type="button" class="btn go round" data-act="scoutstop" aria-label="Stop" title="Stop">${icon('stop')}</button>` : h`<button type="button" class="btn go round" data-act="scoutsend" aria-label="Send" title="Send, Enter" ${C2.busy || !ready || uploading('scoutmsg') || !C2.text.trim() && !U1.scoutmsg?.length ? 'disabled' : ''}>${icon('send')}</button>`}</span></div></div>
      <div class="hbt"><label class="sel">${icon('folder')}<select data-pick="scoutrepo" aria-label="Which project it is about"><option value="">All projects</option>${ps.map(([r, n]) => h`<option value="${r}" ${r === C2.repo ? 'selected' : ''}>${n}</option>`)}</select>${icon('down')}</label>
        <label class="sel">${icon('chat')}<select data-pick="scouttell" aria-label="When ${s.name} writes by itself">${[['needs', 'When I’m needed', 'Errors, long waits, and work it started'], ['all', 'About everything', 'Also when any other task is done'], ['off', 'Only when I ask', 'Goals still report']].map(([v, w, d]) => h`<option value="${v}" data-note="${d}" ${s.tell === v ? 'selected' : ''}>${w}</option>`)}</select>${icon('down')}</label>
        ${s.can.length > 1 ? h`<label class="sel">${eng ? mark(eng) : ''}<select data-pick="scoutengine" aria-label="Whose account it thinks on"><option value="" data-note="${s.can.map(x => agent(x).name)[0]} first">Any account</option>${s.can.map(x => h`<option value="${x}" ${x === eng ? 'selected' : ''}>${agent(x).name}</option>`)}</select>${icon('down')}</label>` : ''}</div></div></div></section></div>`
}
/** What the buttons do. `run` sends to the computer, `held` gives the ids of attached files. */
export const scoutActs = (run, held) => {
  const $ = id => document.getElementById(id), put = v => { const el = $('scoutmsg'); C2.text = v; if (el) { el.value = v; el.focus() } changed() }
  return {
    ...letterActs(run),
    async scoutsend() {
      const text = C2.text.trim(), files = held('scoutmsg')
      if (!text && !files.length || C2.busy || !S.scout?.can.length || uploading('scoutmsg')) return $('scoutmsg')?.focus()
      const back = lift('scoutmsg', v => { C2.text = v })
      C2.busy = true; changed(); $('scoutmsg')?.focus()
      const r = await run('scout', { do: 'say', text, repo: C2.repo || undefined, files })
      C2.busy = false
      if (r) changed(); else back()
    },
    scoutfill: (e, d) => put(d.v), scoutstop: () => run('scout', { do: 'stop' }), scoutoffer: (e, d) => run('scout', { do: 'offer', id: d.id, yes: !!d.v }),
    scouton: (e, d) => run('scout', { do: 'on', id: d.id, on: e.target.checked }), scoutdrop: (e, d) => run('scout', { do: 'drop', id: d.id }), scoutforget: (e, d) => run('scout', { do: 'forget', id: d.id }),
  }
}
export function scoutPick(p, v, run) { if (p === 'scoutrepo') { C2.repo = v; changed() } else run('scout', { do: p === 'scouttell' ? 'tell' : 'engine', v }) }
