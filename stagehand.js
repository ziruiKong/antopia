// A hand that uses the interface: it points, presses, types and holds as a person does, and the picture goes near to what it does.
// Everything it touches is the real interface, and the interface answers by itself. The first press of a visitor takes it away.
let hand = null, off = false, seen = () => true, at = [700, 560]
const nap = ms => new Promise((ok, no) => { let left = ms, was = performance.now(); const i = setInterval(() => { const n = performance.now(); if (off) { clearInterval(i); return no(OFF) } if (seen()) left -= n - was; was = n; if (left <= 0) { clearInterval(i); ok() } }, 16) }), OFF = { off: true }
const shown = e => e && e.getClientRects().length > 0 && e.getBoundingClientRect().width > 0
const all = s => [...document.querySelectorAll(s)].filter(shown), one = s => all(s)[0]
const word = (s, w) => all(s).find(e => (e.textContent + '|' + (e.ariaLabel || '')).replace(/\s+/g, ' ').toLowerCase().includes(w.toLowerCase()))
async function till(f, most = 4000) { for (let n = 0; n < most; n += 50) { const e = f(); if (e) return e; await nap(50) } (globalThis.HANDLOG ||= []).push('nothing: ' + f); throw OFF }
// The camera is a transform of the page itself: the graphics card only enlarges what is drawn already. All places are those of the page as a whole.
const B = document.body, view = () => new DOMMatrix(getComputedStyle(B).transform), held = (v, a) => Math.min(0, Math.max(a, v))
const mid = (e, x = .5, y = .5) => { const r = e.getBoundingClientRect(), m = view(); return [(r.left + r.width * x - m.e) / m.a, (r.top + r.height * y - m.f) / m.a] }
/** The picture goes near: to a part of the page, `k` times as large. Without a part it goes back to the whole. */
function near(e, k = 1.6, ms = 1100, x = .5, y = .5) {
  parent.postMessage({ near: !!e }, '*')
  const W = innerWidth, H = innerHeight, [a, b] = e ? mid(e, x, y) : [0, 0], z = e ? k : 1, was = view().toString()
  const to = `matrix(${z}, 0, 0, ${z}, ${held(W / 2 - a * z, W - W * z)}, ${held(H / 2 - b * z, H - H * z)})`
  B.style.transformOrigin = '0 0'; B.style.transform = to; const t = B.animate([{ transform: was }, { transform: to }], { duration: ms, easing: 'cubic-bezier(.6,0,.2,1)' })
  if (!e) t.onfinish = () => { if (B.style.transform === to) B.style.transform = '' }
}
async function go(e, x = .5, y = .5) {
  const to = mid(e, x, y), d = Math.hypot(to[0] - at[0], to[1] - at[1]), ms = Math.min(950, 260 + d * .9), bow = Math.min(70, d * .14), nx = -(to[1] - at[1]) / (d || 1), ny = (to[0] - at[0]) / (d || 1), l = []
  for (let i = 0; i <= 24; i++) { const k = i / 24, q = k < .5 ? 4 * k ** 3 : 1 - (-2 * k + 2) ** 3 / 2, s = Math.sin(Math.PI * q) * bow; l.push({ transform: `translate(${at[0] + (to[0] - at[0]) * q + nx * s}px,${at[1] + (to[1] - at[1]) * q + ny * s}px)` }) }
  hand.animate(l, { duration: ms, fill: 'forwards' }); at = to; await nap(ms + 40)
}
const ev = (T, n, e, o) => { const m = view(); return e.dispatchEvent(new T(n, { bubbles: true, cancelable: true, composed: true, view: window, clientX: at[0] * m.a + m.e, clientY: at[1] * m.a + m.f, button: 0, detail: 1, pointerType: 'mouse', isPrimary: true, ...o })) }
const down = e => { hand.classList.add('dn'); ev(PointerEvent, 'pointerdown', e, { buttons: 1 }); ev(MouseEvent, 'mousedown', e, { buttons: 1 }) }
const up = e => { hand.classList.remove('dn'); ev(PointerEvent, 'pointerup', e); ev(MouseEvent, 'mouseup', e) }
async function press(f, x, y) { let e = typeof f === 'function' ? await till(f) : f; await go(e, x, y); if (typeof f === 'function') e = f() || e; down(e); await nap(110); up(e); e.click(); await nap(160) }
async function hold(f, ms) { let e = await till(f); await go(e); e = f() || e; down(e); await nap(ms); up(f() || e) }
async function type(f, text, per = 42) {
  const e = await till(f); await go(e, .22); down(e); await nap(90); up(e); e.click(); const set = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value').set
  for (let i = 1; i <= text.length; i++) { const t = f() || e; set.call(t, text.slice(0, i)); t.setSelectionRange?.(i, i); t.dispatchEvent(new InputEvent('input', { bubbles: true, data: text[i - 1], inputType: 'insertText' })); await nap(per * (text[i - 1] === ' ' ? 1.5 : .6 + Math.random() * .8)) }
  await nap(260)
}
/** Scroll the page that holds `e`, evenly. */
async function roll(e, by, ms = 1500) {
  let p = e; while (p && !(p.scrollHeight > p.clientHeight + 4 && /auto|scroll/.test(getComputedStyle(p).overflowY))) p = p.parentElement; if (!p) return
  const a = p.scrollTop, t0 = performance.now(); let stop = false
  const f = n => { if (stop || off) return; const k = Math.min(1, (n - t0) / ms), q = k < .5 ? 2 * k * k : 1 - (-2 * k + 2) ** 2 / 2; p.scrollTop = a + by * q; if (k < 1) requestAnimationFrame(f) }; requestAnimationFrame(f); await nap(ms + 60); stop = true
}
const act = (a, w = '') => () => w ? word(`[data-act=${a}]`, w) : one(`[data-act=${a}]`), side = w => () => all('.pane a').find(e => e.textContent.trim().startsWith(w)), area = () => one('.work2 textarea') || one('textarea')

const PLAY = {
  // One sentence goes in, one more agent sets off, and there they all are, at work at the same time.
  side: [20, async () => {
    await nap(500); near(area(), 1.75, 1300, .5, .8); await type(area, 'Add gift cards, test them and write the page')
    await press(act('newgo')); near(null, 1, 900); await nap(1500)
    await press(side('corner-shop')); await nap(700); await press(act('slim')); await nap(600)
    near(one('.work2'), 1.3, 1300, .3, .36); await nap(2600); near(null, 1, 1000); await roll(all('[data-act=naming]')[0], 520, 1900)
    await press(act('view', 'Graph')); await nap(600); near(one('.work2'), 1.3, 1400, .5, .2); await nap(2300); near(null, 1, 900); await nap(900)
  }],
  // Everyone is asked at once, and everyone answers about its own work.
  talk: [18, async () => {
    await nap(900); near(area(), 1.5, 1300, .5, 1); await type(area, '@all How far are you?'); near(area(), 1.3, 900, .5, -3)
    await press(() => one('.work2 [data-act=roomsay],.work2 form button[type=submit]') || word('.work2 button', 'send')); await nap(7600)
    near(null, 1, 1000); await press(act('teamsee', 'Colony')); await nap(700); near(one('.work2'), 1.25, 1200, .5, .25); await nap(1900); near(null, 1, 900); await nap(700)
  }],
  // A question and a risky command, each answered in one press; then every answer so far.
  ask: [19, async () => {
    await nap(700); near(act('pick')(), 1.6, 1300, 1, -.2); await nap(1300); await press(act('pick', 'Best one')); await nap(300); if (act('reply')()) await press(act('reply')); await nap(1500); near(null, 1, 900); await nap(1300)
    await press(act('nextup')); await nap(700); near(act('deny')(), 1.65, 1200, -1.5, -1.5); await nap(2300); await press(act('deny')); await nap(1700); near(null, 1, 1000)
    await press(side('Approvals')); await nap(900); near(one('.work2'), 1.35, 1300, .35, .4); await nap(2000); near(null, 1, 900); await nap(700)
  }],
  // What it did, what it changed, where the time went; then it goes in.
  check: [20, async () => {
    await nap(1100); await press(act('tab', 'Files')); await nap(500); near(one('.work2'), 1.4, 1200, .62, .42)
    await press(() => word('.work2 [data-act]', 'coupons.py')); await nap(2000); near(null, 1, 900)
    await press(act('tab', 'Trace')); await nap(500); near(one('.work2'), 1.35, 1200, .45, .36); await nap(2300); near(null, 1, 900)
    await press(act('tab', 'Review')); await nap(1500); await press(act('merge')); await nap(900); near(one('[data-act=beside]'), 1.5, 1200, .5, 6); await nap(1900); near(null, 1, 900); await nap(600)
  }],
  // The whole run again in a few seconds, who handed what to whom, and where the work went.
  replay: [20.5, async () => {
    await nap(600); await press(act('rpplay')); near(one('.work2'), 1.3, 1500, .5, .3); await nap(6000); near(null, 1, 900)
    await press(act('view', 'Handoffs')); await nap(2300); await press(act('view', 'Flow')); await nap(600); near(one('.work2'), 1.3, 1300, .5, .42); await nap(2100); near(null, 1, 900); await nap(300)
    await press(side('Pheromones')); await nap(3900)
  }],
}
export const secs = n => PLAY[n][0]
export function stop() { if (off) return; off = true; hand?.remove(); near(null, 1, 500) }
export async function play(n, look) {
  seen = look; const css = document.createElement('style')
  css.textContent = '#shand{position:fixed;left:0;top:0;z-index:2147483647;pointer-events:none;will-change:transform;transform:translate(700px,560px)}#shand svg{display:block;width:25px;height:31px;margin:-2px 0 0 -3px;transform-origin:3px 2px;transition:transform .13s;filter:drop-shadow(0 2px 3px rgb(20 20 30/.28))}#shand i{position:absolute;left:-17px;top:-17px;width:34px;height:34px;border-radius:50%;background:rgb(224 20 45/.3);transform:scale(0);opacity:0;transition:transform .35s,opacity .35s}#shand.dn svg{transform:scale(.84)}#shand.dn i{transform:scale(1);opacity:1;transition-duration:.1s}'
  document.head.append(css); hand = document.createElement('div'); hand.id = 'shand'; hand.setAttribute('aria-hidden', 'true')
  hand.innerHTML = '<i></i><svg viewBox="0 0 20 25"><path d="M2.500 2v17.200l4.300-3.800 2.700 6.300 3.300-1.400-2.700-6.100h6z" fill="#17171a" stroke="#fff" stroke-width="1.700" stroke-linejoin="round"/></svg>'; document.documentElement.style.overflow = 'hidden'; B.append(hand)
  addEventListener('pointerdown', e => e.isTrusted && stop(), true)
  const t0 = performance.now(); parent.postMessage({ act: PLAY[n][0] * 1000 }, '*')
  try { await PLAY[n][1](); (globalThis.HANDLOG ||= []).push(((performance.now() - t0) / 1000).toFixed(1)); parent.postMessage({ done: true }, '*') } catch (e) { if (e !== OFF) throw e; if (!off) parent.postMessage({ done: true }, '*') }
}
