// The preview of a page: a real window onto it. It scrolls inside, has the width of a computer or a phone, is swapped
// without a flash when the agent changes it, and says what went wrong in it.
import { h, icon, post, toast } from './core.js?v=6fda234961'
import { K1 } from './deck.js?v=4f8608db3c'
import { S, changed } from './store.js?v=c024a580d3'

export const PV = { mode: {}, shown: {}, at: {}, bump: {}, err: {}, off: {} }
const MODES = [['auto', 'panel1', 'As wide as this panel'], ['desk', 'screen1', 'On a computer'], ['phone', 'phone1', 'On a phone']]
const modeOf = key => PV.mode[key] || 'auto'
const calm = s => String(s ?? '').replace(/[\u0000-\u001f`]+/g, ' ').replace(/\s+/g, ' ').trim()

/** Its tools: how wide, in one button that goes round, and once more from the start. A page drawn for one size has no other width. */
export const sizes = (key, wide) => {
  const i = MODES.findIndex(m => m[0] === modeOf(key)), [, ic, w] = MODES[i], n = MODES[(i + 1) % 3]
  return h`${wide ? '' : h`<button class="tool" data-act="pvmode" data-id="${key}" data-v="${n[0]}" aria-label="Width: ${w}" title="${w}. Press for: ${n[2].toLowerCase()}">${icon(ic)}</button>`}<button class="tool" data-act="pvagain" data-id="${key}" aria-label="Load it again" title="Load it again">${icon('again1')}</button>`
}

export function page2(url, key, wide, shut, t) {
  url += PV.bump[key] ? '&r=' + PV.bump[key] : ''
  const had = PV.shown[key], l = had && had !== url ? [had, url] : [url], z = K1.size[key], m = wide ? 'fixed' : modeOf(key), W = m === 'desk' ? 1280 : m === 'phone' ? 390 : z?.fixed ? z.w : 0
  const err = PV.err[key], off = [...PV.off[key] || []], can = t && !t.old && S.tasks[t.id]
  return h`<div class="pv0 ${m} ${W ? 'has' : ''} ${K1.full[key] ? 'real' : ''}" data-k="pv${key}" style="${wide ? `--W:${wide[0]};--H:${Math.max(wide[1], z?.h || 0)}` : W ? `--W:${W}` : ''}"><div class="pv1">${l.map(u => h`<iframe ${shut} src="${u}" data-page="${key}" data-url="${u}" data-k="${u}" class="${had && u !== had ? 'next' : ''}" ${had && u !== had ? 'tabindex="-1"' : 'data-live'} aria-label="Preview"></iframe>`)}${had ? '' : h`<i class="pv2" data-k="wait"></i>`}</div>
    ${err || off.length ? h`<footer class="pv3" data-k="say">${err ? h`${icon('warn')}<span class="cut" title="${err}"><b>Error on this page</b> <span class="mute">${err}</span></span>${can ? h`<button class="btn push" data-act="pvfix" data-id="${t.id}" data-key="${key}">Fix it</button>` : ''}` : h`${icon('globe')}<span class="cut mute" title="${off.join('\n')}">Not loaded in the preview: ${off.slice(0, 2).join(', ')}${off.length > 2 ? ` and ${off.length - 2} more` : ''}</span>`}</footer>` : ''}</div>`
}

let told = 0
/** A phone shows no scrollbar, a computer a thin one. */
const bars = f => f.contentWindow?.postMessage({ pageBar: modeOf(f.dataset.page) === 'phone' ? 'none' : 'thin' }, '*')
addEventListener('message', e => {
  const d = e.data
  if (!d || typeof d !== 'object' || !('pageNew' in d || 'pageAt' in d || 'pageErr' in d || 'pageOff' in d || 'pageGo' in d || 'pickReady' in d)) return
  const f = [...document.querySelectorAll('.pv0 iframe[data-url]')].find(f => f.contentWindow === e.source)
  if (!f) return
  const key = f.dataset.page, url = f.dataset.url
  if (d.pageNew) { const had = PV.err[key] || PV.off[key]?.size; delete PV.err[key]; PV.off[key] = new Set(); if (had) changed() }
  else if (d.pickReady) {
    bars(f)
    if (PV.at[key]) f.contentWindow.postMessage({ pageTo: PV.at[key] }, '*')
    // The new one takes the old one's place once it has drawn itself.
    setTimeout(() => { if (f.isConnected && PV.shown[key] !== url) { PV.shown[key] = url; changed(); setTimeout(() => dispatchEvent(new CustomEvent('pageswap', { detail: key }))) } }, PV.shown[key] ? 260 : 0)
  } else if (Array.isArray(d.pageAt)) { if ('live' in f.dataset && d.pageAt.every(Number.isFinite)) PV.at[key] = d.pageAt.slice(0, 2) }
  else if (d.pageErr) { if (!PV.err[key]) { PV.err[key] = calm(d.pageErr).slice(0, 300); changed() } }
  else if (d.pageOff) { const s = PV.off[key] ||= new Set(), x = calm(d.pageOff).slice(0, 80); if (x && s.size < 20 && !s.has(x)) { s.add(x); changed() } }
  else if (typeof d.pageGo === 'string' && Date.now() - told > 700) {
    told = Date.now()
    const to = d.pageGo.slice(0, 2000)
    if (/^https?:\/\//i.test(to)) { let host; try { host = new URL(to).hostname } catch { return } return toast(`This link leads to ${host}`, false, ['Open', () => open(to, '_blank', 'noopener,noreferrer')]) }
    dispatchEvent(new CustomEvent('pagego', { detail: { key, to } }))
  }
})
export const PVACT = {
  pvmode(e, d) { PV.mode[d.id] = d.v; changed(); for (const f of document.querySelectorAll('.pv0 iframe[data-url]')) bars(f) },
  pvagain(e, d) { PV.bump[d.id] = (PV.bump[d.id] || 0) + 1; delete PV.at[d.id]; changed() },
  async pvfix(e, d) {
    const err = PV.err[d.key], path = d.key.slice(d.id.length)
    if (!err) return
    delete PV.err[d.key]; changed()
    try { await post('send', { task: d.id, text: `The page \`${path}\` shows an error in its preview. Find the cause and fix it. The page says: \`${err}\`` }); toast('Sent') } catch (x) { toast(x.message, true) }
  },
}
