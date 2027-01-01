// The news, newest first. A new entry at the top appears on the front page (the first three) and on news.html by itself.
const HUB = 'https://github.com/ziruiKong/antopia/releases/latest'
export const NEWS = [
  { id: 'one-search', kind: 'Release', date: '2027-01-01', film: 'check', title: 'ANTOPIA 1.0.6', sum: 'One search for everything that was said, and a VPN in the browser.',
    links: [['Download', './#get'], ['What changed', HUB]],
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
/** The front page of the news: the newest large, the others below it. */
export const front = () => `<h1 data-quiet><b>News</b></h1><div class="tiles">${list().map((n, i, l) => tile(n, i ? i <= [0, 4, 2][(l.length - 1) % 3] ? 'w3' : 'w2' : 'lead')).join('')}</div>`
/** One story, and what to read after it. */
export function story(n) {
  const l = list(), i = l.indexOf(n), next = [1, 2, 3].map(k => l[(i + k) % l.length])
  return `<article class="story"><a class="chip" href="news">All news</a><h1 data-quiet><b>${n.title}</b></h1><p class="sum">${n.sum}</p>${meta(n)}<div class="stage" data-perch>${film(n, true)}</div>
  <div class="text" data-quiet>${n.text.map(([a, b]) => `<p><b>${a}</b> ${b}</p>`).join('')}${n.links ? `<div class="acts">${n.links.map(([words, to], i) => `<a class="${i ? 'chip' : 'pill'}" href="${to}">${words}</a>`).join('')}</div>` : ''}</div></article>
  <h2 class="next">Read next</h2><div class="tiles">${next.map(n => tile(n, 'w2')).join('')}</div>`
}
