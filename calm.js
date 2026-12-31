// Animations switched off in Settings: every part of the page is told what it hears when Windows itself is set to less motion.
if (localStorage.calm === '1') {
  const ask = window.matchMedia.bind(window)
  window.matchMedia = q => /prefers-reduced-motion:\s*reduce/.test(q) ? { matches: true, media: q, addEventListener() { }, removeEventListener() { }, addListener() { }, removeListener() { } } : ask(q)
  document.documentElement.classList.add('calm')
}
/** Enter sends, or Ctrl and Enter if you chose that. */
export const sends = e => localStorage.sendkey === 'ctrl' ? e.ctrlKey || e.metaKey : !e.shiftKey
