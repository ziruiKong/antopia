// The window of its own (win/Window.cs) has no title bar: the top bar moves it, and its three buttons are at the right end.
// In a browser there is nothing here, because the browser has buttons of its own.
const host = window.chrome?.webview
export const own = !!(host && document.querySelector('meta[name=token]'))
const draw = d => `<svg viewBox="0 0 16 16" aria-hidden="true"><path d="${d}"/></svg>`
const MAX = draw('M4.6 3.5h6.8a1.1 1.1 0 0 1 1.1 1.1v6.8a1.1 1.1 0 0 1-1.1 1.1H4.6a1.1 1.1 0 0 1-1.1-1.1V4.6a1.1 1.1 0 0 1 1.1-1.1z'), BACK = draw('M4.4 5.6h5a1 1 0 0 1 1 1v5a1 1 0 0 1-1 1h-5a1 1 0 0 1-1-1v-5a1 1 0 0 1 1-1zM6 3.4h5.5a1.1 1.1 0 0 1 1.1 1.1V10')
if (own) {
  document.documentElement.classList.add('ownwin')
  const box = document.createElement('div'); box.id = 'own'
  box.innerHTML = `<i></i><button type="button" data-own="min" aria-label="Minimize">${draw('M3.5 8h9')}</button><button type="button" data-own="max" aria-label="Maximize">${MAX}</button><button type="button" data-own="close" aria-label="Close">${draw('M4 4l8 8M12 4l-8 8')}</button>`
  box.addEventListener('click', e => { const b = e.target.closest('[data-own]'); if (b) host.postMessage(b.dataset.own) })
  document.body.append(box)
  const max = box.querySelector('[data-own=max]')
  host.addEventListener('message', e => { if (e.data !== 'max' && e.data !== 'usual') return; const big = e.data === 'max'; max.innerHTML = big ? BACK : MAX; max.setAttribute('aria-label', big ? 'Restore' : 'Maximize') })
  host.postMessage('state')
}
