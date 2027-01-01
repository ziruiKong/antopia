import { post } from './core.js?v=d3e30099f3'
import { S } from './store.js?v=7a4e8536ff'

export const typed = () => new Promise(done => {
  const box = Object.assign(document.createElement('dialog'), { className: 'lxd', ariaLabel: 'Folder' })
  const form = Object.assign(document.createElement('form'), { method: 'dialog' })
  const field = Object.assign(document.createElement('input'), { type: 'text', placeholder: '/home/you/project', ariaLabel: 'Folder path', spellcheck: false, autocomplete: 'off' })
  form.append(field, Object.assign(document.createElement('button'), { className: 'btn go', textContent: 'Open' })); box.append(form); document.body.append(box)
  form.addEventListener('submit', () => { box.returnValue = 'yes' })
  box.addEventListener('close', () => { box.remove(); done(box.returnValue === 'yes' ? field.value.trim() : '') })
  box.addEventListener('click', e => { if (e.target === box) box.close('') })
  box.showModal(); field.focus()
})
/** When the desktop has no folder picker, its path is typed in the page. */
export async function linuxFolder(action) {
  if (S.linux?.folder !== false) return post(action)
  const path = await typed()
  return path ? post(action, { path }) : { ok: false, why: 'cancelled' }
}
