// A busy three weeks for the windows on the front page. All of it is made up: the shop, the bakery, the tasks and the
// answers. The recorded run (tour.json) happens in the middle of it, so that every page has something to show.
export { browserSample } from './sample-browser.js?v=dd2375918a'
export { NOTE, vaultSample } from './sample-vault.js?v=0d635fd803'
export { benchSample } from './sample-bench.js?v=71d2c52842'

let x = 20261230
const rnd = () => { x = Math.imul(x ^ x >>> 15, 2246822519) >>> 0; x = Math.imul(x ^ x >>> 13, 3266489917) >>> 0; return (x ^= x >>> 16, x >>> 0) / 4294967296 }
const of = l => l[Math.floor(rnd() * l.length)], hex = n => Array.from({ length: n }, () => '0123456789abcdef'[Math.floor(rnd() * 16)]).join('')
const DAY = 86400, WORK = 'C:\\work\\'

// who, on which platform, what, state, hours ago, files [path, added, removed], what it said at the end
const NOW = [
  ['Myrmica', 'claude', 'Make the product page load faster', 'running', .11, [['shop/page.py', 18, 41], ['shop/images.py', 26, 0]], '',
    [['r', 'Read', 'shop/page.py', 1.1], ['x', 'Bash', 'python tools/measure.py /product/12', 3.2], ['e', 'Edit', 'shop/images.py', 2.2, '    small = photo.with_width(640)\n', '    small = photo.with_width(640)\n    small.save(path, quality=82)\n    return Picture(path, small.width, small.height)\n'], ['x', 'Bash', 'python -m unittest -q', 2.6], ['r', 'Grep', 'photo.open(', .9], ['e', 'Edit', 'shop/page.py', 2.4, '    for photo in product.photos:\n        yield load(photo)\n', '    first, *rest = product.photos\n    yield load(first)\n    yield from (later(photo) for photo in rest)\n']]],
  ['Pheido', 'codex', 'Translate the checkout into French', 'running', .07, [['shop/words/fr.py', 64, 0], ['shop/words/__init__.py', 9, 2]], '',
    [['r', 'Read', 'shop/words/en.py', 1.2], ['e', 'Write', 'shop/words/fr.py', 3.4, '', 'WORDS = {\n    "cart": "Panier",\n    "coupon": "Code promo",\n    "shipping": "Livraison",\n    "free": "Offerte",\n    "pay": "Payer",\n    "total": "Total",\n}\n'], ['x', 'Bash', 'python tools/missing_words.py fr', 1.8], ['r', 'Read', 'shop/checkout.py', 1], ['x', 'Bash', 'python -m unittest -q', 2.7]]],
  ['Eciton', 'deepseek', 'Check every link on the site', 'running', .19, [['tools/links.py', 52, 0]], '',
    [['x', 'Bash', 'python tools/links.py --part 7', 3.8], ['r', 'Read', 'site/about.html', .8], ['e', 'Edit', 'site/about.html', 1.7, '<a href="/visit-us">Find us</a>\n', '<a href="/visit">Find us</a>\n'], ['x', 'Bash', 'python tools/links.py --part 8', 3.6], ['r', 'Read', 'site/help.html', .7]]],
  ['Oeco', 'antigravity', 'Show how many are left in stock', 'review', .01, [['shop/stock.py', 31, 4], ['shop/page.py', 7, 1], ['tests/test_stock.py', 38, 0]], 'The product page says how many are left once there are fewer than ten. Seven new tests pass.'],
]
const PAST = [
  ['corner-shop', 'Tepi', 'claude', 'Send a receipt by email', 26, [['shop/receipt.py', 74, 3], ['tests/test_receipt.py', 41, 0]], 'Receipts go out after payment and list every line of the order.'],
  ['corner-shop', 'Ponera', 'codex', 'Search by size and colour', 30, [['shop/search.py', 58, 17]], 'Search takes several filters at once and stays under 40 ms.'],
  ['corner-shop', 'Dorylus', 'deepseek', 'Remove the old payment form', 49, [['shop/pay.py', 6, 211]], 'The old form is gone. Nothing else used it.'],
  ['corner-shop', 'Cata', 'antigravity', 'Opening hours for the holidays', 52, [['site/hours.html', 19, 6]], 'The hours for December and January are on the page.'],
  ['corner-shop', 'Atta', 'claude', 'Keep the cart after you close the page', 75, [['shop/cart.py', 33, 9], ['shop/store.py', 28, 0]], 'A cart is kept for thirty days.'],
  ['corner-shop', 'Myrmica', 'codex', 'Sort products by what sells', 98, [['shop/rank.py', 47, 12]], 'Sorted by the last fourteen days of orders.'],
  ['corner-shop', 'Eciton', 'claude', 'Warn before the last item is gone', 122, [['shop/stock.py', 24, 2]], 'The owner gets one message per product per day.'],
  ['corner-shop', 'Pheido', 'deepseek', 'Update the packages', 146, [['requirements.txt', 7, 7]], 'Seven packages updated, all tests pass.'],
  ['bakery-site', 'Lasius', 'codex', 'Order a cake for a date', 5, [['orders/cake.py', 88, 0]], 'You can pick a day up to eight weeks ahead.', 'review'],
  ['bakery-site', 'Formica', 'claude', 'New photos on the first page', 28, [['pages/home.html', 22, 18]], 'Nine photos, each under 90 KB.'],
  ['bakery-site', 'Messor', 'deepseek', 'Fix the map on phones', 53, [['pages/visit.html', 8, 5]], 'The map fits every width now.'],
  ['recipe-notes', 'Tepi', 'claude', 'Scale a recipe to more people', 9, [['recipes/scale.py', 39, 2]], 'Amounts scale, and eggs stay whole.'],
  ['recipe-notes', 'Atta', 'antigravity', 'Print one recipe per page', 77, [['recipes/print.css', 31, 0]], 'Each recipe prints on its own page.'],
]
const ASKED = [
  ['python -m unittest -q', 'low'], ['python tools/measure.py', 'low'], ['git diff --stat', 'low'], ['npm run build', 'low'], ['python tools/links.py', 'low'], ['git commit -m "Add filters"', 'low'],
  ['pip install pillow', 'mid'], ['git merge --no-edit main', 'mid'], ['npm install sharp', 'mid'], ['curl https://api.example.com/rates', 'mid'], ['python tools/resize.py photos', 'mid'],
  ['git push origin HEAD', 'high'], ['rm -rf build', 'high'], ['git push --force', 'high'], ['python manage.py migrate', 'high'], ['npm publish', 'high'],
]
const Q = ['Should an empty cart show a message?', 'Which currency comes first?', 'Keep the old address working?', 'How long is a cart kept?', 'Round the tax per line or per order?']

// what a step shows on the agent's screen once it is done
const OUT = {
  'shop/page.py': 'from shop.images import later, load\n\n\ndef photos(product):\n    """The first photo now, the others when needed."""\n    first, *rest = product.photos\n    yield load(first)\n    yield from (later(photo) for photo in rest)',
  'photo.open(': 'shop/images.py:14:    photo = photo.open(path)\nshop/images.py:31:    with photo.open(path) as p:\nshop/admin.py:88:    size = photo.open(path).size',
  'python tools/measure.py /product/12': 'first photo   0.41 s\npage ready    0.92 s   was 2.70 s\nrequests      11       was 34\nweight        214 KB   was 1.9 MB',
  'python -m unittest -q': '----------------------------------------------------------------------\nRan 31 tests in 0.094s\n\nOK',
  'shop/words/en.py': 'WORDS = {\n    "cart": "Cart",\n    "coupon": "Coupon",\n    "shipping": "Shipping",\n    "free": "Free",\n    "pay": "Pay",\n    "total": "Total",\n}',
  'python tools/missing_words.py fr': 'checked 64 words\nmissing: 0\nlonger than the button: 2\n  "Poursuivre les achats"\n  "Adresse de livraison"',
  'shop/checkout.py': 'def show(cart, words):\n    rows = [(words[k], v) for k, v in cart.lines()]\n    return page("checkout", rows=rows, pay=words["pay"])',
  'python tools/links.py --part 7': 'part 7 of 9\n  212 links, 211 fine\n  /visit-us  ->  404  (site/about.html:41)',
  'python tools/links.py --part 8': 'part 8 of 9\n  187 links, 187 fine',
  'site/about.html': '<h2>The shop</h2>\n<p>Open since 1987, on the corner by the park.</p>\n<a href="/visit-us">Find us</a>',
  'site/help.html': '<h2>Sending things back</h2>\n<p>You have thirty days.</p>\n<a href="/contact">Write to us</a>',
}

export function sample(M, R, sec, take) {
  const t0 = sec(), acts = [], home = R.repo
  const task = (repo, call, plays, title, state, ago, files, final, over = 60) => {
    const id = hex(10), end = t0 - ago * 3600, from = end - over, changed = files.map(([path, add, del]) => ({ path, add, del })), steps = 6 + Math.floor(rnd() * 22)
    const beat = Array.from({ length: steps }, (_, i) => [of(['r', 'r', 'e', 'e', 'e', 'x', 'x']), rnd() > .06])
    const t = { id, call, goal: null, title, prompt: title, repo: WORK + repo, repo_name: repo, branch: `antopia/${call.toLowerCase()}-${id.slice(0, 4)}`, base_branch: 'main', engine: 'demo', model: '', state, created: from, after: [], files: files.map(f => f[0]), check: 'python -m unittest -q', pending: [], cost: 0,
      phases: [[from, 'queued'], [from + 1, 'running'], ...state === 'running' ? [] : [[end, 'review']], ...state === 'merged' ? [[end + 90 + rnd() * 900, 'merged']] : []], changed, error: '', final, moved: '', seen: t0, window: null, verdict: state === 'running' ? null : 'backed', verifying: false, forced: false, undone: state === 'merged' ? false : null,
      review: state === 'running' ? null : { t: end, by: plays === 'claude' ? 'codex' : 'claude', cost: null, cut: false, findings: [], summary: 'The change does what was asked, and its tests cover the edges.' }, plays, past: [], twin: null, swarm: null, because: '', need: null, auto: null, lead: null, handed: null, nolook: null, goes_on: null, passed: 2, asked_you: 0, compacting: null, steps, last: end, est: +(.04 + rnd() * .5).toFixed(4), guess: true, subs: 0, doing: null, beat, trail: [], uses: ['files', 'terminal'], screen: null, asks: [], clash: [], hold: null }
    M.tasks[id] = t; M.spans[id] = [{ lane: 'main', name: '', label: title, t0: from, t1: from, ok: null, id: 'u1', kind: 'user', text: title }]
    for (let i = 0; i < steps; i++) acts.push([from + over * (i + 1) / steps, +beat[i][1], 0, id], [from + over * (i + .5) / steps, 2, t.est / steps, id])
    return t
  }
  const live = []
  for (const [call, plays, title, state, ago, files, final, script] of NOW) {
    const t = task('corner-shop', call, plays, title, state, state === 'running' ? 0 : ago, files, final, state === 'running' ? ago * 3600 : 200)
    if (script) live.push({ t, script, i: Math.floor(rnd() * script.length), at: 0, now: null })
  }
  for (const [repo, call, plays, title, ago, files, final, state = 'merged'] of PAST) task(repo, call, plays, title, state, ago, files, final, 180 + rnd() * 900)
  M.settings.repos = [home, WORK + 'bakery-site', WORK + 'recipe-notes']; M.settings.limit = 0
  for (const a of R.agents) if (a.id === 'antigravity') a.state = 'ready'

  // every answer of the last three weeks
  const who = Object.values(M.tasks).filter(t => t.repo !== undefined), rows = []
  for (let d = 20; d >= 0; d--) for (let n = d % 7 > 4 ? 4 : 9 + Math.floor(rnd() * 8); n > 0; n--) {
    const t = t0 - d * DAY - rnd() * 9 * 3600 - 120, w = of(who), kind = rnd() < .1 ? 'question' : rnd() < .2 ? 'review' : 'permission', [what, risk] = kind === 'permission' ? ASKED[Math.floor(rnd() ** 1.25 * ASKED.length)] : [kind === 'question' ? of(Q) : w.title, null]
    const rule = kind === 'permission' && risk === 'low' && rnd() < .9 || risk === 'mid' && rnd() < .42, deny = !rule && kind === 'permission' && rnd() < (risk === 'high' ? .42 : .1)
    const wait = rule ? 0 : +Math.min(2400, Math.exp(1.6 + rnd() * 3.1 + (risk === 'high' ? .5 : 0) - (20 - d) * .035)).toFixed(1)
    rows.push({ t, task: w.id.slice(0, 6), agent: w.call, engine: w.plays, kind, choice: rule ? 'auto' : deny ? 'deny' : kind === 'review' ? rnd() < .16 ? 'send-back' : 'merge' : 'allow', waited_s: wait, looked_s: null, risk, verdict: kind === 'review' ? 'backed' : null, files_opened: null, files_changed: null, via: rule ? 'rule' : 'mouse', what, tool: kind === 'permission' ? 'Bash' : null, repo: w.repo, task_id: w.id })
  }
  M.rows.unshift(...rows.sort((a, b) => a.t - b.t)); M.acts = acts

  // what they said to each other before the recorded run began
  const by = n => Object.values(M.tasks).find(t => t.call === n && t.repo === home && ['running', 'review'].includes(t.state)), say = (min, kind, n, text, o = {}) => ({ id: 's' + hex(8), t: t0 - min * 60, kind, repo: home, text, from: n, from_id: by(n)?.id || null, engine: by(n)?.plays || null, to: null, to_id: null, re: null, help: false, title: by(n)?.title || '', files: [], check: null, src: null, ...o })
  const ask = 'Do you still load every photo at once on the product page? I want to put the stock line right under the first one.'
  M.room.unshift(
    say(9, 'note', 'Eciton', 'Four links on the help page still point at the old address. I fixed them and left a check in `tools/links.py`, so run it if you rename a page.', { files: [{ path: 'tools/links.py', add: 52, del: 0 }] }),
    say(3.4, 'ask', 'Oeco', ask, { to: 'Myrmica', to_id: by('Myrmica').id }),
    say(3.1, 'reply', 'Myrmica', 'Only the first one now. The rest load when you scroll to them, so the space under the first photo is yours.', { to: 'Oeco', to_id: by('Oeco').id, re: ask }),
    { ...say(2.6, 'you', 'You', 'Good. Keep the French page out of the menu until I have read it.'), from_id: null, engine: null, tos: [], att: [] },
    say(2.4, 'reply', 'Pheido', 'It stays out of the menu. I’ll tell you when every word is there.', { to: 'You', re: 'Keep the French page out of the menu until I have read it.' }),
    say(2.1, 'chat', 'Eciton', 'Pheido, the help page has a French link in its footer too. Shall I hide that one?', { to: 'Pheido', to_id: by('Pheido')?.id }),
    say(1.9, 'chat', 'Pheido', 'Yes please, I missed it. I only looked at the menu.', { to: 'Eciton', to_id: by('Eciton')?.id, signs: [{ sign: 'heart', by: 'Eciton' }, { sign: 'up', by: 'Myrmica' }] }),
    say(1.7, 'chat', 'Eciton', 'Hidden, and the link check still passes.', { signs: [{ sign: 'party', by: 'Pheido' }, { sign: 'party', by: 'Oeco' }, { sign: 'check', by: 'Myrmica' }] }),
    say(.6, 'done', 'Oeco', by('Oeco').final, { files: by('Oeco').changed, check: { cmd: 'python -m unittest -q', ok: true, n: 7 } }),
  )

  // the ones at work go on working while you look
  const CODE = { Read: 'r', Grep: 'r', Edit: 'e', Write: 'e', Bash: 'x' }
  let made = 0
  const input = (id, n, l, old, neu) => n === 'Bash' ? l : `file_path: C:\\work\\.antopia\\wt\\${id}\\${l.replaceAll('/', '\\')}` + (n === 'Edit' ? `\nold_string: ${old}\nnew_string: ${neu}` : n === 'Write' ? `\ncontent: ${neu}` : '')
  const step = (a, loud) => {
    const t = a.t, now = sec()
    if (a.now && now >= a.at) {
      const s = a.now, len = s.long; a.now = null; Object.assign(s, { t1: now, ok: true }); take({ type: 'span', task: t.id, span: { ...s } }, loud)
      set(a, { screen: { ...t.screen, live: false, ok: true, ...OUT[s.label] && CODE[s.name] !== 'e' ? { text: OUT[s.label], out: true } : {} }, trail: t.trail.map(r => r[0] === s.id ? [...r.slice(0, 5), now, true] : r), doing: { ...t.doing, t1: now, ok: true }, beat: [...t.beat, [CODE[s.name], true]].slice(-40), steps: t.steps + 1, est: t.est + .004 }, loud); a.at = now + .5 + (made % 3) * .4
    } else if (!a.now && now >= a.at) {
      const [, name, label, dur, old, neu] = a.script[a.i++ % a.script.length], s = { lane: 'main', name, label, t0: now, t1: null, ok: null, id: 'y' + ++made, kind: 'tool', input: input(t.id, name, label, old, neu), ...name === 'Bash' ? { cmd: label } : {} }
      a.now = s; a.at = now + dur * 1.7; take({ type: 'span', task: t.id, span: { ...s } }, loud); set(a, { screen: { id: s.id, kind: CODE[name], name, label, text: s.input, out: false, ok: null, live: true }, trail: [...t.trail, [s.id, CODE[name], name, label, now, null, null]].slice(-24), doing: { id: s.id, kind: 'tool', name, label, t0: now, t1: null, ok: null } }, loud)
    }
  }
  const set = (a, o, loud) => { Object.assign(a.t, o); take({ type: 'task', id: a.t.id, set: { ...o, last: sec() } }, loud); a.t = M.tasks[a.t.id] }
  for (const a of live) { let b = sec() - 70; a.t.trail = Array.from({ length: 11 }, (_, i) => { const [c, name, label, d] = a.script[i % a.script.length], t = b; b += d * 1.7 + .8; return ['z' + i, c, name, label, t, b - .8, true] }) }
  for (const t of Object.values(M.tasks)) if (t.state === 'review' && !t.screen) t.screen = { id: 'w', kind: 'say', label: '', text: t.final, ok: true, live: false }
  for (const a of live) { step(a, false); a.at = sec() + .4 + rnd() * 2 }
  const busy = () => { for (const a of [...live]) { if (!a.t || !['running'].includes(M.tasks[a.t.id].state)) { live.splice(live.indexOf(a), 1); continue } a.t = M.tasks[a.t.id]; if (a.once && !a.now && a.i >= a.script.length) end(a); else step(a, true) } }
  // a task the visitor starts: a practice agent takes the steps a real one takes, and says that it is one
  const END = 'I’m a practice agent. I went through the steps a real one takes, but I did not do the task and no file was changed. In ANTOPIA on your own computer, Claude Code, Codex and the others do it for real.'
  const end = a => {
    const t = a.t, now = sec(); live.splice(live.indexOf(a), 1)
    take({ type: 'span', task: t.id, span: { lane: 'main', name: 'model', label: '', t0: now, t1: now, ok: true, id: 'y' + ++made, kind: 'model', text: END } }, true)
    set(a, { state: 'review', final: END, phases: [...t.phases, [now, 'review']], doing: null, screen: { id: 'w', kind: 'say', label: '', text: END, ok: true, live: false } }, true)
  }
  busy.start = (repo, plays, title, text) => {
    const used = new Set(Object.values(M.tasks).filter(t => t.state === 'running').map(t => t.call)), now = sec()
    const t = task(repo.split('\\').pop(), R.crew.find(n => !used.has(n)) || 'Atta', plays, title, 'running', 0, [], '', 1)
    Object.assign(t, { prompt: text, repo, created: now, phases: [[now, 'queued'], [now, 'running']], beat: [], steps: 0, est: 0, seen: now, verdict: null, last: now })
    M.spans[t.id] = [{ lane: 'main', name: '', label: text, t0: now, t1: now, ok: null, id: 'u1', kind: 'user', text }]
    take({ type: 'task', id: t.id, set: {} }, true)
    live.push({ t: M.tasks[t.id], once: true, i: 0, at: now + 1.2, now: null, script: [['r', 'Read', 'README.md', 1.2], ['r', 'Grep', title.split(' ').slice(-1)[0], 1.1], ['r', 'Read', 'shop/page.py', 1.3], ['x', 'Bash', 'python -m unittest -q', 2.4]] })
    return t.id
  }
  return busy
}
