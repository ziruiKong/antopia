// What the browser saves: a round of its own in the toolbar while something comes in, and a short list under it.
import { h, icon, post, toast } from './core.js?v=d3e30099f3'
import { S, changed } from './store.js?v=7a4e8536ff'

export const D2 = { open: '', seen: new Set(), fresh: false }          // which menu of the toolbar is open: more, saves
const act = b => post('www', b).catch(e => { toast(e.message, true) })
const big = n => n >= 1e9 ? (n / 1e9).toFixed(1) + ' GB' : n >= 1e6 ? (n / 1e6).toFixed(n < 1e7 ? 1 : 0) + ' MB' : n >= 1e3 ? Math.round(n / 1e3) + ' KB' : (n || 0) + ' B'
const left = s => { const t = Math.ceil((s.size - s.got) / s.rate); return t < 60 ? `${t} s left` : t < 3600 ? `${Math.round(t / 60)} min left` : `${(t / 3600).toFixed(1)} h left` }
const KIND = [[/\.(mp4|webm|mkv|mov|avi|m4v|ts|flv)$/i, 'film'], [/\.(png|jpe?g|gif|webp|svg|avif|bmp|heic|ico)$/i, 'image'], [/\.(mp3|m4a|wav|flac|ogg|aac|opus)$/i, 'say1'], [/\.(zip|rar|7z|gz|tar|dmg|exe|msi|deb|iso|apk)$/i, 'zip'], [/\.(js|ts|py|json|css|html?|xml|sh|c|cpp|java|rs|go)$/i, 'code']]
const kind = n => KIND.find(([r]) => r.test(n))?.[1] || 'doc'
const part = s => s.size ? Math.min(1, s.got / s.size) : 0
const all = () => S.www?.saves || []

function says(s) {
  if (s.state === 'done') return [big(s.size || s.got), s.from].filter(Boolean).join(' · ')
  if (s.state !== 'on') return s.why || s.bad || 'It could not be saved'
  const n = s.size > s.got ? `${big(s.got)} of ${big(s.size)}` : s.got ? big(s.got) : 'Starting'
  return s.held ? `Paused · ${n}` : [n, s.rate > 1e3 && s.size > s.got ? left(s) : ''].filter(Boolean).join(' · ')
}
const tool = (ic, name, doing, id) => h`<button class="tool" data-act="dlact" data-v="${doing}" data-id="${id}" aria-label="${name}" title="${name}">${icon(ic)}</button>`
const row = s => h`<li class="dl2 ${s.state}" data-k="${s.id}">
  <button class="dl3" data-act="dlact" data-v="${s.state === 'done' ? 'openfile' : ''}" data-id="${s.id}" ${s.state === 'done' ? '' : 'disabled'} aria-label="${s.state === 'done' ? 'Open ' + s.name : s.name}"><i>${icon(kind(s.name))}</i><span><b class="cut">${s.name}</b><small class="num cut">${says(s)}</small>${s.state === 'on' ? h`<u class="${s.held ? 'held' : s.size ? '' : 'any'}" style="--p:${part(s) * 100}%"></u>` : ''}</span></button>
  <span class="dl4">${s.state === 'on' ? h`${s.own ? tool(s.held ? 'play' : 'pause', s.held ? 'Go on' : 'Pause', 'pause', s.id) : ''}${tool('x', 'Stop', 'stopsave', s.id)}` : h`${s.state === 'done' ? tool('folder', 'Show in folder', 'show', s.id) : s.own ? tool('again1', 'Try again', 'retry', s.id) : ''}${tool('x', 'Take off the list', 'dropsave', s.id)}`}</span></li>`

/** The button: a ring that fills. It is there while something comes in, and until you have looked at what came. */
export function round() {
  const l = all(), on = l.filter(s => s.state === 'on')
  for (const s of l) if (!D2.seen.has(s.id)) { D2.seen.add(s.id); if (D2.told) { D2.open = 'saves'; D2.fresh = true; clearTimeout(D2.t); D2.t = setTimeout(() => { if (D2.open === 'saves' && !document.querySelector('.dlm:hover')) { D2.open = ''; changed() } }, 5000) } }
  D2.told = true
  if (!on.length && !D2.fresh && D2.open !== 'saves') return ''
  const known = on.filter(s => s.size), p = known.length ? known.reduce((a, s) => a + s.got, 0) / known.reduce((a, s) => a + s.size, 0) : 0
  return h`<span class="wbh" data-k="dl"><button class="tool dl1 ${on.length ? 'on' : ''}" data-act="webmenu" data-v="saves" aria-expanded="${D2.open === 'saves'}" aria-label="${on.length ? `${on.length} coming in, ${Math.round(p * 100)}%` : 'Downloads'}" title="Downloads">${icon('dl1')}${on.length ? h`<svg class="dlr ${known.length ? '' : 'any'}" viewBox="0 0 28 28" aria-hidden="true"><circle cx="14" cy="14" r="12.5"/><circle cx="14" cy="14" r="12.5" pathLength="100" stroke-dasharray="${known.length ? Math.max(2, p * 100) : 26} 100"/></svg>` : ''}</button></span>`
}
export function list() {
  if (D2.open !== 'saves') return ''
  const l = all().toReversed()
  return h`<div class="wbm dlm" data-k="dlm" role="dialog" aria-label="Downloads">${l.length ? h`<ul>${l.map(row)}</ul><footer><button data-act="dlact" data-v="folder">${icon('folder')}Open the folder</button>${l.some(s => s.state !== 'on') ? h`<button data-act="webclear">Clear</button>` : ''}</footer>` : h`<p>Nothing saved yet</p>`}</div>`
}
export const DOWNS = {
  webmenu(e, d) { D2.open = D2.open === d.v ? '' : d.v; if (d.v === 'saves') D2.fresh = false; changed() },
  dlact(e, d) { clearTimeout(D2.t); const s = all().find(s => s.id === d.id); if (d.v === 'pause' && s) { s.held = !s.held; changed() } act({ do: d.v, save: d.id, on: !!s?.held }) },
}
/** A press elsewhere closes it; so does choosing something, except the size of the page. */
document.addEventListener('pointerdown', e => { if (D2.open && !e.target.closest?.('.wbm,.wbh')) { D2.open = ''; changed() } }, true)
document.addEventListener('click', e => { if (D2.open === 'more' && e.target.closest?.('.wbm [data-act]') && !e.target.closest('.wbz')) setTimeout(() => { if (D2.open === 'more') { D2.open = ''; changed() } }) }, true)
document.addEventListener('keydown', e => { if (e.key === 'Escape' && D2.open) { e.stopPropagation(); D2.open = ''; changed() } }, true)
