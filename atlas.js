// The map of a project: its files as points, what leans on what as lines. Press one to read what it is for, what it holds and what a change to it reaches.
import { get, h, icon, toast } from './core.js?v=d3e30099f3'
import { S, changed } from './store.js?v=7a4e8536ff'
import { net } from './net.js?v=c4f1f7acf2'

export const M = { repo: '', d: null, busy: false, at: '', one: null, bad: '', q: '' }
const enc = encodeURIComponent, name = p => p.replace(/[\\/]+$/, '').split(/[\\/]/).pop()
export const repos = () => S.settings?.repos || []
/** Shows the map of a project. */
export const mapOf = v => { if (M.repo !== v) load(v) }
async function load(repo) {
  Object.assign(M, { repo, d: null, busy: true, at: '', one: null, bad: '' }); changed()
  const d = await get('atlas?repo=' + enc(repo)).catch(e => ({ bad: e.message }))
  if (M.repo !== repo) return
  M.busy = false; d.bad ? M.bad = d.bad : M.d = d; changed()
}
async function open(id) {
  if (!id) { M.at = ''; M.one = null; return changed() }
  M.at = id; M.one = null; changed()
  const d = await get(`atlas?repo=${enc(M.repo)}&at=${enc(id)}`).catch(e => { toast(e.message, true) })
  if (M.at === id && d) { M.one = d; changed() }
}
const layers = () => { const n = new Map(); for (const x of M.d.nodes) n.set(x.layer, (n.get(x.layer) || 0) + 1); return [...n].sort((a, b) => b[1] - a[1]).map(x => x[0]) }
const TONE = ['#d9552f', '#4766d6', '#23936c', '#b07d1e', '#8659c4', '#c2447f', '#2b8aa8']
const row = p => h`<button class="mp-r" data-act="mapat" data-id="${p}" data-k="${p}" title="${p}"><span class="cut">${p.split('/').pop()}</span>${p.includes('/') ? h`<small class="cut">${p.slice(0, p.lastIndexOf('/'))}</small>` : ''}</button>`
const part = (w, l, f = row) => l?.length ? h`<section data-k="${w}"><h3>${w}<small class="num">${l.length}</small></h3>${l.slice(0, 30).map(f)}</section>` : ''
function about() {
  const n = M.d.nodes.find(x => x.id === M.at), o = M.one
  if (!n) return h`<h2>${name(M.repo)}</h2><p class="mp-s">${M.d.nodes.length} files, ${M.d.parts} parts</p>
    <ul class="mp-l">${layers().slice(0, 7).map((l, i) => h`<li data-k="${l}"><i style="background:${TONE[i]}"></i>${l}</li>`)}</ul>
    <section data-k="tour"><h3>Start here</h3>${M.d.tour.map(([p, why], i) => h`<button class="mp-r mp-t" data-act="mapat" data-id="${p}" data-k="${p}"><b class="num">${i + 1}</b><span class="cut">${p.split('/').pop()}</span><small>${why}</small></button>`)}</section>`
  return h`<div class="mp-h"><h2 class="cut" title="${n.id}">${n.name}</h2><button class="tool" data-act="mapat" data-id="" aria-label="Back to the whole" title="Back to the whole">${icon('x')}</button></div><p class="mp-s">${n.says || n.layer}</p>
    ${o ? h`${part('Holds', o.holds, x => h`<div class="mp-r" data-k="${x[2]}${x[0]}" title="${x[3]}"><span class="cut">${x[0]}</span><small class="num">${x[2]}</small></div>`)}${part('Uses', o.uses)}${part('Used by', o.used)}${part('A change reaches', o.reach)}` : h`<i class="spin"></i>`}`
}
export function mapPage() {
  if (M.bad) return h`<div class="vgraph"><p class="mp-none">${M.bad}</p></div>`
  return h`<div class="vgraph mp-0"><div class="mp-c">${M.d ? h`<canvas id="vmap" data-own data-k="vmap" role="img" aria-label="The map of ${name(M.repo)}"></canvas>` : h`<div class="mp-none"><i class="spin"></i></div>`}<div class="mp-top"><label class="bq">${icon('search')}<input type="text" data-in="mapfind" id="mapfind" value="${M.q}" placeholder="Find a file" aria-label="Find a file" autocomplete="off"></label></div></div>${M.d ? h`<aside class="mp-a" data-k="mpa${M.at}">${about()}</aside>` : ''}</div>`
}
export function drawMap() {
  const el = document.getElementById('vmap'); if (!el || !M.d) return
  const l = layers()
  net(el, M.repo + M.d.sign + M.at, () => ({ nodes: M.d.nodes.map(n => ({ id: n.id, name: n.name, tone: l.indexOf(n.layer) < 7 ? l.indexOf(n.layer) : null, on: n.id === M.at, says: n.says })), links: M.d.edges }), { open: id => open(id) }).find(M.q)
}
export const MAPACT = { mapat: (e, d) => open(d.id) }
export const MAPIN = { mapfind: v => { M.q = v; document.getElementById('vmap')?._net?.find(v) } }
