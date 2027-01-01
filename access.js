// Who may do what with a project. GitHub keeps it and checks every push; this shows it, and changes it there when you press.
import { h, icon, many, post, toast } from './core.js?v=06a6512a7f'
import { avatar } from './share.js?v=736cbbe11b'
import { changed } from './store.js?v=4742d021c3'

export const A = { of: {}, busy: '', who: '', role: 'write', sure: '', turn: 0 }
const NAME = { read: 'Can read', triage: 'Can sort issues', write: 'Can write', maintain: 'Can maintain', admin: 'Admin' }
/** Why GitHub would refuse to take the main branch from you, or ''. */
export const held = repo => A.of[repo]?.main || ''
let at = ''
export async function askAccess(repo) { at = repo; A.sure = ''; try { A.of[repo] = await post('access', { repo }) } catch (e) { A.of[repo] = { why: e.message } } changed() }

export const myFace = repo => { const r = A.of[repo]; return r?.people?.find(p => same(p.login, r.login))?.face || '' }
const low = s => String(s || '').toLowerCase()
const same = (a, b) => !!a && low(a) === low(b)
const roles = (r, v, id, label, last = '') => h`<label class="sel gpr"><select data-pick="${id}" aria-label="${label}">${r.roles.includes(v) ? '' : h`<option value="" selected>${NAME[v] || v}</option>`}${r.roles.map(k => h`<option value="${k}" ${k === v ? 'selected' : ''}>${NAME[k]}</option>`)}${last ? h`<option value="out" data-cut>${last}</option>` : ''}</select>${icon('down')}</label>`
/** What stands at the end of a person's row: the word, a list to change it, or the question before somebody goes. */
function right(repo, r, p, invited) {
  const key = invited ? 'i' + p.id : p.login, free = r.change && !same(p.login, r.login) && !p.owner
  if (A.busy === key) return h`<i class="spin"></i>`
  if (A.sure === key) return h`<span class="gpq"><button data-act="${invited ? 'accancel' : 'acout'}" data-id="${p.id || ''}" data-v="${p.login}" data-repo="${repo}">${invited ? 'Take back' : 'Remove'}</button><button data-act="acsure">Keep</button></span>`
  if (invited) return h`<label class="sel gpr"><select data-pick="acask:${p.id}" aria-label="Invitation of ${p.login}"><option value="" selected>${p.late ? 'Ran out' : 'Invited'}</option><option value="out" data-cut>Take back</option></select>${icon('down')}</label>`
  return free ? h`<span data-k="${'r' + A.turn}">${roles({ ...r, roles: r.org ? r.roles : ['write'] }, p.own || p.role, 'acrole:' + p.login, `What ${p.login} may do`, 'Remove')}</span>` : h`<span class="gpw">${p.owner ? 'Owner' : p.own || NAME[p.role]}</span>`
}
export const row = (k, pic, a, b, end = '', href = '') => { const x = h`${pic}<span class="gpn"><b class="cut">${a}</b>${b ? h`<small class="cut">${b}</small>` : ''}</span>${end}`; return href ? h`<a class="gpp" data-k="${k}" href="${href}">${x}</a>` : h`<div class="gpp" data-k="${k}">${x}</div>` }

/** Everyone on the project in one list: who GitHub lets in, and among them who is here now and what they are on. */
export function everyone(repo, me, mine, ps, line, state) {
  const r = A.of[repo], left = [...ps]
  if (!r?.role) return h`${row('me', avatar(me.name || 'You', me.id || 'me', 'on'), me.name ? h`${me.name} <i>you</i>` : 'You', mine)}${ps.map(p => row(p.id, avatar(p.name, p.id, state(p)), p.name, line(p)))}`
  const l = r.people.map(p => {
    const you = same(p.login, r.login), i = left.findIndex(x => same(x.login, p.login)), on = !you && i >= 0 ? left.splice(i, 1)[0] : null
    return row('g' + p.login, avatar(p.login, you ? me.id || 'me' : p.login, you ? 'on' : on ? state(on) : '', p.face), you ? h`${p.login} <i>you</i>` : p.login, you ? mine : on ? line(on) : '', right(repo, r, p))
  })
  return h`${l}${left.map(p => row(p.id, avatar(p.name, p.id, state(p)), p.name, line(p)))}${r.asked.map(i => row('i' + i.id, avatar(i.login, i.login, '', i.face), i.login, '', right(repo, r, i, true)))}`
}
export function invite(repo) {
  const r = A.of[repo]
  if (!r) return h`<div class="gpi wait" data-k="gpi"></div>`
  if (!r.change) return ''
  return h`<div class="gpi" data-k="gpi">${icon('people')}<input type="text" id="acwho" data-in="acwho" maxlength="80" value="${A.who}" placeholder="Invite by GitHub name" aria-label="Name on GitHub" autocomplete="off" spellcheck="false">${r.org ? roles(r, A.role, 'acnew', 'What they may do') : ''}<button class="gpg" data-act="acadd" data-repo="${repo}" aria-label="Invite" title="Invite" ${A.busy || !A.who.trim() ? 'disabled' : ''}>${A.busy === 'add' ? h`<i class="spin"></i>` : icon('send')}</button></div>`
}
/** One quiet line on what GitHub holds you to here. */
export function rule(repo) {
  const r = A.of[repo]
  const s = r?.send || (r?.main ? `Changes to ${r.branch} go by pull request${r.reviews ? `, ${many(r.reviews, 'approval')}` : ''}` : '')
  return s ? h`<p class="gpl">${icon('lock')}<span>${s}</span></p>` : ''
}

async function go(repo, busy, body, said) {
  A.busy = busy; A.sure = ''; changed()
  try { A.of[repo] = await post('access', { repo, ...body }); if (said) toast(said); return true } catch (e) { toast(e.message, true) } finally { A.busy = ''; A.turn++; changed() }
}
export const ACCACT = {
  acsure(e, d) { A.sure = d.v || ''; changed() },
  async acadd(e, d) { const who = A.who.trim(); if (who && await go(d.repo, 'add', { do: 'add', login: who, role: A.of[d.repo].org ? A.role : 'write' }, `GitHub sent ${who} an invitation`)) { A.who = ''; changed() } },
  acout: (e, d) => go(d.repo, d.v, { do: 'remove', login: d.v }, `${d.v} no longer has access`),
  accancel: (e, d) => go(d.repo, 'i' + d.id, { do: 'cancel', id: +d.id }, 'Invitation taken back'),
}
export const ACCIN = { acwho: v => { A.who = v; changed() } }
/** From a list: "acnew", "acrole:" and a name, or "acask:" and an invitation's number. */
export const accPick = (id, v) => {
  if (id === 'acnew') A.role = v
  else if (v === 'out') A.sure = id.startsWith('acask:') ? 'i' + id.slice(6) : id.slice(7)
  else if (v) return go(at, id.slice(7), { do: 'role', login: id.slice(7), role: v })
  changed()
}
