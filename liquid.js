// The glass: a lens at the rim of floating controls, and the drop that marks a choice.

// ---- lens
// The edge of thick glass bends what is behind it. A picture stores, for each
// pixel, how far to look sideways; the browser applies it to the live backdrop.
// Only Chromium can do that; elsewhere the glass is plain frosted.
const bends = navigator.userAgentData?.brands.some(b => b.brand === 'Chromium') && !matchMedia('(prefers-reduced-transparency:reduce)').matches
const RIM = 18, PULL = 34
const made = {}, sheet = document.createElement('style')
document.head.append(sheet)

function picture(w, h, r) {
  const c = Object.assign(document.createElement('canvas'), { width: w, height: h })
  const g = c.getContext('2d'), im = g.createImageData(w, h), d = im.data
  for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i += 4) {
    const px = x + .5 - w / 2, py = y + .5 - h / 2
    const qx = Math.abs(px) - (w / 2 - r), qy = Math.abs(py) - (h / 2 - r)
    const out = Math.hypot(Math.max(qx, 0), Math.max(qy, 0))
    const deep = r - out - Math.min(Math.max(qx, qy), 0)      // how far in from the edge
    let nx = 0, ny = 0
    if (out) { nx = Math.max(qx, 0) / out * Math.sign(px); ny = Math.max(qy, 0) / out * Math.sign(py) } else if (qx > qy) nx = Math.sign(px); else ny = Math.sign(py)
    const k = Math.max(0, 1 - deep / RIM) ** 2
    d[i] = 128 - 127 * nx * k; d[i + 1] = 128 - 127 * ny * k; d[i + 2] = 128; d[i + 3] = 255
  }
  g.putImageData(im, 0, 0)
  return c.toDataURL()
}
function lens(el, w, h) {
  const name = el.dataset.lens
  if (!w || made[name]?.size === w + 'x' + h) return
  const size = w + 'x' + h, id = `lens-${name}-${size}`
  const r = Math.min(h / 2, parseFloat(getComputedStyle(el).borderTopLeftRadius) || 0)
  made[name] = { size, id, svg: `<filter id="${id}" x="0" y="0" width="${w}" height="${h}" filterUnits="userSpaceOnUse" primitiveUnits="userSpaceOnUse" color-interpolation-filters="sRGB"><feGaussianBlur in="SourceGraphic" stdDeviation="5" result="b"/><feImage href="${picture(w, h, r)}" x="0" y="0" width="${w}" height="${h}" preserveAspectRatio="none" result="m"/><feDisplacementMap in="b" in2="m" scale="${PULL}" xChannelSelector="R" yChannelSelector="G"/></filter>` }
  document.getElementById('lenses').innerHTML = Object.values(made).map(m => m.svg).join('')
  sheet.textContent = '@media(prefers-reduced-transparency:no-preference){' + Object.entries(made).map(([n, m]) => `[data-lens="${n}"]{backdrop-filter:url(#${m.id}) saturate(1.5)}`).join('') + '}'
}

// ---- drop
// Measuring right after a drawing makes the browser lay out everything at once. It says by itself what has another size.
const watched = new WeakSet(), old = new Set(), sizes = new ResizeObserver(l => {
  for (const { target: e, borderBoxSize: [b] } of l) {
    const g = e.closest('.glide'); if (g) old.add(g)
    if (bends && e.dataset.lens && e.isConnected) lens(e, Math.round(b.inlineSize), Math.round(b.blockSize))
  }
  for (const g of [...old]) g.isConnected ? drop(g) : old.delete(g)
})
/** Put the drop under the chosen item. Its leading edge arrives first, so it stretches on the way. */
function drop(g) {
  const on = g.querySelector(':scope>[aria-current],:scope>[aria-selected=true],:scope>[aria-pressed=true]')
  if (g.liveAt === on && g.liveN === g.childElementCount && !old.has(g)) return         // to measure it lays out the whole page
  g.liveAt = on; g.liveN = g.childElementCount; old.delete(g)
  for (const e of [g, ...g.children]) if (!watched.has(e)) { watched.add(e); sizes.observe(e) }
  const at = on && { l: on.offsetLeft, t: on.offsetTop, r: g.clientWidth - on.offsetLeft - on.offsetWidth, b: g.clientHeight - on.offsetTop - on.offsetHeight }
  const was = g.live, key = JSON.stringify(at)
  if (g.liveKey === key) return
  g.live = at; g.liveKey = key
  if (was !== undefined) g.dataset.liveOn = !on || !was ? 'fade' : at.t !== was.t ? at.t > was.t ? 'down' : 'up' : at.l > was.l ? 'right' : 'left'
  g.style.setProperty('--o', on ? 1 : 0)
  if (on) for (const k in at) g.style.setProperty('--' + k, at[k] + 'px')
}

export function liquid() {
  for (const g of document.querySelectorAll('.glide')) drop(g)
  if (bends) for (const el of document.querySelectorAll('[data-lens]')) if (!watched.has(el)) { watched.add(el); sizes.observe(el) }
}
let soon
addEventListener('resize', () => { clearTimeout(soon); soon = setTimeout(() => { document.querySelectorAll('.glide').forEach(g => old.add(g)); liquid() }, 120) })
document.fonts?.ready.then(liquid)
