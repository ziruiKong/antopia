// The tray that shows a merge.
const INK = '#35312a', PALE = '#c8bfb0', RED = '#e0142d', calm = matchMedia('(prefers-reduced-motion:reduce)').matches

/** The project is a square of points with two gaps. The parts that fill them wait outside, in red, until you say so. */
export function tray(cv, button, state) {
  const c = cv.getContext('2d'), N = 15; let w = 0, h = 0, l = [], want = 0, raf = 0, on = false, last = 0
  const gap = (i, j) => i > 8 && i < 13 && j > 1 && j < 6 ? 1 : i > 1 && i < 6 && j > 8 && j < 13 ? 2 : 0
  const size = () => {
    const d = Math.min(2, devicePixelRatio || 1); w = cv.clientWidth; h = cv.clientHeight; cv.width = w * d; cv.height = h * d; c.setTransform(d, 0, 0, d, 0, 0)
    const p = Math.min(h / (N + 2), w / (N + 13)), ox = w / 2 - (N - 1) * p / 2, oy = h / 2 - (N - 1) * p / 2, old = l
    l = []; for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const g = gap(i, j), x = ox + i * p, y = oy + j * p, far = g === 1 ? [x + p * 7.2, y + p * 1.4] : g === 2 ? [x - p * 7.2, y - p * 1.4] : [x, y]; l.push({ x, y, far, g, r: p * .33, k: old[l.length]?.k ?? want, wait: ((i * 7 + j * 3) % 11) / 11 * .35 }) }
    draw(0, 0)
  }
  let since = 9
  function draw(dt, t) {
    since += dt; c.clearRect(0, 0, w, h)
    for (const d of l) {
      if (d.g && since > d.wait) d.k += (want - d.k) * Math.min(1, dt * 6)
      const k = d.k, arc = Math.sin(k * Math.PI) * 26 * (d.g === 1 ? -1 : 1), bob = d.g ? (1 - k) * Math.sin(t * 1.6 + d.g * 2) * 4 : 0
      c.fillStyle = d.g && k < .96 ? RED : INK; c.beginPath(); c.arc(d.g ? d.far[0] + (d.x - d.far[0]) * k : d.x, (d.g ? d.far[1] + (d.y - d.far[1]) * k : d.y) + arc + bob, d.r * (1 + .1 * Math.sin(t * 2 - (d.x + d.y) * .02)), 0, 7); c.fill()
      if (d.g && k < .5) { c.fillStyle = PALE; c.beginPath(); c.arc(d.x, d.y, 1.1, 0, 7); c.fill() }
    }
  }
  const tick = now => { raf = 0; if (!on) return; const dt = Math.min(.05, (now - (last || now)) / 1000); last = now; draw(dt, now / 1000); raf = requestAnimationFrame(tick) }
  button.onclick = () => { want = want ? 0 : 1; since = 0; button.textContent = want ? 'Undo' : 'Merge'; button.setAttribute('aria-pressed', !!want); state.textContent = want ? 'Both are in your project' : '2 parts are waiting'; if (calm) { l.forEach(d => { d.k = want }); draw(0, 0) } }
  new ResizeObserver(size).observe(cv)
  if (!calm) new IntersectionObserver(([e]) => { on = e.isIntersecting; last = 0; if (on && !raf) raf = requestAnimationFrame(tick) }).observe(cv)
}
