import { WORD } from './word.js?v=1fc1f17d13'
import './noants.js?v=1fc1f17d13'
const all = s => [...document.querySelectorAll(s)]
/** The bar of every page. */
export function bar() {
  for (const e of all('[data-word]')) e.innerHTML = `<svg class="word1" viewBox="0 0 565.4 100" role="img" aria-label="ANTOPIA">${WORD}</svg>`
  const head = document.querySelector('.nav'), chips = all('.has>button'), shut = b => chips.forEach(x => { if (x !== b) { x.setAttribute('aria-expanded', false); x.nextElementSibling.classList.remove('on') } })
  for (const b of chips) b.onclick = () => { const on = b.getAttribute('aria-expanded') !== 'true'; shut(b); b.setAttribute('aria-expanded', on); b.nextElementSibling.classList.toggle('on', on) }
  document.addEventListener('pointerdown', e => { if (!e.target.closest('.has')) shut() }); addEventListener('blur', () => shut())
  head.addEventListener('keydown', e => { if (e.key !== 'Escape') return; const b = chips.find(b => b.getAttribute('aria-expanded') === 'true'); shut(); b?.focus() })
  head.addEventListener('focusout', e => { if (e.relatedTarget && !e.relatedTarget.closest('.has')) shut() })
  for (const a of all('.menu a')) a.addEventListener('click', () => shut())
  const stuck = () => head.classList.toggle('stuck', scrollY > 30); addEventListener('scroll', stuck, { passive: true }); stuck()
}
