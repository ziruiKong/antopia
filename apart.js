// A part of the open page taken apart: how it moves, what it is made with, how it looks; and handed to an agent to build something of your own from it.
import { h, icon, post, toast } from './core.js?v=06a6512a7f'
import { changed } from './store.js?v=4742d021c3'
import { take } from './attach.js?v=c300c8323b'
import { W2 } from './surf.js?v=0ec6325e0a'

const A = { id: '', step: '', d: null, all: false }, here = () => location.hash.split('/')[2]
const ask = b => post('www', { do: 'apart', id: A.id, ...b })
const fail = e => { toast(e.message, true); A.step = ''; changed() }
async function look() { A.step = 'look'; changed(); try { const d = await ask({ how: 'take' }); if (A.step === 'look') { A.d = d; A.step = 'there' } } catch (e) { return fail(e) } changed() }
async function aim() { A.id = here(); A.d = null; A.step = 'aim'; changed(); try { await ask({ how: 'aim' }) } catch (e) { fail(e) } }
// The press lands on the page itself; a moment later the page knows what was pressed.
document.addEventListener('pointerup', e => {
  if (A.step !== 'aim' || W2.side !== 'apart' || !e.target.closest?.('#wbox,.wbfit')) return
  let n = 0; const see = async () => { if (A.step !== 'aim') return; const r = await ask({ how: 'chosen' }).catch(() => null); r?.part ? look() : ++n < 6 && setTimeout(see, 160) }; setTimeout(see, 90)
}, true)

const EASE = { linear: [0, 0, 1, 1], ease: [.25, .1, .25, 1], 'ease-in': [.42, 0, 1, 1], 'ease-out': [0, 0, .58, 1], 'ease-in-out': [.42, 0, .58, 1] }, WIDE = 262
const first = e => String(e || 'ease').split(/,(?![^(]*\))/)[0].trim()
/** How far a movement is at the moment t, both from 0 to 1. */
function along(e, t) {
  const f = first(e), st = /^steps\((\d+)/.exec(f), li = /^linear\((.+)\)$/.exec(f), cb = /cubic-bezier\(([^)]+)\)/.exec(f), p = cb ? cb[1].split(',').map(Number) : EASE[f] || EASE.ease
  if (st) return Math.floor(t * st[1]) / st[1]
  if (li) { const l = li[1].split(',').map(parseFloat), x = t * (l.length - 1), k = Math.min(l.length - 2, Math.floor(x)); return l[k] + (l[k + 1] - l[k]) * (x - k) || 0 }
  const at = (a, b, u) => 3 * a * u * (1 - u) ** 2 + 3 * b * u * u * (1 - u) + u ** 3; let a = 0, b = 1
  for (let n = 0; n < 18; n++) { const u = (a + b) / 2; at(p[0], p[2], u) < t ? a = u : b = u }
  return at(p[1], p[3], (a + b) / 2)
}
/** A movement as points, one for each equal bit of time: close together where it is slow, far apart where it is quick. Its length is how long it takes. */
function trail(m, most) {
  const len = m.script || !m.dur ? WIDE : 54 + (WIDE - 54) * Math.min(1, m.dur / most), N = Math.max(7, Math.round(len / 15)), l = m.script && m.at?.length ? m.at.map(a => Math.min(1, a[0] / 1500)) : Array.from({ length: N }, (_, i) => along(m.script ? 'linear' : m.ease, i / (N - 1)))
  return h`<svg class="ap-t" viewBox="0 0 268 8" aria-hidden="true">${l.map((x, i) => h`<circle cx="${(3 + Math.max(0, Math.min(1.02, x)) * (len - 3)).toFixed(1)}" cy="4" r="${i === l.length - 1 ? 2.6 : 1.5}"/>`)}${m.script || !m.dur ? '' : h`<circle class="go" cx="3" cy="4" r="2.6" style="--x:${(len - 3).toFixed(1)}px;--d:${Math.max(120, Math.min(6000, m.dur))}ms;--e:${/^[\w\s().,%-]+$/.test(first(m.ease)) ? first(m.ease) : 'ease'}"/>`}</svg>`
}
const WEIGHT = { 100: 'Thin', 200: 'Extra light', 300: 'Light', 400: 'Regular', 500: 'Medium', 600: 'Semibold', 700: 'Bold', 800: 'Heavy', 900: 'Black' }
/** A colour as the page wrote it, as six figures, and whether dark words stand on it. */
function hex(c) { const g = document.createElement('canvas').getContext('2d', { willReadFrequently: true }); g.fillStyle = '#fff'; g.fillRect(0, 0, 1, 1); g.fillStyle = c; g.fillRect(0, 0, 1, 1); const [r, v, b] = g.getImageData(0, 0, 1, 1).data; return ['#' + [r, v, b].map(x => x.toString(16).padStart(2, '0')).join('').toUpperCase(), r * .299 + v * .587 + b * .114 > 150] }
/** The name of a part without what a build tool put around it: li.ChapterNav_chapternav-item__x3fQ is li, chapternav-item. */
const plain = el => { const [tag, ...c] = String(el).split(/(?=[.#])/); const w = c.map(x => x.slice(1).replace(/__[\w-]{4,8}$/, '').replace(/^[A-Z]\w*_(?=\w)/, '')).find(x => x && !/^[\w-]*\d{3,}/.test(x)); return w || tag }
const say = s => ({ transform: 'moves', opacity: 'fades', filter: 'filter', 'clip-path': 'is revealed', clipPath: 'is revealed', backgroundPosition: 'background moves', strokeDashoffset: 'is drawn', 'stroke-dashoffset': 'is drawn', all: 'everything' })[s] || s.replace(/[A-Z]/g, c => '-' + c.toLowerCase())
const secs = ms => ms >= 1000 ? +(ms / 1000).toFixed(2) + ' s' : ms + ' ms'
let film = 0
export function apart(t) {
  if (A.id !== t.id && A.step) { A.step = ''; A.d = null }
  const d = A.d
  if (!A.step) return h`<div class="wb-empty ap-0">${icon('apart')}<h3>Take a page apart</h3><small>See how it moves, its colours, its type and what it is built with</small><div class="ap-g"><button data-act="apartall">The whole page</button><button class="go" data-act="aparta">Choose a part</button></div></div>`
  if (A.step === 'aim') return h`<div class="wb-empty ap-0">${icon('apart')}<h3>Press any part of the page</h3><small>Alt and the wheel choose more or less of it</small><div class="ap-g"><button data-act="apartall">The whole page</button></div></div>`
  if (A.step === 'look') return h`<div class="wb-empty"><i class="spin"></i></div>`
  if (!film) film = setInterval(() => { const l = document.querySelectorAll('.ap-f img'); if (!l.length) { clearInterval(film); film = 0; return } const n = (+(l[0].parentNode.dataset.n || 0) + 1) % l.length; l[0].parentNode.dataset.n = n; l.forEach((x, i) => x.style.opacity = i === n ? 1 : 0) }, 130)
  const moves = [...d.moves, ...d.moved.map(m => ({ ...m, what: [m.what], script: true }))], most = Math.max(1, ...moves.map(m => m.dur || 0)), cap = w => w[0].toUpperCase() + w.slice(1)
  const type = d.fonts.slice(0, 5).map(f => /^(.*?)\s+(\d{3})\s+(\S+)$/.exec(f) || [0, f, '', '']), much = [[`${d.size[0]} × ${d.size[1]}`, 'Size'], d.scripts && [d.scripts, d.scripts === 1 ? 'Script' : 'Scripts'], d.files && [d.files, d.files === 1 ? 'File' : 'Files'], d.shaders && [d.shaders, 'Shaders']].filter(Boolean).slice(0, 3)
  const tag = /^[\w-]+/.exec(d.name)?.[0] || '', own = plain(d.name)
  return h`<div class="wb6 ap-1"><header class="ap-n"><h3 class="cut" title="${d.name}">${cap(own)}</h3><p class="cut">${own === tag ? '' : `<${tag}> on `}${new URL(d.url).hostname.replace(/^www\./, '')}</p></header>
    <div class="ap-f" data-own data-k="f${d.name}${d.text.length}">${d.shots.map((s, i) => h`<img src="data:image/jpeg;base64,${s}" alt="" style="opacity:${i ? 0 : 1}">`)}</div>
    <dl class="ap-s">${much.map(([v, l]) => h`<div><dd class="num">${v}</dd><dt>${l}</dt></div>`)}</dl>
    ${d.colors.length ? h`<section data-k="c"><h4>Colours</h4><div class="ap-w">${d.colors.map(c => { const [x, lit] = hex(c); return h`<button data-act="apartcopy" data-v="${x}" style="background:${c};color:${lit ? '#1d1d1f' : '#fff'}" title="Copy ${x}" aria-label="Copy ${x}"><span class="num">${x.slice(1)}</span></button>` })}</div></section>` : ''}
    ${moves.length ? h`<section data-k="m"><h4>Movement</h4><ul class="ap-l ap-m">${(A.all ? moves : moves.slice(0, 4)).map((m, i) => h`<li data-k="${i}" title="${m.kind || 'Moved by a script'} ${m.name || ''} on ${m.el} ${m.ease || ''}"><div><b class="cut">${cap(m.what.slice(0, 3).map(say).join(', '))}</b><span class="cut">${plain(m.el)}${m.n > 1 ? ` and ${m.n - 1} more` : ''}</span></div><small class="num">${m.script ? 'script' : m.by === 'scroll' ? 'scroll' : secs(m.dur)}${m.loops === 'forever' ? ' ∞' : ''}</small>${trail(m, most)}</li>`)}${moves.length > 4 ? h`<li class="ap-o" data-k="o"><button data-act="apartmore">${A.all ? 'Show less' : `Show all ${moves.length}`}</button></li>` : ''}</ul></section>` : ''}
    ${type.length ? h`<section data-k="y"><h4>Type</h4><ul class="ap-l ap-y">${type.map(([, f, w, z]) => h`<li><div><b class="cut" style="font-family:'${f.replace(/['"\\;<>]/g, '')}',var(--font,inherit);font-weight:${w || 400}">${f}</b><span>${WEIGHT[w] || w}</span></div><small class="num">${z.replace('/', ' / ')}</small></li>`)}</ul></section>` : ''}
    ${d.tools.length ? h`<section data-k="t"><h4>Built with</h4><ul class="ap-l">${d.tools.map(x => h`<li data-k="${x.name}"><div><b class="cut">${x.name}</b><span class="cut" title="${x.what}">${x.what}</span></div><small class="num" title="${x.sure === false ? 'Its name is in the scripts' : ''}">${x.version || (x.sure === false ? 'Likely' : '')}</small></li>`)}</ul></section>` : ''}</div>
    <footer class="ap-g"><button data-act="aparta">Another part</button><button class="go" data-act="apartgive">Give to an agent</button></footer>`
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
  apartmore() { A.all = !A.all; changed() },
  async apartall() { A.id = here(); A.step = 'look'; changed(); try { await ask({ how: 'whole' }) } catch (e) { return fail(e) } look() },
  apartcopy: (e, d) => navigator.clipboard.writeText(d.v).then(() => toast('Copied ' + d.v)).catch(() => toast('Your browser did not allow copying', true)),
  async apartgive() {
    const d = A.d, name = (d.title || 'page').replace(/[\\/:*?"<>|]+/g, ' ').trim().slice(0, 40), pic = await strip(d.shots)
    dispatchEvent(new CustomEvent('begin', { detail: `Study how ${d.name} on ${new URL(d.url).hostname} is built and what makes it move (the picture shows the same part over 1.5 seconds). First tell me in a few lines how the animation works and which tools and techniques it needs. Then build our own version of it in this project, with the same quality of movement, and with our own words, pictures and brand.` }))
    await take('newtext', [new File([d.text], name + '.md', { type: 'text/markdown' }), new File([d.page], name + '.html', { type: 'text/html' }), new File([pic], name + '.png', { type: 'image/png' })])
  },
}
