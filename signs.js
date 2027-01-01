// The signs people and agents put on a line in the room, set in points like every other picture here.
import { h } from './core.js?v=d3e30099f3'
const INK = 'light-dark(#26262a,#e8e8ec)'
const PICS = {
  up: ['Good', { '#': '#f0a020' }, '....##...|....##...|...###...|...#.....|##.######|##.######|##.######|##.#####.|##.#####.'],
  heart: ['Thanks', { '#': '#ee4b6a' }, '.##...##.|####.####|#########|#########|#########|.#######.|..#####..|...###...|....#....'],
  party: ['Well done', { '#': '#8b5cf0', o: '#f0a020', x: '#ee4b6a', v: '#22a565' }, '...x...v.|.o...v...|....x..o.|..##...x.|..####...|.#####.v.|.#####...|#####..o.|###......'],
  eyes: ['Looking at it', { '#': INK, o: '#4c86f0' }, '.........|.###.###.|#...#...#|#...#...#|#.oo#.oo#|#.oo#.oo#|#...#...#|.###.###.|.........'],
  check: ['Settled', { '#': '#22a565' }, '.........|........#|.......##|......##.|#....##..|##..##...|.####....|..##.....|.........'],
  laugh: ['Made me laugh', { '#': '#f6b51e', o: '#6b3f05' }, '..#####..|.#######.|##o###o##|##o###o##|#########|#ooooooo#|##ooooo##|.##ooo##.|..#####..'],
  ask: ['I don’t follow', { '#': '#3f7ee8' }, '..#####..|.##...##.|......##.|.....##..|....##...|....##...|.........|....##...|....##...']
}
export const SIGNS = Object.keys(PICS), signName = k => PICS[k]?.[0] || ''
export const signPic = k => { const [, tone, rows] = PICS[k], by = {}; rows.split('|').forEach((l, y) => [...l].forEach((c, x) => { if (tone[c]) by[c] = (by[c] || '') + `M${x + .5} ${y + .5}h0` })); return h`<svg class="sg0" viewBox="0 0 9 9" aria-hidden="true">${Object.entries(by).map(([c, d]) => h`<path d="${d}" style="stroke:${tone[c]}"/>`)}</svg>` }
