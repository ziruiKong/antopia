// The interface on a public page. A web page can't start programs on your computer, so there are two ways in: to the
// ANTOPIA that runs on this computer, where agents do the work for real, or on from here with practice agents.
const MINE = 'http://localhost:4680/'
const box = Object.assign(document.createElement('dialog'), { id: 'ways' })
box.innerHTML = `<h1>Where should the agents work?</h1>
  <button class="way0 go" data-w="mine"><b>On my computer</b><span>Claude Code, Codex and the others, for real</span></button>
  <button class="way0" data-w="here"><b>Just try it</b><span>Practice agents, with an invented shop</span></button>
  <p role="status" hidden></p>`
const chip = Object.assign(document.createElement('button'), { id: 'prac', textContent: 'Practice', title: 'These are practice agents. Press to open your own ANTOPIA.' })
document.body.append(box, chip)
const say = html => { const p = box.querySelector('p'); p.hidden = false; p.innerHTML = html }
const open = () => { box.querySelector('p').hidden = true; box.showModal() }
chip.onclick = open
box.onclick = async e => {
  const b = e.target.closest('[data-w]')
  if (!b) return e.target === box && box.close()
  if (b.dataset.w === 'here') return box.close()
  say('Looking for it…')
  // Any answer will do: what it says can't be read from here, and needn't be.
  try { await fetch(MINE + 'icon.svg', { mode: 'no-cors', cache: 'no-store', signal: AbortSignal.timeout(20000) }); location.href = MINE }
  catch { say(`ANTOPIA isn’t running on this computer, or your browser didn’t allow this page to look. Start it with <code>python server.py</code> in its folder, then <a href="${MINE}">open it</a>.`) }
}
if (!location.hash) open()
