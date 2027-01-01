// The workbench under Pheromones: cells of Python, R and text over what is kept, with every name that is set, every table and what is installed beside them. You and an AI write into the same one.
import { TOKEN, get, h, icon, post, toast } from './core.js?v=06a6512a7f'
import { changed, mark, taps } from './store.js?v=4742d021c3'
import { L as LAB, loadLab } from './lab.js?v=26900a9dfb'
import { closeHelp, editor, keys, paint, setHelp } from './code.js?v=2e3ff02a53'
import { md } from './mdown.js?v=4881168421'

export const W = { d: null, lang: localStorage.benchlang || 'python', code: localStorage.benchcode || '', at: '', side: 'names', cur: '', docs: [], doc: '', dock: localStorage.benchdock ?? 'console', high: +localStorage.benchhigh || 0, by: {}, sheets: {}, edit: '' }
const $ = id => document.getElementById(id), here = () => location.hash.startsWith('#/data/lab'), fail = e => toast(e.message, true), field = id => document.querySelector(`.c-in[data-bn="${id}"]`)
/** Set by mind.js: gives a wish in plain words to an AI. */
export const ASK = { say: null }
const book = () => W.d?.books?.find(b => 'b:' + b.name === W.doc), cur = () => (book() || W.d)?.cells || [], name0 = () => book()?.name || '', on = k => W.d.on[book() && k !== undefined ? name0() + '/' + k : k]
const send = b => post('bench', 'doc' in b ? b : { ...b, doc: name0() })
let asking = false, again = false
export async function loadBench() {
  if (asking) { again = true; return }
  asking = true
  try { W.d = await get('bench'); W.gone = false } catch (e) { W.gone = true; W.d ||= { cells: [], files: [], on: {} } } finally { asking = false }
  if (again) { again = false; loadBench() }
  changed()
}
async function loadRuns() { try { W.runs = await post('bench', { do: 'runs' }) } catch { W.runs ||= { list: [] } } changed() }
taps.add(m => { if (m.type === 'runs' && W.side === 'runs' && here()) loadRuns(); if (m.type === 'bench' && (here() || W.d)) loadBench(); if (m.type === 'lab' && here()) loadLab(true) })
setHelp((lang, code, line, col) => send({ do: 'complete', lang, code, line, col }))
export const fig = f => {
  const path = '/api/bench?file=' + encodeURIComponent(f)
  return globalThis.tourAsset?.(path) || path
}
const NAME = { python: 'Python', r: 'R', text: 'Text', ask: 'Ask AI' }, size = n => n > 1048576 ? (n / 1048576).toFixed(1) + ' MB' : n > 1024 ? Math.round(n / 1024) + ' KB' : n + ' B'
const busy = c => c.state === 'runs' || c.state === 'waits', short = v => { const n = Number(v); return v === '' || !isFinite(n) || Number.isInteger(n) ? v : Math.abs(n) >= 1e6 || Math.abs(n) < 1e-3 && n ? n.toExponential(3) : String(+n.toFixed(Math.abs(n) >= 100 ? 2 : 4)) }
const isNum = (d, i) => d.about?.[i] ? d.about[i].num : d.rows.length && d.rows.every(r => r[i] === '' || isFinite(Number(r[i])))
/** A table to look at: what each column holds on top, a press on it sorts. */
function sheet(d, id, all) {
  const s = W.by[id], rows = [...d.rows]
  if (s) { const n = isNum(d, s.i); rows.sort((a, b) => ((a[s.i] === '') - (b[s.i] === '')) || (n ? a[s.i] - b[s.i] : a[s.i].localeCompare(b[s.i], undefined, { numeric: true })) * s.up) }
  const most = all ? 500 : 200
  return h`<div class="gr" tabindex="0"><table><thead><tr><th></th>${d.cols.map((c, i) => { const a = d.about?.[i], top = a?.bins ? Math.max(...a.bins) : 0; return h`<th data-n="${isNum(d, i) ? 1 : ''}"><button data-act="bnsort" data-id="${id}" data-i="${i}"><b>${c.trim() || '#'}</b>${s?.i === i ? icon(s.up > 0 ? 'up' : 'down') : ''}</button>${a ? a.num ? h`<svg viewBox="0 0 84 22" width="84" height="22" aria-hidden="true">${a.bins.map((n, k) => h`<rect x="${k * 6}" y="${22 - Math.max(n ? 1.5 : 0, n / top * 21)}" width="5" height="${Math.max(n ? 1.5 : 0, n / top * 21)}"/>`)}</svg><small class="num">${short(String(a.lo))} – ${short(String(a.hi))}</small>` : h`<span class="gr-k">${a.top.slice(0, 2).map(([w, n]) => h`<i style="--w:${Math.round(n / d.n * 100)}%" title="${w}: ${n}">${w}</i>`)}</span><small class="num">${a.kinds} kinds</small>` : ''}${a?.gone ? h`<small class="gr-g num">${a.gone} missing</small>` : ''}</th>` })}</tr></thead>
    <tbody>${rows.slice(0, most).map((r, k) => h`<tr><td class="num">${k + 1}</td>${d.cols.map((c, i) => h`<td data-n="${isNum(d, i) ? 1 : ''}" title="${r[i]}">${isNum(d, i) ? short(r[i]) : r[i]}</td>`)}</tr>`)}</tbody></table></div>`
}
function told(c) {
  const out = c.out.replace(/\s+$/, '')
  return out.split(/\x1f(\d+)\x1f/).map((s, i) => {
    if (i % 2 === 0) return s.trim() ? h`<pre class="bn-o" data-k="o${i}">${s.replace(/^\n+|\s+$/g, '')}</pre>` : ''
    const t = c.tabs?.[+s]; if (!t) return ''
    const key = t.name + c.t, d = W.sheets[key]
    if (!d) { W.sheets[key] = { cols: [], rows: [] }; post('bench', { do: 'sheet', name: t.name }).then(x => { W.sheets[key] = { ...x, about: null }; changed() }).catch(() => {}) }
    return h`<div class="bn-tab" data-k="t${s}">${d ? sheet(d, key) : ''}<small class="num">${t.rows.toLocaleString()} rows, ${t.cols} columns${t.rows > 200 ? ', the first 200 here' : ''}</small></div>`
  })
}
const tool = (act, ic, w, id = '', more = '') => h`<button class="tool" data-act="${act}" data-id="${id}" aria-label="${w}" title="${w}" ${more}>${icon(ic)}</button>`
const out = c => h`${busy(c) ? h`<i class="bn-w" aria-label="Running"></i>` : ''}${c.out.trim() ? told(c) : ''}${c.figs.length && !busy(c) ? h`<div class="bn-f">${c.figs.map(f => h`<a href="${fig(f)}" target="_blank" data-k="${f}"><img src="${fig(f)}&t=${c.t}" alt="Figure" loading="lazy"></a>`)}</div>` : ''}`
function cell(c, i) {
  const on = busy(c), text = c.lang === 'text'
  if (text && W.edit !== c.id) return h`<article class="bn-c bn-text" data-k="${c.id}" id="bn${c.id}"><div class="md" data-act="bnedit" data-id="${c.id}">${md(c.code)}</div><span class="bn-t">${tool('bnup', 'up', 'Up', c.id)}${tool('bndown', 'down', 'Down', c.id)}${tool('bndrop', 'trash', 'Take it away', c.id)}</span></article>`
  return h`<article class="bn-c" data-k="${c.id}" id="bn${c.id}" data-s="${c.state}" ${W.cur === c.id ? 'data-cur' : ''}><div class="bn-code">
      <button class="bn-n" data-act="${on ? 'bnstop' : 'bnrun'}" data-id="${c.id}" aria-label="${on ? 'Stop' : 'Run'}" title="${on ? 'Stop' : 'Run (Shift Enter)'}">${icon(on ? 'stop' : 'play')}</button>
      ${editor({ lang: c.lang, line: c.line, attrs: h`data-bn="${c.id}" data-now="${c.code}"` })}
      <span class="bn-t">${c.state === 'bad' ? tool('bnfix', 'pen', 'Let AI repair it', c.id) : tool('bnwhy', 'chat', 'Ask AI about it', c.id)}${tool('bnup', 'up', 'Up', c.id)}${tool('bndown', 'down', 'Down', c.id)}${tool('bndrop', 'trash', 'Take it away', c.id)}</span>
      <footer class="num">${c.state === 'ok' ? h`<span class="ok">${icon('check')}</span>` : c.state === 'bad' ? h`<span class="bad">${icon('x')}</span>` : ''}${text ? '' : h`<span>${on ? c.state === 'waits' ? 'Next' : 'Running' : c.state === 'asks' ? 'An AI wrote this' : c.state === 'off' ? 'Not run' : `[${c.n ?? ' '}]  ${c.took ?? ''}${c.took == null ? '' : ' s'}`}</span>`}${c.state === 'asks' ? h`<button data-act="bnrun" data-id="${c.id}">Run it</button>` : ''}${c.match ? h`<button class="bn-m1" data-m="${c.match}" data-act="bnthen" data-id="${c.id}" aria-expanded="${!!W.then?.has(c.id)}">${SAME[c.match]}</button>` : ''}<span class="push">${c.by === 'ai' && !book()?.from ? 'AI, ' : ''}${NAME[c.lang]}</span></footer></div>
    ${text ? '' : h`<div class="bn-out">${c.match && W.then?.has(c.id) ? then(c) : out(c)}</div>`}</article>`
}
const plus = after => h`<div class="bn-add" data-k="a${after}"><button data-act="bnadd" data-after="${after}" aria-label="A cell here" title="A cell here">${icon('plus')}</button></div>`
const raw1 = h`id="bnnew" data-in="bncode"`
const fresh = () => h`<article class="bn-c bn-new" data-k="new" id="bnnewc"><div class="bn-code"><button class="bn-n" data-act="bnnew" aria-label="Run" title="Run (Shift Enter)">${icon('play')}</button>${editor({ lang: W.lang === 'ask' ? 'text' : W.lang, attrs: raw1, hint: { python: 'import pandas as pd', r: 'd <- read.csv("tables/Name.csv")', text: 'What this shows, and why', ask: 'Compare the two groups, draw it, and say how sure it is' }[W.lang] })}
  <footer><span class="bn-g" role="group" aria-label="Kind of cell">${Object.entries(NAME).map(([k, w]) => h`<button data-act="bnlang" data-v="${k}" aria-pressed="${W.lang === k}">${w}</button>`)}</span><span class="push">Shift Enter</span></footer></div></article>`
const EXT = { py: 'python', r: 'r', md: 'text', txt: 'text', csv: 'text', tsv: 'text', json: 'text', tex: 'text', bib: 'text' }, kind = n => EXT[/\.(\w+)$/.exec(n)?.[1].toLowerCase()]
const doc = () => W.docs.find(d => d.id === W.doc)
const middle = l => {
  const d = doc(), i0 = W.after == null ? l.length : W.after === '' ? 0 : l.findIndex(c => c.id === W.after) + 1
  if (d?.d) return h`<div class="bn-l bn-look" data-k="${d.id}">${sheet(d.d, d.id, true)}<footer class="num">${(d.d.size?.[0] ?? d.d.n).toLocaleString()} rows, ${d.d.cols.length} columns${d.d.n > 500 ? ', the first 500 here' : ''}</footer></div>`
  if (d) return h`<div class="bn-l bn-script" data-k="${d.id}">${editor({ lang: kind(d.name) || 'text', attrs: h`data-doc="${d.id}" data-now="${d.text}"` })}</div>`
  return h`<div class="bn-l" id="bnm" data-k="cells${name0()}">${from()}${W.gone ? h`<p class="bn-0">The workbench opens when ANTOPIA has started again.</p>` : ''}${l.slice(0, i0).map((c, i) => h`${cell(c, i)}${i < l.length - 1 ? plus(c.id) : ''}`)}${fresh()}${l.slice(i0).map((c, i) => h`${cell(c, i + i0)}${plus(c.id)}`)}</div>`
}
const SAME = { same: 'Same as then', numbers: 'Other numbers', other: 'Different' }
function from() {
  const b = book(); if (!b?.from) return ''
  const l = b.cells.filter(c => c.was != null), n = k => l.filter(c => c.match === k).length, done = l.filter(c => c.match).length
  return h`<header class="bn-fr" data-k="from"><span class="cut path" title="${b.cwd}">${b.cwd}</span>${b.all > b.cells.length ? h`<span class="num">the last ${b.cells.length} of ${b.all}</span>` : ''}${done ? h`<i class="bn-bar">${['same', 'numbers', 'other'].map(k => h`<u data-m="${k}" style="flex:${n(k)}"></u>`)}<u style="flex:${l.length - done}"></u></i>${Object.entries(SAME).filter(([k]) => n(k)).map(([k, w]) => h`<span class="num" data-m="${k}">${n(k)} ${w.toLowerCase()}</span>`)}` : ''}</header>`
}
/** Then and now, side by side; lines that stand in only one of them are marked. */
function then(c) {
  const a = c.was.replace(/\s+$/, '').split('\n'), b = c.out.replace(/\x1f\d+\x1f/g, '').replace(/\s+$/, '').split('\n'), key = s => s.trim().replace(/\s+/g, ' '), A = new Set(a.map(key)), B = new Set(b.map(key))
  return h`<div class="bn-two">${[['Then', a, B], ['Now', b, A]].map(([w, l, o]) => h`<div><small>${w}</small><pre>${l.slice(0, 400).map(x => h`<span ${x.trim() && !o.has(key(x)) ? 'data-d' : ''}>${x || ' '}</span>`)}</pre></div>`)}</div>`
}
const conLang = () => W.con || (W.lang === 'r' ? 'r' : 'python')
function dock() {
  const log = W.d.log || [], figs = [...cur(), ...log].filter(c => c.figs?.length).sort((a, b) => a.t - b.t).flatMap(c => c.figs.map(f => ({ f, c }))), bad = cur().filter(c => c.state === 'bad'), at = figs.find(x => x.f === W.fig) || figs.at(-1), open = W.dock !== ''
  return h`<section class="bn-d" data-k="dock" style="--h:${!open ? '36px' : W.high ? W.high + 'px' : 'var(--low,230px)'}">${open ? h`<i class="bn-grip" data-bngrip aria-hidden="true"></i>` : ''}<nav role="tablist">${[['console', 'Console', 0], ['plots', 'Plots', figs.length], ['errors', 'Problems', bad.length]].map(([k, w, n]) => h`<button role="tab" data-act="bndock" data-v="${k}" aria-selected="${W.dock === k}">${w}${n ? h`<small class="num">${n}</small>` : ''}</button>`)}<span class="push"></span>${W.dock === 'console' ? h`<span class="bn-g">${['python', 'r'].map(k => h`<button data-act="bncon" data-v="${k}" aria-pressed="${conLang() === k}">${NAME[k]}</button>`)}</span>${log.length ? tool('bnwipe', 'trash', 'Empty the console') : ''}` : ''}${W.dock === 'plots' && at ? h`<a class="tool" href="${fig(at.f)}" download="${at.f.replace('cell-', 'figure-')}" aria-label="Save" title="Save">${icon('dl1')}</a>` : ''}${tool('bnfold', open ? 'down' : 'up', open ? 'Fold away' : 'Open')}</nav>
    ${W.dock === 'console' ? h`<div class="bn-con" id="bncon">${log.map(c => h`<div data-k="${c.id}" data-s="${c.state}"><div class="bn-p1"><i>${c.lang === 'r' ? '>' : '>>>'}</i>${editor({ lang: c.lang, attrs: h`data-show data-now="${c.code}" readonly tabindex="-1"` })}</div>${out(c)}</div>`)}<div class="bn-p1" data-k="in"><i>${conLang() === 'r' ? '>' : '>>>'}</i>${editor({ lang: conLang(), attrs: h`id="bncin"` })}</div></div>` : ''}
    ${W.dock === 'plots' ? at ? h`<div class="bn-pl"><a href="${fig(at.f)}" target="_blank"><img src="${fig(at.f)}&t=${at.c.t}" alt="Figure"></a><div>${figs.map(x => h`<button data-act="bnfig" data-v="${x.f}" data-k="${x.f}" aria-pressed="${x === at}" aria-label="This figure"><img src="${fig(x.f)}&t=${x.c.t}" alt="" loading="lazy"></button>`)}</div></div>` : h`<p class="bn-0">Every figure a cell draws is kept here.</p>` : ''}
    ${W.dock === 'errors' ? bad.length ? h`<div class="bn-er">${bad.map(c => h`<button data-act="bngo" data-id="${c.id}" data-k="${c.id}">${icon('x')}<span class="cut">${c.out.trim().split('\n').at(-1)}</span><small class="num">${NAME[c.lang]}${c.line ? `, line ${c.line}` : ''}</small></button>`)}</div>` : h`<p class="bn-0">No problems.</p>` : ''}</section>`
}
export function benchPage() {
  if (!W.d) { loadBench(); return h`<div class="bn" data-k="bn"></div>` }
  loadLab(); W.d.books ||= []; if (W.doc.startsWith('b:') && !book()) W.doc = ''
  const l = cur(), run = [...l, ...(W.d.log || [])].some(busy), d = doc(), k = d?.text != null ? kind(d.name) : ''
  return h`<div class="bn" data-k="bn"><div class="bn-m"><header class="bn-top"><nav class="bn-tabs" role="tablist"><button role="tab" data-act="bndoc" data-v="" aria-selected="${!W.doc}">${icon('flask')}Analysis</button>${W.d.books.map(b => { const id = 'b:' + b.name, w = b.name.replace(/\.ipynb$/, ''); return h`<span data-k="${id}" class="bn-tb" ${W.doc === id ? 'data-on' : ''}><button role="tab" data-act="bndoc" data-v="${id}" aria-selected="${W.doc === id}">${b.by ? mark(b.by) : icon('flask')}<span class="cut">${w}</span></button><button class="bn-x" data-act="bnshut" data-v="${id}" aria-label="Close ${w}">${icon('x')}</button></span>` })}${W.docs.map(x => h`<span data-k="${x.id}" class="bn-tb" ${x === d ? 'data-on' : ''}><button role="tab" data-act="bndoc" data-v="${x.id}" aria-selected="${x === d}">${icon(x.d ? 'grid' : 'code')}<span class="cut">${x.name}</span></button><button class="bn-x" data-act="bnshut" data-v="${x.id}" aria-label="Close ${x.name}">${icon('x')}</button></span>`)}<button class="tool" data-act="bnscript" aria-label="New script" title="New script">${icon('plus')}</button></nav>
      <span class="bn-ker">${['python', 'r'].map(k => { const o = on(k), v = LAB.d?.found.find(x => x.at === o?.at)?.v; return o ? h`<small title="${o.at + (o.box ? '\nRuns in a closed box: no internet, writes only here' : '')}"><i class="bn-on" ${run ? 'data-at' : ''}></i>${NAME[k]} ${v || ''}</small>` : '' })}</span>
      ${run ? tool('bnstop', 'stop', 'Stop') : k === 'python' || k === 'r' ? tool('bnfile', 'play', 'Run the script (Ctrl Enter runs the line)') : book()?.from ? h`<button class="tool li-w" data-act="bncheck" title="Run it all again and compare with what came out then">${icon('again1')}Check again</button>` : !d ? tool('bnall', 'play', 'Run all from the top, in a fresh start', '', l.length ? '' : 'disabled') : ''}${book()?.from ? '' : tool('bnfresh', 'again1', 'Start Python and R afresh')}${!d ? h`${tool('bnkeep', 'toNote', 'Keep as a note', '', l.length ? '' : 'disabled')}<a class="tool" href="/api/bench?notebook&doc=${encodeURIComponent(name0())}" download aria-label="Save as a Jupyter notebook" title="Save as a Jupyter notebook">${icon('dl1')}</a>${tool('bnclear', W.sure ? 'warn' : 'trash', W.sure ? 'Press again to clear every cell' : 'Clear every cell', '', l.length ? '' : 'disabled')}` : ''}</header>${middle(l)}${dock()}</div>
    <aside class="bn-s"><nav role="tablist">${[['names', 'Variables'], ['files', 'Data'], ['env', 'Packages'], ['runs', 'Agents']].map(([k, w]) => h`<button role="tab" data-act="bnside" data-v="${k}" aria-selected="${W.side === k}">${w}</button>`)}</nav>${SIDE[W.side]()}</aside></div>`
}
const day = t => { const d = new Date(t * 1000), n = new Date(); return d.toDateString() === n.toDateString() ? d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : d.toLocaleDateString('en', { month: 'short', day: 'numeric' }) }
const SIDE = {
  runs() {
    const r = W.runs, q = (W.rq || '').toLowerCase(), l = (r?.list || []).filter(x => !q || (x.title + x.cwd).toLowerCase().includes(q)); if (!r) loadRuns()
    return h`<section data-k="runs">${r?.list.length > 8 ? h`<label class="bq">${icon('search')}<input type="text" data-in="bnrq" value="${W.rq || ''}" placeholder="Search what agents ran" aria-label="Search what agents ran" autocomplete="off"></label>` : ''}${l.slice(0, 80).map(x => h`<button class="bn-r" data-act="bntake" data-id="${x.id}" data-k="${x.id}" title="Open its code as a notebook\n${x.cwd}">${mark(x.by)}<b class="cut">${x.title}</b><small class="num">${W.takes === x.id ? h`<i class="spin"></i>` : day(x.t)}</small><span class="num">${x.n} ${x.langs.includes('r') ? x.langs.length > 1 ? 'Python and R' : 'R' : 'Python'}${x.bad ? `, ${x.bad} failed` : ''}</span></button>`)}${!l.length && !r?.busy ? h`<p class="bn-0">${q ? 'Nothing fits.' : 'Python and R that Codex or Claude Code ran on this computer shows up here.'}</p>` : ''}${r?.busy ? h`<p class="bn-0"><i class="spin"></i></p>` : ''}</section>`
  },
  names() {
    const l = ['python', 'r'].flatMap(k => (on(k)?.vars || []).map(v => [k, v])), two = new Set(l.map(x => x[0])).size > 1
    return h`<section data-k="names">${l.length ? l.map(([k, v]) => h`<button class="bn-v" data-act="${v.grid === '1' ? 'bnsee' : 'bnuse'}" data-lang="${k}" data-v="${v.name}" data-k="${k + v.name}" title="${v.grid === '1' ? 'Look inside' : v.say}"><b class="cut">${v.name}</b><small class="cut">${v.type}${two ? ', ' + NAME[k] : ''}</small><span class="cut num">${v.say || v.size}</span>${v.grid === '1' ? icon('grid') : ''}</button>`) : h`<p class="bn-0">What your cells set shows up here.</p>`}</section>`
  },
  files() {
    return h`<section data-k="files"><button class="bn-i" data-act="bnput">${icon('plus')}<span>Bring in a file or notebook</span></button>${[...(W.d.tables || []).map(x => ({ name: 'tables/' + x, w: x.replace(/\.csv$/, '') })), ...W.d.files].map(x => { const grid = /\.(csv|tsv)$/i.test(x.name); const own = kind(x.name) && !grid; return h`<div class="bn-i" data-k="${x.name}"><button data-act="${x.w || grid ? 'bnread' : own ? 'bnopen' : /\.ipynb$/i.test(x.name) ? 'bnbook' : 'bnuse'}" data-v="${x.name}" title="${x.w || grid ? 'Read it in a new cell' : x.name}">${icon(x.w || grid ? 'grid' : own ? 'code' : /\.ipynb$/i.test(x.name) ? 'flask' : 'file')}<span class="cut">${x.w || x.name}</span></button>${x.size != null ? h`<small class="num">${size(x.size)}</small><a class="tool" href="${fig(x.name)}" download aria-label="Save ${x.name}" title="Save">${icon('dl1')}</a><button class="tool" data-act="bnaway" data-v="${x.name}" aria-label="Take ${x.name} away" title="Take it away">${icon('trash')}</button>` : ''}</div>` })}</section>`
  },
  env() {
    const d = LAB.d; if (!d) return h`<section data-k="env"><i class="spin"></i></section>`
    const want = d.sets.filter(s => !s.ready || s.doing)
    return h`<section data-k="env">${d.found.map(x => { const on = W.at === x.at; return h`<div data-k="${x.at}"><button class="bn-i" data-act="bnenv" data-v="${x.at}" aria-expanded="${on}" title="${x.at}"><span class="cut">${{ latex: 'LaTeX' }[x.kind] || NAME[x.kind] || x.kind}${W.d.on[x.kind]?.at === x.at ? h`<i class="bn-on"></i>` : ''}</span><small class="num">${x.v}</small></button>${on && x.pk.length ? h`<label class="bq">${icon('search')}<input type="text" data-in="bnq" value="${W.q || ''}" placeholder="${x.pk.length} packages" aria-label="Search the packages" autocomplete="off"></label><div class="bn-p">${x.pk.filter(p => !W.q || p[0].toLowerCase().includes(W.q.toLowerCase())).slice(0, 80).map(([n, v]) => h`<p data-k="${n}"><span class="cut">${n}</span><small class="num">${v}</small></p>`)}</div>` : ''}</div>` })}</section>
    ${want.length ? h`<section data-k="sets"><p class="bn-h">Complete sets</p>${want.map(s => { const g = s.doing; return h`<button class="bn-i" data-act="${g && !g.bad ? 'labstop' : 'labget'}" data-id="${s.id}" data-k="${s.id}" title="${g?.bad || s.holds.join(', ')}"><span class="cut">${s.name}</span><small class="num">${g && !g.bad ? Math.round(g.at * 100) + '%' : 'Get, ' + (s.mb > 999 ? (s.mb / 1000).toFixed(1) + ' GB' : s.mb + ' MB')}</small></button>` })}</section>` : ''}`
  },
}
/** After every drawing: a cell holds what was run, except the one you are typing in. */
export function drawBench() {
  const n = $('bnnew'); if (n && !n._on) { n._on = 1; n.value = W.code }
  for (const e of document.querySelectorAll('.c-in')) { if (e.dataset.now != null && e._now !== e.dataset.now && (e._now == null || e.value === e._now || 'show' in e.dataset)) e.value = e._now = e.dataset.now; paint(e) }
  const m = $('bnm'), last = W.d?.cells.at(-1), id = last?.id; if (m && id !== m._last) { const first = m._last === undefined; m._last = id; if (id && (first || W.after == null)) setTimeout(() => m.scrollTo({ top: m.scrollHeight, behavior: first ? 'auto' : 'smooth' }), 60) }
  const c = $('bncon'), sign = W.d?.log?.map(x => x.id + x.state + x.out.length).join(); if (c && c._s !== sign) { c._s = sign; c.scrollTop = c.scrollHeight; setTimeout(() => { c.scrollTop = c.scrollHeight }, 250) }
}
document.addEventListener('focusin', e => { const t = e.target; if (!t.matches?.('.c-in')) return; W.cur = t.dataset.bn || ''; document.querySelectorAll('.bn-c[data-cur]').forEach(x => x.removeAttribute('data-cur')); t.closest('.bn-c')?.setAttribute('data-cur', ''); const k = t.dataset.lang; if (k !== 'text' && W.d && !book() && !on(k) && !W.warm?.[k]) { (W.warm ||= {})[k] = 1; send({ do: 'open', lang: k }).then(d => { W.d = d; changed() }).catch(() => {}) } })
document.addEventListener('keydown', e => {
  const t = e.target; if (!t.matches?.('.c-in')) return
  if (t.id === 'bncin') return consoleKey(e, t)
  if (t.dataset.doc) { if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') { e.preventDefault(); closeHelp(); return e.shiftKey ? BENCHACT.bnfile() : runLine(t) } if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') { e.preventDefault(); keepDoc(t, true); return } keys(e); return }
  if (e.key === 'Enter' && (e.shiftKey || e.ctrlKey || e.metaKey)) { e.preventDefault(); closeHelp(); if (!t.dataset.bn) return BENCHACT.bnnew(); BENCHACT.bnrun(null, { id: t.dataset.bn }); if (e.shiftKey) { const l = [...document.querySelectorAll('#bnm .c-in')]; l[l.indexOf(t) + 1]?.focus() } return }
  if (keys(e)) return
  const l = [...document.querySelectorAll('#bnm .c-in')], i = l.indexOf(t), a = t.selectionStart
  if (e.key === 'ArrowUp' && i > 0 && a === t.selectionEnd && !t.value.slice(0, a).includes('\n')) { e.preventDefault(); l[i - 1].focus(); l[i - 1].setSelectionRange(1e6, 1e6) }
  if (e.key === 'ArrowDown' && i < l.length - 1 && a === t.selectionEnd && !t.value.slice(a).includes('\n')) { e.preventDefault(); l[i + 1].focus(); l[i + 1].setSelectionRange(0, 0) }
}, true)
/** Is this a whole thing to run, or does a bracket still stand open? */
const whole = (s, k) => { const t = s.replace(/("""|\'\'\')[\s\S]*?\1|(["'])(?:\\.|(?!\2)[^\\\n])*\2|#[^\n]*/g, ''); return (t.match(/[([{]/g) || []).length <= (t.match(/[)\]}]/g) || []).length && !(k === 'python' ? /(:|\\)\s*$|:[^\n]*\n(?:.*\n)*[ \t]+\S[^\n]*$/ : /(<-|[+\-*/=,~|&]|\|>|%>%)\s*$/).test(t) }
const history = []; let when = 0
async function say(code, k) { if (!code.trim()) return; W.dock = localStorage.benchdock = 'console'; history.push(code); when = history.length; await doing({ do: 'run', lang: k, code, console: true, doc: '' }) }
function consoleKey(e, t) {
  const v = t.value, k = conLang(), set = s => { e.preventDefault(); t.value = s; paint(t); t.setSelectionRange(s.length, s.length) }
  if (keys.open?.() || e.isComposing) { keys(e); return }
  if (e.key === 'Enter' && !e.shiftKey && (e.ctrlKey || whole(v, k) || /\n\s*$/.test(v))) { e.preventDefault(); closeHelp(); const code = v.replace(/\s+$/, ''); set(''); say(code, k); return }
  if (e.key === 'ArrowUp' && !v.slice(0, t.selectionStart).includes('\n') && when > 0) return set(history[--when])
  if (e.key === 'ArrowDown' && !v.slice(t.selectionStart).includes('\n') && when < history.length) return set(history[++when] || '')
  keys(e)
}
/** The line, or the block it begins, goes to the console; the caret moves on. */
function runLine(t) {
  const k = kind(doc().name), v = t.value, l = v.split('\n'); let a = v.slice(0, t.selectionStart).split('\n').length - 1, b
  if (t.selectionStart !== t.selectionEnd) return say(v.slice(t.selectionStart, t.selectionEnd), k)
  while (a < l.length - 1 && !l[a].trim()) a++
  if (k === 'python') { while (a > 0 && (/^\s/.test(l[a]) || /^(else|elif|except|finally)\b/.test(l[a]))) a--; while (a > 0 && /^@/.test(l[a - 1])) a-- }
  b = a + 1; while (b < l.length && (!whole(l.slice(a, b).join('\n') + (k === 'python' && /^\S/.test(l[b]) ? '\n' : ''), k) && !(k === 'python' && /^\S/.test(l[b]) && !/^(else|elif|except|finally|[)\]}])/.test(l[b]) && whole(l.slice(a, b).join('\n').replace(/:[\s\S]*/, ''), k)) || k === 'python' && /^(\s+\S|(else|elif|except|finally)\b)/.test(l[b]))) b++
  say(l.slice(a, b).join('\n').replace(/\s+$/, ''), k); const p = l.slice(0, b).join('\n').length + 1; t.setSelectionRange(Math.min(p, v.length), Math.min(p, v.length))
}
let saver
function keepDoc(t, now) { const d = W.docs.find(x => x.id === t.dataset.doc); if (!d) return; clearTimeout(saver); const go = () => { d.text = t._now = t.value; post('bench', { do: 'save', name: d.name, text: d.text }).catch(fail) }; now ? go() : saver = setTimeout(go, 700) }
document.addEventListener('input', e => { if (e.target.dataset?.doc) keepDoc(e.target) })
document.addEventListener('focusout', e => { if (e.target.dataset?.doc && e.target.value !== e.target._now) keepDoc(e.target, true) })
document.addEventListener('pointerdown', e => {
  if (e.target.closest?.('.bn-con') && !e.target.closest('textarea,a,button,.gr,pre')) setTimeout(() => $('bncin')?.focus())
  if (!e.target.dataset || !('bngrip' in e.target.dataset)) return
  e.preventDefault(); const y = e.clientY, box = e.target.closest('.bn-d'), h0 = box.offsetHeight, most = box.parentElement.offsetHeight - 160
  const move = m => { W.high = Math.round(Math.max(110, Math.min(most, h0 + y - m.clientY))); box.style.setProperty('--h', W.high + 'px') }, up = () => { removeEventListener('pointermove', move); removeEventListener('pointerup', up); localStorage.benchhigh = W.high }
  addEventListener('pointermove', move); addEventListener('pointerup', up)
})
const openDoc = d => { const i = W.docs.findIndex(x => x.id === d.id); i < 0 ? W.docs.push(d) : W.docs[i] = d; W.doc = d.id; changed() }
const doing = async b => { try { W.d = await send(b); changed(); return W.d } catch (e) { fail(e) } }
const put = s => { const n = $('bnnew'); if (!n) return; n.value = W.code = localStorage.benchcode = s; paint(n); n.focus(); n.setSelectionRange(s.length, s.length); n.closest('.bn-c').scrollIntoView({ block: 'nearest', behavior: 'smooth' }) }
const lang = () => W.lang === 'r' ? 'r' : 'python', back = () => { if (W.doc && !book()) { W.doc = ''; changed() } }
const about = (d, say) => { const c = cur().find(c => c.id === d.id); ASK.say?.(say, c.code + (c.out.trim() ? '\n\n' + c.out.replace(/\x1f\d+\x1f/g, '(table)').trim().slice(-1500) : '')) }
export const BENCHACT = {
  bnlang(e, d) { W.lang = localStorage.benchlang = d.v; closeHelp(); changed(); $('bnnew')?.focus() },
  async bnnew() {
    const n = $('bnnew'), code = n?.value || ''; if (!code.trim()) return n?.focus()
    if (W.lang === 'ask') { ASK.say?.(code, '', true); n.value = W.code = localStorage.benchcode = ''; return paint(n) }
    if (await doing({ do: 'run', lang: W.lang, code, ...(W.after != null ? { after: W.after } : {}) })) { n.value = W.code = localStorage.benchcode = ''; W.after = null; paint(n); changed(); requestAnimationFrame(() => $('bnnew')?.focus()) }
  },
  async bnrun(e, d) { const c = cur().find(c => c.id === d.id), t = field(d.id); if (!c || !t) return; const code = t.value; t._now = code; if (c.lang === 'text') W.edit = ''; return doing({ do: 'run', id: c.id, lang: c.lang, code }) },
  bnedit(e, d) { if (e.target.closest('a')) return; W.edit = d.id; changed(); requestAnimationFrame(() => field(d.id)?.focus()) },
  bnadd(e, d) { W.after = d.after; changed(); requestAnimationFrame(() => $('bnnew')?.focus()) },
  bnstop: () => doing({ do: 'stop' }), bnall: () => doing({ do: 'all' }), bndrop: (e, d) => doing({ do: 'drop', id: d.id }), bnup: (e, d) => doing({ do: 'move', id: d.id, n: -1 }), bndown: (e, d) => doing({ do: 'move', id: d.id, n: 1 }),
  bndoc(e, d) { W.doc = d.v; changed() }, async bnshut(e, d) { if (d.v.startsWith('b:')) { if (W.doc === d.v) W.doc = ''; W.d = await post('bench', { do: 'shut', doc: d.v.slice(2) }); return changed() } const i = W.docs.findIndex(x => x.id === d.v); W.docs.splice(i, 1); if (W.doc === d.v) W.doc = W.docs[i - 1]?.id || ''; changed() },
  bndock(e, d) { W.dock = localStorage.benchdock = d.v; changed() }, bnfold() { W.dock = localStorage.benchdock = W.dock ? '' : 'console'; changed() }, bnfig(e, d) { W.fig = d.v; changed() }, bncon(e, d) { W.con = d.v; changed(); $('bncin')?.focus() }, bnwipe: () => doing({ do: 'wipe' }),
  bngo(e, d) { back(); requestAnimationFrame(() => { $('bn' + d.id)?.scrollIntoView({ block: 'center', behavior: 'smooth' }); field(d.id)?.focus({ preventScroll: true }) }) },
  async bnfresh() { if (await doing({ do: 'stop' })) toast('Python and R start afresh with the next cell') },
  async bnopen(e, d) { try { const r = await post('bench', { do: 'text', name: d.v }); openDoc({ id: 'f:' + r.name, name: r.name, text: r.text }) } catch (x) { fail(x) } },
  async bnscript() { try { const r = await post('bench', { do: 'save', name: lang() === 'r' ? 'script.R' : 'script.py', text: '', fresh: true }); openDoc({ id: 'f:' + r.name, name: r.name, text: '' }); requestAnimationFrame(() => document.querySelector('.bn-script textarea')?.focus()) } catch (x) { fail(x) } },
  bnfile() { const d = doc(), t = document.querySelector('.bn-script textarea'); if (d && t) { keepDoc(t, true); return say(t.value, kind(d.name)) } },
  bnaway(e, d) { const id = 'f:' + d.v; if (W.docs.some(x => x.id === id)) BENCHACT.bnshut(null, { v: id }); return doing({ do: 'away', name: d.v }) },
  bnfix: (e, d) => about(d, 'Find out why this cell fails, repair it, and run it.'), bnwhy: (e, d) => about(d, ''),
  bnclear() { if (!W.sure) { W.sure = true; changed(); return setTimeout(() => { W.sure = false; changed() }, 3500) } W.sure = false; return doing({ do: 'clear' }) },
  async bnkeep() { try { const r = await send({ do: 'keep' }); toast('Kept as a note', false, ['Open', () => location.hash = '#/data/n/' + encodeURIComponent(r.p)]) } catch (e) { fail(e) } },
  bnput() { const f = Object.assign(document.createElement('input'), { type: 'file', multiple: true }); f.onchange = async () => { for (const x of f.files) { try { const r = await fetch('/api/bench?put=' + encodeURIComponent(x.name), { method: 'POST', headers: { 'X-Token': TOKEN }, body: x }); const j = await r.json(); if (!r.ok) throw Error(j.error); if (j.doc) { await loadBench(); W.doc = 'b:' + j.doc } } catch (e) { fail(e) } } loadBench() }; f.click() },
  bnside(e, d) { W.side = d.v; if (d.v === 'runs') loadRuns(); changed() },
  async bntake(e, d) { W.takes = d.id; changed(); try { const r = await post('bench', { do: 'take', id: d.id }); await loadBench(); W.doc = 'b:' + r.doc } catch (x) { fail(x) } W.takes = ''; changed() },
  bncheck: () => doing({ do: 'all', check: true }), bnthen(e, d) { (W.then ||= new Set()).has(d.id) ? W.then.delete(d.id) : W.then.add(d.id); changed() },
  async bnbook(e, d) { try { const r = await post('bench', { do: 'bring', name: d.v }); await loadBench(); W.doc = 'b:' + r.doc; changed() } catch (x) { fail(x) } }, bnenv(e, d) { W.at = W.at === d.v ? '' : d.v; W.q = ''; changed() },
  async bnsee(e, d) { try { const id = 'v:' + name0() + d.lang + d.v; openDoc({ id, name: d.v, d: await send({ do: 'look', lang: d.lang, name: d.v }) }) } catch (x) { fail(x) } },
  bnuse(e, d) { back(); requestAnimationFrame(() => { const n = $('bnnew'); if (n) put(n.value + d.v) }) },
  bnread(e, d) { back(); if (W.lang !== 'r') W.lang = 'python'; const v = (d.v.replace(/^.*\/|\.\w+$/g, '').replace(/[^\p{L}\p{N}_]+/gu, '_').replace(/^(\d)/, '_$1').toLowerCase()) || 'data', q = JSON.stringify(d.v), tsv = /\.tsv$/i.test(d.v); changed(); requestAnimationFrame(() => put(lang() === 'r' ? `${v} <- read.${tsv ? 'delim' : 'csv'}(${q})\n${v}` : `import pandas as pd\n${v} = pd.read_csv(${q}${tsv ? ", sep='\\t'" : ''})\n${v}`)) },
  bnsort(e, d) { const i = +d.i, s = W.by[d.id]; W.by[d.id] = s?.i === i ? s.up > 0 ? { i, up: -1 } : null : { i, up: 1 }; changed() },
}
export const BENCHIN = { bnrq(v) { W.rq = v; changed() }, bncode(v) { W.code = localStorage.benchcode = v }, bnq(v) { W.q = v; changed() } }
