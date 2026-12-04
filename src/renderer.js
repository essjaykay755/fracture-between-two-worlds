/* FRACTURE / untextured, instanced native WebGL2 renderer. All resources generated here. */
(() => {
'use strict';
const PI=Math.PI,TAU=PI*2, VIEW_NEAR=1.0, VIEW_FAR=160., clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const add=(a,b)=>a.map((x,i)=>x+b[i]), sub=(a,b)=>a.map((x,i)=>x-b[i]), dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0);
const nrm=a=>{const l=Math.hypot(...a)||1;return a.map(x=>x/l)}, cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
function matmul(a,b){const c=new Float32Array(16);for(let i=0;i<4;i++)for(let j=0;j<4;j++)c[i*4+j]=a[j]*b[i*4]+a[j+4]*b[i*4+1]+a[j+8]*b[i*4+2]+a[j+12]*b[i*4+3];return c}
function view(eye,target){const z=nrm(sub(eye,target)),x=nrm(cross([0,1,0],z)),y=cross(z,x);return {x,y,z,m:new Float32Array([x[0],y[0],z[0],0,x[1],y[1],z[1],0,x[2],y[2],z[2],0,-dot(eye,x),-dot(eye,y),-dot(eye,z),1])}}
function perspective(f,a,n,f2){const t=1/Math.tan(f/2);return new Float32Array([t/a,0,0,0,0,t,0,0,0,0,(f2+n)/(n-f2),-1,0,0,2*f2*n/(n-f2),0])}
function ortho(w,n,f){return new Float32Array([1/w,0,0,0,0,1/w,0,0,0,0,-2/(f-n),0,0,0,-(f+n)/(f-n),1])}
const hash=k=>{const x=Math.sin(k*123.233+97.718)*43758.5413;return x-Math.floor(x)};
function mesh(shape,lod=false){
 let data=[];
 function tri(a,b,c,na,nb,nc){if(!na){na=nb=nc=nrm(cross(sub(b,a),sub(c,a)))}data.push(...a,...na,...b,...nb,...c,...nc)}
 function quad(a,b,c,d,na,nb,nc,nd){tri(a,b,c,na,nb,nc);tri(a,c,d,na,nc,nd)}
 if(shape==='bevel'&&lod){
  const core=.413;
  const p=(x,y,z)=>[x,y,z];
  function qp(a,b,c,d){const normal=cross(sub(b,a),sub(c,a));if(dot(normal,a)<0)quad(a,d,c,b);else quad(a,b,c,d)}
  for(let A=0;A<3;A++)for(const s of [-1,1]){const B=(A+1)%3,C=(A+2)%3;const v=(b,c)=>{const t=[0,0,0];t[A]=s*.5;t[B]=b;t[C]=c;return t};qp(v(-core,-core),v(core,-core),v(core,core),v(-core,core));}
  for(let A=0;A<3;A++){const B=(A+1)%3,C=(A+2)%3;for(const s of [-1,1])for(const t of [-1,1]){const v=(a,b,c)=>{const r=[0,0,0];r[A]=a;r[B]=b*s;r[C]=c*t;return r};qp(v(-core,.5,core),v(core,.5,core),v(core,core,.5),v(-core,core,.5));}}
  for(let i of [-1,1])for(let j of [-1,1])for(let k of [-1,1]){let a=p(i*.5,j*core,k*core),b=p(i*core,j*.5,k*core),c=p(i*core,j*core,k*.5);if(i*j*k<0)tri(a,c,b);else tri(a,b,c);}
 }else if(shape==='box'||shape==='bevel'){
  const pts=shape==='box'?[-.5,.5]:[-.5,-.39,.39,.5], core=.39;
  const node=(v,face)=>{if(shape==='box')return [v,face];const c=v.map(i=>clamp(i,-core,core)),n=nrm(sub(v,c));return [c.map((p,i)=>p+n[i]*.11),n]};
  for(let ax=0;ax<3;ax++)for(const sign of [-1,1]){
   const j=(ax+1)%3,k=(ax+2)%3,face=[0,0,0];face[ax]=sign;
   const f=(u,w)=>{const v=[0,0,0];v[ax]=sign*.5;v[j]=u;v[k]=w*sign;return node(v,face)};
   for(let i=1;i<pts.length;i++)for(let l=1;l<pts.length;l++){
    const a=f(pts[i-1],pts[l-1]),b=f(pts[i],pts[l-1]),c=f(pts[i],pts[l]),d=f(pts[i-1],pts[l]);quad(a[0],b[0],c[0],d[0],a[1],b[1],c[1],d[1]);
   }
  }
 }else if(shape==='sphere'||shape==='rock'||shape==='leaf'){
  const n=shape==='sphere'?lod?9:16:shape==='leaf'?lod?6:9:lod?7:9,m=shape==='sphere'?lod?6:10:shape==='leaf'?lod?4:7:lod?4:5;
  function f(i,j){const theta=PI*i/m, phi=TAU*(j%n)/n, ss=Math.sin(theta),A=[ss*Math.cos(phi),Math.cos(theta),ss*Math.sin(phi)];const z=shape==='rock'?(1+(hash((i===0||i===m?0:j%n)+23*i)-.5)*.34):1;
   const w=shape==='leaf'?Math.pow(ss,.48):1;
   const p=[A[0]*.5*z*w,A[1]*.5*z,A[2]*.5*z*w];return [p,A]};
  for(let i=0;i<m;i++)for(let j=0;j<n;j++){const a=f(i,j),b=f(i+1,j),c=f(i+1,j+1),d=f(i,j+1);
   if(shape==='rock')quad(a[0],d[0],c[0],b[0]);else quad(a[0],d[0],c[0],b[0],a[1],d[1],c[1],b[1]);
  }
 }else if(shape==='cyl'||shape==='cone'){
  const N=lod?10:18,t=shape==='cone'?0:.5;
  for(let i=0;i<N;i++){const a=i*TAU/N,b=(i+1)*TAU/N,ca=Math.cos(a),sa=Math.sin(a),cb=Math.cos(b),sb=Math.sin(b),A=[ca*.5,-.5,sa*.5],B=[cb*.5,-.5,sb*.5],C=[cb*t,.5,sb*t],D=[ca*t,.5,sa*t],na=nrm([ca,.5-t,sa]),nb=nrm([cb,.5-t,sb]);
   quad(A,D,C,B,na,na,nb,nb);tri([0,-.5,0],A,B,[0,-1,0],[0,-1,0],[0,-1,0]);
   if(t)tri([0,.5,0],C,D,[0,1,0],[0,1,0],[0,1,0]);
  }
 }else if(shape==='torus'){
  const N=lod?20:28,M=lod?5:9;
  const f=(i,j)=>{const a=i*TAU/N,b=j*TAU/M,k=.365+.135*Math.cos(b),ca=Math.cos(a),sa=Math.sin(a);return [[k*ca,k*sa,Math.sin(b)*.5],[ca*Math.cos(b),sa*Math.cos(b),Math.sin(b)]]};
  for(let i=0;i<N;i++)for(let j=0;j<M;j++){const a=f(i,j),b=f(i+1,j),c=f(i+1,j+1),d=f(i,j+1);quad(a[0],b[0],c[0],d[0],a[1],b[1],c[1],d[1])}
 }else{
  const a=[-.5,-.5,-.5],b=[.5,-.5,-.5],c=[.5,.5,-.5],d=[-.5,-.5,.5],e=[.5,-.5,.5],f=[.5,.5,.5];tri(a,c,b);tri(d,e,f);quad(a,b,e,d);quad(b,c,f,e);quad(c,a,d,f);
 }
 return new Float32Array(data);
}
const geomV=`#version 300 es
layout(location=0)in vec3 a_p;layout(location=1)in vec3 a_n;
layout(location=2)in vec4 i_pz;layout(location=3)in vec4 i_sx;layout(location=4)in vec4 i_col;layout(location=5)in vec4 i_misc;
uniform mat4 u_vp;
out vec3 v_p,v_n,v_o,v_size;flat out vec4 v_col;flat out float v_id;
void main(){
 float ax=i_sx.w,ay=i_misc.x,az=i_pz.w;
 float cx=cos(ax),sx=sin(ax),cy=cos(ay),sy=sin(ay),cz=cos(az),sz=sin(az);
 mat3 rx=mat3(1.,0.,0.,0.,cx,sx,0.,-sx,cx),ry=mat3(cy,0.,-sy,0.,1.,0.,sy,0.,cy),rz=mat3(cz,sz,0.,-sz,cz,0.,0.,0.,1.);
 mat3 rot=rz*ry*rx;
 v_p=rot*(a_p*i_sx.xyz)+i_pz.xyz;
 v_n=normalize(rot*(a_n/max(abs(i_sx.xyz),vec3(.003))));
 v_o=a_p;v_size=i_sx.xyz;v_col=i_col;v_id=i_misc.y;
 gl_Position=u_vp*vec4(v_p,1.);
}`;
const clip=`
uniform vec4 u_wave; uniform vec3 u_radii; uniform vec2 u_waveShear; uniform float u_clip;
vec3 waveSpace(vec3 p){p.x-=dot(p.yz,u_waveShear);return p/u_radii;}
float seam(vec3 p){return length(waveSpace(p-u_wave.xyz))-u_wave.w;}
bool clipped(vec3 p){return u_clip!=0.&&seam(p)*u_clip>0.;}`;
const shadowF=`#version 300 es
precision highp float;in vec3 v_p;`+clip+`
void main(){if(clipped(v_p))discard;}`;
const geomF=`#version 300 es
precision highp float; precision highp sampler2DShadow;
in vec3 v_p,v_n,v_o,v_size;flat in vec4 v_col;flat in float v_id;
uniform vec3 u_eye,u_sun,u_focus;uniform mat4 u_shVp;uniform sampler2DShadow u_shadow;
uniform float u_phase,u_t,u_sh,u_q,u_shadowPx,u_crest;
uniform int u_poolCount;uniform vec4 u_pool[8];uniform vec3 u_poolRGB[8];
out vec4 outc;`+clip+`
float H(vec3 p){p=fract(p*.1031);p+=dot(p,p.yzx+33.33);return fract((p.x+p.y)*p.z);}
float noise(vec3 p){vec3 f=fract(p),i=floor(p); f=f*f*(3.-2.*f);return mix(mix(mix(H(i),H(i+vec3(1,0,0)),f.x),mix(H(i+vec3(0,1,0)),H(i+vec3(1,1,0)),f.x),f.y),mix(mix(H(i+vec3(0,0,1)),H(i+vec3(1,0,1)),f.x),mix(H(i+vec3(0,1,1)),H(i+vec3(1,1,1)),f.x),f.y),f.z);}
float shadows(vec3 p,vec3 n){
 if(u_sh<=0.)return 1.;
 float slope=1.-max(0.,dot(n,u_sun));
 vec4 q=u_shVp*vec4(p+n*(.018+.050*slope),1.);vec3 s=q.xyz*.5+.5;
 if(any(lessThan(s,vec3(.008)))||any(greaterThan(s,vec3(.992))))return 1.;
 float z=s.z-(.00023+.00048*slope);
 vec2 o=vec2(1.58,.53)*u_shadowPx;
 float pcf=.24*texture(u_shadow,vec3(s.xy,z))+.19*(
  texture(u_shadow,vec3(s.xy+o.xy,z))+texture(u_shadow,vec3(s.xy-o.xy,z))+
  texture(u_shadow,vec3(s.xy+vec2(-o.y,o.x),z))+texture(u_shadow,vec3(s.xy-vec2(-o.y,o.x),z)));
 float border=smoothstep(.012,.058,min(min(s.x,s.y),min(1.-s.x,1.-s.y)));
 return mix(1.,pcf,border);
}
vec3 farFog(vec3 d,float phase){
 vec3 low=mix(vec3(.224,.253,.170),vec3(.047,.072,.122),phase);
 vec3 high=mix(vec3(.057,.115,.149),vec3(.032,.043,.091),phase);
 return mix(low,high,smoothstep(-.32,.45,d.y));
}
void main(){
 if(clipped(v_p))discard;
 int m=int(v_col.a+.5);vec3 albedo=v_col.rgb,n=normalize(v_n),p=v_p;
 vec3 toEye=u_eye-p,V=normalize(toEye);
 vec3 surf=(m==1||m==7?v_o*v_size:p);
 float grain=.58,cloud=.50,chips=.49;
 float footprint=length(fwidth(surf));
 if(u_q>.50&&m<6){
  float gAA=1.-smoothstep(.025,.11,footprint), cAA=1.-smoothstep(.065,.29,footprint);
  if(gAA>.005)grain=mix(.5,noise(surf*17.+v_id),gAA);
  cloud=noise(surf*1.76+v_id);
  if(cAA>.005)chips=mix(.5,noise(surf*7.2+v_id),cAA);
 }else {cloud=.5+.22*sin(surf.x*1.1+surf.y*.6+v_id)+.08*cos(surf.z*4.2-surf.y*2.);chips=mix(.5,H(floor(surf*5.)+v_id),1.-smoothstep(.07,.28,footprint));}

 float phase=u_phase;
 if(m==0){albedo*=.73+.21*cloud+.24*chips+.16*grain;albedo=mix(albedo,albedo*vec3(.64,.77,.73),smoothstep(.45,.68,u_q>.5?noise(p*.49+3.):cloud)*.52);}
 if(m==1){albedo*=.90+grain*.24+.11*sin(surf.y*77.+cloud*3.)*(1.-smoothstep(.015,.059,footprint));albedo=mix(albedo,albedo*vec3(.35,1.16,1.07),smoothstep(.42,.76,cloud)*.55);}
 if(m==2){albedo*=.65+.25*cloud+.38*grain;albedo*=1.06-.23*abs(n.z);}
 if(m==5){albedo*=.84+cloud*.25+grain*.13;}
 if(m==6){albedo*=.91+cloud*.16;}
 if(m==7){albedo*=.73+chips*.41+.15*sin(surf.y*10.+surf.x*4.);albedo+=albedo*pow(1.-abs(dot(n,V)),2.2)*.45;}
 if(m==4){
  float ft=1.-smoothstep(.09,.31,footprint);
  if(abs(n.y)>.54){
   // Counter-propagating, crossed wave families with slower envelope: avoid screen-wide stripes.
   vec2 q=p.xz;
   float a=dot(q,vec2(1.38,3.11))-.94*u_t+.51*sin(q.x*.64+q.y*.22);
   float b=dot(q,vec2(-2.23,1.56))+1.24*u_t+sin(q.x*.44-q.y*.37)*.73;
   float c=dot(q,vec2(4.6,-3.55))-1.68*u_t;
   float packet=.36+.64*pow(.5+.5*sin(dot(q,vec2(.43,.61))+u_t*.22),2.);
   vec2 grad=(vec2(.72,.96)*cos(a)+vec2(-.48,.57)*cos(b)*.77+vec2(.44,-.29)*cos(c)*.44*ft)*packet;
   n=normalize(n+vec3(grad.x*.135,0.,grad.y*.135));
   float glintPacket=pow(.5+.5*sin(b*.63+a*.68),2.)*pow(.5+.5*sin(c*1.73+b*.24),8.)*ft;
   albedo*=.77+cloud*.35;
   albedo+=vec3(.020,.071,.060)*glintPacket;
  }else{
   float fall=.5+.5*sin(p.x*12.7+sin(p.y*2.1+u_t*2.6)*1.1+p.z*3.);
   float drops=.5+.5*sin(p.y*8.+u_t*12.+sin(p.x*11.)*4.7);
   n=normalize(n+vec3((fall-.5)*.26,0.,(drops-.5)*.13));
   albedo+=vec3(.047,.106,.105)*pow(fall,3.)*(.32+.68*drops)*(.3+.7*ft);
  }
 }
 float sun=max(dot(n,u_sun),0.), sky=n.y*.5+.5;
 float sh=(m==6||m==5)?1.:shadows(p,n);
 vec3 amb=mix(vec3(.142,.180,.152),vec3(.087,.109,.191),phase)*(.72+.78*sky);
 vec3 tint=mix(vec3(1.,.773,.45),vec3(.68,.78,1.),phase);
 vec3 Hs=normalize(u_sun+V);
 float nHv=max(dot(n,Hs),0.),nv=max(abs(dot(n,V)),.08),vH=max(dot(V,Hs),0.);
 float rough=m==1?mix(.24,.56,cloud):m==4?.22:m==7?.31:.65;
 float a2=max(.006,rough*rough);
 float spec=a2/max(.016,3.14159*pow(nHv*nHv*(a2-1.)+1.,2.));
 float k=rough*.43+.065;
 float vis=(nv/(nv*(1.-k)+k))*(sun/(sun*(1.-k)+k));
 vec3 f0=m==1?mix(vec3(.27,.19,.11),albedo,.43):m==7?vec3(.14,.17,.22):m==4?vec3(.11,.14,.16):vec3(.045);
 vec3 sf=f0+(1.-f0)*pow(1.-vH,5.);
 vec3 fill=mix(vec3(.11,.175,.171),vec3(.115,.143,.25),phase)*pow(max(dot(n,normalize(vec3(.52,.13,.85))),0.),1.6);
 vec3 coldBounce=vec3(.078,.091,.095)*(1.-sky)*max(0.,-.47-n.z*.60+n.x*.4);
 vec3 rgb=albedo*(amb+fill+coldBounce+tint*sun*(.085+.915*sh)*1.18)+tint*min(vec3(.82),sf*spec*vis)*sh*.72;
 if(m!=3&&m!=6){
  for(int i=0;i<8;i++){if(i>=u_poolCount)break;
   vec3 delta=u_pool[i].xyz-p;
   float rr=max(.001,u_pool[i].w*u_pool[i].w), d2=dot(delta,delta);
   if(d2>=rr)continue;
   vec3 l=delta*inversesqrt(max(.001,d2));
   float a=(1.-d2/rr);a=a*a/(1.+d2*.37);
   float incidence=.15+.85*max(dot(n,l),0.);
   float needle=pow(max(dot(n,normalize(l+V)),0.),mix(43.,12.,rough));
   float below=1.-smoothstep(.30,1.20,p.y-u_pool[i].y);
   rgb+=u_poolRGB[i]*(albedo*incidence+needle*(m==1?.36:m==7?.23:.045))*a*below;
  }
 }
 if(m==4){float fres=pow(1.-abs(dot(n,V)),4.);vec3 refl=reflect(-V,n);
  vec3 skyReflection=farFog(refl,phase)*1.31+tint*pow(max(0.,dot(refl,u_sun)),27.)*.33*sh;
  rgb=mix(rgb,skyReflection,fres*.73);
 }
 if(m==3)rgb=albedo*(2.12+.22*sin(u_t*3.+v_id))+.022;
 if(m==7)rgb+=albedo*.14;
 float dist=length(toEye);
 vec3 direction=normalize(-toEye);
 float baseFog=1.-exp(-max(0.,dist-16.)*(.015+phase*.0085));
 float valleyFog=(1.-exp(-max(0.,dist-23.)*.039))*exp(-abs(p.y-u_focus.y+3.5)*.145);
 float farFogAmt=max(0.,1.-exp(-max(0.,dist-43.)*.018));
 vec3 haze=farFog(direction,phase);
 vec3 valley=mix(vec3(.19,.268,.193),vec3(.046,.094,.160),phase);
 rgb=mix(rgb,haze,baseFog*(m==3?.55:1.));
 rgb=mix(rgb,valley,valleyFog*(m==3?.08:.27));
 rgb=mix(rgb,mix(vec3(.111,.190,.195),vec3(.045,.059,.108),phase),farFogAmt*.34);
 rgb+=tint*pow(max(0.,dot(direction,normalize(vec3(-.52,.16,-.82)))),5.)*valleyFog*.053;
 if(u_clip!=0.){
  float d=abs(seam(p));
  vec3 tint2=mix(vec3(.13,.52,.62),vec3(.56,.51,1.0),phase);
  vec3 travel=normalize(waveSpace(p-u_wave.xyz)+vec3(.0001));
  float af=clamp(fwidth(d),.008,.085);
  float pulse=.42+.58*pow(.5+.5*sin(dot(p,vec3(5.3,9.2,-4.8))+chips*4.-u_t*18.),3.);
  float progress=clamp(.46+dot(travel,normalize(vec3(-.7,.82,.4)))*.58,0.,1.);
  float cut=(1.-smoothstep(.012,.045+af,d))*(.29+progress*.92)*pulse;
  float fracture=sin(dot(p,vec3(4.8,-8.,3.3))+sin(dot(p,vec3(3.,8.,-4.)))*1.65-u_t*2.);
  float trailing=(1.-smoothstep(.10,.43,d))*(.05+progress*.09)*(fracture>.64?.8:.28);
  float glint=(1.-smoothstep(.007,.021+af*.56,d))*pow(pulse,3.)*progress;
  rgb+=tint2*(cut+trailing+glint*.51)*u_crest;
 }
 outc=vec4(rgb,1.);
}`;
const triV=`#version 300 es
out vec2 v_uv;void main(){v_uv=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(v_uv*2.-1.,0.,1.);}`;
const rayCode=`
in vec2 v_uv;
uniform vec3 u_eye,u_rx,u_ry,u_rz,u_sun;
uniform vec2 u_ap;
vec3 ray(vec2 uv){vec2 q=uv*2.-1.;return normalize(-u_rz+u_rx*q.x*u_ap.x+u_ry*q.y*u_ap.y);}
`;
const skyF=`#version 300 es
precision highp float;`+rayCode+`
uniform float u_phase,u_t;
out vec4 outc;
float H(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float N(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(H(i),H(i+vec2(1,0)),f.x),mix(H(i+vec2(0,1)),H(i+1.),f.x),f.y);}
void main(){
 vec3 r=ray(v_uv);float p=u_phase;
 vec3 low=mix(vec3(.240,.279,.201),vec3(.076,.128,.205),p);
 vec3 high=mix(vec3(.035,.086,.121),vec3(.024,.033,.087),p);
 vec3 rgb=mix(low,high,smoothstep(-.54,.24,r.y));
 vec2 coord=r.xz/max(.10,r.y+.34)*4.+u_eye.xz*.015+vec2(u_t*.035,0.);
 float cloud=N(coord)*.57+N(coord*2.1+3.)*.27+N(coord*5.)*.12+N(coord*13.)*.04;
 float bands=smoothstep(.41,.69,cloud)*smoothstep(-.26,-.05,r.y)*(1.-smoothstep(.19,.48,r.y));
 vec3 cloudRGB=mix(vec3(.31,.304,.209),vec3(.111,.126,.222),p);
 rgb=mix(rgb,cloudRGB,bands*.59);
 vec3 sp=normalize(vec3(-.40,.44,-.79));
 float a=max(0.,dot(r,sp)),disk=smoothstep(.99915,.99958,a);
 rgb+=mix(vec3(1.,.575,.21),vec3(.19,.28,.62),p)*(pow(a,11.)*.17+pow(a,120.)*.20+disk*.45);
 float h=exp(-abs(r.y+.22)*11.);
 float lower=N(vec2(r.x*18.+u_eye.x*.025-u_t*.027,r.y*43.+6.))*N(vec2(r.x*41.,r.y*32.)+1.);
 vec3 horizon=mix(vec3(.132,.192,.133),vec3(.043,.077,.128),p);
 rgb+=horizon*h*(.23+lower*.35);
 outc=vec4(rgb,1.);
}`;
const postF=`#version 300 es
precision highp float;`+rayCode+`
uniform sampler2D u_tex,u_depth;uniform vec2 u_px,u_depthRange;
uniform vec4 u_wave;uniform vec3 u_radii;uniform vec2 u_waveShear;uniform float u_t,u_rim,u_phase,u_quality,u_theme,u_hasSh;
precision highp sampler2DShadow;uniform sampler2DShadow u_lightAtlas;uniform mat4 u_lightVP;
out vec4 outc;
float H(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
vec3 highlights(vec2 uv){vec3 c=texture(u_tex,uv).rgb;return max(c-.73,0.);}
vec3 waveSpace(vec3 p){p.x-=dot(p.yz,u_waveShear);return p/u_radii;}
float lumin(vec3 c){return dot(c,vec3(.213,.715,.072));}
float linearEye(float d){float n=u_depthRange.x,f=u_depthRange.y;return 2.*n*f/(f+n-(d*2.-1.)*(f-n));}
vec3 aa(vec3 c){
 float a=lumin(c);
 float n=lumin(texture(u_tex,v_uv+vec2(0.,u_px.y)).rgb),s=lumin(texture(u_tex,v_uv-vec2(0.,u_px.y)).rgb);
 float e=lumin(texture(u_tex,v_uv+vec2(u_px.x,0.)).rgb),w=lumin(texture(u_tex,v_uv-vec2(u_px.x,0.)).rgb);
 float lo=min(a,min(min(n,s),min(e,w))),hi=max(a,max(max(n,s),max(e,w)));
 if(hi-lo<max(.046,hi*.16))return c;
 vec2 dir=vec2(-(n-s),e-w);dir=clamp(dir/(abs(dir.x)+abs(dir.y)+.0004),vec2(-1.),vec2(1.))*u_px;
 return mix(c,(texture(u_tex,v_uv+dir*.65).rgb+texture(u_tex,v_uv-dir*.65).rgb)*.5,.61);
}
float shafts(vec3 p){
 float a=fract((p.x+p.y*.53-p.z*.37+2.)/10.3);
 float side=smoothstep(.48,.55,a)*(1.-smoothstep(.62,.70,a));
 float f=side*(1.-smoothstep(5.,15.,abs(p.z+5.)))*smoothstep(-.55,2.7,p.y)*(1.-smoothstep(12.,20.,p.y));
 if(f<=.0001||u_hasSh<.5)return 0.;
 vec3 uv=(u_lightVP*vec4(p,1.)).xyz*.5+.5;
 if(any(lessThan(uv,vec3(.007)))||any(greaterThan(uv,vec3(.993))))return 0.;
 return f*texture(u_lightAtlas,vec3(uv.xy,uv.z-.002));
}
void main(){
 vec3 c=texture(u_tex,v_uv).rgb;
 if(u_quality>.5){
  c=aa(c);
  vec2 p=u_px*2.65;
  vec3 b=highlights(v_uv+vec2(p.x,0.))+highlights(v_uv-vec2(p.x,0.))+highlights(v_uv+vec2(0.,p.y))+highlights(v_uv-vec2(0.,p.y));
  b+=.42*(highlights(v_uv+p*1.6)+highlights(v_uv-p*1.6)+highlights(v_uv+vec2(p.x,-p.y)*1.6)+highlights(v_uv+vec2(-p.x,p.y)*1.6));
  c+=b*.085;
  vec3 r=ray(v_uv);
  float depth=texture(u_depth,v_uv).r;
  float eyeD=linearEye(depth);
  float tr=min(40.,eyeD/max(.07,dot(r,-u_rz)));
  if(u_theme<3.7&&u_rim<.1){
   float v=shafts(u_eye+r*tr*.49)+shafts(u_eye+r*tr*.65)+shafts(u_eye+r*tr*.80)+shafts(u_eye+r*tr*.93);
   c+=v*mix(vec3(.067,.049,.023),vec3(.012,.015,.027),u_phase)*.43;
  }
  if(depth<.9993&&u_rim<.1){
   float d0=linearEye(depth);vec2 o=u_px*2.;
   vec2 u1=vec2(o.x,o.y*.46),u2=vec2(-o.x*.42,o.y);
   float o1=abs(d0-linearEye(texture(u_depth,v_uv+u1).r));
   float o2=abs(d0-linearEye(texture(u_depth,v_uv-u2).r));
   float occ=(smoothstep(.019,.14,o1)*(1.-smoothstep(.29,.70,o1))+
              smoothstep(.019,.14,o2)*(1.-smoothstep(.29,.70,o2)))*.063;
   c*=1.-occ;
  }
 }
 if(u_rim>0.){
  vec3 r=ray(v_uv),o=waveSpace(u_eye-u_wave.xyz),d=waveSpace(r);
  float a=dot(d,d),b=dot(o,d),z=dot(o,o)-u_wave.w*u_wave.w,k=b*b-a*z;
  if(k>0.){
   float h=sqrt(k),t=(-b-h)/a;if(t<0.)t=(-b+h)/a;
   float depth=texture(u_depth,v_uv).r,sceneDepth=linearEye(depth);
   if(t>0.&&t*dot(r,-u_rz)<sceneDepth+.12){
    vec3 p=o+d*t;
    vec3 shaping=p/u_radii;
    vec3 nr=normalize(vec3(shaping.x,shaping.y-shaping.x*u_waveShear.x,shaping.z-shaping.x*u_waveShear.y));
    float fr=1.-abs(dot(nr,r));
    float surface=sceneDepth-t*dot(r,-u_rz);
    float proximity=1.-smoothstep(.4,1.9,surface);
    float crest=smoothstep(.05,.92,dot(nr,normalize(vec3(-.67,.71,.3))));
    float thread=pow(.5+.5*sin(p.y*11.3+p.x*5.8+sin(p.z*6.)*1.9-u_t*13.),7.);
    float grain=pow(.5+.5*sin(p.z*13.-p.x*7.+sin(p.y*9.)*2.5),15.);
    float intervals=.15+.85*smoothstep(.35,.76,.5+.5*sin(nr.x*8.2-nr.y*12.4+sin(nr.z*7.8)*2.1));
    vec3 glow=mix(vec3(.225,.68,.73),vec3(.66,.59,.98),u_phase);
    // Only a few discontinuous arcs extend into the air. The strongest signal comes
    // from where the moving interface actually crosses visible terrain.
    float air=pow(fr,17.)*crest*intervals*thread*.13;
    float strike=pow(fr,4.)*proximity*(.12+crest*.21)*(thread*.73+grain*.23+.08);
    c+=glow*(air+strike)*u_rim;
   }
  }
 }
 vec2 uv=v_uv-.5;
 float vign=clamp(1.-dot(uv*vec2(1.,.87),uv*vec2(1.,.87))*.49,.76,1.);
 c*=vign;
 c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14);
 c=pow(clamp(c,0.,1.),vec3(.454545));
 c+=(H(gl_FragCoord.xy)-.5)*.013;
 outc=vec4(c,1.);
}`;
class FractureRenderer{
 constructor(canvas){
  this.canvas=canvas;const g=this.g=canvas.getContext('webgl2',{alpha:false,antialias:false,depth:true,powerPreference:'high-performance',preserveDrawingBuffer:false});
  if(!g)throw Error('WebGL 2 is unavailable. Enable hardware acceleration or try a current Chromium or Firefox.');
  const make=(v,f,n)=>{
   const build=(t,s)=>{const h=g.createShader(t);g.shaderSource(h,s);g.compileShader(h);if(!g.getShaderParameter(h,g.COMPILE_STATUS))throw Error(n+': '+g.getShaderInfoLog(h));return h};
   const a=build(g.VERTEX_SHADER,v),b=build(g.FRAGMENT_SHADER,f),p=g.createProgram();g.attachShader(p,a);g.attachShader(p,b);g.linkProgram(p);
   g.deleteShader(a);g.deleteShader(b);if(!g.getProgramParameter(p,g.LINK_STATUS))throw Error(n+': '+g.getProgramInfoLog(p));return {p,m:{}};
  };
  this.geom=make(geomV,geomF,'world material shader');this.shadow=make(geomV,shadowF,'world shadow shader');this.sky=make(triV,skyF,'sky shader');this.post=make(triV,postF,'composite shader');
  this.screenVAO=g.createVertexArray();this.meshes=new Map();this.colors=new Map();
  for(const shape of ['box','bevel','sphere','rock','cyl','cone','torus','wedge','leaf','bevel~','sphere~','rock~','cyl~','cone~','torus~','leaf~']){
   const src=mesh(shape.replace('~',''),shape.endsWith('~')),vao=g.createVertexArray(),vertices=g.createBuffer(),inst=g.createBuffer();
   g.bindVertexArray(vao);g.bindBuffer(g.ARRAY_BUFFER,vertices);g.bufferData(g.ARRAY_BUFFER,src,g.STATIC_DRAW);
   for(let j=0;j<2;j++){g.enableVertexAttribArray(j);g.vertexAttribPointer(j,3,g.FLOAT,false,24,j*12);}
   g.bindBuffer(g.ARRAY_BUFFER,inst);
   for(let j=0;j<4;j++){g.enableVertexAttribArray(j+2);g.vertexAttribPointer(j+2,4,g.FLOAT,false,64,j*16);g.vertexAttribDivisor(j+2,1);}
   this.meshes.set(shape,{vao,inst,count:src.length/6,cap:0});
  }
  this.banks=[new Map(),new Map()];
  for(const bank of this.banks)for(const k of this.meshes.keys())bank.set(k,{n:0,d:new Float32Array(256)});
  const info=g.getExtension('WEBGL_debug_renderer_info');this.software=info&&/swiftshader|llvmpipe|software renderer/i.test(g.getParameter(info.UNMASKED_RENDERER_WEBGL));
  this.hdr=!!g.getExtension('EXT_color_buffer_float');this.shadowSize=this.software?1024:Math.min(1536,g.getParameter(g.MAX_TEXTURE_SIZE)||1024);
  this.pools=[new Float32Array(32),new Float32Array(32)];this.poolRGB=[new Float32Array(24),new Float32Array(24)];
  this.shFB=g.createFramebuffer();this.shTex=g.createTexture();
  g.bindTexture(g.TEXTURE_2D,this.shTex);g.texStorage2D(g.TEXTURE_2D,1,g.DEPTH_COMPONENT24,this.shadowSize,this.shadowSize);
  g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MIN_FILTER,g.LINEAR);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MAG_FILTER,g.LINEAR);
  g.texParameteri(g.TEXTURE_2D,g.TEXTURE_WRAP_S,g.CLAMP_TO_EDGE);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_WRAP_T,g.CLAMP_TO_EDGE);
  g.texParameteri(g.TEXTURE_2D,g.TEXTURE_COMPARE_MODE,g.COMPARE_REF_TO_TEXTURE);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_COMPARE_FUNC,g.LEQUAL);
  g.bindFramebuffer(g.FRAMEBUFFER,this.shFB);g.framebufferTexture2D(g.FRAMEBUFFER,g.DEPTH_ATTACHMENT,g.TEXTURE_2D,this.shTex,0);g.drawBuffers([g.NONE]);g.readBuffer(g.NONE);
  this.shEnabled=g.checkFramebufferStatus(g.FRAMEBUFFER)===g.FRAMEBUFFER_COMPLETE;
  g.bindFramebuffer(g.FRAMEBUFFER,null);g.bindVertexArray(null);g.bindTexture(g.TEXTURE_2D,null);
  this.w=0;this.height=0;this.frame=0;this.stats={draws:0,instances:0,triangles:0,width:0,height:0};
  this._resize('high');
 }
 _u(p,n){return Object.hasOwn(p.m,n)?p.m[n]:p.m[n]=this.g.getUniformLocation(p.p,n)}
 _f(p,n,v){this.g.uniform1f(this._u(p,n),v)} _i(p,n,v){this.g.uniform1i(this._u(p,n),v)}
 _v2(p,n,a,b){this.g.uniform2f(this._u(p,n),a,b)}
 _v3(p,n,v){this.g.uniform3fv(this._u(p,n),v)}
 _v4(p,n,v){this.g.uniform4fv(this._u(p,n),v)}
 _mat(p,n,v){this.g.uniformMatrix4fv(this._u(p,n),false,v)}
 _bind(p){this.g.useProgram(p.p)}
 _tex(w,h,fmt,filter){const g=this.g,t=g.createTexture();g.bindTexture(g.TEXTURE_2D,t);g.texStorage2D(g.TEXTURE_2D,1,fmt,w,h);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MIN_FILTER,filter);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MAG_FILTER,filter);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_WRAP_S,g.CLAMP_TO_EDGE);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_WRAP_T,g.CLAMP_TO_EDGE);return t}
 _resize(q){
  const g=this.g,c=this.canvas, r=c.getBoundingClientRect();
  const dpr=Math.min(q==='low'?.78:1.45,window.devicePixelRatio||1);
  const W=Math.max(1,r.width||c.clientWidth||c.width||960),H=Math.max(1,r.height||c.clientHeight||c.height||540);
  const maxW=q==='low'?690:1500,maxH=q==='low'?430:980,sc=Math.min(dpr,maxW/W,maxH/H);
  const w=Math.max(1,Math.round(W*sc)),h=Math.max(1,Math.round(H*sc)); this.cssW=W;this.cssH=H;
  if(w===this.w&&h===this.height)return;
  this.w=w;this.height=h;this.canvas.width=w;this.canvas.height=h;
  if(this.sceneFB){g.deleteFramebuffer(this.sceneFB);g.deleteTexture(this.sceneTex);g.deleteTexture(this.sceneDepth)}
  this.sceneFB=g.createFramebuffer();g.bindFramebuffer(g.FRAMEBUFFER,this.sceneFB);
  this.sceneTex=this._tex(w,h,this.hdr?g.RGBA16F:g.RGBA8,g.LINEAR);this.sceneDepth=this._tex(w,h,g.DEPTH_COMPONENT24,g.NEAREST);
  g.framebufferTexture2D(g.FRAMEBUFFER,g.COLOR_ATTACHMENT0,g.TEXTURE_2D,this.sceneTex,0);
  g.framebufferTexture2D(g.FRAMEBUFFER,g.DEPTH_ATTACHMENT,g.TEXTURE_2D,this.sceneDepth,0);
  g.drawBuffers([g.COLOR_ATTACHMENT0]);
  if(g.checkFramebufferStatus(g.FRAMEBUFFER)!==g.FRAMEBUFFER_COMPLETE){
   if(this.hdr){this.hdr=false;this.w=0;return this._resize(q)}
   throw Error('FRACTURE could not initialize its scene framebuffer.');
  }
  g.bindFramebuffer(g.FRAMEBUFFER,null);g.bindTexture(g.TEXTURE_2D,null);
 }
 _color(v){
  if(v&&typeof v!=='string'&&v.length>=3)return v;
  if(this.colors.has(v))return this.colors.get(v);
  const str=typeof v==='string'?v.replace(/^#/,''):'a7a6a0';
  let arr; if(/^[a-f0-9]{3}$/i.test(str))arr=[...str].map(ch=>Math.pow(parseInt(ch,16)/15,2.2));
  else if(/^[a-f0-9]{6,8}$/i.test(str))arr=[0,2,4].map(i=>Math.pow(parseInt(str.slice(i,i+2),16)/255,2.2));
  else arr=[.39,.38,.36];
  if(this.colors.size<5000)this.colors.set(v,arr);return arr;
 }
 _selectPools(bank,commands,cam,focus,clip,wave,radii,low){
  if(!commands)return 0;
  const candidates=[], slots=this.pools[bank], rgb=this.poolRGB[bank], limit=low?4:8;
  for(const q of commands){
   if(!q||q[9]!==3||q[3]<-25)continue;
   const shortest=Math.min(q[4],q[5],q[6]),biggest=Math.max(q[4],q[5],q[6]);
   if(shortest<.095||biggest>1.65||biggest/shortest>5.2)continue;
   const [x,y,z]=[q[1],q[2],q[3]];
   if(Math.abs(x-cam.x)>19||Math.abs(y-cam.y)>13)continue;
   if(clip&&(Math.hypot((x-wave[0])/radii[0],(y-wave[1])/radii[1],(z-wave[2])/radii[2])-wave[3])*clip>.32)continue;
   const c=this._color(q[7]),b=Math.max(c[0],c[1],c[2]);if(b<.21)continue;
   const score=biggest*(.5+.5*b)/(1+Math.hypot(x-cam.x,y-cam.y,(z+1)*.56)*.126),rad=clamp(1.85+biggest*3.2,2.3,4.75);
   candidates.push({x,y,z,score,rad,c,str:clamp(.54+biggest*1.15,.55,1.33)});
  }
  candidates.sort((a,b)=>b.score-a.score);
  let n=0;
  for(const k of candidates){
   let ok=true;for(let j=0;j<n;j++)if(Math.hypot(k.x-slots[j*4],k.y-slots[j*4+1],k.z-slots[j*4+2])<1.05){ok=false;break;}
   if(!ok)continue;
   slots.set([k.x,k.y,k.z,k.rad],n*4);rgb.set(k.c.map(c=>c*k.str),n*3);
   if(++n===limit)break;
  }
  return n;
 }
 _planes(m){
  let p=[];for(let i=0;i<3;i++)for(let k=-1;k<=1;k+=2){
   let a=m[3]+k*m[i],b=m[7]+k*m[i+4],c=m[11]+k*m[i+8],d=m[15]+k*m[i+12];
   const n=Math.hypot(a,b,c)||1;p.push([a/n,b/n,c/n,d/n]);
  }return p;
 }
 _prepare(idx,commands,cam,planes,low){
  const bank=this.banks[idx];for(const group of bank.values())group.n=0;
  if(!commands)return;
  for(let i=0;i<commands.length;i++){
   const q=commands[i];if(!q||q.length<8)continue;
   const x=+q[1],y=+q[2],z=+q[3],sx=+q[4],sy=+q[5],sz=+q[6];
   if(!Number.isFinite(x+y+z+sx+sy+sz)||Math.min(Math.abs(sx),Math.abs(sy),Math.abs(sz))<.001)continue;
   const extent=Math.max(Math.abs(sx),Math.abs(sy),Math.abs(sz))*.90;
   const vX=30+Math.max(0,-z)*.78,vY=21+Math.max(0,-z)*.42;
   if(Math.abs(x-cam.x)>vX+extent||Math.abs(y-cam.y)>vY+extent||z>30+extent||z<-136-extent)continue;
   const rad=.59*Math.hypot(sx,sy,sz)+1.6;
   if(planes.some(k=>k[0]*x+k[1]*y+k[2]*z+k[3]<-rad))continue;
   const simpl=low||(z<-16&&extent<3.6)||(z<-28);
   const k=(simpl&&bank.get(q[0]+'~'))||bank.get(q[0])||bank.get('box');
   if(k.n*16+16>k.d.length){const b=new Float32Array(k.d.length*2);b.set(k.d);k.d=b;}
   const b=k.d,j=k.n++*16, rgb=this._color(q[7]);
   b[j]=x;b[j+1]=y;b[j+2]=z;b[j+3]=q[8]||0;
   b[j+4]=sx;b[j+5]=sy;b[j+6]=sz;b[j+7]=q[10]||0;
   b[j+8]=rgb[0];b[j+9]=rgb[1];b[j+10]=rgb[2];b[j+11]=q[9]||0;
   b[j+12]=q[11]||0;b[j+13]=(hash(Math.round(x*5)+Math.round(y*15)+Math.round(z*23))*97)%81;b[j+14]=0;b[j+15]=0;
  }
 }
 _draw(bank,shadow){
  const g=this.g;
  this.meshes.forEach((mesh,k)=>{
    const b=this.banks[bank].get(k);if(!b.n)return;
    g.bindVertexArray(mesh.vao);g.bindBuffer(g.ARRAY_BUFFER,mesh.inst);
    if(mesh.cap<b.n*16){mesh.cap=b.d.length;g.bufferData(g.ARRAY_BUFFER,mesh.cap*4,g.DYNAMIC_DRAW);}
    g.bufferSubData(g.ARRAY_BUFFER,0,b.d,0,b.n*16);
    g.drawArraysInstanced(g.TRIANGLES,0,mesh.count,b.n);this.stats.draws++;
    if(!shadow){this.stats.instances+=b.n;this.stats.triangles+=(mesh.count/3)*b.n;}
  });
 }
 _rayUni(p,v,eye,A,B,sun){this._v3(p,'u_eye',eye);this._v3(p,'u_rx',v.x);this._v3(p,'u_ry',v.y);this._v3(p,'u_rz',v.z);this._v2(p,'u_ap',A,B);this._v3(p,'u_sun',sun)}
 render({active,other=null,phase=0,cam={x:0,y:0},focus=[0,0,0],wave=null,echo=false,t=0,quality='high',reduced=false,theme=0}={}){
  const g=this.g;
  if(quality==='auto')quality=this.software?'low':'high';
  this._resize(quality);
  this.stats.width=this.w;this.stats.height=this.height;this.stats.draws=this.stats.instances=this.stats.triangles=0;
  const focus3=[focus[0]??cam.x,focus[1]??cam.y,focus[2]??0];
  let tx=Number(cam.x)||0, ty=Number(cam.y)||0, pitch=cam.pitch??0, zoom=cam.zoom??1;
  const ratio=this.w/this.height, fov=38*PI/180,B=Math.tan(fov/2),A=B*ratio;
  const eye=[tx+2.2,ty+2.58+pitch,20/zoom],target=[tx,ty,0],v=view(eye,target),vp=matmul(perspective(fov,ratio,VIEW_NEAR,VIEW_FAR),v.m);
  this.vp=vp;
  let showOther=!!(other&&(wave||echo)), wave4=[0,0,0,0], radii=[1,1,1.17], shear=[0,0], rim=0,clip0=0,crest=1;
  if(showOther){
   // + boundary clip = retain inside, - = retain outside. Both draws share one real depth buffer.
   if(wave){
    const age=clamp(wave.age??.22,0,1),face=(wave.facing??wave.face??1)<0?-1:1;
    wave4=[wave.x??focus3[0],wave.y??focus3[1],wave.z??0,Math.max(.001,wave.radius??0)];
    radii=[1.06+.23*age,.97+.08*age,1.16+.16*age];
    shear=reduced?[0,0]:[face*.16*(1-.39*age),-face*.13*(1-.47*age)];
    clip0=phase===wave.from?-1:1;rim=(reduced?.49:1.)*(1-.6*age);crest=(reduced?.64:1.)*(1-.37*age);
   }else {wave4=[focus3[0],focus3[1]+.25,focus3[2],5.7];clip0=-1;rim=reduced?.26:.52;crest=.57;}
  }
  const sun=nrm([-.48,.79,.38]),ss=view(sun.map(x=>x*34),[0,0,0]);
  const span=18, texel=2*span/this.shadowSize, lightTarget=[tx,ty,0];
  const px=dot(lightTarget,ss.x),py=dot(lightTarget,ss.y);
  const snapX=Math.round(px/texel)*texel-px,snapY=Math.round(py/texel)*texel-py;
  const stable=lightTarget.map((x,i)=>x+ss.x[i]*snapX+ss.y[i]*snapY);
  const sv=view(stable.map((x,i)=>x+sun[i]*34),stable),svp=matmul(ortho(span,.1,78),sv.m);
  const planes=this._planes(vp);
  const pool0=this._selectPools(0,active,cam,focus3,clip0,wave4,radii,quality==='low');
  const pool1=showOther?this._selectPools(1,other,cam,focus3,-clip0,wave4,radii,quality==='low'):0;
  this._prepare(0,active,cam,planes,quality==='low');if(showOther)this._prepare(1,other,cam,planes,quality==='low');
  const boundaries=(p,shadow)=>{
   this._v4(p,'u_wave',wave4);this._v3(p,'u_radii',radii);this._v2(p,'u_waveShear',shear[0],shear[1]);
   const set=(i,count,cl,phaseNow)=>{
    this._f(p,'u_clip',cl);
    if(!shadow){this._f(p,'u_phase',phaseNow);this._i(p,'u_poolCount',count);if(count){this._v4(p,'u_pool[0]',this.pools[i]);this._v3(p,'u_poolRGB[0]',this.poolRGB[i]);}}
    this._draw(i,shadow);
   };
   set(0,pool0,clip0,phase);if(showOther)set(1,pool1,-clip0,1-phase);
  };
  g.activeTexture(g.TEXTURE1);g.bindTexture(g.TEXTURE_2D,null);g.activeTexture(g.TEXTURE0);g.bindTexture(g.TEXTURE_2D,null);
  const shadows=this.shEnabled&&quality!=='low';
  if(shadows){
   g.bindFramebuffer(g.FRAMEBUFFER,this.shFB);g.viewport(0,0,this.shadowSize,this.shadowSize);g.enable(g.DEPTH_TEST);g.depthMask(true);g.depthFunc(g.LEQUAL);
   g.clear(g.DEPTH_BUFFER_BIT);g.disable(g.CULL_FACE);g.enable(g.POLYGON_OFFSET_FILL);g.polygonOffset(1.25,2.0);
   this._bind(this.shadow);this._mat(this.shadow,'u_vp',svp);boundaries(this.shadow,true);g.disable(g.POLYGON_OFFSET_FILL);
  }
  g.bindFramebuffer(g.FRAMEBUFFER,this.sceneFB);g.viewport(0,0,this.w,this.height);g.depthMask(true);g.clearColor(0,0,0,1);g.clear(g.COLOR_BUFFER_BIT|g.DEPTH_BUFFER_BIT);
  g.disable(g.DEPTH_TEST);g.disable(g.CULL_FACE);g.depthMask(false);
  this._bind(this.sky);g.bindVertexArray(this.screenVAO);this._rayUni(this.sky,v,eye,A,B,sun);this._f(this.sky,'u_phase',wave&&showOther?(phase===wave.from?phase+(1-2*phase)*clamp(wave4[3]/21,0,1):1-phase+(2*phase-1)*clamp(wave4[3]/21,0,1)):phase);this._f(this.sky,'u_t',t);
  g.drawArrays(g.TRIANGLES,0,3);this.stats.draws++;
  g.enable(g.DEPTH_TEST);g.depthMask(true);g.depthFunc(g.LEQUAL);
  this._bind(this.geom);this._mat(this.geom,'u_vp',vp);this._mat(this.geom,'u_shVp',svp);
  this._v3(this.geom,'u_eye',eye);this._v3(this.geom,'u_sun',sun);this._v3(this.geom,'u_focus',focus3);this._f(this.geom,'u_t',t);this._f(this.geom,'u_sh',shadows?1:0);this._f(this.geom,'u_q',quality==='low'?0:1);this._f(this.geom,'u_shadowPx',1/this.shadowSize);this._f(this.geom,'u_crest',crest);
  g.activeTexture(g.TEXTURE0);g.bindTexture(g.TEXTURE_2D,this.shTex);this._i(this.geom,'u_shadow',0);
  boundaries(this.geom,false);
  g.bindFramebuffer(g.FRAMEBUFFER,null);g.viewport(0,0,this.w,this.height);g.disable(g.DEPTH_TEST);g.depthMask(false);
  this._bind(this.post);g.bindVertexArray(this.screenVAO);this._rayUni(this.post,v,eye,A,B,sun);
  g.activeTexture(g.TEXTURE0);g.bindTexture(g.TEXTURE_2D,this.sceneTex);this._i(this.post,'u_tex',0);
  g.activeTexture(g.TEXTURE1);g.bindTexture(g.TEXTURE_2D,this.sceneDepth);this._i(this.post,'u_depth',1);
  g.activeTexture(g.TEXTURE2);g.bindTexture(g.TEXTURE_2D,this.shTex);this._i(this.post,'u_lightAtlas',2);this._mat(this.post,'u_lightVP',svp);this._f(this.post,'u_hasSh',shadows?1:0);this._f(this.post,'u_theme',theme);
  this._v2(this.post,'u_px',1/this.w,1/this.height);this._v2(this.post,'u_depthRange',VIEW_NEAR,VIEW_FAR);this._v4(this.post,'u_wave',wave4);this._v3(this.post,'u_radii',radii);this._v2(this.post,'u_waveShear',shear[0],shear[1]);
  this._f(this.post,'u_t',t);this._f(this.post,'u_rim',rim);this._f(this.post,'u_phase',phase);this._f(this.post,'u_quality',quality==='low'?0:1);
  g.drawArrays(g.TRIANGLES,0,3);this.stats.draws++;this.frame++;
 }
 project(x,y,z=0){
  if(Array.isArray(x)){z=x[2]||0;y=x[1];x=x[0];}
  const m=this.vp;if(!m)return [0,0,-1];
  const d=m[3]*x+m[7]*y+m[11]*z+m[15];if(d<=0)return [0,0,-1];
  return [(m[0]*x+m[4]*y+m[8]*z+m[12])/d*this.cssW*.5+this.cssW*.5, (1-(m[1]*x+m[5]*y+m[9]*z+m[13])/d)*this.cssH*.5,d];
 }
}
window.FractureRenderer=FractureRenderer;
})();
