// Python, R and LaTeX for research: what is on this computer, every package in it, and a full set of ANTOPIA's own at one press.
import { get, h, icon, post, toast } from './core.js?v=d3e30099f3'
import { S, changed, taps } from './store.js?v=62200dc351'

export const L = { d: null, at: 0, open: '', q: '', all: false }
let busy = false
export async function loadLab(again) {
  if (busy || !again && L.d && Date.now() - L.at < 60000) return
  busy = true; L.at = Date.now()
  L.d = await get('lab').catch(() => L.d || { found: [], sets: [] }); busy = false; changed()
}
taps.add(m => { if (m.type === 'lab' && location.hash.startsWith('#/data/lab')) loadLab(true) })
const NAME = { python: 'Python', r: 'R', latex: 'LaTeX', pandoc: 'Pandoc', quarto: 'Quarto', julia: 'Julia', node: 'Node.js' }, SHOWN = 24
const mine = x => x.own ? 'Research set' : /anaconda|miniconda|miniforge/i.test(x.at) ? 'Anaconda' : ''
const size = mb => mb > 999 ? `${(mb / 1000).toFixed(1)} GB` : `${mb} MB`
const btn = (act, w, more = '') => h`<button class="btn" data-act="${act}" ${more}>${w}</button>`
function line(s) {
  const g = s.doing
  if (g && !g.bad) return h`<span class="lab1"><i><em style="width:${Math.round(g.at * 100)}%"></em></i><b class="num">${Math.round(g.at * 100)}%</b><small>${g.say}</small></span>${btn('labstop', 'Stop', h`data-id="${s.id}"`)}`
  return s.ready ? h`<span class="pf7">Ready</span>${btn('labdrop', L.sure === s.id ? 'Remove it?' : 'Remove', h`data-id="${s.id}"`)}` : h`${g?.bad ? h`<span class="pf7 path" title="${g.bad}">${g.bad}</span>` : ''}${btn('labget', g?.bad ? 'Try again' : `Get it, ${size(s.mb)}`, h`data-id="${s.id}"`)}`
}
export function labPage(r) {
  loadLab()
  if (!L.d) return [['', [r('Looking', '', h`<i class="spin"></i>`)]]]
  const { found, sets } = L.d, i = Math.min(found.findIndex(x => x.at === L.open) + 1 || 1, found.length) - 1, x = found[i], q = L.q.trim().toLowerCase()
  const pk = x ? x.pk.filter(p => !q || p[0].toLowerCase().includes(q)) : [], few = !q && !L.all && pk.length > SHOWN ? pk.slice(0, SHOWN) : pk
  return [['Ready-made sets', sets.map(s => r(s.name, s.holds.join(' '), line(s), { lead: '', end: s.holds.slice(0, 4).join(', ') + (s.holds.length > 4 ? ` and ${s.holds.length - 4} more` : '') }))],
    ['On this computer', found.length ? [r('', 'packages python r latex', h`<div class="lab2"><div class="lab3" role="tablist">${found.map((f, k) => h`<button role="tab" data-act="labopen" data-at="${f.at}" data-k="${f.at}" aria-selected="${k === i}" title="${f.at}"><b>${NAME[f.kind]}</b> <span class="num">${f.v}</span>${mine(f) ? h`<small>${mine(f)}</small>` : ''}</button>`)}</div>
      ${x.pk.length ? h`<label class="bq">${icon('search')}<input type="text" id="labq" data-in="labq" value="${L.q}" placeholder="${`Search ${x.pk.length} packages`}" aria-label="Search the packages" autocomplete="off"></label><div class="lab4">${few.map(([n, v]) => h`<div data-k="${n}"><span class="cut">${n}</span><small class="num cut">${v}</small></div>`)}</div>${few.length < pk.length ? h`<button class="lab5" data-act="laball">Show all ${pk.length}</button>` : ''}` : h`<p class="mute">${x.at}</p>`}</div>`, { wide: true })] : [r('None found', '', '')]]]
}
const ask = (what, id) => post('research', { do: what, id }).then(d => { L.d = d.lab; changed() }).catch(e => toast(e.message, true))
export const LABACT = {
  labget: (e, d) => ask('start', d.id), labstop: (e, d) => ask('stop', d.id), labopen(e, d) { Object.assign(L, { open: d.at, q: '', all: false }); changed() }, laball() { L.all = true; changed() },
  labdrop(e, d) { if (L.sure === d.id) { L.sure = ''; ask('drop', d.id) } else { L.sure = d.id; changed(); setTimeout(() => { if (L.sure === d.id) { L.sure = ''; changed() } }, 4000) } }
}
export const LABIN = { labq: v => { L.q = v; changed() } }
