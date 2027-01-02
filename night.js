// What every drawing of the night shares: the eye, the moon, the lamps and the sky.
export const QUAD = `#version 300 es
void main(){gl_Position=vec4(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.,0.,1.);}`
// What both pictures need: the sea with its lamps, and the things that stand in front of it.
export const COMMON = `#version 300 es
precision highp float;precision highp sampler2D;out vec4 o;
uniform sampler2D W,Q;uniform vec2 S;uniform float T,F,X,flat1,rough,lit,mk,orb,melt,glow;uniform vec3 E,U,V,Z,K;uniform vec4 M;uniform vec4 P[9];uniform vec4 C[9];uniform vec4 R[8];
float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
// A clear night: deep blue, lighter towards the horizon and round the moon. M is where the moon stands and its size.
vec3 sky(vec3 d){float y=max(d.y,0.);vec3 c=mix(vec3(.0010,.0042,.0230),vec3(.0070,.0500,.1850),exp(-y*6.));c+=vec3(.004,.030,.075)*exp(-y*26.);
  float m=max(dot(d,M.xyz),0.);return c+mk*vec3(.060,.150,.250)*(pow(m,1500.)*.80+pow(m,380.)*.42+pow(m,70.)*.22+pow(m,9.)*.09);}
`
