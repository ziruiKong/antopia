import { h, icon, patch } from './core.js'
import { T, live } from './tunnel.js'
import { geometry, gestures, limitMoves } from './touch.js'

const keys = [
  ['Esc', 'Escape'], ['Tab', 'Tab'], ['Ctrl', '', 'ctrl'], ['Alt', '', 'alt'],
  ['Shift', '', 'shift'], ['Win', '', 'win'], ['↑', 'ArrowUp'], ['↓', 'ArrowDown'],
  ['←', 'ArrowLeft'], ['→', 'ArrowRight'], ['Del', 'Delete'], ['Home', 'Home'], ['End', 'End'],
  ['Copy', 'c', 'ctrl'], ['Paste', 'v', 'ctrl'], ['Undo', 'z', 'ctrl'],
  ['Select all', 'a', 'ctrl'], ['Alt+Tab', 'Tab', 'alt'], ['Win+D', 'd', 'win'],
]
const digits = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', 'Erase']
const modifiers = ['ctrl', 'alt', 'shift', 'win']
const special = new Set(['Enter', 'Backspace', 'PageUp', 'PageDown', ...keys.map(([, code]) => code).filter(Boolean)])
const segmenter = typeof Intl.Segmenter === 'function' ? new Intl.Segmenter() : null
const letters = text => segmenter ? Array.from(segmenter.segment(text), part => part.segment) : Array.from(text)

export function livePage(root) {
  let pin = '', opening = false, session = null, stopReason = '', status = '', display = 0, displayName = ''
  let generation = 0, disposed = false, destroyScreen, updateBar
  let mode = localStorage.getItem('antopia-control') === 'Trackpad' ? 'Trackpad' : 'Direct'

  function render() {
    if (disposed) return
    if (session) { updateBar?.(); return }
    const off = T.control === 'off', active = !off && !stopReason
    patch(root, h`<section class="live-gate" data-k="gate">
      <div class="live-title"><h1>${stopReason ? 'Session ended' : 'Live control'}</h1>
      <p role="status">${off ? 'Turn on control in Settings › Phone.' : stopReason || status || (displayName ? `Enter the PIN for ${displayName}.` : 'Enter the PIN from your computer.')}</p></div>
      ${active ? h`<div class="live-pin" aria-label="${pin.length} of 6 digits">
        ${Array.from({ length: 6 }, (_, i) => h`<span class="${i < pin.length ? 'filled' : ''}"></span>`)}</div>
        <div class="live-pad" aria-label="PIN keypad">${digits.map(digit => digit
          ? h`<button type="button" data-digit="${digit}" aria-label="${digit}" ${opening ? 'disabled' : ''}>${digit === 'Erase' ? '⌫' : digit}</button>`
          : h`<span></span>`)}</div>` : stopReason && !off ? h`<button class="ph-button" data-live-action="retry">Start again</button>` : ''}
    </section>`)
  }

  function end(reason = '', close = true) {
    generation++
    live.onframe(null); live.onend(null)
    destroyScreen?.(); destroyScreen = updateBar = null
    if (close && (session || opening)) live.close()
    session = null; opening = false; pin = ''; status = ''; stopReason = reason
    root.classList.remove('live-active')
    render()
  }

  async function open() {
    const epoch = ++generation
    const entered = pin
    pin = ''; opening = true; status = 'Connecting'; render()
    const earlyFrames = []
    live.onframe(frame => {
      if (!frame) return
      if (frame.full) earlyFrames.length = 0
      earlyFrames.push(frame)
    })
    live.onend(reason => { if (epoch === generation) end(reason || 'The computer closed the session.', false) })
    try {
      const result = await live.open({ pin: entered, display, wide: Math.min(1920, Math.max(960, Math.round(Math.max(innerWidth, innerHeight) * devicePixelRatio))) })
      if (epoch !== generation || disposed) {
        // Only one open runs at a time, including after a view is remounted.
        live.close()
        return
      }
      opening = false; session = result
      mountScreen(result, epoch, earlyFrames)
    } catch (error) {
      if (epoch !== generation || disposed) return
      live.onframe(null); live.onend(null)
      opening = false
      status = error.code === 'pin' ? (error.left > 0 ? `Wrong PIN. ${error.left} ${error.left === 1 ? 'try' : 'tries'} left.` : 'Wrong PIN. No tries left.')
        : { locked: 'Unlock the computer first.', busy: 'The computer is busy.', off: 'Turn on control in Settings › Phone.' }[error.code] || 'Could not connect.'
      render()
    }
  }

  function enter(digit) {
    if (session || opening || pendingOpen || stopReason || T.control === 'off') return
    if (digit === 'Erase') pin = pin.slice(0, -1)
    else pin += digit
    status = ''
    if (pin.length < 6) render()
    else {
      pendingOpen = true
      void open().finally(() => { pendingOpen = false })
    }
  }

  function mountScreen(info, epoch, earlyFrames) {
    root.classList.add('live-active')
    patch(root, h`<section class="live-session" aria-label="Live control">
      <div class="live-stage" tabindex="0" aria-label="Remote screen"><canvas></canvas><span class="live-wait" role="status">Connecting screen</span></div>
      <button class="live-edge" type="button" aria-label="Show controls" hidden><span></span></button>
      <div class="live-tools"></div>
      <div class="live-keyboard" hidden>
        <div class="live-keys" aria-label="Keyboard shortcuts">${keys.map(([label, code, mod = ''], i) => h`<button type="button" data-key-index="${i}" aria-label="${code.startsWith('Arrow') ? code.replace('Arrow', 'Arrow ') : label}" ${!code && mod ? h`aria-pressed="false"` : ''}>${label}</button>`)}</div>
        <textarea class="live-input" aria-label="Remote keyboard" rows="1" autocapitalize="sentences" enterkeyhint="enter"></textarea>
      </div>
    </section>`)
    const stage = root.querySelector('.live-stage'), canvas = stage.querySelector('canvas')
    const g = canvas.getContext('2d', { alpha: false, desynchronized: false })
    const surface = document.createElement('canvas'), remote = surface.getContext('2d', { alpha: false })
    const wait = root.querySelector('.live-wait'), tools = root.querySelector('.live-tools'), edge = root.querySelector('.live-edge')
    const keyboard = root.querySelector('.live-keyboard'), input = root.querySelector('.live-input'), controls = root.querySelector('.live-keys')
    const view = geometry()
    let width = info.w, height = info.h, bounds, ratio = 1, frameId = 0, ready = false
    let cursor, received = earlyFrames, decoded = [], decoding = false, broken = false, hideTimer = 0
    const throttled = limitMoves(event => live.send(event))
    const touch = gestures(view, { send: event => { if (event.k !== 'move') clearEditor(); throttled.send(event) }, redraw: paintSoon, buzz: () => navigator.vibrate?.(12) })
    touch.setMode(mode)

    function paintSoon() { if (!frameId) frameId = requestAnimationFrame(paint) }
    function measure() {
      bounds = stage.getBoundingClientRect()
      ratio = Math.min(2, devicePixelRatio || 1)
      view.resize(bounds.width, bounds.height, width, height)
      paintSoon()
    }
    const observer = new ResizeObserver(measure)
    observer.observe(stage)
    measure()

    function paint() {
      frameId = 0
      for (const { frame, tiles } of decoded) {
        if (!tiles) { broken = true; continue }
        if (frame.full) {
          broken = false
          if (width !== frame.w || height !== frame.h) {
            width = frame.w; height = frame.h
            view.resize(bounds.width, bounds.height, width, height)
          }
          surface.width = width; surface.height = height
        }
        if (!broken && (ready || frame.full) && frame.w === width && frame.h === height) {
          for (let i = 0; i < tiles.length; i++) {
            const { x, y, w, h } = frame.tiles[i]
            remote.drawImage(tiles[i], x, y, w, h)
          }
          cursor = frame.cursor
          if (!ready) {
            if (mode === 'Trackpad') touch.setMode(mode, cursor)
            ready = true; wait.hidden = true
          }
        }
        tiles.forEach(bitmap => bitmap.close())
      }
      decoded = []
      const w = Math.max(1, Math.round(bounds.width * ratio)), h = Math.max(1, Math.round(bounds.height * ratio))
      if (canvas.width !== w) canvas.width = w
      if (canvas.height !== h) canvas.height = h
      g.setTransform(ratio, 0, 0, ratio, 0, 0)
      g.fillStyle = '#141518'; g.fillRect(0, 0, bounds.width, bounds.height)
      if (!ready) return
      const box = view.rect()
      g.drawImage(surface, box.x, box.y, box.w, box.h)
      if (mode === 'Trackpad') {
        const { x, y } = touch.pointer
        g.save(); g.translate(box.x + x * box.w, box.y + y * box.h)
        g.beginPath(); g.moveTo(0, 0); g.lineTo(4, 17); g.lineTo(8, 12); g.lineTo(14, 11); g.closePath()
        g.lineWidth = 2; g.strokeStyle = '#17171a'; g.stroke(); g.fillStyle = '#fff'; g.fill(); g.restore()
      }
    }
    async function decode() {
      if (decoding) return
      decoding = true
      while (received.length && generation === epoch) {
        const frame = received.shift()
        const valid = Number.isInteger(frame.w) && Number.isInteger(frame.h) && frame.w > 0 && frame.h > 0
          && frame.w <= 8192 && frame.h <= 8192 && Array.isArray(frame.tiles)
          && frame.tiles.every(({ x, y, w, h, jpg }) => [x, y, w, h].every(Number.isInteger)
            && x >= 0 && y >= 0 && w > 0 && h > 0 && x + w <= frame.w && y + h <= frame.h && jpg instanceof Uint8Array)
        const results = valid ? await Promise.allSettled(frame.tiles.map(async tile => createImageBitmap(new Blob([tile.jpg], { type: 'image/jpeg' })))) : []
        const tiles = results.flatMap(result => result.status === 'fulfilled' ? [result.value] : [])
        if (generation !== epoch || !valid || tiles.length !== results.length) {
          tiles.forEach(bitmap => bitmap.close())
          if (generation === epoch) { decoded.push({ frame, tiles: null }); paintSoon() }
        } else { decoded.push({ frame, tiles }); paintSoon() }
      }
      decoding = false
    }
    live.onframe(frame => {
      if (generation !== epoch || !frame) return
      if (frame.full) received = []
      received.push(frame)
      void decode()
    })
    void decode()

    const point = event => ({ x: event.clientX - bounds.left, y: event.clientY - bounds.top })
    stage.addEventListener('pointerdown', event => {
      if (!ready || event.button !== 0) return
      event.preventDefault()
      if (stage.hasPointerCapture(event.pointerId) === false) {
        try { stage.setPointerCapture(event.pointerId) } catch { /* Synthetic pointer */ }
      }
      touch.down(event.pointerId, point(event))
    })
    stage.addEventListener('pointermove', event => touch.move(event.pointerId, point(event)))
    stage.addEventListener('pointerup', event => touch.up(event.pointerId, point(event)))
    for (const name of ['pointercancel', 'lostpointercapture']) stage.addEventListener(name, event => touch.up(event.pointerId, point(event), true))
    stage.addEventListener('contextmenu', event => event.preventDefault())

    function reveal() {
      tools.hidden = false; edge.hidden = true
      clearTimeout(hideTimer)
      hideTimer = setTimeout(() => {
        if (tools.matches(':focus-within') && tools.querySelector(':focus-visible')) return
        tools.hidden = true; edge.hidden = false
      }, 3000)
    }
    updateBar = () => patch(tools, h`<div class="live-capsule">
      <button type="button" data-live-action="end">End</button>
      <button type="button" data-live-action="mode">${mode}</button>
      <button type="button" data-live-action="keyboard" aria-label="Keyboard" aria-pressed="${!keyboard.hidden}"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="2.5" y="5.5" width="19" height="13" rx="3"/><path d="M6 10h.01m4 0h.01m4 0h.01m4 0h.01M7 14h10"/></svg></button>
      ${info.displays.length > 1 ? h`<label class="live-display">${icon('screen1')}<select aria-label="Display">${info.displays.map(d => h`<option value="${d.id}" ${d.id === info.display ? 'selected' : ''}>${d.name}</option>`)}</select></label>` : ''}
      <span class="live-delay">${Number.isFinite(T.ms) ? `${T.ms} ms` : '—'}</span>
    </div>`)
    updateBar(); reveal()
    tools.addEventListener('pointerdown', reveal)
    tools.addEventListener('focusout', reveal)
    edge.addEventListener('click', reveal)
    tools.querySelector('select')?.addEventListener('change', event => {
      const next = info.displays.find(d => String(d.id) === event.target.value)
      if (!next || next.id === info.display) return
      display = next.id; displayName = next.name
      end()
    })

    let composing = false, composition, mirrored = '', mods = new Map()
    function clearEditor() {
      if (!composing) { mirrored = ''; input.value = '' }
    }
    function showMods() {
      for (const button of controls.querySelectorAll('[aria-pressed]')) {
        const mod = keys[button.dataset.keyIndex][2], state = mods.get(mod) || 0
        button.setAttribute('aria-pressed', String(state > 0))
        button.classList.toggle('locked', state === 2)
        button.setAttribute('aria-label', keys[button.dataset.keyIndex][0] + (state === 2 ? ' locked' : ''))
      }
    }
    function sendKey(code, extra = [], editing = false) {
      const active = modifiers.filter(mod => mods.has(mod) || extra.includes(mod))
      throttled.send({ k: 'key', code, mods: active })
      for (const [mod, state] of mods) if (state === 1) mods.delete(mod)
      showMods()
      if (!editing) clearEditor()
    }
    function syncText(value) {
      const before = letters(mirrored), after = letters(value)
      let same = 0
      while (same < before.length && before[same] === after[same]) same++
      for (let i = same; i < before.length; i++) sendKey('Backspace', [], true)
      const inserted = after.slice(same).join('')
      if (inserted) {
        if (/^[a-z0-9]$/i.test(inserted) && mods.size) {
          sendKey(inserted.toLowerCase()); return
        }
        throttled.send({ k: 'text', s: inserted })
      }
      mirrored = value
    }
    input.addEventListener('compositionstart', () => {
      composing = true
      composition = { value: input.value, start: input.selectionStart, end: input.selectionEnd }
    })
    input.addEventListener('compositionend', event => {
      composing = false
      if (composition && event.data) {
        const { value, start, end } = composition
        const committed = value.slice(0, start) + event.data + value.slice(end)
        if (input.value !== committed) input.value = committed
        syncText(committed)
      }
      composition = null
    })
    input.addEventListener('input', event => {
      if (composing || event.isComposing) return
      if (event.inputType === 'insertLineBreak' || event.inputType === 'insertParagraph') sendKey('Enter')
      else syncText(input.value)
    })
    input.addEventListener('beforeinput', event => {
      if (composing || event.isComposing || !event.cancelable) return
      if (event.inputType === 'insertLineBreak' || event.inputType === 'insertParagraph') {
        event.preventDefault(); sendKey('Enter')
      } else if (event.inputType === 'deleteContentBackward' && !input.value) {
        event.preventDefault(); sendKey('Backspace')
      }
    })
    input.addEventListener('keydown', event => {
      if (composing || event.isComposing || event.keyCode === 229) return
      const extra = modifiers.filter(mod => ({ ctrl: event.ctrlKey, alt: event.altKey, shift: event.shiftKey, win: event.metaKey })[mod])
      const code = event.key.length === 1 ? event.key.toLowerCase() : event.key
      if (code === 'Backspace' && !extra.length && !mods.size && input.value) return
      if (special.has(code) || /^F(?:[1-9]|1[0-2])$/.test(code) || /^[a-z0-9]$/.test(code) && (mods.size || extra.some(mod => mod !== 'shift'))) {
        event.preventDefault(); sendKey(code, extra)
      }
    })
    controls.addEventListener('mousedown', event => event.preventDefault())
    controls.addEventListener('click', event => {
      const button = event.target.closest('[data-key-index]')
      if (!button) return
      const [, code, mod] = keys[button.dataset.keyIndex]
      if (code) sendKey(code, mod ? [mod] : [])
      else {
        const next = ((mods.get(mod) || 0) + 1) % 3
        if (next) mods.set(mod, next)
        else mods.delete(mod)
        showMods()
      }
      input.focus({ preventScroll: true })
    })

    function viewport() {
      const visual = window.visualViewport
      const inset = keyboard.hidden || !visual ? 0 : Math.max(0, window.innerHeight - visual.height - visual.offsetTop)
      root.style.setProperty('--keyboard-inset', `${Math.round(inset)}px`)
    }
    window.visualViewport?.addEventListener('resize', viewport)
    window.visualViewport?.addEventListener('scroll', viewport)
    function hideKeyboard() {
      keyboard.hidden = true; input.blur(); clearEditor()
      viewport(); updateBar()
    }
    input.addEventListener('blur', () => { if (!keyboard.hidden) hideKeyboard() })
    tools.addEventListener('mousedown', event => {
      if (event.target.closest('[data-live-action="keyboard"]')) event.preventDefault()
    })
    tools.addEventListener('click', event => {
      const action = event.target.closest('[data-live-action]')?.dataset.liveAction
      if (action === 'end') { display = 0; displayName = ''; end('You ended the session.'); return }
      if (action === 'mode') {
        mode = mode === 'Direct' ? 'Trackpad' : 'Direct'
        localStorage.setItem('antopia-control', mode)
        touch.setMode(mode, cursor); updateBar()
      }
      if (action === 'keyboard') {
        if (keyboard.hidden) {
          keyboard.hidden = false; input.focus({ preventScroll: true }); viewport(); updateBar()
        } else hideKeyboard()
      }
      if (action) reveal()
    })
    destroyScreen = () => {
      observer.disconnect(); cancelAnimationFrame(frameId); clearTimeout(hideTimer)
      window.visualViewport?.removeEventListener('resize', viewport)
      window.visualViewport?.removeEventListener('scroll', viewport)
      touch.reset(); throttled.clear()
      received = []; decoded.forEach(item => item.tiles?.forEach(bitmap => bitmap.close())); decoded = []
      root.style.removeProperty('--keyboard-inset')
    }
  }

  root.addEventListener('click', event => {
    const digit = event.target.closest('[data-digit]')?.dataset.digit
    if (digit) enter(digit)
    if (event.target.closest('[data-live-action="retry"]')) { stopReason = ''; render() }
  })
  root.addEventListener('keydown', event => {
    if (session || event.repeat) return
    if (/^\d$/.test(event.key) || event.key === 'Backspace') {
      event.preventDefault(); enter(event.key === 'Backspace' ? 'Erase' : event.key)
    }
  })
  render()
  return {
    refresh() {
      if (T.control === 'off' && (session || opening)) end()
      render()
    },
    hidden() { if (session || opening || pin) end('Session closed when you left the app.') },
    dispose() { disposed = true; end() },
  }
}

// The tunnel exposes one session. Let a cancelled open settle before accepting another PIN.
let pendingOpen = false
