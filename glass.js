// One canvas under the whole page: a lattice of points that moves like water, and glass that really bends it.
// Glass is every element with data-glass (its own box) and a few free drops beside the first words. Points keep clear of every element with data-quiet.
// The canvas lies in the page, not in the window, and is moved in the same frame as it is drawn: glass and words never part while scrolling.
/** The dunes of the first front page: height, swing, width, shift of five ridges. The ants walk on the last, so it stands still; the others drift. */
export const ROWS = [[.80, .034, 1.2, .4], [.66, .050, .95, 2.1], [.50, .055, .8, 4.0], [.33, .060, .62, .9], [.150, .024, .55, 3.1]]
export const wave = (x, [b, a, f, p]) => { const u = x * f * 4 + p; return b + a * (Math.sin(u + .55 * Math.sin(u)) + .35 * Math.sin(u * 2.3 + p) + .1 * Math.sin(u * 5.1)) }
const OVER = 120, NG = 12, NQ = 10, NB = 6
const VERT = `attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}`
// The points stand on a slanting lattice, as on printed paper. How large each of them is, is worked out once per point
// into a small picture (FIELD); the page is then drawn from that, however often the glass looks at the same point.
const P = 6, TURN = .42, C = Math.cos(TURN), N = Math.sin(TURN)
const LAT = `const float P=${P.toFixed(1)};const mat2 IN=mat2(${C},${-N},${N},${C}),OUT=mat2(${C},${N},${-N},${C});uniform vec2 O,Z;\n`
const FIELD = `precision highp float;
${LAT}uniform vec2 S;uniform float D,T,Y,A;uniform vec3 M;uniform vec3 W;
uniform vec4 G[${NG}];uniform float R[${NG}];uniform vec4 Q[${NQ}];uniform vec3 B[${NB}];
uniform vec4 L[2];
float box(vec2 p,vec4 b,float r){vec2 q=abs(p-b.xy-b.zw*.5)-b.zw*.5+r;return length(max(q,0.))+min(max(q.x,q.y),0.)-r;}
float smin(float a,float b,float k){float h=max(k-abs(a-b),0.)/k;return min(a,b)-h*h*k*.25;}
// how large the point is that belongs here: two currents that push each other
float water(vec2 c){
  vec2 q=c*.0021;float t=T*.32;
  float still=1.;for(int i=0;i<2;i++)if(L[i].y>1.)still*=1.-smoothstep(L[i].x-60.,L[i].x+80.,c.y)*(1.-smoothstep(L[i].x+L[i].y-10.,L[i].x+L[i].y+130.,c.y));
  float a=sin(q.x*1.5+t+1.7*sin(q.y*1.25-t*.7));
  float b=sin(q.y*2.3-t*.8+1.5*sin(q.x*1.2+t*.55)+a*1.1);
  float f=sin((q.x+q.y)*3.1-t*1.3+b*1.4);
  float v=smoothstep(-.25,1.,b*.72+f*.34)*A*still;
  for(int i=0;i<${NB};i++){if(B[i].z<1.)break;float k=length(c-B[i].xy)/B[i].z;v=max(v,(.36+.16*sin(k*5.-t*3.+float(i)*2.))*smoothstep(1.75,.9,k));}
  vec2 m=c-M.xy;v+=M.z*.42*exp(-dot(m,m)/15000.);
  float r=length(c-W.xy)-W.z*430.;v+=step(.001,W.z)*.75*exp(-r*r/1500.)*exp(-W.z*2.1);
  for(int i=0;i<${NQ};i++){if(Q[i].z<1.)continue;v*=smoothstep(-4.,104.,box(c,Q[i],36.));}
  return clamp(v,0.,1.);}
vec4 row(int i){return ${ROWS.slice(0, 4).map((x, i) => `i==${i}?vec4(${x.map(v => v.toFixed(3)).join(',')})`).join(':')}:vec4(${ROWS[4].map(v => v.toFixed(3)).join(',')});}
float ridge(float x,vec4 r){float u=x*r.z*4.+r.w;return r.x+r.y*(sin(u+.55*sin(u))+.35*sin(u*2.3+r.w)+.1*sin(u*5.1));}
float dune(vec2 c){float v=0.;for(int j=0;j<2;j++){vec4 l=L[j];if(l.y<1.||c.y<l.x||c.y>l.x+l.y)continue;
  vec2 p=vec2(c.x,l.x+l.y-c.y)/l.y;float ink=0.;
  for(int i=0;i<5;i++){vec4 r=row(i);float k=float(i)/4.;r.w+=l.z+(1.-k)*T*.035;float h=ridge(p.x,r);
    if(p.y<h){float e=.004,sl=(ridge(p.x+e,r)-h)/e,below=h-p.y,lit=smoothstep(-.42,.36,sl);
      ink=.05+(.20+.34*k)*(1.-lit)+.34*exp(-below*15.)*(1.-lit)*(.5+k*.5);
      ink+=.075*sin((below*64.+p.x*8.+sin(p.x*6.+below*16.)*1.5)*(1.+k*.5)+T*.5)*(.35+k);
      if(i<4){vec4 n=row(i+1);n.w+=l.z+(.75-k)*T*.035;float up=p.y-ridge(p.x,n);ink*=i==3?.03+.97*smoothstep(.02,.17,up):.22+.78*smoothstep(0.,.15,up);}}}
  v=sqrt(clamp(ink,0.,.8))*1.06*smoothstep(0.,.11,p.y);}
  return v;}
void main(){vec2 c=OUT*((floor(gl_FragCoord.xy)+O+.5)*P);float v=water(c),q=1.,n=dune(c);if(n>v){v=n;q=.8;}gl_FragColor=vec4(v,q,0.,1.);}`
const FRAG = `precision highp float;
${LAT}uniform sampler2D F;
uniform vec2 S;uniform float D,T,Y,A;uniform vec3 M;uniform vec3 W;
uniform vec4 G[${NG}];uniform float R[${NG}];uniform vec4 Q[${NQ}];uniform vec3 B[${NB}];
uniform vec4 L[2];
float box(vec2 p,vec4 b,float r){vec2 q=abs(p-b.xy-b.zw*.5)-b.zw*.5+r;return length(max(q,0.))+min(max(q.x,q.y),0.)-r;}
float smin(float a,float b,float k){float h=max(k-abs(a-b),0.)/k;return min(a,b)-h*h*k*.25;}
float drops(vec2 p){float d=1e4;for(int i=0;i<${NB};i++){if(B[i].z<1.)break;d=smin(d,length(p-B[i].xy)-B[i].z,70.);}return d;}
float panes(vec2 p){float d=1e4;for(int i=0;i<${NG};i++){if(G[i].z<1.)break;d=min(d,box(p,G[i],R[i]));}return d;}
float dot1(vec2 p){vec2 g=IN*p/P,c=floor(g);vec4 f=texture2D(F,(c-O+.5)/Z);float v=f.r;return smoothstep(.75/D,-.75/D,length(g-c-.5)*P-v*P*.52)*step(.05,v)*mix(.34,.84,v)*f.g;}
void main(){
  vec2 p=vec2(gl_FragCoord.x,S.y*D-gl_FragCoord.y)/D;p.y+=Y;
  float dd=drops(p),dp=panes(p),d=min(dd,dp);
  vec3 ground=vec3(.9686,.9647,.9529),ink=vec3(.165,.16,.152);
  vec3 col=ground;
  if(dp<-90.&&dd>0.){gl_FragColor=vec4(1.,.998,.992,1.);return;}
  if(d>0.)col=mix(col,ink,dot1(p));
  else{
    // Flat glass: a clear sheet that bends only at its rim. No bulge, no shadow, one fine line round it.
    bool pane=dp<dd;vec2 e=vec2(1.2,0.);
    vec2 n=pane?vec2(panes(p+e.xy)-panes(p-e.xy),panes(p+e.yx)-panes(p-e.yx)):vec2(drops(p+e.xy)-drops(p-e.xy),drops(p+e.yx)-drops(p-e.yx));
    n/=max(length(n),1e-4);
    float deep=-d,rim=pane?20.:S.x<760.?20.:36.,k=pow(clamp(1.-deep/rim,0.,1.),2.);
    vec2 o=n*k*rim*.92;
    float r=dot1(p-o*1.03),g=dot1(p-o),b=dot1(p-o*.97);
    float milk=pane?mix(.70,.07,smoothstep(0.,22.,deep)):.80;
    col=mix(mix(ground,vec3(1.,.998,.992),pane?.80:.55),ink,vec3(r,g,b)*milk);
    float up=dot(n,normalize(vec2(-.6,-.8)));
    col=mix(col,vec3(1.),smoothstep(3.6,1.2,deep)*.8);
    col=mix(col,vec3(.70,.64,.57),smoothstep(1.25,.45,deep)*(.62-.22*up));
  }
  gl_FragColor=vec4(col,1.);}`

export function glass(canvas, amount) {
  const gl = canvas.getContext('webgl', { antialias: false, alpha: false, powerPreference: 'high-performance' })
  if (!gl) return false
  const make = (k, s) => { const x = gl.createShader(k); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(x)); return x }
  const vs = make(gl.VERTEX_SHADER, VERT), program = f => {
    const pr = gl.createProgram(); gl.attachShader(pr, vs); gl.attachShader(pr, make(gl.FRAGMENT_SHADER, f)); gl.bindAttribLocation(pr, 0, 'a'); gl.linkProgram(pr)
    return { pr, u: Object.fromEntries([...'SDTYAMWOZF'].map(n => [n, gl.getUniformLocation(pr, n)]).concat([...'GRQBL'].map(n => [n, gl.getUniformLocation(pr, n + '[0]')]))) }
  }
  const one = program(FIELD), two = program(FRAG), tex = gl.createTexture(), fb = gl.createFramebuffer()
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0)
  gl.bindTexture(gl.TEXTURE_2D, tex); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.NEAREST], [gl.TEXTURE_MAG_FILTER, gl.NEAREST], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v)
  const calm = matchMedia('(prefers-reduced-motion:reduce)').matches
  const G = new Float32Array(NG * 4), R = new Float32Array(NG), Q = new Float32Array(NQ * 4), B = new Float32Array(NB * 3), L = new Float32Array(8)
  let most = Math.min(devicePixelRatio || 1, 1.75), scale = most, drawn = 0, low = 0, w = 0, h = 0, nu = 0, nv = 0, slow = 0, last = 0, start = 0, lift = 0, amp = 0
  const mouse = { x: -999, y: -999, tx: -999, ty: -999, on: 0 }, wave = { x: 0, y: 0, t: 0 }
  addEventListener('pointermove', e => { if (e.pointerType === 'touch') return; if (mouse.tx < -900) { mouse.x = e.pageX; mouse.y = e.pageY } mouse.tx = e.pageX; mouse.ty = e.pageY; mouse.cy = e.clientY; mouse.on = 1 }, { passive: true })
  document.addEventListener('pointerleave', () => { mouse.on = 0 })
  addEventListener('pointerdown', e => { wave.x = e.pageX; wave.y = e.pageY; wave.t = .001 }, { passive: true })
  const size = () => { w = document.documentElement.clientWidth; h = innerHeight + OVER * 2; scale = Math.min(most, Math.max(1, Math.sqrt(3.6e6 / (w * h)))); canvas.width = Math.round(w * scale); canvas.height = Math.round(h * scale); canvas.style.width = w + 'px'; canvas.style.height = h + 'px'; nu = Math.ceil((w * C + h * N) / P) + 24; nv = Math.ceil((w * N + h * C) / P) + 24; gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, nu, nv, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0) }
  size(); addEventListener('resize', size)
  const boxes = (sel, out, n, pad) => {
    out.fill(0); let i = 0
    for (const e of document.querySelectorAll(sel)) {
      const r = e.getBoundingClientRect(); if (!r.width || r.bottom < -OVER || r.top > innerHeight + OVER) continue
      out.set([r.left + scrollX - pad, r.top + scrollY - pad, r.width + pad * 2, r.height + pad * 2], i * 4)
      if (out === G) R[i] = Math.min(r.height / 2, parseFloat(getComputedStyle(e).borderTopLeftRadius) || 0)
      if (++i === n) break
    }
  }
  /** Drops float at the end of the first line, and beside the second one on a phone. */
  const drops = t => {
    B.fill(0); const e = document.querySelector('.hero h1'), r = e?.getBoundingClientRect(); if (!r || r.bottom < -OVER - 300 || innerWidth <= 1100) return
    const put = (i, x, y, r) => B.set([x, y, r], i * 3), s = Math.sin, c = Math.cos, top = r.top + scrollY, h = r.height
    if (w <= 760) { put(0, r.right - h * .28 + 4 * s(t * .3), top + h * .79 + 4 * c(t * .23), h * .22); return }
    const x = r.right - h * .56
    put(0, x + h * .05 * s(t * .31), top + h * .5 + h * .06 * c(t * .23), h * .42); put(1, x + h * (.78 + .1 * s(t * .21 + 1)), top + h * (.02 + .1 * s(t * .27)), h * .24); put(2, x + h * (.8 + .12 * c(t * .26)), top + h * (.86 + .1 * s(t * .19 + 2)), h * .15)
  }
  function draw(now) {
    requestAnimationFrame(draw)
    if (document.hidden || document.documentElement.matches('.opening:not(.opened)')) return
    // It lies in the page and goes along by itself, so it is drawn anew only every other time, or when the page has run far ahead of it.
    if (now - drawn < 30 && Math.abs(scrollY - low) < 70) return
    drawn = now; low = scrollY
    start ||= now; const gap = Math.min(60, now - last); last = now
    const t = calm ? 8 : (now - start) / 1000 + 8, y = Math.min(scrollY - OVER, document.body.offsetHeight - h)
    // a computer that can't keep up gets fewer pixels, once or twice, never fewer ideas
    if (now - start > 1500 && gap > 46) { if (++slow > 25 && most > 1) { most = Math.max(1, scale * .8); slow = 0; size() } } else slow = Math.max(0, slow - .5)
    if (mouse.on) mouse.ty = mouse.cy + scrollY
    mouse.x += (mouse.tx - mouse.x) * .17; mouse.y += (mouse.ty - mouse.y) * .17; lift += ((mouse.on && !calm ? 1 : 0) - lift) * .12
    if (wave.t) { wave.t += gap / 1000; if (wave.t > 2.6) wave.t = 0 }
    amp += (amount() - amp) * (calm ? 1 : .09)
    boxes('[data-glass]', G, NG, 0); boxes('[data-quiet]', Q, NQ, 4); drops(t); L.fill(0); document.querySelectorAll('.land').forEach((e, i) => { const r = e.getBoundingClientRect(); if (r.bottom > -OVER && r.top < innerHeight + OVER) L.set([r.top + scrollY, r.height, +e.dataset.land, 1], i * 4) })
    canvas.style.transform = `translate3d(0,${y}px,0)`
    // IN turns the page into the lattice: u = C x + N y, v = -N x + C y
    const ou = Math.floor(y * N / P) - 12, ov = Math.floor((-w * N + y * C) / P) - 12
    for (const { pr, u } of [one, two]) {
      gl.useProgram(pr); gl.bindFramebuffer(gl.FRAMEBUFFER, pr === one.pr ? fb : null); gl.viewport(0, 0, ...pr === one.pr ? [nu, nv] : [canvas.width, canvas.height])
      gl.uniform2f(u.O, ou, ov); gl.uniform2f(u.Z, nu, nv); gl.uniform2f(u.S, w, h); gl.uniform1f(u.D, canvas.width / w); gl.uniform1f(u.T, t); gl.uniform1f(u.Y, y); gl.uniform1f(u.A, amp)
      gl.uniform3f(u.M, mouse.x, mouse.y, lift); gl.uniform3f(u.W, wave.x, wave.y, calm ? 0 : wave.t)
      gl.uniform4fv(u.G, G); gl.uniform1fv(u.R, R); gl.uniform4fv(u.Q, Q); gl.uniform3fv(u.B, B); gl.uniform4fv(u.L, L)
      gl.drawArrays(gl.TRIANGLES, 0, 3)
    }
  }
  requestAnimationFrame(draw)
  globalThis.glassInfo = () => { const px = new Uint8Array(4), t0 = performance.now(); for (let i = 0; i < 20; i++) { for (const { pr } of [one, two]) { gl.useProgram(pr); gl.bindFramebuffer(gl.FRAMEBUFFER, pr === one.pr ? fb : null); gl.viewport(0, 0, ...pr === one.pr ? [nu, nv] : [canvas.width, canvas.height]); gl.drawArrays(gl.TRIANGLES, 0, 3) } gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px) } return { ms: +((performance.now() - t0) / 20).toFixed(1), scale, dpr: devicePixelRatio, px: canvas.width + 'x' + canvas.height, nu, nv, err: gl.getError() } }
  return true
}
