// Files of this computer become notes: chosen from its folders, or dropped on the page. bring.py reads them.
import { TOKEN, h, icon, many, post, toast } from './core.js?v=d3e30099f3'
import { changed, taps } from './store.js?v=62200dc351'

export const B = { on: false, d: null, q: '', sel: new Map(), last: '', run: null, end: null, bad: false, over: false, open: () => { }, seen: () => { } }
const $ = id => document.getElementById(id), ask = b => post('vault', b), say = e => toast(e.message, true)
const ICON = { folder: 'folder', Picture: 'image', Film: 'film', Sound: 'mic', Code: 'slash', Table: 'grid', Excel: 'grid' }
const size = n => n < 1024 ? n + ' B' : n < 1048576 ? Math.round(n / 1024) + ' KB' : n < 1073741824 ? (n / 1048576).toFixed(1) + ' MB' : (n / 1073741824).toFixed(1) + ' GB'
const day = t => { const d = new Date(t * 1000), o = { month: 'short', day: 'numeric' }; return d.toLocaleDateString('en', d.getFullYear() === new Date().getFullYear() ? o : { ...o, year: 'numeric' }) }
const SHOW = 500

// ---- the picker
let asked = 0
async function go(at, q = '') {
  const n = ++asked; B.wait = true
  try {
    const d = await ask({ do: 'browse', at, q })
    if (n !== asked || !B.on) return
    if (!q) { localStorage.broughtfrom = d.at; if (B.d?.at !== d.at) { B.sel.clear(); B.q = ''; const f = $('brq'); if (f) f.value = '' } }
    B.d = d; B.last = ''; const l = document.querySelector('.br-l'); if (l) l.scrollTop = 0
  } catch (e) { if (n !== asked) return; if (!B.d && at) { localStorage.removeItem('broughtfrom'); return go('') } say(e) }
  B.wait = false; changed()
}
const crumbs = at => { const l = at.split(/[\\/]/).filter(Boolean), root = at[0] === '/' ? '/' : ''; return l.map((n, i) => [n, root + l.slice(0, i + 1).join('/') + (i ? '' : '/')]) }
const row = x => {
  const on = B.sel.has(x.p), dir = x.k === 'folder'
  return h`<li class="br-r ${on ? 'on' : ''}" data-k="${x.p}"><button type="button" class="br-c" data-act="brpick" data-v="${x.p}" role="checkbox" aria-checked="${on}" aria-label="${x.n}"><i></i></button><button type="button" class="br-n" data-act="${dir ? 'brgo' : 'brpick'}" data-v="${x.p}" ${dir ? '' : h`tabindex="-1"`} title="${x.n}">${icon(ICON[x.k] || 'doc')}<span class="cut">${x.n}${x.in ? h`<small>${x.in}</small>` : ''}</span><em>${dir ? '' : x.k}</em><time>${day(x.t)}</time><b>${dir ? icon('right') : size(x.size)}</b></button></li>`
}
export function picker() {
  if (!B.on) return ''
  const d = B.d, l = d?.items || [], n = B.sel.size, c = d ? crumbs(d.at) : [], all = n && l.length && l.every(x => B.sel.has(x.p))
  return h`<div class="scrim br-s" data-act="brshut"><div class="br-p" role="dialog" aria-label="Bring in files">
    <header><nav class="br-w" aria-label="Folder">${c.length > 3 ? h`<button type="button" data-act="brgo" data-v="${c.at(-4)[1]}" aria-label="${c.at(-4)[0]}">…</button>` : ''}${c.slice(-3).map(([w, p], i, a) => h`${i || c.length > 3 ? icon('right') : ''}<button type="button" class="cut" data-act="brgo" data-v="${p}" ${i === a.length - 1 ? h`aria-current="page"` : ''}>${w}</button>`)}</nav><label class="br-q">${icon('search')}<input type="text" id="brq" data-in="brq" value="${B.q}" placeholder="Search" aria-label="Search this folder" autocomplete="off" spellcheck="false"></label><button type="button" class="tool" data-act="brshut" data-v="1" aria-label="Close">${icon('x')}</button></header>
    <div class="br-m"><nav class="br-d" aria-label="Places">${(d?.places || []).map(x => h`<button type="button" data-act="brgo" data-v="${x.p}" ${x.p === d.at ? h`aria-current="true"` : ''}>${x.n}</button>`)}</nav>
    <ul class="br-l">${l.slice(0, SHOW).map(row)}${d && !l.length ? h`<li class="br-0">${B.q ? 'Nothing found' : 'Nothing here that can be read'}</li>` : ''}${d && (d.more || l.length > SHOW) ? h`<li class="br-0">There is more. Search for it</li>` : ''}</ul></div>
    <footer>${l.length ? h`<button type="button" class="br-a" data-act="brall">${all ? 'None' : 'All'}</button>` : ''}<span>${n ? many(n, 'chosen', 'chosen') : d?.other ? many(d.other, 'other file') + ' not shown' : ''}</span><button type="button" class="btn go" data-act="brgive" ${n ? '' : 'disabled'}>Bring in</button></footer></div></div>`
}

// ---- how far it is, in one line
const sum = r => [r.new && many(r.new, 'new note'), r.again && many(r.again, 'note') + ' brought up to date', r.second && many(r.second, 'note') + ' put beside yours', r.same && many(r.same, 'file') + ' unchanged', r.failed && many(r.failed, 'file') + ' not read', r.stopped && 'stopped'].filter(Boolean).join(', ') || (r.other ? many(r.other, 'file') + ' of a kind that can’t be read' : 'Nothing to bring in')
export function bringing() {
  const r = B.run, e = B.end
  if (r) return h`<div class="br-g" role="status" data-k="br" style="--p:${r.of ? r.at / r.of : 0}"><span class="cut">${r.of ? h`<b>${r.at + 1} of ${r.of}</b> ${r.name}` : 'Looking'}</span><button type="button" class="tool" data-act="brstop" aria-label="Stop" title="Stop">${icon('x')}</button></div>`
  if (!e?.failed) return ''
  return h`<div class="br-g br-e" role="status" data-k="br"><button type="button" data-act="brbad" aria-expanded="${B.bad}" class="br-x">${icon('right')}<span class="cut">${many(e.failed, 'file')} not read</span></button><button type="button" class="tool" data-act="brok" aria-label="Close" title="Close">${icon('x')}</button>${B.bad ? h`<ul>${e.bad.map(x => h`<li><b class="cut" title="${x.n}">${x.n}</b><small>${x.why}</small></li>`)}</ul>` : ''}</div>`
}
taps.add(async m => {
  if (m.type !== 'bring') return
  const r = m.bring
  if (r.on) { B.run = r; return changed() }
  B.run = null; B.end = r; B.bad = false
  await B.seen(); changed()
  const one = r.made.length === 1 && r.made[0]
  if (one && B.mine) B.open(one)
  toast(sum(r), !r.new && !r.again && !r.second && !r.same, !B.mine && r.made.length ? ['Open', () => B.open(r.made[0])] : undefined)
  B.mine = false
})
async function start(paths, sure) {
  B.run = { at: 0, of: 0 }; B.end = null; B.mine = true; changed()
  try { const r = await ask({ do: 'bring', paths, sure }); if (r.why || r.many) B.run = null; if (r.many) toast(`${many(r.many, 'file')} would become notes`, false, ['Bring in all', () => start(paths, true)]) } catch (e) { B.run = null; say(e) }
  changed()
}

// ---- dropped on the page: a page may not know where a file lies, so it is sent, and read from there
const MOST = 25e6, MANY = 500
async function files(items) {
  const out = [], todo = items.map(x => [x, ''])
  while (todo.length && out.length < MANY) {
    const [x, at] = todo.shift()
    if (/^[.~$]/.test(x.name) || x.name === 'node_modules') continue
    if (x.isFile) { out.push([await new Promise((ok, no) => x.file(ok, no)), at]); continue }
    const r = x.createReader(); for (let l; (l = await new Promise((ok, no) => r.readEntries(ok, no))).length;) todo.push(...l.map(y => [y, (at ? at + '/' : '') + x.name]))
  }
  return out
}
/** Everything that was dropped. The entries have to be taken at once: after the event they are gone. */
export async function dropped(data) {
  const l = [...data.items].map(x => x.webkitGetAsEntry?.()).filter(Boolean), plain = [...data.files]
  if (B.run) return toast('Files are being brought in already')
  B.run = { at: 0, of: 0 }; B.stop = false; changed()
  const sent = []; let big = 0
  try {
    const all = l.length ? await files(l) : plain.map(f => [f, ''])
    for (const [i, [f, at]] of all.entries()) {
      if (B.stop) break
      B.run = { at: i, of: all.length, name: f.name }; changed()
      if (f.size > MOST) { big++; continue }
      if (!f.size) continue
      const r = await fetch('/api/upload?name=' + encodeURIComponent(f.name), { method: 'POST', headers: { 'X-Token': TOKEN }, body: f }), d = await r.json()
      if (!r.ok) throw Error(d.error)
      sent.push({ id: d.id, in: at })
    }
  } catch (e) { say(e) }
  B.run = null; changed()
  if (big) toast(`${many(big, 'file')} over 25 MB: use Bring in files`, true)
  if (sent.length) start(sent); else if (!big) toast('Nothing to bring in')
}

export function choosing() { B.on = true; B.d = null; B.sel.clear(); B.q = ''; changed(); go(localStorage.broughtfrom || ''); setTimeout(() => $('brq')?.focus(), 60) }
const shut = () => { B.on = false; B.sel.clear(); B.q = ''; asked++; changed() }
const mark = p => { const x = B.d.items.find(x => x.p === p); if (x) B.sel.has(p) ? B.sel.delete(p) : B.sel.set(p, x) }
export const BRACT = {
  brshut(e, d) { if (d.v || e.target.classList.contains('scrim')) shut() },
  brgo(e, d) { go(d.v) },
  brpick(e, d) {
    const l = B.d.items, a = l.findIndex(x => x.p === B.last), z = l.findIndex(x => x.p === d.v)
    if (e.shiftKey && a >= 0) for (const x of l.slice(Math.min(a, z), Math.max(a, z) + 1)) B.sel.set(x.p, x); else mark(d.v)
    B.last = d.v; changed()
  },
  brall() { const l = B.d.items, all = l.every(x => B.sel.has(x.p)); for (const x of l) all ? B.sel.delete(x.p) : B.sel.set(x.p, x); changed() },
  brgive() { const l = [...B.sel.keys()]; if (!l.length) return; if (B.run) return toast('Files are being brought in already'); shut(); start(l) },
  brstop() { B.stop = true; ask({ do: 'enough' }).catch(say) },
  brbad() { B.bad = !B.bad; changed() },
  brok() { B.end = null; changed() },
}
export const BRIN = { brq: v => { B.q = v; clearTimeout(go.t); go.t = setTimeout(() => B.d && go(B.d.at, v.trim()), 200) } }
document.addEventListener('keydown', e => {
  if (!B.on) return
  if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); shut() }
  if (e.key === 'Backspace' && !$('brq')?.value && B.d?.up) { e.preventDefault(); go(B.d.up) }
}, true)
