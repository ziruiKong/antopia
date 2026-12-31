// A terminal's screen: reads what a program writes, holds the cells, and draws the rows that changed. No keys here (term.js).

const WIDE = /\p{Emoji_Presentation}|[\u1100-\u115f\u2e80-\u303e\u3041-\u4dbf\u4e00-\ua4cf\ua960-\ua97f\uac00-\ud7a3\uf900-\ufaff\ufe30-\ufe6f\uff01-\uff60\uffe0-\uffe6\u{20000}-\u{3fffd}]/u
const JOIN = /^[\p{M}\u200b-\u200d\ufe0f\ufe0e\u{1f3fb}-\u{1f3ff}\u{e0020}-\u{e007f}]$/u
const LINES = Object.fromEntries([...'`abcdefghijklmnopqrstuvwxyz{|}~'].map((c, i) => [c, '◆▒␉␌␍␊°±␤␋┘┐┌└┼⎺⎻─⎼⎽├┤┴┬│≤≥π≠£·'[i]]))
const KEEP = 4000
// The sixteen colours, chosen to be read on white.
const BASE = ['#1d1d1f', '#c0281f', '#1c7c3c', '#8f6400', '#1f5fd0', '#9b2fae', '#0b7480', '#5f6368', '#6e7378', '#d6402f', '#23894a', '#a87400', '#3574e2', '#b045c4', '#138693', '#1d1d1f']
const GROUND = '#ffffff', INK = '#1d1d1f'
const hex = (r, g, b) => '#' + [r, g, b].map(x => Math.max(0, Math.min(255, x | 0)).toString(16).padStart(2, '0')).join('')
const colour = n => n < 16 ? BASE[n] : n < 232 ? (n -= 16, hex(...[n / 36 | 0, (n / 6 | 0) % 6, n % 6].map(x => x && 55 + x * 40))) : hex(...Array(3).fill(8 + (n - 232) * 10))
const light = c => { const [r, g, b] = [1, 3, 5].map(i => { const x = parseInt(c.slice(i, i + 2), 16) / 255; return x <= .03928 ? x / 12.92 : ((x + .055) / 1.055) ** 2.4 }); return .2126 * r + .7152 * g + .0722 * b }
const apart = (a, b) => { const x = light(a), y = light(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05) }
const seen = new Map()
/** A colour that was made for a black screen is brought to where it can be read on this ground; its hue stays. */
function read(fg, bg, least) {
  const k = fg + bg + least
  if (seen.has(k)) return seen.get(k)
  let c = fg, to = light(bg) > .3 ? 0 : 255
  for (let i = 1; i <= 20 && apart(c, bg) < least; i++) c = hex(...[1, 3, 5].map(p => { const x = parseInt(fg.slice(p, p + 2), 16); return x + (to - x) * i / 20 }))
  if (seen.size > 4000) seen.clear()
  seen.set(k, c)
  return c
}
const PLAIN = { fg: '', bg: '', b: 0, d: 0, i: 0, u: 0, r: 0, s: 0, h: 0 }
const styles = new Map()
function style(a) {
  const k = `${a.fg}|${a.bg}|${a.b}${a.d}${a.i}${a.u}${a.r}${a.s}${a.h}`
  let s = styles.get(k)
  if (s != null) return s
  let fg = a.fg, bg = a.bg
  if (a.r) [fg, bg] = [bg || GROUND, fg || INK]
  const on = bg || GROUND
  let ink = read(fg || INK, on, a.d ? 3 : 4.5)
  if (a.d && !fg) ink = read('#8a8d91', on, 3.6)
  s = (fg || a.d || bg ? `color:${ink};` : '') + (bg && bg !== GROUND ? `background:${bg};` : '') + (a.b ? 'font-weight:650;' : '') + (a.i ? 'font-style:italic;' : '') + (a.u || a.s ? `text-decoration:${a.u ? 'underline ' : ''}${a.s ? 'line-through' : ''};` : '') + (a.h ? 'visibility:hidden;' : '')
  if (styles.size > 3000) styles.clear()
  styles.set(k, s)
  return s
}
const safe = { '&': '&amp;', '<': '&lt;', '>': '&gt;' }
const row = (n, at = PLAIN) => ({ c: Array(n).fill(' '), a: Array(n).fill(at), on: 0 })

export class VT {
  /** `say`: gives the program an answer it asked for. */
  constructor(cols, rows, say) {
    this.cols = cols; this.rows = rows; this.say = say; this.past = []; this.gone = 0
    this.back()
  }
  back() {
    this.x = this.y = 0; this.at = PLAIN; this.wrap = false; this.top = 0; this.end = this.rows - 1; this.rest = ''; this.kept = null; this.other = null; this.last = ' '
    this.mode = { wrap: true, cursor: true, keys: false, paste: false, mouse: 0, sgr: false, insert: false, origin: false, focus: false }
    this.sets = ['B', 'B']; this.shift = 0
    this.lines = Array.from({ length: this.rows }, () => row(this.cols)); this.all = true
  }
  touch(y) { const l = this.lines[y]; if (l) l.on = 0 }
  fresh() { return row(this.cols, this.at.bg ? { ...PLAIN, bg: this.at.bg } : PLAIN) }
  size(cols, rows) {
    if (cols === this.cols && rows === this.rows) return
    const fit = l => { for (const r of l) { if (r.c.length > cols) { r.c.length = r.a.length = cols } else while (r.c.length < cols) { r.c.push(' '); r.a.push(PLAIN) } r.on = 0 } }
    for (const [l, main] of [[this.lines, !this.other], ...this.other ? [[this.other.lines, true]] : []]) {
      fit(l)
      const y = l === this.lines ? this.y : this.other.y
      while (l.length > rows) { if (l === this.lines && y >= rows || l.length - 1 <= y) { const g = l.shift(); if (main) this.keep(g); if (l === this.lines) this.y = Math.max(0, this.y - 1) } else l.pop() }
      while (l.length < rows) l.push(row(cols))
    }
    this.cols = cols; this.rows = rows; this.top = 0; this.end = rows - 1; this.x = Math.min(this.x, cols - 1); this.y = Math.min(this.y, rows - 1); this.wrap = false; this.all = true
  }
  keep(l) { this.past.push(l); if (this.past.length > KEEP) { this.past.shift(); this.gone++ } }
  up(n = 1, top = this.top) { for (n = Math.min(n, this.end - top + 1); n > 0; n--) { const l = this.lines.splice(top, 1)[0]; if (!top && !this.other) this.keep(l); this.lines.splice(this.end, 0, this.fresh()) } this.all = true }
  down(n = 1, top = this.top) { for (n = Math.min(n, this.end - top + 1); n > 0; n--) { this.lines.splice(this.end, 1); this.lines.splice(top, 0, this.fresh()) } this.all = true }
  feed() { if (this.y === this.end) this.up(); else if (this.y < this.rows - 1) this.y++ }
  put(ch) {
    if (JOIN.test(ch) || this.last.endsWith('\u200d')) {
      const l = this.lines[this.y]; let x = this.wrap ? this.x : this.x - 1
      if (x > 0 && l.c[x] === '') x--
      if (x >= 0) { l.c[x] += ch; l.on = 0; this.last = l.c[x] }
      return
    }
    const w = ch > '\u10ff' && WIDE.test(ch) ? 2 : 1
    if (this.wrap && this.mode.wrap || w === 2 && this.x === this.cols - 1) { this.x = 0; this.feed(); }
    this.wrap = false
    const l = this.lines[this.y], x = this.x
    if (this.mode.insert) { l.c.splice(x, 0, ...Array(w).fill(' ')); l.a.splice(x, 0, ...Array(w).fill(this.at)); l.c.length = l.a.length = this.cols }
    if (l.c[x] === '' && x) l.c[x - 1] = ' '            // half of a wide sign is no sign
    if (l.c[x + w] === '') l.c[x + w] = ' '
    l.c[x] = ch; l.a[x] = this.at; if (w === 2 && x + 1 < this.cols) { l.c[x + 1] = ''; l.a[x + 1] = this.at }
    l.on = 0; this.last = ch
    if (x + w >= this.cols) { this.x = this.cols - 1; this.wrap = true } else this.x = x + w
  }
  write(s) {
    s = this.rest + s; this.rest = ''
    let i = 0
    while (i < s.length) {
      const c = s.charCodeAt(i)
      if (c >= 32 && c !== 127) {
        let ch = c >= 0xd800 && c < 0xdc00 ? (i + 1 < s.length ? s.slice(i, i + 2) : (this.rest = s.slice(i), '')) : s[i]
        if (!ch) return
        i += ch.length
        if (this.sets[this.shift] === '0' && LINES[ch]) ch = LINES[ch]
        this.put(ch); continue
      }
      if (c !== 27) {
        i++
        if (c === 13) { this.x = 0; this.wrap = false } else if (c === 10 || c === 11 || c === 12) { this.wrap = false; this.feed() }
        else if (c === 8) { this.wrap = false; if (this.x) this.x-- } else if (c === 9) { this.wrap = false; this.x = Math.min(this.cols - 1, (this.x >> 3) + 1 << 3) } else if (c === 14) this.shift = 1; else if (c === 15) this.shift = 0
        continue
      }
      const k = s[i + 1]
      let m
      const take = re => { re.lastIndex = i; return m = re.exec(s) }
      if (k == null) { this.rest = s.slice(i); return }
      if (k === '[') {
        if (take(/\x1b\[([<-?]?)([\d;:]*)([ -\/]*)([@-~])/y)) { i += m[0].length; this.csi(m[1], m[2], m[3], m[4]); continue }
        if (/^[0-?]*[ -\/]*$/.test(s.slice(i + 2, i + 200)) && s.length - i < 200) { this.rest = s.slice(i); return }
        i += 2; continue
      }
      if (k === ']') {
        if (take(/\x1b\]([^\x07\x1b]*)(?:\x07|\x1b\\)/y)) { i += m[0].length; this.osc(m[1]); continue }
        if (s.length - i < 200000 && /^[^\x07\x1b]*\x1b?$/.test(s.slice(i + 2))) { this.rest = s.slice(i); return }
        i += 2; continue
      }
      if ('PX^_'.includes(k)) {
        const e = s.indexOf('\x1b\\', i + 2)
        if (e < 0) { if (s.length - i < 500000) { this.rest = s.slice(i); return } i += 2; continue }
        i = e + 2; continue
      }
      if (' #%()*+-./'.includes(k)) {
        if (s[i + 2] == null) { this.rest = s.slice(i); return }
        if (k === '(') this.sets[0] = s[i + 2]; else if (k === ')') this.sets[1] = s[i + 2]
        i += 3; continue
      }
      i += 2
      if (k === '7') this.save(); else if (k === '8') this.load()
      else if (k === 'D') this.feed(); else if (k === 'E') { this.x = 0; this.feed() }
      else if (k === 'M') { if (this.y === this.top) this.down(); else if (this.y) this.y-- }
      else if (k === 'c') { this.back() }
    }
  }
  save() { this.kept = { x: this.x, y: this.y, at: this.at, sets: [...this.sets], shift: this.shift } }
  load() { const k = this.kept || { x: 0, y: 0, at: PLAIN, sets: ['B', 'B'], shift: 0 }; Object.assign(this, k, { sets: [...k.sets], x: Math.min(k.x, this.cols - 1), y: Math.min(k.y, this.rows - 1), wrap: false }) }
  osc(t) {
    const [, n, v] = /^(\d+);?([\s\S]*)$/.exec(t) || []
    if (v === '?' && (n === '10' || n === '11' || n === '12')) this.say(`\x1b]${n};rgb:${(n === '11' ? ['ffff', 'ffff', 'ffff'] : ['1d1d', '1d1d', '1f1f']).join('/')}\x1b\\`)
  }
  wipe(y, from, to) { const l = this.lines[y], a = this.at.bg ? { ...PLAIN, bg: this.at.bg } : PLAIN; if (!l) return; if (l.c[from] === '' && from) l.c[from - 1] = ' '; if (l.c[to] === '') l.c[to] = ' '; for (let x = from; x < to; x++) { l.c[x] = ' '; l.a[x] = a } l.on = 0 }
  csi(mark, args, mid, f) {
    const p = args.split(';').map(x => x === '' ? 0 : parseInt(x)), n = Math.max(1, p[0] || 0), to = (x, y) => { this.x = Math.max(0, Math.min(this.cols - 1, x)); this.y = Math.max(0, Math.min(this.rows - 1, y)); this.wrap = false }
    if (mid) { if (mid === '!' && f === 'p') { this.mode = { ...this.mode, cursor: true, insert: false, origin: false, wrap: true }; this.at = PLAIN; this.top = 0; this.end = this.rows - 1 } return }
    if (mark === '?') { if (f === 'h' || f === 'l') for (const k of p) this.set(k, f === 'h'); return }
    if (mark === '>') { if (f === 'c') this.say('\x1b[>0;10;1c'); return }
    if (mark) return
    const from = this.mode.origin ? this.top : 0
    if (f === 'm') return this.sgr(args)
    if (f === 'H' || f === 'f') to((p[1] || 1) - 1, (p[0] || 1) - 1 + from)
    else if (f === 'A') to(this.x, Math.max(this.y >= this.top ? this.top : 0, this.y - n)); else if (f === 'B' || f === 'e') to(this.x, Math.min(this.y <= this.end ? this.end : this.rows - 1, this.y + n))
    else if (f === 'C' || f === 'a') to(this.x + n, this.y); else if (f === 'D') to(this.x - n, this.y)
    else if (f === 'E') to(0, this.y + n); else if (f === 'F') to(0, this.y - n)
    else if (f === 'G' || f === '`') to(n - 1, this.y); else if (f === 'd') to(this.x, n - 1 + from)
    else if (f === 'J') {
      if (p[0] === 0) { this.wipe(this.y, this.x, this.cols); for (let y = this.y + 1; y < this.rows; y++) this.wipe(y, 0, this.cols) }
      else if (p[0] === 1) { for (let y = 0; y < this.y; y++) this.wipe(y, 0, this.cols); this.wipe(this.y, 0, this.x + 1) }
      else if (p[0] === 2) for (let y = 0; y < this.rows; y++) this.wipe(y, 0, this.cols)
      else if (p[0] === 3) { this.gone += this.past.length; this.past = []; this.all = true }
    }
    else if (f === 'K') this.wipe(this.y, p[0] ? 0 : this.x, p[0] === 1 ? this.x + 1 : this.cols)
    else if (f === 'X') this.wipe(this.y, this.x, Math.min(this.cols, this.x + n))
    else if (f === 'P' || f === '@') {
      const l = this.lines[this.y], k = Math.min(n, this.cols - this.x), blank = this.at.bg ? { ...PLAIN, bg: this.at.bg } : PLAIN
      if (f === 'P') { l.c.splice(this.x, k); l.a.splice(this.x, k); for (let i = 0; i < k; i++) { l.c.push(' '); l.a.push(blank) } }
      else { l.c.splice(this.x, 0, ...Array(k).fill(' ')); l.a.splice(this.x, 0, ...Array(k).fill(blank)); l.c.length = l.a.length = this.cols }
      l.on = 0
    }
    else if (f === 'L' || f === 'M') { if (this.y >= this.top && this.y <= this.end) { const o = this.other; this.other ||= {}; f === 'L' ? this.down(n, this.y) : this.up(n, this.y); this.other = o; this.x = 0 } }
    else if (f === 'S') this.up(n); else if (f === 'T') this.down(n)
    else if (f === 'r') { this.top = Math.max(0, (p[0] || 1) - 1); this.end = Math.min(this.rows, p[1] || this.rows) - 1; if (this.end <= this.top) { this.top = 0; this.end = this.rows - 1 } to(0, this.mode.origin ? this.top : 0) }
    else if (f === 'b') for (let i = 0; i < Math.min(n, this.cols * this.rows); i++) this.put(this.last)
    else if (f === 'n') { if (p[0] === 5) this.say('\x1b[0n'); else if (p[0] === 6) this.say(`\x1b[${this.y + 1};${this.x + 1}R`) }
    else if (f === 'c') this.say('\x1b[?62;22c')
    else if (f === 's') this.save(); else if (f === 'u') this.load()
    else if (f === 'h' || f === 'l') { if (p.includes(4)) this.mode.insert = f === 'h' }
    else if (f === 'I') { for (let i = 0; i < n; i++) this.x = Math.min(this.cols - 1, (this.x >> 3) + 1 << 3) } else if (f === 'Z') { for (let i = 0; i < n; i++) this.x = Math.max(0, (this.x - 1 >> 3) << 3) }
  }
  set(k, on) {
    const m = this.mode
    if (k === 1) m.keys = on; else if (k === 6) { m.origin = on; this.x = 0; this.y = on ? this.top : 0 } else if (k === 7) m.wrap = on; else if (k === 25) m.cursor = on
    else if (k === 9 || k === 1000 || k === 1002 || k === 1003) m.mouse = on ? k : 0; else if (k === 1006) m.sgr = on; else if (k === 1004) m.focus = on; else if (k === 2004) m.paste = on
    else if (k === 1048) on ? this.save() : this.load()
    else if (k === 47 || k === 1047 || k === 1049) {
      if (on && !this.other) { if (k === 1049) this.save(); this.other = { lines: this.lines, x: this.x, y: this.y, kept: this.kept }; this.lines = Array.from({ length: this.rows }, () => row(this.cols)) }
      else if (!on && this.other) { this.lines = this.other.lines; this.kept = this.other.kept; this.other = null; if (k === 1049) this.load() }
      this.top = 0; this.end = this.rows - 1; this.all = true
    }
  }
  sgr(args) {
    const l = args.replace(/(38|48|58):2:(?:\d*:)?(\d+):(\d+):(\d+)/g, '$1;2;$2;$3;$4').replace(/(38|48|58):5:(\d+)/g, '$1;5;$2').split(';')
    let a = { ...this.at }
    for (let i = 0; i < l.length; i++) {
      const [n, sub] = l[i].split(':').map(Number)
      if (!n) a = { ...PLAIN }
      else if (n === 1) a.b = 1; else if (n === 2) a.d = 1; else if (n === 3) a.i = 1; else if (n === 4) a.u = sub === 0 ? 0 : 1; else if (n === 7) a.r = 1; else if (n === 8) a.h = 1; else if (n === 9) a.s = 1; else if (n === 21) a.u = 1
      else if (n === 22) a.b = a.d = 0; else if (n === 23) a.i = 0; else if (n === 24) a.u = 0; else if (n === 27) a.r = 0; else if (n === 28) a.h = 0; else if (n === 29) a.s = 0
      else if (n >= 30 && n < 38) a.fg = BASE[n - 30]; else if (n >= 40 && n < 48) a.bg = n === 47 ? '#e4e5e7' : BASE[n - 40]; else if (n >= 90 && n < 98) a.fg = BASE[n - 82]; else if (n >= 100 && n < 108) a.bg = n === 107 ? GROUND : n === 100 ? '#d3d5d8' : BASE[n - 92]
      else if (n === 39) a.fg = ''; else if (n === 49) a.bg = ''
      else if (n === 38 || n === 48 || n === 58) {
        const kind = +l[i + 1], c = kind === 5 ? colour(Math.min(255, +l[i + 2] || 0)) : kind === 2 ? hex(+l[i + 2], +l[i + 3], +l[i + 4]) : ''
        i += kind === 5 ? 2 : kind === 2 ? 4 : 0
        if (c && n === 38) a.fg = c; else if (c && n === 48) a.bg = c
      }
    }
    this.at = a
  }
  text(l) { return l.c.join('').trimEnd() }
}

/** A row as marks: one span for each run of the same look. Signs whose width a font can't be trusted with get a box of the right width. */
function html(l) {
  let n = l.c.length
  while (n && l.c[n - 1] === ' ' && !l.a[n - 1].bg && !l.a[n - 1].r && !l.a[n - 1].u) n--
  let out = '', x = 0
  while (x < n) {
    const st = style(l.a[x]); let t = ''
    for (; x < n && (l.a[x] === l.a[x - 1] && t || style(l.a[x]) === st); x++) {
      const c = l.c[x]
      if (c === '') continue
      const g = c.length === 1 ? safe[c] || c : c.replace(/[&<>]/g, m => safe[m])
      t += c < '\u0250' || c >= '\u2500' && c <= '\u259f' && c.length === 1 ? g : `<i class="${l.c[x + 1] === '' ? 'w2' : 'w1'}">${g}</i>`
    }
    out += st ? `<span style="${st}">${t}</span>` : t
  }
  return out || ' '
}

/** Draws a VT into an element, only the rows that changed, once a frame. */
export class Screen {
  constructor(el) {
    this.el = el
    el.innerHTML = '<div class="vt1"></div><div class="vt2"></div><div class="vt3"></div><span class="vt4">MMMMMMMMMMMMMMMMMMMM</span>'
    ;[this.past, this.live, this.cursor, this.ruler] = el.children
    this.rows = []; this.shown = 0; this.vt = null
  }
  measure() { const r = this.ruler.getBoundingClientRect(); this.w = r.width / 20 || 8; this.h = r.height || 19; this.el.style.setProperty('--cw', this.w + 'px'); return [this.w, this.h] }
  attach(vt) { this.vt = vt; this.past.textContent = ''; this.shown = vt.gone; vt.all = true; for (const l of vt.lines) l.on = 0; this.draw(); this.el.scrollTop = this.el.scrollHeight }
  want() { if (!this.due) this.due = requestAnimationFrame(() => { this.due = 0; this.draw() }) }
  draw() {
    const v = this.vt
    if (!v || !this.el.isConnected) return
    const low = this.el.scrollHeight - this.el.scrollTop - this.el.clientHeight < 30, sel = getSelection(), held = !sel.isCollapsed && this.el.contains(sel.anchorNode)
    // what scrolled away, added at the end and taken off at the start
    if (this.shown < v.gone) { let n = v.gone - this.shown; const had = this.past.childElementCount; if (n >= had) this.past.textContent = ''; else while (n--) this.past.firstChild.remove(); this.shown = v.gone }
    const have = this.past.childElementCount
    if (have > v.past.length) this.past.textContent = ''
    if (have < v.past.length) { const f = document.createDocumentFragment(); for (let i = this.past.childElementCount; i < v.past.length; i++) { const d = document.createElement('div'); d.innerHTML = html(v.past[i]); f.append(d) } this.past.append(f) }
    while (this.live.childElementCount < v.rows) this.live.append(document.createElement('div'))
    while (this.live.childElementCount > v.rows) this.live.lastChild.remove()
    for (let y = 0; y < v.rows; y++) {
      const l = v.lines[y], d = this.live.children[y]
      if (l.on && d.l === l) continue
      const t = html(l)
      if (d.t !== t) { d.innerHTML = t; d.t = t }
      d.l = l; l.on = 1
    }
    v.all = false
    this.cursor.style.cssText = `transform:translate(${v.x * this.w}px,${this.live.offsetTop + v.y * this.h}px);width:${this.w}px;height:${this.h}px;${v.mode.cursor ? '' : 'display:none'}`
    if (low && !held) this.el.scrollTop = this.el.scrollHeight
  }
}
