// The boat and the beach: real models, built plank by plank (boat.bin) and lit by the moon and by the lantern at the mast.
// The boat is drawn three times: once from the moon, for its shadows; once upside down, for its picture in the water; and once as it is.
import { COMMON, QUAD } from './night.js?v=3bc7e0555a'
const COAST = `
float coast(vec2 p){return p.y-25.2-1.1*sin(p.x*.21+.5)-.42*sin(p.x*.57+1.);}
float land(vec2 p){float s=coast(p);return s*.085+.30*smoothstep(3.,10.,s)*n2(p*.33)+(n2(p*1.1)-.5)*.07*smoothstep(.2,2.5,s)+(n2(p*3.7+5.)-.5)*.022*smoothstep(.6,2.5,s);}`
const VIEW = `
uniform vec3 E,U,V,Z;uniform vec2 S;uniform float F,mir;
vec4 seen(vec3 w){vec3 r=vec3(w.x,w.y*mir,w.z)-E;float z=dot(r,Z);return vec4(dot(r,U)/F*S.y/S.x,dot(r,V)/F,(z*60.06-6.006)/59.94,z);}`
const THING = `#version 300 es
precision highp float;layout(location=0)in vec3 p;layout(location=1)in vec2 a;layout(location=2)in vec3 n;layout(location=3)in float m;layout(location=4)in vec2 u;
uniform vec3 off,put,K;uniform float T,sun;uniform vec3 L;out vec3 w,l,N;out vec2 uv,ao;flat out float kind,seed;${VIEW}
void main(){l=p/4000.+off;kind=floor(m/32.);seed=m-kind*32.;uv=u/1000.;ao=a;N=n;w=l;if(put.y>9.){vec3 q=l;if(kind==2.)q+=vec3(1.,0.,.5)*uv.x*uv.x*(.035*sin(T*1.1+l.x*2.+l.z)+.02*sin(T*2.3+l.x*9.));w=q+vec3(put.x,0.,put.z);}else{float c=cos(K.y),s=sin(K.y);w=vec3(c*l.x-s*l.y,s*l.x+c*l.y+K.x,l.z)+put;N=vec3(c*n.x-s*n.y,s*n.x+c*n.y,n.z);}
if(sun>.5){vec3 x=normalize(cross(L,vec3(0,1,0))),y=cross(x,L),q=l-vec3(0,3.1,3.5);gl_Position=vec4(dot(q,x)/4.7,dot(q,y)/4.7,-dot(q,L)/6.,1.);}else gl_Position=seen(w);}`
const LIT = `
uniform vec3 L;uniform vec3 put;uniform float mir;
float ggx(float nh,float r){float a=r*r;a*=a;float d=nh*nh*(a-1.)+1.;return a/(3.1416*d*d);}
// One point of a surface under the night sky, the moon and the lantern.
vec3 shade(vec3 w,vec3 n,vec3 d,vec3 alb,float rough2,float f0,float open,float moonlit,float lamp){
  vec3 m=normalize(M.xyz+vec3(0,.42,0)),h=normalize(m-d);float nl=max(dot(n,m),0.),nv=clamp(dot(n,-d),.02,1.),fr=f0+(1.-f0)*pow(1.-nv,5.)*(1.-rough2*.75);
  vec3 c=alb*mix(vec3(.0045,.0100,.0210),vec3(.0230,.0500,.1060),n.y*.5+.5)*open*(.35+.65*open);
  vec3 ml=vec3(.300,.420,.600)*mk*moonlit*nl;c+=alb*ml+ml*ggx(max(dot(n,h),0.),rough2)*fr*.55;
  vec3 r=reflect(d,n);c+=sky(normalize(vec3(r.x,abs(r.y)+.02,r.z)))*fr*open*open*(1.-rough2*.7);
  vec3 q=P[8].xyz-w;float q2=dot(q,q);q/=sqrt(max(q2,1e-6));vec3 warm=C[8].rgb*C[8].w*vec3(1.,.66,.36)*.42/(.06+q2);h=normalize(q-d);
  c+=lamp*warm*(alb*max(dot(n,q)*.92+.08,0.)+ggx(max(dot(n,h),0.),rough2)*fr*.35*max(dot(n,q),0.))+alb*C[8].rgb*C[8].w*vec3(1.,.62,.32)*.030*open/(.7+q2);return clamp(c,0.,40.);}`
const WOOD = COMMON + LIT + `
uniform sampler2D G,A;uniform highp sampler2DShadow D;in vec3 w,l,N;in vec2 uv,ao;flat in float kind,seed;
float shadow(vec3 n){vec3 x=normalize(cross(L,vec3(0,1,0))),y=cross(x,L),q=l+n*.018-vec3(0,3.1,3.5);vec3 s=vec3(dot(q,x)/4.7,dot(q,y)/4.7,-dot(q,L)/6.)*.5+.5;s.z-=.0012;float a=h21(gl_FragCoord.xy)*6.28,k=0.;for(int i=0;i<6;i++){float g=a+float(i)*2.4;k+=texture(D,vec3(s.xy+vec2(cos(g),sin(g))*(.0006+.00028*float(i)),s.z));}return k/6.;}
// The normal, tilted by a height h and its two neighbours on the screen.
vec3 tilt(vec3 n,float h,float hx,float hy){vec3 a=dFdx(w),b=dFdy(w),r1=cross(b,n),r2=cross(n,a);float D=dot(a,r1);vec3 r=abs(D)*n-sign(D)*((hx-h)*r1+(hy-h)*r2);float m=dot(r,r);return m>1e-24?r/sqrt(m):n;}
void main(){vec3 d=normalize(vec3(w.x,w.y*mir,w.z)-E);d.y*=mir;vec3 n=normalize(N);if(!gl_FrontFacing&&mir>0.)n=n;
  float al=1.,ro=.7,f0=.04;vec3 alb=vec3(.3);float open=ao.x,lamp=ao.y;
  if(kind==6.){float nv=max(dot(n,-d),0.);o=vec4(C[8].rgb*min(C[8].w,1.)*(1.02-.24*nv),1.);return;}
  vec2 t=uv*vec2(.80,3.1)+vec2(seed*.137,seed*.291),tx=dFdx(t),ty=dFdy(t);vec3 g=texture(G,t).rgb;float fine=1.-smoothstep(.002,.02,length(fwidth(t)));
  float hv=kind<2.5?.0034:0.,gx=texture(G,t+tx).g,gy=texture(G,t+ty).g,tone=.5+(kind==2.?.95:1.20)*(g.r-.52),board=.80+.42*h21(vec2(seed,3.7)),wl=.010*sin(w.x*3.1+T*1.3)+.008*sin(w.z*2.3-T*1.1);
  float dirt=n2(l.xz*2.1+l.y*3.)*.6+n2(l.zy*6.3+l.x*2.)*.4;
  if(kind==0.){float run=n2(vec2(l.z*13.,l.y*.9))*.6+n2(vec2(l.z*41.,l.y*1.7))*.4,worn=g.b+.10*(1.-open)+.10*smoothstep(.55,.9,dirt)+.07*smoothstep(.30,.10,l.y);float chip=smoothstep(.700,.716,worn),low=smoothstep(.085,.075,l.y+.01*n2(vec2(l.z*9.,1.)));
    alb=mix(vec3(.036,.066,.096),vec3(.085,.030,.022),low)*(.80+.35*g.r)*(.82+.36*dirt);alb=mix(alb,alb*1.5+vec3(.012,.014,.013),smoothstep(.56,.9,run)*.5);alb=mix(alb,vec3(.20,.165,.125)*tone,chip);alb=mix(alb,vec3(.14,.15,.14),smoothstep(.05,.0,abs(l.y-.13-.02*n2(vec2(l.z*5.,2.))))*.35*run);ro=mix(.42+.25*dirt,.85,chip);hv=mix(.0011,.0040,chip);g.g-=chip*.35;}
  else if(kind==1.){float bare=smoothstep(.60,.72,g.b+.16*dirt-.06);alb=mix(vec3(.265,.118,.046)*tone*board,vec3(.235,.185,.135)*tone*board,bare*.85);ro=mix(.34,.80,bare);hv=mix(.0016,.0036,bare);}
  else if(kind==2.){float damp=smoothstep(.52,.74,dirt+.12*(1.-open));alb=mix(vec3(.290,.232,.168),vec3(.245,.155,.090),h21(vec2(seed,1.1))*.7)*tone*board*(.84+.3*dirt);alb*=mix(1.,.50,damp);ro=mix(.82,.36,damp);}
  else if(kind==3.){float q=uv.x*82.+uv.y*3.,f=abs(fract(q)-.5)*2.,k=1.-smoothstep(.15,.7,fwidth(q)),hi=sqrt(max(1.-f*f,0.));alb=vec3(.36,.285,.185)*mix(.78,.38+.70*hi,k)*(.82+.3*dirt);open*=mix(1.,.5+.5*hi,k);ro=.95;}
  else if(kind==4.){float fold=n2(uv*vec2(5.,60.)),weave=.96+.04*sin(uv.x*1900.)*fine;alb=vec3(.50,.465,.395)*(.80+.25*fold)*(.80+.35*dirt)*weave;ro=.95;f0=.02;}
  else if(kind==5.){alb=vec3(.130,.092,.040)*(.6+.6*dirt);ro=.34+.3*dirt;f0=.45;}
  else{alb=mix(vec3(.030,.028,.028),vec3(.10,.045,.022),smoothstep(.5,.8,dirt));ro=.62;f0=.20;}
  if(hv>0.){n=tilt(n,g.g*hv,gx*hv-(kind==0.?0.:0.),gy*hv);}
  alb*=mix(.45,1.,smoothstep(.0,.55,open));
  if(kind<2.){float wet=1.-smoothstep(.02,.14,w.y-wl+.05*dirt);alb*=mix(1.,.42,wet);ro=mix(ro,.22,wet);}
  // under water is whatever one looks at through the water outside the hull; the boards inside lie lower than the sea and are dry
  bool sunk=kind==0.;if(!sunk&&w.y<wl+.02&&mir>0.&&E.y>wl){vec2 e=mix(E.xz,w.xz,clamp((E.y-wl)/max(E.y-w.y,1e-4),0.,1.))-vec2(0.,10.2);float half0=1.02*(1.-pow(1.-clamp(e.y/3.6,0.,1.),2.2))*(1.-.35*smoothstep(3.8,7.,e.y));sunk=e.y>6.90||e.y<.55||abs(e.x)>half0+.02;}
  if(sunk)al=max(smoothstep(-.012,.014,w.y-wl),.16*exp(min(w.y,0.)*7.));
  vec3 c=shade(w,n,d,alb,ro,f0,open,shadow(normalize(N)),lamp);
  if(kind==4.){vec3 m=normalize(M.xyz+vec3(0,.42,0)),q=P[8].xyz-w;c+=alb*alb*(vec3(.10,.14,.20)*mk*max(dot(-n,m),0.)*.35);}
  // what is under water outside the boat shows the sea that lies over it
  c*=X;o=mir<0.?vec4(c,al):vec4(mix(texelFetch(A,ivec2(gl_FragCoord.xy),0).rgb,c,al),1.);}`
const ROCKS = [[2.35, 26.7, .95], [3.35, 27.15, .42], [2.9, 28, .34], [3.72, 26.55, .25], [1, 27.6, 1], [10.6, 26.75, .76], [11.35, 27.5, 1.02], [9.85, 27.35, .27]]
const SHORE = COMMON + LIT + COAST + `
in vec3 w,l,N;in vec2 uv,ao;flat in float kind,seed;uniform sampler2D G;
float crag(vec3 p){vec3 q=p*vec3(1.,1.25,1.)+.10*n2(p.xz*6.);float a=0.,k=1.;for(int i=0;i<4;i++){a+=k*(abs(n2(q.xy*5.+q.z*2.1)-.5)+abs(n2(q.zy*6.1+q.x*1.7+7.)-.5)+.6*n2(q.xz*9.));k*=.48;q*=2.37;}return a;}
vec3 tilt(vec3 n,float h,float hx,float hy){vec3 a=dFdx(w),b=dFdy(w),r1=cross(b,n),r2=cross(n,a);float D=dot(a,r1);vec3 r=abs(D)*n-sign(D)*((hx-h)*r1+(hy-h)*r2);float m=dot(r,r);return m>1e-24?r/sqrt(m):n;}
void main(){vec3 d=normalize(w-E),n=normalize(N),alb;float ro=.85,t=length(w-E);if(kind==2.&&dot(n,d)>0.)n=-n;
  float sea=1.-smoothstep(.06,.26,w.y+.08*n2(w.xz*5.)),sh=1.;
  if(kind==0.){vec3 q=w*3.;float a=n2(q.xy*1.7+q.z)+.5*n2(q.zy*4.1+q.x)+.25*n2(q.xz*11.)+.12*n2(q.xy*29.);float h=crag(w),hx=crag(w+dFdx(w)),hy=crag(w+dFdy(w));n=tilt(n,h*.050,hx*.050,hy*.050);alb=vec3(.215,.205,.195)*(.22+.55*a)*mix(.45,1.25,smoothstep(.45,1.25,h));alb=mix(alb,vec3(.30,.30,.27),smoothstep(.62,.80,n2(q.xy*2.3+q.z*1.3)*.6+n2(q.zy*7.)*.4)*.55*(1.-sea));alb=mix(alb,vec3(.060,.075,.045),smoothstep(.55,.85,n2(w.xz*5.+w.y*3.))*smoothstep(.1,.6,n.y)*.5);alb*=mix(1.,.38,sea);ro=mix(.88,.25,sea);}
  else if(kind==1.){vec3 g=texture(G,uv*vec2(.8,2.4)).rgb;alb=vec3(.33,.295,.245)*(.35+1.1*(g.r-.1));alb*=mix(.35,1.,smoothstep(.15,.5,g.g));}
  else{alb=mix(vec3(.060,.075,.032),vec3(.235,.205,.105),uv.x*.8+.2*seed/32.);sh=.35+.65*uv.x;}
  vec3 c=shade(w,n,d,alb,ro,.04,ao.x*sh,mix(1.,ao.x,.75)*sh,0.);if(kind==2.)c+=alb*vec3(.30,.42,.60)*mk*max(dot(-n,normalize(M.xyz+vec3(0,.42,0))),0.)*.55*sh;
  o=vec4(c*X,kind==0.?smoothstep(-.01,.02,w.y-.012*sin(T*.9+w.x*3.)):1.);}`
const SANDV = `#version 300 es
precision highp float;out vec3 w;${VIEW}
float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}${COAST}
void main(){int q=gl_VertexID/6,k=gl_VertexID%6;vec2 c=vec2(q%210,q/210)+vec2(k==1||k==2||k==4?1:0,k==2||k==4||k==5?1:0);vec2 p=vec2(-12.+c.x/210.*38.,22.8+c.y/130.*22.4);w=vec3(p.x,land(p),p.y);gl_Position=seen(w);}`
const SAND = COMMON + LIT + COAST + `
in vec3 w;const vec3 RK[8]=vec3[8](${ROCKS.map(r => `vec3(${r.map(v => v.toFixed(2))})`)});
// Somebody has walked down to the water: a left and a right foot in turn.
float foot(vec2 p){float k=floor(p.y/.37+.5),s=mod(k,2.)*2.-1.,x=p.x-(8.75+.42*sin(k*.115)+s*.105+.02*(h21(vec2(k,2.))-.5)),z=p.y-k*.37+x*.18*s;return length(vec2(x/(.050+.016*smoothstep(.02,-.08,z)),z/.132));}
float grain(vec2 p,float t){float a=(n2(p*4.3)-.5)*.034+(n2(p*9.+n2(p*3.)*2.)-.5)*.020+(n2(p*23.+3.)-.5)*.0085;if(t<9.)a+=(n2(p*71.)-.5)*.0034*(1.-t/9.);float f=foot(p);a+=-.026*smoothstep(1.05,.60,f)+.008*exp(-pow((f-1.22)*4.5,2.));return a;}
void main(){vec3 d=normalize(w-E);float t=length(w-E);vec2 p=w.xz;float e=.006+t*.0025,h=land(p);
  float s=coast(p),run=.030+.024*sin(T*.52+p.x*.24)+.014*sin(T*.83-p.x*.51)+.016*n2(vec2(p.x*1.3,T*.12)),high=.085+.030*n2(vec2(p.x*.8,3.))+.012*n2(vec2(p.x*3.1,8.));
  float film=1.-smoothstep(run-.010,run+.002,h),wet=max(1.-smoothstep(run,high+.03,h),film),dry=1.-wet,g=h21(floor(p*230.));
  float h0=h+grain(p,t)*dry,hx=land(p+vec2(e,0))+grain(p+vec2(e,0),t)*dry,hz=land(p+vec2(0,e))+grain(p+vec2(0,e),t)*dry;vec3 n=normalize(vec3(h0-hx,e,h0-hz));
  float fine=exp(-t*.22);vec3 alb=vec3(.445,.360,.255)*(.80+.28*n2(p*1.7)+.16*(n2(p*40.)-.5))*(1.+fine*.55*(g-.5));alb*=mix(1.,.36,wet);
  // what the last high water left: a thin, broken line of weed and shells
  float line=exp(-pow((h-high-.035)*62.,2.))*smoothstep(.50,.72,n2(p*vec2(5.,13.))*.6+n2(p*31.)*.4);alb=mix(alb,vec3(.055,.045,.030),line*.8);alb=mix(alb,vec3(.62,.58,.52),step(.9965,h21(floor(p*46.)+2.))*dry*.7);
  float open=1.-.45*smoothstep(1.,.5,foot(p))*dry,moonlit=1.;vec2 m=normalize(M.xz);for(int i=0;i<8;i++){vec2 q=p-RK[i].xy;float r=RK[i].z;open*=1.-.72*exp(-max(length(q)-r*.80,0.)/r*5.5);float a=-dot(q,m),b=dot(q,vec2(-m.y,m.x));moonlit*=1.-smoothstep(r*1.02,r*.70,abs(b)*(1.+.12*a/r))*smoothstep(-.2*r,.3*r,a)*smoothstep(1.9*r,1.0*r,a);}
  n=normalize(mix(n,vec3(0,1,0),film*.9));vec3 c=shade(w,n,d,alb,mix(.95,.16,wet),mix(.02,.05,wet),open,moonlit,0.);
  // the edge of each run of water: a fine, torn line of bubbles, and thinner ones it has left behind
  float torn=n2(p*vec2(7.,9.)+T*.07)*.55+n2(p*vec2(23.,27.)-T*.05)*.45,edge=exp(-pow((h-run)*150.,2.))*(.35+.9*torn)+exp(-pow((h-run+.014+.010*torn)*110.,2.))*smoothstep(.45,.75,torn)*.6+film*smoothstep(.66,.86,torn)*.25;
  c+=vec3(.30,.38,.48)*edge*(.25+.75*mk)*.62;o=vec4(c*X,smoothstep(.004,.040,h));}`
const COPY = `#version 300 es
precision highp float;uniform sampler2D A;out vec4 o;void main(){o=vec4(texelFetch(A,ivec2(gl_FragCoord.xy),0).rgb,1.);}`

export function boat(gl, make) {
  const par = gl.getExtension('KHR_parallel_shader_compile'), pr = { wood: make(THING, WOOD), shore: make(THING, SHORE), sand: make(SANDV, SAND), copy: make(QUAD, COPY), dark: make(THING, '#version 300 es\nprecision highp float;void main(){}') }, all = Object.values(pr)
  const at = (q, n) => q.u[n] === undefined ? q.u[n] = gl.getUniformLocation(q.p, n) : q.u[n], blank = gl.createVertexArray()
  let vao, part, grain, state = 0, W = 0, H = 0, multi, flip, sun, sunAt = ''
  const bind = (q, n, t, k) => { gl.activeTexture(gl.TEXTURE0 + k); gl.bindTexture(gl.TEXTURE_2D, t); gl.uniform1i(at(q, n), k) }
  async function load() {
    if (state || !globalThis.DecompressionStream) return; state = 1
    try {
      const pic = new Image(); pic.src = 'wood.webp?v=d2d24643b2'
      const [raw] = await Promise.all([fetch('boat.bin?v=46d91c0f7b').then(r => { if (!r.ok) throw Error(r.status); return new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer() }), pic.decode()])
      const [nv, outer, hull, ni] = new Uint32Array(raw, 0, 4), b = new Uint8Array(raw, 16); let k = 0
      // every column was written as steps from one point to the next, low bytes first
      const col = (n, bytes, out) => { let v = 0; const sh = 32 - bytes * 8; for (let i = 0; i < n; i++) { let x = 0; for (let j = 0; j < bytes; j++) x |= b[k + j * n + i] << (8 * j); v = (v + x) << sh >> sh; out(i, v) } k += n * bytes }
      const v = new DataView(new ArrayBuffer(nv * 16)); for (const o of [0, 2, 4]) col(nv, 2, (i, x) => v.setInt16(i * 16 + o, x, true)); for (const o of [12, 14]) col(nv, 2, (i, x) => v.setInt16(i * 16 + o, x, true)); for (const o of [6, 7, 8, 9, 10, 11]) col(nv, 1, (i, x) => v.setInt8(i * 16 + o, x))
      const idx = new Uint32Array(ni); col(ni, 4, (i, x) => { idx[i] = x })
      vao = gl.createVertexArray(); gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, v, gl.STATIC_DRAW); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, idx, gl.STATIC_DRAW)
      for (const [i, n, type, norm, off] of [[0, 3, gl.SHORT, false, 0], [1, 2, gl.UNSIGNED_BYTE, true, 6], [2, 3, gl.BYTE, true, 8], [3, 1, gl.UNSIGNED_BYTE, false, 11], [4, 2, gl.SHORT, false, 12]]) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, type, norm, 16, off) }
      gl.bindVertexArray(null); part = { outer, hull, all: ni }
      grain = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, grain); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, pic); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); const an = gl.getExtension('EXT_texture_filter_anisotropic'); if (an) gl.texParameterf(gl.TEXTURE_2D, an.TEXTURE_MAX_ANISOTROPY_EXT, 8)
      const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, 2048, 2048); for (const [a, x] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE], [gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, a, x)
      const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, t, 0); sun = { t, f }; state = 2
    } catch (e) { console.error('The boat could not be loaded.', e); state = -1 }
  }
  const size = (w, h) => {
    W = w; H = h; if (multi) { gl.deleteFramebuffer(multi.f); multi.r.forEach(r => gl.deleteRenderbuffer(r)); gl.deleteFramebuffer(flip.f); gl.deleteTexture(flip.t); gl.deleteRenderbuffer(flip.r) }
    const n = Math.min(4, (gl.getInternalformatParameter(gl.RENDERBUFFER, gl.RGBA16F, gl.SAMPLES) || [0])[0] || 0), buf = (fmt, w, h, n, a) => { const r = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, r); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, n, fmt, w, h); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, a, gl.RENDERBUFFER, r); return r }
    const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); multi = { f, r: [buf(gl.RGBA16F, w, h, n, gl.COLOR_ATTACHMENT0), buf(gl.DEPTH_COMPONENT24, w, h, n, gl.DEPTH_ATTACHMENT)] }
    const a = Math.max(2, w >> 1), b = Math.max(2, h >> 1), g = gl.createFramebuffer(), t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA16F, a, b); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v)
    gl.bindFramebuffer(gl.FRAMEBUFFER, g); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); flip = { f: g, t, w: a, h: b, r: buf(gl.DEPTH_COMPONENT24, a, b, 0, gl.DEPTH_ATTACHMENT) }
  }
  const run = (from, to) => gl.drawElements(gl.TRIANGLES, to - from, gl.UNSIGNED_INT, from * 4)
  const light = s => { const m = s.moon, y = m[1] + .42, l = Math.hypot(m[0], y, m[2]); return [m[0] / l, y / l, m[2] / l] }
  const wood = (s, eyes, w, h, mir) => { const q = pr.wood; eyes(q, w, h); gl.uniform1f(at(q, 'mir'), mir); gl.uniform1f(at(q, 'sun'), 0); gl.uniform3f(at(q, 'off'), 0, 3, 3.5); gl.uniform3f(at(q, 'put'), 0, 0, 10.2); gl.uniform3f(at(q, 'L'), ...light(s)); bind(q, 'G', grain, 2); bind(q, 'D', sun.t, 3); gl.bindVertexArray(vao); gl.enable(gl.CULL_FACE); gl.cullFace(mir < 0 ? gl.FRONT : gl.BACK); run(0, part.outer); run(part.outer, part.hull); gl.disable(gl.CULL_FACE) }
  const solid = on => { if (on) { gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.enable(gl.BLEND); gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA) } else { gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND) } }
  let fine = 0
  return {
    load, size, get picture() { return flip },
    ready() { if (state !== 2) return false; if (!fine) { if (par && !all.every(q => gl.getProgramParameter(q.p, par.COMPLETION_STATUS_KHR))) return false; fine = 1; for (const q of all) if (!gl.getProgramParameter(q.p, gl.LINK_STATUS)) { fine = -1; console.error(gl.getProgramInfoLog(q.p), ...gl.getAttachedShaders(q.p).map(s => gl.getShaderInfoLog(s))) } } return fine > 0 },
    /** The shadows, when the moon has moved, and the boat upside down. */
    mirror(s, eyes) {
      const l = light(s), key = l.map(v => v.toFixed(3)).join(); gl.bindVertexArray(vao)
      if (key !== sunAt) { sunAt = key; const q = pr.dark; gl.useProgram(q.p); gl.bindFramebuffer(gl.FRAMEBUFFER, sun.f); gl.drawBuffers([gl.NONE]); gl.viewport(0, 0, 2048, 2048); gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.clear(gl.DEPTH_BUFFER_BIT); gl.uniform1f(at(q, 'sun'), 1); gl.uniform3f(at(q, 'off'), 0, 3, 3.5); gl.uniform3f(at(q, 'put'), 0, 0, 0); gl.uniform3f(at(q, 'L'), ...l); run(0, part.hull) }
      gl.bindFramebuffer(gl.FRAMEBUFFER, flip.f); gl.viewport(0, 0, flip.w, flip.h); gl.useProgram(pr.wood.p); bind(pr.wood, 'A', grain, 0); solid(true); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); wood(s, eyes, flip.w, flip.h, -1); solid(false)
    },
    /** Everything that stands in front of the sea, laid over its picture `back` into `to`. */
    draw(s, eyes, back, to) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, multi.f); gl.viewport(0, 0, W, H); gl.disable(gl.BLEND); gl.disable(gl.DEPTH_TEST); gl.depthMask(true); gl.clear(gl.DEPTH_BUFFER_BIT); gl.bindVertexArray(blank); gl.useProgram(pr.copy.p); bind(pr.copy, 'A', back.t, 0); gl.drawArrays(gl.TRIANGLES, 0, 3)
      solid(true); gl.useProgram(pr.wood.p); bind(pr.wood, 'A', back.t, 0); wood(s, eyes, W, H, 1)
      if (s.eye[2] > 20) {
        let q = pr.sand; eyes(q, W, H); gl.uniform1f(at(q, 'mir'), 1); gl.bindVertexArray(blank); gl.drawArrays(gl.TRIANGLES, 0, 210 * 130 * 6)
        q = pr.shore; eyes(q, W, H); gl.uniform1f(at(q, 'mir'), 1); gl.uniform1f(at(q, 'sun'), 0); gl.uniform3f(at(q, 'off'), 0, 0, 0); gl.uniform3f(at(q, 'put'), 6, 10, 27); bind(q, 'G', grain, 2); gl.bindVertexArray(vao); run(part.hull, part.all)
      }
      solid(false); gl.bindFramebuffer(gl.READ_FRAMEBUFFER, multi.f); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, to.f); gl.blitFramebuffer(0, 0, W, H, 0, 0, W, H, gl.COLOR_BUFFER_BIT, gl.NEAREST)
    }
  }
}
