// What lies below the first screen comes up as the page reaches it: words line by line, cards one after another. Each thing does so once.
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches, EASE = 'cubic-bezier(.16,1,.3,1)', RISE = 60, LONG = 1150, STEP = 75
const rise = (e, wait) => e.animate([{ opacity: 0, transform: `translateY(${RISE}px)` }, { opacity: 1, transform: 'none' }], { duration: LONG, delay: wait, easing: EASE, fill: 'backwards' })

/** Every word gets a box of its own for as long as the lines come up; then the text is as it was. */
function lines(e, wait) {
  const walk = document.createTreeWalker(e, NodeFilter.SHOW_TEXT), texts = [], words = []; while (walk.nextNode()) if (walk.currentNode.data.trim()) texts.push(walk.currentNode)
  const held = texts.map(t => { const f = document.createElement('span'); for (const part of t.data.split(/(\s+)/)) { if (!part) continue; if (/^\s/.test(part)) { f.append(part); continue } const w = document.createElement('span'); w.style.display = 'inline-block'; w.textContent = part; f.append(w); words.push(w) } t.replaceWith(f); return [f, t] })
  let top = null, n = -1, last = null; const at = words.map(w => w.offsetTop)
  words.forEach((w, i) => { if (top === null || Math.abs(at[i] - top) > 4) { top = at[i]; n++ } last = rise(w, wait + n * STEP) })
  const back = () => held.forEach(([f, t]) => f.replaceWith(t)); if (last) last.finished.then(back, back); else back()
  return n + 1
}

/** each: [what, 'lines' or 'block']. Things that come into sight together follow one another. */
export function reveal(each) {
  if (calm || !('IntersectionObserver' in window)) return
  const kind = new Map(); for (const [q, k] of each) for (const e of document.querySelectorAll(q)) { kind.set(e, k); e.classList.add('wait') }
  const show = e => { e.classList.remove('wait'); eye.unobserve(e) }
  const eye = new IntersectionObserver(all => {
    let wait = 0
    for (const s of all) {
      if (!s.isIntersecting) { if (s.boundingClientRect.bottom < 0) show(s.target); continue }        // passed by in a jump: simply there
      const e = s.target; show(e); if (kind.get(e) === 'lines') wait += lines(e, wait) * STEP; else { rise(e, wait); wait += STEP * 1.6 }
    }
  }, { rootMargin: '0px 0px -9% 0px' })
  for (const e of kind.keys()) eye.observe(e)
  // whoever comes by key finds the thing there
  addEventListener('focusin', ev => { const e = ev.target.closest('.wait'); if (e) show(e) })
}

/** Every line comes in as wide as its column and draws together while it rises from the foot of the screen; the scroll itself does it. */
export function gather(q) {
  if (calm) return
  const all = [...document.querySelectorAll(q)].map(e => {
    const walk = document.createTreeWalker(e, NodeFilter.SHOW_TEXT), texts = [], words = []; while (walk.nextNode()) if (walk.currentNode.data.trim()) texts.push(walk.currentNode)
    for (const t of texts) { const f = document.createDocumentFragment(); for (const part of t.data.split(/(\s+)/)) { if (!part) continue; if (/^\s/.test(part)) { f.append(' '); continue } const w = document.createElement('span'); w.className = 'gw'; w.textContent = part; f.append(w); words.push(w) } t.replaceWith(f) }
    return { e, words, lines: [] }
  })
  let on = 0
  const measure = () => { for (const o of all) { o.lines = []; const mid = getComputedStyle(o.e).textAlign === 'center', wide = mid ? o.e.parentElement.clientWidth * .82 : o.e.clientWidth; let l = null
    for (const w of o.words) { const y = w.offsetTop, x = w.offsetLeft; if (!l || Math.abs(y - l.y) > 5) o.lines.push(l = { y, h: w.offsetHeight, w: [], a: x, b: x }); l.w.push(w); l.b = x + w.offsetWidth }
    const left = o.words[0]?.offsetLeft || 0; for (const l of o.lines) { const room = Math.max(0, mid ? wide - (l.b - l.a) : wide - (l.b - left)), n = l.w.length - 1; l.give = l.w.map((_, i) => n ? room * (i / n - (mid ? .5 : 0)) : 0); l.was = -1 } } put() }
  const put = () => { on = 0; const h = innerHeight; for (const o of all) { const r = o.e.getBoundingClientRect(); if (r.top > h * 1.6 || r.bottom < -h * .5) continue; const y0 = o.lines[0]?.y || 0
    for (const l of o.lines) { const p = Math.max(0, Math.min(1, (.96 - (r.top + l.y - y0) / h) / .26)), k = (1 - p) ** 4; if (k === l.was) continue; l.was = k; l.w.forEach((w, i) => { w.style.transform = k > .0004 ? `translateX(${(l.give[i] * k).toFixed(2)}px)` : '' }) } } }
  const ask = () => { on ||= requestAnimationFrame(put) }
  addEventListener('scroll', ask, { passive: true }); addEventListener('resize', () => requestAnimationFrame(measure)); document.fonts.ready.then(measure); measure()
}

/** What stands in a frame runs a little ahead of the frame. */
export function drift(frames) {
  if (calm) return
  let on = 0
  const put = () => { on = 0; const h = innerHeight; for (const e of document.querySelectorAll(frames)) { const r = e.getBoundingClientRect(); if (r.top > h * 1.2 || r.bottom < -h * .2) continue; e.style.setProperty('--drift', ((r.top + r.height / 2) / h * 2 - 1).toFixed(4)) } }
  const ask = () => { on ||= requestAnimationFrame(put) }
  addEventListener('scroll', ask, { passive: true }); addEventListener('resize', ask); put()
}
