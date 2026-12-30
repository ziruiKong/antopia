// The interface on a public page. A web page can't start programs on your computer, so there are two ways in: to the
// ANTOPIA that runs on this computer, where agents do the work for real, or on from here with practice agents.
const box = Object.assign(document.createElement('dialog'), { id: 'ways' })
// A plain link: browsers don't let a public page look whether something runs on your computer, but it may lead there.
box.innerHTML = `<h1>Where should the agents work?</h1>
  <a class="way0 go" href="http://localhost:4680/" target="_blank" rel="noopener"><b>On my computer</b><span>Claude Code, Codex and the others, for real</span></a>
  <button class="way0"><b>Just try it</b><span>Practice agents, with an invented shop</span></button>
  <p role="status" hidden>It opens in a new tab. Nothing there? Start ANTOPIA first, with <code>python server.py</code> in its folder.</p>`
const chip = Object.assign(document.createElement('button'), { id: 'prac', textContent: 'Practice', title: 'These are practice agents. Press to open your own ANTOPIA.' })
document.body.append(box, chip)
const note = box.querySelector('p')
const open = () => { note.hidden = true; box.showModal() }
chip.onclick = open
box.onclick = e => { if (e.target.closest('a')) note.hidden = false; else if (e.target === box || e.target.closest('button')) box.close() }
if (!location.hash) open()
