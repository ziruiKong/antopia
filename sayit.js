// The button that is on every page: say what you want. The assistant (scout.py) works this page, gives a job to an agent,
// has something done on the computer itself, or just answers, in a sentence that is also spoken. Here it also brings up
// what it offers by itself, with a yes and a no.
import { h, icon, post, toast } from './core.js?v=d3e30099f3'
import { S, changed, taps } from './store.js?v=62200dc351'
import { HOLD, MIC9, STOP, drop, finish, guard, hearing, level, listen } from './mic.js?v=7ff4d71897'
import { canSay, hush, inTalk, local, sayNow, speaker, spoken1 } from './voice.js?v=49de3e2319'
import { seeing } from './hand.js?v=dafca35c56'

const T = { on: false, says: false, wakes: false, busy: false, text: '', sent: 0, offer: null, job: '', get: false, key: '', live: false, p: null, write: false, held: false }
let box, away = 0, down = 0, turn = 0
const zh = s => /[\u3400-\u9fff]/.test(s), can = () => S.scout?.can?.length && S.ear
export const talk = () => can() ? h`<button type="button" class="tool talk0 ${T.on ? 'on' : ''}" data-talk data-k="talk" aria-pressed="${T.on}" aria-label="Say what you want" data-keys="V">${icon('mic')}</button>` : ''

function stage() {
  if (box) return box
  box = Object.assign(document.createElement('div'), { className: 'talk1', hidden: true })
  box.setAttribute('role', 'dialog'); box.setAttribute('aria-label', 'Talk to ANTOPIA')
  box.innerHTML = `<canvas class="talk4" aria-hidden="true"></canvas><textarea id="talkbox" rows="1" placeholder="Speak or type" aria-label="What you want"></textarea><p class="talk2" role="status"></p><div class="talk3"></div><div class="talk5"><span></span><button type="button" class="mic9" data-do="mic"></button><button type="button" class="btn go round" data-do="send" aria-label="Send" title="Send, Enter">${icon('send')}</button></div>`
  document.body.append(box)
  const field = box.querySelector('textarea')
  field.addEventListener('input', () => { fit(field); face() })
  field.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); e.stopPropagation(); if (hearing()) finish(); else send(field.value) } if (e.key === 'Escape') shut() })
  box.addEventListener('click', e => {
    e.stopPropagation()
    const b = e.target.closest('button[data-do]'); if (!b) return
    if (b.dataset.do === 'get') { MIC9.earget(); T.get = true; return face() }
    if (b.dataset.do === 'stop') return halt()
    if (b.dataset.do === 'mic') return hearing() === 'talkbox' ? MIC9.micstop() : start()
    if (b.dataset.do === 'send') return hearing() === 'talkbox' ? finish() : send(field.value)
    answer(b.dataset.do === 'yes')
  })
  return box
}
/** The sound in points, in the orange of the microphone in the message box: it stands up with your voice, runs while it thinks and moves while it speaks. */
const COL = 41, ROW = 9, INK = '#e5431c', heard = Array(COL).fill(0)
let running = 0, soft = 0, tick = 0
function wave(t) {
  if (!box || box.hidden) return running = 0
  running = requestAnimationFrame(wave)
  const c = box.querySelector('.talk4'), w = c.clientWidth, st = box.dataset.st, r = Math.min(3, devicePixelRatio || 1), g = c.getContext('2d'), step = w / COL, hgt = step * ROW, mid = (ROW - 1) / 2
  if (!w) return
  if (c.width !== Math.round(w * r)) { c.width = Math.round(w * r); c.height = Math.round(hgt * r); c.style.height = hgt + 'px' }
  soft += (Math.min(1, Math.sqrt(level()) * 2.3) - soft) * .45
  if (t - tick > 42) { tick = t; heard.shift(); heard.push(soft) }
  g.setTransform(r, 0, 0, r, 0, 0); g.clearRect(0, 0, w, hgt); g.fillStyle = INK
  const s = still.matches ? 0 : t / 1000
  for (let x = 0; x < COL; x++) {
    const u = x / (COL - 1), edge = Math.sin(Math.PI * u) ** .6
    // What you said last is in the middle and moves to both sides.
    const v = st === 'hears' ? heard[COL - 1 - Math.round(Math.abs(u - .5) * 2 * (COL - 1) * .55)] * edge
      : st === 'busy' ? .6 * Math.exp(-(((u - (s * .6 % 1.4) + .2) / .1) ** 2)) : st === 'speaks' ? (.16 + .74 * Math.abs(Math.sin(s * 5.1 + x * .55) * Math.sin(s * 2.3 + x * .19))) * edge : 0
    for (let y = 0; y < ROW; y++) {
      const d = Math.abs(y - mid), on = d ? Math.max(0, Math.min(1, v * (mid + .6) - d + .7)) : 1
      g.globalAlpha = .13 + .87 * on * (d ? 1 : .55 + .45 * Math.min(1, v * 4)); g.beginPath(); g.arc((x + .5) * step, (y + .5) * step, step * (.17 + .2 * on), 0, 7); g.fill()
    }
  }
}
const still = matchMedia('(prefers-reduced-motion: reduce)')
const fit = el => { if (!el.value) return el.style.height = ''; el.style.height = 'auto'; el.style.height = Math.min(120, el.scrollHeight) + 'px' }
/** What the small sheet shows now: what it hears, what it thinks about, or what it answered. */
function face() {
  const b = stage(), hears = hearing() === 'talkbox', e = S.ear, line = b.querySelector('.talk2'), row = b.querySelector('.talk3'), field = b.querySelector('textarea'), get = !e?.ready && !T.offer && !T.text
  b.dataset.st = T.busy ? 'busy' : hears ? 'hears' : T.says ? 'speaks' : T.wakes ? 'busy' : 'said'
  field.hidden = !!T.offer || get || !!T.text && !T.busy && !T.write; field.readOnly = T.busy
  running ||= requestAnimationFrame(wave)
  line.textContent = T.busy ? T.text : get ? e?.bad || (e?.say ? e.say === 'Downloading' ? `Getting it, ${Math.round(e.at * 100)}%` : e.say : 'Listening needs a small model on this computer. After that it works without the internet.') : T.text
  const z = T.offer && zh(T.text)
  row.innerHTML = String(T.offer ? h`<button type="button" class="btn go" data-do="yes">${z ? '好，帮我做' : 'Yes, do it'}</button><button type="button" class="btn" data-do="no">${z ? '先不用' : 'Not now'}</button>` : get && !e?.say ? h`<button type="button" class="btn go" data-do="get">Get it, ${Math.round((e?.size || 0) / 1e6)} MB</button>`
    : T.busy ? h`<button type="button" class="btn" data-do="stop">Stop</button>` : T.job && S.tasks[T.job] ? h`<a class="lk" href="#/task/${T.job}/talk">${S.tasks[T.job].title}${icon('right')}</a>` : '')
  const foot = b.querySelector('.talk5'), m = foot.querySelector('[data-do=mic]')
  foot.hidden = field.hidden || T.busy
  foot.querySelector('span').textContent = T.held && hears ? 'Let go to start' : ''
  m.classList.toggle('on', hears); m.innerHTML = String(icon(hears ? 'stop' : 'mic')); m.title = hears ? 'Stop listening' : 'Speak'; m.setAttribute('aria-label', m.title)
  foot.querySelector('[data-do=send]').disabled = !field.value.trim()
  requestAnimationFrame(() => fit(field))
}
function open() { clearTimeout(away); stage().hidden = false; if (!T.on) { T.on = true; inTalk(true); changed() } face() }
function shut() { clearTimeout(away); turn++; drop(); if (T.p || T.says) hush(); T.p = null; T.live = T.says = T.held = false; if (box) box.hidden = true; if (T.on) { Object.assign(T, { on: false, text: '', offer: null, job: '' }); inTalk(false); changed() } }
const later = s => { clearTimeout(away); away = setTimeout(() => box.matches(':hover,:focus-within') && box.querySelector('textarea').value ? later(8) : shut(), s * 1000) }
/** Words that were not sent yet are still there, and it goes on after them. */
async function start() {
  wake(); hush(); Object.assign(T, { text: '', offer: null, job: '', says: false, live: false, p: null, write: true }); open()
  const f = box.querySelector('textarea'); f.setSelectionRange(f.value.length, f.value.length)
  if (S.ear.ready) { T.wakes = true; face(); await listen('talkbox'); T.wakes = false; if (!T.on) return drop(); face(); if (!hearing()) later(12) }
}
/** A plain "open the settings" needs no model: it is there at once. */
const PLACES = [['settings/voice', '语音设置|声音设置|voice settings?'], ['settings', '设置|settings?'], ['approvals', '审批|批准|approvals?'], ['team', 'scout|小队|团队|team'], ['agents', 'agents?|智能体|代理'], ['tools/canvas', 'canvas'], ['tools', '工具|集成|integrations?|tools?'], ['skills', '技能|skills?'], ['data/memory', '记忆|memory'], ['data', '信息素|数据库|笔记|pheromones?|database|notes?'], ['', '首页|主页|新对话|new chat|home']]
function place(text) {
  const m = /^(?:请|麻烦)?(?:帮我|给我)?(?:打开|进入|回到|去到?|切到|open|go to|show me)\s*(?:the |my )?(.+?)\s*(?:页面|界面|那一?页|page)?[吧。.!！\s]*$/i.exec(text)
  const p = m && PLACES.find(([, w]) => RegExp(`^(?:${w})$`, 'i').test(m[1])); return p
}
/** You stopped talking, let go or pressed Enter. */
async function send(text) {
  text = text.trim(); T.held = false
  if (!text) return shut()
  if (STOP.test(text)) return halt()
  T.said = text; const mine = ++turn, field = box.querySelector('textarea'), to = place(text)
  if (to) { location.hash = '#/' + to[0]; return replied({ text: zh(text) ? '好，打开了。' : 'Here it is.' }) }
  const key = T.key = Math.random().toString(36).slice(2)
  Object.assign(T, { busy: true, live: true, write: false, p: null, says: false, text: '', offer: null, job: '', sent: S.scout.lines.at(-1)?.id || '' }); open()
  try { await post('scout', { do: 'say', text, page: seeing(), aloud: true, key }) }
  catch (e) { if (mine !== turn) return; Object.assign(T, { busy: false, text: e.message }); face(); return later(10) }
  setTimeout(() => { if (mine === turn && T.busy) { Object.assign(T, { busy: false, text: zh(text) ? '这次太久没有回音，请再说一次。' : 'No answer came this time. Say it again.' }); face(); later(10) } }, 240000)
  field.blur()
}
const clear = () => { if (box) box.querySelector('textarea').value = '' }
function halt() {
  hush(); drop(); turn++; clear()
  post('scout', { do: 'stop' }).catch(() => { })
  if (S.tasks[T.job] && ['queued', 'running', 'waiting'].includes(S.tasks[T.job].state)) post('stop', { task: T.job }).catch(x => toast(x.message, true))
  Object.assign(T, { busy: false, live: false, write: false, p: null, says: false, text: 'Stopped', offer: null }); if (box && !box.hidden) { face(); later(2) }
}
async function answer(yes) {
  const id = T.offer, mine = ++turn
  hush(); T.offer = null
  if (!yes) { post('scout', { do: 'offer', id, yes }).catch(() => { }); return shut() }
  Object.assign(T, { busy: true, text: '', sent: S.scout.lines.at(-1)?.id || '' }); box.querySelector('textarea').value = ''; face()
  try { await post('scout', { do: 'offer', id, yes }) } catch (e) { if (mine === turn) { Object.assign(T, { busy: false, text: e.message }); face(); later(8) } }
}
/** Its answer is shown, spoken, and when it asks something back it listens again. */
async function replied(e) {
  const mine = ++turn
  Object.assign(T, { busy: false, live: false, write: false, p: null, text: e.text || (e.acts?.some(a => a.bad) ? e.acts.find(a => a.bad).bad : 'Done'), job: e.acts?.findLast(a => a.task)?.task || '' }); box.querySelector('textarea').value = ''; open()
  T.says = canSay(); face(); await sayNow(T.text).catch(() => { }); await spoken1(); T.says = false
  if (mine !== turn) return
  face(); after(mine)
}
function offered(e) { if (T.on || hearing() || document.hidden) return; turn++; Object.assign(T, { offer: e.id, text: e.text, job: '', busy: false }); open(); inTalk(false); later(45) }

/** It speaks while it thinks: every piece is shown and said as it comes. */
function piece(t) {
  clearTimeout(away)
  if (!T.p) { T.p = canSay() ? speaker('news') : { push() { }, end: async () => { } }; T.text = ''; T.says = canSay() }
  T.busy = T.write = false; clear(); T.text = (T.text + (T.text && !zh(T.text.at(-1)) && !/[，。！？；：]$/.test(T.text) ? ' ' : '') + t).trim(); T.p.push(t); face()
}
/** Everything was said that comes now. With `more`, it is looking for the rest. */
async function ended(e) {
  const mine = turn, p = T.p, bad = e.acts?.find(a => a.bad)?.bad; T.p = null; clear()
  T.job = e.acts?.findLast(a => a.task)?.task || T.job
  if (!e.more) { T.live = false; if (bad || !T.text) T.text = bad || (e.text || (zh(T.said || '') ? '好了。' : 'Done.')) }
  T.busy = !!e.more && !p; face()
  await p?.end()
  if (mine !== turn || T.p) return
  T.says = false
  if (e.more) { if (T.live) { T.busy = true; face() } return }
  face(); after(mine)
}
async function after(mine) {
  // Said while the button was held: the microphone waits for the word stop, as it does for the message box.
  if (T.byvoice && T.job && ['queued', 'running'].includes(S.tasks[T.job]?.state)) { T.byvoice = false; guard(T.job) }
  else if (/[?？]\s*$/.test(T.text) && S.ear?.ready) { await listen('talkbox', true); if (mine !== turn) return; if (hearing()) { T.write = true; return face() } }
  inTalk(false); later(9)
}
let woke = -1e6
/** Its own small model is started before you have finished your sentence, so that it is there when you have. */
const wake = () => { if (performance.now() - woke > 60000) { woke = performance.now(); post('scout', { do: 'wake', voice: local() }).catch(() => { }) } }
addEventListener('pointerover', e => { if (e.target.closest?.('[data-talk]') && can()) wake() })
let last = null
taps.add(m => {
  if (m.type === 'ear') { if (T.on && !hearing()) { face(); if (m.ear?.ready && T.get) { T.get = false; start() } } return }
  if (m.type === 'mic') { if (T.on) { if (m.sent != null) send(m.sent); else if (m.empty) shut(); else { face(); if (!hearing()) box.querySelector('textarea').focus() } } return }
  if (m.type === 'talk') { if (T.on && T.live && m.key === T.key) piece(m.text); return }
  if (m.type !== 'scout') return
  const l = m.scout.lines, e = l.at(-1), was = last; last = e?.id || '-'
  if (!e || !was || was === e.id && !T.busy) return
  if (T.live && e.spoken === T.key && e.id !== was) return ended(e)
  if (T.busy) { const i = l.findIndex(x => x.id === T.sent), x = l.slice(i + 1).find(x => x.from === 'scout' && !x.news && !x.goal && !x.more); if (x && !m.scout.busy) return replied(x); if (T.on && !m.scout.busy && l.slice(i + 1).some(x => x.from === 'you')) setTimeout(() => { if (T.busy && !S.scout.busy) { Object.assign(T, { busy: false, text: 'Done' }); face(); later(4) } }, 1500); return }
  if (e.offer && e.offer.said == null && e.id !== was) offered(e)
})
// The same as in the message box: a press writes down what you say until you press again, and Enter or the arrow sends it.
// Held, it listens until you let go and then does it.
addEventListener('pointerdown', e => {
  if (e.button !== 0 || !e.target.closest?.('[data-talk]')) { if (T.on && !T.busy && !T.live && !e.target.closest?.('.talk1,.hnd1') && !(hearing() === 'talkbox' && box.querySelector('textarea').value)) shut(); return }
  e.preventDefault(); down = 0
  if (T.busy) return halt()
  if (hearing() === 'talkbox') return MIC9.micstop()
  if (T.on && !T.offer && !S.ear.ready) return shut()
  down = performance.now(); start()
  const mine = down; setTimeout(() => { if (down === mine && T.on) { T.held = true; face() } }, HOLD)
})
addEventListener('pointerup', () => { if (down && performance.now() - down > HOLD && hearing() === 'talkbox') { T.byvoice = true; finish() } else if (T.held) { T.held = false; face() } down = 0 })
addEventListener('pointercancel', () => { down = 0; T.held = false })
/** The key V does what a press does. */
export const talkKey = () => { if (!can()) return; if (T.busy) halt(); else if (hearing() === 'talkbox') MIC9.micstop(); else start() }
document.addEventListener('click', e => { const b = e.target.closest?.('[data-talk]'); if (b && e.detail === 0) talkKey() })
