// Signing in to GitHub, on this page: GitHub's own tool gives a code, you type it on GitHub's page, and this goes on by itself.
import { get, h, icon, post } from './core.js?v=6fda234961'
import { changed } from './store.js?v=c024a580d3'

export const GH = { on: false, code: '', url: '', state: '', why: '', copied: false, then: null }
let ask = 0
const look = async () => {
  const s = await get('ghstate').catch(() => null)
  if (!GH.on || GH.state !== 'wait') return
  if (s?.state === 'ok' || s?.state === 'bad') {
    GH.state = s.state; GH.why = s.why; changed()
    if (s.state === 'ok') setTimeout(() => { const f = GH.then; GH.on = false; changed(); f?.() }, 1300)
  } else if (s && !s.state) { GH.state = 'bad'; GH.why = 'This code no longer works.'; changed() } else ask = setTimeout(look, 2000)
}
async function begin(fresh) {
  clearTimeout(ask); Object.assign(GH, { on: true, state: 'ask', code: '', why: '', copied: false }); changed()
  try { const r = await post('ghlogin', { fresh }); if (GH.on) { Object.assign(GH, { code: r.code, url: r.url, state: r.state === 'ok' ? 'ok' : 'wait' }); look() } } catch (e) { GH.state = 'bad'; GH.why = e.message }
  changed()
}
export const github = then => { GH.then = then; return begin() }
/** The code in single letters, as GitHub's own page asks for it. */
export const letters = code => h`<div class="ghc" role="img" aria-label="${code ? 'Code ' + code.split('').join(' ') : 'Asking GitHub for a code'}">${(code || '         ').split('').map((c, i) => i === 4 ? h`<i></i>` : h`<b class="${code ? '' : 'none'}">${c}</b>`)}</div>`
export const copyCode = async code => { try { await navigator.clipboard.writeText(code); return true } catch { return false } }
export const githubSheet = () => GH.on ? h`<div class="scrim" data-act="ghshut"><div class="rm1 glass ghs" role="dialog" aria-label="Sign in to GitHub"><button class="tool" data-act="ghshut" data-v="1" aria-label="Close">${icon('x')}</button>${icon('github')}
  <h2>${GH.state === 'ok' ? 'Signed in' : GH.state === 'bad' ? 'That did not work' : 'Sign in to GitHub'}</h2>
  <p class="mute">${GH.state === 'ok' ? 'ANTOPIA goes on by itself.' : GH.state === 'bad' ? GH.why : 'Enter this code on GitHub’s page.'}</p>
  ${GH.state === 'ok' ? h`<span class="ghk">${icon('check')}</span>` : GH.state === 'bad' ? h`<button class="btn go" data-act="ghnew">Get a new code</button>` : h`${letters(GH.code)}<a class="btn go" href="${GH.url || '#'}" target="_blank" rel="noreferrer" data-act="ghgo" ${GH.code ? '' : 'aria-disabled="true"'}>${GH.copied ? h`<i class="spin"></i>Waiting for GitHub` : h`Copy code and open GitHub${icon('out')}`}</a>`}</div></div>` : ''
export const GHACT = {
  ghlogin: () => github(GH.then), ghnew: () => begin(true),
  async ghgo(e) { if (!GH.code) return e.preventDefault(); GH.copied = true; copyCode(GH.code); setTimeout(changed, 50) },
  ghshut(e, d) { if (!d.v && e.target.closest('.ghs')) return; clearTimeout(ask); GH.on = false; changed(); if (GH.state !== 'ok') post('ghstop').catch(() => {}) },
}
