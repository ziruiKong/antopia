// The browser's own developer tools, under or beside a page of the built-in browser. inside.py gives them out.
import { h, post, toast } from './core.js?v=06a6512a7f'
import { changed } from './store.js?v=4742d021c3'

export const HERE = ['localhost', '127.0.0.1'].includes(location.hostname)
export const D = { on: new Map(), right: localStorage.devdock === 'right' }
const size = () => { const r = document.documentElement.style; r.setProperty('--dvh', (localStorage.devh || 46) + '%'); r.setProperty('--dvw', (localStorage.devw || 46) + '%') }
size()
export async function toggle(id) {
  if (!HERE || !id) return
  if (D.on.delete(id)) return changed()
  D.on.set(id, ''); changed()
  try { const r = await post('www', { do: 'dev', id }); if (D.on.has(id)) D.on.set(id, r.url + (localStorage.devseen ? '' : '&panel=console')); localStorage.devseen = 1 } catch (e) { D.on.delete(id); toast(e.message, true) }
  changed()
}
export const inside = t => h`<section class="dv0" data-k="dev" aria-label="Developer tools"><div class="dvg" data-devgrip></div>${D.on.get(t.id) ? h`<iframe data-own data-k="dv${t.id}" src="${D.on.get(t.id)}" title="Developer tools"></iframe>` : h`<div class="dvwait"><i class="spin"></i></div>`}</section>`
export const INSIDE = {
  webdev: () => toggle(location.hash.split('/')[2]),
  webdock() { D.right = !D.right; localStorage.devdock = D.right ? 'right' : ''; changed() },
}
document.addEventListener('keydown', e => { if (e.key === 'F12' && location.hash.startsWith('#/web/')) { e.preventDefault(); e.stopPropagation(); toggle(location.hash.split('/')[2]) } }, true)
document.addEventListener('pointerdown', e => {
  const g = e.target.closest?.('[data-devgrip]'); if (!g) return
  e.preventDefault(); g.setPointerCapture(e.pointerId); g.classList.add('on')
  const box = g.closest('.wb3').getBoundingClientRect(), f = g.parentElement.querySelector('iframe'); if (f) f.style.pointerEvents = 'none'
  g.onpointermove = e => { const p = D.right ? (box.right - e.clientX) / box.width : (box.bottom - e.clientY) / box.height; localStorage[D.right ? 'devw' : 'devh'] = Math.round(Math.min(.85, Math.max(.15, p)) * 1000) / 10; size() }
  g.onpointerup = g.onpointercancel = () => { g.onpointermove = null; g.classList.remove('on'); if (f) f.style.pointerEvents = '' }
})
