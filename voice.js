// Answers read aloud by the voice on this computer (voice.py). The next sentence is made while one is heard.
import { h, icon, post, toast } from './core.js?v=a99a9d8ceb'
import { S, changed, taps } from './store.js?v=a99a9d8ceb'
import { ownWords } from './run.js?v=a99a9d8ceb'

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
const make = text => (line = line.catch(() => { }).then(() => post('speak', { text, pace: +localStorage.pace || 1 })))
export function hush() {
  V.n++
  for (const a of nodes) try { a.onended = null; a.stop() } catch { /* it had ended */ }
  nodes = []; if (V.id) { V.id = ''; V.on = false; changed() }
}
/** Reads a list of sentences, one right after the other. */
async function read(id, l) {
  hush()
  if (!l.length) return
  const n = V.n, gone = () => n !== V.n
  V.id = id; changed()
  ctx ||= new AudioContext()
  let at = 0, last, next = make(l[0])
  try {
    await ctx.resume()
    for (let i = 0; i < l.length; i++) {
      const r = await next
      if (gone()) return
      next = i + 1 < l.length ? make(l[i + 1]) : null; next?.catch(() => { })
      const raw = Uint8Array.from(atob(r.sound), c => c.charCodeAt(0)), pcm = new Int16Array(raw.buffer)
      if (!pcm.length) continue
      const b = ctx.createBuffer(1, pcm.length, r.rate), d = b.getChannelData(0)
      for (let k = 0; k < pcm.length; k++) d[k] = pcm[k] / 32768
      const a = ctx.createBufferSource(); a.buffer = b; a.connect(ctx.destination)
      at = Math.max(at, ctx.currentTime + .04); a.start(at); at += b.duration; nodes.push(a); last = a
      if (!V.on) { V.on = true; changed() }
      // Two sentences ahead are enough.
      while (!gone() && at - ctx.currentTime > 9) await new Promise(r => setTimeout(r, 250))
      if (gone()) return
    }
    if (last && at > ctx.currentTime) await new Promise(r => { last.onended = r; const w = setInterval(() => { if (gone()) { clearInterval(w); r() } }, 300); setTimeout(() => { clearInterval(w); r() }, (at - ctx.currentTime) * 1000 + 800) })
  } catch (e) { if (!gone()) toast(e.message, true) }
  if (!gone()) hush()
}
const textOf = id => { for (const f of Object.values(S.full)) { const s = f.spans.find(s => s.id === id); if (s) return s.text } return '' }
const bars = h`<i class="vbar"><i></i><i></i><i></i><i></i></i>`, mb = n => Math.round(n / 1e6)
/** The button under an answer. Without the voice here, it says what fetching it means, and fetches it on the next press. */
export function listen(id) {
  const v = S.voice
  if (!v) return ''
  if (V.id === id) return h`<button class="sayb on" data-act="saystop">${V.on ? bars : h`<i class="spin"></i>`}<b>Stop</b></button>`
  if (V.ask === id && !v.ready) return v.say ? h`<span class="sayb" role="status"><i class="spin"></i><b class="num">${v.say === 'Downloading' ? `Getting the voice ${Math.round(v.at / .85 * 100)}%` : v.say}</b></span>`
    : h`<button class="sayb on" data-act="sayget" data-id="${id}" title="Once. After that it speaks without the internet">${icon('dl1')}<b>${v.bad ? 'Try again' : `Get the voice, ${mb(v.size)} MB`}</b></button>${v.bad ? h`<span class="sayb bad">${v.bad}</span>` : ''}`
  return h`<button class="sayb" data-act="say" data-id="${id}">${icon('say1')}<b>Listen</b></button>`
}
/** In the top bar while something is read, so that it can be stopped from every page. */
export const speaking = () => V.on ? h`<button class="sayt" data-act="saystop" data-k="say" aria-label="Stop reading aloud">${bars}<b>Stop</b></button>` : ''

const auto = () => localStorage.sayit === '1' && S.voice?.ready
/** Only one window speaks, however many are open. */
const alone = f => navigator.locks ? navigator.locks.request('antopia-voice', { ifAvailable: true }, l => l && f()) : f()
const was = {}
taps.add(m => {
  if (m.type === 'voice') {
    S.voice = m.voice
    if (m.voice?.ready && V.ask) { const id = V.ask; V.ask = ''; if (id !== '-') read(id, sentences(textOf(id))) }
    return
  }
  if (m.type !== 'task') return
  const t = m.task, before = was[t.id]; was[t.id] = t.state + t.pending.length
  if (!before || !auto() || before === was[t.id]) return
  const done = t.state === 'review' && /^(running|waiting)/.test(before), asks = t.state === 'waiting' && t.pending.length
  if (!done && !asks) return
  // The answer itself may arrive just after the news that the work is done.
  setTimeout(() => {
    if (V.id) return
    const here = location.hash.startsWith('#/task/' + t.id), f = S.full[t.id], end = done && here && f?.spans.findLast(s => s.kind === 'model' && s.lane === 'main' && ownWords(s.text))
    alone(() => end ? read(end.id, sentences(end.text)) : read('news', [zh(t.title) ? `${t.title}，${done ? '做完了' : '在等你'}。` : `${t.title} ${done ? 'is done' : 'is waiting for you'}.`]))
  }, 500)
})
/** The states before the page was loaded count too. */
export const met = () => { for (const t of Object.values(S.tasks)) was[t.id] ??= t.state + t.pending.length }
addEventListener('hashchange', () => { if (V.id && V.id !== 'news' && !document.querySelector('.sayb.on') && !location.hash.startsWith('#/task/')) hush() })

export const VOICE = {
  say(e, d) { if (!S.voice.ready) { V.ask = d.id; return changed() } read(d.id, sentences(textOf(d.id))) },
  saystop: hush,
  sayget(e, d) { V.ask = d.id; post('voice', { do: 'get' }).catch(x => toast(x.message, true)) },
  saydrop() { hush(); post('voice', { do: 'drop' }).catch(x => toast(x.message, true)) },
  sayauto(e) { localStorage.sayit = e.target.checked ? '1' : '0'; if (e.target.checked) { ctx ||= new AudioContext(); ctx.resume(); if (!S.voice.ready) { V.ask = '-'; post('voice', { do: 'get' }).catch(x => toast(x.message, true)) } } changed() },
  sayhear() { read('try', [localStorage.sayzh === '0' ? 'The page is done. Shall I merge it?' : '页面改好了，要合并进项目吗？', 'The page is done. Shall I merge it?']) }
}
export const pace = v => { localStorage.pace = v; changed() }
