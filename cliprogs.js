// The bundled program list, with a small question before the local installer runs.
import { get, h, icon, post, toast } from './core.js?v=6fda234961'
import { S, agent, changed, taps } from './store.js?v=c024a580d3'
import { cover } from './cover.js?v=b68f39b08b'
import { KIND, emblem, emblems } from './emblem.js?v=96ca7635f2'
import { SIGN, SIGNOF } from './progsigns.js?v=44ed1f4507'
import { line } from './shop.js?v=1e56a05862'
import { SHORT, TICK } from './skills.js?v=8388e1888e'

const CP = { rows: null, kind: '', ask: '', copy: '', error: '', loading: false, again: false, stale: true, at: 0, pending: new Set() }
const cliViewOpen = () => location.hash === '#/skills/programs'
// The same twelve kinds as in the shop.
const cliKinds = {
  computer: 'automation debugging devops devtools network storage',
  space: '3d gamedev',
  art: 'design diagrams graphics image',
  media: 'audio music streaming video',
  papers: 'office',
  data: 'database data-science finance',
  research: 'science scientific search',
  writing: 'knowledge knowledge-management',
  plan: 'productivity project-management',
  links: 'communication web',
  code: 'ai generation testing',
}
const cliKind = Object.fromEntries(Object.entries(cliKinds).flatMap(([kind, values]) => values.split(' ').map(v => [v, kind])))
const kindIs = x => cliKind[x.kind] || 'code'

async function loadCliPrograms() {
  if (!S.cliprogs || S.lost) return
  if (CP.loading) { CP.again = true; return }
  CP.loading = true; CP.stale = false
  try { CP.rows = await get('cliprogs'); CP.error = '' } catch (e) { CP.error = e.message }
  CP.loading = false
  if (CP.again) { CP.again = false; loadCliPrograms() }
  changed()
}

addEventListener('hashchange', () => {
  if (!cliViewOpen()) { CP.ask = ''; CP.copy = ''; CP.stale = true }
})

taps.add(m => {
  if (m.type !== 'cliprogs' || !S.cliprogs) return
  if (m.added) toast(`${agent(m.by).name} can work ${m.added.replace(/ CLI$/, '')} now`, false, cliViewOpen() ? undefined : ['See', () => { location.hash = '#/skills/programs' }])
  if (m.request && !cliViewOpen()) toast('An agent requested a program', false, ['See Programs', () => { location.hash = '#/skills/programs' }])
  if (cliViewOpen()) loadCliPrograms()
  else CP.stale = true
})

/** Its own sign where it has one, else a pattern made of its name. */
const sign = x => { const m = SIGN[SIGNOF[x.id]]; return m ? h`<svg class="cpg" viewBox="0 0 24 24" aria-hidden="true"><path fill="${m[0]}" d="${m[1]}"/></svg>` : cover({ name: x.title, text: x.say }) }
const tint = x => SIGN[SIGNOF[x.id]]?.[0] || KIND[kindIs(x)][1]
const plain = t => t.replace(/ CLI$/, '')
/** One program as a line. Agents add what they need by themselves; only a script of a package's own is asked about, in the line itself. */
function cliRow(x) {
  const st = x.status || {}, wait = CP.pending.has(x.id), asks = !x.here && !st.say && (st.scripts || CP.ask === x.id && x.fetch)
  const tell = asks ? h`<span class="cp-ask">${st.scripts ? 'Its installer wants to run a script of its own' : h`Adds <b>${x.fetch.package}</b> from ${x.fetch.source.replace(/^https:\/\/github\.com\/([^/]+\/[^/#@]+?)(\.git)?([#@].*)?$/, '$1 on GitHub')}`}</span>`
    : CP.copy === x.id ? h`<code>${x.command}</code>` : st.bad && !x.here ? h`<span class="cp-bad" role="status">${st.bad}</span>` : st.say ? h`<span role="status">${st.say}</span>` : h`<span>${line(x.say, 96)}</span>`
  return h`<div class="shop-r cp-r" data-k="${x.id}" style="--kc:${tint(x)}"><span class="shop-i">${sign(x)}</span><span class="shop-t"><b class="cut">${x.home ? h`<a href="${x.home}" target="_blank" rel="noreferrer">${plain(x.title)}</a>` : plain(x.title)}</b>${tell}</span>
    <span class="cp-e">${asks ? h`<button class="btn go" data-act="clipadd" data-id="${x.id}" ${wait ? 'disabled' : ''}>${st.scripts ? 'Allow' : 'Add'}</button>`
    : st.say ? h`<i class="spin"></i><button class="tool" data-act="clipstop" data-id="${x.id}" aria-label="Stop" title="Stop" ${wait ? 'disabled' : ''}>${icon('x')}</button>`
    : x.ready ? h`<button class="tool cp-x" data-act="clipremove" data-id="${x.id}" aria-label="Remove ${x.title}" title="Remove" ${wait ? 'disabled' : ''}>${icon('trash')}</button><span class="shop-in" title="Agents can work it">${TICK}</span>`
    : x.here ? h`<span class="shop-in" title="On this computer">${TICK}</span>`
    : x.fetch ? h`<button class="shop-get" data-act="clipask" data-id="${x.id}">${st.bad ? 'Again' : 'Get'}</button>`
    : h`<button class="tool" data-act="clipcopy" data-id="${x.id}" aria-label="Copy the command" title="It is installed another way: copy the command">${icon('copy')}</button>`}</span></div>`
}
const FRONT = { blender: 'Say what you want to see. An agent models it, lights it and renders it.', zotero: 'An agent finds, files and cites the papers in your own library.', gimp: 'Crop, retouch and export a whole folder of pictures in one sentence.', qgis: 'A table of places becomes a finished map.', obsidian: 'An agent reads, links and tidies the vault you already have.' }
const starOf = id => CP.rows.find(x => x.id === id)
/** One program large: its sign, printed in points. Nothing has to be pressed: an agent adds it when you ask for such work. */
function front() {
  const l = Object.keys(FRONT).map(starOf).filter(Boolean), x = l[CP.at % l.length]; if (!x) return ''
  return h`<section class="shop-1 cp-1" data-k="first" style="--kc:${tint(x)}"><div class="shop-1t" data-k="${x.id}"><h2>${plain(x.title)}</h2><span class="shop-1w">${FRONT[x.id]}</span>
      <div class="shop-1b"><button class="btn go" data-act="cliptry" data-id="${x.id}">Try it</button>${x.here ? h`<span class="shop-by">${TICK}</span>` : ''}</div></div>
    <canvas class="cp-p" data-own data-k="p${x.id}" data-sign="${SIGNOF[x.id] || ''}" aria-hidden="true"></canvas>
    <nav aria-label="More to see">${l.map((y, j) => h`<button data-act="clipat" data-v="${j}" data-k="${j}" aria-pressed="${CP.at % l.length === j}" aria-label="${y.title}"><i></i></button>`)}</nav></section>`
}
const waits = () => h`<div class="shop" aria-label="Loading"><div class="shop-1 wait"></div><div class="shop-l">${Array.from({ length: 9 }, (_, i) => h`<div class="shop-r wait" data-k="w${i}"><span class="shop-i"></span><span class="shop-t"><i style="width:${40 + i * 17 % 30}%"></i><i style="width:${70 + i * 13 % 25}%"></i></span></div>`)}</div></div>`
const head = (t, end = '') => h`<header class="shop-h"><h2>${t}</h2>${end}</header>`

export function cliPrograms(query) {
  if (S.lost) CP.stale = true
  else if (CP.stale) loadCliPrograms()
  if (CP.error && !CP.rows) return h`<div class="none1 sk8"><p>${CP.error}</p><button class="btn" data-act="clipretry">Try again</button></div>`
  if (!CP.rows) return waits()
  setTimeout(print); emblems()
  const q = query.toLowerCase().trim(), l = [...CP.rows].sort((a, b) => !!SIGNOF[b.id] - !!SIGNOF[a.id] || a.title.localeCompare(b.title)), list = a => h`<div class="shop-l">${a.map(cliRow)}</div>`
  if (q) { const a = l.filter(x => q.split(/\s+/).every(w => [x.id, x.title, x.say, x.kind, KIND[kindIs(x)][0]].join(' ').toLowerCase().includes(w))); return a.length ? h`<div class="shop" data-k="found"><section>${list(a)}</section></div>` : h`<div class="none1 sk8"><p>No program by that name.</p></div>` }
  const order = ['art', 'media', 'space', 'research', 'papers', 'writing', 'data', 'computer', 'links', 'plan', 'code'].filter(k => l.some(x => kindIs(x) === k)), strip = h`<div class="skk ${CP.kind ? 'one' : ''}" role="group" aria-label="Kinds">${order.map(k => h`<button data-act="clipkind" data-v="${k}" data-k="${k}" aria-pressed="${CP.kind === k}" title="${KIND[k][0]}" style="--kc:${KIND[k][1]}">${emblem(k, 'em2')}<span><b>${SHORT[k]}</b></span></button>`)}</div>`
  if (CP.kind) return h`<div class="shop" data-k="kind">${strip}<section>${head(KIND[CP.kind][0])}${list(l.filter(x => kindIs(x) === CP.kind))}</section></div>`
  const got = l.filter(x => x.here || x.status || x.asked)
  return h`<div class="shop" data-k="front">${front()}${strip}
    ${got.length ? h`<section data-k="got">${head('On this computer')}${list(got)}</section>` : ''}
    ${order.map(k => [k, l.filter(x => kindIs(x) === k)]).map(([k, a]) => h`<section data-k="s${k}">${head(KIND[k][0], a.length > 6 ? h`<button class="shop-m" data-act="clipkind" data-v="${k}">See all</button>` : '')}${list(a.slice(0, 6))}</section>`)}</div>`
}

/** The sign of the one shown large, as points of ink with light passing over them; they come together when it changes. */
let shown = '', t0 = 0, raf = 0
function print() {
  const el = document.querySelector('.cp-p'); if (!el || raf) return
  const id = el.dataset.sign; if (!SIGN[id]) return
  if (shown !== id) { shown = id; t0 = performance.now() }
  const n = 58, c = document.createElement('canvas'); c.width = c.height = n * 4; const q = c.getContext('2d', { willReadFrequently: true }); q.scale(n / 6, n / 6); q.fill(new Path2D(SIGN[id][1])); const d = q.getImageData(0, 0, n * 4, n * 4).data, pts = []
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { let a = 0; for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) a += d[((y * 4 + j) * n * 4 + x * 4 + i) * 4 + 3]; a /= 4080; if (a > .12) pts.push([(x + .5) / n - .5, (y + .5) / n - .5, a, Math.sin(x * 12.9 + y * 78.2) * 43758.5 % 1]) }
  const calm = matchMedia('(prefers-reduced-motion:reduce)').matches, g = el.getContext('2d'); let last = 0
  const go = t => {
    raf = 0; if (!el.isConnected || el.dataset.sign !== id) return void setTimeout(print)
    if (document.hidden || t - last < 30) return void (raf = requestAnimationFrame(go)); last = t
    const k = Math.min(2, devicePixelRatio || 1), W = el.clientWidth, H = el.clientHeight, size = Math.min(W * .8, H * .74), step = size / n
    if (el.width !== Math.round(W * k) || el.height !== Math.round(H * k)) { el.width = Math.round(W * k); el.height = Math.round(H * k) }
    g.setTransform(k, 0, 0, k, 0, 0); g.clearRect(0, 0, W, H); g.fillStyle = SIGN[id][0]
    const come = calm ? 1 : Math.min(1, (t - t0) / 900), turn = calm ? 0 : Math.sin(t / 2600) * .45, cs = Math.cos(turn), sn = Math.sin(turn), lx = Math.sin(t / 1900) * .45
    for (const layer of [2, 1, 0]) for (const [x, y, a, z] of pts) {
      const e = 1 - (1 - Math.min(1, Math.max(0, come * 1.6 - Math.abs(z) * .6))) ** 3, p = 1 + (x * sn - layer * .02) * .35, X = x * cs + layer * .05 * sn, light = Math.max(0, 1 - Math.hypot(x - lx, y + .25) * 1.5)
      const s = step * (.26 + .24 * a - (layer ? 0 : .2 * light)) * p * e; if (s < .2) continue
      g.globalAlpha = (layer ? .16 : .95) * e; g.beginPath(); g.arc(W / 2 + X * size * p + (1 - e) * z * 130, H / 2 + y * size * p + (1 - e) * 50, s, 0, 6.29); g.fill()
    }
    g.globalAlpha = 1; if (!calm) raf = requestAnimationFrame(go)
  }
  raf = requestAnimationFrame(go)
}

async function sendCliAction(id, action) {
  if (CP.pending.has(id)) return
  const scripts = action === 'add' && CP.rows?.find(x => x.id === id)?.status?.scripts === true
  CP.pending.add(id); changed()
  try {
    await post('cliprogs', { id, do: action, scripts })
    if (action === 'add' && CP.ask === id) CP.ask = ''
  } catch (e) { toast(e.message, true) }
  finally { CP.pending.delete(id); loadCliPrograms(); changed() }
}

export const CLIPACT = {
  clipkind(e, d) { CP.kind = CP.kind === d.v ? '' : d.v; CP.ask = ''; changed(); document.getElementById('main')?.scrollTo(0, 0) },
  clipat(e, d) { CP.at = +d.v; changed() },
  /** The words for a first job; you finish the sentence. */
  cliptry(e, d) { localStorage.setItem('draft:new', { blender: 'With Blender, make ', zotero: 'In my Zotero library, ', gimp: 'With GIMP, ', qgis: 'With QGIS, make a map of ', obsidian: 'In my Obsidian vault, ' }[d.id] || ''); location.hash = '#/new' },
  clipretry: loadCliPrograms,
  clipask(e, d) { CP.ask = d.id; changed() },
  clipadd(e, d) { if (CP.ask === d.id || CP.rows?.find(x => x.id === d.id)?.status?.scripts) return sendCliAction(d.id, 'add') },
  clipstop: (e, d) => sendCliAction(d.id, 'stop'),
  clipremove: (e, d) => sendCliAction(d.id, 'remove'),
  async clipcopy(e, d) {
    const command = CP.rows?.find(x => x.id === d.id)?.command
    if (!command) return
    try { await navigator.clipboard.writeText(command); toast('Command copied') }
    catch { CP.copy = d.id; changed() }
  },
}
