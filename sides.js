// When the columns at the sides fold by themselves: when what you look at would have too little room beside them.
// A column you open again stays open there; one you put away yourself stays away.
import { E } from './around.js?v=fd89767c3e'

const SIDE = 256, BESIDE = 326
const WANT = { web: 1180, tex: 1180, see: 1040, data: 940, note: 940, term: 860, two: 1080, file: 1080 }
const kept = new Set((localStorage.sidekept || '').split(' ').filter(Boolean))
let kind = '', drawn = ''

const kindOf = (at, file, two) => two ? 'two' : file ? 'file' : WANT[at] ? at : ''
const tight = k => !!k && innerWidth - SIDE < WANT[k]
/** Is the column at the left away? */
export function away(at, file, two) {
  kind = kindOf(at, file, two)
  const slim = localStorage.slim === '1' || tight(kind) && !kept.has(kind)
  E.tight = two || innerWidth - (slim || innerWidth <= 860 ? 0 : SIDE) < 640 + BESIDE
  if (!E.tight || innerWidth < E.held - 60) E.held = 0
  drawn = sign()
  return slim
}
/** You press for it: what you want counts for pages like this one from now on. */
export function press(slim) {
  if (!slim) { kept.delete(kind); if (!tight(kind)) localStorage.slim = '1' }
  else { localStorage.slim = ''; if (tight(kind)) kept.add(kind) }
  localStorage.sidekept = [...kept].join(' ')
}
const sign = () => [tight(kind), innerWidth < SIDE + 640 + BESIDE, innerWidth < 640 + BESIDE].join()
/** The window has another width: does that change which columns there is room for? */
export const moved = () => sign() !== drawn || E.held && innerWidth < E.held - 60
