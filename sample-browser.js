const WIDTH = 920, HEIGHT = 520
const BUTTON = [524, 359, 188, 45]
const URL = 'https://corner-shop.example/linen-tote'

function page(added) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${WIDTH}" height="${HEIGHT}" viewBox="0 0 920 520">
    <rect width="920" height="520" fill="white"/>
    <g font-family="system-ui, sans-serif" fill="#292820">
      <text x="54" y="55" font-family="Georgia, serif" font-size="29">Corner Shop</text>
      <text x="660" y="53" font-size="15">Shop</text><text x="730" y="53" font-size="15">Visit</text>
      <text x="797" y="53" font-size="15">Basket (${added ? 1 : 0})</text>
      <path d="M54 77H866" stroke="#e6e0d7"/>
      <text x="54" y="116" font-size="14" fill="#716d64">Shop / Everyday goods / Linen tote</text>
      <rect x="54" y="142" width="422" height="332" rx="8" fill="#f2eee5"/>
      <ellipse cx="268" cy="434" rx="127" ry="17" fill="#dbd1c0"/>
      <path d="M212 275v-47a52 52 0 0 1 104 0v47" fill="none" stroke="#a48d6b" stroke-width="13"/>
      <path d="M169 246h191l-13 169q-1 14-15 14H196q-14 0-15-14z" fill="#cbb28b" stroke="#a48d6b" stroke-width="2"/>
      <path d="M193 258l10 153h123l10-153M175 269h179" fill="none" stroke="#a48d6b" stroke-dasharray="3 3"/>
      <path d="M247 350q17-38 37-24-3 28-37 24m0 0 25-19" fill="none" stroke="#6e7356" stroke-width="2"/>
      <text x="524" y="194" font-family="Georgia, serif" font-size="49">Linen tote</text>
      <text x="524" y="231" font-size="23">$18.00</text>
      <text x="524" y="278" font-size="16">A sturdy bag for the everyday shop.</text>
      <text x="524" y="303" font-size="16">Natural linen with a stitched pocket.</text>
      <text x="524" y="336" fill="#536147" font-size="15">6 left in stock</text>
      <rect x="524" y="359" width="188" height="45" rx="5" fill="#343c2e"/>
      <text x="618" y="388" fill="white" font-size="17" text-anchor="middle">${added ? 'Added to basket' : 'Add to basket'}</text>
      <text x="524" y="449" font-size="13" fill="#716d64">Practice shop</text>
    </g></svg>`
}

const motion = (x, y) => { const t = Math.max(0, Math.min(1, x)); return t * t * (3 - 2 * t) * y }
const hit = ({ x, y }) => x >= 524 && x <= 712 && y >= 359 && y <= 404

export function browserSample(M, tell, sec) {
  const agent = Object.values(M.tasks).find(t => t.call === 'Myrmica' && t.state === 'running')
  const tab = { id: 'shop', url: URL, title: 'Linen tote · Corner Shop', icon: '', busy: false, back: false, fwd: false,
    ask: null, zoom: 100, media: 0, who: agent.id, held: false, spot: null, w: WIDTH, h: HEIGHT,
    say: 'Opened the linen tote', did: [[sec(), 'Opened the linen tote']] }
  const personal = { ...tab, id: 'shop-view', title: 'Your shop tab', who: '', did: [] }
  const stock = 'Product,Stock\nLinen tote,6\n'
  const orders = 'Day,Orders\nMon,12\nTue,15\nWed,13\nThu,18\nFri,22\n'
  const saved = (id, name, text) => ({ id, name, text, from: 'corner-shop.example', state: 'done',
    size: text.length, got: text.length, rate: 0, held: false, own: true })
  const download = saved('stock', 'stock-check.csv', stock)
  const transfer = { ...saved('orders', 'weekly-orders.csv', orders), state: 'on', got: 20, held: true }
  const www = { tabs: [tab, personal], saves: [download, transfer] }
  const stream = new Map()
  const canvas = Object.assign(document.createElement('canvas'), { width: WIDTH, height: HEIGHT })
  const ctx = canvas.getContext('2d')
  const pictures = [false, true].map(added => {
    const image = new Image()
    image.src = 'data:image/svg+xml,' + encodeURIComponent(page(added))
    return image
  })
  let elapsed = 0, ticked = performance.now(), painted = 0, stage = 0, added = false
  const pointer = new Path2D('M0 0 L5 21 L10 14 L18 13 Z')
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
  const publish = () => tell({ type: 'www', www })
  const say = (text, spot = null) => {
    tab.say = text
    tab.spot = spot
    tab.did = [...tab.did.slice(-5), [sec(), text]]
    publish()
  }
  function frame(now) {
    const image = pictures[+added]
    if (!stream.size || !image.complete || !image.naturalWidth || now - painted < 75) return
    painted = now
    for (const [source, id] of stream) {
      ctx.drawImage(image, 0, 0)
      if (id === tab.id && !tab.held) {
        const t = reduced ? (stage ? 3100 : 0) : elapsed
        const x = 758 + motion((t - 450) / 1500, -229) + motion((t - 1950) / 1150, 83) + motion((t - 4700) / 1400, 194)
        const y = 132 + motion((t - 450) / 1500, 210) + motion((t - 1950) / 1150, 38) + motion((t - 4700) / 1400, -322)
        ctx.save()
        ctx.translate(x, y)
        if (t >= 3150 && t < 3650) {
          ctx.beginPath()
          ctx.arc(0, 0, 9 + (t - 3150) / 28, 0, Math.PI * 2)
          ctx.strokeStyle = '#d44239'
          ctx.lineWidth = 2
          ctx.stroke()
        }
        ctx.fillStyle = '#ca392f'
        ctx.strokeStyle = '#fff'
        ctx.lineWidth = 2
        ctx.fill(pointer)
        ctx.stroke(pointer)
        ctx.restore()
      }
      const data = JSON.stringify([WIDTH, HEIGHT, canvas.toDataURL('image/jpeg', .87).split(',')[1]])
      source.onmessage?.({ data })
    }
  }
  return {
    www,
    stream(id, source) {
      if (www.tabs.some(t => t.id === id)) stream.set(source, id)
      return () => stream.delete(source)
    },
    tick(seen) {
      const now = performance.now(), delta = Math.min(150, now - ticked)
      ticked = now
      if (!seen) return
      if (!tab.held) {
        elapsed += delta
        if (elapsed >= 1950 && stage === 0) { stage = 1; say('Checked the stock label') }
        if (elapsed >= 3150 && stage === 1) { stage = 2; added = true; say('Pressed Add to basket', BUTTON) }
        if (elapsed >= 6100 && stage === 2) { stage = 3; say('Checked that the basket shows one item') }
        if (elapsed >= 9200) { elapsed = 0; stage = 0; added = false; tab.spot = null; publish() }
      }
      frame(now)
    },
    post(b) {
      switch (b.do) {
        case 'take': case 'give':
          tab.held = b.do === 'take'
          tab.spot = null
          publish()
          return { ok: true }
        case 'size': return { ok: true }
        case 'in':
          if ((tab.held || b.id === personal.id) && b.all.some(e => e.k === 'up' && hit(e))) {
            added = true
            say('Added the linen tote to the basket')
          }
          return { ok: true }
        case 'pointer': return { c: hit(b) ? 'pointer' : 'default', sel: false }
        case 'under': return {}
        case 'openfile': {
          const file = www.saves.find(s => s.id === b.save && s.state === 'done')
          if (file) {
            const href = 'data:text/csv;charset=utf-8,' + encodeURIComponent(file.text)
            Object.assign(document.createElement('a'), { href, download: file.name }).click()
          }
          return { ok: true }
        }
        case 'pause':
          transfer.held = b.on
          if (!b.on) Object.assign(transfer, { got: transfer.size, state: 'done' })
          publish()
          return { ok: true }
        case 'stopsave': case 'dropsave': case 'clear':
          www.saves = www.saves.filter(s => b.do === 'clear' ? s.state === 'on' : s.id !== b.save)
          publish()
          return { ok: true }
        default: throw Error('This browser shows the practice shop.')
      }
    },
  }
}
