// A whole website as notes: one address, and its pages are read one after the other into a folder of their own, tables beside them.
import { h, icon, toast, post } from './core.js?v=06a6512a7f'
import { S, changed, taps } from './store.js?v=4742d021c3'

export const GA = { on: false, url: '', most: 50, jobs: [], open: () => {} }
const $ = id => document.getElementById(id), many = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`
taps.add(m => {
  if (m.type !== 'gather') return
  for (const j of m.jobs) {
    const was = GA.jobs.find(x => x.id === j.id)
    if (was?.state !== 'on' || j.state === 'on') continue
    if (j.state === 'done') toast(`${many(j.got, 'page')} of ${j.site} kept`, false, ['Open', () => GA.open(j.p)]); else toast(j.why, true)
    post('gather', { do: 'away', id: j.id }).catch(() => {})
  }
  GA.jobs = m.jobs; changed()
})
/** The address to collect from, and how far each site is. */
export const gathering = () => h`${GA.on ? h`<div class="br-g ga-f" data-k="gaf"><input type="text" id="gaurl" data-in="gaurl" value="${GA.url}" placeholder="Web address" aria-label="Address of the website" spellcheck="false" autocomplete="off"><label class="wb-sz"><select data-gamost aria-label="How many pages">${[20, 50, 200, 500].map(n => h`<option value="${n}" ${n === GA.most ? 'selected' : ''}>${n} pages</option>`)}</select>${icon('down')}</label><button class="tool" data-act="gago" aria-label="Collect" title="Collect">${icon('right')}</button></div>` : ''}
  ${GA.jobs.filter(j => j.state === 'on').map(j => h`<div class="br-g" role="status" data-k="${j.id}" style="--p:${Math.min(1, j.got / Math.max(1, Math.min(j.most, j.got + j.left)))}"><span class="cut"><b>${j.got} of ${Math.min(j.most, j.got + j.left)}</b> ${j.now || j.site}</span><button type="button" class="tool" data-act="gastop" data-id="${j.id}" aria-label="Stop" title="Stop">${icon('x')}</button></div>`)}`
export async function collect(url, most = GA.most) {
  try { await post('gather', { do: 'start', url, most }); GA.on = false; GA.url = ''; changed(); return true } catch (e) { toast(e.message, true) }
}
export const GAACT = {
  gather() { GA.on = !GA.on; changed(); setTimeout(() => $('gaurl')?.focus(), 40) },
  gago() { GA.most = +document.querySelector('[data-gamost]')?.value || 50; if (GA.url.trim()) collect(GA.url.trim()); else $('gaurl')?.focus() },
  gastop: (e, d) => post('gather', { do: 'stop', id: d.id }).catch(() => {}),
}
export const GAIN = { gaurl: v => { GA.url = v } }
addEventListener('keydown', e => { if (e.target.id === 'gaurl' && !e.isComposing) { if (e.key === 'Enter') { e.preventDefault(); GAACT.gago() } else if (e.key === 'Escape') { GA.on = false; changed() } } })
