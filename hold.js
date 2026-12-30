// Choices that are hard to undo are held, not clicked. While you hold, points grow over the button from left to right until they close
// into one; let go early and they shrink back the way they came. It is drawn above the button, so the page may redraw underneath.
const LONG = 800, GAP = 5, SPREAD = 54, PAD = 26
let now = null

function lay(b) {
  const r = b.getBoundingClientRect(), k = devicePixelRatio || 1, c = document.createElement('canvas'), s = getComputedStyle(b)
  c.className = 'hld'; c.width = (r.width + 2 * PAD) * k; c.height = (r.height + 2 * PAD) * k
  Object.assign(c.style, { left: r.x - PAD + 'px', top: r.y - PAD + 'px', width: r.width + 2 * PAD + 'px', height: r.height + 2 * PAD + 'px' })
  document.body.append(c)
  const g = c.getContext('2d'), n = document.createRange(), t = [...b.childNodes].find(x => x.nodeType === 3 && x.data.trim())
  g.scale(k, k); g.translate(PAD, PAD); g.font = `${s.fontWeight} ${s.fontSize} ${s.fontFamily}`
  let text = null
  if (t) { n.selectNodeContents(t); const q = n.getBoundingClientRect(), m = g.measureText(t.data); text = [t.data.trim(), q.x - r.x, q.y - r.y + (q.height - m.fontBoundingBoxAscent - m.fontBoundingBoxDescent) / 2 + m.fontBoundingBoxAscent] }
  const round = parseFloat(s.borderRadius) || 0, box = b.closest('.yes2')
  return { c, g, tone: b.classList.contains('danger') ? '#d8433a' : '#ef7420', w: r.width, h: r.height, text, round: box ? [9, 0, 0, 9] : round }
}
function paint({ g, tone, w, h, text, round }, k, after) {
  g.clearRect(-PAD, -PAD, w + 2 * PAD, h + 2 * PAD); g.save(); g.beginPath(); g.roundRect(0, 0, w, h, round); g.clip()
  g.globalAlpha = 1 - Math.max(0, after - .55) / .45; g.fillStyle = tone; g.beginPath()
  const front = k * (w + SPREAD + 4)
  for (let j = 0, y = GAP / 2 - 1; y < h + GAP; y += GAP * .87, j++) for (let x = j % 2 ? GAP / 2 : 0; x < w + GAP; x += GAP) {
    const v = Math.min(1, Math.max(0, (front - x + Math.sin(y * .55 + k * 5) * 6) / SPREAD)), q = v * v * (3 - 2 * v) * 3.3
    if (q > .2) { g.moveTo(x + q, y); g.arc(x, y, q, 0, 6.2832) }
  }
  g.fill()
  if (text) { g.globalCompositeOperation = 'source-atop'; g.fillStyle = '#fff'; g.fillText(...text) }
  g.restore()
  if (after) {            // it is done: the points at its edge fly off
    const e = 1 - (1 - after) ** 3, long = 2 * (w + h), n = Math.round(long / 11)
    g.fillStyle = tone; g.globalAlpha = 1 - after
    for (let i = 0; i < n; i++) {
      const d = i / n * long, [x, y, a, b] = d < w ? [d, 0, 0, -1] : d < w + h ? [w, d - w, 1, 0] : d < 2 * w + h ? [2 * w + h - d, h, 0, 1] : [0, long - d, -1, 0]
      const far = e * (13 + 7 * Math.sin(i * 2.4)); g.beginPath(); g.arc(x + a * far, y + b * far, 1.9 * (1 - after), 0, 6.2832); g.fill()
    }
    g.globalAlpha = 1
  }
}
/** Starts the hold on a button; `act` runs once it has been held long enough. */
export function press(b, act) {
  if (!b || now?.b === b && now.k >= 1) return
  if (now) { now.l.c.remove(); now = null }
  const me = now = { b, act, l: lay(b), k: 0, way: 1, after: 0, t: performance.now() }
  const step = t => {
    if (now !== me) return
    const dt = Math.min(64, t - me.t); me.t = t
    if (me.k < 1) me.k = Math.min(1, me.k + me.way * dt / LONG * (me.way < 0 ? 3 : 1))
    else { if (!me.after) me.b.animate([{ transform: 'none' }, { transform: 'scale(.97)' }, { transform: 'none' }], 220); me.after = Math.min(1, me.after + dt / 420); if (me.after > .5 && me.act) { const go = me.act; me.act = null; go() } }
    if (me.k <= 0 && me.way < 0 || me.after >= 1) { me.l.c.remove(); now = null; return }
    paint(me.l, me.k, me.after); requestAnimationFrame(step)
  }
  requestAnimationFrame(step)
}
/** Let go early and it runs back from where it was. */
export function release() { if (now && now.k < 1) now.way = -1 }
