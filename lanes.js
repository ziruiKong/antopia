// Everybody at work on one job, side by side: what each is writing, running or saying this moment, and what they tell each other.
import { ago, dur, h, icon, now } from './core.js?v=06a6512a7f'
import { S, STATE, plat, spent } from './store.js?v=4742d021c3'
import { ant } from './ant.js?v=e730bf95da'
import { brief } from './now.js?v=fbbf5445c0'
import { lines } from './floor.js?v=03a97bc7c1'
import { partsOf } from './crew1.js?v=8e509c34df'

const empty = s => !String(s || '').replace(/["'`\s{}[\]]/g, '')             // "" is nothing to show
const tail = (s, n) => String(s || '').replace(/\r(?!\n)/g, '\n').split('\n').map(x => x.trimEnd()).filter(Boolean).slice(-n)
/** The last lines of what it has in hand: a file as it is written, what a command prints, or its words. */
function screen(o) {
  const n = o.now, s = o.screen, live = o.state === 'running'
  if (live && n?.out && !empty(n.out)) return h`<pre>${tail(n.out, 6).join('\n')}</pre>`
  if (live && n?.text && n.k === 'tool' && !empty(n.text)) return lines(tail(n.text, 6).map(x => [/^(Bash|PowerShell)$/.test(n.name) ? '' : 'a', x]))
  if (live && n?.text && !empty(n.text)) return h`<p>${tail(n.text, 4).join(' ').replace(/\*\*/g, '').slice(-260)}</p>`
  if (!live && o.final) return h`<p>${o.final.replace(/[*`#]/g, '').slice(0, 260)}</p>`
  if (!s || empty(s.text)) return live || !o.changed?.length ? '' : h`<ul class="lz6">${o.changed.slice(0, 5).map(f => h`<li data-k="${f.path}"><span class="cut">${f.path.split(/[\\/]/).at(-1)}</span>${f.add ? h`<b class="num add">+${f.add}</b>` : ''}</li>`)}</ul>`
  if (s.kind === 'say') return h`<p>${s.text.replace(/[*`#]/g, '').slice(-260)}</p>`
  if (s.kind === 'e') { let d = {}; try { d = JSON.parse(s.text) } catch { /* only its beginning is kept */ } const t = d.new_string ?? d.content ?? (/"(?:new_string|content)":\s*"((?:[^"\\]|\\.)*)/.exec(s.text)?.[1] || '').replace(/\\n/g, '\n').replace(/\\(.)/g, '$1'); return t ? lines(t.split('\n').filter(x => x.trim()).slice(0, 6).map(x => ['a', x])) : '' }
  return h`<pre>${tail(s.text, 6).join('\n')}</pre>`
}
const SAID = { ask: 'asks', help: 'asks for help from', reply: 'answers', say: 'tells you' }
/** What this group said to each other, latest last. */
function talk(ids) {
  const l = S.room.filter(e => ids.has(e.from_id) && SAID[e.kind] && (!e.to_id || ids.has(e.to_id))).slice(-6)
  return l.length ? h`<div class="lz5" data-k="talk">${l.map(e => h`<p data-k="${e.id}">${ant(e.from, 15)}<span><b>${e.from}</b> ${SAID[e.kind]} ${e.to && e.kind !== 'say' ? h`<b>${e.to}</b>` : ''}<span>${e.text}</span></span></p>`)}</div>` : ''
}
export function lanes(t) {
  const l = partsOf(t).sort((a, b) => a.created - b.created)
  if (!l.length) return ''
  const done = l.filter(o => o.handed || ['review', 'merged', 'discarded'].includes(o.state)).length, key = 'ln' + t.id, over = !['running', 'waiting'].includes(t.state), open = S.wide[key] ?? !over
  return h`<section class="lns" data-k="${key}"><button class="tn2" data-act="wide" data-id="${key}" data-was="${open ? 1 : ''}" aria-expanded="${open}"><b>${l.length} ${l.length > 1 ? 'parts' : 'part'} at the same time</b><span class="num">${done} of ${l.length} done</span>${icon('down')}</button>
    ${open ? h`<div class="lz1">${l.map(o => { const on = ['running', 'waiting'].includes(o.state); return h`<a class="lz2 ${on ? 'on' : ''}" data-k="${o.id}" href="#/task/${o.id}/talk"><header>${plat(o).mark}<b class="cut">${o.title}</b>${on ? h`<i class="spin"></i>` : icon(['failed', 'stopped'].includes(o.state) ? 'x' : o.state === 'queued' ? 'clock' : 'check')}</header>
        <div class="lz3">${screen(o)}</div><footer><span class="cut">${o.call}, ${on ? o.state === 'waiting' ? 'needs you' : brief(o) : STATE[o.state] || o.state}</span><span class="num push">${dur(spent(o, 'running'))}</span></footer></a>` })}</div>` : ''}${talk(new Set([t.id, ...l.map(o => o.id)]))}</section>`
}
