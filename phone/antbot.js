// The sign of a bot: a symmetric field of 7 by 7 points, laid out as an ant is built. From the top: feelers, head,
// waist with its legs, back. No face and no costume: one colour, and no two kinds have the same sign.
// Each sign is its left half, row by row: the outermost point first, the middle one last.
const SIGN = {
  atta: ['#d6401a', '#f08a3c', 'x... .x.. .xxx x.xx .x.x x.xx ..xx'], lasius: ['#1d5fe6', '#23a7e0', '.x.. ..xx ..xx x..x .xxx x.xx ..xx'],
  messor: ['#9a5b00', '#eaa21a', '..x. .xxx .xxx x..x .x.x x.xx ..xx'], formica: ['#d11f4f', '#3c3f4a', 'x... .x.x ..xx x..x .x.x x.xx x..x'],
  myrmica: ['#c0267e', '#f07ab8', 'x... .x.. ..xx xx.x ...x xxxx ...x'], eciton: ['#6d35de', '#a987f5', 'xx.. x.xx ..xx x..x .x.x x..x ...x'],
  pheidole: ['#0b8074', '#36c3b0', '.x.. xxxx xxxx .xxx x..x .x.x x.xx'], oecophylla: ['#25883a', '#8fc31f', 'x... .x.. ..x. x..x .x.x x..x x.xx'],
  tapinoma: ['#5b6b80', '#9db0c6', '..x. ..xx x..x .x.x .xxx x.xx ....'], ponera: ['#27389b', '#6f7ff0', 'x... .xx. ..xx x.xx .x.x x.xx ...x'],
  cataulacus: ['#4a4d57', '#e0b400', '.x.. .xxx x.xx .xxx x.xx .xxx x.xx'], camponotus: ['#15171c', '#c98a2b', 'x... .xxx .xxx x..x .xxx x.xx x..x'],
  dorylus: ['#8f1d1d', '#e4574f', '.... .xxx x.xx .xxx x.xx .xxx ..xx'], solenopsis: ['#e8481c', '#5a1a10', '..x. ..xx x..x .xxx xxxx x.xx ..xx'],
  crematogaster: ['#a8541f', '#2b2f3a', '.x.. ..xx x..x .xxx x.xx ..xx ...x'], polyrhachis: ['#23252c', '#d9a514', 'x... .x.x x.xx .xxx xxxx .xxx x.xx'],
  myrmecia: ['#e0561f', '#1d1f26', 'xx.. .xxx ..xx x..x .x.x xx.x x..x'], odontomachus: ['#7a2f12', '#c65a2a', 'x..x x..x .xxx ..xx x..x .xxx x..x'],
  harpegnathos: ['#e79b1e', '#8a3b12', 'x..x .x.x ..xx xx.x ...x .xxx x..x'], pogonomyrmex: ['#b8321a', '#e3714a', '.x.. .xxx xxxx ..x. x.xx .x.x x.xx'],
  cephalotes: ['#1c1e24', '#9aa3b2', '.... xxxx xxxx x.xx .xxx x.xx ..xx'], acromyrmex: ['#8c4a1c', '#d08a4a', 'x... xxxx .xxx x.x. .x.x xxxx ..xx'],
  dinoponera: ['#101a3a', '#4a62b8', 'x... .xxx xxxx x.xx .x.x xxxx .x.x'], paraponera: ['#5a1f2e', '#a8485a', 'xx.. .xxx xxxx ..xx xx.x .xxx x.xx'],
  dolichoderus: ['#7b1f6a', '#f2c230', '.x.. ..xx xx.x ..xx xxxx x.xx .xx.'], linepithema: ['#8a6a4f', '#c7a98a', 'x... ..x. ..xx .x.x x..x .x.x x..x'],
  gigantiops: ['#0e6b52', '#e8c34a', '.... xx.x xxxx .x.x x..x .x.x x..x'], strumigenys: ['#c77a12', '#f4c66a', '..xx .xx. xxxx .xxx ...x xxxx ..xx'],
  neivamyrmex: ['#a01458', '#5c2a8a', '.... ..xx ..xx xx.x ..xx xx.x ..xx'], cataglyphis: ['#6f7d92', '#c9a24a', 'x... .x.. xxxx ...x xx.x ...x x.xx'],
  myrmecocystus: ['#7a3d08', '#f5a800', '.x.. ..xx x..x ..xx .xxx xxxx .xxx'], daceton: ['#b58900', '#5f7a12', 'x..x xxxx .xxx x..x xxxx .x.x x.xx'],
}
const FREE = [['#0f7fb8', '#5cc4ea'], ['#b3420e', '#f2a65a'], ['#417505', '#9ed13c'], ['#8a2be2', '#d29bff'], ['#a11a5b', '#ff8fb3'], ['#00716b', '#ffb020'], ['#3949ab', '#ff7a59']]
// for every other name: one of each part, chosen by the name
const PART = [['x... .x..', '.x.. ..x.', '..x. .xxx', 'x... ..xx', 'xx.. x..x', '.x.. .xxx', 'x..x .xx.', '.... ..xx'], ['..xx', '.xxx', 'xxxx', 'x.xx', '.x.x'], ['x..x .x.x x.xx', 'x.xx .x.x x.xx', 'xx.x ...x xxxx', 'x..x .xxx x.xx', '.x.x x..x .xxx', 'x..x .x.x x..x', '.xxx x.xx .xxx'], ['..xx', '...x', 'x..x', '.xxx', 'x.xx', '.x.x']]
const made = new Map()
/** The colours and the sign that belong to a kind of ant, or to any name. */
export function look(full) {
  const k = full.toLowerCase().replace(/ \d+$/, '')
  if (Object.hasOwn(SIGN, k)) return SIGN[k]
  if (!made.has(k)) {
    let x = 2166136261; for (const c of k) x = Math.imul(x ^ c.codePointAt(0), 16777619) >>> 0
    const of = l => { x = Math.imul(x ^ x >>> 13, 1540483477) >>> 0; return l[Math.floor(x / 4294967296 * l.length)] }
    made.set(k, [...of(FREE), PART.map(of).join(' ')])
  }
  return made.get(k)
}
/** Seven rows of seven: is there a point? */
export const points = full => look(full)[2].split(' ').map(r => [...r, ...[...r].reverse().slice(1)].map(c => c === 'x'))
/** The sign as a drawing. Without `field` the empty places are left out, for sizes where they would only blur. */
export function draw(full, field) {
  const [a, z] = look(full), at = (r, j, on) => r.map((v, i) => v === on ? `M${i},${j}h0` : '').join('')
  return `<svg class="antsvg" style="--a:${a};--g:${z}" viewBox="-.62 -.62 7.24 7.24" aria-hidden="true">${points(full).map((r, j) => `<g style="--r:${j * 2}">${field ? `<path class="off" d="${at(r, j, false)}"/>` : ''}<path d="${at(r, j, true)}"/></g>`).join('')}</svg>`
}
