// The signs of a project's views: thin even lines, like the ones in the side bar. Drawn on 18 by 18, shown at 17.
import { raw } from './core.js?v=06a6512a7f'
const SIGN = {
  live: '<path d="M1.900 9.600h2.700l2.300-5.700 3.900 10.200 2.100-4.500h3.200"/>',
  graph: '<circle cx="4.200" cy="9" r="2"/><circle cx="13.300" cy="4.500" r="2"/><circle cx="13.300" cy="13.500" r="2"/><path d="M6.200 9h1.100c2.200 0 1.300-4.500 4-4.500M7.300 9c2.200 0 1.300 4.500 4 4.500"/>',
  relay: '<path d="M3.900 6.900C5 4.500 6.800 3.300 9 3.300c2.300 0 4.100 1.300 5.100 3.500M14.500 3.700l-.3 3.200-3.100-.4"/><circle cx="4.400" cy="12.200" r="2.200"/><circle cx="13.600" cy="12.200" r="2.200"/>',
  replay: '<path d="M3 6.700A6.400 6.400 0 1 1 2.600 9.300M2.700 3.500v3.300H6"/><path d="M7.700 6.900v4.200l3.300-2.100z"/>',
  plan: '<path d="M8.300 5h7M8.300 13h7M2.700 5l1.300 1.300 2.200-2.500M2.700 13l1.300 1.300 2.200-2.500"/>',
  activity: '<path d="M3.300 14.900v-3.200M7.100 14.900V6.300M10.900 14.900v-5M14.700 14.900V3.300"/>',
  flow: '<path d="M2.700 4.500h1.900c3.600 0 3.200 4.500 6.900 4.500M2.700 13.500h1.900c3.600 0 3.200-4.500 6.900-4.500"/><circle cx="13.500" cy="9" r="2"/>',
}
const drawn = {}
export const sign = n => drawn[n] ??= raw(`<svg class="i sg9" viewBox="0 0 18 18" aria-hidden="true">${SIGN[n]}</svg>`)
