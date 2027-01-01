// The first page: say what should happen. Nothing else is on it.
import { h } from './core.js?v=6fda234961'
import { all } from './store.js?v=c024a580d3'
import { N, hero } from './start.js?v=c224f4dcdf'
import { P } from './plan.js?v=8569920495'
import { pulse } from './pulse.js?v=37f8e4e918'
import { wordmark } from './logo.js?v=b824ffa4f6'

export const dash = () => h`<div class="page dash"><canvas id="field" class="fld scene9" data-home data-own data-k="fld" aria-hidden="true"></canvas><div class="hb2">${wordmark}</div>${hero()}${N.split || N.swarm || N.many || P.answer ? '' : pulse()}
  ${all().length ? '' : h`<p class="hb5 mute"><button class="link" data-act="practice">Practise first</button> with scripted agents. It costs nothing.</p>`}</div>`
