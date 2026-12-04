/* FRACTURE environment kit. A shared geographical skeleton receives a different
   architectural state on each side of the fracture. All geometry is primitive mesh
   composition, material variation, world-space parallax and seeded detailing. */
const FR_ART_MOTION=new WeakMap();
// Mask overlapping structural runs at the same height, without touching the
// collider data. Shared footing owns the overlap, then the earlier authored run.
function frRenderSupports(supports){
 return supports.flatMap((o,i)=>{
  if(o.gate)return [o];
  const rank=(o.mask??3)===3?1:0;
  let spans=[[o.x,o.x+o.w]];
  for(let j=0;j<supports.length&&spans.length;j++){
   if(i===j)continue;
   const p=supports[j],other=(p.mask??3)===3?1:0;
   if(p.gate||other<rank||other===rank&&j>i||Math.abs(p.y-o.y)>.0015||(p.h>=1)!==(o.h>=1))continue;
   const left=p.x,right=left+p.w;
   if(left>=o.x+o.w-.0001||right<=o.x+.0001)continue;
   spans=spans.flatMap(([x,y])=>left>=y||right<=x?[[x,y]]:[[x,Math.max(x,left)],[Math.min(y,right),y]]).filter(([x,y])=>y-x>.055);
  }
  if(spans.length===1&&spans[0][0]===o.x&&spans[0][1]===o.x+o.w)return [o];
  return spans.map(([x,y])=>({...o,x,w:y-x}));
 });
}
function buildArt(room,phase){
 'use strict';
 const A=[], motion=[], q=phase?1:0,W=room.w||50, id=room.id|0, theme=([0,1,2,2,5,5,3,3,4,4,2,3][id]??room.theme)|0,PI=Math.PI,TAU=PI*2,rand=(i)=>{
 let n=(i*0x6ed9eba1+id*0x9e3779b9)|0;n=Math.imul(n^(n>>>16),0x45d9f3b);n=Math.imul(n^(n>>>16),0x45d9f3b);return ((n^(n>>>16))>>>0)/4294967296;
 };
 const pal=[
 ['#354d45','#527262','#7c9780','#a2ac89','#beb88e','#b0945d','#d3b36e','#eff4a5','#1b4938','#46704c','#7f975a','#153936','#718e7a','#97b5a2','#f0d39a'],
 ['#273e2f','#3b5740','#697f51','#9ca47b','#b0a27b','#856b40','#ad995a','#d2eea1','#173e33','#3e6441','#688b49','#1a3d39','#587a68','#84ab90','#ecdf95'],
 ['#294945','#4e776c','#769b8b','#b8bca3','#a9aa8f','#947752','#c2a675','#9beaf0','#204b47','#326656','#668e67','#174452','#629bac','#9ebbb0','#e3d4ad'],
 ['#46534b','#697a68','#9ca789','#c7c3a2','#d2b388','#ac7e55','#ccad6c','#f9db88','#285345','#487e61','#729776','#244947','#8ca897','#acbeb0','#ffe9b2'],
 ['#344d44','#496053','#7c957a','#a9b69a','#ccbfa1','#a9976e','#d4c695','#92f5c9','#204e47','#386754','#6b9578','#205653','#669797','#96c2b3','#fdf0ba'],
 ['#423e38','#635247','#8b6d54','#ac9877','#c4af81','#b8824b','#d8a95f','#ffbb65','#3d5148','#587261','#799175','#58423b','#867063','#a9927a','#feeb9f'],
 ],dead=[
 ['#252735','#353a48','#5b5b65','#828799','#a5a7af','#79655c','#988073','#f3b8dd','#302c42','#51445d','#735676','#222239','#59566d','#868499','#ffe4c9'],
 ['#272934','#38394a','#5c5b67','#7c7883','#a39b9f','#6f5d63','#978174','#deb8eb','#33263d','#58425f','#765778','#282337','#62516d','#928097','#ffe7d3'],
 ['#252e3a','#414d5d','#65707d','#8f9bad','#a4a8af','#6e646b','#9a848a','#a8ddf4','#26334a','#39495e','#56687c','#222c46','#516b85','#899db6','#e5d6d4'],
 ['#302e3d','#4b4956','#696775','#9592a1','#b6a6a5','#85706a','#aa8879','#f5b7b1','#332a44','#58425c','#7b596f','#302841','#6f647a','#9d8a9b','#ffe5d3'],
 ['#262636','#3a394e','#56546f','#8e899e','#a6a5ab','#776889','#9c83a8','#f4adf5','#312940','#554169','#805d94','#262742','#665f8a','#9990b7','#ffe5ea'],
 ['#323039','#4a3b47','#6b5161','#896975','#ada0a6','#836572','#af818a','#fe927b','#493749','#705166','#937383','#432e43','#776272','#a58b96','#ffe1ba'],
 ];
 const C=(q?dead:pal)[theme]||(q?dead:pal)[0];
 const c=(i)=>typeof i==='number'?C[i]:i;
 const emit=(shape,x,y,z,sx,sy,sz,col,rz=0,mat=0,rx=0,ry=0)=>{
 if(sx<=0||sy<=0||sz<=0||x<-45||x>W+45)return;
 A.push([shape,x,y,z,sx,sy,sz,c(col),rz,mat,rx,ry]);
 };
 const B=(x,y,z,w,h,d,col,rz=0,m=0,rx=0,ry=0)=>emit('bevel',x,y,z,w,h,d,col,rz,m,rx,ry);
 const b=(x,y,z,w,h,d,col,rz=0,m=0,rx=0,ry=0)=>emit('box',x,y,z,w,h,d,col,rz,m,rx,ry);
 const O=(x,y,z,w,h,d,col,rz=0,m=0,rx=0,ry=0)=>emit('rock',x,y,z,w,h,d,col,rz,m,rx,ry);
 const S=(x,y,z,w,h,d,col,rz=0,m=0,rx=0,ry=0)=>emit('sphere',x,y,z,w,h,d,col,rz,m,rx,ry);
 const T=(x,y,z,w,h,d,col,rz=0,m=0,rx=0,ry=0)=>emit('torus',x,y,z,w,h,d,col,rz,m,rx,ry);
 const CY=(x,y,z,w,h,d,col,rz=0,m=0,rx=0,ry=0)=>emit('cyl',x,y,z,w,h,d,col,rz,m,rx,ry);
 const CN=(x,y,z,w,h,d,col,rz=0,m=0,rx=0,ry=0)=>emit('cone',x,y,z,w,h,d,col,rz,m,rx,ry);
 const wedge=(x,y,z,w,h,d,col,rz=0,m=0,rx=0,ry=0)=>emit('wedge',x,y,z,w,h,d,col,rz,m,rx,ry);
 function bar(x,y,z,X,Y,Z,w,co,m=0,cap='bevel'){
  const dx=X-x,dy=Y-y,dz=Z-z,flat=Math.hypot(dx,dy);
  emit(cap,(X+x)/2,(Y+y)/2,(Z+z)/2,w,Math.hypot(flat,dz)+.08,w,co,-Math.atan2(dx,dy),m,Math.atan2(dz,flat),0);
 }
 function lamp(x,y,z,lit=1){
  CY(x,y-.22,z,.33,.84,.3,5,0,1);B(x,y+.2,z,.46,.14,.39,6,0,1);
  B(x,y+.51,z,.39,.49,.37,lit?7:3,0,lit?3:0);B(x,y+.79,z,.55,.16,.55,5,0,1);
  for(let i=0;i<4;i++){const a=(i+.5)*TAU/4;CY(x+Math.cos(a)*.21,y+.49,z+Math.sin(a)*.21,.08,.59,.08,6,0,1);}
 }
 function vine(x,y,z,l,s,i,fol=1){
  let X=x,Y=y,Z=z;
  for(let j=1;j<=l;j++){
   const g=x+Math.sin(j*.9+i)*s*j*.18,jy=y-j*.39,jz=z+Math.sin(i+j)*.13;
   bar(X,Y,Z,g,jy,jz,.09+(l-j)*.008,q?8:9,q?0:5,'cyl');
   if(fol&&j%2&&(!q||j%4===1)){
    const di=j%4===1?1:-1,w=.22+rand(i*13+j)*.18;
    emit('leaf',g+di*w*.5,jy-.04,jz+.07,w,.46,.17,q?9:10,-di*.83,5,.41,di*.29);
    if(!q&&j%4===1)emit('leaf',g-di*w*.31,jy+.14,jz,w*.78,.29,.15,9,di*.82,5,.55,di*.31);
   }
   X=g;Y=jy;Z=jz;
  }
 }
 function ivy(x,y,z,n,k){
  for(let i=0;i<n;i++){
    const a=rand(i*31+k*17),e=rand(i*173+k*71),w=.5+e*.65;
    O(x+(a-.5)*2.9,y+rand(i*99+k*717)*.32,z+(e-.5)*.7,w,.22+e*.23,.4+w*.42,i%4?q?8:9:q?9:10,0,q?0:2,0,i*.91);
  }
 }
 function cluster(x,y,z,k,r=1,count=5){
   for(let j=0;j<count;j++){
    const a=rand(k*47+j*199)*TAU,e=rand(j*71+k*23),l=(.75+e*1.2)*r;
    const u=Math.cos(a)*e*r*.58,v=Math.sin(a)*e*r*.48;
    O(x+u,y+l*.53,z+v,r*(.28+e*.31),l*1.22,r*(.32+e*.34),j%3===0?7:j%3===1?13:9,(e-.53)*.91,j%3===0?3:7,.24-e*.42,a);
   }
 }
 function arch(x,y,z,R,d,w=1,stone=2,start=0,end=PI,N=14){
  for(let j=0;j<N;j++){
    const a=start+(j+.5)*(end-start)/N,t=.87*R*(end-start)/N,X=x+Math.cos(a)*R,Y=y+Math.sin(a)*R;
    B(X,Y,z,t,w,d,(j%5===0)?stone+1:stone,a+PI*.5);
    B(x+Math.cos(a)*(R+w*.39),y+Math.sin(a)*(R+w*.39),z+d*.52,t*.96,w*.2,.18,stone+1,a+PI*.5);
    if(j%4===2)B(X,Y,z+d*.57,t*.25,w*.73,.18,5,a+PI*.5,1);
  }
 }
 function col(x,y,z,h,w=1,style=0,k=0){
  B(x,y+h*.5,z,w,h,w,style?1:2);B(x,y+h-.24,z,w*1.27,.55,w*1.08,style?2:3);B(x,y+.24,z,w*1.31,.56,w*1.27,style?2:3);
  for(let i=1;i<h;i+=1.16){
    B(x,y+i,z+w*.53,w*.98,.105,.11,0);
    if(Math.ceil(i)%3===1)B(x-(rand(k+i*10)-.5)*w*.4,y+i-.1,z+w*.54,w*.38,.13,.08,style?2:3);
  }
  B(x-w*.26,y+h*.49,z+w*.55,.105,h*.81,.11,3);
  if(!q&&k%2!==0)vine(x+w*.44,y+h+.09,z+w*.61,6+k%5,.43,k,1);
 }
 function gear(x,y,z,r,co=5,ang=0,N=14){
  const from=A.length;
  T(x,y,z,r*2,r*2,r*.29,co,ang,1);
  T(x,y,z,r*1.68,r*1.68,r*.24,6,ang,1);
  CY(x,y,z,r*.48,r*.24,r*.48,co,0,1,PI*.5);
  CY(x,y,z+r*.16,r*.23,r*.17,r*.23,7,0,3,PI*.5);
  for(let j=0;j<N;j++){
   const a=ang+j*TAU/N,U=Math.cos(a),V=Math.sin(a);
   B(x+U*r,y+V*r,z,r*.34,r*.22,r*.25,co,a,1);
   if(j%3===0)bar(x+U*r*.17,y+V*r*.17,z-r*.03,x+U*r*.83,y+V*r*.83,z-r*.03,r*.115,6,1);
  }
  motion.push({from,to:A.length,x,y,speed:(N%3===0?-1:1)*.46/(r+.4),type:'wheel'});
 }
 function farTerrain(style){
   // Three watertight ridgelines instead of a row of independent boulders.
   // A common valley cut preserves the geography across timelines. Vary scale,
   // aperture depth and near geology by the real room rather than color alone.
   const geo=(q?[
    ['#596581','#6f7595','#444f76'],['#414e6c','#535d7a','#353d57'],['#30384f','#48516a','#273145']
   ]:[
    ['#6f8b92','#9fb0a8','#728c92'],['#526e6b','#6b8174','#405d5c'],['#324f49','#526a55','#294641']
   ]);
   const valley=(id===0?5:id===2?25:id===3?43:id===6?21:id===7?2:16);
   const bias=(style===2?-2.6:style===3?-2.7:style===1?.7:0);
   const rise=(i,j,p)=>Math.max(0,Math.sin(i*p+j));
   for(let plane=0;plane<3;plane++){
    const z0=[-62,-42,-27][plane],step=[6.0,4.4,3.35][plane],Amax=[27,19.9,14.1][plane],line=geo[plane];
    const route=x=>{
     let u=(x+plane*7.77+id*10.27);
     const at=Math.abs((x-valley-plane*2.92)/20);
     const lull=1-.53*Math.exp(-at*at);
     const long=.5+.22*Math.sin(u*.072+.53)+.13*Math.sin(u*.149+1.6);
     const sharp=.27*rise(u,2.14,.29)**2+.15*Math.sin(u*.478+.09)+.07*rise(u,2.9,.711);
     return (long+sharp)*Amax*lull+bias-2;
    };
    const n=Math.ceil((W+80)/step);
    for(let j=0;j<n;j++){
      const x=-42+j*step,X=x+step,lo=route(x),hi=route(X),bottom=Math.min(lo,hi),delta=Math.abs(lo-hi),D=plane===2?1.9:1.31;
      const m=plane===2?6:6,A=x+step*.50;
      // Butt the ridge sections rather than overlap equal-depth faces. The sloped
      // cap is set back in Z while keeping its small vertical overlap, so there is no crack.
      b(A,(bottom-22)*.5,z0,step,bottom+22,D,line[j%6<2?2:0],0,m);
      if(delta>.018)wedge(A,bottom+delta*.5,z0-.065,step,delta+.05,D,plane===0&&j%4===0?line[1]:line[j%6<2?2:0],0,m,0,hi>=lo?0:PI);
      if(plane!==2&&j%5===2&&bottom>7){
       wedge(A,bottom-.02,z0+1.03,step*.92,Math.min(delta+.12,1.62),.31,line[1],0,6,0,hi>=lo?0:PI);
      }
    }
   }
   if(style!==2&&style!==5)for(let i=-5;i<35;i++){
    const x=i*(W+28)/31+rand(i*121+121)*1.08, z=-24.93-rand(i*47+22)*3.4;
    const y=-5.83+(Math.sin(x*.3)*.8)+rand(i*317+18)*1.01,h=1.36+rand(i*317+72)*2.4;
    if(q){
     if(i%3===1)bar(x,y,z,x+rand(i*219-16)*.78,y+h,z-.08,.15,'#444150',6,'cyl');
     if(i%5===1)wedge(x+.83,y+h*.39,z,.79,h,1.02,'#45445e',-.09,6,0,i%2?0:PI);
    }else{
     CY(x,y+h*.27,z,.13,h*.54,.13,'#253937',0,6);
     for(let j=0;j<3;j++)CN(x,y+h*(.25+j*.24),z,(1.21-j*.32)*h*.53,h*.63,(.93-j*.22)*h*.54,j%2?'#416346':'#314e3b',rand(i*58+j)*.09-.06,6,0,i*.47);
    }
   }
 }
 function subterranean(){
   const cavern=q?['#101323','#1b1e30','#28283d','#31283d','#815b89']:['#121d1c','#222e27','#303c31','#424838','#8e895d'];
   // Real rear wall and overhead vault. No sky in the Core. Tint differences
   // follow the fracture, while buttresses preserve one architectural plan.
   b(W*.51,5.4,-27.8,W+69,33,2.11,cavern[0],0,0);
   b(W*.51,13.78,-13.0,W+67,4.82,27,cavern[0],0,0,.07);
   for(let i=-2;i<9;i++){
    const X=i*9.2+2.31, h=13.1+Math.sin(i*.92)*2.17, rot=(rand(i*27+23)-.49)*.13;
    O(X,10.98,-22.2,13.22,9.3,6.41,cavern[i%3===0?2:1],rot,0,.25,i*.42);
    B(X,4.76,-24.43,5.62,19.2,3.18,cavern[1],rot);
    B(X,5.97,-22.39,3.75,20.02,1.16,cavern[2],rot);
    for(let j=0;j<3;j++)B(X+j*.40,3.6+j*.42,-21.72,.16,14.92,.15,cavern[j===2?2:3],rot);
    for(let k=0;k<3;k++)O(X+k*.73-1.11,8.65-k*.93+rand(k*55+i)*1.31,-19.5,.73+k*.23,2.45+k*.39,.81,cavern[2],k*.24-.33,0,.35,k*.27);
    if(i%3===0){
      bar(X+.1,9.5,-18.48,X+1.3,4.45,-17.72,1.44,cavern[2],0,'rock');
      bar(X+1.72,11.3,-17.87,X+.89,7.5,-17.34,.72,cavern[2],0,'rock');
    }
   }
   if(id===9){
    const X=27.1,Z=-13.1;
    // One immense central ritual vault, not two equally weighted apertures.
    arch(X,.9,Z,11.7,2.62,1.58,0,.07,PI-.08,22);
    arch(X,1.16,Z+1.48,10.56,.74,.69,1,.1,PI-.1,20);
    for(const sg of [-1,1]){
     const xx=X+sg*11.49;
     col(xx,-5.75,Z+.75,8.21,1.85,1,sg+4);
     B(xx+sg*.87,4.08,Z-.47,2.22,16.24,2.21,cavern[1],sg*.071);
     for(let j=0;j<5;j++)B(xx+sg*.33,-.71+j*1.82,Z+1.65,1.16,.19,.23,cavern[j%2+2]);
    }
   }else{
    for(let i=-1;i<6;i++){
     const X=i*13.0+1.26,Z=-17.62;
     arch(X,-1.7,Z,6.62,2.42,.77,0,0,PI,12);
     col(X-6.29,-5.5,Z,4.8,1.31,1,i);
     if(i%2===1)lamp(X-6.6,1.17,Z+1.53,!q||i%3===0);
    }
   }
 }
 function foundations(){
   const front=q?['#343647','#454758','#5f5964','#8b7e81','#292b3d']:['#35473b','#4a5943','#61694e','#9b956e','#28372f'];
   // Ground the actual collision slab; raised platforms are deliberately airy.
   const solid=frRenderSupports((room.plats||[]).filter(p=>!p.one&&p.h>1.55&&((p.mask||3)&(1<<q))));
   for(const p of solid){
    const top=p.y-p.h-.02,l=p.x,r=p.x+p.w,u=p.w*.5;
    B(l+u,top-.42,-.54,p.w-.027,.84,3.15,front[0]);
    B(l+u,top-.14,1.08,p.w-.015,.26,.28,front[2]);
    B(l+u,top-.93,.96,p.w-.1,.25,.22,front[4]);
    B(l+u,top-2.57,-1.13,p.w-.08,3.2,2.28,front[4]);
    for(let j=0;j<Math.max(1,Math.ceil(p.w/2.56));j++){
      const x=l+(j+.5)*p.w/Math.max(1,Math.ceil(p.w/2.56)),K=Math.floor(x*11),ww=Math.min(p.w/1.1,1.23+rand(K*13)*1.0),hh=1.1+rand(K*714+3)*1.66;
      const z=-.06-rand(K*113)*.26;
      O(x,top-.92-hh*.47,z,ww,hh,2.31,front[j%3],(rand(K*19)-.5)*.27,0,.10,rand(K*381)*.31);
      if(j%2===0){
       B(x,top-.43,1.02,Math.min(p.w*.66,.94),.57,.22,front[1]);
       B(x,top-.22,1.16,Math.min(p.w*.8,1.13),.16,.27,front[2]);
       if(!q&&j%3===0)vine(x-.21,top-.39,1.2,6+j%3,.36,K,1);
       if(q&&j%4===1)cluster(x,top-1.23,1.34,K,.36,3);
      }
    }
   }
   // Inboard ridge and monumental retaining-wall footings. Their depth and
   // low elevation make traversable gaps in front clearly distinct.
   B(W*.50,-4.89,-8.85,W+11,5.92,7.26,front[4]);
   for(let j=-1;j<W/3.8+1;j++){
     const X=j*3.78,y=-3.75+rand(j*317+7)*.41-(theme===2?1.68:0),Z=-5.61-rand(j*69+38)*.44-(theme===2?1.82:0);
     const broken=q&&j%4===1;
     B(X,y,Z,3.68,3.23,.91,front[(j%3+3)%3],broken?.17:0);
     B(X,y+1.63,Z+.42,3.85,.34,.42,front[2],broken?.17:0);
     B(X,y+1.45,Z+.55,3.84,.087,.16,front[4],broken?.17:0);
     for(let k=0;k<3;k++){
       const x=X-1.13+k*1.13,yy=y+.72-(k%2)*.43;
       b(x,yy,Z+.52,.99,.075,.13,front[4],0);
       b(x-.53,yy-.27,Z+.52,.053,.56,.13,front[4],0);
       if((k+j)%3===0)b(x+.05,yy+.11,Z+.57,.44,.067,.09,front[3],0);
     }
     if(j%3===0){O(X+.69,y-1.38,Z-.9,3.2,3.87,4.02,front[0],(rand(j*29)-.5)*.52,0,.17,j*.18);}
   }
 }
 function flora(x,y,z,m,k){
  for(let j=0;j<4;j++){
   const a=(j-1.5)*.83+rand(k+j)*.16,length=m*(.57+rand(k*71+j)*.53),X=x+Math.sin(a)*length*.7,Y=y+Math.cos(a)*length,Z=z+rand(k*73+j)*.6;
   bar(x,y,z,X,Y,Z,.05+m*.044,j%2?8:9,5,'cyl');
   for(let g=1;g<=2;g++)for(const s of [-1,1]){
     const t=g/3,xx=x+(X-x)*t,yy=y+(Y-y)*t,zz=z+(Z-z)*t,d=m*(1.14-t)*.31;
     emit('leaf',xx+s*d*.36,yy+d*.06,zz+.065,d,.35*d+.14,.11,j%3===0?10:9,s*.71-a*.46,5,.38,s*.38);
   }
  }
 }
 function forestFloor(){
  for(let i=0;i<17;i++){
    const x=rand(i*777+31)*W,z=-3.2-rand(i*621+2)*4.8,y=-.6+rand(i*15+34)*.4,r=.28+rand(i*28+9)*1;
    O(x,y,z,r*1.9,r,r*1.8,i%3===0?2:0,(rand(i+7)-.5)*.7,0,0,i*.71);
    if(q){if(i%4===0)cluster(x,y+.18,z,i,.5,3);else if(i%3===0)ivy(x,y+.28,z,2,i);}
    else if(i%2===0)flora(x,y+.12,z,.49+rand(i*71)*.73,i);
  }
 }
 function paving(){
   const foundations=(room.plats||[]).filter(p=>!p.one&&p.h>1.55&&((p.mask||3)&(1<<q)));
   for(let i=0;i<Math.ceil(W/2.35);i++){
     const x=i*2.35+rand(i*318)*.18;
     // An inset path can decorate a real supporting stratum, never invent a
     // step-stone behind a lethal gap. Leave an entire tile at both edges.
     const found=foundations.find(p=>x-1.06>=p.x&&x+1.06<=p.x+p.w);
     if(!found)continue;
     const y=Math.min(-1.57,found.y-1.66+rand(i*217+33)*.09);
     B(x,y,-3.93,2.14,.25,2.19,i%4?1:2,rand(i+7)*.041);
     if(i%3===0)B(x,y+.15,-3.0,1.36,.067,.12,2,0);
   }
 }
 if(theme===4)subterranean();else farTerrain(theme);
 foundations();
 if(theme!==2&&theme!==1)paving();
 if(theme===0){
   for(let X=9,k=0;X<W+7;X+=23,k++){
    const z=-9-k%2, r=6.1,base=1.55;
    if(!q){arch(X,base,z,r,2.6,1.25,2,0,PI,18);arch(X,base,z-2.25,r*.86,1.12,.61,1,0,PI,15);}
    else{
      arch(X,base,z,r,2.6,1.34,2,0,.95,6);arch(X,base,z,r,2.6,1.34,2,1.9,PI,9);
      arch(X+.45,base-.5,z+.65,r*.81,1.7,1.23,2,1.11,1.65,4);
      O(X+.62,7.66,z+.8,.91,.88,1.2,2,-.5,0,.12,.3);
      if(k%2===0){O(X-1.44,6.85,z+2.3,.68,.5,.92,3,.84,0,0,1.0);O(X-2.19,7.12,z+1.2,.4,.77,.63,1,.47,0,.34);}
    }
    for(const s of [-1,1]){
     col(X+s*r,-5,z,6.92,1.57,0,2*k+s);
     col(X+s*(r+.96),-4.99,z+.95,5.72,.88,0,2*k+s+1);
     B(X+s*(r+.46),-.26,z+1.68,2.2,.52,1.84,2);
     lamp(X+s*(r-.46),.20,z+1.53,!q||k%2!==0);
     if(!q)vine(X+s*(r-.68),7.46,z+1.33,12,.53,k*18+s);
     else for(let i=0;i<5;i++)O(X+s*r+i*.54,-.77+i*.02,z+1.25+i*.14,.72+i*.15,.56+i*.08,.54,2,i*.21,0,0,i*.68);
    }
    const orbZ=z+.27,y=3.07;
    if(k>0){
      const xx=X-1.03,Z=orbZ+.87;
      B(xx,-.64,Z,5.52,.49,3.62,2);B(xx,-.38,Z+.38,4.72,.17,3.12,3);
      B(xx,.79,Z,2.83,2.22,2.74,q?1:2,q?.12:0);B(xx,1.9,Z,3.21,.32,2.92,3,q?.12:0);
      bar(xx-1.12,1.76,Z+.03,xx+.69,3.77,Z,.54,5,1,'cyl');
      bar(xx+.98,1.72,Z+.43,xx+.75,3.77,Z,.49,5,1,'cyl');
      const jx=xx+1.27,jy=q?4.34:4.19;
      bar(jx-2.19,jy-1.46,Z-.18,jx+2.55,jy+1.40,Z+.36,1.43,5,1,'cyl');
      bar(jx-1.49,jy-1.04,Z+.05,jx+1.81,jy+1.22,Z+.48,1.56,6,1,'cyl');
      CY(jx+2.38,jy+1.37,Z+.40,1.88,.39,1.87,3,-.99,1);
      CY(jx+2.60,jy+1.54,Z+.40,1.53,.20,1.55,q?7:12,-.99,q?3:7);
      for(let j=0;j<6;j++)B(xx-2.05+j*.67,-.19,Z+1.58,.61,.23,.96,1);
      if(q)cluster(xx+.95,.02,Z+1.86,k+98,.84,5);else for(let i=0;i<2;i++)flora(xx+(i===0?-1.81:2.11),-.2,Z+i*.31,.72,i+k*7);
      continue;
    }
    const Bronze=q?'#856576':'#ad7651',DarkBronze=q?'#4f425e':'#594c3b',Bright=q?'#d995ba':'#deb575',Mid=q?'#9c7890':'#aa936c';
    CY(X,-.84,orbZ,3.68,.59,2.69,0);
    CY(X,-.48,orbZ,3.03,.31,2.43,DarkBronze,0,1);
    CY(X,-.26,orbZ,2.68,.17,2.25,Bronze,0,1);
    CY(X,.13,orbZ,2.15,.64,1.91,DarkBronze,0,1);
    CY(X,.5,orbZ,2.47,.14,1.96,Bronze,0,1);
    CY(X,.66,orbZ,2.33,.17,1.9,Bright,0,1);
    CY(X,.82,orbZ,1.51,.14,1.47,DarkBronze,0,1);
    CY(X,1.37,orbZ,.56,1.06,.57,Bronze,.06,1);
    T(X,.16,orbZ+.97,1.31,.45,.145,Bronze,0,1);
    S(X,.16,orbZ+1.04,.28,.28,.12,7,0,3);
    for(let j=0;j<8;j++){
      const a=j*TAU/8;B(X+Math.cos(a)*.98,.405,orbZ+Math.sin(a)*.87,.19,.56,.23,j%2?Mid:Bright,0,1,0,-a);
    }
    for(let j=0;j<11;j++){
      const a=(j+.5)*PI/11,X1=X+Math.cos(a)*(r-.57),Y1=base+Math.sin(a)*(r-.57);
      if(!q||j<3||j>7){B(X1,Y1,z+1.24,(r-.6)*PI/11*.92,.12,.25,Bronze,a+PI*.5,1);if(j%4===1)S(X1,Y1,z+1.44,.18,.19,.11,7,0,3);}
    }
    if(!q){B(X,base+r-.04,z+1.37,.49,.65,.27,Bright,0,1);T(X,base+r+.19,z+1.53,.54,.73,.17,Bronze,0,1);S(X,base+r+.19,z+1.59,.16,.27,.11,7,0,3);}
    else {T(X+.9,base+r-.85,z+1.26,.50,.68,.23,Bronze,-.42,1);S(X+.9,base+r-.85,z+1.42,.16,.27,.11,7,-.42,3);}
    for(const s of [-1,1]){
      const X1=X+s*3.97;
      B(X1,-.84,orbZ+1.97,1.93,.17,1.22,Mid,0,1);
      for(let j=0;j<3;j++)B(X1-s*j*.29,-.70+j*.12,orbZ+2.32-j*.16,1.38-j*.37,.19,1.12-j*.12,2,0);
      if(!q){
        ivy(X1,-.65,orbZ+2,k%2?6:4,k+s+8);
        for(let j=0;j<3;j++)flora(X1+s*j*.23,-.51,orbZ+2.04+j*.1,.67+j*.16,k*17+j+8+s);
      }else if((s<0&&k%2===0)||(s>0&&k%2!==0))cluster(X1,-.62,orbZ+2.11,k+55,.63,5);
    }
    if(!q){
     for(let i=0;i<3;i++){const from=A.length;T(X,y,orbZ,4.6-i*.44,4.6-i*.44,.25,i%2?Bright:Bronze,.12+i*.08,1,.16+i*.54,-.8+i*.71);motion.push({from,to:A.length,type:'orbit',speed:(i%2?-1:1)*(.27+i*.1),offset:i*.53});}
     S(X,y,orbZ,.97,.97,.97,7,0,3);
     S(X-.19,y+.19,orbZ+.34,.51,.51,.51,14,0,3);
     for(let i=0;i<5;i++){
       const a=i*TAU/5+k*.74,from=A.length;S(X+Math.cos(a)*1.95,y+Math.sin(a)*1.86,orbZ+.28*(i%2),.33+(i%3)*.1,.3+(i%3)*.1,.35+(i%3)*.1,i%2?10:6,.21,1);motion.push({from,to:A.length,x:X,y,speed:.13,type:'wheel'});
     }
    }else{
     for(let i=0;i<3;i++) {
       const d=i===2?3.5:4.35;T(X+(i-1)*.41,y+(i-1)*.55,orbZ+i*.13,d,d,.36,i%2?5:3,(i-1)*.31,1,.03+i*.53,-1.03+i*.72);
     }
     cluster(X,y-.73,orbZ+.4,k+19,.95,5);
     for(let j=0;j<5;j++)O(X+(rand(j*87+k*29)-.5)*3.3,y+(rand(j*31+k*23)-.5)*3.7,orbZ+1.7,.17+rand(j*k+72)*.22,.44,.43,j%3?9:7,j*.75,j%3?7:3,.41,j*.14);
    }
    if(k%2===0){
      for(let j=0;j<6;j++){
       const xx=X-2.8+j*1.18;B(xx,-1.03,z+2.44,1.12,.34,1.01,1);
       b(xx,-.842,z+2.47,.69,.059,.66,j%2?6:2,0,1);
      }
    }
   }
   // Full side towers anchor the arcuate façade and its occlusion arches.
   for(let i=0;i<W/12.5+1;i++){
    const x=i*12.5+.32,z=-14.31+((i%2)*1.05),rise=12.5+rand(i*711+3)*2.5;
    B(x-.21,rise*.4-3,z-1.37,2.82,rise,3.14,0,q&&i%2===1?.055:0);
    B(x+.83,rise*.4-2.93,z+.44,1.2,rise-1.2,.61,1,q&&i%2===1?.054:0);
    B(x-.14,rise*.4-2.91,z+.66,.48,rise-.25,.28,3,q&&i%2===1?.053:0);
    B(x,rise*.9-2.87,z-1.29,3.72,.66,3.72,2);
    B(x,rise*.9-2.61,z-1.21,3.96,.25,3.77,3);
    for(let k=0;k<6;k++)B(x,k*1.51-1.3,z+.54,2.25,.13,.16,2);
    if(!q)vine(x+.66,rise*.77-1.38,z+.99,14,.51,i+77);else if(i%2===0)cluster(x-.92,rise*.82-2,z+.73,i+24,.53,3);
    if(i<W/12.5)arch(x+6.25,.81,z-1.3,6.31,2.47,1.09,0,0,PI,13);
   }
   forestFloor();
 }
 if(theme===1){
   const bark=q?['#372e44','#504459','#655165','#897181']:['#403a2b','#60513a','#886b47','#aa8955'];
   const crown=q?['#322b47','#453653','#6a4e72']:['#163f34','#28513a','#38623f','#537d47','#719251'];
   const main=16.9,z=-9.39;
   const trace=(points,seed)=>{
      for(let i=1;i<points.length;i++){
       const [x,y,z,w]=points[i-1],[X,Y,Z,W]=points[i],d=(w+W)*.5;
       bar(x,y,z,X,Y,Z,d,bark[i<3?0:1],0,'cyl');O(X,Y,Z,W*.93,W*1.17,W*.96,bark[i<3?0:1],-.13*i,0,.38,i*.42);
       if(d>.36){
        bar(x-d*.25,y,z+d*.41,X-W*.24,Y,Z+W*.40,d*.12,bark[i%3+1],0,'rock');
        if(d>.91){
          bar(x+d*.21,y,z+d*.45,X+W*.18,Y,Z+W*.46,d*.095,bark[0],0,'cyl');
          bar(x-d*.09,y,z+d*.49,X-W*.07,Y,Z+W*.48,d*.069,bark[2],0,'cyl');
          bar(x+d*.41,y,z+d*.37,X+W*.35,Y,Z+W*.37,d*.115,bark[0],0,'cyl');
        }
       }
      }
   };
   const clump=(x,y,z,w,h,d,seed)=>{
     // Three depth lobes, each made from ruffled silhouettes rather than
     // the smooth, evenly stacked discs of the original bonsai.
     O(x,y,z,w*.96,h*.72,d*.96,crown[0],-.08,5,.21,seed*.43);
     for(let i=0;i<13;i++){
       const a=rand(i*1169+seed*59)*TAU,dx=Math.cos(a),dy=Math.sin(a),r=rand(i*553+seed*531),sz=.24+rand(i*317+seed*17)*.31;
       const X=x+dx*w*(.17+r*.24),Y=y+dy*h*(.18+r*.24),Z=z+(rand(i*101+seed*17)-.48)*d*.77;
       O(X,Y,Z,w*sz,h*sz*(1.07+r*.45),d*(.39+sz*.65),crown[Math.min(crown.length-1,(i%3)+1)],r*.25-.13,5,r*.33,seed+i*.81);
     }
   };
   for(let i=0;i<10;i++){
     const X=i*5.15-3.62,z0=-18.43+Math.sin(i*1.19)*1.26,y=-2.9+Math.sin(i*.82)*.62;
     col(X-1.82,y,z0,7.29,1.31,1,i);B(X+.86,y+.7,z0,4.23,.53,2.63,1);
     if(i%3!==1)arch(X+.12,y+3.12,z0,3.63,1.39,.79,2,.04,PI-.03,11);
     if(i>=4&&i<=6){
       for(let j=0;j<5;j++)B(X+.74,y+.88+j*.61,z0+.79,3.35,.12,.31,5,0,1);
       for(let j=0;j<9;j++){const r=rand(i*13+j*44);B(X-.67+r*2.36,y+1.07+(j%5)*.61,z0+1.09+j*.018,.21+r*.19,.4+j*.007,.47,j%3?4:6,0,1);}
     }
   }
   const fork=[[-1.6,-3.7,1.56,3.41],[-.91,-1.29,1.33,3.07],[-.31,.65,1.12,2.46],[.47,3.39,.72,2.49],[.26,5.33,.42,2.07],[-.57,7.34,.2,1.45],[-1.77,9.46,-.19,1.04],[-2.4,11.42,-.47,.72],[-1.71,13.35,-.87,.49]];
   const root=(p)=>p.map(([x,y,zz,w])=>[main+x,y,z+zz,w]);
   trace(root(fork),17);
   const branches=[
     [[-.12,4.65,.62,1.86],[-2.71,5.35,.16,1.43],[-5.76,6.97,-.24,1.17],[-8.12,8.72,-.55,.83],[-11.87,9.1,-.55,.58],[-15.05,10.08,-.94,.36]],
     [[-.38,6.07,.38,1.69],[2.82,6.95,-.11,1.47],[6.48,7.6,.04,1.18],[9.55,9.22,.19,.8],[13.13,9.18,.09,.63],[17.44,10.63,-.18,.4]],
     [[-1.76,9.57,-.29,1.05],[-5.19,11.1,-.19,.78],[-8.18,12.43,-.51,.55],[-12.13,12.8,-.1,.35]],
     [[6.19,7.65,.02,1.17],[9.04,7.53,-.83,.91],[12.8,8.16,-1.53,.63],[16.14,7.94,-2.27,.39],[21.25,9.82,-2.29,.25]],
     [[-3.23,5.96,.22,1.3],[-5.69,6.47,1.15,1.06],[-8.22,6.92,1.38,.84],[-11.51,7.14,1.19,.48],[-15.5,8.71,1.31,.22]]
   ];
   for(let k=0;k<branches.length;k++){
      const p=root(branches[k]);trace(q&&k===3?p.slice(0,4):p,k+17);
      for(let j=2;j<p.length;j++){
       const [X,Y,Z,U]=p[j],s=j%2?1:-1,r=rand(j+k*771),off=1.18+r*1.14;
       trace([[X,Y,Z,U*.81],[X+s*off*.63,Y+off*.58,Z+.5,U*.52],[X+s*off,Y+off,Z+.46,U*.29]],k*18+j);
       if(!q){if(j>2)clump(X+s*off,Y+off+.18,Z-.18,4.2+r*3.7,1.19+r*1.35,2.61+r*1.6,k*31+j);
         if(j===2||r>.61)vine(X+off*.38,Y+off*.45,Z+.97,6+Math.floor(r*7),.53,k*17+j);
       }else if(j===3||r>.77){
        if(r>.48)cluster(X+.29,Y+.28,Z+.14,k*31+j,.5+r*.45,3);
        else vine(X+.37,Y+.23,Z+.8,6+Math.floor(r*5),.58,k*24+j,0);
       }
      }
   }
   for(let i=0;i<8;i++){
    const sg=i<4?-1:1,j=i%4,X=main+sg*(5.42+j*2.11),Y=-1.33-j*.45,Z=z+1.61+(i%3)*.99;
    trace([[main+sg*.3,.01,z+1.16,2.26],[main+sg*(2.27+j*.68),-.94,z+1.39+j*.33,1.37],[X,Y,Z,1.01],[X+sg*1.86,Y-.43,Z+.43,.49]],i*21);
    if(!q)ivy(X,Y+.43,Z,4,i);else if(i%3===0)cluster(X,Y+.39,Z,17+i,.53,4);
   }
   // Gallery exit: root and architecture intersect in a tilted specimen hall.
   for(let i=0;i<3;i++){const X=34.18+i*3.2,z0=-8.51-(i%2)*.53;
     col(X,1.45,z0,6.01,1.19,1,i+14);B(X+1.31,6.25,z0+.37,3.58,.31,1.59,2,q&&i===1?.13:0);
     sideRelief(X+.09,3.77,z0+.68,1.12,1.84,i+47);
     if(i===0)lamp(X-1.28,1.04,z0+1.5,1);
   }
   forestFloor();
 }
 function sideRelief(x,y,z,w,h,k){
   B(x,y,z,w,h,.19,1);B(x,y,z+.101,w*.86,h*.87,.074,2);
   for(let j=0;j<3;j++){
    const X=x+(j-1)*w*.27;B(X,y,z+.158,.082,h*.55,.065,j%2?6:3,0,1);
    B(X,y+.19*h,z+.171,.17,.11,.079,6,0,1);
   }
 }
 if(theme===2){
   const flood=q?-2.3:-1.58, fz=-18.5, aqua=q?'#397b9e':'#468c88', bright=q?'#85c2d2':'#a5e0c8';
   B(W*.49,flood,fz,W+54,.13,34,aqua,0,4);
   for(let i=0;i<36;i++){
    const x=rand(i*219+19)*W,z=-3.4-rand(i*117+80)*27;
    b(x,flood+.091+rand(i*128)*.036,z,.24+rand(i*119+3)*1.55,.025,.067+rand(i*793+2)*.10,i%4===0?bright:aqua,0,4,0,i%3*.13);
   }
   function spill(X,Z,h,w){
    B(X,h+.1,Z,w+.98,.49,1.33,3);B(X,h+.33,Z+.53,w+.34,.19,.18,6,0,1);
    if(!q){
      B(X,(flood+h)/2,Z+.53,w,h-flood,.19,aqua,.025,4);
      B(X-.21,(flood+h)/2+.01,Z+.647,w*.78,h-flood,.085,bright,.014,4);
      for(let j=0;j<8;j++){
       const xx=X-w*.46+(j+.33)*w*.11,Y=h-.23-rand(j*911+X*27)*.46;
       b(xx,Y/2+flood*.5,Z+.697,.075+rand(j*728)*.15,Y-flood,.035,j%3===0?bright:aqua,.011,4);
      }
      for(let j=0;j<5;j++){S(X-w*.45+j*w*.24,flood+.14,Z+.82+(j%2)*.35,w*.33,.07,.74,j%2?aqua:bright,0,4);}
    }else{
      B(X-.46,h-.12,Z+.35,w*.66,.31,.66,1,-.27);bar(X-w*.42,h-.38,Z+.52,X-w*.31,h*.67,Z+.81,.20,5,1,'cyl');
      cluster(X-.28,flood+.1,Z+.84,37+X,.76,5);
    }
   }
   if(id===2){
     // A diagonal viaduct recedes behind the open water. Keep most of the
     // lower right of the camera an actual river vista.
     const viaduct=[[-3,-8.0,5.61],[8.7,-11.2,6.00],[20.4,-15.4,6.38],[32.4,-20.1,6.49],[44.4,-24.9,6.71],[56.4,-29.4,6.79]];
     for(let i=0;i<viaduct.length;i++){
      const [X,Z,r]=viaduct[i],base=-.02+i*.34;
      if(q&&i%3===1){
        arch(X,base,Z,r,1.63,1.16,2,.036,1.29,6);
        arch(X-.38,base-.52,Z+.43,r-.22,1.61,1.11,2,1.89,PI-.019,6);
        B(X+.27,base+r-.09,Z+1.22,.91,.66,.83,2,-.52);
        O(X-.67,base+r-.87,Z+.97,.46,.71,.68,3,.65,0,.21,.52);
      }else{
        arch(X,base,Z,r,1.63,1.16,2,.036,PI-.019,14);
        arch(X,base-.06,Z+.89,r-.27,.31,.31,3,.063,PI-.057,13);
      }
      col(X-r+.19,-5.3,Z,5.67+i*.37,1.67,1,i);
      if(i%2===0)col(X+r-.22,-5.12,Z,5.41+i*.37,1.33,1,i+4);
      if(q&&i%3===1){
        B(X-3.92,base+r+.25,Z+.43,3.92,.49,2.11,2,-.15);
        B(X+3.8,base+r+.66,Z,4.12,.4,2.11,2,.13);
        B(X+.28,base+r-.97,Z+1.18,3.67,.46,2.01,2,-.53);
      }else{
        B(X,base+r+.71,Z,11.9,.42,2.11,2);B(X,base+r+.96,Z+1.01,11.9,.20,.24,3);
        for(let j=0;j<=8;j++)B(X+(j-4)*1.31,base+r+1.24,Z+.98,.14,.49,.14,4);
        B(X,base+r+1.45,Z+.98,11.9,.085,.092,6,0,1);
      }
      if(i===0||i===3)spill(X+.85,Z+.94,base+r-.19,2.2+(i%2)*.69);
      if(i===0)gear(X+3.2,2.18,Z+1.02,1.48,5,.18,13);
      if(!q||i%2===0)lamp(X+r-.63,1.13,Z+1.15,1);
     }
   }else if(id===3){
    // Stepped forebay and one recognizable superhuman pump, connected to
    // a separate runoff court. Much deeper pools than the observatory lane.
    const X=15.11,Z=-9.51;
    arch(X,.94,Z-.7,8.09,1.73,1.42,1,.04,PI-.037,18);
    arch(X,1.11,Z+.48,7.48,.39,.58,2,.09,PI-.09,16);
    for(let j=0;j<5;j++)B(X-3.2+j*.71,.35+j*.68,Z+.61,5.4,.63,3.1,1);
    for(const s of [-1,1]){
      col(X+s*7.89,-6.4,Z+.14,8.27,1.98,1,s+27);
      B(X+s*4.21,7.43,Z+.34,2.21,.58,.64,5,0,1);
      bar(X+s*4.24,7.7,Z+.51,X+s*3.9,2.25,Z+1.27,.81,5,1,'cyl');
    }
    gear(X+.7,2.36,Z+1.29,2.17,5,.64,19);
    gear(X-2.61,3.62,Z+1.08,1.28,6,.19,12);
    spill(X+4.57,Z+1.94,5.68,1.91);
    for(let j=0;j<4;j++){
     const X2=30.4+j*7.03,Z2=-16.8-j*1.04;
     arch(X2,-.19,Z2,4.41,2.09,1.42,2,0,PI,12);
     col(X2-3.99,-5.55,Z2,5.26,1.81,1,j+28);
     B(X2,4.47,Z2,7.43,.55,2.07,1);
     if(j===1)spill(X2+.93,Z2+1.33,4.11,2.75);
    }
   }else{
    // Glass Reservoir. A deeper, taller open cylindrical well. Its support
    // geometry rises around the lift but never covers its simulated route.
    const X=24.38,Z=-13.54;
    for(let a=0;a<15;a++){
     const t=PI*.12+a*PI*.054,j=Math.sin(t),k=Math.cos(t),xx=X+k*12.7,zz=Z-j*4.3;
     B(xx,-.55,zz,3.04,10.32,.91,1,0,0,0,k*.45);
     B(xx,4.71,zz,2.93,.45,1.41,3,0,0,0,k*.41);
     if(a%3!==1)B(xx,1.97,zz+.54,1.15,4.3,.27,q?13:12,0,7,0,k*.39);
     if(a%3===0)col(xx-1.1,-2,zz+.61,6.42,.68,1,a);
    }
    const roofY=8.89;
    bar(X-13.1,roofY,Z-.42,X+13.6,roofY,Z-.42,.38,5,1);
    bar(X-13.1,roofY+.61,Z-.42,X+13.6,roofY+.61,Z-.42,.42,6,1);
    for(let j=0;j<5;j++){
      const k=X-11+j*5.44;
      arch(k,5.29,Z-.38,2.73,.91,.48,2,0,PI,13);
      col(k-2.72,4.72,Z-.41,3.06,.69,1,j);
    }
    gear(13.1,3.31,-8.31,1.54,6,.32,13);
    for(const s of [-1,1]){
      bar(X+s*2.11,-1.02,-8.61,X+s*2.11,8.58,-8.61,.18,5,1,'cyl');
      lamp(X+s*2.45,4.12,-8.62,1);
    }
    spill(X+8.37,Z+.73,4.3,3.1);
   }
 }
 if(theme===3&&id!==11){
  const clay=q?['#484453','#5d5264','#7c6671','#a68080']:['#514941','#8e5f47','#a77455','#c79c6a'];
  function roof(x,y,z,w,d,h,k,far){
    const tilt=Math.atan2(h,w*.5),L=Math.hypot(w*.5,h),m=far?6:0;
    wedge(x-w*.25,y+h*.5,z,w*.5,h,d,clay[0],0,m);
    wedge(x+w*.25,y+h*.5,z,w*.5,h,d,clay[0],0,m,0,PI);
    B(x-w*.268,y+h*.49,z,L+.35,.21,d+.28,clay[1+(k%2)],tilt,m);
    B(x+w*.268,y+h*.49,z,L+.35,.21,d+.28,clay[1+(k%2)],-tilt,m);
    B(x,y+h+.12,z,.26,.22,d+.37,clay[3],0,m);
    if(far)return;
    for(let i=0;i<7;i++){
      const zz=z-d*.47+i*d*.155;
      B(x-w*.256,y+h*.55,zz,L+.23,.089,.08,clay[i%4],tilt,m);
      B(x+w*.256,y+h*.55,zz,L+.23,.089,.08,clay[i%4],-tilt,m);
    }
    B(x-w*.25,y+h*.54,z+d*.54,L+.36,.078,.082,clay[3],tilt,1);
    B(x+w*.25,y+h*.54,z+d*.54,L+.36,.078,.082,clay[3],-tilt,1);
  }
  function L1(k,j,i){return !q&&((k*7+j*38+i*11)%5<3);}
  function house(x,y,z,w,h,d,k,layer,typ){
   const far=layer===2?1:0, mid=layer===1, rot=q&&!far?(rand(k*279+4)-.5)*.098:0,co=far?12:(k%4===0?4:3),fallen=q&&!far&&(k%7===3||k%11===6);
   if(fallen)h*=.65;
   B(x,y+h*.52,z,w,h,d,co,rot,far?6:0);
   B(x,y+.15,z+d*.19,w+.24,.36,d*.77,far?12:2,rot,far?6:0);
   B(x,y+h,z,w+.35,.31,d+.3,far?13:2,rot,far?6:0);
   if(typ===0||fallen){roof(x,y+h+.01,z,w+.27,d+.14,fallen?.25:.8+w*.16,k,far);}
   else if(typ===1){
      CY(x,y+h+.47,z,w*.52,1.17,d*.61,far?12:4,0,far?6:0);
      CN(x,y+h+1.51,z,w*.63,1.52,d*.78,clay[k%2+1],0,far?6:0,0,PI*.25);
      if(!far)B(x,y+h+2.29,z,.19,.29,.21,6,0,1);
   }else{
     for(const s of [-1,1])B(x+s*w*.35,y+h+.22,z,.55,.44,d*.99,far?11:3,0,far?6:0);
     if(k%3===0){B(x+w*.12,y+h+.62,z-d*.18,.69,1.22,d*.31,far?12:2,rot,far?6:0);roof(x+w*.12,y+h+1.20,z-d*.18,.77,d*.39,.35,k,far);}
   }
   if(far)return;
   if(mid){
     for(let j=0;j<4;j++)for(let i=0;i<2;i++){
       const X=x+(i-.5)*w*.51,Y=y+.91+j*.89; if(Y>y+h-.42)continue;
       B(X,Y,z+d*.535,.31,.47,.071,L1(k,j,i)?7:1,0,L1(k,j,i)?3:0);
     }
     return;
   }
   for(let i=0;i<Math.min(3,Math.max(2,Math.round(w/.99)));i++){
    const X=x-w*.31+i*w*.305;
    for(let j=0;j<Math.min(6,Math.floor(h/1.13)-1);j++){
      const Y=y+1.29+j*1.05,L=(!q&&rand(i*18+j*73+k*117)>.38)||(q&&(i+j+k)%17===0);
      B(X,Y,z+d*.56,.45,.7,.092,1,rot);B(X,Y+.035,z+d*.61,.27,.47,.075,L?7:0,rot,L?3:0);
      B(X,Y+.31,z+d*.62,.47,.085,.09,2,rot);
      if(j%2===0)B(X,Y-.30,z+d*.66,.72,.14,.28,3,rot);
    }
   }
   if(k%3===0){B(x,y+.91,z+d*.615,.96,1.52,.18,1,rot);B(x,y+1.62,z+d*.669,1.28,.21,.21,6,0,1);}
   if(k%3===1){
     const Z=z+d*.79,x2=x+w*.32-1.03,Y=y+1.13;
     B(x2,Y,Z,2.31,.19,.83,3);
     for(let i=0;i<6;i++)B(x2-1.02+i*.39,Y+.24,Z+.42,.051,.43,.065,6,0,1);
     B(x2,Y+.48,Z+.42,2.2,.078,.059,5,0,1);
   }
   if(!q&&k%2===0)vine(x-w*.44,y+h-.37,z+d*.66,6+k%3,.34,k);
   if(q&&k%3===2)cluster(x+w*.27,y+h-.26,z+d*.43,k,.45,3);
  }
  const high=id===7?1:0;
  // Terraces against a cliff. Tall hill towers pick out the rising approach
  // to Split Spire while Hollow Transit hugs the lower arcade and rail.
  for(let row=0;row<3;row++){
   const z=-8.91-row*6.36, step=3.55+row*.49, Y=(row-.33)*2.39-2.33,
     lift=x=>high*Math.max(0,Math.min(5.2,(x-15)*.169))+Math.sin(x*.135+row*.75)*(1.3+row*.46);
   for(let i=-1;i<W/step+2;i++){
    const x=i*step+(row%2)*1.94,y=Y+lift(x),w=step*(.79+rand(i*13+row*737)*.31);
    const h=2.36+rand(i*129+row*811+931)*3.23+(row===1&&i%6===2?2.13:0),bH=2.49+row*.79;
    B(x,y-bH*.55,z-.74,w+.63,bH,4.24,row?12:2,0,row?6:0);
    if(i%3!==0||row!==0)house(x,y,z,w,h,2.33+rand(i*87+row*28113)*1.19,i+row*19,row,(i+row*3)%4);
    if(row===0&&i%4===1)lamp(x+.22,y+.91,z+2.07,!q||i%5===1);
   }
  }
  if(!high){
    for(let j=0;j<W/4.14;j++){
     const x=j*4.14-.56,y=2.69+Math.sin(j*.19)*.24,z=-5.88;
     B(x,y,z,4.16,.36,1.39,2);B(x,y+.25,z+.64,4.16,.106,.14,6,0,1);B(x,y+.25,z-.63,4.16,.106,.14,6,0,1);
     if(j%3===0){bar(x,y-.15,z,x-.25,-2.8,z-1.27,.55,2);B(x,y-.34,z,1.27,.23,1.75,3);}
    }
    const trY=3.41,trZ=-5.94, tramX=q?32.03:13.21;
    B(tramX,trY,trZ,3.78,1.23,1.52,5,q?-.11:0,1);B(tramX,trY+.67,trZ,3.93,.23,1.64,6,q?-.11:0,1);
    for(let i=-2;i<=2;i++){const X=tramX+i*.58;B(X,trY+.09,trZ+.76,.40,.51,.061,q&&i%3?1:7,q?-.11:0,q&&i%3?0:3);B(X,trY+.12,trZ+.82,.056,.57,.063,5,0,1);}
    CY(tramX-1.13,trY-.56,trZ,.56,.52,.56,2,0,1,PI/2);CY(tramX+1.13,trY-.56,trZ,.56,.52,.56,2,0,1,PI/2);
  }else{
    const X=31.12,Z=-11.72,y=5.31;
    const split=q?.52:0;
    col(X-2.65,y-3.62,Z,11.52,1.73,1,43);col(X+2.77,y-3.78,Z,11.36,1.91,1,47);
    arch(X,y+4.91,Z+.14,2.75,.98,.66,2,.03,PI-.02,16);
    B(X-split,y+8.0,Z-.52,6.77,.34,2.7,3,q?.18:0);
    roof(X-split,y+8.24,Z-.48,6.62,2.59,2.77,9,0);
    for(const sg of [-1,1]){
      bar(X+sg*2.61,y+5.04,Z+1.13,X+sg*.43,y+1.41,Z+2.25,.13,6,1,'cyl');
      bar(X+sg*2.22,y+4.21,Z+1.05,X+sg*1.28,y+.89,Z+2.03,.12,6,1,'cyl');
    }
    O(X+1.06,y+1.37,Z+1.97,.41,1.31,.61,7,0,q?3:7,.23,.17);
  }
  forestFloor();
 }
 if(id===11){
    // Windglass Belfry: a vertical cliff stair wrapped around a swinging
    // terrace void. The bell sits behind the gameplay plane.
    const X=23.1,Z=-13.47,bottom=-6.8;
    for(const s of [-1,1]){
      const XX=X+s*(s<0?12.56:9.84);
      col(XX,bottom,Z,22.42,2.37,1,s+27);
      col(XX+s*1.95,bottom,Z-1.19,19.40,1.64,1,s+33);
      B(XX,13.9,Z,3.33,.85,2.56,3);
      for(let j=0;j<7;j++){B(XX-s*.63,j*2.13-2.57,Z+1.62,1.66,.16,.41,6,0,1);}
      if(!q)vine(XX-s*.46,11.76,Z+1.47,14,.65,s+8);
      else cluster(XX-s*.12,10.88,Z+1.69,43+s,.69,5);
    }
    arch(X-1.28,1.19,Z,10.63,1.83,1.31,1,.018,PI-.03,21);
    arch(X-1.28,1.63,Z+.93,9.54,.48,.52,2,.025,PI-.02,18);
    for(let j=0;j<4;j++)B(X-.79,12.23+j*.49,Z-1.37,24.98-j*1.52,.38,3.15-j*.26,j%3===0?3:2);
    const bellX=X-.37,bellY=7.09,bellZ=Z+.66;
    const bx=q?.11:-.14;
    CY(bellX,bellY+2.19,bellZ,.64,3.70,.64,5,bx,1);
    S(bellX,bellY+.21,bellZ,2.65,2.75,2.69,6,bx,1,.21);
    CY(bellX+.04,bellY-.64,bellZ,3.15,1.01,3.16,5,bx,1);
    CY(bellX+.12,bellY-1.11,bellZ,3.58,.32,3.42,6,bx,1);
    CY(bellX+.18,bellY-1.25,bellZ,3.25,.13,3.23,0,bx,1);
    CY(bellX+.31,bellY-1.68,bellZ,.17,.87,.16,5,bx,1);
    S(bellX+.33,bellY-2.09,bellZ,.49,.47,.51,6,0,1);
    for(let j=0;j<9;j++){
      const a=j*TAU/9;
      if(q&&j%3===1){O(bellX+Math.cos(a)*1.88,bellY-1.6,bellZ+Math.sin(a)*1.61,.33,.79,.21,7,.48,7,.31,-a);continue;}
      B(bellX+Math.cos(a)*1.4,bellY-.53,bellZ+Math.sin(a)*1.39,.19,.93,.17,6,bx,1,0,-a);
    }
    if(q)cluster(bellX+.81,bellY-.83,bellZ+1.6,75,.48,4);
    // Functional bell tower's masonry stairs and aged ropes rather than
    // filling the crossing with noisy props.
    for(let j=0;j<7;j++){
      const x=14.2+j*2.83,y=1.15+Math.max(0,j-2)*.76;
      const z=Z+3.22+(j%2)*.38;
      if(j<2||j>4){
        B(x,y,z,2.9,.32,2.13,3);
        B(x,y+.32,z+.95,2.93,.11,.16,6,0,1);
        bar(x-.16,y-.11,z+.06,x-2.11,y-2.2,z-.82,.31,2);
      }
    }
    bar(13.92,12.9,Z+3.27,13.92,-.98,Z+3.27,.099,6,1,'cyl');
    bar(15.83,12.9,Z+3.32,15.83,-.98,Z+3.32,.099,6,1,'cyl');
    lamp(35.42,4.69,Z+3.27,1);
 }
 if(theme===4){
   const core=id===9,positions=core?[27.29]:[8.7];
   if(core){
    for(const s of [-1,1]){
      const X=27.29+s*10.43,Z=-12.31;
      B(X,-.73,Z+1.45,8.3,.64,4.72,2,0);
      B(X+s*1.61,-.19,Z+1.66,5.21,.48,3.52,2,0);
      B(X+s*2.60,.20,Z+1.94,3.11,.31,2.89,3,0);
      col(X+s*4.61,-4.54,Z-.75,8.18,1.2,1,s+61);
      col(X+s*2.7,-4.54,Z-.92,6.49,.82,1,s+59);
      for(let i=0;i<5;i++)bar(X+s*2.13,-.06+i*.13,Z+i*.27,X+s*5.0,2.36+i*.42,Z-1.21+i*.13,.081,i%3?5:6,1,'cyl');
      lamp(X+s*3.22,.63,Z+2.84,!q||s<0);
      if(q)cluster(X+s*1.64,-.4,Z+2.21,23+s,.68,5);
    }
   }
   for(let k=0;k<positions.length;k++){
    const X=positions[k],z=core?-9.2:-14.69-(k%2)*1.83,y=core?3.86:3.36,r=core?6.16:4.51;
    // Same concentric containment instrument in both phases; its missing
    // sections and exposed energized seams show where it first split.
    for(let j=0;j<3;j++){
      const a=(!q?0:((j%2)?-.4:.37)),z0=z-.74-j*1.09;
      if(!q||j===2)arch(X,y,z0,r-j*.51,1.27+j*.24,.64,2,0,TAU,22);
      else{arch(X-.35,y-.57,z0,r-j*.51,1.32,.69,2,a,a+3.05,11);arch(X+.69,y+.54,z0+.43,r-j*.51,1.32,.68,2,a+3.45,a+PI*1.89,9);}
    }
    for(const s of [-1,1]){
       const x=X+s*5.41;col(x,-3.49,z+.81,7.72,1.18,1,k+3+s);
       bar(x,-2.92,z+.61,X+s*3.17,1.18,z+2.32,.42,5,1);
       bar(x,1.18,z+.77,X+s*2.12,3.19,z+1.26,.38,6,1);
       B(x,-.67,z+1.07,1.25,.39,1.19,4);
       if(q)cluster(x+.36,.12,z+1.81,k*14+s,.66,5);
       else{lamp(x+.62,.47,z+1.89,1);if(k===0)vine(x+.57,4.25,z+1.3,9,.61,k*7+s);}
    }
    const zc=z+.97;
    if(core){
      const colR=q?'#98639d':'#caab65', ringR=q?'#765571':'#a89365';
      for(let j=0;j<21;j++){
       const a=j*TAU/21+.07,xx=X+r*.84*Math.cos(a),yy=y+r*.84*Math.sin(a);
       if(!q||j%9<5){B(xx,yy,zc+.13,.36,.115,.09,ringR,a+PI/2,1);if(j%4===0)B(xx,yy,zc+.215,.17,.21,.08,colR,a,3);}
      }
    }
    if(!q){
      S(X,y,zc,2.85,3.04,2.81,12,0,7);
      S(X,y,zc+.12,1.49,1.65,1.39,7,0,3);
      T(X,y,zc,3.48,3.48,.69,6,.11,1,.37,.56);T(X,y,zc,3.79,3.79,.62,6,.19,1,1.17,-.37);
      for(let j=0;j<8;j++){const a=j*TAU/8+k*.39;O(X+Math.cos(a)*2.36,y+Math.sin(a)*2.29,zc+.24*Math.sin(j*2),.29,.52,.24,j%3?6:7,a,1,.33,a);}
    }else{
       O(X-.39,y+.41,zc+.2,1.13,2.84,1.41,7,.3,3,.41,.19);
       O(X+.47,y-.53,zc+.31,1.11,2.59,1.76,13,-.41,7,.34,.41);
       O(X+.08,y+.13,zc+1.11,.24,2.6,.32,7,.3,3,.13,.52);
       for(let j=0;j<13;j++){
        const a=j*TAU/13+k*.61,r=1.93+rand(j*k+14)*1.48,e=rand(j*191+k*17);
        O(X+Math.cos(a)*r,y+Math.sin(a)*r,zc+(e-.53)*1.53,.31+e*.38,.61+e*.34,.37+e*.28,j%4===0?7:9,a+j*.45,j%4===0?3:7,e*.42,a*.31);
       }
    }
   }
   for(let j=0;j<12;j++){
    const x=rand(j*749)*W,z=-5.11-rand(j*781+34)*1.86;
    if(q)cluster(x,-1.2,z,j+18,.32+rand(j*41)*.88,4);
    else if(j%2===0)flora(x,-1.18,z,.82,j);
   }
 }
 if(id===8){
   for(let X=3.13,k=0;X<W;X+=6.03,k++){
    const z=-5.5-(k%2)*1.19,wx=2.1,y=-.30;
    // Index aisles intervene in front of the distant containment view here;
    // the Core proper has an unobstructed aperture and no shelves.
    if(k%3!==2){
     B(X,y+2.19,z,wx+.26,4.19,.43,1,q&&k%4===1?.13:0);
     for(const sg of [-1,1])B(X+sg*1.12,y+2.2,z+.31,.23,4.41,.88,3);
     for(let j=0;j<5;j++){
      const Y=y+.45+j*.83;
      B(X,Y,z+.51,2.37,.14,.81,5,0,1);
      for(let l=0;l<5;l++)if(!q||(k+j+l)%3===0){
       const H=.27+rand(k*313+j*71+l*21)*.33,U=X-.83+l*.41;
       B(U,Y+.12+H*.5,z+.5,.24+rand(k*91+l*17)*.1,H,.41,(l+j)%5===0?7:l%3+2,q?rand(j*l+k)*.19:0,(l+j)%5===0?3:0);
       B(U,Y+.12+H*.55,z+.730,.16,.038,.038,6,0,1);
      }
     }
    }
   }
 }
 if(id===8){
   const Ink=q?'#363044':'#343f32',Cu=q?'#795f81':'#8d8364',band=q?'#4e435a':'#625f42';
   for(let i=0;i<3;i++){
     const X=21.87+i*11.61,Z=-16.19-(i%2)*.42,top=8.81+Math.sin(i*1.2)*.41;
     if(i>0)arch(X,top-.22,Z-.71,4.42,1.18,.75,1,.035,PI-.032,14);
     for(const sg of [-1,1]){
       col(X+sg*4.71,-2.71,Z,top+2.61,1.28,1,23+i*13+sg);
       bar(X+sg*4.46,top-.53,Z+.24,X+sg*3.94,3.19,Z+1.24,.16,Cu,1,'cyl');
     }
     B(X,top,Z+.27,8.89,.51,1.36,band);B(X,top+.34,Z+.86,8.84,.13,.14,Cu,0,1);
     B(X,2.98,Z-.11,8.43,10.27,.76,Ink);
     for(let j=0;j<9;j++){
       const y=.03+j*.79;B(X,y,Z+.76,8.45,.16,1.56,band);
       B(X,y+.11,Z+1.52,8.44,.065,.083,Cu,0,1);
       for(let k=0;k<14;k++){const l=rand(i*1973+j*773+k*119),H=.26+l*.36,x=X-3.8+k*.583;
        if(l<.29&&q||l<.18)continue;
        B(x,y+.12+H*.5,Z+.71,.23+l*.21,H,.52,k%7===0?4:k%3+2,0);
        if(k%6===1)B(x,y+.22+H*.43,Z+1.01,.083,.125,.05,(j+k)%9===0?7:Cu,0,(j+k)%9===0?3:1);
       }
     }
     for(let j=0;j<2;j++)lamp(X+(j-.5)*7.8,4.13,Z+1.77,!q||i===1);
   }
 }
 if(theme===5){
   for(let j=0;j<W/4.4;j++){
    const x=j*4.4;B(x,.37,-11.27,4.42,.62,5.88,1);B(x,.72,-8.37,4.4,.12,.34,6,0,1);
    if(j%2===0){B(x,.13,-7.57,1.52,.52,2.63,2);}
   }
   const sections=id===4?[8.6,29.5,49.5]:[15.61,43.4];
   for(let k=0;k<sections.length;k++){
    const X=sections[k],z=-10.5-(k%2)*1.9,y=id===4?3.73:(k===0?3.66:4.11);
    if(id===4){
      for(let a=-1;a<=1;a+=2){
       const XX=X+a*8.72;
       bar(XX,-3.8,z-3.39,XX,15.8,z-3.70,1.37,1,0,'bevel');
       bar(XX,4.2,z-3.39,X+a*3.1,12.85,z-4.30,.69,2,0,'bevel');
      }
      const yy=12.69;B(X,yy,z-3.79,19.90,1.89,2.74,2);
      B(X,yy-.77,z-2.47,19.92,.27,.21,6,0,1);
      for(let j=0;j<5;j++)B(X-6.25+j*3.11,yy-.34,z-2.38,2.33,.29,.19,j%2?1:0);
    }else{
      const sd=q?['#42303d','#644455','#89646a']:['#44372e','#685444','#937554'];
      const wide=k===0?16.7:12.72;
      B(X,5.39,z-4.91,wide,19.92,2.47,sd[0]);
      B(X,7.67,z-2.73,wide-1.67,13.31,1.32,sd[1]);
      B(X,11.19,z-1.93,wide-2.85,.91,3.27,sd[2]);
      for(const sg of [-1,1]){
       const xx=X+sg*wide*.46;
       col(xx,-4.92,z-2.38,18.64,2.09,1,k*17+sg);
       B(xx+sg*.45,7.96,z-.98,.71,15.61,.68,sd[0]);
       bar(xx,4.71,z-1.27,X+sg*4.41,9.12,z-.41,.65,sd[0],0,'bevel');
      }
      for(let j=0;j<4;j++){
       const x=X+(j-1.5)*2.31,Z=z-2.07;
       CY(x,12.37+(j%2)*1.31,Z,1.38,4.49+(j%2)*1.38,1.46,sd[0],0);
       CY(x,14.46+(j%2)*2.01,Z,1.81,.31,1.91,sd[2],0,1);
       bar(x,10.54,Z,x+.51,6.23,Z+.38,.81,5,1,'cyl');
      }
      // Dark skirt and spacious center create a proper smelter silhouette.
      arch(X,2.07,z-.17,5.67,1.72,1.31,1,.056,PI-.06,15);
      B(X,5.94,z+.59,9.99,.46,1.27,sd[0]);
      B(X,5.64,z+1.11,9.97,.071,.14,sd[2],0,1);
    }
    col(X-6.53,-3.02,z-.61,12.24,1.63,1,k);
    col(X+5.84,-3.02,z-.61,12.24,1.67,1,k+1);
    const high=8.31;
    B(X-.32,high,z+1.27,13.17,.67,1.0,2);
    for(let j=0;j<7;j++){
     const s=X-5.67+j*1.77;B(s,high+.44,z+1.27,1.7,.37,.89,1);
     B(s,high-.43,z+1.58,.26,.19,.33,6,0,1);
     if(!q||j%3===1)B(s,high+.65,z+1.72,.21,.15,.105,7,0,3);
    }
    for(const a of [-1,1]){
      const X2=X+a*4.18,Y2=y+1.22;
      gear(X2,Y2,z-.53,a>0?1.55:1.91,5,k+a*.77,a>0?12:16);
      bar(X2,Y2,z+0.23,X+a*3.3,8.03,z+1.24,.23,6,1,'cyl');
      CY(X+a*3.46,1.46,z+1.34,.58,2.01,.61,5,a*.2,1);
      CY(X+a*3.46,1.55,z+1.35,.96,.28,.96,6,a*.2,1);
      if(a>0&&q)cluster(X+a*3.46,.51,z+1.75,k*8+13,.58,5);
    }
    if(id===4){
      const vv=q?.45:-.05;
      for(let l=0;l<=4;l++){
        const n=l-2;
        B(X+n*.72,y+.12+n*vv,z+1.35,.21,2.88,.41,6,n*.09,1);
        B(X+n*.72,y+.14+n*vv,z+1.53,.10,2.79,.06,q?13:7,n*.09,q?7:3);
      }
      B(X,y+1.9,z+1.14,4.5,.52,1.14,2,q?.17:0);B(X,y-1.64,z+1.22,4.8,.36,1.42,5,q?.13:0,1);
    }else{
      // Fireproof arched crucible. Candle-orange active liner, cold purple
      // skin and jagged thermal shock fissures in Hollow.
      arch(X,y-.39,z+.10,2.29,.93,.52,3,0,TAU,18);
      CY(X,y-.45,z+.18,4.1,.46,4.1,2,0,0,PI/2);
      CY(X,y-.45,z+.48,3.41,.23,3.41,q?8:5,0,1,PI/2);
      CY(X,y-.7,z+.63,2.62,.19,2.62,q?9:7,0,q?7:3,PI/2);
      CY(X,y-.86,z+.74,1.91,.20,1.91,q?8:14,0,q?7:3,PI/2);
      for(let j=-2;j<=2;j++){
        const a=j*.69;bar(X+j*.55,y-1.5,z+.90,X+j*.82,y+1.04,z+.92,.13,q?6:5,1,'cyl');
        if(q)O(X+j*.64,y+a*.51,z+1.03,.14,.94,.12,7,j*.23,3);
      }
    }
    if(!q&&k%3===0)vine(X-6.41,7.68,z+.85,10,.51,k+32);
   }
   for(let j=0;j<W/3.1;j++){
     const x=j*3.1,z=-7.84;B(x,-1.5,z,3.15,.51,1.04,1);
     B(x,-1.21,z,2.91,.061,.74,q?8:6,0,1);
     B(x,-1.13,z+.47,3.14,.21,.23,2);
     if(j%3===0&&q)cluster(x+.88,-1.09,z+.77,j,.37,3);
   }
 }
 /* Shared near strata, deliberately below traversable elevation. Broken silhouettes
    are placed asymmetrically to maintain readability in the foreground. */
 for(let i=0;i<8;i++){
   const x=(i+.25)*W/7,z=2.39+rand(i*937+23)*.48,y=-3.84-rand(i*187+4)*.81;
   const w=.92+rand(i*291+25)*1.17;
   O(x,y,z,w,.82+rand(i*347)*.86,1.15+rand(i*431)*.83,0,rand(i*744)*.38-.19,0,.23,i*.7);
   if(!q&&i%5===0)flora(x+.49,y+.56,z+.46,.53+rand(i*11)*.31,i*7+1);
   if(q&&i%4===1)cluster(x+.1,y+.33,z+.13,19+i,.45,3);
 }
 const flutter=[];
 if(!q)for(let i=0;i<A.length;i++){let a=A[i];if(a[0]==='leaf'&&a[9]===5)flutter.push(i)}
 FR_ART_MOTION.set(A,{motion,flutter,buf:A.slice(),ref:[]});
 return A;
}
function animateEnvironment(base,t,phase,g){
 const m=FR_ART_MOTION.get(base);if(!m)return base;
 const powered=g?.links?.sluice;
 for(const r of m.motion) {
   let a=r.speed*t*(phase&&r.type==='wheel'&&!powered?.03:1),co=Math.cos(a),si=Math.sin(a);
   for(let i=r.from;i<r.to;i++){let v=base[i],p=m.ref[i]??(m.ref[i]=v.slice());m.buf[i]=p;
    if(r.type==='wheel'){let x=v[1]-r.x,y=v[2]-r.y;p[1]=x*co-y*si+r.x;p[2]=x*si+y*co+r.y;p[8]=v[8]+a}
    else{p[10]=v[10]+Math.sin(a+r.offset)*.31;p[11]=v[11]+Math.sin(a*.8+r.offset)*.52;p[8]=v[8]+Math.sin(a*.56)*.48}
   }
 }
 for(const i of m.flutter){const v=base[i],p=m.ref[i]??(m.ref[i]=v.slice());m.buf[i]=p;
   let wind=Math.sin(t*2.2-v[1]*.39)*(.08+.055*Math.sin(t*.42-v[1]*.1));p[1]=v[1]+wind*.22;p[8]=v[8]+wind;p[10]=v[10]+wind*.44;
 }
 return m.buf;
}

