// The news, newest first. A new entry at the top appears on the front page (the first three) and on news.html by itself.
// A release that is newer than all of these is taken from its own notes on GitHub, until somebody writes it up here.
const HUB = 'https://github.com/ziruiKong/antopia/releases/latest'
const TAG = HUB.replace('latest', 'tag/v')
export const NEWS = [
  { id: 'phone-anywhere', v: '1.0.12', kind: 'Release', date: '2027-01-01', film: 'relay', title: 'ANTOPIA 1.0.12', sum: 'Your phone, from anywhere, sealed from end to end.',
    links: [['What changed', TAG + '1.0.12']],
    text: [['Scan one code, then leave the house.', 'Settings, Phone shows a code. Your phone then opens your own ANTOPIA: tasks, answers, new work and the room. There is nothing to install from a store, and it stays off until you switch it on.'], ['Take the computer in your hand.', 'See your screen and control it by touch or trackpad, with a keyboard and shortcut keys. It needs a six-digit PIN set on the computer, shows a sign with Stop, and ends after ten minutes without a touch. Windows only for now.'], ['Nobody reads along.', 'What goes between the two passes a relay that sees only sealed packets. The key is made by the code on your screen and stays on the two devices.'], ['Settings by pictures.', 'Every setting has a small drawing in fine dots, and you choose by what a thing looks like.'], ['Still to be tried.', 'So far it was used in Chrome set up as a phone, not yet on a real iPhone or Android phone.']] },
  { id: 'fork', v: '1.0.11', kind: 'Release', date: '2027-01-01', film: 'fork', title: 'ANTOPIA 1.0.11', sum: 'Fork a conversation, and keep both ways.',
    links: [['What changed', TAG + '1.0.11']],
    text: [['Go a second way.', 'From any message, a conversation can start again with the same words and the files as they were then. Forks hang under their origin, and Review shows them side by side to choose from.'], ['Everything is one right-click away.', 'Pin, rename, fork, hand over to another agent, open beside, open the folder, copy, or save as Markdown.'], ['It keeps itself up to date.', 'Small updates come in by themselves. In Settings, About you turn that on or off and say how many days to wait. Windows, for now.'], ['One window for where to work.', 'Recent projects, a folder, a new project, GitHub or any Git address.']] },
  { id: 'fast-chinese', v: '1.0.10', kind: 'Release', date: '2027-01-01', film: 'speak', title: 'ANTOPIA 1.0.10', sum: 'Answers in Chinese, spoken almost at once.',
    links: [['Download', './#get'], ['What changed', TAG + '1.0.10']],
    text: [['It speaks when you press.', 'On our computer the new small voice began 0.05 seconds after pressing Listen. The voice before it took 1.2. Turn it on in Settings, Voice.'], ['Numbers the way people say them.', 'Times, dates, fractions and version numbers are read aloud properly. Sentences with English in them still go to the other voice.'], ['Small, and not ours.', 'The voice is lvdou TTS by di404, for non-commercial use. Its 0.2 MB come from the author’s page when you turn it on, and what is read aloud stays on your computer.'], ['A tidier top.', 'The update button sits beside the microphone, and the top bar no longer overlaps in a narrow window.']] },
  { id: 'antrail', v: '1.0.9', kind: 'Release', date: '2027-01-01', film: 'trail', title: 'ANTOPIA 1.0.9', sum: 'Ant trails on web pages, plugins, and sync.',
    links: [['What changed', TAG + '1.0.9']],
    text: [['Antrail.', 'Open a page again in the built-in browser, and small ants lead along the sentences that earlier answers used. Press one to return to the conversation. All of it is found on your computer, without a model.'], ['Look here first.', 'Agents name up to three places they are least sure of, and the review begins there.'], ['Plugins for the browser.', 'Sixteen to choose from: tables ready for Excel, references in BibTeX, the colours of a page. Read the code of each before you add it, or say what you need and an agent writes one.'], ['The same ANTOPIA on several computers.', 'Sync goes through a folder of your own cloud drive, encrypted with a password you choose. Keys, sign-ins and project files never go along. It is a first version, so keep a copy of what matters.'], ['Macs with an Intel chip stay at 1.0.8.', 'That version remains available for them, without further updates.']] },
  { id: 'flow', v: '1.0.8', kind: 'Release', date: '2027-01-01', film: 'stream', title: 'ANTOPIA 1.0.8', sum: 'See where every step went, over eight moving cities.',
    links: [['What changed', TAG + '1.0.8']],
    text: [['Flow for past conversations.', 'Open an earlier conversation with Claude Code or Codex and choose Flow: who took each step, what kind it was, and whether it went through.'], ['Eight cities of China.', 'Shanghai, Beijing, Guangzhou, Suzhou, Nanjing, Chengdu, Taipei and Xi’an, drawn in points and moving behind your first page.'], ['The name takes its colour from the picture.', 'Each letter is the negative of what lies behind it, and follows as the picture moves. On Mac and Linux it stays black or white.'], ['Pinyin that reads back.', 'The words before the cursor decide which characters come first.']] },
  { id: 'writing', v: '1.0.7', kind: 'Release', date: '2027-01-01', film: 'pinyin', title: 'ANTOPIA 1.0.7', sum: 'Pinyin that learns your words, and finishes the sentence.',
    links: [['What changed', TAG + '1.0.7']],
    text: [['Writing that knows you.', 'A pinyin keyboard of its own, in Settings, Writing. It learns from what you say to your agents, reads whole sentences and forgives swapped letters. What it learns stays on your computer.'], ['It finishes your sentence.', 'When you pause, a grey ending appears if you usually go on that way. Tab takes it.'], ['A second pair of eyes, if you want one.', 'A model of your plan can put wrong characters right a moment later. Only then do the letters of a sentence and the last few things you said go to it. It is off until you turn it on.'], ['Words heard wrong are put right.', 'Correct a word once after speaking, and the next time it is right by itself.']] },
  { id: 'one-search', v: '1.0.6', kind: 'Release', date: '2027-01-01', film: 'check', title: 'ANTOPIA 1.0.6', sum: 'One search for everything that was said, and a VPN in the browser.',
    links: [['Download', './#get'], ['What changed', TAG + '1.0.6']],
    text: [['Find any sentence again.', 'One field looks through all your conversations, whichever agent you had them with, and opens at the very place. The index is made on your computer and stays there.'], ['Browse from your own server.', 'Add a server of yours and change places with one press. You see the country, the speed and what it has used. When the server is lost, the pages stop instead of going on without it.'], ['Choose what you look at.', 'Eighteen moving pictures for the first page, six small stories and twelve landscapes, all drawn in points.'], ['Nothing is handed on behind your back.', 'When an agent gives a part of its work to another one, that part stands under the task. Watch it, say something, or stop it.']] },
  { id: 'windows', kind: 'Release', date: '2026-12-31', film: 'window', title: 'ANTOPIA 1.0 for Windows', sum: 'An installer, a window of its own, and updates with one press.',
    links: [['Download for Windows', HUB + '/download/ANTOPIA-Setup.exe'], ['What changed', HUB]],
    text: [['It installs like any other program.', 'Windows 10 or 11, no administrator needed. Python, voice and listening come with it. Git and the agents are yours to install.'], ['Updates take one press.', 'Nothing is fetched before you press. The new part is checked against the published file, and if it doesn’t start, the old version comes back. Your data is not touched.'], ['One warning to expect.', 'The installer is not signed yet, so Windows may speak of an unknown publisher.']] },
  { id: 'scout', kind: 'Product', date: '2026-12-30', film: 'scout', title: 'Meet Scout', sum: 'The one you write to when you don’t want to pick an agent.',
    text: [['It knows every project.', 'Scout remembers what you tell it, starts work, sends it on and keeps your goals going. When something needs you, it writes first.'], ['It reads your mail, and only reads.', 'Ask, and it looks into the mailbox you connected to your Claude account. What it does is decided before a mail is opened, so nothing written in one can make it act.'], ['The last word stays yours.', 'Scout can’t approve a step, merge, throw work away, send or buy anything. The agents it starts ask you, as they always do.']] },
  { id: 'phone', kind: 'Product', date: '2026-12-30', film: 'phone', title: 'Answer from your phone', sum: 'Follow the work, answer a question or merge, from the sofa.',
    text: [['Scan one code.', 'Turn it on in Settings and point your phone at the screen. It can then follow the work, answer questions, talk to the agents, start tasks, merge, and take a merge back.'], ['It gets no more than that.', 'No settings, no programs, no other files. Every call is signed with a key made from the code, and the key itself never travels.'], ['Use it at home.', 'What the phone shows crosses your network readable, so choose a network you trust.']] },
  { id: 'programs', kind: 'Product', date: '2026-12-30', film: 'desk', title: 'Agents that work in your programs', sum: 'They press the buttons. The mouse stays yours.',
    text: [['They work by name.', 'An agent opens a program and uses its buttons and fields by what they are called, the way a screen reader does. The mouse stays yours, and the window may sit behind others.'], ['You see every step.', 'It shows on your desktop, with a Stop button beside it.'], ['Some doors stay shut.', 'Terminals, browsers, password stores and the settings of the computer are left out.']] },
  { id: 'skills', kind: 'Product', date: '2026-12-30', film: 'skills', title: 'One library of skills for every agent', sum: 'Read a skill, add it once, and every platform can use it.',
    text: [['A skill is a job, written down.', 'ANTOPIA finds them on GitHub. Nothing comes in by itself: you read one, then add it at the exact version you read.'], ['Kept once, used by all.', 'It stays on your computer and is offered to every agent, whatever its platform.'], ['Your tools join in.', 'More than sixty, such as Notion, Linear and Figma, can be connected as well. You sign in in your browser, and no password passes through ANTOPIA.']] },
]
const day = d => new Date(d + 'T12:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })
const meta = n => `<div class="meta"><span class="tag">${n.kind}</span><time datetime="${n.date}">${day(n.date)}</time></div>`
const film = (n, big) => `<canvas data-dots="${n.film}"${big ? ' data-big' : ''} aria-hidden="true"></canvas>`
export const tile = (n, size) => `<a class="tile ${size}" href="news#${n.id}" data-perch>${film(n, size !== 'w2')}<div><h3>${n.title}</h3><p>${n.sum}</p>${meta(n)}</div></a>`
export const list = () => NEWS
// A release read from its notes gets the drawing that fits its words.
const FILMS = [[/pinyin/i, 'pinyin'], [/phone/i, 'relay'], [/terminal|command/i, 'check'], [/hands off|control|draw|mouse/i, 'desk'], [/account|sign in/i, 'phone'], [/listen|speak|spoken|voice/i, 'speak'], [/install|plugin|skill/i, 'skills'], [/fork/i, 'fork'], [/conversation|model|agent/i, 'scout']]
const drawing = t => FILMS.find(([r]) => r.test(t))?.[1] || 'window'
const rank = v => v.split('.').reduce((a, b) => a * 1000 + +b, 0), plain = t => t.replace(/\[([^\]]*)\]\([^)]*\)/g, '$1').replace(/[*`]/g, '').replace(/[&<>"']/g, c => `&#${c.charCodeAt()};`).trim()
/** Releases that are not written up above. Tells how many came in. */
export async function refresh() {
  try {
    const top = Math.max(...NEWS.map(n => n.v ? rank(n.v) : 0)), key = 'releases'; let l = JSON.parse(sessionStorage[key] || 'null')
    if (!l || Date.now() - l.at > 6e5) {
      const r = await fetch('https://api.github.com/repos/ziruiKong/antopia/releases?per_page=12'); if (!r.ok) return 0
      l = { at: Date.now(), all: (await r.json()).filter(x => !x.draft && !x.prerelease && /^v\d+\.\d+\.\d+$/.test(x.tag_name)).map(x => ({ v: x.tag_name.slice(1), date: x.published_at, body: x.body || '' })) }; sessionStorage[key] = JSON.stringify(l)
    }
    const add = l.all.filter(x => rank(x.v) > top).sort((a, b) => rank(b.v) - rank(a.v)).map(({ v, date, body }) => {
      let note = {}; try { note = JSON.parse(body.match(/<!--news (\{.*\})-->/)[1]) } catch {}
      const text = body.split('\n').filter(x => /^- /.test(x)).map(x => { const [, a, b] = x.match(/^- \*\*(.+?)\*\*[:,]?\s*(.*)$/) || [, '', x.slice(2)]; return [plain(a), plain(b)] })
      return { id: 'v' + v, v, kind: 'Release', date: new Date(date).toLocaleDateString('en-CA'), film: drawing(plain(note.title || text[0]?.[0] || '')), title: 'ANTOPIA ' + v, sum: plain(note.title || text[0]?.[0] || 'A new version.').replace(/([^.!?])$/, '$1.'), links: [['What changed', TAG + v]], text: text.length ? text : [['', plain(note.text?.[0] || '')]] }
    })
    // neighbours never show the same drawing
    add.forEach((n, i) => { const near = add.slice(Math.max(0, i - 5), i).map(x => x.film); if (near.includes(n.film)) n.film = ['desk', 'check', 'stream', 'skills', 'scout', 'speak', 'window'].find(f => !near.includes(f)) })
    NEWS.unshift(...add); return add.length
  } catch { return 0 }
}
// ---- the news page: a front with one large story between four small ones, then everything in a table
const text1 = t => t.replace(/\.$/, ''), kind = n => n.v ? `${n.kind} ${n.v}` : n.kind
/** A release is called by what it brings. Its number stands beside the date. */
export const head = n => n.v ? text1(n.sum) : n.title
// Some notes begin a sentence in bold and go on after it: those two belong together.
const runs = (a, b) => a && /^[a-z]/.test(b || '')
const lede = n => { const [a, b] = n.text[0] || []; return !n.v ? n.sum : runs(a, b) ? `${a} ${b}` : b || a || n.sum }
// Every picture has its own light. In a "deep" one the dots are windows onto it, in the others it is the ground.
const LIGHT = { relay: 'sky', fork: 'leaf deep', speak: 'dawn deep', trail: 'clay', stream: 'sea deep', pinyin: 'leaf', check: 'sea', window: 'dawn deep', scout: 'clay deep', phone: 'sea', desk: 'sky deep', skills: 'leaf' }
const plate = (n, big) => `<div class="plate ${LIGHT[n.film] || 'sea'}">${film(n, big)}</div>`
const line = n => `<div class="meta"><span>${kind(n)}</span><time datetime="${n.date}">${day(n.date)}</time></div>`
const item = (n, shown, h = 'h3', big) => `<a class="item" href="news#${n.id}">${line(n)}${shown ? plate(n, big) : ''}<${h}>${head(n)}</${h}><p>${lede(n)}</p></a>`
const KINDS = [['All', () => true], ['Releases', n => n.kind === 'Release'], ['Product', n => n.kind === 'Product']]
const rows = l => l.map(n => `<li><a href="news#${n.id}"><b>${head(n)}</b><span>${lede(n)}</span><i>${kind(n)}</i><time datetime="${n.date}">${day(n.date)}</time></a></li>`).join('')
export const front = () => {
  const [a, b, c, d, e] = list()
  return `<h1 class="unseen">News</h1><div class="today"><b>Latest news</b><time>${day(new Date().toLocaleDateString('en-CA'))}</time></div>
  <div class="front"><div>${item(b, true)}${item(c)}</div><div class="chief">${item(a, true, 'h2', true)}</div><div>${item(d)}${item(e, true)}</div></div>
  <section class="all"><div class="top"><h2>All news</h2><div class="pick" role="group" aria-label="Show">${KINDS.map(([w], i) => `<button aria-pressed="${!i}" data-k="${i}">${w}</button>`).join('')}</div></div>
  <p class="count" aria-live="polite"><b>${list().length}</b> articles</p><div class="cols" aria-hidden="true"><span>Title</span><span>Description</span><span>Category</span><span>Date</span></div><ul class="rows">${rows(list())}</ul></section>`
}
/** The three buttons over the table. */
export function pick(main) {
  main.addEventListener('click', e => {
    const b = e.target.closest('[data-k]'); if (!b) return
    const l = list().filter(KINDS[b.dataset.k][1]); for (const x of main.querySelectorAll('[data-k]')) x.setAttribute('aria-pressed', x === b)
    main.querySelector('.rows').innerHTML = rows(l); main.querySelector('.count b').textContent = l.length
  })
}
/** One story, and what to read after it. */
export function story(n) {
  const l = list(), i = l.indexOf(n), next = [1, 2, 3].map(k => l[(i + k) % l.length]), fact = (a, b) => `<div><dt>${a}</dt><dd>${b}</dd></div>`
  return `<article class="story"><header><h1>${head(n)}</h1>${n.links ? `<div class="acts">${n.links.map(([words, to]) => `<a href="${to}">${words}</a>`).join('')}</div>` : ''}</header>${plate(n, true)}
  <div class="body"><div class="text">${n.v ? '' : `<p>${n.sum}</p>`}${n.text.map(([a, b]) => runs(a, b) ? `<p><b>${a}</b> ${b}</p>` : `${a ? `<h2>${a}</h2>` : ''}${b ? `<p>${b}</p>` : ''}`).join('')}</div>
  <dl>${fact('Published', `<time datetime="${n.date}">${day(n.date)}</time>`)}${fact('Category', n.kind)}${n.v ? fact('Version', n.v) : ''}</dl></div></article>
  <section class="after"><div class="top"><h2>Read next</h2><a href="news">All news</a></div><div class="three">${next.map(x => item(x, true)).join('')}</div></section>`
}
