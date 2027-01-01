// What a skill is for, seen at a glance: every kind of skill has a small solid thing of its own, lit from the upper left,
// turning slowly and printed in fine points, the way a newspaper prints a photograph.
// First the thing is drawn at one sample per point (a ray for each), then every sample becomes a point whose size is the shade.
import { h } from './core.js?v=6fda234961'
import { resting } from './calm.js?v=f19b84f326'

const TOOLS = `precision highp float;uniform vec2 N;uniform float T,Q;varying vec2 v;
float rb(vec3 p,vec3 b,float r){vec3 q=abs(p)-b+r;return length(max(q,0.))+min(max(q.x,max(q.y,q.z)),0.)-r;}
float cp(vec3 p,vec3 a,vec3 b,float r){vec3 u=p-a,w=b-a;return length(u-w*clamp(dot(u,w)/dot(w,w),0.,1.))-r;}
float to(vec3 p,float R,float r){return length(vec2(length(p.xy)-R,p.z))-r;}
float sm(float a,float b,float k){float h=max(k-abs(a-b),0.)/k;return min(a,b)-h*h*k*.25;}
mat2 ro(float a){float c=cos(a),s=sin(a);return mat2(c,-s,s,c);}
float hs(float n){return fract(sin(n*12.9898)*43758.5453);}
`
// Ants seen from above, the way a collection shows them, each built like a real species. x runs from the back to the head; q is one side, for both.
// el: a rounded part. lg: the three legs of a side, how far they reach forward and sideways, and how thick they are.
const LIMB = `float el(vec3 p,vec3 c,vec3 r){return (length((p-c)/r)-1.)*min(r.x,min(r.y,r.z));}
float lg(vec3 p,float a,float s,float r){float z=p.z>0.?0.:3.1416,d=9.;vec3 q=vec3(p.xy,abs(p.z));for(int i=0;i<3;i++){float f=float(i)-1.,w=sin(T*3.4+f*3.1416+z);vec3 k=vec3(.02+f*(.12+a*.45)+w*.04,.2,.12+s*.5),t=vec3(.02+f*(.14+a)+w*.1,-.3,s);d=min(d,min(cp(q,vec3(.02+f*.13,0.,.08),k,r),cp(q,k,t,r*.8)));}return d;}
float an(vec3 p,vec3 a,vec3 b,vec3 c){vec3 q=vec3(p.xy,abs(p.z));b.z+=.05*sin(T*2.6+(p.z>0.?0.:1.9));return min(cp(q,a,b,.032),cp(q,b,c,.036));}
`
const ANT = {
  // Pheidole, the big-headed ant: a head wider than all the rest, in two halves.
  claude: `vec3 q=vec3(p.xy,abs(p.z));float d=sm(el(q,vec3(.52,.04,.19),vec3(.42,.27,.27)),cp(q,vec3(.86,0.,.2),vec3(1.02,-.02,.03),.075),.06);d=min(d,sm(length(p-vec3(-.03,.03,0.))-.15,length(p-vec3(-.22,.0,0.))-.09,.1));d=min(d,el(p,vec3(-.56,.05,0.),vec3(.3,.24,.25)));
    d=min(d,an(p,vec3(.8,.12,.24),vec3(1.,.2,.56),vec3(1.22,.05,.62)));return min(d,lg(p+vec3(.08,0.,0.),.42,.74,.05));`,
  // Lasius niger, the black garden ant: small, smooth and round, with a back like an egg.
  codex: `float d=sm(el(p,vec3(.44,.04,0.),vec3(.22,.18,.21)),el(p,vec3(.06,.05,0.),vec3(.26,.15,.15)),.05);d=min(d,length(p-vec3(-.24,.04,0.))-.08);d=min(d,el(p,vec3(-.7,.08,0.),vec3(.44,.31,.33)));
    d=min(d,an(p,vec3(.56,.1,.1),vec3(.78,.16,.42),vec3(1.12,.04,.36)));return min(d,lg(p,.46,.7,.042));`,
  // Atta, the leafcutter: thorns on head and back, very long legs, and a piece of leaf carried overhead.
  deepseek: `vec3 q=vec3(p.xy,abs(p.z));float d=el(q,vec3(.4,.05,.13),vec3(.23,.2,.2));d=min(d,cp(q,vec3(.3,.12,.24),vec3(.12,.3,.4),.045));d=min(d,cp(p,vec3(.1,.05,0.),vec3(-.2,.05,0.),.12));d=min(d,min(cp(q,vec3(.06,.1,.08),vec3(.02,.34,.26),.04),cp(q,vec3(-.18,.1,.06),vec3(-.36,.32,.2),.04)));
    d=min(d,min(length(p-vec3(-.36,.04,0.))-.1,el(p,vec3(-.66,.06,0.),vec3(.26,.24,.25))));vec3 f=p-vec3(.92,.22+.03*sin(T*1.7),0.);f.xy=ro(.25)*f.xy;float l=max(el(f,vec3(.08,0.,0.),vec3(.4,.07,.5)),.13-length(f.xz-vec2(.42,.2)));
    d=min(d,min(l,cp(q,vec3(.58,.05,.1),vec3(.74,.16,.05),.045)));return min(d,lg(p,.66,1.12,.038));`,
  // Camponotus on her flight: the winged queen.
  antigravity: `vec3 q=vec3(p.xy,abs(p.z));float b=.12*sin(T*5.),d=sm(el(p,vec3(.52,.03,0.),vec3(.22,.18,.2)),el(p,vec3(.1,.08,0.),vec3(.34,.23,.24)),.05);d=min(d,length(p-vec3(-.28,.02,0.))-.09);d=min(d,el(p,vec3(-.72,.03,0.),vec3(.42,.27,.29)));
    vec3 w=q-vec3(.1,.24,.12);w.yz=ro(b)*w.yz;w.xz=ro(-.62)*w.xz;d=min(d,el(w,vec3(0.,0.,.62),vec3(.19,.05,.62)));w=q-vec3(-.06,.2,.12);w.yz=ro(b)*w.yz;w.xz=ro(-1.05)*w.xz;d=min(d,el(w,vec3(0.,0.,.42),vec3(.14,.05,.42)));
    d=min(d,an(p,vec3(.64,.08,.1),vec3(.86,.14,.36),vec3(1.1,.04,.3)));return min(d,lg(p,.36,.62,.036));`,
  // Myrmecocystus, the honeypot ant: it keeps the stores of the whole nest in its own round belly.
  local: `float g=.5+.02*sin(T*1.8),d=min(length(p-vec3(-.56,.12,0.))-g,el(p,vec3(.52,.02,0.),vec3(.18,.15,.17)));d=min(d,cp(p,vec3(.02,.02,0.),vec3(.3,.03,0.),.105));d=sm(d,length(p-vec3(-.06,.02,0.))-.07,.05);
    d=min(d,an(p,vec3(.62,.08,.08),vec3(.8,.14,.36),vec3(1.12,.04,.42)));return min(d,lg(p-vec3(.16,0.,0.),.4,.92,.036));`,
  // Odontomachus, the trap-jaw ant: long, thin, with jaws held wide open.
  ant: `vec3 q=vec3(p.xy,abs(p.z));float o=.24+.08*sin(T*1.3);float d=sm(el(q,vec3(.42,.04,.08),vec3(.32,.16,.15)),cp(p,vec3(-.24,.05,0.),vec3(.06,.05,0.),.12),.05);d=min(d,min(cp(q,vec3(.7,.02,.06),vec3(1.12,.02,o),.05),cp(q,vec3(1.12,.02,o),vec3(1.18,.02,o-.12),.045)));
    d=min(d,cp(p,vec3(-.4,.02,0.),vec3(-.4,.22,0.),.06));d=min(d,el(p,vec3(-.78,.05,0.),vec3(.38,.2,.21)));d=min(d,an(p,vec3(.5,.1,.16),vec3(.64,.16,.52),vec3(.96,.05,.7)));return min(d,lg(p+vec3(.08,0.,0.),.56,.86,.04));`,
}
// Each: the distance from p to the thing, at time T. TURN says how it is held: a slow swing, or round and round.
const THING = {
  computer: `float d=max(rb(p,vec3(1.14,.84,.11),.1),-rb(p-vec3(0.,-.15,0.),vec3(1.,.55,1.),.05));for(int i=0;i<3;i++)d=min(d,length(p-vec3(-.93+float(i)*.18,.61,.11))-.065);
    vec2 c=vec2(-.12+.4*sin(T*.9),.2+.14*cos(T*.7));vec3 q=(p-vec3(c,.12+.08*sin(T*1.8)))/1.15;q.xy=ro(.12)*q.xy;
    float e=max(max(-q.x,(q.x+q.y)*.707),q.x*.379-(q.y+.62)*.926);e=min(e,rb(vec3(ro(-.42)*(q.xy-vec2(.24,-.66)),0.),vec3(.055,.2,1.),.02));e=max(e,abs(q.z)-.09)-.035;return min(d,e);`,
  space: `vec3 q=abs(p)-.74,w=abs(q+.075)-.075;float f=min(min(length(max(vec3(q.x,w.y,w.z),0.))+min(max(q.x,max(w.y,w.z)),0.),length(max(vec3(w.x,q.y,w.z),0.))+min(max(w.x,max(q.y,w.z)),0.)),length(max(vec3(w.x,w.y,q.z),0.))+min(max(w.x,max(w.y,q.z)),0.));return min(f-.012,length(p)-.44-.03*sin(T*1.6));`,
  art: `float d=length(p)-.42;for(int i=0;i<4;i++){float a=float(i)*1.57+T*.6;d=sm(d,length(p-vec3(cos(a)*.62,sin(a*1.3+float(i))*.5,sin(a)*.5))-.3-.05*sin(T+float(i)*2.),.42);}return d;`,
  media: `float d=9.;for(int i=0;i<7;i++){float x=float(i)-3.,k=.1+.68*abs(sin(x*1.1+T*1.3)*cos(x*.45-T*.8))*(1.-abs(x)*.12);d=min(d,cp(p,vec3(x*.34,-k,0.),vec3(x*.34,k,0.),.115));}return d;`,
  papers: `float d=9.;for(int i=0;i<3;i++){float f=float(i);vec3 q=p-vec3((f-1.)*.24,(1.-f)*-.05,(1.-f)*.34);q.xy=ro((f-1.)*-.14+.03*sin(T+f))*q.xy;d=min(d,rb(q,vec3(.62,.84,.035),.035));if(i==0)for(int j=0;j<4;j++)d=min(d,rb(q-vec3(j==3?-.15:0.,.44-float(j)*.27,.05),vec3(j==3?.25:.4,.045,.025),.02));}return d;`,
  data: `float d=9.;for(int i=0;i<4;i++)for(int j=0;j<3;j++){float a=float(i),b=float(j),k=.14+.36*(1.+sin(T*.9+a*1.1+b*1.7))*(.55+a*.17);d=min(d,rb(p-vec3((a-1.5)*.46,k-.8,(b-1.)*.46),vec3(.165,k,.165),.03));}return d*.8;`,
  safety: `float up=.1*smoothstep(.2,.9,sin(T*.8));vec3 q=p-vec3(0.,.12+up,0.);float s=q.y>0.?length(vec2(length(q.xy)-.42,q.z))-.11:length(vec2(abs(q.x)-.42,q.z))-.11;s=max(s,-q.y-.5);
    float b=rb(p-vec3(0.,-.4,0.),vec3(.72,.52,.3),.12);b=max(b,-min(length((p-vec3(0.,-.33,0.)).xy)-.12,rb(p-vec3(0.,-.5,0.),vec3(.05,.16,1.),.01)));return min(s,b);`,
  research: `vec3 q=p-vec3(-.22,.22,0.);float d=to(q,.62,.105);d=min(d,cp(p,vec3(.3,-.3,0.),vec3(.88,-.88,0.),.135));d=min(d,max(length(q.xy)-.6,abs(q.z)-.02));return min(d,length(q-vec3(.22*sin(T),.2*cos(T*1.3),.16))-.12);`,
  writing: `vec3 q=p;q.xy=ro(-.62)*q.xy;q.y+=.05*sin(T*2.4);float r=length(q.xz),d=max(max(abs(q.x)*.866+abs(q.z)*.5,abs(q.z))-.2,abs(q.y-.35)-.62);d=min(d,max(r-.215,abs(q.y-1.)-.1));d=min(d,max((r-.225*(q.y+.86)/.6)*.9,max(q.y+.26,-q.y-.86)));
    float l=-.1+.5*(.5+.5*sin(T*.7));for(int i=0;i<2;i++)d=min(d,cp(p,vec3(-1.05,-.78-float(i)*.24,0.),vec3(i==0?-.42:-1.+l*1.6,-.78-float(i)*.24,0.),.05));return d*.9;`,
  plan: `float d=rb(p-vec3(-.45,.58,0.),vec3(.55,.17,.17),.08);d=min(d,rb(p-vec3(.02,.12,0.),vec3(.62,.17,.17),.08));d=min(d,rb(p-vec3(.3,-.34,0.),vec3(.42,.17,.17),.08));d=min(d,rb(p-vec3(.72,-.8,0.),vec3(.34,.17,.17),.08));return min(d,cp(p,vec3(.75*sin(T*.5),.95,.0),vec3(.75*sin(T*.5),-1.08,.0),.045));`,
  links: `float d=length(p)-.34;for(int i=0;i<6;i++){float f=float(i),a=f*1.0472*2.4,y=1.-f*.4;vec3 n=vec3(cos(a)*sqrt(1.-y*y*.9),y*.95,sin(a)*sqrt(1.-y*y*.9))*.95;d=min(d,min(length(n-p)-.15-.03*sin(T*2.+f*2.),cp(p,vec3(0.),n,.04)));d=min(d,length(p-n*fract(T*.35+f*.31))-.075);}return d;`,
  code: `float o=.05*sin(T*1.4),r=.125;float d=min(cp(p,vec3(-.62-o,.56,0.),vec3(-1.12-o,0.,0.),r),cp(p,vec3(-1.12-o,0.,0.),vec3(-.62-o,-.56,0.),r));d=min(d,min(cp(p,vec3(.62+o,.56,0.),vec3(1.12+o,0.,0.),r),cp(p,vec3(1.12+o,0.,0.),vec3(.62+o,-.56,0.),r)));return min(d,cp(p,vec3(.24,.74,0.),vec3(-.24,-.74,0.),r));`,
  ...ANT,
  // Not known yet: clay that tries one shape after the other.
  wait: `float k=mod(T*.55+Q,4.),f=smoothstep(.55,1.,fract(k));int n=int(k);float a=length(p)-.74,b=rb(p,vec3(.62),.1),c=to(p,.58,.24),e=(abs(p.x)+abs(p.y)+abs(p.z)-1.02)*.577-.05;
    float u=n==0?a:n==1?b:n==2?c:e,w=n==0?b:n==1?c:n==2?e:a;return mix(u,w,f)*.8;`,
  other: `return (length(p)-.78-.07*sin(p.y*11.-T*2.))*.6;`,
}
const TURN = { wait: 'p.xz=ro(T*.7+Q)*p.xz;p.xy=ro(.3)*p.xy;', space: 'p.xz=ro(T*.4+Q)*p.xz;p.xy=ro(.2)*p.xy;', links: 'p.xz=ro(T*.35+Q)*p.xz;', data: 'p.xz=ro(.62+.2*sin(T*.4+Q))*p.xz;', art: 'p.xz=ro(T*.3+Q)*p.xz;', other: '' }
for (const k in ANT) TURN[k] = 'p.xz=ro(1.42+.3*sin(T*.45+Q))*p.xz;p*=1.03;'
const TILT = {  data: '.52', space: '.42', links: '.2', papers: '.2' }
const shape = k => `${TOOLS}${ANT[k] ? LIMB : ''}float map(vec3 p){${TURN[k] ?? 'p.xz=ro(-.42+.3*sin(T*.5+Q))*p.xz;'}${THING[k]}}
vec2 ray(vec2 u){vec3 o=vec3(u,3.),r=vec3(0.,0.,-1.);mat2 m=ro(-${ANT[k] ? '1.12' : TILT[k] || '.26'});o.yz=m*o.yz;r.yz=m*r.yz;float s=0.;bool hit=false;
for(int i=0;i<56;i++){float d=map(o+r*s);if(d<.004){hit=true;break;}s+=d*.92;if(s>6.5)break;}
if(!hit){${ANT[k] ? 'return vec2(0.,1.);' : ''}float g=length((u-vec2(.06,-1.2))*vec2(.85,5.5));return vec2(.3*smoothstep(1.,.1,g),1.);}
vec3 p=o+r*s,n=vec3(0.);for(int i=0;i<4;i++){vec3 e=i==0?vec3(1.,-1.,-1.):i==1?vec3(-1.,-1.,1.):i==2?vec3(-1.,1.,-1.):vec3(1.);n+=e*map(p+e*.004);}n=normalize(n);
vec3 l=vec3(-.5,.72,.62);l.yz=m*l.yz;l=normalize(l);float df=max(dot(n,l),0.),oc=clamp(map(p+n*.16)/.16,0.,1.),f=1.-abs(dot(n,r)),sp=pow(max(dot(reflect(r,n),l),0.),18.);
float lit=.1+.86*df*(.45+.55*oc)+.1*oc+.5*sp;return vec2(clamp(1.04-lit*.94+f*f*f*.3,.07,1.),clamp(lit,0.,1.));}
void main(){gl_FragColor=vec4(ray((v-.5)*vec2(N.x/N.y,1.)*2.62),0.,1.);}`
const PRINT = `precision highp float;uniform vec2 N;uniform vec3 A,B;uniform float G;uniform sampler2D S;varying vec2 v;const vec2 F=vec2(1024.,512.);
void main(){vec2 c=v*N,i=floor(c)+.5;vec2 k=i*2.,q=vec2(.5,-.5);vec4 s=(texture2D(S,(k+q.xx)/F)+texture2D(S,(k+q.xy)/F)+texture2D(S,(k+q.yx)/F)+texture2D(S,(k+q.yy)/F))*.25;float r=sqrt(s.r)*.54,d=length(c-i);float a=s.r<.03?0.:smoothstep(.6/G,-.6/G,d-r);gl_FragColor=vec4(mix(B,A,s.g*s.g*.85),1.)*a;}`

/** The kinds, in the order they stand on the page: name, colour, the words that give a skill away. */
export const KIND = {
  computer: ['Computer', '#2f6fed', /\b(browsers?|clicks?|click|desktop|windows?|screens?|computer|playwright|puppeteer|selenium|app this|automat\w*)\b/g],
  space: ['3D and simulation', '#6d45d6', /\b(3d|three\.?js|webgl|physics|simulat\w*|cad|stl|mesh|engine|mechanical|blender|shaders?|robot\w*)\b/g],
  art: ['Art and design', '#cf3a8c', /\b(arts?|artists?|artistic|artwork|draw\w*|pixels?|(?<!\b(?:tool|api|system|database) )design(?:s|ers?)?|images?|illustrat\w*|canvas|posters?|colou?rs?|themes?|gifs?|brand\w*|logos?|figma|frontend|ui|ux|p5\.?js|generative|typography|animat\w*|svg)\b/g],
  media: ['Sound and video', '#df4b3c', /\b(audio|music|songs?|voices?|speech|videos?|films?|podcasts?|transcri\w*|youtube|ffmpeg|subtitles?|captions?|remotion|movies?)\b/g],
  papers: ['Documents', '#0b7ea8', /\b(pdfs?|docx?|word documents?|pptx?|powerpoint|slides?|decks?|presentations?|documents?|forms?|epub|resumes?|cv|latex)\b/g],
  data: ['Data', '#138a5b', /\b(csv|xlsx|excel|spreadsheets?|tables?|data\w*|charts?|sql|postgres|bigquery|statistic\w*|analytics|dashboards?|metrics|plots?|visuali[sz]ation)\b/g],
  safety: ['Safety', '#0f7f74', /\b(security|secure|vulnerab\w*|exploits?|pentest\w*|threats?|malware|secrets?|encrypt\w*|compliance|privacy|forensic\w*|owasp|ctf)\b/g],
  research: ['Research', '#1593a5', /\b(research\w*|papers?|literature|citations?|arxiv|scien\w*|sources?|fact|investigat\w*|web search|hypothes\w*|biolog\w*|genom\w*|clinical|academic|thesis)\b/g],
  writing: ['Writing', '#3c4250', /\b(writ\w*|haiku|poems?|notes?|blog|essays?|articles?|copywriting|edit\w*|grammar|translat\w*|words?|text|prose|stor(?:y|ies)|newsletter|changelog|humaniz\w*|comms|emails?)\b/g],
  plan: ['Planning and business', '#4856d6', /\b(plan\w*|marketing|sales|seo|business|roadmaps?|meetings?|finance|financial|invest\w*|legal|contracts?|product manag\w*|strategy|startup|customers?|hiring|ads?|brainstorm\w*|schedul\w*)\b/g],
  links: ['Connections', '#a13fc4', /\b(mcp|apis?|slack|notion|github|gmail|calendar|integrat\w*|webhooks?|connect\w*|jira|linear|telegram|discord|obsidian|servers?|aws|azure|cloudflare|deploy\w*|docker|kubernetes)\b/g],
  code: ['Code', '#33415c', /\b(cod(?:e|ing|ebase)|tests?|testing|debug\w*|refactor\w*|git|commits?|pull requests?|review\w*|python|typescript|javascript|react|rust|golang|java|swift|programm\w*|tdd|bugs?|lint\w*|sdk|cli|compiler|developers?|agents?|prompts?)\b/g],
  other: ['Other', '#6b7280', /$^/g],
}
const known = new Map()
/** Which kind a skill is. Its name counts for three; what stands early in its text counts for more. */
export function kindOf(x) {
  const id = x.name + '|' + x.text; if (known.has(id)) return known.get(id)
  const name = x.name.toLowerCase().replace(/[-_.]+/g, ' '), text = (x.text || '').toLowerCase(), n = {}
  for (const [k, [, , re]] of Object.entries(KIND)) n[k] = [...name.matchAll(re)].length * 3 + [...text.matchAll(re)].reduce((s, m) => s + (m.index < 90 ? 1 : .4), 0)
  const best = Object.keys(n).reduce((a, b) => n[b] > n[a] ? b : a), out = n[best] ? best : 'other'
  known.set(id, out); return out
}
/** The ant of a platform, in its colour. */
export const walks = (id, c) => h`<canvas class="em1" data-em="${ANT[id] ? id : 'ant'}" data-c="${/^#[0-9a-f]{6}$/i.test(c) ? c : '#5b6270'}" aria-hidden="true"></canvas>`
export const emblem = (kind, how = '', off) => h`<canvas class="em1 ${how}" data-em="${kind}" ${off ? 'data-off' : ''} aria-hidden="true"></canvas>`

const calm = matchMedia('(prefers-reduced-motion:reduce)'), dark = matchMedia('(prefers-color-scheme:dark)'), mem = new WeakMap(), made = {}
let still = 0, gl, cv, raf = 0, last = 0, fresh = 0, none = false, gone = 0
const VERT = 'attribute vec2 p;varying vec2 v;void main(){v=p*.5+.5;gl_Position=vec4(p,0.,1.);}'
/** Asks for a program; it is built beside the page, and there once it is ready. */
function program(id, frag) {
  if (gl.isContextLost()) return null                    // the graphics card is gone: nothing is built until it is back
  let m = made[id]
  if (!m) {
    const P = gl.createProgram(), l = [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, frag]].map(([t, s]) => { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); gl.attachShader(P, x); return x })
    gl.bindAttribLocation(P, 0, 'p'); gl.linkProgram(P); m = made[id] = { P, l }
  }
  if (m.at) return m
  if (gl.side ? !gl.getProgramParameter(m.P, gl.side.COMPLETION_STATUS_KHR) : fresh++) return null
  if (!gl.getProgramParameter(m.P, gl.LINK_STATUS) && !gl.isContextLost()) console.error(id, m.l.map(x => gl.getShaderInfoLog(x)).join(' '))
  m.at = Object.fromEntries('NTQABGS'.split('').map(n => [n, gl.getUniformLocation(m.P, n)])); return m
}
function start() {
  cv = document.createElement('canvas'); gl = cv.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false }); if (!gl || gl.isContextLost() || gone > 3) { none = true; return }
  gl.side = gl.getExtension('KHR_parallel_shader_compile')
  cv.addEventListener('webglcontextlost', () => { gl = null; gone++; for (const k in made) delete made[k] })
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0)
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); for (const [k, x] of [[gl.TEXTURE_MIN_FILTER, gl.NEAREST], [gl.TEXTURE_MAG_FILTER, gl.NEAREST], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, x)
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1024, 512, 0, gl.RGBA, gl.UNSIGNED_BYTE, null)
  gl.fb = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, gl.fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, gl.getParameter(gl.TEXTURE_BINDING_2D), 0)
}
const rgb = (c, k, to) => [1, 3, 5].map(i => { const x = parseInt(c.slice(i, i + 2), 16) / 255; return x + (to - x) * k })
let seed = 0
function paint(el, r, now) {
  const kind = THING[el.dataset.em] ? el.dataset.em : 'other', off = 'off' in el.dataset, k = min2(3, devicePixelRatio || 1), w = Math.round(r.width * k), hi = Math.round(r.height * k)
  let m = mem.get(el); if (!m) mem.set(el, m = { q: (seed++ * 2.4) % 6.28, on: 1 })
  const night = (document.documentElement.dataset.theme || (dark.matches ? 'dark' : 'light')) === 'dark', key = [kind, off, w, hi, night].join()
  if (m.key === key && el.width === w && (off || calm.matches)) return                                 // switched off: it rests, in grey
  if (!program('print', PRINT) || !program(kind, shape(kind))) return
  if (el.width !== w || el.height !== hi) { el.width = w; el.height = hi }
  m.key = key
  // The rows of points are whole, so none is ever cut at an edge.
  const gap = r.height < 60 || el.dataset.c ? 2 : r.height < 170 ? 3.1 : 3.5, ny = min2(256, Math.round(r.height / gap)), nx = min2(512, Math.round(r.width / (r.height / ny)))
  gl.bindFramebuffer(gl.FRAMEBUFFER, gl.fb); gl.viewport(0, 0, nx * 2, ny * 2); const A = made[kind]; gl.useProgram(A.P); gl.uniform2f(A.at.N, nx, ny); gl.uniform1f(A.at.T, off || calm.matches ? 2.2 : now); gl.uniform1f(A.at.Q, m.q); gl.drawArrays(gl.TRIANGLES, 0, 3)
  if (cv.width < w || cv.height < hi) { cv.width = Math.max(cv.width, w); cv.height = Math.max(cv.height, hi) }
  gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, w, hi); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT)
  const B = made.print, c = off ? '#8d929b' : el.dataset.c || KIND[kind]?.[1] || '#9aa1ad'; gl.useProgram(B.P); gl.uniform2f(B.at.N, nx, ny); gl.uniform1f(B.at.G, hi / ny)
  gl.uniform3fv(B.at.A, rgb(c, night ? .45 : .22, 1)); gl.uniform3fv(B.at.B, rgb(c, night ? .12 : .18, night ? 1 : 0)); gl.drawArrays(gl.TRIANGLES, 0, 3)
  const g = el.getContext('2d'); g.clearRect(0, 0, w, hi); g.drawImage(cv, 0, cv.height - hi, w, hi, 0, 0, w, hi)
}
const min2 = Math.min
function tick(now) {
  raf = 0
  const all = document.querySelectorAll('canvas[data-em]'); if (!all.length || none) return
  if (now - last > 30 && !(resting() && still === all.length)) { still = all.length; last = now; fresh = 0; if (!gl) start(); if (gl) for (const [el, r] of [...all].map(el => [el, el.getBoundingClientRect()])) { if (r.width && r.bottom > 0 && r.top < innerHeight) paint(el, r, now / 1000) } }
  raf = requestAnimationFrame(tick)
}
/** Called whenever the page is drawn. */
addEventListener('scroll', () => { still = 0 }, { capture: true, passive: true })     // what comes into view is drawn, even while the page rests
export function emblems() { still = 0; if (!raf) raf = requestAnimationFrame(tick) }
/** Built in a quiet moment, so that the page of skills opens with its pictures. */
setTimeout(() => (globalThis.requestIdleCallback || setTimeout)(() => { if (!gl && !none) start(); if (gl) { program('print', PRINT); const l = Object.keys(THING), next = () => { const k = l.shift(); if (k && gl) { program(k, shape(k)); setTimeout(next, 90) } }; next() } }), 1500)
