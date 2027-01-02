// Careers: a bundle of threads whose thick and thin parts are the bits of real protocol messages, and six roles.
// The threads are drawn by the graphics card: the page only tells it the time and where the pointer is.
import { bar } from './bar.js?v=567b066e8d'
import { slip } from './inner.js?v=f90d194fb7'
import './glide.js?v=dcf57a1b50'
import { h } from './core.js?v=06a6512a7f'
import { ASK, calm, fit, picture, play, ROLES } from './roles.js?v=cc78cb5ca3'

const $ = id => document.getElementById(id)
bar(); slip()
// ---- the threads
const NOTE = '{"jsonrpc":"2.0","id":1,"method":"initialize","params":{"protocolVersion":"2025-06-18","capabilities":{}}}{"jsonrpc":"2.0","id":2,"method":"tools/list"}{"jsonrpc":"2.0","id":3,"method":"tools/call","params":{"name":"read_file","arguments":{"path":"shop/cart.py"}}}{"jsonrpc":"2.0","id":3,"result":{"content":[{"type":"text","text":"def total(self):"}]}}'
const BITS = [...new TextEncoder().encode(NOTE)].flatMap(b => [7, 6, 5, 4, 3, 2, 1, 0].map(i => b >> i & 1))
const N = 132, STEPS = 96, hero = document.querySelector('.scene'), red = i => [0, 1, 0, 2, 0, 3, 1][i % 7]
// The four colours of the threads stand in careers.css.
let rgb = []
const colours = () => { const s = getComputedStyle(hero); rgb = ['--ink0', '--ink1', '--ink2', '--ink3'].map(k => s.getPropertyValue(k).trim()).flatMap(x => [1, 3, 5].map(i => parseInt(x.slice(i, i + 2), 16) / 255)) }
colours(); addEventListener('resize', colours)
let mx = -999, my = -999, near = 0, pull = 0, box = hero.getBoundingClientRect(), top0 = scrollY + box.top
addEventListener('resize', () => { box = hero.getBoundingClientRect(); top0 = scrollY + box.top })
hero.addEventListener('pointermove', e => { box = hero.getBoundingClientRect(); top0 = scrollY + box.top; mx = e.clientX - box.left; my = e.clientY - box.top; near = 1 }, { passive: true })
hero.addEventListener('pointerleave', () => { near = 0 })

// The same curve twice: for the card, which draws the threads, and here, for the ants that walk on the outer ones.
const CURVE = `
uniform vec2 size,mouse;uniform float time,pull;
vec2 spot(float u,float v,float t){
  float w=size.x;bool small=w<900.;float wx=w*(small?.8:.715),wide=small?w*.05:min(150.,w*.075);
  float a=abs(1.-t*2.),open=pow(a,2.6),e=t<.5?u:v,L=t<.5?max(w*(small?.42:.2),small?185.:228.):w*(small?.36:.08),R=w*1.02;
  float m=clamp((t-.36)/.28,0.,1.),k=u+(v-u)*m*m*(3.-2.*m);
  float x=wx+sin(time/2600.+t*3.1)*8.*(1.-open)+(k-.5)*wide*(1.+a*.9);
  x+=(L+(R-L)*e-x)*open;float y=t*size.y,d=(y-mouse.y)/120.,dx=x-mouse.x;
  return vec2(x+pull*exp(-d*d)*(dx<0.?-1.:1.)*46.*exp(-dx*dx/8100.),y);}`
function spot(u, v, t, w, H, time) {
  const small = w < 900, wx = w * (small ? .8 : .715), wide = small ? w * .05 : Math.min(150, w * .075), a = Math.abs(1 - t * 2), open = a ** 2.6
  const e = t < .5 ? u : v, L = t < .5 ? Math.max(w * (small ? .42 : .2), small ? 185 : 228) : w * (small ? .36 : .08), R = w * 1.02, m = Math.max(0, Math.min(1, (t - .36) / .28)), k = u + (v - u) * m * m * (3 - 2 * m)
  let x = wx + Math.sin(time / 2600 + t * 3.1) * 8 * (1 - open) + (k - .5) * wide * (1 + a * .9)
  x += (L + (R - L) * e - x) * open
  const d = (t * H - my) / 120, dx = x - mx
  return x + pull * Math.exp(-d * d) * (dx < 0 ? -1 : 1) * 46 * Math.exp(-dx * dx / 8100)
}
const other = i => ((i * 53) % N) / (N - 1)
function threads(el) {
  const g = el.getContext('webgl2', { alpha: true, antialias: false, premultipliedAlpha: true, powerPreference: 'low-power' })
  if (!g) return null
  const part = (kind, src) => { const s = g.createShader(kind); g.shaderSource(s, src); g.compileShader(s); if (!g.getShaderParameter(s, g.COMPILE_STATUS)) throw new Error(g.getShaderInfoLog(s)); return s }
  const p = g.createProgram()
  g.attachShader(p, part(g.VERTEX_SHADER, `#version 300 es
precision highp float;in vec4 a;in vec2 b;out float side,at,col;${CURVE}
void main(){float t=a.z,e=.004;vec2 p=spot(a.x,a.y,t),q=spot(a.x,a.y,min(1.,t+e)),o=spot(a.x,a.y,max(0.,t-e));vec2 d=normalize(q-o);side=a.w*2.;
p+=vec2(-d.y,d.x)*side;at=t*110.+b.x;col=b.y;gl_Position=vec4(p.x/size.x*2.-1.,1.-p.y/size.y*2.,0.,1.);
// on a narrow screen every second thread stays away, or they run into one patch
if(size.x<900.&&mod(floor(a.x*${N - 1}.+.5),2.)>.5)gl_Position=vec4(2.,2.,2.,1.);}`))
  g.attachShader(p, part(g.FRAGMENT_SHADER, `#version 300 es
precision highp float;in float side,at,col;out vec4 c;uniform float shift,count,px;uniform vec3 ink[4];uniform sampler2D bits;
float bit(float k){return step(.5,texelFetch(bits,ivec2(int(mod(k,count)),0),0).r);}
void main(){float s=at-shift,k=floor(s),f=s-k,w=min(.5,fwidth(at));float b=mix(bit(k),bit(k+1.),smoothstep(1.-w,1.,f));
float r=mix(.36,.95,b),A=mix(.17,.96,b)*(1.-smoothstep(r-.5*px,r+.5*px,abs(side)));c=vec4(ink[int(col+.5)]*A,A);}`))
  g.linkProgram(p); if (!g.getProgramParameter(p, g.LINK_STATUS)) throw new Error(g.getProgramInfoLog(p))
  g.useProgram(p)
  const v = [], ix = [], order = [...Array(N).keys()].sort((x, y) => red(x) - red(y))
  for (const i of order) for (let j = 0; j <= STEPS; j++) {
    const n = v.length / 6
    for (const s of [-1, 1]) v.push(i / (N - 1), other(i), j / STEPS, s, (i * 37) % BITS.length, red(i))
    if (j < STEPS) ix.push(n, n + 1, n + 2, n + 1, n + 3, n + 2)
  }
  g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer()); g.bufferData(g.ARRAY_BUFFER, new Float32Array(v), g.STATIC_DRAW)
  g.bindBuffer(g.ELEMENT_ARRAY_BUFFER, g.createBuffer()); g.bufferData(g.ELEMENT_ARRAY_BUFFER, new Uint16Array(ix), g.STATIC_DRAW)
  for (const [name, n, off] of [['a', 4, 0], ['b', 2, 16]]) { const l = g.getAttribLocation(p, name); g.enableVertexAttribArray(l); g.vertexAttribPointer(l, n, g.FLOAT, false, 24, off) }
  g.bindTexture(g.TEXTURE_2D, g.createTexture()); g.pixelStorei(g.UNPACK_ALIGNMENT, 1)
  g.texImage2D(g.TEXTURE_2D, 0, g.R8, BITS.length, 1, 0, g.RED, g.UNSIGNED_BYTE, new Uint8Array(BITS.map(b => b * 255)))
  for (const k of [g.TEXTURE_MIN_FILTER, g.TEXTURE_MAG_FILTER]) g.texParameteri(g.TEXTURE_2D, k, g.NEAREST)
  for (const k of [g.TEXTURE_WRAP_S, g.TEXTURE_WRAP_T]) g.texParameteri(g.TEXTURE_2D, k, g.CLAMP_TO_EDGE)
  g.enable(g.BLEND); g.blendFunc(g.ONE, g.ONE_MINUS_SRC_ALPHA); g.clearColor(0, 0, 0, 0)
  const u = Object.fromEntries(['size', 'mouse', 'time', 'pull', 'shift', 'count', 'px', 'ink'].map(n => [n, g.getUniformLocation(p, n)]))
  g.uniform1f(u.count, BITS.length)
  return time => {
    const [w, H, d, n] = fit(el, 1.5); if (n) g.viewport(0, 0, el.width, el.height)
    g.uniform2f(u.size, w, H); g.uniform2f(u.mouse, mx, my); g.uniform1f(u.time, time % 1e6); g.uniform1f(u.pull, pull); g.uniform1f(u.shift, time / 170 % BITS.length); g.uniform1f(u.px, 1 / d); g.uniform3fv(u.ink, rgb)
    g.clear(g.COLOR_BUFFER_BIT); g.drawElements(g.TRIANGLES, ix.length, g.UNSIGNED_SHORT, 0)
  }
}
function ant1(c, x, y, a, s, col, t) {
  c.save(); c.translate(x, y); c.rotate(a); c.scale(s, s); c.fillStyle = c.strokeStyle = col; c.lineWidth = .9; c.lineCap = 'round'
  for (const [ex, ey, rx, ry] of [[-6.6, -4.4, 4.7, 3.1], [-.6, -4.2, 2.6, 1.6], [4.6, -5.2, 2.5, 2.1]]) { c.beginPath(); c.ellipse(ex, ey, rx, ry, -.12, 0, 7); c.fill() }
  c.beginPath()
  for (let i = 0; i < 6; i++) { const p = t * 9 + (i % 2) * Math.PI + (i > 2 ? .5 : 0), hip = -1.6 + (i % 3) * 1.5, foot = [-6.5, -.4, 5][i % 3] + Math.cos(p) * 1.9, lift = Math.max(0, Math.sin(p)) * 1.6; c.moveTo(hip, -3.6); c.lineTo((hip + foot) / 2 + (i % 3 - 1) * .8, -5.4 - lift * .4); c.lineTo(foot, -lift) }
  c.moveTo(6.3, -6.4); c.lineTo(8, -9 + Math.sin(t * 6) * .5); c.lineTo(10.6, -8.2 + Math.sin(t * 7) * .8); c.moveTo(6.6, -6); c.lineTo(9, -7.6); c.lineTo(11.4, -6 + Math.cos(t * 6) * .8)
  c.stroke(); c.restore()
}
let lines = null
try { lines = threads($('threads')) } catch (e) { console.warn('The threads are not drawn:', e.message) }
const wc = $('walkers').getContext('2d'), ALL = [...Array(N).keys()].map(i => [i / (N - 1), other(i)])
play(hero, time => {
  if (calm) time = 4000
  pull += (near - pull) * .08; lines?.(time)
  const [w, H, d] = fit($('walkers'))
  wc.setTransform(d, 0, 0, d, 0, 0); wc.clearRect(0, 0, w, H)
  const edge = (side, t) => { let e = side * -1e9; for (const [u, v] of ALL) { const x = spot(u, v, t, w, H, time); e = side < 0 ? Math.min(e, x) : Math.max(e, x) } return e }
  for (let n = 0; n < 9; n++) {
    const left = n < 6, q = ((left ? n * .052 : n * .06) + time / (left ? 64000 : 52000)) % 1, t = left ? .97 - q * .94 : .03 + q * .94, dt = left ? -.008 : .008, s = left ? -1 : 1, x = edge(s, t)
    ant1(wc, x, t * H, Math.atan2(dt * H, edge(s, t + dt) - x), 1.5, '#17171a', time / 1000 + n)
  }
})

// ---- the headline, in the same dots. They come out of the threads, and the light moves over them slowly.
const head = document.querySelector('.scene .words'), hc = $('letters'), hx = hc.getContext('2d'), PAD = 60
let spots = [], pitch = 5, came = 0
function letters() {
  const css = getComputedStyle(head), w = head.offsetWidth, H = head.offsetHeight, size = parseFloat(css.fontSize), line = parseFloat(css.lineHeight), o = Object.assign(document.createElement('canvas'), { width: Math.ceil(w * 1.12), height: Math.ceil(H + line * .3) }), c = o.getContext('2d', { willReadFrequently: true })
  c.font = `700 ${size}px ${css.fontFamily}`; c.letterSpacing = -size * .012 + 'px'; c.textBaseline = 'alphabetic'
  const m = c.measureText('Hy'), base0 = (line + m.fontBoundingBoxAscent - m.fontBoundingBoxDescent) / 2, words = ['Only', 'connect!']
  words.forEach((x, i) => c.fillText(x, 0, base0 + i * line))
  const mark = c.measureText('connect').width + size * .02, px = c.getImageData(0, 0, o.width, o.height).data
  pitch = Math.max(3.2, size / 25); spots = []
  for (let y = 0; y + pitch <= o.height; y += pitch) for (let x = 0; x + pitch <= o.width; x += pitch) {
    let s = 0, n = 0
    for (let j = 0; j < 3; j++) for (let i = 0; i < 3; i++) { s += px[(Math.floor(y + (j + .5) * pitch / 3) * o.width + Math.floor(x + (i + .5) * pitch / 3)) * 4 + 3]; n++ }
    if ((s /= n * 255) > .16) spots.push([x + pitch / 2, y + pitch / 2, Math.sqrt(s), y > line * .95 && x + pitch / 2 > mark, Math.random()])
  }
}
document.fonts.ready.then(() => { letters(); document.documentElement.classList.add('dots1') }); addEventListener('resize', letters)
play(hc, time => {
  if (!spots.length) return
  came ||= time
  const [w, H, d] = fit(hc), r = hc.getBoundingClientRect(), b = hero.getBoundingClientRect(), ox = mx - (r.left - b.left) - PAD, oy = my - (r.top - b.top) - PAD, wide = r.width, two = [[], []]
  hx.setTransform(d, 0, 0, d, PAD * d, PAD * d); hx.clearRect(-PAD, -PAD, w, H)
  for (const [x, y, s, red1, q] of spots) {
    const k = calm ? 1 : Math.max(0, Math.min(1, (time - came - (1 - x / wide) * 420 - q * 380) / 900)), e = 1 - (1 - k) ** 4
    if (e <= 0) continue
    let X = x + (1 - e) * (wide * .75 + q * 160), Y = y + (1 - e) * Math.sin(q * 6.28) * 130
    const dx = x - ox, dy = y - oy, g = near * Math.exp(-(dx * dx + dy * dy) / 3000), l = Math.hypot(dx, dy) || 1
    X += dx / l * g * 13; Y += dy / l * g * 13
    const light = calm ? .5 : .5 + .5 * Math.sin(x / 74 + y / 118 - time / 1500)
    two[red1 || g > .42 ? 1 : 0].push(X, Y, pitch * .52 * s * (.7 + .3 * light) * (.4 + .6 * e))
  }
  two.forEach((l, i) => { hx.fillStyle = i ? '#e0243f' : '#17171a'; hx.beginPath(); for (let n = 0; n < l.length; n += 3) { hx.moveTo(l[n] + l[n + 2], l[n + 1]); hx.arc(l[n], l[n + 1], l[n + 2], 0, 6.2832) } hx.fill() })
})

// ---- the roles: a picture of dots for each, which turns into the next one, on a colour of its own
const COLOURS = ['sea', 'sky', 'clay', 'ochre', 'leaf', 'rose']
let at = 0
picture($('shape'), () => at, ['rgb(255 255 255/.2)', '#fff', '#ffd98a'])
function roles() {
  const [name, what, needs] = ROLES[at]
  $('tabs').innerHTML = String(h`${ROLES.map(([w], i) => h`<button role="tab" id="tab${i}" aria-selected="${i === at}" aria-controls="role" tabindex="${i === at ? 0 : -1}" data-i="${i}">${w}</button>`)}`)
  $('role').setAttribute('aria-labelledby', 'tab' + at); $('pic').className = 'pic ' + COLOURS[at]
  $('role').innerHTML = String(h`<h3>${name}</h3><p>${what}</p><ul>${needs.map(x => h`<li>${x}</li>`)}</ul>`)
  $('num').textContent = `0${at + 1} / 0${ROLES.length}`
}
roles()
$('asks').innerHTML = String(h`${ROLES.map(([w], i) => h`<div><dt>${w}</dt><dd>${ASK[i]}</dd></div>`)}`)
const pick = (i, focus) => { at = (i + ROLES.length) % ROLES.length; roles(); if (focus) $('tab' + at).focus({ preventScroll: true }); if (calm) dispatchEvent(new Event('resize')) }
$('back').onclick = () => pick(at - 1); $('on').onclick = () => pick(at + 1)
$('tabs').onclick = e => { const b = e.target.closest('[data-i]'); if (b) pick(+b.dataset.i, true) }
$('tabs').onkeydown = e => { const d = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key]; if (d) { e.preventDefault(); pick(at + d, true) } }
