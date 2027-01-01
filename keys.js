// Shortcuts drawn as the keys you press. Point at a button to see its keys; press them and the caps go down.
import { h, popover } from './core.js?v=6fda234961'

export const MAC = /Mac/.test(navigator.platform), ATSTART = MAC ? 'Open when you sign in' : 'Start with Windows'
const mac = MAC, cap = k => mac ? { Ctrl: '⌘' }[k] || k : k
export const keys = s => h`<span class="keys" aria-hidden="true">${s.split(' ').map(k => h`<kbd data-key="${k.toLowerCase()}" class="${k.length > 1 ? 'wd' : ''}">${cap(k)}</kbd>`)}</span>`
/** The key of a button, written quietly inside it. */
export const hint = (s, on) => h`<span class="kh1" aria-hidden="true">${on ? h`<svg class="i" viewBox="0 0 16 16"><path d="M3 8h10M9.200 4.200L13 8l-3.800 3.800"/></svg>` : ''}${s.split(' ').map(k => h`<b>${cap(k)}</b>`)}</span>`
export const LIST = [
  ['Anywhere', [['New chat', 'N'], ['What waits for you', 'J'], ['Say what you want', 'V'], ['Go to anything', 'Ctrl K'], ['Hide the sidebar', 'Ctrl B'], ['All shortcuts', '?']]],
  ['A request that waits for you', [['Allow', 'A'], ['Deny', 'D'], ['Later', 'S'], ['Open the task', 'O'], ['Pick an answer', '1 2 3']]],
  ['On a task', [['Terminal', 'Ctrl `'], ['Files', 'Ctrl J'], ['Send', 'Enter'], ['New line', 'Shift Enter']]],
  ['Past sessions', [['Move', '← ↑ ↓ →'], ['Open', 'Enter'], ['Back', 'Backspace']]],
]
export const sheet = () => h`<div class="scrim" data-act="shut"><div class="pal glass ksh" role="dialog" aria-label="Keyboard shortcuts"><h2>Keyboard shortcuts</h2><div>${LIST.map(([w, l]) => h`<section><h3>${w}</h3>${l.map(([a, k]) => h`<p><span>${a}</span>${keys(k)}</p>`)}</section>`)}</div></div></div>`

const NAMES = { control: 'ctrl', meta: 'ctrl', arrowup: '↑', arrowdown: '↓', arrowleft: '←', arrowright: '→' }
const press = (e, on) => { const k = NAMES[e.key?.toLowerCase()] || e.key?.toLowerCase(); if (k) for (const x of document.querySelectorAll('kbd[data-key]')) if (x.dataset.key === k) x.toggleAttribute('data-down', on) }
document.addEventListener('keydown', e => press(e, true), true)
document.addEventListener('keyup', e => press(e, false), true)
addEventListener('blur', () => document.querySelectorAll('kbd[data-down]').forEach(x => x.removeAttribute('data-down')))

const tip = Object.assign(document.createElement('div'), { id: 'keytip', popover: 'manual' })
tip.setAttribute('role', 'tooltip'); document.body.append(tip)
const float = popover(tip, 'flex')
if (!tip.showPopover) Object.assign(tip.style, { alignItems: 'center', gap: '10px' })
let over = null, wait = 0
function hide() { clearTimeout(wait); over = null; if (float.open()) float.hide() }
document.addEventListener('pointerover', e => {
  const b = e.target.closest?.('[data-keys]')
  if (b === over) return
  hide()
  if (!b) return
  over = b
  wait = setTimeout(() => {
    if (!b.isConnected) return
    tip.innerHTML = String(h`<span>${b.getAttribute('aria-label')}</span>${keys(b.dataset.keys)}`)
    float.show()
    const r = b.getBoundingClientRect(), w = tip.offsetWidth, t = tip.offsetHeight
    tip.style.left = Math.max(8, Math.min(innerWidth - w - 8, r.left + r.width / 2 - w / 2)) + 'px'
    tip.style.top = (r.bottom + t + 14 > innerHeight ? r.top - t - 8 : r.bottom + 8) + 'px'
  }, 380)
})
document.addEventListener('pointerdown', hide, true)
