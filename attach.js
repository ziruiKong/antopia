// Files for an agent: pick them, drop them on the box or paste them. They go up at once and leave with your message.
import { TOKEN, h, icon, toast } from './core.js?v=d3e30099f3'
import { sort } from './files.js?v=d48bc40cea'
import { changed } from './store.js?v=7a4e8536ff'

export const U1 = {}
const PIC = /\.(png|jpe?g|gif|webp|avif|bmp|svg)$/i
const keyOf = el => el.dataset.task ? 'msg' + el.dataset.task : el.id
export const held = k => (U1[k] || []).filter(x => x.id).map(x => x.id)
/** A box is empty the moment its words are sent. What this gives back puts them there again, for when they could not be sent and nothing new was begun.
 *  `set` keeps the words of a box that is drawn from a state, `key` is where its files are, `here` says whether the box is still the same one. */
export const lift = (id, set = () => {}, key = id, here = () => true) => {
  const el = () => here() ? document.getElementById(id) : null, was = el()?.value || '', files = U1[key]
  const put = v => { set(v); const e = el(); if (e) e.value = v }
  put(''); delete U1[key]; changed()
  return () => { if (!el()?.value) put(was); if (files && !U1[key]) U1[key] = files; changed() }
}
export const uploading = k => (U1[k] || []).some(x => !x.id)
export const clip = (k, field) => h`<button type="button" class="tool" data-act="attach" data-v="${k}" data-to-field="${field}" aria-label="Attach files" title="Attach files, or drop them here">${icon('clip')}</button>`
const size = n => n < 1048576 ? `${Math.max(1, Math.round(n / 1024))} KB` : `${(n / 1048576).toFixed(1)} MB`
const one = (x, end) => h`<span class="at1 ${PIC.test(x.name) ? 'at2' : ''}" data-k="${x.id || x.key}" title="${x.name}">${PIC.test(x.name) && x.id ? h`<img src="/api/upload?id=${x.id}" alt="${x.name}">` : x.id ? sort(x.name) : h`<i class="spin"></i>`}${PIC.test(x.name) && x.id ? '' : h`<b class="cut">${x.name}</b><small class="num">${size(x.size)}</small>`}${end || ''}</span>`
export const tray = k => U1[k]?.length ? h`<div class="at0" data-k="tray">${U1[k].map(x => one(x, h`<button type="button" data-act="unattach" data-v="${k}" data-id="${x.id || x.key}" aria-label="Remove ${x.name}">${icon('x')}</button>`))}</div>` : ''
export const attached = l => l?.length ? h`<div class="at0">${l.map(x => one(x))}</div>` : ''

export async function take(k, list) {
  for (const f of [...list].slice(0, 10 - (U1[k]?.length || 0))) {
    if (f.size > 25e6) { toast(`${f.name} is larger than 25 MB`, true); continue }
    const x = { key: Math.random().toString(36).slice(2), name: f.name || 'image.png', size: f.size };
    (U1[k] ||= []).push(x); changed()
    try {
      const r = await fetch('/api/upload?name=' + encodeURIComponent(x.name), { method: 'POST', headers: { 'X-Token': TOKEN }, body: f }), d = await r.json()
      if (!r.ok) throw Error(d.error)
      Object.assign(x, d)
    } catch (e) { U1[k] = U1[k].filter(y => y !== x); toast(e.message || 'That file could not be read', true) }
    changed()
  }
}
export const ATTACH = {
  attach(e, d) { const i = Object.assign(document.createElement('input'), { type: 'file', multiple: true }); i.onchange = () => { take(d.v, i.files); document.getElementById(d.toField)?.focus() }; i.click() },
  unattach(e, d) { U1[d.v] = U1[d.v].filter(x => (x.id || x.key) !== d.id); changed() },
}
const box = e => e.target.closest?.('.say1,.dock1,.newbox')
const field = b => b?.querySelector('textarea[data-files]')
const files = e => [...e.dataTransfer?.types || []].includes('Files')
document.addEventListener('dragover', e => { if (!files(e)) return; e.preventDefault(); const b = box(e), f = field(b); e.dataTransfer.dropEffect = f ? 'copy' : 'none'; for (const o of document.querySelectorAll('.at9')) if (o !== b) o.classList.remove('at9'); if (f) b.classList.add('at9') })
document.addEventListener('dragleave', e => { if (!e.relatedTarget) for (const o of document.querySelectorAll('.at9')) o.classList.remove('at9') })
document.addEventListener('drop', e => { if (!files(e)) return; e.preventDefault(); const b = box(e), f = field(b); b?.classList.remove('at9'); if (f) take(keyOf(f), e.dataTransfer.files) })
document.addEventListener('paste', e => { const f = e.target.matches?.('textarea[data-files]') && e.clipboardData.files; if (f?.length) { e.preventDefault(); take(keyOf(e.target), f) } })
