// Answers read aloud by the voice on this computer (voice.py). The next sentence is made while one is heard.
import { h, icon, now, post, toast } from './core.js?v=06a6512a7f'
import { S, changed, taps } from './store.js?v=4742d021c3'
import { ownWords } from './run.js?v=582a2db0eb'
import { duck } from './noise.js?v=dcc5346049'

const V = { id: '', on: false, ask: '', then: null, n: 0 }
let ctx, line = Promise.resolve(), nodes = []
const zh = s => /[\u3400-\u9fff]/.test(s)

/** What is worth hearing of an answer: its sentences, without code, tables and addresses. */
export function sentences(md) {
  const text = ownWords(md).replace(/```[\s\S]*?(```|$)/g, '\n').replace(/~~~[\s\S]*?(~~~|$)/g, '\n').replace(/^\s*\|.*$/gm, '').replace(/<[^>\n]{1,200}>/g, ' ')
    .replace(/!\[[^\]]*\]\([^)]*\)/g, '').replace(/\[([^\]]+)\]\([^)]*\)/g, '$1').replace(/https?:\/\/([\w.-]+)[\w\-./?=&%#~:+@!$',;]*/g, '$1')
    .replace(/(?:[A-Za-z]:)?(?:[\w.@-]+[\\/])+([\w.@-]+)/g, '$1').replace(/^\s*(?:#{1,6}|[-*+•]|\d+[.)])\s+/gm, '').replace(/^\s*>\s?/gm, '').replace(/^\s*[-*_]{3,}\s*$/gm, '').replace(/[*`]+|(?<=\s|^)_+|_+(?=\s|$)/g, '').replace(/\p{Extended_Pictographic}/gu, '')
  const out = []
  for (const row of text.split(/\n+/)) for (const s of row.replace(/\s+/g, ' ').split(/(?<=[。！？；][”’"）)]*)(?![”’"）)])|(?<=[.!?;:][”’"）)]*)\s+/)) {
    let x = s.trim()
    if (!/[\p{L}\p{N}]/u.test(x)) continue
    // A long one is cut at a comma, so that nobody waits for it.
    for (const most = zh(x) ? 60 : 170; x.length > most;) { const i = Math.max(...[...'，、：,:'].map(c => x.lastIndexOf(c, most))), cut = i > most / 4 ? i + 1 : zh(x) ? most : x.lastIndexOf(' ', most) + 1 || most; out.push(x.slice(0, cut).trim()); x = x.slice(cut).trim() }
    if (x) out.push(x)
  }
  return out
}
const make = text => (line = line.catch(() => { }).then(() => post('speak', { text, pace: +localStorage.pace || 1, who: (localStorage.voice || '').replace(/^edge:.*/, 'lively') })))
/** Edge brings natural voices along. They sound like people and start at once, but Microsoft turns the words into sound, so one is only used once you said yes to that. */
export const NATURAL = { xiaoxiao: ['Xiaoxiao', /晓晓|Xiaoxiao/, /Ava Multilingual|Ava Online/], xiaoyi: ['Xiaoyi', /晓伊|Xiaoyi/, /Emma Multilingual|Emma Online/], yunxi: ['Yunxi', /云希|Yunxi/, /Andrew Multilingual|Andrew Online/], yunyang: ['Yunyang', /云扬|Yunyang/, /Brian Multilingual|Brian Online/] }
const voices = () => (window.speechSynthesis?.getVoices() || []).filter(v => !v.localService && /Natural/.test(v.name))
export const naturals = () => { const l = voices(); return Object.entries(NATURAL).filter(([, x]) => l.some(v => x[1].test(v.name))).map(([k, x]) => ['edge:' + k, x[0] + ', natural']) }
window.speechSynthesis?.addEventListener?.('voiceschanged', () => changed())
const edge = () => { const x = localStorage.edgevoice === '1' && NATURAL[(/^edge:(.+)/.exec(localStorage.voice || '') || [])[1]]; return x && voices().some(v => x[1].test(v.name)) ? x : null }

export const local = () => !!S.voice?.ready && !edge()
export const canSay = () => !!(S.voice?.ready || edge())
export function hush() {
  V.n++; V.wake?.(); V.wake = null
  if (window.speechSynthesis?.speaking || window.speechSynthesis?.pending) speechSynthesis.cancel()
  for (const a of nodes) try { a.onended = null; a.stop() } catch { /* it had ended */ }
  nodes = []; duck(false); if (V.id) { V.id = ''; V.on = false; changed() }
}
/** Somebody begins to speak: sentences are pushed as they come, and `end` resolves when the last one was heard. */
export function speaker(id) {
  hush()
  const n = V.n, gone = () => n !== V.n, q = [], who = edge()
  let fin = false, wake = () => { }, at = 0, last, ahead = null, open = 0
  V.id = id; changed()
  const begun = () => { if (!V.on && !gone()) { V.on = true; duck(true); changed() } }
  const over = () => { if (!gone()) hush() }
  const local = async () => {
    ctx ||= new AudioContext()
    try {
      await ctx.resume()
      for (;;) {
        const now1 = ahead || (q.length ? make(q.shift()) : null); ahead = null
        if (!now1) { if (fin) break; await new Promise(r => { wake = V.wake = r }); if (gone()) return; continue }
        ahead = q.length ? make(q.shift()) : null; ahead?.catch(() => { })
        const r = await now1
        if (gone()) return
        const raw = Uint8Array.from(atob(r.sound), c => c.charCodeAt(0)), pcm = new Int16Array(raw.buffer)
        if (!pcm.length) continue
        const b = ctx.createBuffer(1, pcm.length, r.rate), d = b.getChannelData(0)
        for (let k = 0; k < pcm.length; k++) d[k] = pcm[k] / 32768
        const a = ctx.createBufferSource(); a.buffer = b; a.connect(ctx.destination)
        at = Math.max(at, ctx.currentTime + .04); a.start(at); at += b.duration; nodes.push(a); last = a
        begun()
        // Two sentences ahead are enough.
        while (!gone() && at - ctx.currentTime > 9) await new Promise(r => setTimeout(r, 250))
        if (gone()) return
      }
      if (last && at > ctx.currentTime) await new Promise(r => { last.onended = r; const w = setInterval(() => { if (gone()) { clearInterval(w); r() } }, 300); setTimeout(() => { clearInterval(w); r() }, (at - ctx.currentTime) * 1000 + 800) })
    } catch (e) { if (!gone()) toast(e.message, true) }
    over()
  }
  if (!who) { const run = local(); return { push(t) { q.push(...sentences(t)); if (!ahead && nodes.length < 9 && q.length) { ahead = make(q.shift()); ahead.catch(() => { }) } wake() }, end() { fin = true; wake(); return run } } }
  let all; const heard = new Promise(r => { all = r }), kept = new Set(); V.wake = all
  const speak = t => {
    const u = new SpeechSynthesisUtterance(t), l = voices()
    u.voice = l.find(v => (zh(t) ? who[1] : who[2]).test(v.name)) || l.find(v => who[1].test(v.name)); u.lang = u.voice.lang; u.rate = (+localStorage.pace || 1) * 1.08
    open++; kept.add(u)
    let slow = setTimeout(() => u.onerror({ error: 'network' }), 6000)
    const off = () => { clearTimeout(slow); if (!kept.delete(u)) return; open--; if (fin && !open) all() }
    u.onstart = () => { clearTimeout(slow); begun() }; u.onend = off
    // Without the internet the voice on this computer goes on.
    u.onerror = e => { clearTimeout(slow); if (gone() || !kept.has(u) || /cancel|interrupt/.test(e.error)) return off(); const l = [...kept].map(x => x.text); kept.clear(); open = 0; speechSynthesis.cancel(); if (!S.voice?.ready) { toast('The natural voice needs the internet', true); return all() } q.push(...l); lost = local() }
    // Only the first of those that wait has a clock running.
    if (open > 1) { clearTimeout(slow); slow = 0 }
    speechSynthesis.speak(u)
  }
  let lost = null
  return { push(t) { for (const x of sentences(t)) lost ? q.push(x) : speak(x); wake() }, async end() { fin = true; wake(); if (!lost && open) await Promise.race([heard, new Promise(r => { const w = setInterval(() => { if (gone() || lost) { clearInterval(w); r() } }, 200) })]); if (lost) return lost; over() } }
}
/** Reads a list of sentences, one right after the other. */
async function read(id, l) {
  if (!l.length) return hush()
  const p = speaker(id)
  p.push(l.join('\n'))
  return p.end()
}
/** A text of yours read aloud. */
export const aloud = text => canSay() ? read('note', sentences(text)) : Promise.reject(Error('Get the voice in Settings first'))
const textOf = id => { for (const f of Object.values(S.full)) { const s = f.spans.find(s => s.id === id); if (s) return s.text } return '' }
const bars = h`<i class="vbar"><i></i><i></i><i></i><i></i></i>`, mb = n => Math.round(n / 1e6)
/** The button under an answer. Without the voice here, it says what fetching it means, and fetches it on the next press. */
export function listen(id) {
  const v = S.voice
  if (!v) return ''
  if (V.id === id) return h`<button class="sayb on" data-act="saystop">${V.on ? bars : h`<i class="spin"></i>`}<b>Stop</b></button>`
  if (V.ask === id && !canSay()) return v.say ? h`<span class="sayb" role="status"><i class="spin"></i><b class="num">${v.say === 'Downloading' ? `Getting the voice ${Math.round(v.at / .85 * 100)}%` : v.say}</b></span>`
    : h`<button class="sayb on" data-act="sayget" data-id="${id}" title="Once. After that it speaks without the internet">${icon('dl1')}<b>${v.bad ? 'Try again' : `Get the voice, ${mb(v.size)} MB`}</b></button>${v.bad ? h`<span class="sayb bad">${v.bad}</span>` : ''}`
  return h`<button class="sayb" data-act="say" data-id="${id}">${icon('say1')}<b>Listen</b></button>`
}
/** In the top bar while something is read, so that it can be stopped from every page. */
export const speaking = () => V.on ? h`<button class="sayt" data-act="saystop" data-k="say" aria-label="Stop reading aloud">${bars}<b>Stop</b></button>` : ''

const auto = () => localStorage.sayit === '1' && canSay()
/** Only one window speaks, however many are open: the first one, and the next when that is closed. */
let first = !navigator.locks
navigator.locks?.request('antopia-voice', () => { first = true; return new Promise(() => { }) })

// ---- news: said in a sentence or two, in the order it came. gist.py words it; what was written is never read out here.
const EVERY = { often: 120, some: 360 }, news = [], was = {}, told = {}
let busy = false, spokeAt = now(), talking = false
const often = () => localStorage.sayoften || 'often'
/** While you talk with it, news waits. */
export const inTalk = on => { talking = on; if (!on) next() }
/** Resolves when nothing is being said any more. */
export const spoken1 = async () => { for (let i = 0; i < 240 && V.id; i++) await new Promise(r => setTimeout(r, 250)) }
/** One thing said now, in whatever window you are in. */
export const sayNow = text => { spokeAt = now(); return canSay() ? read('news', sentences(text)) : Promise.resolve() }
const short = t => { const s = t.title.replace(/\s+/g, ' '), n = zh(s) ? 26 : 60; return s.length > n ? s.slice(0, n).replace(/\s\S*$/, '') : s }
/** What can be said without asking anybody. */
function words(kind, t) {
  const z = zh(t.title + t.prompt), w = short(t), end = kind === 'done' ? sentences(t.final || '').slice(0, 2).join(' ') : ''
  if (kind === 'start') return z ? `${t.call} 开始做：${w}。` : `${t.call} has started: ${w}.`
  if (kind === 'done') return end && end.length < 160 ? `${t.call}${z ? ' 做完了。' : ' is done. '}${end}` : z ? `${w}，做完了。` : `${w} is done.`
  if (kind === 'asks') return z ? `${t.call} 在等你决定：${w}。` : `${t.call} is waiting for you: ${w}.`
  if (kind === 'failed') return z ? `${t.call} 没能继续：${w}。` : `${t.call} could not go on: ${w}.`
  return ''
}
const holds = (kind, t) => t && ({ start: t.state === 'running', going: t.state === 'running', asks: t.state === 'waiting', done: t.state === 'review', failed: t.state === 'failed' })[kind]
function tell(kind, ids, text) {
  // Newer word of the same work takes the place of older.
  for (let i = news.length; i--;) if (news[i].ids.some(x => ids.includes(x))) news.splice(i, 1)
  news.push({ kind, ids, text, at: now() })
  if (news.length > 4) news.splice(Math.max(0, news.findIndex(x => x.kind === 'start' || x.kind === 'going')), 1)
  next()
}
async function next() {
  if (busy || !news.length) return
  if (!first || !auto()) { news.length = 0; return }
  busy = true
  try {
    // Not over somebody who speaks, nor into another sentence.
    for (let i = 0; i < 90 && (V.id || talking || document.querySelector('.mic9.on')); i++) await new Promise(r => setTimeout(r, 1000))
    const x = news.shift()
    if (!x || now() - x.at > 180) return
    if (x.text) { spokeAt = now(); return await read('news', sentences(x.text)) }
    const l = x.ids.map(id => S.tasks[id]).filter(t => holds(x.kind, t))
    if (!l.length) return
    const said = x.kind === 'start' ? '' : await post('gist', { ids: l.map(t => t.id), kind: x.kind }).then(r => r.say, () => '')
    if (!l.some(t => holds(x.kind, S.tasks[t.id])) || V.id || talking || !auto()) return
    const say = said || words(x.kind, l[0])
    if (say) { spokeAt = now(); await read('news', sentences(say)) }
  } finally { busy = false; if (news.length) setTimeout(next, 700) }
}
setInterval(() => {
  const every = EVERY[often()]
  if (!every || !first || !auto() || busy || talking || V.id || now() - spokeAt < every) return
  // Only of work that has moved since it was last spoken of.
  const l = Object.values(S.tasks).filter(t => t.state === 'running' && t.engine !== 'demo' && now() - t.created > 60 && (t.steps || 0) >= (told[t.id] || 0) + 3).sort((a, b) => b.last - a.last), one = l.filter(t => t.engine === l[0].engine).slice(0, 3)
  if (!one.length) return
  for (const t of one) told[t.id] = t.steps
  spokeAt = now(); tell('going', one.map(t => t.id))
}, 15000)
let heard = null
taps.add(m => {
  if (m.type === 'voice') {
    S.voice = m.voice
    if (m.voice?.ready && V.ask) { const id = V.ask; V.ask = ''; if (id !== '-') read(id, sentences(textOf(id))) }
    return
  }
  if (m.type === 'scout') {
    // What it writes by itself. The answer to what you typed is on the page in front of you.
    const e = m.scout.lines.at(-1), old = heard; heard = e?.id || '-'
    if (old && e && e.id !== old && e.from === 'scout' && (e.goal || e.news === 'offer' || e.news === 'school') && auto()) tell('scout', ['scout'], sentences(e.text).slice(0, 3).join(' '))
    return
  }
  if (m.type !== 'task') return
  const t = m.task, before = was[t.id]; was[t.id] = t.state + t.pending.length
  if (before === was[t.id] || !auto()) return
  const kind = t.state === 'review' && /^(running|waiting)/.test(before) ? 'done' : t.state === 'waiting' && t.pending.length ? 'asks' : t.state === 'failed' && before ? 'failed'
    : t.state === 'running' && /^(queued|undefined)/.test(before) && now() - t.created < 600 && often() !== 'ends' ? 'start' : ''
  // The answer itself may arrive just after the news that the work is done.
  if (kind) setTimeout(() => tell(kind, [t.id]), 600)
})
/** The states before the page was loaded count too. */
export const met = () => { for (const t of Object.values(S.tasks)) was[t.id] ??= t.state + t.pending.length }
addEventListener('hashchange', () => { if (V.id && V.id !== 'news' && !document.querySelector('.sayb.on') && !location.hash.startsWith('#/task/')) hush() })

export const VOICE = {
  say(e, d) { if (!canSay()) { V.ask = d.id; return changed() } read(d.id, sentences(textOf(d.id))) },
  saystop: hush,
  sayget(e, d) { V.ask = d.id; post('voice', { do: 'get' }).catch(x => toast(x.message, true)) },
  saydrop() { hush(); post('voice', { do: 'drop' }).catch(x => toast(x.message, true)) },
  sayauto(e) { localStorage.sayit = e.target.checked ? '1' : '0'; if (e.target.checked) { ctx ||= new AudioContext(); ctx.resume(); if (!canSay()) { V.ask = '-'; post('voice', { do: 'get' }).catch(x => toast(x.message, true)) } } changed() },
  sayhear() { read('try', [localStorage.sayzh === '0' ? 'The page is done. Shall I merge it?' : '页面改好了，要合并进项目吗？', 'The page is done. Shall I merge it?']) }
}
export const pace = v => { localStorage.pace = v; changed() }
export const voiced = v => { localStorage.voice = v; changed(); sayNow('好，以后就用这个声音跟你说话。', true) }
export const sayoften = v => { localStorage.sayoften = v; changed() }
