// The menu of the small icon beside the clock, in ANTOPIA's own window on Windows (win/Tray.cs draws it).
// The window asks for it with "tray"; the answer is one line for each row, in the colours the page has now.
import { own } from './own.js?v=dc93a5fbdb'
import { FLAT, get, post } from './core.js?v=06a6512a7f'
import { LOGOS, ONE, S, all, changed } from './store.js?v=4742d021c3'
import { WORD } from './logo.js?v=2c109510ad'

const host = own ? window.chrome.webview : null, draw = document.createElement('canvas').getContext('2d', { willReadFrequently: true })
/** A colour of the theme as six digits, laid over another one where it lets that through. */
function hex(v, over) {
  const e = document.createElement('i'); e.style.cssText = `display:none;color:${v}`; document.body.append(e); const c = getComputedStyle(e).color; e.remove()
  draw.globalCompositeOperation = 'source-over'; draw.fillStyle = over || '#fff'; draw.fillRect(0, 0, 1, 1); draw.fillStyle = c; draw.fillRect(0, 0, 1, 1)
  return '#' + [...draw.getImageData(0, 0, 1, 1).data].slice(0, 3).map(n => n.toString(16).padStart(2, '0')).join('')
}
const MORE = {
  new1: '<circle class="b" cx="8" cy="8" r="6.700"/><path d="M8 4.200l3.300 3.500-1 1-1.550-1.650v4.650h-1.500V7.050L5.700 8.700l-1-1z"/>',
  start: '<path d="M2 2h5.600v5.600H2zM8.400 8.400H14V14H8.400z"/><path class="b" d="M8.400 2H14v5.600H8.400zM2 8.400h5.600V14H2z"/>',
  off: '<path class="b" d="M5.300 2.600a6.300 6.300 0 1 0 5.400 0l-.650 1.450a4.700 4.700 0 1 1-4.100 0z"/><rect x="7.200" y="1" width="1.600" height="7" rx=".800"/>',
}
const kept = new Map()
/** A drawing as a PNG at the size the screen needs, in one colour if it has none of its own. */
async function pic(key, src, w, h, tint) {
  const k = [key, w, h, tint].join(); if (kept.has(k)) return kept.get(k)
  const im = new Image(); im.src = src; try { await im.decode() } catch { return '' }
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); g.drawImage(im, 0, 0, w, h)
  if (tint) { g.globalCompositeOperation = 'source-in'; g.fillStyle = tint; g.fillRect(0, 0, w, h) }
  const s = c.toDataURL('image/png').slice(22); kept.set(k, s); return s
}
const svg = (box, w, h, inner) => 'data:image/svg+xml,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="${box}" width="${w}" height="${h}">${inner}</svg>`)
const need = t => t.pending.length || t.state === 'waiting' ? 0 : t.state === 'failed' ? 1 : t.state === 'running' ? 2 : 3
let starts = null
const go = to => { location.hash = '#/' + to }
own && setTimeout(() => get('about').then(d => { starts = d.startup ?? null }).catch(() => { }), 4000)

export async function rows(on = starts) {
  const bg = hex('var(--sheet)'), ink = hex('var(--ink)', bg), mute = hex('var(--mute)', bg), z = Math.round(16 * Math.max(1, devicePixelRatio)), l = []
  const put = (...a) => l.push(a.map(x => String(x ?? '').replace(/[\t\r\n]+/g, ' ')).join('\t'))
  const sign1 = n => pic(n, svg('0 0 16 16', z, z, (FLAT[n] || MORE[n]).replaceAll('class="b"', 'opacity=".42"')), z, z, ink), logo = async id => LOGOS.includes(id) ? pic('l' + id, globalThis.LOGO?.[id]?.replace(/^["']|["']$/g, '') || `logos/${id}.svg`, z, z, ONE.includes(id) ? ink : '') : ''
  const ts = all().filter(t => t.engine !== 'demo' && !t.lead && ['running', 'waiting', 'review', 'failed'].includes(t.state)).sort((a, b) => need(a) - need(b) || (b.created || 0) - (a.created || 0))
  const busy = ts.filter(t => need(t) === 2).length, wait = ts.reduce((n, t) => n + t.pending.length, 0), ww = Math.round(z * 5.1), u = S.update
  put('colour', bg, ink, mute, hex('var(--fill)', bg), hex('var(--line)', bg), hex('var(--act)', bg))
  put('head', await pic('word', svg('0 0 565.4 100', ww, Math.round(ww / 5.654), WORD), ww, Math.round(ww / 5.654), ink), '', wait ? `${wait} to approve` : busy ? `${busy} at work` : 'All quiet')
  for (const t of ts.slice(0, 4)) put('row', await logo(t.plays || t.engine), t.title, ['!', '!', 'o', '.'][need(t)], `go task/${t.id}/talk`)
  if (ts.length) put('line')
  put('row', await sign1('grid'), 'Open ANTOPIA', '', 'open')
  put('row', await sign1('chats'), 'New chat', '', 'new')
  put('row', await sign1('gate'), 'Approvals', wait || '', 'go approvals')
  put('row', await sign1('sliders'), 'Settings', '', 'go settings')
  if (u?.new && !u.manual) { put('line'); put('row', await sign1('new1'), `Update to ${u.new}`, '', 'update') }
  put('line')
  if (on != null) put('row', await sign1('start'), 'Open when Windows starts', on ? 'on' : 'off', 'starts')
  put('row', await sign1('off'), 'Quit ANTOPIA', '', 'quit')
  return l.join('\n')
}
const DO = {
  go: to => go(to), new: () => { go(''); changed(); setTimeout(() => document.getElementById('newtext')?.focus(), 60) },
  update: () => post('update', { do: 'start' }).catch(() => { }), starts: () => { const on = !starts; post('startup', { on }).then(() => { starts = on }).catch(() => { }) },
}
host?.addEventListener('message', async e => {
  const m = typeof e.data === 'string' ? e.data : ''
  if (m === 'tray') { let s = ''; try { s = await rows() } catch { /* it has a short menu of its own */ } host.postMessage('tray ' + s) }
  else if (m.startsWith('tray ')) { const [w, ...to] = m.slice(5).split(' '); DO[w]?.(to.join(' ')) }
})
