// The database: tables the agents fill and you keep, beside the files and links that came out of your tasks.
import { ago, get, h, icon, many, post, toast } from './core.js?v=57a86d63bd'
import { S, agent, all, changed, mark, usable } from './store.js?v=57a86d63bd'
import { chosen } from './plan.js?v=57a86d63bd'

export const DB = { at: '', q: '', by: '', up: true, row: '', only: '', add: false, name: '', ask: '', cols: '', who: '', busy: false, sure: '', list: null, full: {}, seen: '' }
const BUSY = ['queued', 'running', 'waiting'], WEB = /^https?:\/\/[^\s]+$/i, host = u => { try { return new URL(u).hostname.replace(/^www\./, '') } catch { return u } }
const base = p => p.slice(p.lastIndexOf('/') + 1), KIND = { py: 'Code', js: 'Code', ts: 'Code', css: 'Code', html: 'Page', htm: 'Page', md: 'Text', txt: 'Text', docx: 'Document', pdf: 'Document', pptx: 'Slides', xlsx: 'Table', csv: 'Table', tsv: 'Table', png: 'Picture', jpg: 'Picture', jpeg: 'Picture', svg: 'Picture', webp: 'Picture', gif: 'Picture', json: 'Data', zip: 'Archive', mp4: 'Video', mp3: 'Sound' }
const end = t => t.phases.at(-1)?.[0] || t.created
/** Two tables that are always there, drawn from the tasks themselves. */
const FIXED = {
  files: { name: 'Files', cols: ['Name', 'Type', 'Project', 'Lines'], rows: () => all().flatMap(t => t.changed.filter(f => f.status !== 'deleted').map(f => ({ id: t.id + f.path, v: [base(f.path), KIND[base(f.path).split('.').pop().toLowerCase()] || 'Other', t.repo_name, f.add ? String(f.add) : ''], task: t.id, engine: t.engine, t: end(t), path: f.path }))) },
  links: { name: 'Links', cols: ['Name', 'Site', 'Project'], rows: () => all().flatMap(t => { const seen = new Set(), out = [], text = String(t.final || ''), put = (n, u) => { u = u.replace(/[.,;:!?'"，。；、）】》]+$/, ''); if (WEB.test(u) && !seen.has(u)) { seen.add(u); out.push({ id: t.id + u, v: [n.replace(/[*_`]/g, '').trim() || host(u), u, t.repo_name], task: t.id, engine: t.engine, t: end(t) }) } }
    for (const m of text.matchAll(/(!?)\[([^\]\n]*)\]\((https?:\/\/[^\s()]+(?:\([^\s()]*\)[^\s()]*)?)/g)) if (!m[1]) put(m[2], m[3])
    for (const m of text.matchAll(/(?<!\]\()https?:\/\/[^\s<>()\]`]+/g)) put('', m[0])
    return out }) },
}
const working = x => x.jobs?.map(j => S.tasks[j.task]).find(t => t && BUSY.includes(t.state))
const lists = () => [...(DB.list || []), ...Object.entries(FIXED).map(([id, x]) => ({ id, name: x.name, count: x.rows().length, fixed: true }))]
const here = () => { const l = lists(); return l.find(x => x.id === DB.at) || l.find(x => x.count || !x.fixed) || l[0] }
const whole = x => x.fixed ? { ...x, cols: FIXED[x.id].cols, rows: FIXED[x.id].rows() } : { ...x, ...DB.full[x.id], rows: DB.full[x.id]?.rows || null }
async function open(id) { try { DB.full[id] = await get('table?id=' + encodeURIComponent(id)) } catch { delete DB.full[id] } }
/** Asked for when the page opens, and again when a collecting task has moved on. */
export async function loadBase(again) {
  const key = (DB.list || []).flatMap(x => x.jobs.map(j => j.task + S.tasks[j.task]?.state)).join()
  if (!again && DB.list && DB.seen === key || loadBase.on) return
  loadBase.on = true
  try { DB.list = await get('tables'); await Promise.all(DB.list.map(x => open(x.id))) } catch { DB.list ||= [] }
  DB.seen = DB.list.flatMap(x => x.jobs.map(j => j.task + S.tasks[j.task]?.state)).join(); loadBase.on = false; changed()
}
const plain = v => /^[-+]?[$€£¥]?\d[\d,]*(\.\d+)?%?$/.test(v), num = v => parseFloat(v.replace(/[^\d.eE+-]/g, ''))
/** What a column holds, told from what is in it: numbers, addresses, a few words that repeat, or text. */
function sorts(x) {
  return x.cols.map((c, i) => {
    const l = x.rows.map(r => r.v[i]).filter(Boolean), n = new Set(l).size
    if (!l.length) return 'text'
    if (l.filter(plain).length > l.length * .8) return 'num'
    if (l.filter(urls).length > l.length * .7) return 'web'
    return i && l.length > 3 && n <= 8 && n <= l.length * .6 && l.every(v => v.length < 25) ? 'tag' : 'text'
  })
}
const TONES = 6, tone = (x, i, v) => [...new Set(x.rows.map(r => r.v[i]).filter(Boolean))].sort().indexOf(v) % TONES
const web = (u, w) => h`<a class="db5" href="${u}" target="_blank" rel="noopener noreferrer" title="${u}">${w || host(u)}${icon('out')}</a>`
const urls = v => { const l = String(v || '').split(/[\s;,，；]+/).filter(Boolean); return l.length && l.every(u => WEB.test(u)) ? l : null }
const cell = (x, k, i, v) => !v ? h`<i class="db6">–</i>` : k === 'tag' ? h`<span class="db4 t${tone(x, i, v)}">${v}</span>` : WEB.test(v) ? web(v) : urls(v) ? h`<span class="dbu">${urls(v).slice(0, 2).map(u => web(u))}${urls(v).length > 2 ? h`<small class="mute num">+${urls(v).length - 2}</small>` : ''}</span>` : v
const whoIs = r => r.engine ? h`${mark(r.engine)}<span class="cut">${agent(r.engine).name}</span>` : h`${icon('you')}<span>You</span>`
function side(x, k, r) {
  const t = S.tasks[r.task], file = r.path && /\.(csv|tsv|xlsx)$/i.test(r.path)
  return h`<aside class="lg4 db7" data-k="side${r.id}"><div class="lg8"><header><span class="lg9">${whoIs(r)}<time class="num">${ago(r.t).replace(/ \d+[sm] ago$/, ' ago')}</time></span><button class="tool" data-act="dbrow" data-v="" aria-label="Close" title="Close">${icon('x')}</button></header>
    ${x.fixed ? h`<h3>${r.v[0]}</h3><dl>${x.cols.slice(1).map((c, i) => r.v[i + 1] ? h`<dt>${c}</dt><dd>${cell(x, k[i + 1], i + 1, r.v[i + 1])}</dd>` : '')}</dl>`
      : h`<div class="db8">${x.cols.map((c, i) => h`<label data-k="${r.id}c${i}"><span>${c}${urls(r.v[i]) ? h`<span class="dbu">${urls(r.v[i]).slice(0, 2).map(u => web(u))}</span>` : ''}</span>${(r.v[i] || '').length > 44 && !WEB.test(r.v[i]) ? h`<textarea rows="3" data-pick="dbcell" data-id="${x.id}" data-row="${r.id}" data-i="${i}" maxlength="2000">${r.v[i]}</textarea>` : h`<input type="text" value="${r.v[i] || ''}" data-pick="dbcell" data-id="${x.id}" data-row="${r.id}" data-i="${i}" maxlength="2000" autocomplete="off">`}</label>`)}</div>`}
    ${t ? h`<h4>Where it came from</h4><div class="lg5"><a href="#/task/${t.id}${r.path ? '/files' : ''}">${mark(t.engine)}<span class="lgw"><span>${t.title}</span><small class="cut">${r.path || t.repo_name}</small></span>${icon('right')}</a></div>` : ''}
    ${file ? h`<footer><button class="lgx" data-act="dbtake" data-id="${r.task}" data-path="${r.path}">${icon('plus')}Keep as a table</button></footer>` : x.fixed ? '' : h`<footer><button class="lgx" data-act="dbcut" data-id="${x.id}" data-row="${r.id}">${icon('trash')}Delete row</button></footer>`}</div></aside>`
}
const agentSel = () => { const l = S.agents.filter(usable), w = DB.who || chosen()?.id || l[0]?.id; return h`<label class="sel">${mark(w)}<select data-pick="dbwho" aria-label="Agent">${l.map(a => h`<option value="${a.id}" ${a.id === w ? 'selected' : ''}>${a.name}</option>`)}</select>${icon('down')}</label>` }
const form = () => h`<form class="db9" data-k="add"><input type="text" id="dbname" data-in="dbname" value="${DB.name}" maxlength="80" placeholder="Name of the table" aria-label="Name of the table" autocomplete="off"><textarea id="dbask" data-in="dbask" rows="2" maxlength="4000" placeholder="What should an agent collect? Leave this empty to fill the table yourself" aria-label="What an agent should collect">${DB.ask}</textarea><div><input type="text" id="dbcols" data-in="dbcols" value="${DB.cols}" maxlength="600" placeholder="Columns, separated by commas (optional)" aria-label="Columns" autocomplete="off">${DB.ask.trim() ? agentSel() : ''}<button class="btn go" data-act="dbsave" ${DB.name.trim() && !DB.busy ? '' : 'disabled'}>${DB.ask.trim() ? 'Collect' : 'Create'}</button></div></form>`
const flat = t => h`<div class="db0"><svg viewBox="0 0 96 48" width="96" height="48" aria-hidden="true">${[0, 1, 2, 3].flatMap(y => [0, 1, 2, 3, 4, 5, 6, 7].map(x => h`<circle cx="${6 + x * 12}" cy="${6 + y * 12}" r="${y ? (x * 7 + y * 5) % 4 * .9 + 1.2 : 3.6}"/>`))}</svg><b>${t}</b></div>`
export function base_() {
  loadBase()
  if (!DB.list) return h`<div class="page wide mm0"><header class="bar1"><h1 class="sr">Database</h1></header></div>`
  const l = lists(), x = whole(here()), busy = working(x), k = x.rows ? sorts(x) : [], q = DB.q.trim().toLowerCase(), i0 = x.cols?.indexOf(DB.by) ?? -1
  const [fc, fv] = DB.only ? JSON.parse(DB.only) : [], fi = x.cols?.indexOf(fc) ?? -1
  const rows = (x.rows || []).filter(r => (!q || r.v.some(v => v.toLowerCase().includes(q))) && (fi < 0 || r.v[fi] === fv))
  if (DB.by === '*') rows.sort((a, b) => a.t - b.t)
  else if (i0 >= 0) rows.sort((a, b) => { const [m, n] = [a.v[i0] || '', b.v[i0] || '']; return !m !== !n ? (m ? -1 : 1) * (DB.up ? 1 : -1) : k[i0] === 'num' ? num(m) - num(n) : m.localeCompare(n, undefined, { numeric: true }) })
  else if (x.fixed) rows.sort((a, b) => b.t - a.t)
  if (DB.by && !DB.up) rows.reverse()
  const at = rows.find(r => String(r.id) === DB.row), tags = k.flatMap((s, i) => s === 'tag' ? [i] : []), most = rows.slice(0, 500)
  const head = (c, key, cls) => h`<th class="${cls}" aria-sort="${DB.by === key ? DB.up ? 'ascending' : 'descending' : 'none'}"><button data-act="dbby" data-v="${key}">${c}${DB.by === key ? icon('down') : ''}</button></th>`
  const last = x.jobs?.at(-1)
  return h`<div class="page wide mm0"><header class="bar1"><h1 class="sr">Database</h1><div class="glide seg db1" role="group" aria-label="Table">${l.map(y => h`<button data-act="dbat" data-v="${y.id}" aria-pressed="${x.id === y.id}">${y.name}<span class="num">${y.count}</span></button>`)}</div>
      <span class="push row"><label class="bq">${icon('search')}<input type="text" id="dbq" data-in="dbq" value="${DB.q}" placeholder="Search ${x.name}" aria-label="Search this table" autocomplete="off"></label><button class="btn" data-act="dbadd" aria-expanded="${DB.add}">${icon('plus')}New table</button></span></header>
    ${DB.add ? form() : ''}
    <div class="lg1 ${at ? 'two' : ''}"><div class="lg2 db2">
      ${busy ? h`<a class="db3" href="#/task/${busy.id}">${mark(busy.engine)}<b>${agent(busy.engine).name}</b><span>${busy.state === 'waiting' ? 'has a question for you' : 'is collecting'}</span><i class="spin"></i>${icon('right')}</a>` : last?.why && !x.rows?.length ? h`<a class="db3" href="#/task/${last.task}">${icon('warn')}<b>No table came back</b><span>See what the agent said</span>${icon('right')}</a>` : ''}
      <div class="dba">${tags.length ? h`<label class="sel">${icon('filter')}<select data-pick="dbonly" aria-label="Filter"><option value="">Everything</option>${tags.map(i => h`<optgroup label="${x.cols[i]}">${[...new Set(x.rows.map(r => r.v[i]).filter(Boolean))].sort().map(v => { const o = JSON.stringify([x.cols[i], v]); return h`<option value="${o}" ${DB.only === o ? 'selected' : ''}>${v}</option>` })}</optgroup>`)}</select>${icon('down')}</label>` : ''}<span class="num mute">${many(rows.length, 'row')}${rows.length > most.length ? `, the first ${most.length} shown` : ''}</span>
        ${x.fixed ? '' : h`<span class="push row"><button class="tool wide1" data-act="dbput" data-id="${x.id}">${icon('plus')}Row</button>${busy ? '' : h`<button class="tool wide1" data-act="dbmore" data-id="${x.id}">${icon('search')}Find more</button>`}<a class="tool wide1" href="/api/table.csv?id=${x.id}" download>${icon('save')}CSV</a><button class="tool wide1 ${DB.sure === x.id ? 'bad' : ''}" data-act="dbdrop" data-id="${x.id}">${icon('trash')}${DB.sure === x.id ? `Delete ${x.name}?` : 'Delete'}</button></span>`}</div>
      ${most.length ? h`<div class="dbt"><table><thead><tr><th class="n">#</th>${x.cols.map((c, i) => head(c, c, k[i]))}<th class="who">Agent</th>${head('Found', '*', 'fnd')}</tr></thead><tbody>${most.map((r, n) => h`<tr data-k="${r.id}" class="${at === r ? 'on' : ''}" data-act="dbrow" data-v="${r.id}"><td class="n num">${n + 1}</td>${x.cols.map((c, i) => h`<td class="${k[i]}">${i ? h`<span class="cut">${cell(x, k[i], i, r.v[i])}</span>` : h`<button class="cut" data-act="dbrow" data-v="${r.id}">${r.v[0] || 'Untitled'}</button>`}</td>`)}<td class="who"><span>${whoIs(r)}</span></td><td class="fnd num">${ago(r.t).replace(/ \d+[sm] ago$/, ' ago')}</td></tr>`)}</tbody></table></div>`
        : x.rows ? flat(q || fi >= 0 ? 'Nothing matches' : busy ? 'Rows appear here when the agent is done' : x.fixed ? `No ${x.name.toLowerCase()} yet` : 'No rows yet') : ''}
    </div>${at ? side(x, k, at) : ''}</div></div>`
}
const fail = e => toast(e.message, true), ask = b => post('database', b)
export const BASEACT = {
  dbat(e, d) { Object.assign(DB, { at: d.v, q: '', by: '', up: true, row: '', only: '', sure: '' }); const i = document.getElementById('dbq'); if (i) i.value = ''; changed() },
  dbby(e, d) { DB.up = DB.by === d.v ? !DB.up : d.v !== '*'; DB.by = d.v; changed() },
  dbrow(e, d) { if (e.target.closest?.('a')) return; DB.row = DB.row === d.v ? '' : d.v; changed() },
  dbadd() { DB.add = !DB.add; changed(); if (DB.add) requestAnimationFrame(() => document.getElementById('dbname')?.focus()) },
  async dbsave(e) {
    e?.preventDefault?.(); if (!DB.name.trim() || DB.busy) return
    DB.busy = true; changed()
    try { const r = await ask({ do: 'add', name: DB.name, ask: DB.ask, cols: DB.cols.split(/[,，]/).map(c => c.trim()).filter(Boolean), engine: DB.who || chosen()?.id }); Object.assign(DB, { add: false, name: '', ask: '', cols: '', at: r.id, q: '', by: '', only: '', row: '' }); for (const i of ['dbname', 'dbask', 'dbcols']) { const n = document.getElementById(i); if (n) n.value = '' } await loadBase(true) } catch (x) { fail(x) }
    DB.busy = false; changed()
  },
  async dbtake(e, d) { try { const r = await ask({ do: 'take', from: d.id, path: d.path }); await loadBase(true); BASEACT.dbat(null, { v: r.id }); toast(many(r.new, 'row') + ' kept') } catch (x) { fail(x) } },
  async dbput(e, d) { try { const r = await ask({ do: 'put', id: d.id, v: [] }); await loadBase(true); Object.assign(DB, { row: String(r.row), q: '', only: '' }); changed(); requestAnimationFrame(() => document.querySelector('.db8 input')?.focus()) } catch (x) { fail(x) } },
  async dbmore(e, d) { try { await ask({ do: 'more', id: d.id, engine: DB.who || chosen()?.id }); await loadBase(true) } catch (x) { fail(x) } },
  async dbcut(e, d) { try { await ask({ do: 'cut', id: d.id, row: d.row }); DB.row = ''; await loadBase(true) } catch (x) { fail(x) } },
  async dbdrop(e, d) { if (DB.sure !== d.id) { DB.sure = d.id; return changed() } DB.sure = ''; try { await ask({ do: 'drop', id: d.id }); DB.at = ''; DB.row = ''; await loadBase(true) } catch (x) { fail(x) } },
}
export const BASEIN = { dbq: v => { DB.q = v; changed() }, dbname: v => { DB.name = v; changed() }, dbask: v => { DB.ask = v; changed() }, dbcols: v => { DB.cols = v } }
/** A choice in one of the page's lists, or a cell that was changed. */
export async function basePick(p, v, d) {
  if (p === 'dbonly') { DB.only = v; return changed() }
  if (p === 'dbwho') { DB.who = v; return changed() }
  const r = DB.full[d.id]?.rows.find(r => String(r.id) === d.row); if (!r) return
  const w = [...r.v]; w[+d.i] = v
  try { await ask({ do: 'put', id: d.id, row: r.id, v: w }); r.v = w; changed() } catch (x) { fail(x) }
}
