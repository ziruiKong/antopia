// Approvals as a console: how long agents waited for each answer, who asked and how risky it was,
// what may pass without you, and every answer in a log. The parts filter each other.
import { empty } from './void.js?v=590ada289d'
import { badge, clock, day, dur, h, icon, now, waits } from './core.js?v=06a6512a7f'
import { S, agent, all, mark, median, midnight, queue } from './store.js?v=4742d021c3'
import { projects } from './start.js?v=065ec1481f'
import { sigil } from './sigil.js?v=53d131741d'
import { dots, field, figure, mini } from './dots.js?v=1b2cc3f1de'

export const G = { only: 'all', span: 'all', repo: '', cell: '', hit: null, pin: 0, max: 60, w: 900 }
export const lowOnes = () => queue().filter(x => x.kind === 'permission' && x.p.risk?.level === 'low')
const SAID = { allow: ['ok', 'Allowed'], deny: ['err', 'Denied'], auto: ['info', 'By rule'], merge: ['ok', 'Merged'], 'send-back': ['warn', 'Sent back'], discard: ['', 'Discarded'] }
const HOW = { all: () => true, asked: r => r.kind !== 'review' && r.via !== 'rule', rule: r => r.via === 'rule', denied: r => r.choice === 'deny', reviews: r => r.kind === 'review' }
const base = p => p.split(/[\\/]/).pop()
const task = r => S.tasks[r.task_id] || all().find(t => t.id.startsWith(r.task))
const runs = r => { const t = task(r); return t?.plays || t?.engine || r.engine }
const RISK = [['low', 'Low'], ['mid', 'Medium'], ['high', 'High'], ['', 'Question or review']]
const riskOf = r => ['low', 'mid', 'high'].includes(r.risk) && r.kind === 'permission' ? r.risk : ''
const word = r => r.kind === 'question' ? ['', 'Answered'] : SAID[r.via === 'rule' ? 'auto' : r.choice] || ['', r.choice]

/** Commands you keep allowing, so that asking again tells you nothing new. */
function habits(repo) {
  const n = {}, rules = S.settings.allow || []
  for (const r of S.decisions || []) if (r.repo === repo && r.kind === 'permission' && r.tool && r.risk !== 'high' && r.via !== 'rule') { const x = n[r.what] ||= { cmd: r.what, tool: r.tool, yes: 0, no: 0 }; r.choice === 'allow' ? x.yes++ : x.no++ }
  return Object.values(n).filter(x => x.yes > 1 && !x.no && !rules.some(r => r.repo === repo && r.cmd === x.cmd)).sort((a, b) => b.yes - a.yes).slice(0, 5)
}
/** In the chosen period and project; the clicked cell narrows it further. */
function scope(cell = true) {
  const from = G.span === 'day' ? midnight() : G.span === 'week' ? now() - 7 * 86400 : 0
  return (S.decisions || []).filter(r => r.t >= from && (!G.repo || r.repo === G.repo) && (!cell || !G.cell || runs(r) + '|' + riskOf(r) === G.cell))
}

let now1 = { l: [] }
/** One column of dots per answer, in the order they came. Its height is how long the agent waited, on a log scale. */
const H = 236, PAD = [46, 14, 16, 26], TICKS = [[1, '1s'], [10, '10s'], [60, '1m'], [600, '10m'], [3600, '1h'], [36000, '10h']]
function chart(rows) {
  const l = rows.slice(-160), W = G.w, top = Math.max(60, ...l.map(r => r.waited_s || 0)) * 1.35, lg = v => Math.log10(Math.max(1, v)) / Math.log10(top)
  const x = i => PAD[0] + (i + .5) * (W - PAD[0] - PAD[1]) / Math.max(l.length, 12), y = v => H - PAD[3] - lg(v) * (H - PAD[2] - PAD[3]), step = (W - PAD[0] - PAD[1]) / Math.max(l.length, 12)
  const asked = l.filter(r => r.via !== 'rule').map(r => r.waited_s), m = median(asked), hit = l.findIndex(r => r.t === G.pin)
  const marks = []
  l.forEach((r, i) => { const k = day(r.t), p = l[i - 1]; if (!p || day(p.t) !== k || (i - (marks.at(-1)?.i ?? -99)) * step > 120) marks.push({ i, w: p && day(p.t) === k || r.t >= midnight() ? clock(r.t) : k }) })
  const ok = []
  for (const a of marks) {
    const previous = ok.at(-1)
    if (!previous || (a.i - previous.i) * step >= (a.w.length + previous.w.length) * 3.5 + 8) ok.push(a)
  }
  // One answer as its columns of points.
  const stack = (r, i, dim) => { const rule = r.via === 'rule', v = rule ? 1 : r.waited_s || 1, k = Math.max(1, Math.min(3, Math.floor(step / 7.6))), p = 7.4, n = rule ? 1 : Math.max(1, Math.round((H - PAD[3] - y(v)) / p)); return Array.from({ length: rule ? 1 : k }, (_, c) => ({ x: x(i) + (rule ? 0 : c - (k - 1) / 2) * p, n, tone: (rule ? 'usual' : riskOf(r) === 'high' || r.choice === 'deny' ? 'bad' : 'rev') + (dim ? ' dim' : '') })) }
  now1 = { l, x, stack }
  return h`<div class="ga4" id="gplot"><svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="How long agents waited for each of ${l.length} answers">
      ${TICKS.filter(([v]) => v < top).map(([v, w]) => h`<line class="gl" x1="${PAD[0]}" x2="${W - PAD[1]}" y1="${y(v).toFixed(1)}" y2="${y(v).toFixed(1)}"/><text x="${PAD[0] - 10}" y="${(y(v) + 4).toFixed(1)}" text-anchor="end">${w}</text>`)}
      ${ok.map(a => h`<text x="${x(a.i).toFixed(1)}" y="${H - 6}" text-anchor="middle">${a.w}</text>`)}
      ${hit >= 0 ? h`<line class="gc" x1="${x(hit).toFixed(1)}" x2="${x(hit).toFixed(1)}" y1="${PAD[2] - 8}" y2="${H - PAD[3]}"/>` : ''}
      ${asked.length > 2 ? h`<line class="gm" x1="${PAD[0]}" x2="${W - PAD[1]}" y1="${y(m).toFixed(1)}" y2="${y(m).toFixed(1)}"/>` : ''}
      ${dots(l.flatMap((r, i) => stack(r, i, hit >= 0 && hit !== i)), H - PAD[3], 7.4)}
    </svg>
    <div id="ghit" class="ga4o" data-own></div></div>`
}
/** What follows the pointer: only the answer under it is drawn again, on top of the chart. */
export function pointGate(e) {
  const box = e?.target.closest?.('#gplot'), o = document.getElementById('ghit')
  if (!box) { if (G.hit != null) { G.hit = null; o?.classList.remove('on'); o?.previousElementSibling.classList.remove('far') } return }
  const { l, x, stack } = now1, b = box.getBoundingClientRect(), i = Math.floor((e.clientX - b.left - PAD[0]) / ((G.w - PAD[0] - PAD[1]) / Math.max(l.length, 12))), r = l[i]
  if (!r || !o) return pointGate(null)
  if (r.t === G.hit && o.classList.contains('on')) return
  G.hit = r.t
  if (!o.firstChild) o.innerHTML = '<i></i><svg></svg><div class="gtip"></div>'
  const [line, svg, tip] = o.children, by = String(dots(stack(r, i), H - PAD[3], 7.4))
  line.style.transform = `translateX(${x(i).toFixed(1)}px)`
  svg.setAttribute('width', G.w); svg.setAttribute('height', H); svg.innerHTML = by
  tip.innerHTML = String(h`<b class="cut">${r.what || task(r)?.title}</b><span>${mark(runs(r))}${r.agent}<i>${word(r)[1]}</i><i class="num">${r.via === 'rule' ? 'No wait' : dur(r.waited_s)}</i></span>`)
  tip.style.transform = `translate(${Math.min(G.w - 290, Math.max(0, x(i) - 145)).toFixed(0)}px,-100%)`
  o.classList.add('on'); o.previousElementSibling.classList.add('far')
}
export function fitGate(changed) {
  const el = document.getElementById('gplot'); if (!el) return
  const w = Math.floor(el.clientWidth); if (w > 200 && Math.abs(w - G.w) > 1) { G.w = w; setTimeout(changed) }
}

/** Platforms against risk. The fuller the field of points, the more requests; a click filters everything else. */
function matrix() {
  const l = scope(false), n = {}, ids = {}
  for (const r of l) { const k = runs(r) + '|' + riskOf(r); n[k] = (n[k] || 0) + 1; ids[runs(r)] = (ids[runs(r)] || 0) + 1 }
  const top = Math.max(1, ...Object.values(n)), rows = Object.entries(ids).sort((a, b) => b[1] - a[1]).slice(0, 6)
  return h`<div class="ga5" role="group" aria-label="Requests by platform and risk"><span></span>${RISK.map(([k, w]) => h`<small title="${w}">${{ low: 'Low', mid: 'Mid', high: 'High' }[k] || 'Other'}</small>`)}
    ${rows.map(([id]) => h`<span class="ga6" title="${agent(id).name}">${mark(id)}<span class="cut">${agent(id).name}</span></span>${RISK.map(([k, w]) => { const c = id + '|' + k, v = n[c] || 0; return v ? h`<button data-act="gatecell" data-v="${c}" aria-pressed="${G.cell === c}" class="${G.cell && G.cell !== c ? 'dim' : ''}" title="${v} from ${agent(id).name}, ${w.toLowerCase()}">${field(Math.max(1, Math.round(Math.log(1 + v) / Math.log(1 + top) * 15)), k === 'high' ? 'bad' : 'rev')}<span class="num">${v}</span></button>` : h`<i>${field(0)}</i>` })}`)}</div>`
}

function rules(ps) {
  const ids = projects().map(([p]) => p)
  return h`<div class="ga7">${ps.map(([repo, name]) => {
    const l = (S.settings.allow || []).filter(r => r.repo === repo), easy = !(S.settings.strict || []).includes(repo), hs = habits(repo)
    return h`<div data-k="${repo}">${sigil(repo, ids, 18)}<b class="cut">${name}</b><span class="ga8">${l.map(r => h`<span class="gch" data-k="${r.id}"><code class="cut" title="${r.cmd}">${r.cmd}</code><button data-act="unrule" data-id="${r.id}" aria-label="Ask again for ${r.cmd}" title="Ask again">${icon('x')}</button></span>`)}${hs.map(x => h`<button class="gch add" data-k="h${x.cmd}" data-act="rule" data-repo="${repo}" data-tool="${x.tool}" data-cmd="${x.cmd}" title="You allowed it ${x.yes} times. Let it pass from now on">${icon('plus')}<code class="cut">${x.cmd}</code></button>`)}${l.length || hs.length ? '' : h`<span class="mute">None yet</span>`}</span>
      <div class="glide seg" role="radiogroup" aria-label="Without asking in ${name}">${[['1', 'Work in its copy passes'], ['', 'Ask every time']].map(([v, w]) => h`<button role="radio" data-act="easy" data-repo="${repo}" data-v="${v}" aria-pressed="${easy === !!v}" aria-checked="${easy === !!v}">${w}</button>`)}</div></div>` })}</div>`
}

export function gate() {
  const raw = S.decisions, names = new Map(projects()), low = lowOnes(), seen = [...new Set([...all().map(t => t.repo), ...(S.settings.allow || []).map(r => r.repo)])]
  const ps = seen.map(p => [p, names.get(p) || base(p)]).sort((a, b) => a[1].localeCompare(b[1], 'en', { numeric: true })), rows = scope(), asked = rows.filter(r => r.via !== 'rule'), waits = asked.map(r => r.waited_s || 0)
  const list = rows.filter(HOW[G.only]).slice().reverse(), top = Math.max(1, ...waits), per = n => rows.length ? Math.round(n / rows.length * 100) : 0, deny = rows.filter(HOW.denied).length
  const stat = (w, v, cols, tip = '') => h`<div data-k="${w}" ${tip ? h`data-tip="${tip}"` : ''}><dt>${w}</dt><dd>${figure(v)}</dd><dd>${mini(cols)}</dd></div>`
  const N = 24, five = (v, m) => v ? Math.max(1, Math.round(v / m * 5)) : 0, ruled = rows.length - asked.length, share = (n, tone) => { const k = n ? Math.max(1, Math.round(n / rows.length * N * 5)) : 0; return Array.from({ length: N }, (_, i) => ({ n: 5, tone: k >= (i + 1) * 5 - 2 ? tone : 'rest' })) }
  // When they came, how long the waits were on a log scale, and the longest ones side by side.
  const t0 = rows.length ? Math.min(...rows.map(r => r.t)) : 0, t1 = rows.length ? Math.max(...rows.map(r => r.t)) : 1, into = Array(N).fill(0); rows.forEach(r => into[Math.min(N - 1, Math.floor((r.t - t0) / (t1 - t0 || 1) * N))]++)
  const lg = v => Math.min(N - 1, Math.floor(Math.log10(Math.max(1, v)) / Math.log10(Math.max(60, top) * 1.01) * N)), wide = Array(N).fill(0); waits.forEach(v => wide[lg(v)]++)
  const most = m => Math.log10(1 + Math.max(1, ...m)), up = m => m.map(v => five(Math.log10(1 + v), most(m))), mid = lg(median(waits) || 1), long = waits.slice().sort((a, b) => b - a).slice(0, N)
  return h`<div class="page wide"><header class="bar1"><h1 class="sr">Approvals</h1><label class="sel tms1">${G.repo ? sigil(G.repo, projects().map(([p]) => p), 20) : icon('folder')}<select data-pick="gaterepo" aria-label="Project"><option value="" data-ic="folder">All projects</option>${ps.map(([p, n]) => h`<option value="${p}" data-sig="${p}" ${G.repo === p ? 'selected' : ''}>${n}</option>`)}</select>${icon('down')}</label>
      <div class="glide seg" role="group" aria-label="Period">${[['day', 'Today'], ['week', '7 days'], ['all', 'All']].map(([k, w]) => h`<button data-act="gatespan" data-v="${k}" aria-pressed="${G.span === k}">${w}</button>`)}</div>
      ${G.cell ? h`<button class="gch add" data-act="gatecell" data-v="${G.cell}">${mark(G.cell.split('|')[0])}${RISK.find(r => r[0] === G.cell.split('|')[1])[1]}${icon('x')}</button>` : ''}
      <span class="push row">${low.length > 1 ? h`<button class="btn go" data-act="allowlow">Allow ${low.length} low-risk</button>` : ''}</span></header>
    ${!raw ? waits() : !raw.length ? empty({ k: 'gate', part: true, title: 'No answers yet', text: 'The first request from an agent starts the record.' }) : h`<section class="ga1">
      <dl class="ga2">${stat('Answers', rows.length, up(into).map(n => ({ n, tone: 'rev' })))}${stat('By rule', `${per(ruled)}%`, share(ruled, 'rev'), `${ruled} passed without you`)}${stat('Median wait', dur(median(waits)) || '0s', up(wide).map((n, i) => ({ n, tone: i === mid ? 'rev' : 'rest' })), 'All waits, from one second to the longest')}${stat('Longest wait', dur(Math.max(0, ...waits)) || '0s', Array.from({ length: N }, (_, i) => ({ n: long[i] == null ? 0 : Math.max(1, Math.round((lg(long[i]) + 1) / N * 5)), tone: i ? 'rest' : 'rev' })), 'The longest waits, side by side')}${stat('Denied', deny, share(deny, 'bad'), `${per(deny)}% of all`)}</dl>
      <div class="ga3"><div><h2>Time each agent waited<span class="gkey"><span><i></i>You answered</span><span><i class="high"></i>High risk or denied</span><span><i class="by"></i>By rule</span>${asked.length > 2 ? h`<span><i class="mid"></i>Median</span>` : ''}</span></h2>${rows.length ? chart(rows) : h`<p class="mute" style="padding:30px 0">Nothing in this period.</p>`}</div><div><h2>Platform and risk</h2>${matrix()}</div></div></section>
    <section class="ga1"><h2 class="ga9">Passes without asking</h2>${rules(ps.filter(([p]) => !G.repo || p === G.repo))}</section>
    <section class="ga1 glog"><header><h2>Log</h2><div class="glide seg">${[['all', 'All'], ['asked', 'You'], ['rule', 'By rule'], ['denied', 'Denied'], ['reviews', 'Reviews']].map(([k, w]) => h`<button data-act="gatesee" data-v="${k}" aria-pressed="${G.only === k}">${w}</button>`)}</div><span class="push mute num">${list.length}</span></header>
      <div class="glr gh1"><span>Time</span><span>Agent</span><span>Request</span><span>Risk</span><span>Answer</span><span>Waited</span></div>
      ${list.slice(0, G.max).map(r => { const t = task(r), [tone, w] = word(r), k = riskOf(r)
    const inner = h`<span class="num mute">${r.t >= midnight() ? clock(r.t) : day(r.t)}</span><span class="glw">${mark(runs(r))}<span class="cut">${t?.call || r.agent}</span></span><span class="cut">${r.tool ? h`<code>${r.what}</code>` : r.what || t?.title || 'A request'}</span><span class="glk ${k}">${k ? h`<i></i>${k[0].toUpperCase() + k.slice(1)}` : ''}</span><span>${badge(tone, w)}</span><span class="glb num">${r.via === 'rule' ? '' : h`<i style="width:${Math.max(2, (r.waited_s || 0) / top * 64).toFixed(0)}px" class="${k}"></i>${dur(r.waited_s)}`}</span>`
    return t ? h`<a class="glr ${G.pin === r.t ? 'pin' : ''}" id="g${r.t}" data-k="${r.t}" href="#/task/${t.id}/${r.kind === 'review' ? 'review' : 'talk'}">${inner}</a>` : h`<div class="glr" data-k="${r.t}">${inner}</div>` })}
      ${list.length > G.max ? h`<button type="button" class="unf1 unf2" data-act="gatemore" data-k="gmore">${icon('down')}<span>Show more</span><span class="num">${list.length - G.max}</span></button>` : ''}${list.length ? '' : h`<p class="mute" style="padding:16px">Nothing here.</p>`}</section>`}</div>`
}
