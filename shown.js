// Everything a conversation or a task made: the list on the left, and on the right the one you picked, drawn at once.
import { count, grew, h, icon } from './core.js?v=1fc1f17d13'
import { WORD, isMade, thumbs, what } from './made.js?v=1fc1f17d13'
import { F, body1, sort, text, tools1, tree } from './files.js?v=1fc1f17d13'

const base = p => p.slice(p.lastIndexOf('/') + 1), ext = p => base(p).includes('.') ? base(p).split('.').pop().toLowerCase() : ''
/** What this task changed, then what the conversation before it made. */
export function fileList(t) {
  const l = t.state === 'queued' ? null : tree(t), had = new Set(t.changed.map(f => f.path))
  return [...t.changed.filter(f => f.status !== 'deleted'), ...(l?.files || []).filter(p => p.startsWith('earlier:/') && !had.has(p)).map(path => ({ path, status: 'earlier' }))]
}
const kind = p => WORD[ext(p)] || (isMade(p) ? 'Picture' : ext(p) === 'txt' ? 'Text' : ext(p) === 'md' ? 'Document' : ext(p).toUpperCase() || 'File')

export function filesPage(t) {
  const all = fileList(t), l = [...all.filter(f => isMade(f.path)), ...all.filter(f => !isMade(f.path))]
  if (!l.length) return h`<div class="nof1">${icon('folder')}<p>${tree(t) ? 'No files yet' : 'Looking for files'}</p></div>`
  const q = F.q.trim().toLowerCase(), shown = q && l.length > 9 ? l.filter(f => f.path.toLowerCase().includes(q)) : l
  const path = F.at[t.id] = l.some(f => f.path === F.at[t.id]) ? F.at[t.id] : l[0].path, c = text(t, path), f = l.find(f => f.path === path)
  return h`<div class="fp0" data-k="fp0"><nav class="fpl" aria-label="Files">${l.length > 9 ? h`<span class="fq">${icon('search')}<input type="text" id="ffind" data-in="ffind" placeholder="Search ${count(l.length)} files" value="${F.q}" aria-label="Search files"></span>` : ''}
      ${shown.map(f => row(t, f, path))}${shown.length ? '' : h`<p class="mute small">No file by that name</p>`}</nav>
    <section class="fpv" data-k="fpv"><header>${sort(path)}<b class="cut" title="${path.replace('earlier:/', '')}">${base(path)}</b><span class="mute num">${c?.made ? h`${what(path, c)} ` : ''}${f.add != null ? grew(f.add, f.del) : ''}</span><span class="push row">${tools1(t, path, c)}</span></header>${body1(t, path, c)}</section></div>`
}
function row(t, f, at) {
  const p = f.path, dir = p.replace('earlier:/', '').split('/').slice(0, -1), c = isMade(p) ? text(t, p) : null, pic = thumbs(t, p, c), n = c && what(p, c)
  return h`<button data-k="${p}" data-act="seefile" data-id="${t.id}" data-path="${p}" ${p === at ? h`aria-current="true"` : ''}><span class="fpt">${pic || sort(p)}</span><span class="fpn"><b class="cut">${base(p)}</b><small class="cut">${kind(p)}${n ? h`, <span class="num">${n}</span>` : ''}${f.status !== 'earlier' && dir.length ? h` in ${dir.at(-1)}` : ''}</small></span>${f.add || f.del ? grew(f.add, f.del) : ''}</button>`
}
