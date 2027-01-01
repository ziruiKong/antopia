// A newer version is there: one press fetches it, puts it in place and opens ANTOPIA again (update.py).
import { h, post, toast } from './core.js?v=06a6512a7f'
import { S, changed, taps } from './store.js?v=4742d021c3'

const word = u => u.say === 'Downloading' ? `Getting it, ${Math.round(u.at * 100)}%` : u.say === 'Waiting' ? 'Updates when the agents are done' : u.say === 'Installing' ? 'Opening again' : u.bad ? 'Try the update again' : u.manual ? 'Download' : 'Update'
export const fresh = () => !!(S.update?.new || S.update?.say)
// A flat sign without words: an arrow while it can be pressed, a ring that fills while it comes, a ring that turns while it waits.
const sign = u => u.say ? h`<svg class="${u.say === 'Downloading' ? '' : 'go'}" viewBox="0 0 20 20" aria-hidden="true"><circle class="r0" cx="10" cy="10" r="7.5"/><circle class="r1" cx="10" cy="10" r="7.5" pathLength="100" stroke-dasharray="${u.say === 'Downloading' ? Math.max(3, Math.round(u.at * 100)) : 28} 100"/></svg>`
  : h`<svg viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="10" r="8.5"/><path d="M10 13.800V6.600M6.800 9.600L10 6.400l3.200 3.200"/></svg>`
/** At the right of the first entry of the side menu, and at the top of the page while that menu is away. Nothing while you have the newest. */
export const newer = side => { const u = S.update; if (!fresh()) return ''; const w = u.say ? word(u) : u.bad ? `Try again. ${u.bad}` : `${u.manual ? 'Download' : 'Update to'} ${u.new}`; return h`<button type="button" class="upd1 ${side ? 'upd2' : ''}" data-act="updatenow" data-k="upd" ${u.say ? 'disabled' : ''} aria-label="${w}" title="${u.note || w}">${sign(u)}</button>` }
/** [what it says, the button] for Settings. Nothing for a copy that did not come from the installer. */
export const versionRow = () => { const u = S.update; return u && [u.bad || (u.new ? `You have ${u.version}. ${u.new} is here, ${Math.max(1, Math.round((u.size || 0) / 1e6))} MB.${u.note ? ' ' + u.note : ''}` : `${u.version}. You have the newest.`), u.new || u.say ? h`<button type="button" class="btn" data-act="updatenow" ${u.say ? 'disabled' : ''}>${word(u)}</button>` : h`<button type="button" class="btn" data-act="updatelook">Look again</button>`] }
taps.add(m => { if (m.type === 'update') { const was = S.update?.version; S.update = m.update; changed(); if (was && m.update && m.update.version !== was) updated() } })
export const UPDATE = {
  updatenow: () => post('update', { do: 'start' }).catch(x => toast(x.message, true)),
  updatelook: async () => { try { const r = await post('update', { do: 'look' }); toast(r.new ? `${r.new} is here` : 'You have the newest') } catch (x) { toast(x.message, true) } },
}
/** Said once, after it opened again. */
export function updated() { const v = S.update?.version; if (!v) return; if (localStorage.version && localStorage.version !== v) toast(`Updated to ${v}`); localStorage.version = v }
