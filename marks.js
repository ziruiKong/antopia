// Notes on a picture: circle a part of a figure or point at it, say what should change, and the agent gets the words, the places and a copy with your marks on it.
// Every state the picture had is kept beside it, so you can see what a change did.
import { TOKEN, get, h, icon, many, post, toast } from './core.js?v=d3e30099f3'
import { S, changed } from './store.js?v=7a4e8536ff'

export const K = { on: '', notes: [], now: null, busy: false, vs: {}, at: {} }
const enc = encodeURIComponent, base = p => p.slice(p.lastIndexOf('/') + 1), key = (t, p) => t.id + '|' + p
const free = (t, p) => !t.old && !p.startsWith('earlier:/') && S.tasks[t.id] && S.www
export const marks = (t, p) => free(t, p) ? h`<button class="tool dsg0" data-act="mark" data-id="${t.id}" data-path="${p}" aria-pressed="${K.on === key(t, p)}" title="Circle a part of the picture and say what should change">${icon('aim')}<span>Mark</span></button>` : ''

function past(t, p, v) {
  const k = key(t, p), had = K.vs[k]
  if (!free(t, p) || had?.v === v) return had?.l || []
  K.vs[k] = { v, l: had?.l || [] }
  get(`versions?id=${enc(t.id)}&path=${enc(p)}`).then(l => { K.vs[k] = { v, l }; if (K.at[k] && !l.some(x => x.v === K.at[k])) K.at[k] = ''; changed() }).catch(() => { })
  return K.vs[k].l
}
const oval = (n, i, k) => h`<g data-k="mk${i}" class="${k ? 'on' : ''}">${n.w ? h`<ellipse cx="${n.x + n.w / 2}" cy="${n.y + n.h / 2}" rx="${n.w / 2}" ry="${n.h / 2}" vector-effect="non-scaling-stroke"/>` : ''}</g>`
const num = (n, i) => h`<button class="mk3 num" data-act="markpick" data-i="${i}" data-k="mn${i}" style="left:${n.x + (n.w || 0)}%;top:${n.y}%" aria-label="Note ${i + 1}">${i + 1}</button>`
/** The picture itself, what is marked on it, and under it the notes and its earlier states. */
export function figure(t, p, c, src) {
  const k = key(t, p), on = K.on === k, l = past(t, p, c.v || t.steps), at = K.at[k] || '', put = at ? `${src}&was=${enc(at)}` : src, open = ['running', 'queued', 'waiting'].includes(t.state)
  const rows = on ? h`<ol class="mk-l" data-k="mkl">${K.notes.map((n, i) => h`<li data-k="n${n.id}"><i class="num">${i + 1}</i><textarea rows="1" id="mk${n.id}" data-in="marksay" data-i="${i}" placeholder="What should change here?" aria-label="Note ${i + 1}" maxlength="1000">${n.say}</textarea><button class="tool" data-act="markdrop" data-i="${i}" aria-label="Take note ${i + 1} away" title="Take it away">${icon('x')}</button></li>`)}
      ${K.notes.length ? h`<li class="mk-e" data-k="end"><button class="btn quiet" data-act="markclear">Clear</button><button class="btn go" data-act="marksend" data-id="${t.id}" data-path="${p}" ${K.busy || !K.notes.some(n => n.say.trim()) ? 'disabled' : ''}>${open ? 'Add to its work' : `Ask ${t.call || 'the agent'} to change it`}</button></li>` : h`<li class="mk-h" data-k="hint">Drag around a part, or press a point</li>`}</ol>` : ''
  const vs = l.length > 1 ? h`<div class="mk-v glide seg" role="tablist" aria-label="Versions" data-k="mkv">${l.map((x, i) => { const last = i === l.length - 1; return h`<button role="tab" data-act="markver" data-key="${k}" data-v="${last ? '' : x.v}" aria-selected="${last ? !at : at === x.v}" title="${x.say || 'As it is now'}" data-k="${x.v}">v${i + 1}</button>` })}</div>` : ''
  return h`<div class="mv1 mk0 ${on ? 'on' : ''}" data-k="v${p}"><div class="mk1" ${on && !at ? h`data-mark="${k}"` : ''}><img src="${put}" alt="${base(p)}" draggable="false">${on && !at ? h`<svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">${K.notes.map((n, i) => oval(n, i, i === K.pick))}${K.now ? oval(K.now, 'now', true) : ''}</svg>${K.notes.map(num)}` : ''}</div>${vs}${rows}</div>`
}
// Drawing: a drag makes an oval around a part, a press a point.
let from
const spot = (el, e) => { const r = el.getBoundingClientRect(), lim = v => Math.max(0, Math.min(100, v)); return [lim((e.clientX - r.left) / r.width * 100), lim((e.clientY - r.top) / r.height * 100)] }
const box = (a, b) => ({ x: Math.min(a[0], b[0]), y: Math.min(a[1], b[1]), w: Math.abs(a[0] - b[0]), h: Math.abs(a[1] - b[1]) })
document.addEventListener('pointerdown', e => {
  const el = e.target.closest?.('[data-mark]')
  if (!el || e.button || e.target.closest('button')) return
  e.preventDefault(); from = { el, id: e.pointerId, a: spot(el, e), x: e.clientX, y: e.clientY }; el.setPointerCapture?.(e.pointerId)
})
document.addEventListener('pointermove', e => { if (!from || e.pointerId !== from.id) return; if (Math.hypot(e.clientX - from.x, e.clientY - from.y) > 5) { K.now = box(from.a, spot(from.el, e)); changed() } })
const end = e => {
  if (!from || e.pointerId !== from.id) return
  const n = e.type === 'pointerup' ? K.now || { x: from.a[0], y: from.a[1], w: 0, h: 0 } : null
  from = K.now = null
  if (n && K.notes.length < 12) { n.id = Date.now().toString(36); n.say = ''; K.pick = K.notes.push(n) - 1; changed(); requestAnimationFrame(() => document.getElementById('mk' + n.id)?.focus()) } else changed()
}
document.addEventListener('pointerup', end); document.addEventListener('pointercancel', end)

/** A copy with the marks on it. The figure itself is never touched. */
async function drawn(img, l) {
  const W = img.naturalWidth || 800, H = img.naturalHeight || 600, k = Math.min(1, 2400 / Math.max(W, H)), c = Object.assign(document.createElement('canvas'), { width: Math.round(W * k), height: Math.round(H * k) }), x = c.getContext('2d'), u = Math.max(c.width, c.height) / 100
  x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(img, 0, 0, c.width, c.height)
  l.forEach((n, i) => {
    const X = n.x / 100 * c.width, Y = n.y / 100 * c.height, w = n.w / 100 * c.width, q = n.h / 100 * c.height
    x.strokeStyle = '#2f7bf6'; x.lineWidth = Math.max(2, u * .4)
    if (n.w) { x.beginPath(); x.ellipse(X + w / 2, Y + q / 2, w / 2, q / 2, 0, 0, 7); x.stroke() }
    x.fillStyle = '#2f7bf6'; x.beginPath(); x.arc(X + w, Y, u * 1.6, 0, 7); x.fill()
    x.fillStyle = '#fff'; x.font = `600 ${u * 2}px sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(i + 1, X + w, Y + u * .1)
  })
  return new Promise((ok, no) => c.toBlob(b => b ? ok(b) : no(Error('The marks could not be drawn')), 'image/png'))
}
const r1 = v => Math.round(v * 10) / 10
export const letter = (p, l, W, H) => `Figure notes on \`${p}\`, marked on the picture. Change only what the notes ask for and keep everything else in the figure as it is. Find what makes the figure, its script or source, and change it there; if nothing makes it, change the picture itself. Make it again under the same name, look at the result, and compare it with the notes before you finish. The attached copy shows where the marks are; they are not part of the figure.\n\n` +
  l.map((n, i) => `${i + 1}. ${n.say.trim().replace(/\n+/g, '\n   ')}\n   where: \`${n.w ? `an oval from ${r1(n.x)}% to ${r1(n.x + n.w)}% across and ${r1(n.y)}% to ${r1(n.y + n.h)}% down` : `the point ${r1(n.x)}% across and ${r1(n.y)}% down`}, in a picture of ${W} x ${H} pixels\``).join('\n\n')
const NOTES = /^Figure notes on `([^`]+)`, marked on the picture\.[^\n]*\n\n/
export function marked(body) {
  const m = NOTES.exec(body); if (!m) return ''
  const l = body.slice(m[0].length).split(/\n\n(?=\d+\. )/).map(x => x.replace(/^\d+\. /, '').split(/\n   where: /)[0].replace(/\n   /g, '\n'))
  return h`<div class="dsn1"><header>${icon('aim')}<b class="cut">${base(m[1])}</b><span class="mute">${many(l.length, 'note')} on the figure</span></header><ol>${l.map((x, i) => h`<li><i class="num">${i + 1}</i><div><p>${x}</p></div></li>`)}</ol></div>`
}
const stop = () => Object.assign(K, { on: '', notes: [], now: null, pick: -1 })
export const MARK = {
  mark(e, d) { const k = d.id + '|' + d.path; if (K.on === k) stop(); else { stop(); K.on = k; K.at[k] = '' } changed() },
  markpick(e, d) { K.pick = +d.i; changed(); document.getElementById('mk' + K.notes[+d.i]?.id)?.focus() },
  markdrop(e, d) { K.notes.splice(+d.i, 1); K.pick = -1; changed() }, markclear() { K.notes = []; changed() },
  markver(e, d) { K.at[d.key] = d.v; changed() },
  async marksend(e, d) {
    const l = K.notes.filter(n => n.say.trim()), img = document.querySelector('.mk1 img'); if (!l.length || !img || K.busy) return
    K.busy = true; changed()
    try {
      const up = await fetch('/api/upload?name=' + enc(base(d.path).replace(/\.\w+$/, '') + '-marked.png'), { method: 'POST', headers: { 'X-Token': TOKEN }, body: await drawn(img, l) }), f = await up.json()
      if (!up.ok) throw Error(f.error)
      await post('send', { task: d.id, text: letter(d.path, l, img.naturalWidth, img.naturalHeight), files: [f.id] }); stop()
    } catch (x) { toast(x.message, true) }
    K.busy = false; changed()
  }
}
export const MARKIN = { marksay: (v, d) => { const n = K.notes[+d.i]; if (n) { const was = !!n.say.trim(); n.say = v; if (was !== !!v.trim()) changed() } } }
document.addEventListener('keydown', e => { if (e.key === 'Escape' && K.on && !e.defaultPrevented) { e.preventDefault(); e.stopImmediatePropagation(); stop(); changed() } }, true)
