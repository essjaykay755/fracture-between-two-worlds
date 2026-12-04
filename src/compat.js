/* FRACTURE / software perspective fallback for environments without WebGL2.
   Rasterizes the same authored 3D command stream, using depth-sorted surfaces.
   Model silhouettes and local phase changes remain three dimensional. */
(() => {
'use strict';
const TAU=Math.PI*2, min=Math.min,max=Math.max,mix=(a,b,t)=>a+(b-a)*t, cap=(x,a,b)=>min(b,max(a,x));
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]];
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
function unit(v){const n=Math.hypot(v[0],v[1],v[2])||1;return [v[0]/n,v[1]/n,v[2]/n]}
const normal=(a,b,c)=>unit(cross(sub(b,a),sub(c,a)));
const SUN=unit([-.48,.79,.38]),FILL=unit([.5,.12,1]);
const cloud=i=>{const x=Math.sin(i*122.347+.171)*43758.11;return x-Math.floor(x)};
const src={};
function vertices(shape){
 if(src[shape])return src[shape];
 const key=shape,lod=shape.endsWith('~');
 if(lod)shape=shape.slice(0,-1);
 const f=[],face=(...v)=>{const p=v[0],n=normal(p,v[1],v[2]);if(dot(n,n)>0)f.push({v,n,c:v.reduce((a,b)=>a.map((x,i)=>x+b[i]/v.length),[0,0,0])});};
 if(shape==='box'||shape==='bevel'){
  const a=.5,b=shape==='bevel'?.394:.5;
  for(let ax=0;ax<3;ax++)for(const si of [-1,1]){
   const u=(ax+1)%3,w=(ax+2)%3,g=(x,y,h=0)=>{const p=[0,0,0];p[ax]=si*(a-h);p[u]=x;p[w]=si*y;return p;};
   face(g(-b,-b),g(b,-b),g(b,b),g(-b,b)); if(shape==='box')continue;
   // Three narrow front-facing chamfers meeting the adjacent face's chamfer.
   face(g(-b,b),g(b,b),g(b,a,a-b),g(-b,a,a-b));
   face(g(b,-b),g(b,a,a-b),g(b,b),g(b,-b)); // zero area is rejected
   // All 12 chamfer bands and 8 tips are assembled once below.
  }
  if(shape==='bevel'){
   // The core faces already exist; rebuild bevels without overlaps.
   f.length=0;
   for(let ax=0;ax<3;ax++)for(const si of [-1,1]){
    const u=(ax+1)%3,w=(ax+2)%3,g=(x,y)=>{const p=[0,0,0];p[ax]=a*si;p[u]=x;p[w]=y*si;return p};
    face(g(-b,-b),g(b,-b),g(b,b),g(-b,b));
   }
   const out=(p,q,r,s)=>{const n=normal(p,q,r),cent=p.map((x,i)=>(x+q[i]+r[i])/3);if(dot(n,cent)>=0){if(s)face(p,q,r,s);else face(p,q,r)}else if(s)face(s,r,q,p);else face(r,q,p)};
   for(let co=0;co<3;co++)for(const a1 of [-1,1])for(const b1 of [-1,1]){
    const u=(co+1)%3,w=(co+2)%3,g=(x,y,z)=>{const p=[0,0,0];p[co]=x;p[u]=y*a1;p[w]=z*b1;return p;};
    out(g(-b,a,b),g(b,a,b),g(b,b,a),g(-b,b,a));
   }
   for(const x of [-1,1])for(const y of [-1,1])for(const z of [-1,1])out([a*x,b*y,b*z],[b*x,a*y,b*z],[b*x,b*y,a*z]);
  }
 }else if(shape==='cyl'||shape==='cone'){
  const n=lod?5:8,r=shape==='cone'?0:.5;
  const t=[],b=[];
  for(let i=0;i<n;i++){
   const a=i*TAU/n,b1=(i+1)*TAU/n,ca=Math.cos(a),sa=Math.sin(a),cb=Math.cos(b1),sb=Math.sin(b1),
    A=[ca*.5,-.5,sa*.5],B=[cb*.5,-.5,sb*.5],C=[cb*r,.5,sb*r],D=[ca*r,.5,sa*r];
   if(r)face(A,D,C,B);else face(A,D,B);
   t.unshift(D);b.push(A);
  }
  if(r)face(...t);face(...b);
 }else if(shape==='torus'){
  const n=lod?7:14,m=lod?3:4,g=(i,j)=>{const a=i*TAU/n,b=j*TAU/m,r=.36+Math.cos(b)*.14;return [r*Math.cos(a),r*Math.sin(a),Math.sin(b)*.5];};
  for(let i=0;i<n;i++)for(let j=0;j<m;j++)face(g(i,j),g(i+1,j),g(i+1,j+1),g(i,j+1));
 }else if(shape==='rock'||shape==='sphere'||shape==='leaf'){
  const n=lod?5:shape==='leaf'?4:6,m=lod?2:3,g=(i,j)=>{const a=i*Math.PI/m,b=(j%n)*TAU/n,s=Math.sin(a),
   r=shape==='rock'?(1+(cloud((i===0||i===m?0:j%n)+23*i)-.5)*.34):1,w=shape==='leaf'?Math.sqrt(s):1;
   return [s*Math.cos(b)*.5*r*w,Math.cos(a)*.5*r,s*Math.sin(b)*.5*r*w];};
  for(let i=0;i<m;i++)for(let j=0;j<n;j++){const a=g(i,j),b=g(i,j+1),c=g(i+1,j+1),d=g(i+1,j);
   if(i===0)face(a,c,d);else if(i===m-1)face(a,b,c);else face(a,b,c,d);
  }
 }else{
  const a=[-.5,-.5,-.5],b=[.5,-.5,-.5],c=[.5,.5,-.5],d=[-.5,-.5,.5],e=[.5,-.5,.5],f=[.5,.5,.5];face(a,c,b);face(d,e,f);face(a,b,e,d);face(b,c,f,e);face(c,a,d,f);
 }
 // Deduplicate vertices shared between faces to avoid repeat world transforms.
 const v=[],dic=new Map();
 for(const p of f){p.ind=p.v.map(q=>{const k=q.map(i=>i.toFixed(7)).join();if(!dic.has(k)){dic.set(k,v.length);v.push(q);}return dic.get(k)});delete p.v;}
 return src[key]={f,v};
}
function color(a){
 if(a&&typeof a!=='string'&&a.length>=3)return [max(0,a[0])**.4545*255,max(0,a[1])**.4545*255,max(0,a[2])**.4545*255];
 if(typeof a==='string'){
  const h=a.replace(/^#/,'');if(/^[0-9a-f]{3}$/i.test(h))return [...h].map(x=>parseInt(x,16)*17);
  if(/^[0-9a-f]{6,8}$/i.test(h))return [0,2,4].map(i=>parseInt(h.slice(i,i+2),16));
 }
 return [162,159,151];
}
const rgb=(r,g,b)=>'rgb('+cap(r|0,0,255)+','+cap(g|0,0,255)+','+cap(b|0,0,255)+')';
function mixRGB(a,b,f){return [mix(a[0],b[0],f),mix(a[1],b[1],f),mix(a[2],b[2],f)];}
class FractureCompat{
 constructor(canvas){
  this.canvas=canvas;this.c=canvas.getContext('2d',{alpha:false,desynchronized:true});
  if(!this.c)throw Error('Could not initialize the 3D compatibility renderer.');
  this.palette=new Map();this.instances=new WeakMap();this.geometry=[];this.stats={draws:0,instances:0,triangles:0,width:0,height:0};this.compatibility=true;
 }
 _resize(){
  const r=this.canvas.getBoundingClientRect(),W=Math.max(1,r.width||this.canvas.clientWidth||960),H=Math.max(1,r.height||this.canvas.clientHeight||540);this.cssW=W;this.cssH=H;
  const s=Math.min(1,866/W,522/H),w=Math.max(1,Math.round(W*s)),h=Math.max(1,Math.round(H*s));
  if(this.canvas.width!==w||this.canvas.height!==h){this.canvas.width=w;this.canvas.height=h;}
  this.w=w;this.h=h;
 }
 _cam(cam){
  const x=Number(cam.x)||0,y=Number(cam.y)||0;
  this.eye=[x+2.2,y+2.58+(cam.pitch||0),20/(cam.zoom??1)];this.z=unit(sub(this.eye,[x,y,0]));this.x=unit(cross([0,1,0],this.z));this.y=cross(this.z,this.x);this.focal=this.h*.5/Math.tan(38*Math.PI/360);
 }
 _view(v){const o=sub(v,this.eye);return [dot(this.x,o),dot(this.y,o),-dot(this.z,o)];}
 _pix(v){return [this.w*.5+v[0]*this.focal/v[2],this.h*.5-v[1]*this.focal/v[2]];}
 project(x,y,z=0){
  if(Array.isArray(x)){z=x[2]||0;y=x[1];x=x[0];}
  if(!this.eye)return [0,0,-1];const v=this._view([x,y,z]);if(v[2]<=0)return [0,0,-1];const p=this._pix(v);
  return [p[0]*this.cssW/this.w,p[1]*this.cssH/this.h,v[2]];
 }
 _clip(points,evalF,curved=false){
  const out=[];
  for(let j=0;j<points.length;j++){
   const a=points[j],b=points[(j+1)%points.length],fa=evalF(a),fb=evalF(b);
   if(fa>=0)out.push(a);
   if((fa>=0)!==(fb>=0)){
    // Scalar interpolation is exact for the near plane and approximates the ellipsoid locally.
    const k=curved?curved(a,b,fa/(fa-fb)):fa/(fa-fb);
    out.push([mix(a[0],b[0],k),mix(a[1],b[1],k),mix(a[2],b[2],k)]);
   }
  }
  return out;
 }
 _col(base,n,dep,phase,mat,seed,near=false,world=null,lights=null){
  const sun=max(0,dot(n,SUN)),fill=max(0,dot(n,FILL)),up=(n[1]+1)*.5;
  const v=mat===3?1.33:.53+sun*.43+fill*.13+up*.10;
  let r=base[0]*(v*(phase?.82:1.12)),g=base[1]*(v*(phase?.92:1.04)),b=base[2]*(v*(phase?1.13:.82));
  if(mat===1||mat===7){const spec=(fill*.66+up*.35)**3*(mat===1?48:34);r+=spec*(phase?.66:1);g+=spec;b+=spec*(phase?1:.58);}
  if(mat===4){const fr=(1-max(0,fill))**2;r+=fr*15;g+=fr*32;b+=fr*38;}
  if(mat===3){r=max(r,base[0]);g=max(g,base[1]);b=max(b,base[2]);}
  if(world&&lights&&mat!==3&&mat!==6){
   for(const l of lights){
    const dx=l[0]-world[0],dy=l[1]-world[1],dz=l[2]-world[2],rr=l[3],d=dx*dx+dy*dy+dz*dz;
    if(d>rr||dy<-1.15)continue;const a=1-d/rr,inc=.24+.76*max(0,(dx*n[0]+dy*n[1]+dz*n[2])/Math.sqrt(max(.01,d)));
    const amp=inc*a*a/(1+d*.24)*.27;
    r+=l[4]*amp;g+=l[5]*amp;b+=l[6]*amp;
   }
  }
  if(near){r+=phase?26:23;g+=phase?43:40;b+=phase?62:35;}
  if(mat===0||mat===2||mat===6){const text=.95+seed*.10;r*=text;g*=text;b*=text;}
  let fog=cap(1-Math.exp(-max(0,dep-17.)*(phase?.029:.020)),0,.94)*(mat===3?.55:1.);
  const h=phase?[47,63,104]:[102,128,107],valley=world?max(0,10-Math.abs(world[1]+2.5))*.016:0;
  fog=min(.97,fog+valley*(mat===3?.09:.27)*Math.min(1,max(0,dep-19)*.09));
  return rgb(mix(r,h[0],fog),mix(g,h[1],fog),mix(b,h[2],fog));
 }
 _lamps(commands,cam){
  const pool=[];if(!commands)return pool;
  for(const q of commands){
   if(!q||q[9]!==3||q[3]<-20||Math.abs(q[1]-cam.x)>14||Math.abs(q[2]-cam.y)>10)continue;
   const sh=min(q[4],q[5],q[6]),lg=max(q[4],q[5],q[6]);if(sh<.105||lg>1.4||lg/sh>5)continue;
   const c=color(q[7]);if(max(...c)<145)continue;
   pool.push({q,c,s:lg/(1+Math.hypot(q[1]-cam.x,q[2]-cam.y,q[3]+1)*.16)});
  }
  pool.sort((a,b)=>b.s-a.s);const lights=[];
  for(const {q,c} of pool){if(lights.some(z=>Math.hypot(z[0]-q[1],z[1]-q[2],z[2]-q[3])<1.25))continue;
   const r=2.3+min(1,max(q[4],q[5],q[6]))*1.8; lights.push([q[1],q[2],q[3],r*r,...c]);
   if(lights.length===5)break;
  }return lights;
 }
 _add(commands,phase,clip,pivot,radius,cam,profile){
  if(!commands)return;const out=this.geometry, lights=this._lamps(commands,cam);
  const [rx,ry,rz,shy,shz]=profile, rd2=radius*radius;
  const sDist=p=>{const y=p[1]-pivot[1],z=p[2]-pivot[2],x=(p[0]-pivot[0]-y*shy-z*shz)/rx,Y=y/ry,Z=z/rz;return x*x+Y*Y+Z*Z-rd2;};
  const intersect=(a,b,fallback)=>{
   const ay=a[1]-pivot[1],az=a[2]-pivot[2],ax=(a[0]-pivot[0]-ay*shy-az*shz)/rx,A=ay/ry,B=az/rz;
   const dy=b[1]-a[1],dz=b[2]-a[2],dx=(b[0]-a[0]-dy*shy-dz*shz)/rx,D=dy/ry,E=dz/rz;
   const aa=dx*dx+D*D+E*E,bb=ax*dx+A*D+B*E,cc=ax*ax+A*A+B*B-rd2,h=bb*bb-aa*cc;
   return aa>1e-9&&h>=0?cap((-bb+(cc>0?-1:1)*Math.sqrt(h))/aa,0,1):fallback;
  };
  for(let i=0;i<commands.length;i++){
   const q=commands[i];if(!q||q.length<8)continue;
   const x=+q[1],y=+q[2],z=+q[3],sx=+q[4],sy=+q[5],sz=+q[6];
   if(!Number.isFinite(x+y+z+sx+sy+sz)||Math.min(Math.abs(sx),Math.abs(sy),Math.abs(sz))<.001)continue;
   const e=Math.hypot(sx,sy,sz)*.5,dep=this._view([x,y,z]);if(dep[2]+e<.15||dep[2]-e>125)continue;
   if(Math.abs(dep[0])>dep[2]*this.w/(2*this.focal)+e*1.43||Math.abs(dep[1])>dep[2]*this.h/(2*this.focal)+e*1.35)continue;
   let base,colorKey=q[7];if(typeof colorKey==='string'){base=this.palette.get(colorKey);if(!base){base=color(colorKey);this.palette.set(colorKey,base);}}else base=color(colorKey);
   let needClip=false;
   if(clip){const d=sDist([x,y,z]),margin=e*1.25;
    if(clip>0&&d>(2*radius+margin)*margin)continue;
    if(clip<0&&radius>margin&&d<(margin-2*radius)*margin)continue;
    needClip=Math.abs(d)<(2*radius+margin)*margin;
   }
   const mat=q[9]||0,px=Math.max(Math.abs(sx),Math.abs(sy),Math.abs(sz))*this.focal/Math.max(1,dep[2]);
   const far=z<-11;
   if(px<(mat===3?.68:far?2.9:1.5))continue;
   const nearLeaf=q[0]==='leaf' || (mat===5&&q[0]==='sphere');
   if(px<(far?6.3:4.8)||(px<(far?43:23)&&nearLeaf)){
    if(needClip&&sDist([x,y,z])*clip>0)continue;
    const p=this._pix(dep),r=max(.55,px*.41),c=this._col(base,[0,.3,1],dep[2],phase,mat,.45);
    const smallLeaf=nearLeaf;
    if(smallLeaf){const ry=max(.6,Math.abs(sy)*this.focal/dep[2]*.48),rx=max(.55,Math.abs(sx)*this.focal/dep[2]*.53),A=q[8]||0,co=Math.cos(A),si=Math.sin(A);out.push({d:dep[2],p:[[-rx,0],[0,-ry],[rx,0],[0,ry]].map(([x,y])=>[p[0]+x*co+y*si,p[1]-x*si+y*co]),c});}
    else out.push({d:dep[2],p:[[p[0]-r,p[1]-r],[p[0]+r,p[1]-r],[p[0]+r,p[1]+r],[p[0]-r,p[1]+r]],c});continue;
   }
   let shape=q[0];
   if(px<(far?145:103)&&shape==='bevel')shape='box';
   else if(px<13&&shape==='torus')shape='rock';
   if(['rock','leaf','sphere','cyl','cone','torus'].includes(shape)&&((far&&px<150)||px<30))shape+='~';
   const {v,f}=vertices(shape),objLights=[];
   if(mat!==6&&mat!==3)for(const l of lights){
     const dx=l[0]-x,dy=l[1]-y,dz=l[2]-z,r=Math.sqrt(l[3])+e;
     if(dx*dx+dy*dy+dz*dz<r*r)objLights.push(l);
   }
   const az=q[8]||0, ax=q[10]||0, ay=q[11]||0, stored=z<-1.4?this.instances.get(q):null;
   let tr=stored;
   if(!tr||tr.shape!==shape||tr.x!==x||tr.y!==y||tr.z!==z||tr.sx!==sx||tr.sy!==sy||tr.sz!==sz||tr.ax!==ax||tr.ay!==ay||tr.az!==az){
    const ca=Math.cos(ax),sa=Math.sin(ax),cb=Math.cos(ay),sb=Math.sin(ay),cc=Math.cos(az),sc=Math.sin(az);
    function rotate(a,b,c){const by=b*ca-c*sa,cz=b*sa+c*ca,xx=a*cb+cz*sb;return [xx*cc-by*sc,xx*sc+by*cc,-a*sb+cz*cb]}
    function worldPoint(o){const p=rotate(o[0]*sx,o[1]*sy,o[2]*sz);return [p[0]+x,p[1]+y,p[2]+z]}
    tr={shape,x,y,z,sx,sy,sz,ax,ay,az,world:v.map(worldPoint),norm:f.map(p=>unit(rotate(p.n[0]/sx,p.n[1]/sy,p.n[2]/sz))),center:f.map(p=>worldPoint(p.c)),seed:cloud(i*7+x*.18+y*13+z*.41)};
    if(z<-1.4)this.instances.set(q,tr);
   }
   const world=tr.world,vp=world.map(p=>this._view(p)),sr=tr.seed;
   for(let k=0;k<f.length;k++){
    const p=f[k],first=world[p.ind[0]],n=tr.norm[k];
    if(dot(n,sub(this.eye,first))<.0001)continue;
    let pieces=[p.ind.map(l=>vp[l])],near=false;
    if(needClip){
     let ww=p.ind.map(l=>world[l]);let count=0;for(const j of ww)if(sDist(j)*clip<=0)count++;
     const test=v=>-clip*sDist(v);
     const big=px>32, samples=big||count<ww.length;
     const mid=samples?ww.reduce((a,b)=>a.map((x,i)=>x+b[i]/ww.length),[0,0,0]):null;
     const midIn=!mid||test(mid)>=0;
     let mids=null,crosses=false;
     if(big){
      mids=ww.map((a,j)=>a.map((x,k)=>(x+ww[(j+1)%ww.length][k])*.5));
      for(let j=0;j<ww.length;j++)if((test(mids[j])>=0)!==(test(ww[j])>=0)){crosses=true;break}
     }
     if(count<ww.length||!midIn||crosses){
      near=true;
      if(!count&&!midIn&&!crosses)continue;
      // Independent triangles allow the old side to retain disconnected patches around
      // a concave bite. Edge midpoints expose intersections invisible at page vertices.
      if(ww.length>2&&(big||(!count&&midIn))){
       pieces=[];
       const ring=mids?ww.flatMap((z,j)=>[z,mids[j]]):ww;
       for(let j=0;j<ring.length;j++){
        const a=this._clip([mid,ring[j],ring[(j+1)%ring.length]],test,intersect);
        if(a.length>=3)pieces.push(a.map(z=>this._view(z)));
       }
      }else{
       ww=this._clip(ww,test,intersect);if(ww.length<3)continue; pieces=[ww.map(j=>this._view(j))];
      }
     }
    }
    const wp=tr.center[k];
    for(let vv of pieces){
     if(vv.some(j=>j[2]<.22)){vv=this._clip(vv,j=>j[2]-.22);if(vv.length<3)continue;}
     const p2=vv.map(j=>this._pix(j));
     let xa=Infinity,xb=-Infinity,ya=Infinity,yb=-Infinity,d=0;
     for(let l=0;l<p2.length;l++){xa=min(xa,p2[l][0]);xb=max(xb,p2[l][0]);ya=min(ya,p2[l][1]);yb=max(yb,p2[l][1]);d+=vv[l][2]}
     if(xb<-.8||yb<-.8||xa>this.w+.8||ya>this.h+.8||(xb-xa<.27&&yb-ya<.27))continue;
     d/=p2.length;out.push({d,p:p2,c:this._col(base,n,d,phase,mat,(sr+(k%9)*.115)%1,near,wp,objLights)});
    }
   }
   this.stats.instances++;
  }
 }
 _sky(p,t,cam){
  const c=this.c,w=this.w,h=this.h,g=c.createLinearGradient(0,0,0,h);
  g.addColorStop(0,p?'#1e2445':'#2d4a59');g.addColorStop(.59,p?'#475576':'#768474');g.addColorStop(1,p?'#66748a':'#888c68');
  c.fillStyle=g;c.fillRect(0,0,w,h);
  const rad=w*.44,x=w*.20,y=h*.15,light=c.createRadialGradient(x,y,0,x,y,rad);
  light.addColorStop(0,p?'#aaa9d27d':'#ffdf9988');light.addColorStop(1,p?'#7f7ab500':'#f2bd6e00');c.fillStyle=light;c.fillRect(0,0,w,h);
  for(let j=0;j<29;j++){const a=cloud(41*j+19),b=cloud(181*j+13),y=(.06+b*.47)*h,dx=(((a*w*1.4+(cam.x||0)*-1.7+t*.9)% (w*1.4))+w*1.4)%(w*1.4)-w*.24,rx=(.04+cloud(89*j)*.14)*w,ry=(.009+cloud(j*100)*.020)*h;
   c.beginPath();c.ellipse(dx,y,rx,ry,0,0,TAU);c.fillStyle=p?'#b6c2e00d':'#fbeed219';c.fill();
  }
 }
 render({active,other=null,phase=0,cam={x:0,y:0},focus=[0,0,0],wave=null,echo=false,t=0,quality='low',reduced=false,theme}={}){
  this._resize();this._cam(cam);this.stats.width=this.w;this.stats.height=this.h;this.stats.draws=this.stats.instances=this.stats.triangles=0;
  this.geometry.length=0;
  const layer=!!other&&(wave||echo),foc=focus||[0,0,0],pivot=wave?[wave.x??foc[0],wave.y??foc[1],wave.z??foc[2]??0]:[foc[0],foc[1]+.25,foc[2]??0],radius=wave?max(.001,wave.radius??.001):5.7;
  const clip=layer?(wave?(phase===wave.from?-1:1):-1):0;
  const skyPhase=wave&&layer?(radius<16?wave.from:1-wave.from):phase;
  this._sky(skyPhase,t,cam);
  const age=cap(wave?.age??.22,0,1),face=(wave?.facing??wave?.face??1)<0?-1:1;
  const profile=wave?[1.06+.23*age,.97+.08*age,1.16+.16*age,reduced?0:face*.16*(1-.39*age),reduced?0:-face*.13*(1-.47*age)]:[1,1,1.17,0,0];
  this._add(active,phase,clip,pivot,radius,cam,profile);if(layer)this._add(other,1-phase,-clip,pivot,radius,cam,profile);
  this.geometry.sort((a,b)=>b.d-a.d);
  const c=this.c;
  for(const q of this.geometry){
   c.fillStyle=q.c;c.beginPath();c.moveTo(q.p[0][0],q.p[0][1]);for(let k=1;k<q.p.length;k++)c.lineTo(q.p[k][0],q.p[k][1]);c.closePath();c.fill();
  }
  this.stats.draws=this.geometry.length;
  const v=c.createRadialGradient(this.w*.5,this.h*.47,this.w*.22,this.w*.5,this.h*.47,this.w*.63);
  v.addColorStop(0,'#0c192200');v.addColorStop(1,phase?'#07071862':'#111c235e');c.fillStyle=v;c.fillRect(0,0,this.w,this.h);
 }
}
window.FractureCompat=FractureCompat;
})();
