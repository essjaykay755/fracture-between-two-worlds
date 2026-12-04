/* Runtime set, interactive pieces, and atmospheric dressing. */
const FR_THEMES=[
 ['#7e6e58','#d2b791','#33344c','#7d88a1'],
 ['#535638','#b4aa74','#373943','#75868a'],
 ['#59594d','#b0b59e','#364961','#a0b3be'],
 ['#986f5e','#efd09e','#4d414b','#a19397'],
 ['#565462','#9e99a6','#343344','#8580b6']
];
const FR_REGION=['The Forgotten Observatory','The Living Canopy','The Sunken Aqueduct','The City of Echoes','The Fracture Core'];
const FR_ROMAN=['I','II','III','IV','V'];
function frStage(g,phase,t,visibleX,gfx=true,drawP=null){
 const r=g.room,p=drawP||g.p, q=phase,a=[],W=r.w,pal=FR_THEMES[r.theme], base=pal[q*2], stone=pal[q*2+1],warm='#eac98a',cold='#97dce0', sig=q?cold:warm;
 const box=(x,y,z,sx,sy,sz,c,rz=0,m=0,rx=0,ry=0)=>a.push(['bevel',x,y,z,sx,sy,sz,c,rz,m,rx,ry]);
 const add=(shape,x,y,z,sx,sy,sz,c,rz=0,m=0,rx=0,ry=0)=>a.push([shape,x,y,z,sx,sy,sz,c,rz,m,rx,ry]);
 const range=26;
 for(const o of frRenderSupports(g.platformPositions(phase))){
  const x=o.x+o.w*.5, y=o.y;
  if(o.x>visibleX+range||o.x+o.w<visibleX-range)continue;
  if(o.gate){
   const c=o.membrane?'#86cada':q?'#988cac':'#c5a17e';
   for(let i=0;i<6;i++){
     let yy=y-o.h/6*(i+.5);
     box(x,yy,.04,o.w*.79,o.h/6*.95,1.6,o.membrane?c:base,0,o.membrane?7:0);
     box(x-o.w*.47,yy,.85,.09,o.h/6*.91,.065,c,0,3);
     box(x+o.w*.46,yy,.85,.07,o.h/6*.91,.06,c,0,1);
   }
   continue;
  }
  const move=o.move, thick=o.h>=1?2.04:o.anchor?1.44:1.07;
  const lipZ=o.h>=1?-.07:o.anchor?-.36:-.49;
  const eligible=o.mask===1?'#aad2a2':o.mask===2?'#dfba82':q?'#9eacc0':'#cdb997';
  const activeAccent=o.converge?'#9bf0dd':o.anchor?'#ffc58a':o.mask!==3&&o.mask!==undefined?eligible:stone;
  const laneMat=r.theme===1?2:r.theme===4?1:0;
  const fascia=q?['#48516a','#535361','#59778a','#695763','#645984'][r.theme]:['#a57c4f','#706044','#78928a','#b07553','#7d8396'][r.theme];
  const brass=q?'#917b95':r.theme===2?'#698274':r.theme===4?'#b09aa4':'#a57957';
  const left=Math.max(o.x,visibleX-range-2),right=Math.min(o.x+o.w,visibleX+range+2);
  if(o.h>1)box(x,y-.98,-.12,o.w-.022,1.84,1.93,base,0,laneMat);
  let n=Math.ceil(o.w/(o.h>1?2.72:1.32)), dx=o.w/n;
  let i0=Math.max(0,Math.floor((left-o.x)/dx)),i1=Math.min(n,Math.ceil((right-o.x)/dx));
  for(let i=i0;i<i1;i++){
   const cx=o.x+(i+.5)*dx;
   // The tread owns the exact collision elevation. Recess the hidden body roof
   // instead of drawing two color layers on the same plane.
   if(o.h<=1){const recess=Math.min(.055,o.h*.20);box(cx,y-(o.h+recess)*.5,lipZ,dx-.025,o.h-recess,thick,base,0,0);}
   box(cx,y-.076,lipZ,dx-.035,.152,thick+.075,stone,0,laneMat);
   box(cx,y-.152,lipZ+thick*.5-.012,dx-.045,.055,.064,activeAccent,0,o.mask===1||o.mask===2||o.converge?3:1);
   if(o.h>.8){
    box(cx,y-.25,.89,dx*.97,.107,.16,fascia,0,r.theme===4?1:0);
    box(cx,y-.52,.91,dx*.99,.07,.10,base);
    if(r.theme===0||r.theme===3){
     // Limestone relief left subordinate to the gold/amber traversal lip.
     box(cx-dx*.19,y-1.05,.86,.34,.78,.24,fascia,0,1);box(cx+dx*.22,y-.93,.895,.56,.42,.14,base);
     for(let j=0;j<2;j++)box(cx+dx*.22,y-.82-j*.22,.981,.46,.026,.027,brass,0,1);
     if(i%3===1)add('leaf',cx-dx*.19,y-.91,1.018,.15,.31,.025,stone,.18,.0);
    }else if(r.theme===1){
     for(let j=0;j<3;j++){let z=j/3;box(cx+dx*(z-.34),y-.78-z*.24,.90,.094+z*.05,.96+z*.17,.16,j%2?fascia:base,.54-z*.74,2)}
     if(i%2===0)add(q?'rock':'leaf',cx+dx*.15,y-.42,.97,.37,.37,.23,q?'#737681':'#7c8b4b',-.31,5);
    }else if(r.theme===2){
     box(cx,y-1.15,.91,dx*.69,.24,.16,fascia,0,1);
     for(let k=-1;k<=1;k++){let dx2=k*.42;box(cx+dx2,y-.90,.96,.24,.59,.137,brass,0,1);box(cx+dx2,y-.83,1.044,.09,.31,.025,q?'#99b8c3':'#f0d4a6',0,0)}
    }else{
     for(let k=-1;k<=1;k++)box(cx+k*.32,y-1.14,.995,.13,.81,.14,k?base:fascia,k*.33,1);
     box(cx,y-.53,.97,dx*.53,.036,.07,'#9aaad0',0,1);
    }
   }
   // Two geometric silhouettes, not just two colors, identify alternate supports.
   if(o.mask===1||o.mask===2){
    const fz=lipZ+thick*.53;
    if(o.mask===1)add('leaf',cx,y-.14,fz,.13,.15,.025,eligible,-.58,3);
    else for(const sig of [-1,1])box(cx+sig*.099,y-.141,fz,.065,.054,.031,eligible,0,3);
   }
   if((i%2===0&&o.h>1.2)||move){add('cyl',cx,y-.33,thick*.5+.02,.07,.041,.07,activeAccent,0,1,Math.PI/2);}
   if(i%4===0&&o.h>=1&&phase===0&&o.mask!==2){
    for(let f=0;f<3;f++)add('leaf',cx-.46+f*.13,y+.012+f*.014,-1.04,.20,.34+f*.08,.18,'#769060',-.37+f*.34,5,.23);
   }
  }
  if(move){box(x,y-.25,-.88,o.w+.2,.22,.3,base,0,1);let key=o.move.link;
   for(let j=0;j<2;j++){const xx=j?o.x+o.w-.16:o.x+.16;box(xx,y+.36,-.66,.11,1.12,.14,stone,0,1);box(xx,y+.92,-.82,.22,.13,.23,(g.links[key]||!key)?sig:base,0,(g.links[key]||!key)?3:0)}
   box(x,y+.89,-.81,o.w-.12,.075,.11,stone,0,1);
   if(o.anchor){add('torus',x,y-.27,1.01,.34,.34,.064,activeAccent,t*.25,3);add('torus',x,y-.27,1.015,.21,.21,.046,activeAccent,-t*.44,1);}
   if(g.anchor?.id===o.id&&g.anchor.end>g.time)add('torus',x,y-.33,1.02,o.w*.86,.21,.09,'#89eee3',0,3);
  }
 }
 for(const h of g.hazards(phase)){
  if(h.x>visibleX+range||h.x+h.w<visibleX-range)continue;
  const cya=q?'#5279aa':'#528d76';
  box(h.x+h.w*.5,h.y-h.h*.72,-2.5,h.w,.145,8,q?'#283447':'#31594b',0,4);
  for(let j=0;j<Math.min(25,Math.max(6,h.w));j++){let wr=.18+.31*(.5+.5*Math.sin(j*5.8));let n=(j*1.618+t*(q?.69:1.03))%h.w;let z=-4.5+(j%7)*.74;box(h.x+n,h.y-h.h*.72+.083,z,wr,.009,.023,q?'#506f9b':'#608e7e',0,1);}
  for(let x=h.x+.3;x<h.x+h.w;x+=.69)if(Math.abs(x-visibleX)<range){
   const xx=x+Math.sin(x*3)*.13;
   add('cone',xx,h.y-.13,-.06,.33,.65,.32,cya,Math.sin(x*2)*.16,7,0,.2);
   if((Math.floor(x*3)&3)===0)add('rock',xx,h.y-.04,-.22,.17,.55,.16,q?'#7eb5ce':'#83cab0',-.21,7);
  }
 }
 for(const n of r.nodes||[]){
  if(!g.nodeVisible(n,phase)||Math.abs(n.x-visibleX)>range)continue;
  const {x,y}=n,lit=g.meets(n),c=n.type==='ability'?'#efdf9d':n.type==='secret'?'#e6c49d':sig;
  if(n.type==='portal'){
   const z=-.85;add('torus',x,y+1.27,z,1.62,2.63,.38,stone,0,1);add('torus',x,y+1.27,z+.21,1.37,2.24,.08,lit?sig:base,0,lit?3:0);box(x,y+.045,z,1.69,.09,.65,stone);
   if(lit)for(let i=0;i<6;i++){let yy=y+.23+((t*.57+i*.31)%1.91);add('leaf',x+Math.sin(t+i*2)*.45,yy,z,.05,.24,.07,sig,.10,3)}
  }else if(n.type==='lore'){
   box(x,y+.38,-.76,.62,.75,.36,base,0,0,-.17);
   box(x,y+.79,-.73,.86,.11,.44,stone,0,1,.27);
   for(let j=0;j<3;j++)box(x,y+.835+j*.017,-.49+j*.036,.48-j*.09,.02,.027,c,0,3,.22);
  }else if(n.type==='checkpoint'){
   box(x,y+.1,-.65,1.08,.20,.84,base);box(x,y+.26,-.65,.82,.18,.63,stone,0,1);
   box(x,y+.59,-.65,.44,.54,.39,base);add('torus',x,y+.96,-.64,.64,.64,.16,stone,t*.32,1,0,.28);
   add('torus',x,y+.96,-.52,.43,.43,.09,c,-t*.42,3,.11);
   add('rock',x,y+.96+Math.sin(t*2)*.046,-.56,.15,.23,.17,c,t*.64,3);
  }else if(n.type==='switch'||n.type==='finish'){
   const isEnd=n.type==='finish', hh=isEnd?2.4:1.2, sz=isEnd?1.83:1.10;
   box(x,y+.13,-.75,sz+.3,.26,.83,base);box(x,y+hh*.47,-.75,sz*.85,hh*.76,.68,stone);
   add('torus',x,y+hh,-.38,sz,sz,.18,base,t*.15,1);
   add('torus',x,y+hh,-.20,sz*.83,sz*.83,.09,c,-t*.6,3,0,.18);
   add('rock',x,y+hh,-.18,sz*.25,sz*.44,.28,c,t*.52,3,0,t*.83);
  }else if(n.type==='ability'||n.type==='secret'){
   const s=n.type==='ability'?1:.7;
   box(x,y+.13,-.36,s,.26,.70,base);box(x,y+.36,-.36,s*.55,.37,.42,stone,0,1);
   add('torus',x,y+.94,-.30,s*.84,.78,.08,c,t*.48,1,t*.55);
   add('rock',x,y+.94+Math.sin(t*2.4)*.10,-.26,s*.23,.49,.22,c,t*.49,3,0,-t*1.6);
  }
 }
 for(const side of r.exits||[]){
  let x=side.side==='right'?W-.54:.5;
  if(Math.abs(x-visibleX)<20){
   const c=g.meets(side)?sig:'#b58c93';box(x,.96,-1.12,.12,1.88,.18,base);add('leaf',x,.91,-1.0,.25,.37,.08,c,side.side==='right'?-Math.PI/2:Math.PI/2,3);
  }
 }
 for(const e of g.enemies){if(e.dead||!phaseHas(e.mask,phase)||Math.abs(e.x-visibleX)>range)continue;
  if(typeof drawEnemy==='function'){
    if(BOSS[e.type])drawEnemy(a,{...e,converging:g.con>t&&g.inField(e.x,e.y),exposed:g.bossVulnerable(e,phase)},t,phase);
    else drawEnemy(a,e,t,phase);
  }else add('rock',e.x,e.y+e.h*.5,0,e.w,e.h,e.w,'#b8776c');
  if(BOSS[e.type]&&e.wind>0){
   const same=e.swingPhase===phase,k=e.pattern, c=same?(phase?'#b3a2ef':'#f3ae76'):'#52636d';
   const fx=e.x+e.face*e.range*.52,w=e.range*.95,charged=1-e.wind/(e.windBase||.9);
   box(fx,e.y+.024,.12,w,.024,1.07,c,0,1);
   for(let i=0;i<6;i++){
    const x=e.x+e.face*(.65+i*e.range*.15),on=i/6<=charged;
    box(x,e.y+.038,.67,.13+.03*i,.034,.041,c,.10,same&&on?3:1);
   }
   if(k?.front){const y=e.y+.15+(1-charged)*.17;
    for(const x of k.id==='reversal'?[e.x-1.82,e.x+1.82]:[e.x+e.face*1.82])add('torus',x,y,.2,.54,.48,.14,c,0,same?3:1,Math.PI*.5);
   }
  }
 }
 // The moving fronts are real colliders in sim.js. Use half-height, phase-paired prongs.
 for(const a1 of g.fronts||[]){
  if(Math.abs(a1.x-visibleX)>range)continue;
  const matched=a1.phase===phase, mat=matched?3:1,col=matched?a1.color:'#657984';
  if(!matched&&!gfx)continue;
  const fade=Math.min(1,a1.ttl/.19),hh=Math.max(.18,a1.depth)*fade;
  const y=a1.y;
  for(let m=0;m<4;m++){const x=a1.x-a1.dir*m*.13;add('leaf',x,y+hh*.44,-.18+m*.15,.21,.58*hh+.12,.29,col,a1.dir*(.23+m*.077),mat,.2);}
  box(a1.x,y-.025,.06,a1.w,.045,1.17,col,0,mat);
 }
 // The linked machinery actually changes. This water is drawn deep behind
 // the path and never masquerades as a walkable foot surface.
 if((r.id===3&&g.links.sluice)||(r.id===10&&g.links.reservoirValve)){
  const key=r.id===3?'sluice':'reservoirValve', since=Math.max(0,t-(g.links[key+'_t']||0));
  const s=Math.min(since*.75,1), x0=r.id===3?22.5:16.1, count=gfx?6:3;
  for(let j=0;j<4;j++){
   const x=x0+j*(r.id===3?5.2:4.5),z=-9.4-j*.46,y=-2.0+s*.83;
   if(Math.abs(x-visibleX)>22)continue;
   const col=phase?'#5f98b4':'#679d83';
   add('box',x-2.33,y,z,4.68,.063,2.84,col,0,4);
   for(let k=0;k<count;k++){
    const qx=x+(k/(count-1)-.5)*1.16,dy=(t*(1.53+k*.14)+j*.98+k*.47)%3.3;
    add('box',qx,y+dy-.22,z+.83,.024,.14+(k%3)*.11,.034,phase?'#9cc4cf':'#9eb6a7',-.032,4);
   }
  }
 }
 if(r.id===9&&g.links.release){
  const core=28.7;
  if(Math.abs(core-visibleX)<25){
   const s=.36+.64*Math.min(1,(t-(g.endingStart||t))/3+.18),angle=t*.17;
   for(let j=0;j<7;j++){
    const phi=angle+j*Math.PI*2/7;
    add('leaf',core+Math.cos(phi)*3.72,4.42+Math.sin(phi)*3.18,-7.7,.13,.53*s,.18,j%2?'#e6b57e':'#9acbdb',phi+.71,3);
   }
  }
 }
 if(g.relay){
  // Observable energy path: emitter sends one pulse, the receiver is already linked.
  const a1=g.relay,age=t-a1.t,far=a1.x+Math.min(14,W-1-a1.x);
  if(age>=0&&age<2.8){
   const max=far-a1.x,clr=phase?'#98e6df':'#f7d99a';
   for(let j=0;j<Math.floor(max*1.6);j++){
    const dx=j*.61, progress=(age-.16)*7.4;
    if(dx>progress||dx<progress-4.25)continue;
    const yy=a1.y+.54-Math.min(1.52,dx*.19),zz=-1.48;
    box(a1.x+dx,yy,zz,.42,.049,.11,clr,dx<8?-.12:0,3);
    if(j%3===0)add('sphere',a1.x+dx,yy+.055,zz,.12,.12,.10,clr,0,3);
   }
  }
 }
 if(g.mode!=='title'&&(!g.death||g.death>.26)){
  const feetY=p.y;
  if(p.ground){add('sphere',p.x,feetY+.013,.12,.83,.021,.66,q?'#2a2b36':'#494439',0,0);}
  if(typeof drawDrifter==='function')drawDrifter(a,p,t,phase);else add('sphere',p.x,p.y+.72,0,.63,1.44,.50,'#a95741');
  if(g.denied>.015&&gfx){for(let j=0;j<2;j++)add('torus',p.x,p.y+.79,0,.25+(1-g.denied/.24)*.85+j*.16,.52+j*.21,.068,'#9d8ab9',j*.39,7,0,.23);}
  if(p.dash>0)for(let j=1;j<5;j++)add('leaf',p.x-p.face*j*.24,p.y+.7,-.078,.44,.11,.08,j%2?'#8ddcdf':'#b8f9ed',0,3);
 }
 if(gfx)for(const f of g.fx)add('box',f.x,f.y,f.z,f.s,f.s*1.14,f.s,f.col,f.life*3,3);
 // Seeded, depth-layered motion. Wind lifts drifting ash; condensation falls.
 if(g.field&&g.con>g.time){
  const rem=g.con-g.time,pulse=rem<1.25?.62+.38*Math.sin(t*(gfx?9:1)):1;
  for(const o of r.plats)if(o.converge&&g.inField(o.x+o.w*.5,o.y)&&Math.abs(o.x+o.w*.5-visibleX)<21){
   for(let i=0;i<3;i++){const x=o.x+o.w*(i+1)/4, y=o.y+.12+(.1+.23*((t*.81+i*.29)%1))*pulse;
    add('leaf',x,y,.17,.037,.17,.055,'#a4f4df',-.27,3);
   }
  }
 }
 if(g.links.release&&r.id===9){
  const xx=r.w-1.85,hy=r.finishY??0;
  add('torus',xx,hy+1.65,-.55,2.0,3.02,.22,'#c2906c',0,1);add('torus',xx,hy+1.65,-.45,1.84,2.87,.08,'#a9efdf',0,3);
  for(let i=0;i<14;i++)add('leaf',xx+Math.sin(t+i*7.2)*.71,hy+(i*.261+t*.53)%2.9+.2,-.415,.043,.30,.043,i%2?'#f1cc89':'#78d0e4',.12,3);
 }
 const ct=gfx?50:13;
 for(let i=0;i<ct;i++){
  const xx=(((i*41.137+t*(q?.35:.16)+g.r*11)%74)+Math.floor((visibleX-30)/74)*74);
  const x=xx<visibleX-25?xx+74:xx;
  if(Math.abs(x-visibleX)>24)continue;
  const z=-12+(i%7)*2.23,y=(((i*11.231+t*(q?-.34:.107))%13+13)%13)+.20;
  let pulse=.5+.5*Math.sin(i*5.03+t*.9); if(!q&&pulse<.23)continue;
  const s=(q?.03:.024)+pulse*.038;
  add(q?'box':'sphere',x,y,z,s*q+s,q?s*1.7:s,s,q?(i%4?'#959ba7':'#c7aff2'):(i%5?'#b4c6a0':'#f4de9a'),i*.7+t*.35,3);
 }
 return a;
}
