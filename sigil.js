// A project's own sign: a small figure in lit dots, the same way the ants are drawn.
// Which one it gets follows from its folder, so it keeps it; two projects next to each other never share one.
import { raw } from './core.js'

// 5 by 5. "#" is lit, "+" is lit softly.
const FIGURES = [
  '+###+#+++##+#+##+++#+###+', '..#...+#+.##+##.+#+...#..', '#...##+.+#.+#+.#+.+##...#', '..#...###.##+##.+.+..+.+.',
  '##...##+...##+...##+...##', '+.#.+.+#+.###.#.+#+.+.#.+', '#+#+#+...+#...#+...+#+#+#', '.###.#+.+#.+#+..+#+...#..',
  '...##..##+.##+.##+..#+...', '#.#.#+#+#+..#..+#+#+#.#.#', '.##..#++#.#++##.##++#.##.', '#####+...+.###..+.+...#..',
]
const HUES = [['#e4572e', '#f2a65a'], ['#3b6cf6', '#3bb8f0'], ['#12936a', '#8bc34a'], ['#8a4bf0', '#e06ad6'], ['#c98a00', '#f2c230'], ['#0e8fa8', '#5fd0c5'], ['#d1335b', '#f58aa7']]
const hash = s => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0 }

export function sigil(repo, all = [repo], n = 18) {
  const taken = new Set(), hues = new Set()
  let f = 0, c = 0
  for (const r of all) {
    const h = hash(r)
    f = h % FIGURES.length; for (let k = 0; taken.has(f) && k < FIGURES.length; k++) f = (f + 1) % FIGURES.length
    c = (h >>> 8) % HUES.length; for (let k = 0; hues.has(c) && k < HUES.length; k++) c = (c + 1) % HUES.length
    taken.add(f); hues.add(c)
    if (r === repo) break
  }
  const dots = [...FIGURES[f]].map((d, i) => d === '.' ? '' : `<circle cx="${i % 5 * 3.4 + 2.2}" cy="${(i / 5 | 0) * 3.4 + 2.2}" r="1.38" fill="${HUES[c][d === '#' ? 0 : 1]}"/>`).join('')
  return raw(`<svg class="sigil" width="${n}" height="${n}" viewBox="0 0 18 18" aria-hidden="true">${dots}</svg>`)
}
/** A folder, drawn in blue. */
export const FOLD = raw('<svg class="i fdi" viewBox="0 0 24 24" fill="none" stroke="#3f7ee8" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 20h16a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.900a2 2 0 0 1-1.690-.900L9.600 3.900A2 2 0 0 0 7.930 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2Z"/><path d="M2 10h20"/></svg>')
