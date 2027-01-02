// A calm, open sea by moonlight, with the eight points of the mark hanging over it as lamps, a wooden boat on it and a beach behind. Sky and water are worked out for every pixel; the boat and the beach are models (boat.js).
// What the lamps do and where the eye stands comes from outside (voyage.js): this file only draws.
import { boat } from './boat.js?v=335ba08cfb'
import { COMMON, QUAD } from './night.js?v=3bc7e0555a'
// The steepness of the water on a tile that repeats. Its smaller copies also keep how uneven it is, so that far water spreads a light instead of flickering.
const WAVES = `#version 300 es
precision highp float;out vec4 o;
float h(float n){return fract(sin(n*91.345)*47453.5453);}
void main(){vec2 u=gl_FragCoord.xy/512.;vec2 s=vec2(0);
for(int i=0;i<72;i++){float f=float(i),m=2.+46.*pow(h(f+.3),1.7),a=(h(f+7.1)-.5)*4.4+.5;vec2 k=floor(vec2(cos(a),sin(a))*m+.5);if(dot(k,k)<1.)k=vec2(1,2);
float q=dot(u,k)*6.28318+h(f+3.7)*6.28318;s+=k/length(k)*cos(q)*pow(length(k),-.35);}
s*=.17;o=vec4(s,s*s);}`
const SCENE = COMMON + `
// Fine stars: one at most in every cell, few of them bright, and the bright ones with a faint cross.
vec3 stars(vec3 d,float px){vec3 c=vec3(0);vec2 a=vec2(atan(d.x,-d.z),asin(d.y));
  for(int l=0;l<3;l++){float n=l==0?16.:l==1?38.:78.;vec2 g=a*n,i=floor(g),f=fract(g);float h=h21(i+float(l)*17.3);if(h<(l==0?.42:.30))continue;
    vec2 q=(f-.5-(vec2(h21(i+3.1),h21(i+9.7))-.5)*.72)/n/px;float k=pow(h21(i+5.5),l==0?2.:4.),b=(l==0?.55+1.9*k:.16+.75*k)*(.72+.28*sin(T*(.5+2.*h)+h*70.)),r=l==0?.75+.75*k:.62;
    b*=exp(-dot(q,q)/(r*r)*.9);if(l==0)b+=k*k*.55*(exp(-abs(q.x)*3.2)*exp(-abs(q.y)*.42)+exp(-abs(q.y)*3.2)*exp(-abs(q.x)*.42));
    c+=b*mix(vec3(.72,.86,1.),vec3(1.,.95,.86),h21(i+1.9));}
  return c*smoothstep(.015,.16,d.y);}
// The moon: one even, pale light with a soft edge, seen through thin haze. Measured on the picture, so that it stays round anywhere on it.
vec3 moon(vec3 d,float px,inout float cov){if(dot(d,M.xyz)<.8)return vec3(0);float r=length(vec2(dot(d,U),dot(d,V))/dot(d,Z)-vec2(dot(M.xyz,U),dot(M.xyz,V))/dot(M.xyz,Z))/M.w;
  cov=1.-smoothstep(.945-px/M.w,1.045+px/M.w,r);cov*=step(.0001,mk);float nv=sqrt(max(1.-r*r,0.)),rim=pow(max(1.-nv,0.),1.35);return mix(vec3(.690,.760,.800)*(1.-.07*r*r),C[0].rgb*(.72+.40*rim)+vec3(1.,.98,.96)*(.05+.20*rim*rim),orb);}
vec3 aboard(vec3 p){p-=vec3(0,K.x,10.2);float c=cos(K.y),s=sin(K.y);p.xy=mat2(c,s,-s,c)*p.xy;return p;}
float coast(vec2 p){return p.y-25.2-1.1*sin(p.x*.21+.5)-.42*sin(p.x*.57+1.);}
// Foam on shallow water: fine cells of bubbles, torn and drawn out along the beach.
float lace(vec2 p){p.x*=.62;p+=.30*vec2(n2(p*1.9+T*.05),n2(p*2.3-T*.04+9.))+.07*vec2(n2(p*9.),n2(p*9.+4.));float a=1.-abs(n2(p*3.7)*2.-1.),b=1.-abs(n2(p*9.1+3.)*2.-1.),c=n2(p*27.+T*.2);return pow(clamp(a*.55+b*.35+c*.22-.28,0.,1.),2.2)*1.9*smoothstep(.25,.75,n2(p*.8+T*.03));}
// The long swell: six waves, most of them coming towards the eye. Gives their steepness and their height.
const vec4 SW[6]=vec4[6](vec4(-0.01815,0.61973,0.74803,0.08170),vec4(0.21787,0.91687,0.92223,0.04902),vec4(1.02749,0.99809,1.13701,0.02941),vec4(-0.63991,2.08116,1.40180,0.01765),vec4(2.26730,2.41087,1.72825,0.01059),vec4(1.48637,4.80588,2.13073,0.00635));
vec3 swell(vec2 p){vec3 r=vec3(0);float n=.65+.7*n2(p*.13-T*.02),m=.65+.7*n2(p*.21+7.+T*.015);for(int i=0;i<6;i++){vec4 w=SW[i];float q=dot(p,w.xy)-T*w.z+float(i)*1.9,e=exp(sin(q)-1.)*w.w*(i%2==0?n:m);r+=vec3(w.xy*cos(q)*e,e-.47*w.w);}return r;}
vec3 sea(vec3 d,out float far){
  float t=E.y/max(-d.y,1e-4),calm=1.;vec2 p=E.xz+d.xz*t;
  if(t<36.)for(int i=0;i<2;i++){calm=1./(1.+pow(t*.16,3.));t=mix(t,(E.y-swell(p).z*calm*rough)/max(-d.y,1e-4),.8);p=E.xz+d.xz*t;}far=t;
  vec3 big=t<160.?swell(p):vec3(0);
  mat2 r1=mat2(.8,.6,-.6,.8),r2=mat2(.28,.96,-.96,.28);
  vec4 a=texture(W,p*.43+vec2(T*.036,T*.021)),b=texture(W,r1*p*.127-vec2(T*.0170,T*-.0105)),c=texture(W,r2*p*.037+vec2(T*.0070,T*.0036)),e=texture(W,p.yx*.0091+vec2(-T*.0018,T*.0026));
  vec2 s=a.xy*.10+b.xy*.17+c.xy*.20+e.xy*.16;
  vec4 v4=vec4(dot(a.zw-a.xy*a.xy,vec2(.5))*.0100,dot(b.zw-b.xy*b.xy,vec2(.5))*.0289,dot(c.zw-c.xy*c.xy,vec2(.5))*.0400,dot(e.zw-e.xy*e.xy,vec2(.5))*.0256);
  float gust=.70+.6*n2(p*.045+T*.01);s*=rough*gust;s+=big.xy*rough*1.15/(1.+t*.028);float v=max(dot(v4,vec4(1)),0.)*rough*rough*gust*gust+2e-6;
  for(int i=0;i<8;i++){float age=T-R[i].z;if(R[i].w<=0.||age>7.)continue;vec2 q=p-R[i].xy;float l=length(q)+1e-3,x=l-age*.62,w=exp(-x*x*7.)*exp(-age*.62)*smoothstep(0.,.25,age);s+=q/l*cos(x*17.)*w*R[i].w*.11/(1.+l*.5);}
  if(K.z>.5){vec2 h=aboard(vec3(p.x,0.,p.y)).xz;float w0=1.02*(1.-pow(1.-clamp(h.y/3.6,0.,1.),2.2)),x=max(abs(h.x)-w0,0.),z=max(max(.5-h.y,h.y-6.95),0.),g0=length(vec2(x,z));if(g0<2.5)s+=(vec2(sign(h.x)*x,(h.y<3.?-1.:1.)*z)/(g0+.02))*(cos(g0*21.-T*2.1)*.06+cos(g0*9.-T*1.3)*.05)*exp(-g0*1.7);}
  vec3 n=normalize(vec3(-s.x,1.,-s.y)),w=-d,q=reflect(d,n);float qy=abs(q.y)+sqrt(v)*.5;
  float cv=max(dot(w,n),0.),fr=.02+.98*pow(max(1.-cv,0.),5.)/(1.+22.*sqrt(v));
  vec3 col=sky(normalize(vec3(q.x,qy,q.z)))*(.10+.90*fr)*.92+vec3(.0008,.0060,.0165);
  vec2 f=normalize(d.xz),g=vec2(-f.y,f.x);
  {vec3 H=normalize(w+M.xyz);vec2 z=-H.xz/max(H.y,.02)-s;float ar=M.w*.5,se=max((w.y+M.y)*.5,.02),ac=ar/se,x=dot(z,f),y=dot(z,g),lo=ar*ar+2.*v,la=ac*ac+2.*v,w1=lo+.0060,w2=la+.0035,f2=.16+.84*pow(max(1.-max(dot(w,H),0.),0.),4.);
    col+=mix(vec3(.74,.88,1.),C[0].rgb,orb)*f2*mk*(exp(-x*x/lo-y*y/la)*ar*ac/sqrt(lo*la)*3.+exp(-x*x/w1-y*y/w2)*ar*ac/sqrt(w1*w2)*1.1);}
  for(int i=glow>.001?0:8;i<(C[8].w>.001?9:8);i++){float on=i<8?glow:1.;vec3 L=P[i].xyz-vec3(p.x,0.,p.y);float m=length(L);if(P[i].w<.002)continue;L/=m;
    vec3 H=normalize(w+L);vec2 z=-H.xz/max(H.y,.02)-s;float ar=P[i].w/m*.5,se=max((w.y+L.y)*.5,.012),ac=ar/se,x=dot(z,f),y=dot(z,g),f2=.20+.80*pow(max(1.-max(dot(w,H),0.),0.),4.);
    float lo=ar*ar+2.*v,la=ac*ac+2.*v,D=x*x/lo+y*y/la,k=ar*ac/sqrt(lo*la);
    col+=on*C[i].rgb*C[i].w*mix(exp(-D),1.-smoothstep(.72,1.22,D),k*k*k)*k*f2*1.05;
    // the soft light that lies round the sharp picture, on every wave that leans the right way
    float w1=lo+.0030,w2=la+.022;col+=on*C[i].rgb*C[i].w*exp(-x*x/w1-y*y/w2)*ar*ac/sqrt(w1*w2)*f2*.62;
    col+=on*C[i].rgb*C[i].w*P[i].w*P[i].w*.028/(.25+m*m);}
  // the boat's picture in the water, drawn upside down beforehand and broken up here by the waves, and the foam where the sea runs out on the sand
  if(K.z>.5){vec2 z=vec2(-dot(s,U.xz)*S.y/S.x,-dot(s,f))*min(1.,5./t)*vec2(.55,1.5),uv=gl_FragCoord.xy/S;float a2=sqrt(v)*.35*min(1.,5./t);vec4 r=texture(Q,uv+z)*.4+texture(Q,uv+z*1.25+vec2(0,a2))*.3+texture(Q,uv+z*.8-vec2(0,a2))*.3;
    col=mix(col,r.rgb/max(r.a,.001)*(.06+.94*min(fr*1.7,1.))+vec3(.0008,.0050,.0125),r.a);
    vec2 h=aboard(vec3(p.x,0.,p.y)).xz;if(h.y>-3.&&h.y<10.){float w0=1.02*(1.-pow(1.-clamp(h.y/3.6,0.,1.),2.2))*(1.-.35*smoothstep(3.8,7.,h.y)),g0=length(vec2(max(abs(h.x)-w0,0.),max(max(.5-h.y,h.y-6.95),0.)));col*=1.-.55*exp(-g0*3.2);col+=vec3(.10,.15,.22)*mk*.45*exp(-g0*19.)*smoothstep(.35,.9,n2(p*11.+T*.3)*.6+n2(p*29.)*.4);}}
  if(E.z>20.){float z=coast(p);if(z>-9.){float k=sin(z*1.45-T*.55+n2(p*.45)*2.6),br=smoothstep(.86,1.,k)*smoothstep(-5.2,-1.6,z)*smoothstep(.25,.7,n2(vec2(p.x*.35,floor((z*1.45-T*.55)/6.283)*3.)));col+=vec3(.30,.39,.50)*(.3+.7*mk)*(br*(.16+1.1*lace(p*1.5))+lace(p)*smoothstep(-2.4,-.1,z)*.62);}}
  return mix(sky(normalize(vec3(d.x,.012,d.z))),col,exp(-pow(t*.0062,1.3)));}
void main(){
  vec2 u=(gl_FragCoord.xy*2.-S)/S.y;vec3 d=normalize(U*u.x*F+V*u.y*F+Z);float px=2.*F/S.y,far=1e4;
  float hz=smoothstep(-px*1.2,px*1.2,d.y);vec3 c=vec3(0);if(hz>0.){c=sky(d)+stars(d,px);float k=0.;vec3 m=moon(d,px,k);c=mix(c,m,k)*hz;}if(hz<1.)c+=sea(vec3(d.x,min(d.y,-1e-3),d.z),far)*(1.-hz);
  c*=X;
  // a thin mist takes up the light round every lamp
  if(glow>.001)for(int i=0;i<8;i++){vec3 q=P[i].xyz-E;float b=dot(q,d);if(P[i].w<.002||b<0.)continue;float e=length(q-d*b)/P[i].w;c+=glow*X*C[i].rgb*C[i].w*.046/(1.+e*e*.75)*smoothstep(far+.9,far-.1,b);}
  // the lamps, the farthest first: one even, milky light, a little stronger towards the rim
  // on the way to becoming one they run together like drops: the nearer one is to a neighbour, the more its edge reaches over
  if(lit>.001&&melt>.002){float k2=.004+.46*melt*(1.-melt),sw=0.,sb=0.;vec3 sc=vec3(0);float rr=P[0].w;
    for(int i=0;i<8;i++){vec3 q=E-P[i].xyz;float b=dot(q,d),e=sqrt(max(dot(q,q)-b*b,0.)),w=exp(clamp(-(e-rr)/k2,-60.,60.));sw+=w;sb+=w*-b;vec3 n=normalize(q+d*(-b-sqrt(max(rr*rr-e*e,0.))));vec3 k=vec3(0);
      for(int j=0;j<8;j++){vec3 q2=P[j].xyz-P[i].xyz;float m2=dot(q2,q2);if(j!=i)k+=C[j].rgb*C[j].w*pow(max(dot(n,q2)/sqrt(m2+1e-4),0.),2.)*rr*rr/(m2+.05)*.9*(1.-melt);}sc+=w*(k-C[i].rgb*.08*n.y*(1.-melt));}
    float D=k2*(2.08*melt*melt-log(max(sw,1e-30))),cov=clamp(.5-D/(px*sb/sw),0.,1.),q=1.-clamp(-D/rr,0.,1.),rim=pow(1.-sqrt(max(1.-q*q,0.)),1.35);if(cov>0.)c=mix(c,(C[0].rgb*(.72+.40*rim)+vec3(1.,.98,.96)*(.05+.20*rim*rim)+sc/sw)*C[0].w,cov*lit);}
  else if(lit>.001)for(int i=0;i<8;i++){float r=P[i].w;if(r<.002)continue;vec3 q=E-P[i].xyz;float b=dot(q,d),e2=dot(q,q)-b*b;if(b>0.)continue;float e=sqrt(max(e2,0.)),w=px*-b,cov=clamp((r-e)/w+.5,0.,1.);if(cov<=0.)continue;
    float dh=sqrt(max(r*r-e2,0.));vec3 hit=q+d*(-b-dh),n=normalize(hit+d*1e-5);if(hit.y+P[i].y<0.&&X>.5)continue;
    float nv=max(dot(n,-d),0.),rim=pow(max(1.-nv,0.),1.35);
    vec3 k=C[i].rgb*(.72+.40*rim-.08*n.y)+vec3(1.,.98,.96)*(.05+.20*rim*rim);
    for(int j=0;j<8;j++){if(j==i||P[j].w<.002)continue;vec3 q2=P[j].xyz-P[i].xyz;float m2=dot(q2,q2);k+=C[j].rgb*C[j].w*pow(max(dot(n,q2)/sqrt(m2),0.),2.)*P[j].w*P[j].w/m2*.9;}
    c=mix(c,mix(k*C[i].w,vec3(1),flat1),cov*lit);}
  o=vec4(clamp(c,0.,60.),far);}`
const DOWN = `#version 300 es
precision highp float;uniform sampler2D A;uniform vec2 S;uniform float first;out vec4 o;
void main(){vec2 u=gl_FragCoord.xy/S,p=1./vec2(textureSize(A,0));vec3 c=texture(A,u).rgb*4.;c+=texture(A,u+p*vec2(1,1)).rgb+texture(A,u+p*vec2(-1,1)).rgb+texture(A,u+p*vec2(1,-1)).rgb+texture(A,u+p*vec2(-1,-1)).rgb;c/=8.;
if(first>.5){float m=max(c.r,max(c.g,c.b));c*=smoothstep(.30,.85,m)*vec3(1.,.90,.84);c=clamp(c,0.,3.);}o=vec4(c,1);}`
const UP = `#version 300 es
precision highp float;uniform sampler2D A;uniform vec2 S;uniform float k;out vec4 o;
void main(){vec2 u=gl_FragCoord.xy/S,p=1.1/vec2(textureSize(A,0));vec3 c=texture(A,u).rgb*4.;c+=(texture(A,u+vec2(p.x,0)).rgb+texture(A,u-vec2(p.x,0)).rgb+texture(A,u+vec2(0,p.y)).rgb+texture(A,u-vec2(0,p.y)).rgb)*2.;
c+=texture(A,u+p).rgb+texture(A,u-p).rgb+texture(A,u+p*vec2(1,-1)).rgb+texture(A,u+p*vec2(-1,1)).rgb;o=vec4(c/16.*k,1);}`
const LAST = `#version 300 es
precision highp float;uniform sampler2D A,B;uniform vec2 S;uniform float T,bloom,X;out vec4 o;
void main(){vec2 u=gl_FragCoord.xy/S;vec3 c=texture(A,u).rgb;c+=texture(B,u).rgb*bloom*(1.-.85*min(c,1.));      // the glow lies round the lights and not over them, or they would be flat white
vec2 v=u-.5;c*=1.-X*.45*dot(v,v);
c=mix(c,.72+.28*tanh((c-.72)/.28),step(.72,c));c=pow(max(c,0.),vec3(1./2.2));
float n=fract(52.9829189*fract(dot(gl_FragCoord.xy+5.588*fract(T*7.)*64.,vec2(.06711056,.00583715))));o=vec4(c+(n-.5)/170.*min(1.,dot(c,vec3(60))),1);}`

const lin = h => [1, 3, 5].map(i => (parseInt(h.slice(i, i + 2), 16) / 255) ** 2.2)
/** Colours as they are written on a page, turned into amounts of light. */
export const light = lin

export function sea(cv) {
  const gl = cv.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance' }); if (!gl || !gl.getExtension('EXT_color_buffer_float')) return null
  gl.getExtension('OES_texture_float_linear'); const aniso = gl.getExtension('EXT_texture_filter_anisotropic'), par = gl.getExtension('KHR_parallel_shader_compile')
  const make = (v, f) => { const p = gl.createProgram(); for (const [k, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const x = gl.createShader(k); gl.shaderSource(x, s); gl.compileShader(x); gl.attachShader(p, x) } gl.linkProgram(p); return { p, u: {} } }
  const pr = { waves: make(QUAD, WAVES), scene: make(QUAD, SCENE), down: make(QUAD, DOWN), up: make(QUAD, UP), last: make(QUAD, LAST) }, all = Object.values(pr), craft = boat(gl, make)
  const at = (q, n) => q.u[n] === undefined ? q.u[n] = gl.getUniformLocation(q.p, n) : q.u[n]
  const tex = (w, h, mips) => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, mips || 1, gl.RGBA16F, w, h); const e = mips ? gl.REPEAT : gl.CLAMP_TO_EDGE; gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, e); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, e); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mips ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR); const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); return { t, f, w, h } }
  const none = gl.createVertexArray()
  let waves, main, over, chain = [], W = 0, H = 0, scale = 1
  const into = (q, to) => { gl.useProgram(q.p); gl.bindFramebuffer(gl.FRAMEBUFFER, to ? to.f : null); gl.viewport(0, 0, to ? to.w : W, to ? to.h : H); gl.uniform2f(at(q, 'S'), to ? to.w : W, to ? to.h : H) }
  const use = (q, n, t, k = 0) => { gl.activeTexture(gl.TEXTURE0 + k); gl.bindTexture(gl.TEXTURE_2D, t.t); gl.uniform1i(at(q, n), k) }, tri = () => gl.drawArrays(gl.TRIANGLES, 0, 3)
  const size = () => {
    const r = cv.getBoundingClientRect(), d = Math.min(1.5, devicePixelRatio || 1) * scale, w = Math.max(2, Math.round(r.width * d)), h = Math.max(2, Math.round(r.height * d)); if (w === W && h === H) return
    W = cv.width = w; H = cv.height = h; for (const t of [main, over, ...chain]) if (t) { gl.deleteTexture(t.t); gl.deleteFramebuffer(t.f) }
    main = tex(W, H); over = tex(W, H); craft.size(W, H); chain = []; for (let i = 1, a = W, b = H; i < 8 && Math.min(a, b) > 12; i++) { a = Math.max(2, a >> 1); b = Math.max(2, b >> 1); chain.push(tex(a, b)) }
  }
  return {
    /** How many of its programs are ready, 0 to 1. */
    ready: () => par ? all.filter(q => gl.getProgramParameter(q.p, par.COMPLETION_STATUS_KHR)).length / all.length : 1,
    start() {
      for (const q of all) if (!gl.getProgramParameter(q.p, gl.LINK_STATUS)) { console.error(gl.getProgramInfoLog(q.p), ...gl.getAttachedShaders(q.p).map(s => gl.getShaderInfoLog(s))); return false }
      gl.bindVertexArray(none); waves = tex(512, 512, 10); into(pr.waves, waves); tri(); gl.bindTexture(gl.TEXTURE_2D, waves.t); gl.generateMipmap(gl.TEXTURE_2D); if (aniso) gl.texParameterf(gl.TEXTURE_2D, aniso.TEXTURE_MAX_ANISOTROPY_EXT, 8); size(); craft.load(); return true
    },
    size, get scale() { return scale }, set scale(v) { scale = v; size() }, get wide() { return W / H },
    /** One picture. s holds the eye, the lamps and the moon. */
    draw(s) {
      gl.disable(gl.BLEND); gl.bindVertexArray(none); let pic = main
      const scene = (q, to) => { into(q, to); scene1(q) }, scene1 = q => {
      gl.uniform1f(at(q, 'F'), s.zoom); gl.uniform3fv(at(q, 'E'), s.eye); gl.uniform3fv(at(q, 'U'), s.right); gl.uniform3fv(at(q, 'V'), s.up); gl.uniform3fv(at(q, 'Z'), s.ahead); gl.uniform3f(at(q, 'K'), s.boat[0], s.boat[1], show ? 1 : 0)
      for (const n of ['T', 'X', 'flat1', 'rough', 'lit', 'mk', 'orb', 'melt', 'glow']) gl.uniform1f(at(q, n), s[n])
      gl.uniform4fv(at(q, 'M'), s.moon); gl.uniform4fv(at(q, 'P'), s.P); gl.uniform4fv(at(q, 'C'), s.C); gl.uniform4fv(at(q, 'R'), s.R) }
      const show = s.boat[2] && craft.ready(), eyes = (q, w, h) => { gl.useProgram(q.p); scene1(q); gl.uniform2f(at(q, 'S'), w, h) }
      if (show) { craft.mirror(s, eyes); gl.bindVertexArray(none) }
      scene(pr.scene, main); use(pr.scene, 'W', waves); use(pr.scene, 'Q', show ? craft.picture : waves, 1); tri()
      if (show) { craft.draw(s, eyes, main, over); gl.bindVertexArray(none); pic = over }
      let from = pic; chain.forEach((t, i) => { into(pr.down, t); use(pr.down, 'A', from); gl.uniform1f(at(pr.down, 'first'), i ? 0 : 1); tri(); from = t })
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); for (let i = chain.length - 1; i > 0; i--) { into(pr.up, chain[i - 1]); use(pr.up, 'A', chain[i]); gl.uniform1f(at(pr.up, 'k'), [0, .95, .85, .62, .22, .1, .1, .1][i]); tri() } gl.disable(gl.BLEND)
      into(pr.last, null); use(pr.last, 'A', pic); use(pr.last, 'B', chain[0], 1); gl.uniform1f(at(pr.last, 'T'), s.T); gl.uniform1f(at(pr.last, 'X'), s.X); gl.uniform1f(at(pr.last, 'bloom'), s.bloom); tri()
    }
  }
}
