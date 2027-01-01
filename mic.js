// Speaking instead of typing. The words appear in the message box while you talk; a model on this computer writes them (ear.py).
import { h, post, raw, toast } from './core.js?v=06a6512a7f'
import { S, changed, taps } from './store.js?v=4742d021c3'
import { MAC } from './keys.js?v=918934352c'
import { hush } from './voice.js?v=c1893eedc7'

export const HOLD = 320
export const STOP = /^(请|快|先|你|给我|赶紧|please |okay |ok )*(停+|停下来?|停一下|停止|停手|暂停|别动了?|不要动了?|住手|stop( it| now| please)?|halt|cancel)(吧|啊|了|停|\s|[，。！？,.!?])*$/i
const TALK = 'talkbox'         // the sheet of the button on every page (sayit.js)

const RATE = 16000, M = { on: '', ask: '', level: [] }
let ctx, stream, node, cur = [], size = 0, spoke = false, quiet = 0, queue = [], before = '', after = '', done = '', live = '', last = '', busy = false, task = '', press = 0, held = false, go = false, eat = 0, still = 0, said1 = false, floor = .004, bits = []
const MIC = raw('<svg class="i" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.500 11.500a6.500 6.500 0 0013 0M12 18v3"/></svg>')

/** The button in every message box. The first press says what it takes, if listening is not here yet. */
export function mic(field) {
  const e = S.ear
  if (!e) return ''
  if (M.guard && !M.on) return h`<button type="button" class="mic9 on say" data-k="mic" data-act="micstop" title="It listens for one word only: stop. Press to switch that off"><canvas class="mic8" data-own width="104" height="44"></canvas><span>Say “stop”</span></button>`
  if (M.wait === field && !M.on) return h`<span class="mic9 say" data-k="mic" role="status"><i class="spin"></i><span>Writing it down</span></span>`
  if (M.on === field) return h`<button type="button" class="mic9 on ${held ? 'say' : ''}" data-k="mic" data-act="micstop" aria-label="Stop listening" title="Stop listening"><canvas class="mic8" data-own width="104" height="44"></canvas>${held ? h`<span>Let go to start</span>` : ''}</button>`
  if (!e.ready && (e.say || M.ask === field)) return e.say ? h`<span class="mic9 get num" data-k="mic" role="status">${e.say === 'Downloading' ? `Getting it ${Math.round(e.at * 100)}%` : e.say}</span>`
    : h`<button type="button" class="mic9 get" data-k="mic" data-act="earget" title="${e.bad || 'Once. After that it works without the internet'}">${e.bad ? 'Try again' : `Get listening, ${Math.round(e.size / 1e6)} MB`}</button>`
  return h`<button type="button" class="mic9" data-k="mic" data-act="mic" data-v="${field}" aria-label="Speak" title="Press to dictate. Hold to say it and have it done">${MIC}</button>`
}
const glue = (a, b) => !a || !b || /[\s\u3000-\u9fff\uff00-\uffef]$/.test(a) || /^[\s\u3000-\u9fff\uff00-\uffef,.!?;:]/.test(b) ? a + b : a + ' ' + b
/** Two pieces with a pause between them: in Chinese that is a comma, if nothing else was heard there. */
const join = (a, b) => /[\u3400-\u9fff]$/.test(a) && /^[\u3400-\u9fffA-Za-z0-9]/.test(b) ? a + '，' + b : glue(a, b)
function show(field) {
  const el = document.getElementById(field)
  if (!el) return end()
  if (el.value !== last) {
    if (!el.value) return end(true)                       // it was sent
    const i = el.selectionStart ?? el.value.length        // you typed in between: go on from there
    before = el.value.slice(0, i); after = el.value.slice(i); done = ''
  }
  const text = glue(before, join(done, live))
  if (text + after === el.value) return
  el.value = last = text + after
  el.setSelectionRange(text.length, text.length); el.dispatchEvent(new Event('input', { bubbles: true })); el.scrollTop = el.scrollHeight
}
const pack = l => { const n = l.reduce((a, x) => a + x.length, 0), b = new Int16Array(n); let i = 0; for (const x of l) { b.set(x, i); i += x.length } return b }
function b64(a) { const u = new Uint8Array(a.buffer); let s = ''; for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode(...u.subarray(i, i + 32768)); return btoa(s) }
const hear = async l => (await post('hear', { sound: b64(pack(l)), ...(task ? { task } : {}) })).text
/** A piece that is complete: without the noises between the words, or as an order. */
const heard = l => post('hear', { sound: b64(pack(l)), last: true, ...(task ? { task } : {}) })
function order(d, field) {
  live = ''
  if (d === 'line') { bits.push(done); done = done.trimEnd() + '\n' } else if (d === 'undo') done = bits.pop() ?? ''
  else if (d === 'clear') { bits = []; done = before = after = '' } else if (d === 'send') { go = true; M.wait = field; end() }
}
/** One piece at a time: what is finished first, otherwise what has been said so far. */
async function work(field) {
  if (busy) return
  busy = true
  try {
    for (let seen = 0; queue.length || M.on === field;) {
      if (queue.length) { const r = await heard(queue.shift()), t = r.text; live = ''; if (r.do) order(r.do, field); else if (t) { bits.push(done); done = join(done, t) } seen = 0; show(field); live = '' }
      else if (spoke && size - seen > RATE * .35 || size < seen) { seen = size; const t = await hear([...cur]); if (!queue.length) { live = t; show(field) } }
      else await new Promise(r => setTimeout(r, 80))
    }
  } catch (e) { toast(e.message, true); end(true); go = false }
  await tidied(field)
  busy = false
  M.wait = ''
  if (go) { go = false; carry(field) } else if (field === TALK) tap({ type: 'mic' })
  changed()
}
/** If you chose that: what you said is written the way you would have typed it. One press brings your own words back. */
async function tidied(field) {
  const said = done.trim(), el = document.getElementById(field)
  if (!S.settings.ear?.tidy || field === TALK || said.length < 12 || !el || el.value !== last) return
  M.wait = field; changed()
  const r = await post('tidy', { text: said }).catch(e => { toast(e.message, true) })
  if (!r?.text || r.text === said || el.value !== last) return
  const put = t => { el.value = last = glue(before, t) + after; el.dispatchEvent(new Event('input', { bubbles: true })) }, was = done
  done = r.text; put(done)
  if (!go) toast('Tidied up', false, ['Undo', () => { if (el.isConnected && el.value === last) put(was) }])
}
/** You let go: what you said is sent, the way Enter sends it. "Stop" stops the agent instead. */
async function carry(field) {
  const el = document.getElementById(field), said = done.trim(), id = el?.dataset.task
  if (!said && !(field === TALK && el?.value.trim())) { if (field === TALK) tap({ type: 'mic', empty: true }); return toast('I heard nothing. Hold the microphone while you speak', true) }
  if (field === TALK) return tap({ type: 'mic', sent: el.value })
  if (id && STOP.test(said)) { el.value = before + after; el.dispatchEvent(new Event('input', { bubbles: true })); return halt(id) }
  const was = location.hash
  el.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', ctrlKey: localStorage.sendkey === 'ctrl', bubbles: true, cancelable: true }))
  for (let i = 0; i < 40 && !id && location.hash === was; i++) await new Promise(r => setTimeout(r, 150))
  const tid = id || (location.hash !== was && /^#\/task\/(\w+)/.exec(location.hash)?.[1])
  if (tid) guard(tid)
}
const halt = id => { toast('Stopped'); return post('stop', { task: id }).catch(x => toast(x.message, true)) }
const live1 = id => ['queued', 'running', 'waiting'].includes(S.tasks[id]?.state)
/** While it does what you said, the microphone waits for one word: stop. Anything else that is said is thrown away. */
export async function guard(id) {
  for (let i = 0; i < 20 && !live1(id); i++) await new Promise(r => setTimeout(r, 150))
  if (!live1(id) || M.on || M.guard || !await open1()) return
  M.guard = id; task = ''; changed()
  let seen = 0
  while (M.guard === id && live1(id) && !M.on) {
    let l = queue.shift()
    if (!l && spoke && size - seen > RATE * .3) { seen = size; l = [...cur] } else if (l || size < seen) seen = 0
    if (!l || l.reduce((a, x) => a + x.length, 0) > RATE * 3) { await new Promise(r => setTimeout(r, 80)); continue }       // a long sentence is not for it
    const t = await hear(l).catch(() => '')
    if (M.guard === id && STOP.test(t.trim())) { halt(id); break }
  }
  if (M.guard === id) off()
}
function off() { M.guard = ''; if (!M.on) { shut(); queue = []; cur = []; size = 0; spoke = false }; changed() }
const cut = () => { if (spoke) queue.push(cur); cur = []; size = 0; spoke = false; quiet = 0 }
function took(f) {
  const k = ctx.sampleRate / RATE, n = Math.floor(f.length / k), a = new Int16Array(n)
  let sum = 0
  for (let i = 0; i < n; i++) { const p = i * k, q = p | 0, v = f[q] + ((f[q + 1] ?? f[q]) - f[q]) * (p - q); sum += v * v; a[i] = Math.max(-1, Math.min(1, v)) * 32767 }
  const loud = Math.sqrt(sum / n); M.level.push(loud); if (M.level.length > 13) M.level.shift(); paint()
  cur.push(a); size += n
  // What the room sounds like when nobody speaks is learnt, so that a quiet microphone and a loud room both work.
  floor = loud < floor ? floor * .7 + loud * .3 : Math.min(.02, floor * 1.004 + .000002)
  if (loud > Math.min(.03, Math.max(.0045, floor * 2.6))) { spoke = said1 = true; quiet = still = 0 } else { quiet += n / RATE; still += n / RATE }
  if (M.self && !said1 && still > 9) return tap({ type: 'mic', empty: true })       // it began to listen by itself, and nobody spoke
  if (!spoke && size > RATE * .6) while (size > RATE * .4) size -= cur.shift().length      // silence before the first word is not worth keeping
  if (spoke && (quiet > (+localStorage.micpause || .75) || size > RATE * 14)) cut()
}
/** What it hears, as points. */
function paint() {
  const c = document.querySelector('.mic8'), g = c?.getContext('2d')
  if (!g) return
  g.clearRect(0, 0, 104, 44); g.fillStyle = getComputedStyle(c).color
  for (let x = 0; x < 13; x++) { const v = Math.min(1, Math.sqrt(M.level[M.level.length - 13 + x] || 0) * 2.3); for (let y = -2; y <= 2; y++) { const on = Math.abs(y) <= v * 2.6 - .3 || !y; g.globalAlpha = on ? 1 : .2; g.beginPath(); g.arc(4 + x * 8, 22 + y * 8, on ? 2.9 : 1.7, 0, 7); g.fill() } }
}
const shut = () => { node?.disconnect(); stream?.getTracks().forEach(t => t.stop()); ctx?.close(); ctx = stream = node = null }
/** The microphone, or a word on why there is none. */
async function open1() {
  try { stream = await navigator.mediaDevices.getUserMedia({ audio: { ...(localStorage.micdev ? { deviceId: { ideal: localStorage.micdev } } : {}), channelCount: 1, echoCancellation: true, noiseSuppression: true, autoGainControl: true } }) }
  catch (e) { toast(e.name === 'NotFoundError' ? 'No microphone was found' : (window.chrome?.webview?.mac ? 'Allow ANTOPIA under System Settings, Privacy & Security, Microphone, then press again' : 'The browser may not use the microphone. Allow it next to the address, then press again'), true); return false }
  while (busy) await new Promise(r => setTimeout(r, 60))
  ctx = new AudioContext(MAC ? undefined : { sampleRate: RATE }); await ctx.resume()
  cur = []; size = 0; spoke = false; quiet = 0; queue = []; M.level = []
  node = ctx.createScriptProcessor(1024, 1, 1); node.onaudioprocess = e => { if (M.on || M.guard) took(e.inputBuffer.getChannelData(0)) }
  ctx.createMediaStreamSource(stream).connect(node); node.connect(ctx.destination)
  return true
}
function end(drop) {
  if (!M.on) return
  M.on = ''; shut()
  if (drop) { queue = []; cur = []; size = 0; spoke = false } else cut()
  changed()
}
const tap = m => { for (const f of taps) f(m) }
export const listen = (field, self) => begin(field, false, self), hearing = () => M.on, level = () => M.on || M.guard ? M.level.at(-1) || 0 : 0
/** What was said so far is written down and sent. */
export function finish() { if (!M.on) return; go = true; M.wait = M.on; end() }
export const drop = () => { if (M.on === TALK) end(true) }
async function begin(field, hold, self) {
  hush()
  if (M.guard) off()
  end(); const el = document.getElementById(field)
  if (!el || !await open1()) return
  if (hold && !held) return shut()              // you had let go before it could listen
  const i = el.selectionStart ?? el.value.length
  before = el.value.slice(0, i); after = el.value.slice(i); last = el.value; done = live = ''; bits = []; task = el.dataset.task || ''; if (S.settings.ear?.tidy && field !== TALK) post('tidy', { text: '' }).catch(() => { })
  still = 0; said1 = false; M.self = self; M.on = field; changed(); el.focus(); post('hear', { sound: '' }).catch(() => { }); work(field)
}
// The model takes a moment to wake, so it is woken when the pointer comes near.
let woken = 0
addEventListener('pointerover', e => { if (S.ear?.ready && e.target.closest?.('.mic9,[data-talk]') && performance.now() - woken > 2e5) { woken = performance.now(); post('hear', { sound: '' }).catch(() => { }) } })
// Held for a moment, the button is for speaking and sending in one: it listens until you let go.
addEventListener('pointerdown', e => {
  const b = e.button === 0 && e.target.closest?.('.mic9[data-act="mic"]')
  if (!b || !S.ear?.ready) return
  press = setTimeout(() => { held = true; begin(b.dataset.v, true) }, HOLD)
})
function letGo(sent) {
  if (!press) return
  clearTimeout(press); press = 0
  if (!held) return
  held = false; eat = performance.now()
  if (M.on) { go = sent; M.wait = sent ? M.on : ''; end(!sent) } else changed()
}
/** A key of your choice does the same from anywhere on the page: a tap to dictate, held to say it and have it done. */
export const MICKEYS = [['', 'None'], ['ControlRight', MAC ? 'Right Control' : 'Right Ctrl'], ['AltRight', MAC ? 'Right Option' : 'Right Alt'], ['F2', 'F2'], ['F9', 'F9']]
const mickey = () => localStorage.mickey ?? 'ControlRight'
let keyed = 0
const near1 = () => { const l = [...document.querySelectorAll('.mic9[data-act="mic"]')].filter(b => b.offsetParent), a = document.activeElement?.id; return (l.find(b => b.dataset.v === a) || l.find(b => b.dataset.v !== TALK))?.dataset.v }
addEventListener('keydown', e => {
  if (e.code !== mickey()) { if (keyed) { clearTimeout(press); press = 0; keyed = 0; if (held) { held = false; end(true) } } return }
  if (e.repeat || !S.ear?.ready) return
  if (e.code.startsWith('F')) e.preventDefault()
  const f = M.on || near1(); if (!f) return
  keyed = performance.now()
  if (!M.on) press = setTimeout(() => { held = true; begin(f, true) }, HOLD)
}, true)
addEventListener('keyup', e => {
  if (e.code !== mickey() || !keyed) return
  e.preventDefault(); keyed = 0
  if (held) return letGo(true)
  clearTimeout(press); press = 0
  if (M.on) end(); else { const f = near1(); if (f) begin(f) }
}, true)
addEventListener('pointerup', () => letGo(true))
addEventListener('pointercancel', () => letGo(false))
addEventListener('blur', () => letGo(false))
addEventListener('click', e => { if (performance.now() - eat < 250 && e.target.closest?.('.mic9')) { e.preventDefault(); e.stopPropagation() } }, true)
taps.add(m => { if (m.type !== 'ear') return; S.ear = m.ear; if (m.ear?.ready && M.ask) { M.ask = ''; toast('Ready. Press the microphone and speak') } changed() })
document.addEventListener('keydown', e => { if (e.key === 'Escape' && M.on) { e.stopPropagation(); end() } }, true)
addEventListener('hashchange', () => { if (M.on && !document.getElementById(M.on)) end(true) })
export const MIC9 = {
  mic(e, d) { if (!S.ear.ready) { M.ask = d.v; return changed() } return begin(d.v) },
  micstop() { M.guard ? off() : end() },
  earget() { post('ear', { do: 'get' }).catch(x => toast(x.message, true)) },
  eardrop() { post('ear', { do: 'drop' }).catch(x => toast(x.message, true)) },
}
