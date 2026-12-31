// A project's own sign: a small thing in two colours, drawn in dots like the signs of the pages, nine by nine.
// Which one it gets starts from its folder and is then kept, so it is the same everywhere; no two share one while there are enough.
import { raw } from './core.js?v=57a86d63bd'

// "#" is a dot of the first colour, "+" one of the second.
const FIGURES = [
  '..#####.. .##+####. ####+#+## ##+###### ######### ...+++... ...+++... ...+++... ..+++++..',      // mushroom
  '.....#### ...####+# ..####+## .####+##. .###+###. .##+###.. .#+###... .+....... +........',      // leaf
  '......+.. .....+++. ......+.. ...#..... ..###..#. .#####.## .######## ######### .........',      // mountain
  '....#.... .#.....#. ...###... ..#####.. #.#####.# ......... ++.+++.++ ......... .+++.+++.',      // sunrise
  '..##.##.. .#######. .###+###. ..#+++#.. .###+###. .#######. ..##+##.. ....+.... ...++....',      // flower
  '......... ..#####.. .#+###+#. ##+###+## ######### .##+#+##. ..#+#+#.. ...###... ....#....',      // gem
  '....#.... ...###... ...#+#... ...###... ..#####.. .#######. .#.###.#. ...+.+... ....+....',      // rocket
  '....#.... ...###... ..#####.. .#######. ######### .+++++++. .+++.+++. .+++.+++. .+++.+++.',      // house
  '......... +...###.. ++.#####. +++###.## +++###### ++.#####. +...###.. ......... .........',      // fish
  '..+..+... ...+..+.. ..+..+... ......... #######.. #######+. #######.+ #######+. .#####...',      // cup
  '....#.... ...###... ..#####.. ...###... ..#####.. .#######. ######### ....+.... ....+....',      // tree
  '...###... ..#####.. .#######. ######### ######### ......... .+..+..+. +..+..+.. .........',      // rain
  '.....##.. ....##... ...##.... ..######. .....++.. ....++... ...++.... ...+..... .........',      // bolt
  '......... ...###.++ ..#####+. .#####+#. .####+##. .##++###. .++####.. ++.###... .........',      // planet
  '##.....## ###.+.### ####+#### .###+###. ..##+##.. .###+###. .##.+.##. .##...##. .........',      // butterfly
  '....#.... ....##... ....###.. ....####. ....##### ....#.... +++++++++ .+++++++. ..+++++..',      // boat
  '..####... .##..##.. .#....#.. .##..##.. ..####... ...++.... ...++++.. ...++.... ...+++...',      // key
  '......... #...#...# ##.###.## ######### ######### ######### ......... +++++++++ .........',      // crown
  '##.....## ###...### ######### ######### ##+###+## ######### ####+#### .#######. ..#####..',      // cat
  '..#####.. .#.....#. #..+++..# #.+++++.# #.+++++.# #.+++++.# #..+++..# .#.....#. ..#####..',      // target
  '....++... ....+.... .###.###. ######### ######### ######### .#######. .#######. ..##.##..',      // apple
  '...###... ..#####.. .#######. .#######. .+++++++. ..+++++.. ..+++++.. ...+++... ....+....',      // cone
]
const HUES = [['#e4572e', '#f2a65a'], ['#3b6cf6', '#3bb8f0'], ['#12936a', '#8bc34a'], ['#8a4bf0', '#e06ad6'], ['#c98a00', '#e4572e'], ['#0e8fa8', '#f2a65a'], ['#d1335b', '#3bb8f0'], ['#4a5bd4', '#f28b6a'], ['#5f9e2f', '#c98a00'], ['#c0469a', '#6a8ff0']]
const hash = s => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0 }
let kept
try { kept = JSON.parse(localStorage.signs || '{}') } catch { kept = {} }
/** The figure and the colours of a project, as numbers. A new one takes what the others don't have. */
function mine(repo, all) {
  const free = (at, n, used) => { for (let k = 0; k < n; k++) if (!used.has((at + k) % n)) return (at + k) % n; return at % n }
  let fresh = false
  for (const r of all.includes(repo) ? all : [...all, repo]) if (!(kept[r]?.[0] < FIGURES.length && kept[r][1] < HUES.length)) {
    const h = hash(r), others = Object.keys(kept).filter(x => x !== r).map(x => kept[x])
    kept[r] = [free(h % FIGURES.length, FIGURES.length, new Set(others.map(x => x[0]))), free((h >>> 8) % HUES.length, HUES.length, new Set(others.map(x => x[1])))]; fresh = true
  }
  if (fresh) try { localStorage.signs = JSON.stringify(kept) } catch { /* Kept for this visit only. */ }
  return kept[repo]
}
const drawn = {}
export function sigil(repo, all = [repo], n = 18) {
  if (repo == null) return ''
  const [f, c] = mine(repo, all.filter(r => r != null))
  return drawn[[f, c, n]] ??= raw(`<svg class="sigil" width="${n}" height="${n}" viewBox="0 0 18 18" fill="none" stroke-width="1.76" stroke-linecap="round" aria-hidden="true">${['#', '+'].map((k, i) => `<path stroke="${HUES[c][i]}" d="${FIGURES[f].split(' ').flatMap((r, y) => [...r].map((v, x) => v === k ? `M${x * 2 + 1} ${y * 2 + 1}h.01` : '')).join('')}"/>`).join('')}</svg>`)
}
/** A folder, drawn in blue. */
export const FOLD = raw('<svg class="i fdi" viewBox="0 0 24 24" fill="none" stroke="#3f7ee8" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 20h16a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.900a2 2 0 0 1-1.690-.900L9.600 3.900A2 2 0 0 0 7.930 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2Z"/><path d="M2 10h20"/></svg>')
