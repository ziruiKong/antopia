// An agent at work on this very page. It says what it wants to press; this decides whether it may, walks an ant
// there and presses it, so that you see every step and can stop it. Three kinds of thing:
//   LOOK   what only shows something else: goes ahead
//   NEVER  what is yours alone: answers to requests, rules, sign-ins, merging, deleting
//   the rest starts work or changes something: it stops at that button and asks you there
import { post } from './core.js?v=6fda234961'
import { S, taps, all } from './store.js?v=c024a580d3'
import { tint } from './ant.js?v=e9897e9224'
import { spent } from './herd.js?v=d4eb28ed46'

const words = s => new Set(s.split(' '))
const LOOK = words('teamsee scoutsee wide diff files sift newchat view slideto shut shuttab sktab skat skfold undo1 ovmonth ovspan ovpick ovday ovby ovopen gatespan gatesee gatecell gatemore flowspan flameto flamein flameby fhome fhmore fback ffwd fdir fopen fsel fview fsplit pastonly pastmore pastby apcat agview agsel days dayto moretabs toend openmade slide slidefull crewopen showeach earlier1 hmore lgat lgonly srcview scof tab more side fold foldall palette seefile see1 look dbat dbby dbrow dbmore mmonly mmfold openlink linkshow shpriv zoom1 play playfile serial slim beside rmshut dbadd2 skview')
const NEVER = words('termopen termtask termagain termfocus botask botdrop botforget botuse scoutoffer talk scouton scoutdrop scoutforget phoneon phoneqr phonedrop allow mic eardrop aloneon apmode lowallow deny always allowlow pick picknone choose keep rule unrule easy force merge mmat mergechecked undo discard forget drop rewind reveal publish evcopy sktrust skdrop appsign appdrop appflip appown progadd progdrop startup forgetsite account shlogin ghshut ghnew ghgo ghlogin dbdrop dbcut mmdrop rmgo useagent joinit engine send0 stop swarmstop handover0 instead partsall partsgo partsno partskip pflimit env terminal openin copyfile')
const TYPE = words('agq apq dbq ffind find flameq lgq mmq palq pastq pfq skq prompt newtext title roommsg scoutmsg dbask dbname dbcols mkname mmtext')
const FREE = words('engine model repo gaterepo goto1 dbwho dbonly mmto towho tomodel room mate replay way')
const page = Math.random().toString(36).slice(2), quiet = matchMedia('(prefers-reduced-motion: reduce)')
const wait = ms => new Promise(r => setTimeout(r, document.hidden ? Math.min(ms, 60) : ms))

// ---- what can be pressed, and what it is called
const OWN = '.term,.hnd1,[data-hold],.dec3,.asks,.dec1'
const seen = el => { const r = el.getBoundingClientRect(); return r.width > 1 && r.height > 1 && el.checkVisibility?.({ checkOpacity: false, checkVisibilityCSS: true }) !== false && !el.closest('[inert],[aria-hidden=true]') }
const flat = s => (s || '').replace(/\s+/g, ' ').trim()
const nameOf = el => flat(el.getAttribute('aria-label') || el.placeholder || (el.matches('input,select,textarea') ? flat(el.labels?.[0]?.innerText) : '') || el.innerText || el.title || el.getAttribute('aria-labelledby') && document.getElementById(el.getAttribute('aria-labelledby'))?.innerText || el.dataset?.act || '').slice(0, 70)
const around = el => { let p = el.parentElement; for (let i = 0; p && i < 5; i++, p = p.parentElement) { const t = flat(p.innerText); if (t.length > nameOf(el).length + 3) return t.slice(0, 60) } return '' }
const kind = el => el.matches('select') ? 'Choice' : el.matches('input[type=checkbox]') ? 'Tick box' : el.matches('input,textarea,[contenteditable=true]') ? 'Field' : el.matches('a') ? 'Link' : 'Button'
/** Everything on the page an agent could name, in reading order. The lists at the side stay out: the names of your chats, with other AIs too, are none of its business; `level` says what happens when it does. */
function parts() {
  const l = [...document.querySelectorAll('#app a[href],#app button,#app input,#app textarea,#app select,#app summary,#app [data-act],#app [contenteditable=true]')]
    .filter(el => seen(el) && (!el.closest('.pane') || el.closest('.nav') || el.matches('a[href^="#/settings"]')) && !(el.dataset.act && el.querySelector('button,a') && !el.matches('button,a')))
  const n = {}, out = l.map(el => ({ el, name: nameOf(el), kind: kind(el), level: level(el) })).filter(x => x.name)
  for (const x of out) { const k = x.name.toLowerCase(); (n[k] ||= []).push(x) }
  for (const k in n) if (n[k].length > 1) n[k].forEach((x, i) => { x.at = i + 1; x.in = around(x.el) })
  return out
}
function level(el) {
  if (el.closest(OWN) || el.type === 'password' || el.type === 'email' || el.type === 'file' || el.disabled || location.hash.startsWith('#/settings') && !el.closest('nav') && !/^#/.test(el.getAttribute('href') || '')) return 'never'
  if (el.matches('a')) { const to = el.getAttribute('href') || ''; if (!/^#\//.test(to)) return 'never' }
  if (el.matches('select')) return FREE.has(el.dataset.pick) ? 'look' : 'ask'
  if (el.matches('input:not([type=checkbox]):not([type=radio]),textarea,[contenteditable=true]')) return TYPE.has(el.dataset.in) ? 'look' : 'never'
  const a = el.closest('[data-act]')?.dataset.act
  return !a ? el.matches('a,summary') ? 'look' : 'ask' : NEVER.has(a) ? 'never' : LOOK.has(a) ? 'look' : 'ask'
}
/** The page in words, for the assistant you speak to. */
export const seeing = () => tell()
const NOTE = { look: '', ask: ' (asks the person first)', never: ' (only the person)' }
function tell() {
  const l = parts(), main = document.querySelector('#app main') || document.querySelector('#app')
  const val = x => x.level === 'never' ? '' : x.el.matches('select') ? ` = "${flat(x.el.selectedOptions[0]?.text)}", one of ${[...x.el.options].slice(0, 12).map(o => `"${flat(o.text)}"`).join(', ')}` : x.el.value && x.kind === 'Field' ? ` = "${flat(x.el.value).slice(0, 200)}"` : ''
  return `The page is at ${location.hash.replace(/^#\//, '') || 'home'}.\n\nCan be pressed:\n${l.slice(0, 150).map(x => `${x.kind} "${x.name}${x.at ? '@' + x.at : ''}"${x.at && x.in ? ` in "${x.in}"` : ''}${val(x)}${NOTE[x.level]}`).join('\n')}${l.length > 150 ? `\nand ${l.length - 150} more` : ''}\n\nIt says:\n${(main.innerText || '').replace(/\n{2,}/g, '\n').slice(0, 5000)}`
}
function pick(name) {
  const m = /^(.*)@(\d+)$/s.exec(name), k = flat(m ? m[1] : name).toLowerCase(), all = parts()
  let l = all.filter(x => x.name.toLowerCase() === k)
  if (!l.length) l = all.filter(x => x.name.toLowerCase().startsWith(k))
  if (!l.length) throw Error(`There is no "${name}" here. What can be pressed now: ${all.filter(x => !x.el.closest('.nav')).slice(0, 60).map(x => `"${x.name}${x.at ? '@' + x.at : ''}"`).join(', ')}`)
  if (m) { if (!l[m[2] - 1]) throw Error(`There are only ${l.length} called "${m[1]}"`); return l[m[2] - 1] }
  if (l.length > 1) throw Error(`There are ${l.length} called "${name}". Say which: ${name}@1 to ${name}@${l.length}`)
  return l[0]
}

// ---- what you see of it
// The same ant as on the desktop (lights.py): seen from above, three feet stand while three swing.
const LEGS = [[2.3, 4, 3.1, 6.3, 5.2], [1, 1.1, 3.7, .3, 6.3], [-.2, -2.6, 3.2, -5.7, 6]]
const f1 = v => v.toFixed(2)
const legs = step => [-1, 1].map(s => LEGS.map(([h, kx, ky, x, y], i) => { const z = Math.sin(step + ((i + (s > 0)) % 2 ? Math.PI : 0)) * 1.35; return `M${h} ${f1(s * .7)}L${f1(kx + z * .55)} ${f1(s * ky)}L${f1(x + z)} ${f1(s * y)}` }).join('') + (z => `M5.6 ${f1(s * .7)}L7.5 ${f1(s * (1.9 + z))}L10 ${f1(s * (1.5 + z * 1.6))}M5.9 ${f1(s * .75)}L6.9 ${f1(s * .2)}`)(Math.sin(step * .5 + s) * .35)).join('')
const svg = `<svg viewBox="-9.5 -8 20 16" aria-hidden="true"><path d="${legs(.8)}"/>${[[-5.1, 3, 2.2], [-6.6, 2.2, 1.55], [-1.75, .55, .62], [-.75, .75, .7], [1.2, 1.7, 1.15], [4.35, 1.5, 1.45], [5.3, 1.05, 1.1]].map(([x, a, b]) => `<ellipse cx="${x}" rx="${a}" ry="${b}"/>`).join('')}</svg>`
const halted = new Set()         // stopped while the agent was thinking: its next step finds out
let tag, hue = '#2f6fed', box, bar, pair, ant, ring, trail, at = [innerWidth / 2, 60], away, stopped, answer, task, busy
function stage() {
  if (box) return
  box = Object.assign(document.createElement('div'), { className: 'hnd1' })
  box.innerHTML = `<i class="hnd0"></i><canvas></canvas><i class="hnd2"></i><span class="hnd3">${svg}</span><span class="hndl"><span class="ctag"><span><b></b><i></i></span><small></small></span></span><div class="hnd4" role="status">${svg}<b></b><span></span><button type="button" class="no" aria-label="Stop"><i></i>Stop</button></div><div class="hnd5" role="group" hidden><button type="button" class="yes">Allow</button><button type="button" class="no">Stop</button></div>`
  document.body.append(box); trail = box.querySelector('canvas'); ring = box.querySelector('.hnd2'); ant = box.querySelector('.hnd3'); tag = box.querySelector('.hndl'); bar = box.querySelector('.hnd4'); pair = box.querySelector('.hnd5')
  // Only a real press counts, never one made by a script.
  box.addEventListener('click', e => { e.stopPropagation(); if (!e.isTrusted) return; if (e.target.closest('.yes')) answer?.(true); else if (e.target.closest('.no')) { stopped = true; answer?.(false); if (!busy) { if (task === 'scout') post('scout', { do: 'stop' }).catch(() => { }); else halted.add(task) } say('stopped'); if (!busy) away = setTimeout(() => box.classList.remove('on'), 1400) } })
}
let who = ''
/** Who is at work and on what, in the strip at the top; `ask` is the control it wants to press, and the answer is given right there. */
function say(text, ask) {
  bar.querySelector('b').textContent = who; bar.querySelector('span').textContent = text; bar.classList.toggle('tells', !!ask || text === 'stopped')
  const t = all().find(t => t.id === task), l = tag.querySelector('.ctag'); box.style.setProperty('--ha', hue = tint(who || 'Atta'))
  l.querySelector('b').textContent = who; l.querySelector('i').textContent = t ? spent(t) : ''; l.querySelector('small').textContent = text[0].toUpperCase() + text.slice(1)
  const p = document.querySelector('#app .up1,#app .nds')?.getBoundingClientRect()
  bar.style.right = (p?.width && p.top < 60 ? innerWidth - p.left + 12 : 96) + 'px'
  box.classList.toggle('ask', !!ask); pair.hidden = !ask; if (ask) beside(ask); box.classList.add('on')
}
function beside(el) {
  const r = el.getBoundingClientRect(), w = pair.offsetWidth, h = pair.offsetHeight, low = r.bottom + 16 + h < innerHeight - 8
  pair.style.left = Math.max(10, Math.min(innerWidth - w - 10, r.x + r.width / 2 - w / 2)) + 'px'; pair.style.top = (low ? r.bottom + 16 : r.top - 16 - h) + 'px'; pair.classList.toggle('up', !low)
}
const dots = []
function drop(x, y) { dots.push([x, y, performance.now()]); if (dots.length === 1) requestAnimationFrame(fade) }
function fade(t) {
  const r = devicePixelRatio || 1, c = trail.getContext('2d')
  if (trail.width !== Math.round(innerWidth * r)) { trail.width = Math.round(innerWidth * r); trail.height = Math.round(innerHeight * r) }
  c.setTransform(r, 0, 0, r, 0, 0); c.clearRect(0, 0, innerWidth, innerHeight); c.fillStyle = hue
  while (dots.length && t - dots[0][2] > 2600) dots.shift()
  for (const [x, y, t0] of dots) { c.globalAlpha = Math.max(0, 1 - (t - t0) / 2600); c.fillRect(x - 1.5, y - 1.5, 3, 3) }
  if (dots.length) requestAnimationFrame(fade)
}
/** The label walks along, and turns inwards at the edges. */
const follow = (x, y) => { const l = tag.firstElementChild, w = l.offsetWidth + 40, h = l.offsetHeight + 30; tag.style.transform = `translate(${x + w > innerWidth ? x - w : x}px,${y + h > innerHeight ? y - h - 10 : y}px)` }
/** Walks in a bow, as ants do, and leaves its trail. */
async function walk(x, y) {
  const [a, b] = at, d = Math.hypot(x - a, y - b)
  at = [x, y]
  if (d < 4 || document.hidden || quiet.matches) { ant.style.transform = `translate(${x}px,${y}px)`; follow(x, y); return }
  const side = (x > a ? 1 : -1) * Math.min(70, d * .16), cx = (a + x) / 2 + (y - b) / d * side, cy = (b + y) / 2 - (x - a) / d * side, ms = Math.min(850, 260 + d * .7), t0 = performance.now()
  let far = 0, all = 0, px = a, py = b
  const feet = ant.querySelector('path')
  await new Promise(done => {
    const step = t => {
      const k = Math.min(1, Math.max(0, (t - t0) / ms)), e = k < .5 ? 2 * k * k : 1 - (2 - 2 * k) ** 2 / 2, q = 1 - e
      const nx = q * q * a + 2 * q * e * cx + e * e * x, ny = q * q * b + 2 * q * e * cy + e * e * y, go = Math.atan2(ny - py || y - b, nx - px || x - a)
      { const w = Math.hypot(nx - px, ny - py); far += w; all += w }; feet.setAttribute('d', legs(all / 5)); if (far > 9) { drop(nx, ny); far = 0 }
      ant.style.transform = `translate(${nx}px,${ny}px) rotate(${go}rad)`; follow(nx, ny); px = nx; py = ny
      k < 1 && !stopped ? requestAnimationFrame(step) : done()
    }
    requestAnimationFrame(step); setTimeout(done, ms + 500)
  })
}
function round(el) {
  const r = el.getBoundingClientRect(), s = ring.style
  s.width = r.width + 8 + 'px'; s.height = r.height + 8 + 'px'; s.transform = `translate(${r.x - 4}px,${r.y - 4}px)`; s.borderRadius = (parseFloat(getComputedStyle(el).borderRadius) || 6) + 4 + 'px'
  ring.classList.add('on')
}
async function point(el) {
  const r0 = el.getBoundingClientRect()
  if (r0.top < 60 || r0.bottom > innerHeight - 20) { el.scrollIntoView({ block: 'center', behavior: 'instant' }); await wait(120) }
  const r = el.getBoundingClientRect()
  await walk(r.width < 64 ? r.x - 20 : Math.min(r.right - 6, r.x + Math.min(r.width * .6, 90)), r.y + r.height * (r.width < 64 ? .5 : .62)); round(el)       // beside a small button, so that you can still see it
}
const DOES = { press: 'presses', type: 'types in', choose: 'sets' }, WANTS = { press: 'press', type: 'type in', choose: 'set' }

async function one(s) {
  let x = pick(s.on)
  const no = () => { throw Error(`"${x.name}" is the person's to press. Tell them where it is and what it does`) }
  if (x.level === 'never') no()
  const what = `${DOES[s.verb]} ${x.name}`
  say(what); await point(x.el)
  if (stopped) return
  // You said it yourself, and with hands off nothing of this kind is asked twice.
  if (x.level === 'ask' && !(task === 'scout' && S.settings.auto?.alone)) {
    say(`wants to ${WANTS[s.verb]} ${x.name}`, x.el)
    const timer = setInterval(() => { if (x.el.isConnected) { round(x.el); beside(x.el) } }, 250), yes = await Promise.race([new Promise(r => { answer = r }), new Promise(r => setTimeout(() => r(null), 70000))])
    clearInterval(timer); answer = null
    if (stopped) return
    if (!yes) throw Error(`The person did not answer about "${x.name}". Nothing was pressed. Ask them in your reply`)
    say(what)
  } else await wait(160)
  if (!x.el.isConnected) x = pick(s.on)       // the page was drawn again meanwhile
  if (level(x.el) !== x.level) no()
  const el = x.el
  if (s.verb === 'press') {
    if (x.kind === 'Field' || x.kind === 'Choice') el.focus()
    else el.click()
  } else if (s.verb === 'type') {
    if (x.kind !== 'Field') throw Error(`"${x.name}" takes no text`)
    el.focus()
    const put = v => { if (el.isContentEditable) el.textContent = v; else Object.getOwnPropertyDescriptor(Object.getPrototypeOf(el), 'value').set.call(el, v); el.dispatchEvent(new InputEvent('input', { bubbles: true })) }
    const n = Math.min(24, s.text.length)
    for (let i = 1; i < n && !document.hidden && !stopped; i++) { put(s.text.slice(0, Math.round(s.text.length * i / n))); await wait(22) }
    if (!stopped) put(s.text)
  } else {
    const o = [...(el.options || [])].find(o => flat(o.text).toLowerCase() === flat(s.text).toLowerCase()) || [...(el.options || [])].find(o => flat(o.text).toLowerCase().startsWith(flat(s.text).toLowerCase()))
    if (!o || !s.text) throw Error(`"${x.name}" has no "${s.text}"`)
    el.value = o.value; el.dispatchEvent(new Event('change', { bubbles: true }))
  }
  ring.classList.add('hit'); await wait(260); ring.classList.remove('hit', 'on'); await wait(160)
}

async function work(m) {
  stage(); clearTimeout(away); stopped = halted.delete(m.task); task = m.task; busy = true; who = m.who; box.classList.add('on')
  ant.style.transform ||= `translate(${at[0]}px,${at[1]}px)`
  let done = 0
  try {
    if (stopped) say('stopped')
    else if (m.do === 'see') { say('reads the page'); await wait(500) }
    else if (m.do === 'go') {
      const to = m.to.replace(/^#?\/?/, '').replace(/^home$/, '')
      if (!/^[\w./%:-]*$/.test(to)) throw Error('That is not a place in ANTOPIA')
      const a = [...document.querySelectorAll('#app nav a[href^="#/"],#app a[href^="#/"]')].find(a => a.getAttribute('href') === '#/' + to && seen(a))
      say(`goes to ${flat(a?.innerText).split('\n')[0] || to || 'home'}`)
      if (a) { await point(a); await wait(140) }
      if (!stopped) { location.hash = '#/' + to; await wait(700) }
      ring.classList.remove('on')
    } else for (const s of m.steps) { if (stopped) break; await one(s); if (!stopped) done++ }
    if (stopped) return { stop: true, text: `The person pressed Stop${m.do === 'act' ? ` after ${done} of ${m.steps.length} steps` : ''}. Do not go on in ANTOPIA: say how far it got and ask what they want` }
    await wait(250)
    return { ok: true, text: (m.do === 'act' ? `Did ${done} of ${m.steps.length} steps.\n` : '') + tell() }
  } catch (e) {
    return { ok: false, text: `${m.do === 'act' ? `Did ${done} of ${m.steps.length} steps. ` : ''}${e.message}` }
  } finally {
    busy = false; box.classList.remove('ask'); pair.hidden = true; ring.classList.remove('on', 'hit')
    if (!stopped) say('thinks')
    away = setTimeout(() => box.classList.remove('on'), stopped ? 1400 : 7000)
  }
}
taps.add(async m => {
  if (m.type !== 'hand') return
  // The page you look at comes first, and of several the one you are in.
  if (document.hidden) await new Promise(r => setTimeout(r, 900)); else if (!document.hasFocus()) await new Promise(r => setTimeout(r, 250))
  const { yours } = await post('handtake', { id: m.id, page }).catch(() => ({}))
  if (yours) await post('handdone', { id: m.id, page, ...await work(m) }).catch(() => {})
})
// What the assistant does for you ends when it has answered.
taps.add(m => { if (m.type === 'scout' && task === 'scout' && box && !busy && !m.scout.busy) { clearTimeout(away); away = setTimeout(() => box.classList.remove('on'), 500) } })
// Its yes ends with the task it was given for; so does what is shown.
taps.add(m => { if (m.type === 'task' && box && m.task?.call === who && !['running', 'waiting'].includes(m.task.state)) { clearTimeout(away); away = setTimeout(() => box.classList.remove('on'), 1500) } })
