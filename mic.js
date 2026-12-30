// Speaking instead of typing. The words appear in the message box while you talk; a model on this computer writes them (ear.py).
import { h, post, raw, toast } from './core.js'
import { S, changed, taps } from './store.js'

const RATE = 16000, M = { on: '', ask: '', level: [] }
let ctx, stream, node, cur = [], size = 0, spoke = false, quiet = 0, queue = [], before = '', after = '', done = '', live = '', last = '', busy = false, task = ''
const MIC = raw('<svg class="i" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.500 11.500a6.500 6.500 0 0013 0M12 18v3"/></svg>')

/** The button in every message box. The first press says what it takes, if listening is not here yet. */
export function mic(field) {
  const e = S.ear
  if (!e) return ''
  if (M.on === field) return h`<button type="button" class="mic9 on" data-k="mic" data-act="micstop" aria-label="Stop listening" title="Stop listening"><canvas class="mic8" data-own width="104" height="44"></canvas></button>`
  if (!e.ready && (e.say || M.ask === field)) return e.say ? h`<span class="mic9 get num" data-k="mic" role="status">${e.say === 'Downloading' ? `Getting it ${Math.round(e.at * 100)}%` : e.say}</span>`
    : h`<button type="button" class="mic9 get" data-k="mic" data-act="earget" title="${e.bad || 'Once. After that it works without the internet'}">${e.bad ? 'Try again' : `Get listening, ${Math.round(e.size / 1e6)} MB`}</button>`
  return h`<button type="button" class="mic9" data-k="mic" data-act="mic" data-v="${field}" aria-label="Speak" title="Speak">${MIC}</button>`
}
const glue = (a, b) => !a || !b || /[\s\u3000-\u9fff\uff00-\uffef]$/.test(a) || /^[\s\u3000-\u9fff\uff00-\uffef,.!?;:]/.test(b) ? a + b : a + ' ' + b
function show(field) {
  const el = document.getElementById(field)
  if (!el) return end()
  if (el.value !== last) {
    if (!el.value) return end(true)                       // it was sent
    const i = el.selectionStart ?? el.value.length        // you typed in between: go on from there
    before = el.value.slice(0, i); after = el.value.slice(i); done = ''
  }
  const text = glue(before, glue(done, live))
  if (text + after === el.value) return
  el.value = last = text + after
  el.setSelectionRange(text.length, text.length); el.dispatchEvent(new Event('input', { bubbles: true })); el.scrollTop = el.scrollHeight
}
const pack = l => { const n = l.reduce((a, x) => a + x.length, 0), b = new Int16Array(n); let i = 0; for (const x of l) { b.set(x, i); i += x.length } return b }
function b64(a) { const u = new Uint8Array(a.buffer); let s = ''; for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode(...u.subarray(i, i + 32768)); return btoa(s) }
const hear = async l => (await post('hear', { sound: b64(pack(l)), ...(task ? { task } : {}) })).text
/** One piece at a time: what is finished first, otherwise what has been said so far. */
async function work(field) {
  if (busy) return
  busy = true
  try {
    for (let seen = 0; queue.length || M.on === field;) {
      if (queue.length) { const l = queue.shift(), t = await hear(l); live = ''; done = glue(done, t); seen = 0; show(field); live = '' }
      else if (spoke && size - seen > RATE * .35 || size < seen) { seen = size; const t = await hear([...cur]); if (!queue.length) { live = t; show(field) } }
      else await new Promise(r => setTimeout(r, 80))
    }
  } catch (e) { toast(e.message, true); end(true) }
  busy = false
}
const cut = () => { if (spoke) queue.push(cur); cur = []; size = 0; spoke = false; quiet = 0 }
function took(f) {
  const k = ctx.sampleRate / RATE, n = Math.floor(f.length / k), a = new Int16Array(n)
  let sum = 0
  for (let i = 0; i < n; i++) { const p = i * k, q = p | 0, v = f[q] + ((f[q + 1] ?? f[q]) - f[q]) * (p - q); sum += v * v; a[i] = Math.max(-1, Math.min(1, v)) * 32767 }
  const loud = Math.sqrt(sum / n); M.level.push(loud); if (M.level.length > 13) M.level.shift(); paint()
  cur.push(a); size += n
  if (loud > .011) { spoke = true; quiet = 0 } else quiet += n / RATE
  if (!spoke && size > RATE * .6) while (size > RATE * .4) size -= cur.shift().length      // silence before the first word is not worth keeping
  if (spoke && (quiet > .75 || size > RATE * 14)) cut()
}
/** What it hears, as points. */
function paint() {
  const c = document.querySelector('.mic8'), g = c?.getContext('2d')
  if (!g) return
  g.clearRect(0, 0, 104, 44); g.fillStyle = getComputedStyle(c).color
  for (let x = 0; x < 13; x++) { const v = Math.min(1, Math.sqrt(M.level[M.level.length - 13 + x] || 0) * 2.3); for (let y = -2; y <= 2; y++) { const on = Math.abs(y) <= v * 2.6 - .3 || !y; g.globalAlpha = on ? 1 : .2; g.beginPath(); g.arc(4 + x * 8, 22 + y * 8, on ? 2.9 : 1.7, 0, 7); g.fill() } }
}
function end(drop) {
  if (!M.on) return
  M.on = ''; node?.disconnect(); stream?.getTracks().forEach(t => t.stop()); ctx?.close(); ctx = stream = node = null
  if (drop) { queue = []; cur = []; size = 0; spoke = false } else cut()
  changed()
}
async function begin(field) {
  end(); const el = document.getElementById(field)
  if (!el) return
  try { stream = await navigator.mediaDevices.getUserMedia({ audio: { channelCount: 1, echoCancellation: true, noiseSuppression: true, autoGainControl: true } }) }
  catch (e) { return toast(e.name === 'NotFoundError' ? 'No microphone was found' : 'The browser may not use the microphone. Allow it next to the address, then press again', true) }
  while (busy) await new Promise(r => setTimeout(r, 60))
  ctx = new AudioContext({ sampleRate: RATE }); await ctx.resume()
  const i = el.selectionStart ?? el.value.length
  before = el.value.slice(0, i); after = el.value.slice(i); last = el.value; done = live = ''; cur = []; size = 0; spoke = false; quiet = 0; queue = []; M.level = []; task = el.dataset.task || ''
  node = ctx.createScriptProcessor(1024, 1, 1); node.onaudioprocess = e => { if (M.on) took(e.inputBuffer.getChannelData(0)) }
  ctx.createMediaStreamSource(stream).connect(node); node.connect(ctx.destination)
  M.on = field; changed(); el.focus(); post('hear', { sound: '' }).catch(() => { }); work(field)
}
taps.add(m => { if (m.type !== 'ear') return; S.ear = m.ear; if (m.ear?.ready && M.ask) { M.ask = ''; toast('Ready. Press the microphone and speak') } changed() })
document.addEventListener('keydown', e => { if (e.key === 'Escape' && M.on) { e.stopPropagation(); end() } }, true)
addEventListener('hashchange', () => { if (M.on && !document.getElementById(M.on)) end(true) })
export const MIC9 = {
  mic(e, d) { if (!S.ear.ready) { M.ask = d.v; return changed() } return begin(d.v) },
  micstop() { end() },
  earget() { post('ear', { do: 'get' }).catch(x => toast(x.message, true)) },
  eardrop() { post('ear', { do: 'drop' }).catch(x => toast(x.message, true)) },
}
