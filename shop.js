// The front of the skill shop: one shown large, the kinds, the most liked, what is new, a shelf for each kind, and whose they are.
import { get, h, icon, many } from './core.js?v=d3e30099f3'
import { changed } from './store.js?v=62200dc351'
import { KIND, emblem, kindOf } from './emblem.js?v=b40d919412'
import { cover } from './cover.js?v=02262e3ccc'
import { SK, kinds, link, mine, short, TICK } from './skills.js?v=8a76c904a3'

export const SHOP = { d: null, bad: '', at: 0, busy: false, all: '' }
export async function stock(now) {
  if (SHOP.busy || SHOP.d && !now) return
  SHOP.busy = true; SHOP.bad = ''
  try { SHOP.d = await get('skillshop' + (now ? '?now=1' : '')) } catch (e) { SHOP.bad = e.message }
  SHOP.busy = false; changed()
}
/** The name as a person would write it; its own name stays in the tooltip and on its page. */
export const pretty = n => { const s = n.replace(/[-_]+/g, ' ').trim(); return /[A-Z]/.test(s) ? s : ((s[0] || '').toUpperCase() + s.slice(1)).replace(/\b(pdf|pptx|docx|xlsx|ui|ux|api|mcp|seo|sql|ai|qa|css|html|cli|ios|pr|3d|csv|gif)\b/gi, m => /^ios$/i.test(m) ? 'iOS' : m.toUpperCase()) }
/** Its first sentence. What stands there is written for agents and often runs on. */
export const line = (t, n = 150) => { const s = (/^.{24,}?[.!?](?=\s|$)/.exec(t || '')?.[0] || t || '').trim(); return s.length > n ? s.slice(0, n).replace(/[\s,:;–-]+\S*$/, '').replace(/[\s,:;–-]+$/, '') + '…' : s }
const owner = r => r.split('/')[0], face = r => h`<img class="shop-face" src="/api/face?who=${owner(r)}" alt="" loading="lazy" width="40" height="40">`
const end = x => mine(x) ? h`<span class="shop-in" title="In your library">${TICK}</span>` : h`<span class="shop-get">Get</span>`
/** One skill as a line: its place when that means something, its picture, its name, what it does. */
export const row = (x, n) => h`<a class="shop-r" href="${link(x)}" data-k="${x.repo + x.path}" title="${x.name}" style="--kc:${KIND[kindOf(x)][1]}">${n ? h`<span class="shop-n">${n}</span>` : ''}<span class="shop-i">${cover(x)}</span><span class="shop-t"><b class="cut">${pretty(x.name)}</b><span>${line(x.text, 96)}</span></span>${end(x)}</a>`
const tile = x => h`<a class="shop-c" href="${link(x)}" data-k="${x.repo + x.path}" title="${x.name}" style="--kc:${KIND[kindOf(x)][1]}"><span class="shop-p">${cover(x)}</span><b class="cut">${pretty(x.name)}</b><span class="shop-w">${line(x.text, 110)}</span><small>${face(x.repo)}<span class="cut">${owner(x.repo)}</span>${mine(x) ? end(x) : ''}</small></a>`
/** At most `n`, and no more than `each` from one collection, so that one of them can't fill a shelf. */
export function some(l, n, each = 1) { const c = {}, out = []; for (const x of l) if ((c[x.repo] = (c[x.repo] || 0) + 1) <= each) { out.push(x); if (out.length === n) break } return out }
const head = (t, act = '') => h`<header class="shop-h"><h2>${t}</h2>${act}</header>`
const more = (v, w = 'See all') => h`<button class="shop-m" data-act="shopall" data-v="${v}">${w}</button>`
const turn = id => h`<span class="shop-a"><button data-act="shopgo" data-id="${id}" data-v="-1" aria-label="Back">${icon('left')}</button><button data-act="shopgo" data-id="${id}" data-v="1" aria-label="Further">${icon('right')}</button></span>`
const shelf1 = (k, l) => h`<section data-k="sh${k}">${head(KIND[k][0], turn('shelf-' + k))}<div class="shop-s" id="shelf-${k}">${l.map(tile)}</div></section>`

function first(l) {
  const one1 = some(l, 40), five = ['art', 'media', 'papers', 'computer', 'code', 'writing', 'research'].map(k => one1.find(x => kindOf(x) === k)).filter(Boolean).slice(0, 5)
  if (!five.length) return ''
  const i = SHOP.at % five.length, x = five[i], k = kindOf(x)
  return h`<section class="shop-1" data-k="first" style="--kc:${KIND[k][1]}"><div class="shop-1t" data-k="${x.repo + x.path}"><p>${KIND[k][0]}</p><h2>${pretty(x.name)}</h2><span class="shop-1w">${line(x.text, 150)}</span>
      <div class="shop-1b"><a class="btn go" href="${link(x)}">${mine(x) ? 'Open' : 'Get'}</a><span class="shop-by">${face(x.repo)}<span>${owner(x.repo)}</span><span class="num">★ ${short(x.stars)}</span></span></div></div>
    <a class="shop-1p" href="${link(x)}" tabindex="-1" aria-hidden="true">${emblem(k)}</a>
    <nav aria-label="More to see">${five.map((y, j) => h`<button data-act="shopat" data-v="${j}" data-k="${j}" aria-pressed="${i === j}" aria-label="${pretty(y.name)}" style="--kc:${KIND[kindOf(y)][1]}"><i></i></button>`)}</nav></section>`
}
const waits = () => h`<div class="shop" aria-label="Loading"><div class="shop-1 wait"></div><div class="shop-l">${Array.from({ length: 9 }, (_, i) => h`<div class="shop-r wait" data-k="w${i}"><span class="shop-i"></span><span class="shop-t"><i style="width:${40 + i * 17 % 30}%"></i><i style="width:${70 + i * 13 % 25}%"></i></span></div>`)}</div></div>`
const ORDER = ['art', 'papers', 'code', 'research', 'media', 'computer', 'writing', 'data', 'plan', 'safety', 'links', 'space']
export function shop() {
  if (!SHOP.d) { if (!SHOP.bad) stock(); return SHOP.bad ? null : waits() }
  const { skills: l, repos, fresh } = SHOP.d, by = k => l.filter(x => kindOf(x) === k), strip = kinds(ORDER.filter(k => by(k).length).map(k => [k]), SK.kind)
  if (SK.kind) { const k = SK.kind, at = by(k); return h`<div class="shop" data-k="kind">${strip}<section>${head(KIND[k][0], h`<span class="shop-q num">${many(at.length, 'skill')}</span>`)}<div class="shop-l two">${at.slice(0, 60).map(x => row(x))}</div></section></div>` }
  if (SHOP.all) {
    const fr = SHOP.all === 'new', at = fr ? l.filter(x => fresh.includes(x.repo)) : some(l, 60, 4)
    return h`<div class="shop" data-k="all"><section>${head(fr ? 'New this month' : 'Most liked', more('', 'Back to the shop'))}<div class="shop-l two">${at.slice(0, 60).map((x, i) => row(x, fr ? 0 : i + 1))}</div></section></div>`
  }
  const picks = l.filter(x => x.pick).slice(0, 12), news = some(l.filter(x => fresh.includes(x.repo)), 6, 2), shelves = ORDER.map(k => [k, some(by(k), 10, 2)]).filter(([, a]) => a.length > 3).slice(0, 5)
  return h`<div class="shop" data-k="front">${first(l)}${strip}
    <section data-k="liked">${head('Most liked', more('top'))}<div class="shop-l">${some(l, 9).map((x, i) => row(x, i + 1))}</div></section>
    ${picks.length ? h`<section data-k="picks">${head('Made for your notes and the web', turn('shelf-picks'))}<div class="shop-s" id="shelf-picks">${picks.map(tile)}</div></section>` : ''}
    ${shelves.slice(0, 2).map(([k, a]) => shelf1(k, a))}
    ${news.length > 2 ? h`<section data-k="new">${head('New this month', more('new'))}<div class="shop-l">${news.map(x => row(x))}</div></section>` : ''}
    ${shelves.slice(2).map(([k, a]) => shelf1(k, a))}
    <section data-k="who">${head('Collections')}<div class="shop-l two">${repos.slice(0, 12).map(r => h`<a class="shop-r who" href="#/skills/from/${encodeURIComponent(r.repo)}" data-k="${r.repo}">${face(r.repo)}<span class="shop-t"><b class="cut">${/^(agent-?)?skills?$/i.test(r.repo.split('/')[1]) ? owner(r.repo) : pretty(r.repo.split('/')[1])}</b><span>${line(r.text, 96)}</span></span><span class="shop-q num">${many(r.skills, 'skill')}</span><span class="shop-q num">★ ${short(r.stars)}</span></a>`)}</div></section></div>`
}
/** All that one collection holds, on a page of its own. */
export function from(repo) {
  const r = SHOP.d?.repos.find(x => x.repo === repo) || SK.found[Object.keys(SK.found).find(k => SK.found[k]?.some?.(x => x.repo === repo))]?.find(x => x.repo === repo) || { repo }, d = SK.repos[repo]
  return h`<div class="page wide mm0"><header class="bar1 skn1"><a class="tool" href="#/skills" aria-label="Back to skills" title="Back">${icon('back')}</a><a class="skn2" href="#/skills">Skills</a><span class="lg9">${icon('github')}<a class="cut" href="https://github.com/${repo}" target="_blank" rel="noreferrer">${repo}</a></span></header>
    <div class="shop" data-k="from"><header class="shop-o">${face(repo)}<div><h1>${/^(agent-?)?skills?$/i.test(repo.split('/')[1]) ? owner(repo) : pretty(repo.split('/')[1])}</h1><p>${r.text || ''}</p></div><span class="shop-q num">${r.stars ? '★ ' + short(r.stars) : ''}</span></header>
    ${d?.why ? h`<p class="mute">${d.why}</p>` : !d?.skills ? waits() : h`<div class="shop-l two">${d.skills.map(x => row(x))}</div>`}</div></div>`
}
/** What your library could do with, from the kinds you have least of. */
export function maybe() {
  if (!SHOP.d) { if (!SHOP.bad) stock(); return '' }
  const has = new Set((SK.list || []).map(kindOf)), l = some(SHOP.d.skills.filter(x => !mine(x) && kindOf(x) !== 'other').sort((a, b) => has.has(kindOf(a)) - has.has(kindOf(b))), 6)
  return h`<section class="shop shop-y" data-k="maybe">${head('You could add', h`<button class="shop-m" data-act="sktab" data-v="top">Go to the shop</button>`)}<div class="shop-l">${l.map(x => row(x))}</div></section>`
}
export const SHOPACT = {
  shopat(e, d) { SHOP.at = +d.v; changed() }, shopall(e, d) { SHOP.all = d.v; changed(); document.getElementById('main')?.scrollTo(0, 0) },
  shopgo(e, d) { const el = document.getElementById(d.id); el?.scrollBy({ left: d.v * el.clientWidth * .8, behavior: 'smooth' }) },
}
