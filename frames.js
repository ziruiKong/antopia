// A window on the front page is a frame that runs the real interface (tour.html). It is laid out at the size it was
// designed for and scaled to the room there is, starts when you come near it, and stands still while it is out of sight.
const PAGE = './tour.html'
export function frames(l) {
  for (const w of l) {
    const [W, H] = w.dataset.size.split('/').map(Number), f = document.createElement('iframe')
    f.title = w.dataset.title
    const fit = () => {
      const room = w.clientWidth, wide = room < 560 ? 760 : W, high = room < 560 ? 900 : H
      w.style.setProperty('--w', wide); w.style.setProperty('--h', high)
      Object.assign(f.style, { width: wide + 'px', height: high + 'px', transform: `scale(${room / wide})` })
    }
    fit(); new ResizeObserver(fit).observe(w)
    const say = seen => f.contentWindow?.postMessage({ seen }, '*')
    let seen = false
    addEventListener('message', e => { if (e.source !== f.contentWindow) return; if (e.data?.tour) { w.classList.add('on'); say(seen) } if (typeof e.data?.wheel === 'number') scrollBy({ top: e.data.wheel, behavior: 'instant' }) })
    new IntersectionObserver(([e]) => { seen = e.isIntersecting; say(seen) }).observe(w)
    const near = new IntersectionObserver(([e]) => { if (!e.isIntersecting) return; near.disconnect(); open(f, w.dataset.tour); w.append(f) }, { rootMargin: '900px 0px' })
    near.observe(w)
  }
}
function open(f, q) { if (globalThis.TOURPAGE) f.src = URL.createObjectURL(new Blob([globalThis.TOURPAGE(q)], { type: 'text/html' })); else f.src = PAGE + '?' + q }
