// The first page: say what should happen. Nothing else is on it.
import { h } from './core.js'
import { all } from './store.js'
import { hero } from './start.js'
import { ant } from './ant.js'
import { wordmark } from './logo.js'

export const dash = () => h`<div class="page dash"><div class="hb2"><span class="nest" id="nest">${ant('Formica', 17)}</span>${wordmark}</div>${hero()}
  ${all().length ? '' : h`<p class="hb5 mute"><button class="link" data-act="practice">Practise first</button> with scripted agents. It costs nothing.</p>`}<canvas id="crawl" class="crl" data-own data-k="crl" aria-hidden="true"></canvas></div>`
