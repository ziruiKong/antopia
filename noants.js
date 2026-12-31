// A page without ants, for people who would rather not see insects. One button on every page; the choice stays in this browser.
// A line in the head of each page sets the class before anything is drawn.
const root = document.documentElement
export const off = () => root.classList.contains('noants')
const words = () => { for (const b of document.querySelectorAll('[data-ants]')) b.textContent = off() ? 'Show ants' : 'Hide ants' }
for (const b of document.querySelectorAll('[data-ants]')) b.addEventListener('click', () => {
  root.classList.toggle('noants'); try { off() ? localStorage.noants = '1' : localStorage.removeItem('noants') } catch {}
  words(); dispatchEvent(new Event('ants'))
})
words()
