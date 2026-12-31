// The first page: say what should happen. Nothing else is on it.
import { h } from './core.js?v=57a86d63bd'
import { all } from './store.js?v=57a86d63bd'
import { hero } from './start.js?v=57a86d63bd'
import { wordmark } from './logo.js?v=57a86d63bd'

export const dash = () => h`<div class="page dash"><canvas id="field" class="fld scene9" data-home data-own data-k="fld" aria-hidden="true"></canvas><div class="hb2">${wordmark}</div>${hero()}
  ${all().length ? '' : h`<p class="hb5 mute"><button class="link" data-act="practice">Practise first</button> with scripted agents. It costs nothing.</p>`}</div>`
