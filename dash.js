// The first page: say what should happen. Nothing else is on it.
import { h } from './core.js?v=06a6512a7f'
import { all } from './store.js?v=4742d021c3'
import { N, hero } from './start.js?v=065ec1481f'
import { P } from './plan.js?v=b4875bcfc7'
import { pulse } from './pulse.js?v=afc8ee5877'
import { wordmark } from './logo.js?v=2c109510ad'
import { back, choice, pictured } from './backs.js?v=4f04574f55'

export const dash = () => h`<div class="page dash ${pictured() ? 'pic' : ''}">${back()}${choice()}<div class="hb2">${wordmark}</div>${hero()}${N.split || N.swarm || N.many || P.answer ? '' : pulse()}
  ${all().length ? '' : h`<p class="hb5 mute"><button class="link" data-act="practice">Practise first</button> with scripted agents. It costs nothing.</p>`}</div>`
