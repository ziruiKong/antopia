// The bar of every page.
/** The bar leaves as the page goes down and comes back as soon as it goes up a little, or when a key reaches it. */
export function slip() {
  const nav = document.querySelector('.nav'), menu = nav.querySelector('.has>button'); let last = scrollY, way = 0
  addEventListener('scroll', () => { const y = Math.max(0, scrollY), d = y - last; last = y; if (d && d * way < 0) way = 0; way += d; if (y < 40 || way < -24) nav.classList.remove('away'); else if (way > 12 && menu.getAttribute('aria-expanded') !== 'true' && !nav.matches(':has(:focus-visible)')) nav.classList.add('away') }, { passive: true })
  nav.addEventListener('focusin', () => nav.classList.remove('away'))
}
