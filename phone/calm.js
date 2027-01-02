// Animations switched off in Settings: every part of the page is told what it hears when Windows itself is set to less motion.
if (localStorage.calm === '1') {
  const ask = window.matchMedia.bind(window)
  window.matchMedia = q => /prefers-reduced-motion:\s*reduce/.test(q) ? { matches: true, media: q, addEventListener() { }, removeEventListener() { }, addListener() { }, removeListener() { } } : ask(q)
  document.documentElement.classList.add('calm')
}
/** Enter sends, or Ctrl and Enter if you chose that. */
export const sends = e => localStorage.sendkey === 'ctrl' ? e.ctrlKey || e.metaKey : !e.shiftKey

/** You are in the middle of a word in pinyin: pictures hold still, every moment belongs to the keys. */
export const hold = { on: false }
/** Pictures that only decorate stand still while you work in another window, and for a while when the computer can't keep up. */
let front = document.hasFocus(), until = 0, long = 0, was = 0
const mark = () => document.documentElement.toggleAttribute('data-rest', resting())
export const resting = () => document.hidden || !front || performance.now() < until
/** Told of every frame a picture draws: twenty late ones in a row mean that something else needs the computer more. */
export function paced(now) {
  const d = now - was; was = now
  long = d > 55 && d < 1000 ? long + 1 : Math.max(0, long - 2)
  if (long > 20) { long = 0; until = now + 20000; mark(); setTimeout(mark, 20050) }
}
addEventListener('focus', () => { front = true; mark() }); addEventListener('blur', () => { front = false; mark() }); document.addEventListener('visibilitychange', mark); mark()
