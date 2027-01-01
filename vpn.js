import { h, icon, post, since, toast } from './core.js?v=06a6512a7f'
import { changed } from './store.js?v=4742d021c3'
import { D2 } from './downs.js?v=6d8476f59c'
import './shield.js?v=703cb35dc9'

let state, editor, confirmation, credential, busy = false, polling = false, timer, version = 0, seen = ''
const label = { ssh: 'SSH', https: 'HTTPS proxy', socks: 'SOCKS5', wire: 'WireGuard' }
const button = (act, text, id = '') => h`<button type="button" class="btn" data-act="${act}" data-id="${id}">${text}</button>`
const selected = () => state?.connections.find(x => x.id === state.selected)
const shield = on => h`<svg class="i vpn-shield ${on ? 'filled' : ''}" viewBox="0 0 16 16" aria-hidden="true"><path d="M8 1.7 13 3.6v4.1c0 3-2 5.2-5 6.7-3-1.5-5-3.7-5-6.7V3.6Z"/></svg>`
const ring = h`<svg class="dlr any" viewBox="0 0 28 28" aria-hidden="true"><circle cx="14" cy="14" r="12.5"/><circle cx="14" cy="14" r="12.5" pathLength="100" stroke-dasharray="26 100"/></svg>`

function schedule() {
  clearTimeout(timer)
  timer = null
  if (state && state.state !== 'off' || D2.open === 'vpn') timer = setTimeout(refresh, D2.open === 'vpn' ? 1000 : 2500)
}

async function refresh() {
  timer = null
  if (busy || polling) return schedule()
  polling = true
  const before = version
  try {
    const next = await post('vpn', { do: 'status' })
    if (before === version) {
      // The figures move every second; the page is only drawn again for them while someone looks.
      const told = JSON.stringify(D2.open === 'vpn' || location.hash === '#/settings/browser' ? next : [next.state, next.error, next.selected])
      if (next.state === 'off') confirmation = credential = null
      state = next
      if (told !== seen) { seen = told; changed() }
    }
  } catch { /* the local app may be starting */ }
  finally { polling = false; schedule() }
}

async function act(body) {
  if (busy) return
  version++
  busy = true
  changed()
  try {
    const next = await post('vpn', body)
    state = next
    if (['on', 'go', 'here'].includes(body.do)) {
      confirmation = next.confirm ? { id: next.confirm, fingerprint: next.fingerprint } : null
      credential = next.credential
    }
    if (body.do === 'off') confirmation = credential = null
    if (body.do === 'put') editor = null
  } catch (e) { toast(e.message, true) }
  finally { busy = false; changed(); schedule() }
}

function read(name, clear = false) {
  const el = document.getElementById('vpn-' + name)
  const value = el?.value || ''
  if (clear && el) el.value = ''
  return value
}

async function conf(name) {
  const el = document.getElementById('vpn-' + name)
  const file = el?.files[0]
  if (!file) return ''
  el.value = ''
  if (file.size > 8192) throw new Error('Choose a WireGuard configuration under 8 KB.')
  return file.text()
}

async function sendWithFile(body, name) {
  try { await act({ ...body, conf: await conf(name) }) }
  catch (e) { toast(e.message, true) }
}

export function vpnButton() {
  const mode = state?.state || 'off'
  return h`<span class="wbh vpn-button" data-k="vpn"><button type="button" class="tool dl1" data-act="vpnmenu" aria-label="VPN" title="VPN" aria-expanded="${D2.open === 'vpn'}">${mode === 'connecting' ? ring : shield(mode !== 'off')}${mode === 'paused' ? h`<span>Paused</span>` : ''}</button></span>`
}

const WORD = { off: 'Off', connecting: 'Connecting', paused: 'Paused, nothing gets out' }
const big = n => n >= 1e9 ? (n / 1e9).toFixed(1) + ' GB' : n >= 1e6 ? (n / 1e6).toFixed(n < 1e7 ? 1 : 0) + ' MB' : n >= 1e3 ? Math.round(n / 1e3) + ' KB' : (n || 0) + ' B'
/** The flag of the place a server answered from. Where there is none, the globe stays. */
const flag = c => !c || /^(AC|AP|BQ|BV|CP|DG|EA|EU|HM|IC|SH|SJ|TA|UM|XX)$/.test(c) ? '' : h`<img src="flags/${c.toLowerCase()}.svg" alt="" width="32" height="32" draggable="false">`
const SHORT = { HK: 'Hong Kong', MO: 'Macao', CN: 'Mainland China' }
const land = c => { if (SHORT[c]) return SHORT[c]; try { return new Intl.DisplayNames(['en'], { type: 'region' }).of(c) } catch { return c } }
const count = (v, w) => h`<span><b class="num">${v}</b><small>${w}</small></span>`

/** Columns of points, the newest at the right; what is not reached stays as a faint point. */
function points(list, high, word) {
  const top = Math.max(...list, 1), on = [], off = []
  list.forEach((v, x) => { const n = v ? Math.max(1, Math.round(v / top * high)) : 0; for (let y = 0; y < high; y++) (y < n ? on : off).push(`M${x * 8 + 4} ${(high - y) * 8 - 4}h0`) })
  return h`<svg class="vpn6" viewBox="0 0 ${list.length * 8} ${high * 8}" role="img" aria-label="${word}"><path class="o" d="${off.join('')}"/><path d="${on.join('')}"/></svg>`
}

/** An address of the long kind keeps its beginning and its end. */
const brief = a => { const l = a.split(':'); return l.length < 5 ? a : `${l[0]}:${l[1]} \u2026 ${l.at(-1)}` }

const place = (x, mode) => {
  const mine = x.id === state.selected && mode !== 'off'
  return h`<button type="button" class="vpn3" data-k="${x.id}" data-act="vpngo" data-id="${x.id}" aria-pressed="${mine}" ${busy ? 'disabled' : ''}><i>${flag(x.where) || icon('globe')}${mine && mode === 'on' ? TICKED : ''}</i><span><b class="cut">${x.name}</b><small class="cut">${x.where ? land(x.where) : label[x.kind]}</small></span>${mine && mode === 'connecting' ? ring : h`<small class="num">${x.ms ? `${x.ms} ms` : x.ms === 0 ? 'No answer' : ''}</small>`}</button>`
}
const TICKED = h`<em>${icon('check')}</em>`

export function vpnMenu() {
  if (D2.open !== 'vpn') return ''
  const mode = state?.state || 'off', list = state?.connections || [], row = selected()
  const last = state?.speed.at(-1) || [0, 0], ran = (state?.speed || []).slice(-36).map(([a, b]) => a + b)
  return h`<div class="wbm vpn-menu" role="dialog" data-k="vpn-menu" aria-label="VPN">
    <div class="vpn1 ${mode}"><dot-shield class="vpn2" data-own mode="${mode === 'off' && state?.error ? 'paused' : mode}" aria-hidden="true"></dot-shield><span><b class="cut">${mode === 'on' ? row?.name : 'VPN'}</b><small class="cut">${mode === 'on' ? h`${row?.where && land(row.where) !== row.name ? `${land(row.where)}, ` : ''}${since(state.since)}` : WORD[mode]}</small>${mode === 'on' && state.address ? h`<small class="num" title="${state.address}">${brief(state.address)}</small>` : ''}</span>${row ? h`<input class="switch" type="checkbox" role="switch" data-act="vpntoggle" aria-label="VPN" ${mode !== 'off' ? 'checked' : ''} ${busy ? 'disabled' : ''}>` : ''}</div>
    ${mode === 'on' ? h`<div class="vpn7">${points([...Array(36 - ran.length).fill(0), ...ran], 5, 'Traffic in the last seconds')}<div>${count(big(last[0]) + '/s', 'Down')}${count(big(last[1]) + '/s', 'Up')}${count(big(row?.today), 'Today')}${count(big(row?.month), 'Month')}</div></div>` : ''}
    ${state?.error ? h`<p class="vpn4" role="status">${state.error}</p>` : ''}
    ${confirmation ? h`<div class="vpn5"><p>First time with this server. Is this its key?</p><code>${confirmation.fingerprint}</code><div>${button('vpnoff', 'Cancel')}<button type="button" class="btn go" data-act="vpnconfirm">Trust it</button></div></div>` : ''}
    ${credential ? h`<div class="vpn5"><div>${credential === 'wire' ? file('retry') : field('retry', 'Password', '', 255, 'password')}<button type="button" class="btn go" data-act="vpncredential">Connect</button></div></div>` : ''}
    <div class="vpn8">
      <button type="button" class="vpn3" data-k="own" data-act="vpnoff" aria-pressed="${mode === 'off'}" ${busy ? 'disabled' : ''}><i>${icon('globe')}${mode === 'off' ? TICKED : ''}</i><span><b>Your own network</b><small>Without VPN</small></span></button>
      ${list.map(x => place(x, mode))}
      ${state?.here ? h`<button type="button" class="vpn3" data-k="here" data-act="vpnhere" ${busy ? 'disabled' : ''}><i>${icon('plug')}</i><span><b class="cut">VPN app on this computer</b><small>Found, press to use it here</small></span></button>` : ''}
    </div>
    ${list.length ? h`<label class="vpn9"><span><b>Only for sites that need it</b><small>${row?.where === 'CN' ? 'Chinese sites go through it' : 'Chinese sites stay direct'}</small></span><input class="switch" type="checkbox" role="switch" data-act="vpnsmart" ${state.smart ? 'checked' : ''} ${busy ? 'disabled' : ''}></label>` : ''}
    ${mode === 'on' ? '' : h`<div class="vpnf">${mode === 'off' ? h`<button type="button" data-act="vpnadd">Add a server</button>` : ''}<a href="/vpn-guide" target="_blank" rel="noopener">Set up your own</a></div>`}
  </div>`
}

const HINT = { name: 'Home server', host: 'server.example.com', port: '22', user: 'Name on the server', key: 'Empty for your SSH agent', retry: 'Password' }
const field = (id, name, value, max, type = 'text') => h`<input id="vpn-${id}" type="${type}" aria-label="${name}" placeholder="${HINT[id] || ''}" value="${value}" maxlength="${max}" autocomplete="off" spellcheck="false">`
const file = id => h`<input type="file" id="vpn-${id}" accept=".conf" aria-label="WireGuard configuration" autocomplete="off">`

export function vpnRows(r) {
  if (!state) { if (!polling && !timer) timer = setTimeout(refresh, 0); return [] }
  const rows = state.connections.map(x => r(x.name, 'VPN', h`<span class="pf7">${label[x.kind]}</span>${state.state === 'off' ? button('vpnedit', 'Edit', x.id) : ''}`))
  if (state.days.some(Boolean)) rows.push(r('Last 30 days', 'VPN traffic data usage 流量 用量', h`<div class="vpn7">${points(state.days, 7, 'Traffic in the last 30 days')}<div>${count(big(state.days.at(-1)), 'Today')}${count(big(state.days.reduce((a, b) => a + b, 0)), '30 days')}</div></div>`, { wide: true }))
  if (state.connections.length) rows.push(r('Only for sites that need it', 'VPN 国内 国外 直连 Chinese sites directly', h`<input class="switch" type="checkbox" role="switch" data-act="vpnsmart" aria-label="Only for sites that need it" ${state.smart ? 'checked' : ''}>`))
  if (state.state !== 'off') return rows
  if (!editor) return [...rows, r('VPN', 'server guide 攻略 自建', h`<a class="link" href="/vpn-guide" target="_blank" rel="noopener">How to set up your own</a>${button('vpnedit', 'Add a server')}`)]
  const x = editor, kind = x.kind || 'ssh'
  return [...rows,
    r('Name', 'VPN', field('name', 'Name', x.name || '', 64)),
    r('Type', 'VPN', h`<label class="sel"><select id="vpn-kind" aria-label="Type">${Object.entries(label).filter(([key]) => key !== 'wire' || state.wire).map(([key, text]) => h`<option value="${key}" ${key === kind ? 'selected' : ''}>${text}</option>`)}</select>${icon('down')}</label>`),
    ...(kind === 'wire' ? [r('Configuration', 'VPN', file('conf'))] : [
      r('Host', 'VPN', field('host', 'Host', x.host || '', 254)),
      r('Port', 'VPN', field('port', 'Port', x.port || (kind === 'ssh' ? 22 : ''), 5)),
      r('User name', 'VPN', field('user', 'User name', x.user || '', 255)),
      kind === 'ssh' ? r('Key file', 'VPN', field('key', 'Key file', x.key || '', 1024))
        : r('Password', 'VPN', h`${field('password', 'Password', '', 255, 'password')}${x.hasPassword ? h`<label><input type="checkbox" id="vpn-forget"> Forget saved password</label>` : ''}`)
    ]),
    r(h`<span class="mute">Pages can reach the network your server is in</span>`, 'VPN', h`${x.id ? button('vpnremove', 'Remove', x.id) : ''}${button('vpncancel', 'Cancel')}<button type="button" class="btn go" data-act="vpnsave">Save</button>`)
  ]
}

document.addEventListener('change', e => {
  if (!e.isTrusted) return
  if (e.target.id === 'vpn-kind' && editor) {
    read('password', true)
    editor = { id: editor.id, name: read('name'), kind: e.target.value }
    changed()
  }
})

export const VPNACT = {
  vpnmenu() {
    D2.open = D2.open === 'vpn' ? '' : 'vpn'
    if (D2.open) { clearTimeout(timer); version++; post('vpn', { do: 'ping' }).then(x => { if (!busy) { state = x; changed() } }).catch(() => {}).finally(schedule) }
    changed()
  },
  vpntoggle(e) {
    if (!e.isTrusted) return
    const on = state?.state !== 'off'
    e.target.checked = on
    act({ do: on ? 'off' : 'on' })
  },
  vpngo(e, { id }) { if (e.isTrusted && (state.state !== 'on' || id !== state.selected)) act({ do: 'go', id }) },
  vpnhere(e) { if (e.isTrusted) act({ do: 'here' }) },
  vpnsmart(e) { if (e.isTrusted) act({ do: 'smart', on: !state.smart }) },
  vpnoff(e) { if (e.isTrusted && state?.state !== 'off') act({ do: 'off' }) },
  vpnconfirm(e) { if (e.isTrusted && confirmation) act({ do: 'on', confirm: confirmation.id }) },
  vpncredential(e) {
    if (!e.isTrusted) return
    if (credential === 'wire') sendWithFile({ do: 'on' }, 'retry')
    else act({ do: 'on', password: read('retry', true) })
  },
  vpnadd() {
    D2.open = ''; editor = { kind: 'ssh' }; location.hash = '#/settings/browser'; changed()
  },
  vpnedit(e, { id }) {
    editor = id ? state.connections.find(x => x.id === id) : { kind: 'ssh' }
    changed()
  },
  vpncancel() { read('password', true); editor = null; changed() },
  vpnremove(e, { id }) {
    if (e.isTrusted && window.confirm('Remove this connection?')) { editor = null; act({ do: 'remove', id }) }
  },
  vpnsave(e) {
    if (!e.isTrusted || busy || !editor) return
    const kind = read('kind')
    const body = { do: 'put', id: editor.id, name: read('name'), kind, host: read('host'), port: read('port'),
      user: read('user'), key: read('key'), password: read('password', true),
      forget: !!document.getElementById('vpn-forget')?.checked }
    if (kind === 'wire') sendWithFile(body, 'conf')
    else act(body)
  },
}

export function vpnSeen() {
  if (!state && !timer && !polling) timer = setTimeout(refresh, 0)
}

