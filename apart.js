// A part of the open page taken apart: how it moves, what it is made with, how it looks; and handed to an agent to build something of your own from it.
import { h, icon, post, toast } from './core.js?v=d3e30099f3'
import { changed } from './store.js?v=62200dc351'
import { take } from './attach.js?v=27727a1c21'
import { W2 } from './surf.js?v=be32826b8f'

const A = { id: '', step: '', d: null }, here = () => location.hash.split('/')[2]
const ask = b => post('www', { do: 'apart', id: A.id, ...b })
const fail = e => { toast(e.message, true); A.step = ''; changed() }
async function look() { A.step = 'look'; changed(); try { const d = await ask({ how: 'take' }); if (A.step === 'look') { A.d = d; A.step = 'there' } } catch (e) { return fail(e) } changed() }
async function aim() { A.id = here(); A.d = null; A.step = 'aim'; changed(); try { await ask({ how: 'aim' }) } catch (e) { fail(e) } }
// The press lands on the page itself; a moment later the page knows what was pressed.
document.addEventListener('pointerup', e => {
  if (A.step !== 'aim' || W2.side !== 'apart' || !e.target.closest?.('#wbox,.wbfit')) return
  let n = 0; const see = async () => { if (A.step !== 'aim') return; const r = await ask({ how: 'chosen' }).catch(() => null); r?.part ? look() : ++n < 6 && setTimeout(see, 160) }; setTimeout(see, 90)
}, true)

/** The curve of a movement, as small as a letter. */
function curve(e) {
  const P = { linear: [0, 0, 1, 1], ease: [.25, .1, .25, 1], 'ease-in': [.42, 0, 1, 1], 'ease-out': [0, 0, .58, 1], 'ease-in-out': [.42, 0, .58, 1] }, first = String(e || 'ease').split(/,(?![^(]*\))/)[0].trim(), m = /cubic-bezier\(([^)]+)\)/.exec(first), p = m ? m[1].split(',').map(Number) : P[first]
  if (/^steps/.test(first)) return h`<svg class="ap-c" viewBox="0 0 26 22" aria-hidden="true"><path d="M3 18h7v-5h6V8h7V3"/></svg>`
  if (!p) return h`<svg class="ap-c" viewBox="0 0 26 22" aria-hidden="true"><path d="M3 18C8 18 9 2 14 4s4 1 9 0"/></svg>`
  const x = v => (3 + v * 20).toFixed(1), y = v => (18 - v * 14).toFixed(1)
  return h`<svg class="ap-c" viewBox="0 0 26 22" aria-hidden="true"><path d="M${x(0)} ${y(0)}C${x(p[0])} ${y(p[1])} ${x(p[2])} ${y(p[3])} ${x(1)} ${y(1)}"/></svg>`
}
const say = s => ({ transform: 'moves', opacity: 'fades', filter: 'filter', 'clip-path': 'is revealed', clipPath: 'is revealed', backgroundPosition: 'background moves', strokeDashoffset: 'is drawn', 'stroke-dashoffset': 'is drawn', all: 'everything' })[s] || s.replace(/[A-Z]/g, c => '-' + c.toLowerCase())
const secs = ms => ms >= 1000 ? +(ms / 1000).toFixed(2) + ' s' : ms + ' ms'
let film = 0
export function apart(t) {
  if (A.id !== t.id && A.step) { A.step = ''; A.d = null }
  const d = A.d
  if (!A.step) return h`<div class="wb-empty ap-0"><button class="btn go" data-act="aparta">Choose a part</button><button class="btn quiet" data-act="apartall">The whole page</button></div>`
  if (A.step === 'aim') return h`<div class="wb-empty ap-0"><p>Press any part of the page</p><small>Alt and the wheel choose more or less of it</small><button class="btn quiet" data-act="apartall">The whole page</button></div>`
  if (A.step === 'look') return h`<div class="wb-empty"><i class="spin"></i></div>`
  if (!film) film = setInterval(() => { const l = document.querySelectorAll('.ap-f img'); if (!l.length) { clearInterval(film); film = 0; return } const n = (+(l[0].parentNode.dataset.n || 0) + 1) % l.length; l[0].parentNode.dataset.n = n; l.forEach((x, i) => x.style.opacity = i === n ? 1 : 0) }, 130)
  const moves = [...d.moves, ...d.moved.map(m => ({ ...m, what: [m.what], script: true }))]
  return h`<div class="wb6 ap-1"><p class="ap-n"><b class="cut" title="${d.name}">${d.name}</b><small class="num">${d.size[0]} × ${d.size[1]}</small></p>
    <div class="ap-f" data-own data-k="f${d.name}${d.text.length}">${d.shots.map((s, i) => h`<img src="data:image/jpeg;base64,${s}" alt="" style="opacity:${i ? 0 : 1}">`)}</div>
    ${d.tools.length ? h`<ul data-k="t">${d.tools.map(x => h`<li data-k="${x.name}"><b>${x.name}</b>${x.version ? h`<small class="num">${x.version}</small>` : x.sure === false ? h`<small title="Its name is in the scripts">likely</small>` : ''}<span class="cut" title="${x.what}">${x.what}</span></li>`)}</ul>` : ''}
    ${moves.length ? h`<ul class="ap-m" data-k="m">${moves.map((m, i) => h`<li data-k="${i}" title="${m.kind || 'Moved by a script'} ${m.name || ''} on ${m.el} ${m.ease || ''}">${curve(m.script ? 'x' : m.ease)}<span><b class="cut">${m.what.slice(0, 3).map(say).join(', ')}</b><small class="cut">${m.el}${m.n > 1 ? ` and ${m.n - 1} more` : ''}</small></span><small class="num">${m.script ? 'script' : m.by === 'scroll' ? 'scroll' : secs(m.dur)}${m.loops === 'forever' ? ' ∞' : ''}</small></li>`)}</ul>` : ''}
    ${d.shaders || d.scripts || d.files ? h`<p class="ap-s">${[d.shaders && `${d.shaders} shaders`, d.scripts && `code from ${d.scripts} scripts`, d.files && `${d.files} pictures and files`].filter(Boolean).join(', ')}</p>` : ''}
    <div class="ap-w">${d.colors.map(c => h`<button data-act="apartcopy" data-v="${c}" style="background:${c}" title="${c}" aria-label="Copy ${c}"></button>`)}</div>
    <ul data-k="y">${d.fonts.slice(0, 5).map(f => h`<li><span class="cut">${f}</span></li>`)}</ul></div>
    <footer class="ap-g"><button class="btn quiet" data-act="aparta">Another part</button><button class="btn go" data-act="apartgive">Give to an agent</button></footer>`
}
/** All moments side by side in one picture, so that an agent sees the movement too. */
async function strip(l) {
  const im = await Promise.all(l.map(s => new Promise(r => { const i = new Image(); i.onload = () => r(i); i.src = 'data:image/jpeg;base64,' + s }))), pick = im.filter((_, i) => i % 2 === 0), w = Math.min(520, im[0].width), H = Math.round(im[0].height * w / im[0].width), n = w / H > 2.4 ? 1 : w / H > 1 ? 2 : 3, c = document.createElement('canvas'), g = c.getContext('2d')
  c.width = n * w + (n - 1) * 6; const rows = Math.ceil(pick.length / n); c.height = rows * H + (rows - 1) * 6; g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); pick.forEach((x, i) => g.drawImage(x, i % n * (w + 6), Math.floor(i / n) * (H + 6), w, H))
  return new Promise(r => c.toBlob(r, 'image/png'))
}
export const APART = {
  webapart() { if (W2.side === 'apart') { W2.side = ''; if (A.step === 'aim') { ask({ how: 'stop' }).catch(() => { }); A.step = '' } return changed() } W2.side = 'apart'; if (A.id !== here() || !A.d) aim(); else changed() },
  aparta: aim,
  async apartall() { A.id = here(); A.step = 'look'; changed(); try { await ask({ how: 'whole' }) } catch (e) { return fail(e) } look() },
  apartcopy: (e, d) => navigator.clipboard.writeText(d.v).then(() => toast('Copied ' + d.v)).catch(() => toast('Your browser did not allow copying', true)),
  async apartgive() {
    const d = A.d, name = (d.title || 'page').replace(/[\\/:*?"<>|]+/g, ' ').trim().slice(0, 40), pic = await strip(d.shots)
    dispatchEvent(new CustomEvent('begin', { detail: `Study how ${d.name} on ${new URL(d.url).hostname} is built and what makes it move (the picture shows the same part over 1.5 seconds). First tell me in a few lines how the animation works and which tools and techniques it needs. Then build our own version of it in this project, with the same quality of movement, and with our own words, pictures and brand.` }))
    await take('newtext', [new File([d.text], name + '.md', { type: 'text/markdown' }), new File([d.page], name + '.html', { type: 'text/html' }), new File([pic], name + '.png', { type: 'image/png' })])
  },
}
