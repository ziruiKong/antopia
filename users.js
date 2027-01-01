// The people who signed in to ANTOPIA. Only its makers get this page, and the table itself decides who they are.
import { ago, h, icon, post, toast } from './core.js?v=d3e30099f3'
import { S, changed } from './store.js?v=62200dc351'

const U = { d: null, q: '', from: 0, err: '', busy: false, ask: '', at: 0 }
let late = 0, run = 0
export const usersAvailable = () => !!S.acct?.admin
async function load() {
  const mine = ++run
  U.busy = true
  try { const d = await post('people', { do: 'list', find: U.q, from: U.from }); if (mine === run) Object.assign(U, { d, err: '' }) }
  catch (e) { if (mine === run) U.err = e.message }
  if (mine === run) { U.busy = false; U.at = Date.now(); changed() }
}
const date = t => new Date(t).toLocaleDateString('en', { year: 'numeric', month: 'short', day: 'numeric' })
const short = d => new Date(d + 'T00:00Z').toLocaleDateString('en', { month: 'short', day: 'numeric', timeZone: 'UTC' })

function chart(l) {
  const most = Math.max(1, ...l.map(x => x.n))
  return h`<figure class="huc"><figcaption>People a day<span>${most}</span></figcaption>
    <div class="hub" role="img" aria-label="People a day over the last 30 days, at most ${most}">${l.map(x => h`<i title="${short(x.day)}: ${x.n}"><b style="height:${x.n ? Math.max(3, x.n / most * 100) : 0}%"></b></i>`)}</div>
    <div class="hux"><span>${short(l[0].day)}</span><span>Today</span></div></figure>`
}
export function usersPage() {
  if (!U.busy && Date.now() - U.at > 60000) load()
  const d = U.d
  return h`<div class="page pf0 hup" data-k="people"><header><h1>Users</h1></header>
    ${U.err ? h`<p class="hun" role="alert">${U.err}</p>` : ''}
    ${!d ? U.err ? '' : h`<p class="hun"><i class="spin"></i></p>` : h`
    <dl class="huf">${[['In all', d.total], ['Today', d.today], ['7 days', d.week], ['30 days', d.month]].map(([k, n]) => h`<div data-k="${k}"><dt>${k}</dt><dd>${n}</dd></div>`)}</dl>
    ${chart(d.active)}
    <label class="bq huq">${icon('search')}<input type="text" id="usq" data-in="usq" placeholder="Name or e-mail" autocomplete="off" aria-label="Find a person" value="${U.q}"></label>
    ${d.rows.length ? h`<div class="hut"><table><thead><tr><th>Name</th><th>Joined</th><th>Last seen</th><th class="n">Days</th><th>Version</th><th>System</th><th><span class="sr">Remove</span></th></tr></thead>
      <tbody>${d.rows.map(p => h`<tr data-k="${p.id}"><td><b class="cut">${p.name || p.email}</b><span class="cut">${p.email}</span></td><td>${date(p.made_at)}</td><td>${ago(Date.parse(p.seen_at) / 1000)}</td><td class="n">${p.days}</td><td>${p.version}</td><td>${p.os}</td>
        <td>${U.ask === p.id ? h`<span class="hua"><button class="btn go" data-act="usdrop" data-v="${p.id}">Delete account</button><button class="btn" data-act="usask">Cancel</button></span>` : h`<button class="hud" data-act="usask" data-v="${p.id}" aria-label="Delete the account of ${p.name || p.email}">Delete</button>`}</td></tr>`)}</tbody></table></div>`
      : h`<p class="hun">${U.q ? 'Nobody found' : 'Nobody has signed in yet'}</p>`}
    ${d.found > 50 ? h`<div class="hug"><button class="btn" data-act="uspage" data-v="-50" ${U.from ? '' : 'disabled'}>Earlier page</button><span>${U.from + 1} to ${Math.min(U.from + 50, d.found)} of ${d.found}</span><button class="btn" data-act="uspage" data-v="50" ${U.from + 50 < d.found ? '' : 'disabled'}>Next page</button></div>` : ''}`}</div>`
}
export const USERS = {
  usask(e, d) { U.ask = d.v || ''; changed() },
  uspage(e, d) { U.from = Math.max(0, U.from + +d.v); load() },
  async usdrop(e, d) { U.ask = ''; try { await post('people', { do: 'drop', id: d.v }) } catch (x) { toast(x.message, true) } load() },
}
export const usersFind = v => { U.q = v; U.from = 0; clearTimeout(late); late = setTimeout(load, 300) }
