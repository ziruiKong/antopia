// The landscape behind the windows: dunes printed in black dots, and a file of ants crossing the nearest one.
// The dunes are one fragment shader in greys. Their ridges are sums of sines, so the ants can walk on the very same line.
// The ants are the only colour. They are seen from the side, on their feet: a foot stays where it is put down until the body has passed.
import { tint } from './ant.js?v=84b3e4f361'

const ROWS = [[.66, .030, 1.2, .4], [.55, .050, .95, 2.1], [.44, .055, .8, 4.0], [.30, .060, .62, .9], [.115, .022, .55, 3.1]] // height, swing, width, shift
const wave = (x, [b, a, f, p]) => { const u = x * f * 4 + p; return b + a * (Math.sin(u + .55 * Math.sin(u)) + .35 * Math.sin(u * 2.3 + p) + .1 * Math.sin(u * 5.1)) }
const FRAG = `precision highp float;
uniform vec2 R,M;uniform vec3 V;uniform float T,D,S,K,Q;
vec4 row(int i){return i==0?vec4(${ROWS[0].join(',')}):i==1?vec4(${ROWS[1].join(',')}):i==2?vec4(${ROWS[2].join(',')}):i==3?vec4(${ROWS[3].join(',')}):vec4(${ROWS[4].join(',')});}
float wave(float x,vec4 r){float u=x*r.z*4.+r.w;return r.x+r.y*(sin(u+.55*sin(u))+.35*sin(u*2.3+r.w)+.1*sin(u*5.1));}
void main(){
  vec2 f=gl_FragCoord.xy;float ang=.42;mat2 rot=mat2(cos(ang),-sin(ang),sin(ang),cos(ang));
  vec2 g=rot*f/S,c=floor(g)+.5,p=(c*S)*rot/R.y,pf=f/R.y;
  float paper=mix(.965,.060,D),ink=.02+.10*smoothstep(.62,1.05,p.y),tone=mix(.62,.34,D);
  vec2 sun=vec2(R.x/R.y*V.x,V.y);float ds=length(pf-sun),dd=length(p-sun);
  if(ds<V.z){paper=mix(1.,.90,D);tone=mix(.80,.62,D);ink=.55*smoothstep(V.z*.35,-V.z*1.1,p.y-sun.y);}
  else ink*=1.-exp(-(dd-V.z)*6.);
  for(int i=0;i<5;i++){vec4 r=row(i);r.w+=Q;float k=float(i)/4.,h=wave(pf.x,r);
    if(pf.y<h){float hq=wave(p.x,r),e=.004,sl=(wave(p.x+e,r)-hq)/e*(V.x>.5?1.:-1.),below=max(0.,hq-p.y),lit=smoothstep(-.42,.36,sl);
      paper=mix(mix(.955,.885,k),mix(.080,.110,k),D);tone=mix(mix(.72,.34,k),mix(.26,.44,k),D);
      float shade=.10+(.34+.34*k)*(1.-lit)+.30*exp(-below*16.)*(1.-lit);
      float bright=.10+(.40+.10*k)*lit+.34*exp(-below*18.)*lit;
      ink=mix(shade,bright,D);
      float rip=sin((below*64.+p.x*8.+sin(p.x*6.+below*16.)*1.5)*(1.+k*.5));ink=clamp(ink+.10*rip*(.35+k),.015,.92);
      if(i<4){vec4 n=row(i+1);n.w+=Q;float up=p.y-wave(p.x,n);ink*=i==3?.03+.97*smoothstep(.02,.17,up):.22+.78*smoothstep(0.,.15,up);}}}
  float m=length(p-M);ink=clamp(ink+K*.34*exp(-m*m*30.)*sin(m*46.-T*5.),0.,.95);
  float rad=sqrt(ink)*.62,d=length(g-c),a=smoothstep(rad+.7/S,rad-.7/S,d),v=mix(paper,tone,a);
  gl_FragColor=vec4(v,v,v*mix(1.004,1.03,D),1.);}`

// An ant from the side, facing right, standing on y = 0. One unit is about the length of its middle.
const BODY = [[2.75, 1.42, .92, .72, -.30], [3.45, .98, .42, .20, -.75], [.85, 1.45, 1.25, .46, .10], [-.62, 1.22, .30, .36, 0], [-2.55, 1.62, 1.72, 1.02, .10]] // head, jaws, middle, waist, back: x, y, half width, half height, tilt
const HIP = [[1.55, 1.15], [.85, 1.10], [.20, 1.15]], REST = [3.55, 1.25, -2.60], KNEE = [[2.15, 2.55], [1.35, 2.35], [-1.15, 2.75]], STRIDE = 1.5
const seg = (x, y, ax, ay, bx, by) => { const dx = bx - ax, dy = by - ay, t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1))); return Math.hypot(x - ax - t * dx, y - ay - t * dy) }
/** The points lit for an ant that has walked `way` units: [x, y, how strong]. */
function side(way, n, ground) {
  const out = [], lines = [], pitch = .215
  for (let far = 1; far >= 0; far--) for (let i = 0; i < 3; i++) {
    // Three feet stand while three swing: one side's middle leg goes with the other side's outer two.
    const ph = ((way / (STRIDE * 2) + ((i + far) % 2) * .5 + n * .13) % 1 + 1) % 1, stand = ph < .5, u = stand ? ph * 2 : (ph - .5) * 2
    const fx = REST[i] + far * .45 + (stand ? STRIDE * (.5 - u) : STRIDE * (u * u * (3 - 2 * u) - .5)), fy = ground(fx) + (stand ? 0 : Math.sin(u * Math.PI) * .55), [hx, hy] = HIP[i], kx = KNEE[i][0] + (fx - REST[i]) * .38, ky = KNEE[i][1] + (stand ? 0 : .28 * Math.sin(u * Math.PI)) - far * .18
    lines.push([hx, hy, kx, ky, far], [kx, ky, fx, fy, far])
  }
  const nod = Math.sin(way * 1.7 + n) * .18
  for (const f of [0, 1]) lines.push([3.1, 2.0, 3.75 + f * .3, 3.1 + nod - f * .2, f], [3.75 + f * .3, 3.1 + nod - f * .2, 5.2 + f * .25, 2.35 + nod * 2.6 - f * .3, f])
  for (let y = -.9; y < 3.8; y += pitch) for (let x = -4.6; x < 5.9; x += pitch) {
    let v = 0
    for (const [bx, by, w, h, t] of BODY) { const c = Math.cos(t), s = Math.sin(t), dx = x - bx, dy = y - by, e = ((dx * c + dy * s) / w) ** 2 + ((dy * c - dx * s) / h) ** 2; if (e < 1.05) { v = 1; break } }
    if (!v) for (const l of lines) if (seg(x, y, l[0], l[1], l[2], l[3]) < (l[4] ? .11 : .135)) { v = Math.max(v, l[4] ? .5 : .92); if (v > .9) break }
    if (v) out.push(x, y, v)
  }
  return out
}

/** Draws the landscape into `box` and keeps it moving while it can be seen. look: sun x, sun y, sun size, which stretch of dunes, how many ants. */
export function dune(box, [sx, sy, sr, shift = 0, many = 6]) {
  const cv = document.createElement('canvas'), top = document.createElement('canvas'), gl = cv.getContext('webgl', { antialias: false, alpha: false, preserveDrawingBuffer: true }), g = top.getContext('2d')
  cv.className = top.className = 'dune'; box.prepend(cv, top)
  if (!gl) return cv.remove()
  const mk = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(o)); return o }
  const pr = gl.createProgram(); gl.attachShader(pr, mk(gl.VERTEX_SHADER, 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}')); gl.attachShader(pr, mk(gl.FRAGMENT_SHADER, FRAG)); gl.linkProgram(pr); gl.useProgram(pr)
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(gl.getAttribLocation(pr, 'a'), 2, gl.FLOAT, false, 0, 0)
  const U = Object.fromEntries([...'RMVTDSKQ'].map(n => [n, gl.getUniformLocation(pr, n)])), calm = matchMedia('(prefers-reduced-motion:reduce)'), names = ['Atta', 'Lasius', 'Messor', 'Pheido', 'Eciton', 'Oeco', 'Myrmica', 'Formica']
  const row = [...ROWS[4]]; row[3] += shift
  let on = false, raf = 0, t = 20, last = 0, w = 0, h = 0, k = 0, want = 0, m = [0, 0], still = ''
  const isDark = () => false // this page is always white
  const size = () => { const d = Math.min(devicePixelRatio || 1, 1.75); w = box.clientWidth; h = box.clientHeight; for (const c of [cv, top]) { c.width = w * d; c.height = h * d } g.setTransform(d, 0, 0, d, 0, 0); gl.viewport(0, 0, cv.width, cv.height); still = ''; paint() }
  function paint() {
    const d = cv.width / (w || 1), dark = isDark(), now = `${dark}`
    // The land itself does not move; it is drawn again only when the pointer stirs it.
    if (k > .01 || still !== now) { gl.uniform2f(U.R, cv.width, cv.height); gl.uniform2f(U.M, ...m); gl.uniform3f(U.V, sx, sy, sr); gl.uniform1f(U.T, t); gl.uniform1f(U.D, dark ? 1 : 0); gl.uniform1f(U.S, Math.max(4.4, Math.min(6.4, h / 150)) * d); gl.uniform1f(U.K, k); gl.uniform1f(U.Q, shift); gl.drawArrays(gl.TRIANGLES, 0, 3); still = k > .01 ? '' : now }
    g.clearRect(0, 0, w, h)
    const s = Math.max(9, Math.min(13.5, w / 104)), span = w + 26 * s, gap = span / many
    for (let i = 0; i < many; i++) {
      const way = t * 3.1, x = (way * s + i * gap + (i * 37 % 11) * s * .6) % span - 13 * s, at = z => wave(z / h, row) * h, y = at(x), a = Math.atan2(at(x + 3 * s) - at(x - 2 * s), 5 * s), c = Math.cos(a), sn = Math.sin(a)
      const pts = side(way, i, u => (at(x + u * s * c) - y - u * s * sn) / s), hue = tint(names[i % names.length]), rgb = dark ? `color-mix(in srgb,${hue} 62%,#fff)` : hue
      const put = (r, l) => { g.beginPath(); for (let j = 0; j < pts.length; j += 3) if (l == null || (pts[j + 2] < .6) === l) { const px = pts[j] * s, py = pts[j + 1] * s, X = x + px * c - py * sn, Y = h - (y + px * sn + py * c); g.moveTo(X + r, Y); g.arc(X, Y, r, 0, 7) } g.fill() }
      g.globalAlpha = 1; g.fillStyle = dark ? '#141416' : '#f1f1f1'; put(s * .21)
      g.fillStyle = rgb; put(s * .1, false); g.globalAlpha = .5; put(s * .088, true)
    }
    g.globalAlpha = 1
  }
  const tick = n => { raf = 0; if (!on) return; const dt = Math.min(.05, (n - (last || n)) / 1000); last = n; t += dt; k += (want - k) * Math.min(1, dt * 5); paint(); raf = requestAnimationFrame(tick) }
  box.addEventListener('pointermove', e => { const r = box.getBoundingClientRect(); m = [(e.clientX - r.left) / r.height, 1 - (e.clientY - r.top) / r.height]; want = e.target.closest('.win') ? 0 : 1 })
  box.addEventListener('pointerleave', () => { want = 0 })
  new ResizeObserver(size).observe(box); new MutationObserver(paint).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] }); matchMedia('(prefers-color-scheme:dark)').addEventListener('change', paint)
  if (!calm.matches) new IntersectionObserver(([e]) => { on = e.isIntersecting; last = 0; if (on && !raf) raf = requestAnimationFrame(tick) }).observe(box)
}
