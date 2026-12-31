// A newer version is there: one press fetches it, puts it in place and opens ANTOPIA again (update.py).
import { h, icon, post, toast } from './core.js?v=efb9eed693'
import { S, changed, taps } from './store.js?v=efb9eed693'

const word = u => u.say === 'Downloading' ? `Getting it, ${Math.round(u.at * 100)}%` : u.say === 'Waiting' ? 'Updates when the agents are done' : u.say === 'Installing' ? 'Opening again' : u.bad ? 'Try the update again' : 'Update'
/** The button at the top of every page. Nothing while you have the newest. */
export const newer = () => { const u = S.update; return u?.new || u?.say ? h`<button type="button" class="upd1" data-act="updatenow" data-k="upd" ${u.say ? 'disabled' : ''} title="${u.bad || `${u.new} is here, you have ${u.version}. Your work and settings stay as they are.`}">${u.say ? h`<i class="spin"></i>` : icon('dl1')}${word(u)}</button>` : '' }
/** [what it says, the button] for Settings. Nothing for a copy that did not come from the installer. */
export const versionRow = () => { const u = S.update; return u && [u.bad || (u.new ? `You have ${u.version}. ${u.new} is here, ${Math.max(1, Math.round((u.size || 0) / 1e6))} MB.` : `${u.version}. You have the newest.`), u.new || u.say ? newer() : h`<button type="button" class="btn" data-act="updatelook">Look again</button>`] }
taps.add(m => { if (m.type === 'update') { S.update = m.update; changed() } })
export const UPDATE = {
  updatenow: () => post('update', { do: 'start' }).catch(x => toast(x.message, true)),
  updatelook: async () => { try { const r = await post('update', { do: 'look' }); toast(r.new ? `${r.new} is here` : 'You have the newest') } catch (x) { toast(x.message, true) } },
}
/** Said once, after it opened again. */
export function updated() { const v = S.update?.version; if (!v) return; if (localStorage.version && localStorage.version !== v) toast(`Updated to ${v}`); localStorage.version = v }
