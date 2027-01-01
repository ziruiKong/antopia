// Signing in with Google: its page opens in your browser, and this waits for the answer.
import { get, h, icon, post, raw } from './core.js?v=06a6512a7f'

export const GG = { known: false, own: false, make: '', at: '', url: '', err: '' }      // at: '' | wait | ok
export const G = raw('<svg class="i gmark" viewBox="0 0 48 48" aria-hidden="true"><path d="M43.600 20.500H24v7.900h11.200c-1.100 5.100-5.400 8.100-11.200 8.100a12.500 12.500 0 0 1 0-25c3 0 5.700 1.100 7.800 2.800l5.900-5.900A20.900 20.900 0 1 0 24 44.900c10.500 0 20-7.600 20-20.900 0-1.200-.200-2.400-.400-3.500z"/></svg>')
let ask = 0, run = 0
export const look = () => get('google').then(d => Object.assign(GG, { known: d.known, own: d.own, make: d.make }), () => GG)
/** Asks for the page and opens it; `on` is told whenever something changes. */
export async function begin(on) {
  const mine = ++run
  clearTimeout(ask); Object.assign(GG, { at: 'wait', url: '', err: '' }); on()
  try { GG.url = (await post('google', { do: 'start' })).url } catch (e) { if (mine === run) { Object.assign(GG, { at: '', err: e.message }); on() } return }
  if (mine !== run) return
  on(); Object.assign(document.createElement('a'), { href: GG.url, target: '_blank', rel: 'noopener noreferrer' }).click()
  const wait = async () => {
    const s = await get('google').catch(() => null)
    if (mine !== run) return
    if (s?.state === 'ok') { Object.assign(GG, { at: 'ok', url: '' }); return on() }
    if (s && !['wait', 'swap'].includes(s.state)) { Object.assign(GG, { at: '', url: '', err: s.why || 'This sign-in is over' }); return on() }
    ask = setTimeout(wait, 700)
  }
  ask = setTimeout(wait, 1000)
}
export function end() { run++; clearTimeout(ask); if (GG.at === 'wait') post('google', { do: 'stop' }).catch(() => {}); Object.assign(GG, { at: '', url: '', err: '' }) }
/** The file with which Google knows this app, read here and kept on this computer. */
export async function file(f, on) { GG.err = ''; try { if (f.size > 20000) throw new Error('This is not the file that Google gives for a desktop app'); Object.assign(GG, await post('google', { do: 'file', text: await f.text() })) } catch (e) { GG.err = e.message } on() }
/** What the maker of the app does once. */
export const steps = () => h`<ol class="ggs"><li>Open Google Cloud and make a project</li><li>Create a client of the type Desktop app</li><li>Download its file and choose it here</li></ol>
  <div class="ggb"><a class="btn" href="${GG.make}" target="_blank" rel="noopener noreferrer">Open Google Cloud${icon('out')}</a><label class="btn go">Choose the file<input type="file" class="sr" data-gg accept=".json,application/json"></label></div>`
