// The files of a task, beside the conversation: tabs, the path, the text, and the tree.
// What the agent changed is marked, and lines you pick can go into your next message.
import { get, h, icon, many, toast } from './core.js?v=84b3e4f361'
import { designs } from './design.js?v=84b3e4f361'
import { sizes } from './preview.js?v=84b3e4f361'
import { S, changed } from './store.js?v=84b3e4f361'
import { code } from './floor.js?v=84b3e4f361'
import { look, openers, was } from './made.js?v=84b3e4f361'
import { K1, asCode, isPage, readable } from './deck.js?v=84b3e4f361'
import { cursors, edits, strike } from './write.js?v=84b3e4f361'
import { empty } from './void.js?v=84b3e4f361'

const set = (k, v) => { localStorage[k] = v ? '1' : '' }
export const F = { on: localStorage.files === '1', tree: false, wrap: localStorage.wrap !== '', follow: false, auto: false, talk: false, get out() { return this.on || this.auto }, no: new Set((localStorage.pvno || '').split(' ').filter(Boolean)), saw: {}, tabs: {}, at: {}, list: {}, data: {}, open: {}, q: '', pick: null }
const MAX = 3000
const base = p => p.slice(p.lastIndexOf('/') + 1)

// ---- file types, as two letters in their usual colour
const KIND = { ts: ['TS', '#3178c6'], tsx: ['TS', '#3178c6'], js: ['JS', '#d6a400'], mjs: ['JS', '#d6a400'], jsx: ['JS', '#d6a400'], py: ['PY', '#4b8bbe'], md: ['M↓', '#3fa45b'], json: ['{}', '#c9822b'], css: ['#', '#8a5cf0'], html: ['<>', '#e5623a'], svg: ['◇', '#e58a1f'], go: ['GO', '#00a5c8'], rs: ['RS', '#c0683a'], java: ['JV', '#d0574b'], sh: ['>_', '#5a9e58'], ps1: ['>_', '#4a78c8'], yml: ['Y', '#c2486c'], yaml: ['Y', '#c2486c'], toml: ['T', '#a2643c'], ipynb: ['NB', '#e58a1f'], xlsx: ['X', '#1f8a4c'], csv: ['▦', '#1f8a4c'], tsv: ['▦', '#1f8a4c'], pdf: ['P', '#d0574b'], docx: ['W', '#3178c6'], pptx: ['S', '#d2643a'], png: ['▣', '#8a5cf0'], jpg: ['▣', '#8a5cf0'], jpeg: ['▣', '#8a5cf0'], gif: ['▣', '#8a5cf0'], webp: ['▣', '#8a5cf0'] }
export const sort = p => { const [w, c] = KIND[base(p).split('.').pop().toLowerCase()] || ['', '']; return w ? h`<i class="fx" style="color:${c}">${w}</i>` : h`<i class="fx">${icon('file')}</i>` }

// ---- what is loaded
const busy = new Set()
async function load(key, url, put) {
  if (busy.has(key)) return
  busy.add(key)
  try { put(await get(url)) } catch (e) { put({ error: e.message }) }
  busy.delete(key); changed()
}
/** An old conversation has files too; the panel treats it as a task that is over. */
export const oldOne = id => ({ id: 'old:' + id, old: id, state: 'old', changed: [], repo_name: 'Files', call: '', steps: 0 })
export const owner = id => S.tasks[id] || (id.startsWith('old:') ? oldOne(id.slice(4)) : null)
const live = t => ['running', 'waiting'].includes(t.state)
export function tree(t) {
  const l = F.list[t.id], v = (t.state === 'merged' ? 'm' : t.changed.map(c => c.path).join()) + (l?.error ? '!' + t.state + t.steps : '')
  if (l?.v !== v) load('t' + t.id, `tree?id=${encodeURIComponent(t.id)}`, r => { F.list[t.id] = { v: r.error && !l?.error ? v + '!' + t.state + t.steps : r.error ? v : v.split('!')[0], files: Array.isArray(r) ? r : [], error: r.error } })
  return l
}
export function text(t, path) {
  const c = t.changed.find(c => c.path === path), key = t.id + '|' + path, v = [t.state === 'merged', c?.add, c?.del, (c || isPage(path)) && live(t) ? t.steps : '', isPage(path) ? t.changed.map(x => x.path + x.add + x.del).join() : ''].join(), d = F.data[key]
  if (d?.v !== v) load(key, `file?id=${encodeURIComponent(t.id)}&path=${encodeURIComponent(path)}`, r => { F.data[key] = { v, ...r } })
  return d
}

// ---- moving about
/** The page a task made, if it made one: it stands beside the conversation by itself until you close it there. */
const pageIn = t => { const l = t.changed.filter(c => isPage(c.path) && !(c.del && !c.add)).map(c => c.path); return l.find(p => /(^|\/)index\.html?$/i.test(p)) || l[0] || '' }
export const beside1 = t => !!t && !t.old && t.state !== 'queued' && innerWidth >= 1100 && !F.no.has(t.id) && !!pageIn(t)
const keepNo = (id, on) => { on ? F.no.add(id) : F.no.delete(id); localStorage.pvno = [...F.no].slice(-200).join(' ') }
/** Opens and closes the panel for the task you are on. */
export function panel1(t) {
  const has = t && !t.old && !!pageIn(t)
  if (F.out) { F.on = false; if (has) keepNo(t.id, true) } else if (has && F.talk && innerWidth >= 1100) keepNo(t.id, false)
  else F.on = true
  set('files', F.on); changed()
}
export function openFile(t, path, line) {
  if (t.old || !pageIn(t) || innerWidth < 1100 || !F.talk) { F.on = true; set('files', true) }
  if (!t.old && F.no.has(t.id)) keepNo(t.id, false)
  tab1(t, path, line)
}
function tab1(t, path, line) {
  F.tree = false
  const tabs = F.tabs[t.id] ||= []
  if (!tabs.includes(path)) tabs.push(path)
  if (tabs.length > 6) tabs.shift()
  F.at[t.id] = path
  F.pick = line ? { path, a: line, b: line } : null
  F.go = line || 0
  if (line) K1.src[path] = true
  const parts = path.split('/')
  for (let i = 1; i < parts.length; i++) F.open[t.id + parts.slice(0, i).join('/')] = true
  changed()
}
export function closeFile(id, path) {
  const l = F.tabs[id] || [], i = l.indexOf(path)
  F.tabs[id] = l.filter(p => p !== path)
  if (F.at[id] === path) F.at[id] = F.tabs[id][Math.max(0, i - 1)]
  if (!F.tabs[id].length) F.shut = id
  changed()
}
export function toggle(k) { F[k] = !F[k]; if (k !== 'follow' && k !== 'tree') set({ on: 'files' }[k] || k, F[k]); changed() }
export function pickLine(path, n, more) {
  const p = F.pick
  F.pick = p?.path === path && more ? { path, a: Math.min(p.from ?? p.a, n), b: Math.max(p.from ?? p.a, n), from: p.from ?? p.a } : p?.path === path && p.a === n && p.b === n ? null : { path, a: n, b: n, from: n }
  changed()
}
export const picked = () => F.pick && `\`${F.pick.path}:${F.pick.a}${F.pick.b > F.pick.a ? '-' + F.pick.b : ''}\` `

/** A file itself and what can be done with it; the same in the panel and on the page of files. */
const shows1 = (path, c) => c && !asCode(path) && isPage(path) && c.text != null
export function tools1(t, path, c) {
  const shows = shows1(path, c)
  return h`${shows ? h`${sizes(t.id + path, c.wide)}${designs(t, path)}` : ''}${c?.text != null && readable(path) ? h`<button class="tool" data-act="srcview" data-path="${path}" aria-pressed="${!asCode(path)}" aria-label="Show it as it looks" title="${asCode(path) ? 'Show it as it looks' : 'Show the code'}">${icon('eye')}</button>` : ''}${c?.text != null && !shows ? h`<button class="tool" data-act="files" data-v="wrap" aria-pressed="${F.wrap}" aria-label="Wrap long lines" title="Wrap long lines">${icon('wrap')}</button><button class="tool" data-act="copyfile" data-id="${t.id}" data-path="${path}" aria-label="Copy the file" title="Copy">${icon(S.copied === path ? 'check' : 'copy')}</button>` : ''}
      ${shows && c.wide ? h`<button class="tool" data-act="zoom1" data-id="${t.id + path}" aria-pressed="${!!K1.full[t.id + path]}" title="${K1.full[t.id + path] ? 'Fit the panel' : 'Show at full size'}">${K1.full[t.id + path] ? 'Fit' : '100%'}</button>` : ''}${shows || ['picture', 'film'].includes(c?.made) ? h`<button class="tool" data-act="large1" aria-label="Full screen" title="Full screen">${icon('full')}</button>` : ''}${path && !c?.gone ? openers(t, path, c) : ''}`
}
export function body1(t, path, c) {
  const l = F.list[t.id], how = c && (c.error || (c.gone ? 'This file was deleted.' : c.binary ? c.why ? c.why + '.' : 'A binary file; there is no text to show.' : ''))
  return h`<div class="fcode ${F.wrap ? 'wrap' : ''}" data-k="fcode">${how || !path ? empty({ k: 'f' + t.id, part: true, title: (how || l?.error || 'Pick a file').replace(/\.$/, ''), text: how || l?.error ? '' : 'The list is behind the folder above.', act: how && path && t.changed?.some(x => x.path === path) ? h`<a class="vo6" href="#/task/${t.id}/review">See the change</a>` : '' }) : ''}${c?.kept ? h`<p class="kept1">Kept in the conversation. The file itself is gone.</p>` : ''}${c && !how ? look(t, path, c) : ''}<div class="ls" id="fcode" data-own data-k="own"></div><div class="curs1" data-own data-k="curs1"></div></div>`
}

// ---- the panel
export function files(t) {
  if (!t || !F.out) return ''
  const pg = t.old ? '' : pageIn(t)
  if (pg && F.saw[t.id] !== pg) { const first = !F.saw[t.id]; F.saw[t.id] = pg; if (!F.tabs[t.id]?.length || !first || live(t)) queueMicrotask(() => tab1(t, pg)) }
  const l = tree(t), d = F.follow && t.state === 'running' && ['Read', 'Edit', 'Write', 'MultiEdit'].includes(t.doing?.name) && t.doing.label
  if (d && F.at[t.id] !== d && l?.files.includes(d)) queueMicrotask(() => tab1(t, d))
  if (!F.tabs[t.id]?.length && F.shut !== t.id && t.changed.length) queueMicrotask(() => { if (!F.tabs[t.id]?.length) tab1(t, t.changed[0].path) })
  else if (!F.tabs[t.id]?.length && F.shut !== t.id && l?.files[0] && was(l.files[0])) queueMicrotask(() => { if (!F.tabs[t.id]?.length) tab1(t, l.files[0]) })
  const path = F.at[t.id], tabs = F.tabs[t.id] || [], c = path && text(t, path), parts = path && was(path) ? ['Earlier', base(path)] : (path || '').split('/')
  return h`<aside class="panel" data-k="panel" aria-label="Files">
    <div class="grip" id="grip" role="separator" aria-orientation="vertical" aria-label="Width of the file panel"></div>
    <header><div class="ftabs">${tabs.map(p => h`<span class="ftab" data-k="${p}" ${p === path ? 'data-on' : ''}><button data-act="file" data-id="${t.id}" data-path="${p}" title="${p}">${sort(p)}<span class="cut">${base(p)}</span></button><button class="x" data-act="shutfile" data-id="${t.id}" data-path="${p}" aria-label="Close ${base(p)}">${icon('x')}</button></span>`)}${tabs.length ? '' : h`<b>Files</b>`}</div>
      ${t.state === 'running' ? h`<button class="tool" data-act="files" data-v="follow" aria-pressed="${F.follow}" title="Open each file as ${t.call} works on it">${icon('eye')}<span>Follow</span></button>` : ''}
      <button class="tool" data-act="files" data-v="on" aria-label="Close the file panel" title="Close">${icon('x')}</button></header>
    <div class="fpath"><div class="fdrop"><button class="fnow" data-act="files" data-v="tree" aria-expanded="${F.tree}" aria-label="Choose a file" title="${path || 'Choose a file'}"><span class="cut">${path ? parts.map((p, i) => h`${i ? icon('right') : ''}<span class="${i === parts.length - 1 ? '' : 'mute'}">${p}</span>`) : 'Choose a file'}</span>${icon('down')}</button>
      ${F.tree ? h`<nav class="ftree" data-k="ftree" aria-label="Files"><input type="text" data-in="ffind" id="ffind" placeholder="Search files" value="${F.q}" aria-label="Search files"><div>${l ? branch(t, l.files) : ''}</div></nav>` : ''}</div><span class="push row" style="gap:2px">${tools1(t, path, c)}</span></div>
    <div class="fbody solo1">${body1(t, path, c)}</div>
    ${F.pick && F.pick.path === path && !t.old ? h`<div class="fpick glass" data-k="fpick"><span class="num">${F.pick.b > F.pick.a ? `Lines ${F.pick.a} to ${F.pick.b}` : `Line ${F.pick.a}`}</span><button class="btn small go" data-act="asklines" data-id="${t.id}">Ask ${t.call} about this</button><button class="btn quiet small" data-act="picknone" aria-label="Clear">${icon('x')}</button></div>` : ''}</aside>`
}

function branch(t, list) {
  const marks = Object.fromEntries((S.diff[t.id]?.files || t.changed).map(c => [c.path, c.status === 'added' ? 'A' : c.status === 'deleted' ? 'D' : 'M'])), at = F.at[t.id]
  const row = (p, deep) => h`<button class="fr" data-k="${p}" style="--d:${deep}" data-act="file" data-id="${t.id}" data-path="${p}" ${p === at ? h`aria-current="true"` : ''}>${sort(p)}<span class="cut">${base(p)}</span>${marks[p] ? h`<i class="mk1 ${marks[p]}" title="${{ A: 'New', M: 'Changed', D: 'Deleted' }[marks[p]]}">${marks[p]}</i>` : ''}</button>`
  if (F.q) {
    const q = F.q.toLowerCase(), l = list.filter(p => p.toLowerCase().includes(q))
    return l.length ? l.slice(0, 80).map(p => row(p, 0)) : h`<p class="mute small" style="padding:6px 10px">No file by that name</p>`
  }
  const olds = list.filter(was), root = {}
  for (const p of list.filter(p => !was(p))) { let n = root; const parts = p.split('/'), f = parts.pop(); for (const d of parts) n = n['/' + d] ||= {}; n[f] = p }
  const near = list.length < 40
  const walk = (n, dir, deep) => {
    const ks = Object.keys(n), out = []
    for (const k of ks.filter(k => k[0] === '/').sort()) {
      const d = dir + k.slice(1), key = t.id + d, open = F.open[key] ?? (near || Object.keys(marks).some(p => p.startsWith(d + '/'))), hot = !open && Object.keys(marks).some(p => p.startsWith(d + '/'))
      out.push(h`<button class="fr dir" data-k="${d}/" style="--d:${deep}" data-act="fdir" data-v="${key}" data-open="${open ? 1 : ''}" aria-expanded="${open}">${icon('right')}<span class="cut">${k.slice(1)}</span>${hot ? h`<i class="mk1 M">•</i>` : ''}</button>`)
      if (open) out.push(walk(n[k], d + '/', deep + 1))
    }
    for (const k of ks.filter(k => k[0] !== '/').sort()) out.push(row(n[k], deep))
    return out
  }
  return olds.length ? h`${olds.length < list.length ? h`<p class="olds1">Earlier</p>` : ''}${olds.map(p => row(p, 0))}${olds.length < list.length ? h`<p class="olds1">Project</p>` : ''}${walk(root, '', 0)}` : walk(root, '', 0)
}

/** The text itself is drawn only when it changes: thousands of lines need no second look. */
export function paintFile(t) {
  const el = document.getElementById('fcode')
  if (!el || !t) return
  const path = F.at[t.id], c = path && F.data[t.id + '|' + path]
  const added = new Set((S.diff[t.id]?.files.find(f => f.path === path)?.hunks || []).flatMap(k => k.lines).filter(l => l[0] === '+').map(l => l[2]))
  const key = [t.id, path, c?.v, c?.text?.length, added.size, S.diff[t.id]?.files.find(f => f.path === path)?.del].join('|')
  if (el.key !== key) {
    const same = el.path === path
    el.key = key; el.path = path
    const lines = c?.text != null ? c.text.replace(/\n$/, '').split('\n') : []
    el.innerHTML = String(h`${lines.slice(0, MAX).map((l, i) => h`<div class="cl ${added.has(i + 1) ? 'a' : ''}" data-n="${i + 1}"><span>${i + 1}</span><span>${l ? code(l) : ' '}</span></div>`)}${lines.length > MAX || c?.cut ? h`<p class="mute none1">Only the first ${many(Math.min(lines.length, MAX), 'line')} are shown.</p>` : ''}`)
    if (lines.length) strike(el, edits(t.id, path))
    if (!same) { el.parentElement.scrollTop = 0; F.go ||= Math.max(0, (Math.min(...added) || 1) - 4) }
  }
  const p = F.pick?.path === path ? F.pick : null, was = p ? p.a + '-' + p.b : ''
  if (el.was !== was + key) {
    el.was = was + key
    el.querySelectorAll('.on').forEach(x => x.classList.remove('on'))
    if (p) for (let i = p.a; i <= p.b; i++) el.querySelector(`[data-n="${i}"]`)?.classList.add('on')
  }
  if (F.go && c?.text != null) { (el.querySelector(`[data-n="${F.go}"]`) || el.lastElementChild)?.scrollIntoView({ block: F.pick ? 'center' : 'start' }); F.go = 0 }
  cursors(t, el, c?.text != null ? path : '')
}
document.addEventListener('click', e => {
  const l = e.target.closest?.('.cl[data-n]')
  if (l && !getSelection().toString()) { const id = l.closest('.panel') && location.hash.split('/')[1] === 'task' && location.hash.split('/')[2]; if (id) pickLine(F.at[id], +l.dataset.n, e.shiftKey) }
})
// ---- its width, by dragging the edge
document.documentElement.style.setProperty('--fw', localStorage.fw || '46%')
document.addEventListener('pointerdown', e => {
  if (e.target.id !== 'grip') return
  e.preventDefault()
  const row = e.target.closest('.work2').getBoundingClientRect()
  const move = m => {
    const left = m.clientX - row.left
    if (left < 210) return document.body.classList.add('whole1')        // no room for a conversation: the panel takes all of it
    document.body.classList.remove('whole1')
    const w = Math.max(24, Math.min(100 - 388 / row.width * 100, (row.right - m.clientX) / row.width * 100)).toFixed(1) + '%'
    document.documentElement.style.setProperty('--fw', w); localStorage.fw = w
  }
  document.body.classList.add('sizing')
  addEventListener('pointermove', move)
  addEventListener('pointerup', () => { removeEventListener('pointermove', move); document.body.classList.remove('sizing') }, { once: true })
})

addEventListener('hashchange', () => document.body.classList.remove('whole1'))
document.addEventListener('click', e => { if (e.target.closest?.('[data-act=files][data-v=on]')) document.body.classList.remove('whole1') })
document.addEventListener('dblclick', e => { if (e.target.id === 'grip') document.body.classList.toggle('whole1') })

/** A link in a page leads to another page of the same work: that one opens beside it. */
addEventListener('pagego', e => {
  const { key, to } = e.detail, t = Object.values(S.tasks).find(t => key.startsWith(t.id)) || (key.startsWith('old:') && Object.keys(F.at).filter(i => key.startsWith(i)).map(owner)[0])
  if (!t) return
  const path = key.slice(t.id.length), dir = to.startsWith('/') ? [] : path.split('/').slice(0, -1), up = [...dir, ...to.split(/[?#]/)[0].split('/')], out = []
  for (const p of up) p === '..' ? out.pop() : p && p !== '.' && out.push(p)
  let want = out.join('/'); try { want = decodeURIComponent(want) } catch { }
  const all = [...t.changed.map(c => c.path), ...(tree(t)?.files || [])], hit = [want, want + '.html', (want ? want + '/' : '') + 'index.html'].find(p => all.includes(p))
  if (!hit) return toast(`${want || to} is not in this project`)
  document.querySelector('.fpv') ? (F.at[t.id] = hit, F.pick = null, changed()) : openFile(t, hit)
})
matchMedia('(min-width:1100px)').addEventListener('change', changed)
