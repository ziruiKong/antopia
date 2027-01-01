const KEY = 'stock-check'
export const NOTE = 'Stock checks.md'
const PAPER = 'Library/' + KEY + '.md'
const TITLE = 'Checking low-stock labels'
const LINES = [
  [.10, .245, .76, .032, 'We tested the product page at 0, 1, 6 and 10 units.'],
  [.10, .300, .72, .032, 'Counts below ten showed the exact quantity.'],
  [.10, .355, .70, .032, 'At zero, the basket button was disabled.'],
  [.10, .410, .71, .032, 'At ten, the exact count was hidden.'],
  [.10, .535, .76, .032, 'Repeat the check when the cart or stock rules change.'],
]
const ABSTRACT = 'A practice report on the product page at four stock levels.'
const report = `<svg xmlns="http://www.w3.org/2000/svg" width="620" height="550" viewBox="0 0 620 550">
  <rect width="620" height="550" fill="white"/>
  <g fill="#272822" font-family="Georgia, serif">
    <text x="62" y="57" font-size="15">Corner Shop / Practice report</text>
    <text x="62" y="102" font-size="33">${TITLE}</text>
    ${LINES.map(([x, y, , h, s]) => `<text x="${x * 620}" y="${(y + h * .85) * 550}" font-size="19">${s}</text>`).join('')}
    <text x="62" y="508" font-size="14">Stock and basket checks</text>
  </g></svg>`
const image = 'data:image/svg+xml,' + encodeURIComponent(report) + '#'
const marked = (i, color, ai, note) => ({ page: 1, text: LINES[i][4], at: [LINES[i].slice(0, 4)], color, ai, note, zh: '' })

export function vaultSample(sec, repo) {
  const now = sec()
  const texts = new Map([
    [NOTE, '# Stock checks\n\nThe linen tote shows **6 left in stock**. The same count appears before adding it to the basket.\n\n## What to keep\n\n- Show the exact count below ten.\n- At zero, disable the basket button.\n- At ten, hide the count.\n\nSee [[Basket rules]] and [[Release checks]]. The AI panel opens the marked copy of the [[Library/stock-check|stock report]].'],
    ['Basket rules.md', '# Basket rules\n\nAdding a tote raises the basket count by one. At zero, prevent adding it. See [[Stock checks]].'],
    ['Release checks.md', '# Release checks\n\nCheck the product page at zero, one, six and ten units. See [[Stock checks]] and [[Basket rules]].'],
    [PAPER, '# Checking low-stock labels\n\n' + ABSTRACT + '\n\nRelated: [[Stock checks]].'],
  ])
  const noteLinks = text => Array.from(text.matchAll(/\[\[([^\]|]+)(?:\|[^\]]+)?\]\]/g), ([, name]) => texts.has(name + '.md') ? name + '.md' : '?' + name)
  const rows = () => [...texts].map(([p, text], i) => ({ p, t: now - i * 7200, words: text.split(/\s+/).length, tags: ['stock'], to: noteLinks(text) }))
  const backs = p => rows().filter(n => n.to.includes(p)).map(n => ({ p: n.p, lines: texts.get(n.p).split('\n').filter(s => s.includes(p.split('/').at(-1).replace('.md', ''))) }))
  const ref = { citekey: KEY, title: TITLE, authors: [], year: '2026', venue: 'Corner Shop', type: 'report', status: 'reading', pdf: true, collections: ['Corner Shop'], tags: ['stock'], added: now }
  const paper = { drawn: true, sizes: [[620, 550]], marks: [
    marked(0, 'blue', 'These four counts cover the threshold and the empty state.', 'Keep these cases in the release check.'),
    marked(2, 'green', 'The zero-stock case also checks whether the basket button can be used.', ''),
  ] }
  let version = 1, libraryVersion = 1, log = []
  const example = { say: 'What should we check before release?', quote: '', steps: [
    { do: 'read', what: 'Stock checks', to: NOTE }, { do: 'paper', what: 'Read the marked stock report', to: KEY },
  ], answer: 'Check the tote at **0, 1, 6 and 10** units. At zero, try the basket button. At ten, make sure the exact count is hidden.' }
  const mind = () => ({ id: 'shop-notes', busy: false, undo: false, log: [example, ...log] })
  const filename = p => p.split('/').at(-1).replace(/\.md$/, '')
  return {
    mind,
    fact: { id: 'shop-stock', t: now, repo, text: 'Show exact stock below ten units. Disable the basket button at zero.', tags: ['stock'] },
    image: u => u.pathname.endsWith('/api/library') && u.searchParams.get('read') === KEY && u.searchParams.get('page') === '1' ? image : '',
    get: {
      vault(q) {
        const sign = String(version)
        if (q.note) {
          if (!texts.has(q.note)) throw Error('This note is missing.')
          return { p: q.note, text: texts.get(q.note), backs: backs(q.note), m: sign }
        }
        return q.sign === sign ? { same: true } : { sign, notes: rows(), files: [], folders: ['Library'], known: [], there: true, root: 'corner-shop', name: 'Corner Shop' }
      },
      library(q) {
        if (q.read) {
          if (q.read !== KEY) throw Error('This report is missing.')
          return q.words ? { lines: LINES } : paper
        }
        if (q.key) return { notes: 'Keep the four stock levels in the release check.', abstract: ABSTRACT, backs: backs(PAPER) }
        const sign = String(libraryVersion)
        return q.sign === sign ? { same: true } : { sign, refs: [ref], getting: [], why: {} }
      },
      tables: () => [],
    },
    post: {
      vault(b) {
        if (b.do === 'find') {
          const q = b.q.toLowerCase()
          return { hits: rows().filter(n => (n.p + texts.get(n.p)).toLowerCase().includes(q))
            .map(n => ({ p: n.p, line: texts.get(n.p).split('\n').find(s => s.toLowerCase().includes(q)) || filename(n.p) })) }
        }
        if (b.do === 'write' && texts.has(b.p)) {
          texts.set(b.p, b.text)
          return { m: String(++version) }
        }
        throw Error('This action needs a local vault.')
      },
      library(b) {
        if (b.do === 'read' && b.key === KEY) {
          const i = paper.marks.findIndex(m => m.text === b.text && m.page === b.page)
          if (b.how === 'drop' && i >= 0) paper.marks.splice(i, 1)
          else if (b.how === 'set' && i >= 0) Object.assign(paper.marks[i], { note: b.note })
          else if (b.how === 'closely') throw Error('The practice report already includes example marks.')
          else if (b.how === 'mark') {
            const lines = LINES.filter(line => b.text.includes(line[4]) || line[4].includes(b.text))
            if (lines.length && i < 0) paper.marks.push({ page: b.page, text: b.text, at: lines.map(line => line.slice(0, 4)), color: b.color, ai: '', note: '', zh: '' })
          }
          return paper
        }
        if (b.do === 'status') { ref.status = b.status; libraryVersion++; return { ok: true } }
        throw Error('This action needs a local library.')
      },
      mind(b) {
        if (b.say) log.push({ say: b.say, quote: b.quote || '', steps: [],
          answer: 'This is a practice reply. The saved release check covers 0, 1, 6 and 10 units.' })
        return mind()
      },
    },
  }
}
