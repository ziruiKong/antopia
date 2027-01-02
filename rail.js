// The scroll bar of every page: a thin line that lies over the right edge and takes no room from the page. Wheel, keys and touch scroll as ever.
const root = document.documentElement
if (matchMedia('(pointer:fine)').matches) {
  const bar = document.createElement('div'), thumb = document.createElement('i'); bar.className = 'rail'; bar.setAttribute('aria-hidden', 'true'); bar.append(thumb); document.body.append(bar)
  let size = 0, room = 0, grip = null
  const place = () => {
    const all = root.scrollHeight, seen = innerHeight; bar.hidden = all <= seen + 1; if (bar.hidden) return
    size = Math.max(56, seen * seen / all); room = seen - size; thumb.style.height = size + 'px'; thumb.style.translate = `0 ${room * Math.max(0, Math.min(1, scrollY / (all - seen)))}px`
  }
  const to = y => scrollTo({ top: y / room * (root.scrollHeight - innerHeight), behavior: 'instant' })
  addEventListener('scroll', () => { place() }, { passive: true }); addEventListener('resize', place); new ResizeObserver(place).observe(document.body)
  bar.addEventListener('pointerdown', e => { if (e.button) return; e.preventDefault(); const r = thumb.getBoundingClientRect(); grip = e.clientY >= r.top && e.clientY <= r.bottom ? e.clientY - r.top : size / 2; bar.setPointerCapture(e.pointerId); bar.classList.add('held'); to(e.clientY - grip) })
  bar.addEventListener('pointermove', e => { if (grip !== null) to(e.clientY - grip) })
  const drop = () => { grip = null; bar.classList.remove('held') }; bar.addEventListener('pointerup', drop); bar.addEventListener('pointercancel', drop)
  place()
}
