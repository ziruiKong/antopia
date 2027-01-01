const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri']
const ORDERS = [12, 15, 13, 18, 22]
const TOTAL = ORDERS.reduce((a, b) => a + b, 0)
const FIGURE = 'cell-orders.svg'
const SCRIPT = 'weekly_orders.py'
const CODE = `days = ["Mon", "Tue", "Wed", "Thu", "Fri"]
orders = [${ORDERS.join(', ')}]
total = sum(orders)
print(f"{total} orders. Busiest day: {days[orders.index(max(orders))]}.")`
const PLOT_CODE = `\n\nimport matplotlib.pyplot as plt\nplt.bar(days, orders)\nplt.ylabel("Orders")\nplt.show()`
const OUT = `${TOTAL} orders. Busiest day: Fri.`
const OUTPUT = OUT + '\n\x1f0\x1f'
const csv = 'Day,Orders\n' + DAYS.map((d, i) => d + ',' + ORDERS[i]).join('\n') + '\n'
const table = { cols: ['Day', 'Orders'], rows: DAYS.map((day, i) => [day, String(ORDERS[i])]), n: DAYS.length }
const chart = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 530 240" width="530" height="240">
  <rect width="530" height="240" fill="white"/>
  <g font-family="system-ui, sans-serif" font-size="13" fill="#332e29">
    <text x="46" y="24" font-size="17" font-weight="600">Orders by weekday</text>
    <text x="46" y="45" fill="#79736b">Corner Shop · practice orders</text>
    ${[0, 6, 12, 18, 24].map(n => `<path d="M46 ${207 - 6 * n}H505" stroke="#e6e0d7"/><text x="38" y="${211 - 6 * n}" text-anchor="end">${n}</text>`).join('')}
    ${ORDERS.map((n, i) => `<rect x="${70 + i * 90}" y="${207 - 6 * n}" width="43" height="${6 * n}" rx="2" fill="${i === 4 ? '#aa5845' : '#79836c'}"/><text x="${91.5 + i * 90}" y="227" text-anchor="middle">${DAYS[i]}</text>`).join('')}
  </g></svg>`
const asset = (type, data) => 'data:' + type + ',' + encodeURIComponent(data) + '#'

export function benchSample(sec, tell) {
  const python = { at: 'Practice Python', box: true, vars: [
    { name: 'orders', type: 'list', say: '[' + ORDERS.join(', ') + ']' },
    { name: 'week', type: 'table', say: '5 rows ? 2 columns', grid: '1' },
    { name: 'days', type: 'list', say: 'Mon, Tue, Wed, Thu, Fri' },
    { name: 'total', type: 'int', say: String(TOTAL) },
  ] }
  const cell = { id: 'orders', lang: 'python', code: CODE + PLOT_CODE, state: 'ok', out: OUTPUT,
    figs: [FIGURE], tabs: [{ name: 'week', rows: DAYS.length, cols: 2 }], t: sec(), n: 1, took: .04 }
  const files = new Map([[SCRIPT, CODE + PLOT_CODE], ['weekly_orders.csv', csv]])
  const model = { cells: [cell], files: [], books: [], log: [], on: { python } }
  const runs = () => ({ list: [] })
  let pending, running
  const view = () => ({ ...model, files: [...files].map(([name, text]) => ({ name, size: text.length })) })
  const notify = () => tell({ type: 'bench' })
  function run(b) {
    const target = b.console
      ? { ...cell, id: 'run-' + sec(), code: b.code }
      : model.cells.find(c => c.id === b.id) || cell
    if (b.do === 'run' && ![CODE, CODE + PLOT_CODE].includes(b.code?.trim())) {
      throw Error('This practice workbench replays the shop script.')
    }
    clearTimeout(pending)
    if (b.console) model.log.push(target)
    running = target
    Object.assign(target, { state: 'runs', out: '', t: sec() })
    notify()
    pending = setTimeout(() => {
      Object.assign(target, { state: 'ok', out: OUTPUT, figs: [FIGURE], n: target.n + 1, t: sec() })
      model.on.python = python
      running = null
      notify()
    }, 500)
    return view()
  }
  return {
    image(u) {
      if (!u.pathname.endsWith('/api/bench')) return ''
      const file = u.searchParams.get('file')
      if (file === FIGURE) return asset('image/svg+xml', chart)
      return files.has(file) ? asset('text/plain;charset=utf-8', files.get(file)) : ''
    },
    get: {
      bench: view,
      lab: () => ({ found: [{ at: python.at, kind: 'python', v: '3.12' }], sets: [] }),
    },
    post(b) {
      switch (b.do) {
        case 'run': case 'all': return run(b)
        case 'stop':
          clearTimeout(pending)
          if (running) Object.assign(running, { state: 'ok', out: OUTPUT })
          running = null
          notify()
          return view()
        case 'complete': return { list: [] }
        case 'wipe': model.log = []; return view()
        case 'look': case 'sheet':
          if (b.name === 'week') return table
          break
        case 'text':
          if (files.has(b.name)) return { name: b.name, text: files.get(b.name) }
          break
        case 'save':
          if (b.name === SCRIPT) { files.set(b.name, b.text); return { name: b.name } }
          break
        case 'runs': return runs()
      }
      throw Error('This action needs a local workbench.')
    },
  }
}
