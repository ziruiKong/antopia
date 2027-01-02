const clamp = (n, lo, hi) => Math.min(hi, Math.max(lo, n))
const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y)
const middle = (a, b) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 })

export function geometry() {
  let vw = 1, vh = 1, w = 1, h = 1, x = 0, y = 0, zoom = 1
  const place = (cx, cy) => {
    x = w < vw ? (vw - w) / 2 : clamp(cx, vw - w, 0)
    y = h < vh ? (vh - h) / 2 : clamp(cy, vh - h, 0)
  }
  const size = (dw, dh) => {
    const fit = Math.min(vw / dw, vh / dh)
    w = dw * fit * zoom; h = dh * fit * zoom
  }
  return {
    get zoom() { return zoom },
    rect: () => ({ x, y, w, h }),
    contains: p => p.x >= x && p.x <= x + w && p.y >= y && p.y <= y + h,
    unit: p => ({ x: clamp((p.x - x) / w, 0, 1), y: clamp((p.y - y) / h, 0, 1) }),
    resize(width, height, dw, dh) {
      const u = (vw / 2 - x) / w, v = (vh / 2 - y) / h
      vw = Math.max(1, width); vh = Math.max(1, height)
      size(dw, dh); place(vw / 2 - u * w, vh / 2 - v * h)
    },
    pan(dx, dy) { place(x + dx, y + dy) },
    reveal(p) {
      const px = x + p.x * w, py = y + p.y * h
      place(x + clamp(px, 14, vw - 14) - px, y + clamp(py, 18, vh - 18) - py)
    },
    pinch(from, to, factor) {
      const next = clamp(zoom * factor, 1, 5), scale = next / zoom
      w *= scale; h *= scale; zoom = next
      place(to.x - (from.x - x) * scale, to.y - (from.y - y) * scale)
    },
  }
}

const SLOP = 7, HOLD = 480, DOUBLE = 285
export function gestures(view, { send, redraw, buzz, clock = () => performance.now(), schedule = setTimeout, cancel = clearTimeout }) {
  const fingers = new Map()
  let mode = 'Direct', phase = '', hold, tap, pair, pairTimer, pointer = { x: .5, y: .5 }
  const stopHold = () => cancel(hold)
  const click = (b, n, point) => send({ k: 'click', b, n, ...point })
  const flushTap = () => {
    if (!tap) return
    cancel(tap.timer); click('left', 1, tap.point); tap = null
  }
  const aim = p => mode === 'Direct' ? view.unit(p) : pointer
  function movePointer(dx, dy) {
    const gain = .75 + Math.min(1.15, Math.hypot(dx, dy) / 18), { w, h } = view.rect()
    pointer = { x: clamp(pointer.x + dx * gain / w, 0, 1), y: clamp(pointer.y + dy * gain / h, 0, 1) }
    redraw()
  }
  function finish(cancelled, p) {
    stopHold()
    if (phase === 'drag') send({ k: 'up', b: 'left', ...aim(p) })
    if (!cancelled && phase === 'held') click('right', 1, aim(p))
    if (!cancelled && phase === 'tap' && (mode === 'Trackpad' || view.contains(p))) {
      const point = aim(p), now = clock()
      if (tap && now - tap.time <= DOUBLE && distance(tap.at, p) <= 22) {
        cancel(tap.timer); tap = null; click('left', 2, point)
      } else {
        flushTap()
        tap = { time: now, at: p, point, timer: schedule(flushTap, DOUBLE) }
      }
    }
  }
  function movePair() {
    cancel(pairTimer); pairTimer = null
    const [a, b] = fingers.values(), mid = middle(a, b), gap = distance(a, b)
    if (phase === 'pair') {
      if (Math.abs(gap - pair.gap) >= 10) phase = 'pinch'
      else if (distance(mid, pair.mid) >= 7) phase = 'scroll'
      else return
    }
    if (phase === 'scroll' && Math.abs(gap - pair.gap) >= 12) phase = 'pinch'
    if (phase === 'pinch') {
      view.pinch(pair.mid, mid, pair.gap > 1 ? gap / pair.gap : 1); redraw()
    } else {
      const dx = (mid.x - pair.mid.x) / 28, dy = (mid.y - pair.mid.y) / 28
      if (dx || dy) send({ k: 'wheel', ...aim(mid), dx, dy })
    }
    pair = { mid, gap }
  }
  return {
    get pointer() { return pointer },
    setMode(next, cursor) {
      this.reset()
      mode = next
      if (cursor) pointer = cursor
      redraw()
    },
    reset() {
      if (phase === 'drag') finish(true, fingers.values().next().value)
      stopHold(); cancel(pairTimer); pairTimer = null
      if (tap) cancel(tap.timer)
      fingers.clear(); phase = ''; pair = null; tap = null
    },
    down(id, p) {
      if (!fingers.size) {
        phase = mode === 'Direct' && !view.contains(p) && view.zoom === 1 ? 'ignore' : 'tap'
        if (phase === 'tap') hold = schedule(() => { flushTap(); phase = 'held'; buzz() }, HOLD)
      } else {
        if (fingers.size >= 2) return
        finish(true, fingers.values().next().value)
        flushTap(); phase = 'pair'
        const a = fingers.values().next().value
        pair = { mid: middle(a, p), gap: distance(a, p) }
      }
      fingers.set(id, { ...p, start: p })
    },
    move(id, p) {
      const old = fingers.get(id)
      if (!old) return
      const dx = p.x - old.x, dy = p.y - old.y
      fingers.set(id, { ...p, start: old.start })
      if (fingers.size === 2) {
        // The two updates usually arrive as separate pointer events for the same movement.
        if (pairTimer == null) pairTimer = schedule(movePair, 17)
        return
      }
      if ((phase === 'tap' || phase === 'held') && distance(p, old.start) >= SLOP) {
        stopHold(); flushTap()
        if (phase === 'held') {
          send({ k: 'down', b: 'left', ...aim(old.start) }); phase = 'drag'
        } else {
          phase = mode === 'Direct' && view.zoom > 1 ? 'pan' : 'point'
          if (phase === 'pan') { view.pan(p.x - old.start.x, p.y - old.start.y); redraw(); return }
          if (mode === 'Trackpad') { movePointer(p.x - old.start.x, p.y - old.start.y); send({ k: 'move', ...pointer }); return }
        }
      }
      if (phase === 'pan') { view.pan(dx, dy); redraw() }
      if ((phase === 'point' || phase === 'drag') && (dx || dy)) {
        if (mode === 'Trackpad') movePointer(dx, dy)
        send({ k: 'move', ...aim(p) })
      }
    },
    up(id, p, cancelled = false) {
      const old = fingers.get(id)
      if (!old) return
      if (fingers.size === 1) {
        if (!cancelled && distance(old, p)) this.move(id, p)
        finish(cancelled, cancelled ? old : p)
      } else if (pairTimer != null) {
        if (cancelled) { cancel(pairTimer); pairTimer = null }
        else { fingers.set(id, { ...p, start: old.start }); movePair() }
      }
      fingers.delete(id)
      phase = fingers.size ? 'ignore' : ''
    },
  }
}

// A trailing move follows a burst even if the finger has already lifted.
// Keep clicks and button releases behind any pending move.
export function limitMoves(send, clock = () => performance.now(), schedule = setTimeout, cancel = clearTimeout) {
  const interval = 1000 / 30, queue = []
  let last = -Infinity, timer
  function drain() {
    if (timer != null) return
    while (queue.length) {
      const event = queue[0]
      if (event.k === 'move') {
        const wait = interval - (clock() - last)
        if (wait > 0) {
          timer = schedule(() => { timer = null; drain() }, Math.ceil(wait))
          return
        }
        last = clock()
      }
      send(queue.shift())
    }
  }
  return {
    send(event) {
      if (event.k === 'move' && queue.at(-1)?.k === 'move') queue[queue.length - 1] = event
      else queue.push(event)
      drain()
    },
    clear() { cancel(timer); timer = null; queue.length = 0 },
  }
}
