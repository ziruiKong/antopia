// The first page: say what should happen. Nothing else is on it.
import { h } from './core.js?v=d3e30099f3'
import { all } from './store.js?v=7a4e8536ff'
import { hero } from './start.js?v=31237e95e1'
import { wordmark } from './logo.js?v=bee192d599'

export const dash = () => h`<div class="page dash"><canvas id="field" class="fld scene9" data-home data-own data-k="fld" aria-hidden="true"></canvas><div class="hb2">${wordmark}</div>${hero()}
  ${all().length ? '' : h`<p class="hb5 mute"><button class="link" data-act="practice">Practise first</button> with scripted agents. It costs nothing.</p>`}</div>`
