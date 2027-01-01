// Two things an agent can put to you while it works: a sample to look at, and an offer to share the work out.
// And the box you write in, the same one a new chat starts from.
import { mic } from './mic.js?v=462915a15b'
import { picked } from './skills.js?v=038917a5f6'
import { plus } from './compose.js?v=45c812e55a'
import { FOLD } from './sigil.js?v=9e8d544068'
import { reach } from './apps.js?v=d61e9c5720'
import { clip, tray } from './attach.js?v=ddb382518f'
import { autopilot } from './auto.js?v=ea313b05b1'
import { get, h, hintKey, icon, toEnd } from './core.js?v=d3e30099f3'
import { isPage, readable, reads, show1, slide } from './deck.js?v=67acdb2d9f'
import { tools } from './compose.js?v=45c812e55a'
import { STATE, S, agent, all, changed, face, mark, modelName, plat, usable, usual } from './store.js?v=7a4e8536ff'

const base = p => String(p).split(/[\\/]/).at(-1), PIC = /\.(png|jpe?g|gif|webp|avif|bmp|svg)$/i
/** Kept files, as they were when they were shown. */
export const Z1 = { of: {}, who: {}, skip: {}, with: {}, to: {}, model: {} }
function kept(id) {
  if (Z1.of[id] === undefined) { Z1.of[id] = null; get(`upload?id=${encodeURIComponent(id)}&as=look`).then(d => { Z1.of[id] = d }).catch(e => { Z1.of[id] = { error: e.message } }).finally(changed) }
  return Z1.of[id]
}
/** The piece itself: one slide of a deck, a picture, a page, a document. */
export function sample(id, page, path, small, big) {
  const c = kept(id), src = `/api/upload?id=${encodeURIComponent(id)}`
  if (!c) return h`<div class="smp1 wait"><i class="spin"></i></div>`
  if (c.error || c.why) return h`<div class="smp1 wait mute">${c.error || c.why}</div>`
  if (c.made === 'slides') { const s = c.slides[Math.min(Math.max(1, page || 1), c.slides.length) - 1]; return s ? h`<div class="smp1">${slide(s, c.ratio)}</div>` : '' }
  if (c.made === 'picture') return h`<div class="smp1 pic"><img src="${src}" alt="${base(path)}"></div>`
  // The picture of a whole page, as wide as on a screen: never a page squeezed into a small window with bars of its own.
  if (small && c.text != null && isPage(path)) return h`<div class="smp1"><div class="pg1 fit1" style="--w:1000px;--h:${big ? 1250 : 640}px"><iframe sandbox srcdoc="${c.text}" title="${base(path)}" scrolling="no" tabindex="-1"></iframe></div></div>`
  if (reads(c) || c.text != null && readable(path)) return h`<div class="smp1 doc1">${show1(c, id, path, src)}</div>`
  if (c.made === 'table') return h`<div class="smp1 doc1"><div class="mdt"><table>${(c.sheets[0]?.rows || []).slice(0, small ? 6 : 30).map((r, i) => h`<tr>${r.slice(0, 10).map(x => i ? h`<td>${x}</td>` : h`<th>${x}</th>`)}</tr>`)}</table></div></div>`
  return c.text != null ? h`<pre class="cmd smp1">${c.text.slice(0, small ? 700 : 6000)}</pre>` : h`<div class="smp1 wait mute">${base(path)}</div>`
}

/** The first sample waits for you: like it or change it. After a yes the rest is shown while the work goes on. */
export function showing(x, head) {
  const { t, p } = x, i = p.input
  return h`<section class="next stop shw1" data-k="next">${head(i.text, h`${base(i.path)}${i.page ? h`, <span class="num">page ${i.page}</span>` : ''}`)}
    <div class="body in" data-k="b${x.key}">${sample(i.file.id, i.page, i.path)}
      <footer class="dec3"><div class="fld1"><input type="text" id="instead" data-key="${x.key}" data-k="instead${x.key}" placeholder="Say what to change" aria-label="What to change"><button data-act="deny" data-key="${x.key}">Change it</button></div>
        <button class="btn quiet" data-act="showeach" data-key="${x.key}" title="It waits for your answer at every piece">Ask me at each</button><button class="btn go" data-act="allow" data-key="${x.key}" title="It goes on by itself, and you still see every piece">Good, go on${hintKey('A')}</button></footer></div></section>`
}
export const helpers = t => t.engine === 'demo' ? ['codex', 'deepseek', 'claude'] : S.agents.filter(usable).map(a => a.id)
/** The offer to share the work out: who takes which part, all of it changeable. */
export function parting(x, head) {
  const { t, p } = x, l = p.input.parts, who = Z1.who[p.id] || {}, skip = Z1.skip[p.id] || [], n = l.length - skip.length
  return h`<section class="next stop prt1" data-k="next">${head(p.input.text, `${t.call} keeps the lead and puts it together`)}
    <div class="body in" data-k="b${x.key}"><div class="prt2">${l.map((o, i) => { const off = skip.includes(i), id = who[i] || o.engine, open = S.wide[p.id + i]; return h`<div data-k="${i}" class="${off ? 'off' : ''}"><input type="checkbox" data-act="partskip" data-id="${p.id}" data-i="${i}" ${off ? '' : 'checked'} aria-label="Hand over ${o.title}">
        <button data-act="wide" data-id="${p.id + i}" aria-expanded="${!!open}"><b>${o.title}</b>${open ? '' : h`<span class="mute cut">${o.prompt.replace(/\s+/g, ' ')}</span>`}</button>
        <label class="sel">${mark(id)}<select data-pick="partwho" data-id="${p.id}" data-i="${i}" aria-label="Who does ${o.title}">${helpers(t).map(e => h`<option value="${e}" ${e === id ? 'selected' : ''} data-logo="${e}">${agent(e).name.replace(' (practice)', '')}</option>`)}</select>${icon('down')}</label>
        ${open ? h`<p class="mute">${o.prompt}</p>` : ''}</div>` })}</div>
      <footer class="dec3"><button class="btn quiet" data-act="partsno" data-key="${x.key}">Do it alone</button><span class="push"></span><button class="btn" data-act="partsall" data-key="${x.key}" ${n ? '' : 'disabled'} title="From now on agents share big tasks out without asking">Always do this</button><button class="btn go" data-act="partsgo" data-key="${x.key}" ${n ? '' : 'disabled'}>Bring in ${n}${hintKey('A')}</button></footer></div></section>`
}

/** What was shown and what you said to it, once that is settled. */
export function shown(s, t) {
  const open = S.wide['sh' + s.id]
  return h`<div class="shn1" data-k="sh${s.id}"><div class="shn2 ${open ? 'big' : ''}">${s.show ? sample(s.show.id, s.page, s.show.name, true, open) : ''}<button data-act="wide" data-id="sh${s.id}" aria-expanded="${!!open}" aria-label="${open ? 'Smaller' : 'Larger'}" title="${open ? 'Smaller' : 'Larger'}"></button></div><div><p>${s.label}</p>${s.kind === 'wait' ? h`<span class="${s.ok ? 'work' : 'mute'}">${icon(s.ok ? 'check' : 'back')}${s.ok ? 'You liked it' : s.ok === false ? 'You asked for a change' : 'Not answered'}</span>${s.text ? h`<p class="mute">${s.text}</p>` : ''}` : ''}</div></div>`
}

/** Agents at work on a part of this task. */
export const partsOf = t => all().filter(o => o.lead === t.id), asidesOf = t => all().filter(o => o.aside === t.id && o.state !== 'discarded')
export const crewRow = (o, aside = false) => h`<a class="sb-row" data-k="${o.id}" href="#/task/${o.id}/talk" title="${o.title}">${aside ? icon('aside') : face(o)}<span class="cut">${o.title}</span>${(aside ? o.brought : o.handed) ? h`<span class="sb-end work" role="img" aria-label="${aside ? 'Brought back' : 'Handed back'}">${icon('check')}</span>` : o.state === 'running' ? h`<span class="sb-end" role="img" aria-label="Working"><i class="spin"></i></span>` : h`<span class="sb-end cut ${o.state === 'waiting' ? 'you' : o.state === 'failed' ? 'bad' : ''}">${STATE[o.state]}</span>`}</a>`

/** Writing to an agent. The same box as for a new chat: who does it, with whom, files, ready-made requests, Autopilot. */
export function writer(t, first = '') {
  const id = t.id, k = 'msg' + id, shut = ['merged', 'discarded'].includes(t.state), own = t.plays || t.engine, real = t.engine !== 'demo', to = Z1.to[id] || own, a = agent(to), mates = helpers(t).filter(e => e !== to), w = Z1.with[id] || ''
  const say = shut ? `Go on with ${t.call}` : t.state === 'waiting' ? `${t.call} reads this after you answer` : t.state === 'running' ? `Add something while ${t.call} works` : `Message ${t.call}`
  const models = real && !(t.bot && to === own) && a.models?.length && !(to === own && ['running', 'waiting'].includes(t.state)) ? a.models : [], mod = Z1.model[id] ?? (to === own ? t.model || '' : '')
  return h`<div class="compose dock1" data-k="say">${first ? '' : toEnd()}<form class="newbox hb1 dk3"><div class="hbw">${picked(k)}${tray(k)}<textarea id="msg" data-files data-repo="${t.repo}" data-task="${id}" rows="1" placeholder="${say}" aria-label="Message to ${t.call}"></textarea>
    <div class="hb3">${plus('msg', k)}${real ? autopilot(true) : ''}<span class="push row">${real ? h`<label class="sel">${mark(to === own && t.bot ? 'bot:' + t.bot : to)}<select data-pick="towho" data-id="${id}" aria-label="Agent">${[own, ...helpers(t).filter(e => e !== own)].map(e => { const b = e === own && t.bot; return h`<option value="${e}" ${e === to ? 'selected' : ''} data-logo="${b ? 'bot:' + t.bot : e}" ${e === own ? '' : 'data-note="Takes over with everything done so far"'}>${b ? t.call : agent(e).name}</option>` })}</select>${icon('down')}</label>
      ${models.length ? h`<label class="sel mdl"><select data-pick="tomodel" data-id="${id}" aria-label="Model">${usual(to) && models.includes(usual(to)) ? '' : h`<option value="">Default model</option>`}${models.map(m => h`<option value="${m}" ${m === (mod || usual(to)) ? 'selected' : ''}>${modelName(m)}</option>`)}${mod && !models.includes(mod) ? h`<option value="${mod}" selected>${modelName(mod)}</option>` : ''}</select>${icon('down')}</label>` : ''}` : h`<span class="sel" title="A scripted agent for practice">${mark(own)}${plat(t).name.replace(' (practice)', '')}</span>`}${mic('msg')}${['running', 'waiting'].includes(t.state) ? h`<button type="button" class="btn go round halt" data-k="halt" data-act="stop" data-id="${id}" aria-label="Stop ${t.call}" title="Stop. What it wrote and changed stays">${icon('stop')}</button>` : ''}<button type="button" class="btn go round" data-k="send" data-act="send" data-id="${id}" aria-label="Send" title="Send, Enter">${icon('send')}</button></span></div></div>
    <div class="hbt">${first || h`<span class="sel" title="${t.repo}">${FOLD}<span class="cut">${t.repo_name || t.repo.split(/[\\/]/).at(-1)}</span></span>`}${real ? h`${mates.length && to === own && !t.bot ? h`<label class="sel">${w && w !== 'all' ? mark(w) : icon('swarm')}<select data-pick="towith" data-id="${id}" aria-label="Who helps"><option value="">On its own</option>${mates.map(e => h`<option value="${e}" ${e === w ? 'selected' : ''} data-logo="${e}" data-note="Takes a part of the work">With ${agent(e).name}</option>`)}${mates.length > 1 ? h`<option value="all" ${w === 'all' ? 'selected' : ''} data-note="Everyone who is ready takes a part">With all of them</option>` : ''}</select>${icon('down')}</label>` : ''}` : ''}${reach()}</div></form></div>`
}
