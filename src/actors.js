/* FRACTURE / procedurally articulated inhabitants.  Full-width mesh extents, +Y up. */
const FractureActors=(()=>{
'use strict';
const PI=Math.PI,TAU=PI*2, clamp=(n,a=0,b=1)=>Math.max(a,Math.min(n,b)), lerp=(a,b,t)=>a+(b-a)*t, mix=(a,b,t)=>a.map((v,i)=>lerp(v,b[i],t)), ease=t=>t*t*(3-2*t), fmod=(v,m)=>((v%m)+m)%m;

function draw(out,sh,x,y,z,ww,hh,dd,col,rz=0,mat=0,rx=0,ry=0){
 if(ww<.001||hh<.001||dd<.001)return;
 out.push([sh,x,y,z,ww,hh,dd,col,rz,mat,rx,ry]);
}
function rig(out,x,y,z,f){
 return {
  f,
  mesh:(sh,px,py,pz,w,h,d,c,rz=0,m=0,rx=0,ry=0)=>draw(out,sh,x+f*px,y+py,z+pz,w,h,d,c,rz*f,m,rx,ry*f),
  part:(a,b,sh,w,d,c,m=0)=>{const dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2],xy=Math.hypot(dx,dy),len=Math.hypot(xy,dz);if(len<.005)return;draw(out,sh,x+f*(a[0]+b[0])/2,y+(a[1]+b[1])/2,z+(a[2]+b[2])/2,w,len,d,c,-Math.atan2(dx,dy)*f,m,Math.atan2(dz,xy));},
 };
}
function ik(a,b,l1,l2,flip=1){
 const dx=b[0]-a[0],dy=b[1]-a[1],raw=Math.hypot(dx,dy)||.001,len=clamp(raw,Math.abs(l1-l2)+.001,l1+l2-.001), ax=dx/raw,ay=dy/raw,proj=(l1*l1-l2*l2+len*len)/(2*len),h=Math.sqrt(Math.max(0,l1*l1-proj*proj))*flip;
 return [a[0]+ax*proj-ay*h,a[1]+ay*proj+ax*h,(a[2]+b[2])*.5];
}
const IRON='#262a31',UNDER='#273235',CERAMIC='#c2ab82',GLOVE='#435150',BRASS='#997a53',GILT='#c6a166',RUST='#963e31',POME='#71342e',HEM='#c16f52',CAPE='#692c2b',INK='#1f2c32',VENT='#444042',CRACK='#24343b';
const phaseC=(ph)=>ph===1||ph==='hollow'?'#93c7fa':'#e7b968';
const stridePose=[
 [.245,.061,-.019,-.24,.099],[.105,.061,-.034,-.111,.108],[-.035,.062,-.013,.062,.103],[-.175,.072,.018,.257,.12],
 [-.308,.138,.046,.365,.148],[-.121,.317,.073,.202,.123],[.115,.301,.060,.009,.098],[.246,.142,.016,-.174,.100]
];
// Heel strike, load, passing, toe-off, heel lift, swing, recovery, approach.
// The first coordinate stays linear through ground contact; raised poses ease between joint targets.
function cycle(u){
 const k=fmod(u,TAU)*8/TAU,i=Math.floor(k),a=stridePose[i],b=stridePose[(i+1)%8],v=k-i;
 return a.map((z,n)=>lerp(z,b[n],n===0&&i<3?v:ease(v)));
}
function keys(t,k){
 for(let i=1;i<k.length;i++){if(t<=k[i][0]){let v=clamp((t-k[i-1][0])/(k[i][0]-k[i-1][0]));return k[i-1].slice(1).map((z,j)=>lerp(z,k[i][j+1],ease(v)));}}
 return k[k.length-1].slice(1);
}
const bladePose=[
 // elapsed seconds, tool wrist x/y offset, torso x/y offset, blade angle, ribbon
 [[0,0,0,0,0,-.89,0],[.050,-.24,.17,-.11,-.045,2.53,0],[.073,.041,.185,-.024,-.04,.98,.26],[.112,.34,.145,.16,-.019,.11,1],[.164,.266,-.014,.148,-.044,-.59,.67],[.229,.07,-.052,.063,-.02,-.99,0],[.28,0,0,0,0,-.89,0]],
 [[0,0,0,0,0,-.89,0],[.048,-.18,.033,-.08,-.057,-2.08,0],[.080,.125,-.117,.054,-.038,-.91,.47],[.117,.276,.158,.133,.018,.56,1],[.169,.23,.29,.101,.039,1.32,.46],[.227,.10,.199,.043,.018,.14,0],[.28,0,0,0,0,-.89,0]],
 [[0,0,0,0,0,-.89,0],[.052,-.255,.35,-.134,-.049,2.49,0],[.076,.01,.289,-.042,-.059,1.42,.28],[.116,.306,.182,.187,-.081,.02,1],[.176,.254,-.159,.138,-.09,-.55,.43],[.241,.062,-.078,.045,-.042,-.94,0],[.28,0,0,0,0,-.89,0]]
];
function joint(m,p,scale=1,near=true){const [x,y,z]=p;m.mesh('sphere',x,y,z,.15*scale,.15*scale,.16*scale,IRON,0,1);if(near){m.mesh('cyl',x,y,z+.073*scale,.076*scale,.047*scale,.076*scale,GILT,0,1,Math.PI*.5);m.mesh('sphere',x,y,z+.099*scale,.039*scale,.040*scale,.029*scale,UNDER,0,1);}}
function leg(m,hip,ankle,far, toe=0){
 const knee=ik(hip,ankle,.337,.345,1), z=ankle[2],k=mix(hip,knee,.27),l=mix(knee,ankle,.89);
 m.part(hip,knee,'bevel',far?.176:.194,.191,far?'#47463b':'#59533e');
 m.part(k,mix(hip,knee,.81),'bevel',.151,.205,far?'#6b6147':'#837054');
 joint(m,knee,1,!far);
 m.part(knee,ankle,'bevel',.127,.153,IRON,1);
 const aa=mix(knee,ankle,.24),ab=mix(knee,ankle,.79);aa[2]+=far?.012:.061;ab[2]+=far?.012:.061;
 m.part(aa,ab,'bevel',far?.126:.156,.075,far?'#75725d':CERAMIC);
 m.mesh('bevel',l[0],l[1],l[2]+.013,.163,.081,.167,UNDER,.04,1);
 const dx=ankle[0]+.059,dy=Math.max(.057,ankle[1]-.020)+Math.sin(toe)*.018;
 m.mesh('bevel',dx,dy,z,.262,.108,.215,far?'#343a3b':'#3e4644',toe,1);
 m.mesh('wedge',dx+.075,dy+.025,z,.128,.073,.183,far?'#5c5542':'#897752',toe,1,0,Math.PI*.5);
 m.mesh('bevel',dx+.019,dy-.041,z,.239,.026,.203,IRON,toe,1);
}
function arm(m,shoulder,hand,far,phase,blade=null,using=0){
 const elbow=ik(shoulder,hand,.243,.263,-1),u=mix(shoulder,elbow,.29),k=mix(elbow,hand,.83);
 m.part(shoulder,elbow,'bevel',far?.137:.157,.161,far?'#594d39':UNDER);
 m.mesh('sphere',u[0],u[1]+.018,u[2],far?.177:.213,.172,.213,far?BRASS:GILT,.17,1);
 m.mesh('bevel',u[0]-.026,u[1]+.025,u[2]+.059,far?.115:.193,.079,.085,far?'#796f56':CERAMIC,.24,0);
 joint(m,elbow,.77,!far);
 m.part(elbow,hand,'bevel',far?.119:.152,.139,IRON,1);
 m.mesh('bevel',k[0],k[1],k[2],.128,.151,.146,far?GLOVE:BRASS,-.1,1);
 m.mesh('bevel',hand[0],hand[1],hand[2],.113,.110,.138,GLOVE,-.09,0);
 if(!far){
  const q=mix(elbow,hand,.65),col=phaseC(phase);
  m.mesh('bevel',q[0],q[1],q[2]+.082,.170,.217,.084,'#4c5959',.33,1);
  m.mesh('torus',q[0],q[1],q[2]+.132,.122,.122,.029,using?'#e3c38b':GILT,.26,1);
  m.mesh('sphere',q[0],q[1],q[2]+.143,.086,.086,.030,INK,0,5);
  m.mesh('bevel',q[0]+.011,q[1]+.008,q[2]+.162,.071,.013,.014,col,using?1.26:.52,3);
  m.mesh('bevel',q[0]-.006,q[1],q[2]+.165,.062,.011,.012,'#e6ac6f',using?-.75:2.12,3);
  if(using)m.mesh('torus',q[0],q[1],q[2]+.174,.205,.205,.024,col,0,3);
 }
 if(blade&&!far){
  const [angle,deployed,trail,sweepSign]=blade, sl=Math.sin(angle),cl=Math.cos(angle),len=.31+.49*deployed;
  const next=(r,d=0,z=0)=>[hand[0]+cl*r-sl*d,hand[1]+sl*r+cl*d,hand[2]+z];
  const darker=phase===1?'#4f7d93':'#a78c70',tip=next(len), hil=phaseC(phase);
  m.part(next(.07),next(len*.43),'bevel',.137,.106,BRASS,1);
  m.part(next(.12),next(len-.095),'bevel',.124,.056,darker,1);
  m.part(next(.29),tip,'wedge',.115,.052,'#c7b792');
  m.part(next(.23,.041,.033),next(len-.018,.018,.031),'bevel',.025,.021,hil,3);
  m.part(next(.132,-.104),next(.132,.105),'bevel',.045,.135,IRON,1);
  m.mesh('torus',...next(.123,0,.052),.096,.100,.025,hil,angle,3);
  if(trail>.036){
   // A short fading arc, built from thin beveled blade laminae, shares the exact authored blade angle.
   const A=angle+(trail>.59?.83:.54)*sweepSign, thickness=.025+.025*trail;
   let point=(a,r,z)=>[hand[0]+Math.cos(a)*r,hand[1]+Math.sin(a)*r,hand[2]+z];
   for(let i=0;i<6;i++){
    const rr=len*(.97+(6-i)*.006), aa=lerp(angle,A,i/6),bb=lerp(angle,A,(i+1)/6), z=.017+i*.006;
    m.part(point(aa,rr,z),point(bb,rr-.015*i,z),'wedge',thickness*(1-i*.10),.023,i<2?hil:darker,i<4?3:1);
   }
  }
 }
}
function drawDrifter(out,p,t=0,phase=0){
 const f=p.face<0?-1:1,m=rig(out,p.x,p.y,p.z??.14,f),ground=p.ground??p.grounded??false;
 const speed=Math.abs(p.vx||0),seek=clamp(speed/6.5),age=Number.isFinite(p.walk)?p.walk:t*12;
 const [fx,fy,bobArm,arc,incline]=cycle(age),[bx,by]=cycle(age+PI);
 const airborne=!ground,v=p.vy||0,rising=v>.14,quick=clamp((p.dash||0)/.145),hang=!!p.wall&&airborne,using=clamp((p.using||0)/.22);
 const stagger=clamp(((p.hit||0)-.75)/.30), land=clamp((p.landing||p.land||0)*8.5), breathing=Math.sin(t*2.8)*.013;
 const combo=(p.combo||0)%3,attacking=(p.attack||0)>0,elapsed=clamp(.28-(p.attack||0),0,.28);
 const [sx,sy,lean,crouch,angle,trail]=attacking?keys(elapsed,bladePose[combo]):[0,0,0,0,-.89,0];
 const guard=using*.22, sprint=seek*seek*.078, tuck=airborne?clamp(1-Math.abs(v)/11):0;
 const bob=ground?breathing+(bobArm-breathing)*seek-land*.081:(rising?-.022:.007)-tuck*.053;
 const hip=[-.026+incline*seek*.26+quick*.077-stagger*.097+lean*.29,.709+bob+crouch,0],
  head=[.014+sprint+quick*.13-stagger*.123+lean*.61,.709+bob+crouch+.655+using*.019,.048],
  chest=[.007+sprint+quick*.104-stagger*.076+lean*.67,.709+bob+crouch+.296,.020],
  shoulderF=[chest[0]-.034,chest[1]+.153,.193],shoulderB=[chest[0]+.032,chest[1]+.126,-.174];
 const near=[lerp(.068,fx,seek),lerp(.061,fy,seek),.123],far=[lerp(-.091,bx,seek),lerp(.061,by,seek),-.119];
 if(airborne){
  const compressed=[.184+tuck*.055,.225+tuck*.168,.132], extended=[.264,.117,.122];
  const front=hang?[.282,.312,.151]:rising?compressed:mix(extended,compressed,tuck*.72);
  const back=hang?[.017,.391,-.132]:rising?[-.210,.336+tuck*.053,-.125]:mix([-.265,.169,-.122],[-.158,.324,-.128],tuck*.98);
  for(let k=0;k<3;k++){near[k]=front[k];far[k]=back[k];}
 }
 if(quick){near[0]=lerp(near[0],-.177,quick);far[0]=lerp(far[0],-.46,quick);near[1]+=quick*.135;far[1]+=quick*.198;}
 const handBack=[-.125-arc*seek*.60-quick*.147-lean*.31,chest[1]-.256+(airborne?.09+tuck*.12:0)+Math.abs(lean)*.44,-.176];
 const handFront=[.063+arc*seek*.68+sx+guard,chest[1]-.259+sy+(rising&&airborne?.099+tuck*.071:0)+using*.192,.197+trail*.052];
 if(hang&&!attacking){handFront[0]=.366;handFront[1]=chest[1]+.221;handBack[0]=.052;handBack[1]=chest[1]-.003}
 if(stagger){handFront[0]-=stagger*.205;handFront[1]+=stagger*.29;handBack[0]-=stagger*.119;}
 const cloth=clamp(seek*.49+quick*.52+(airborne?.15:0)+Math.abs(v)*.021),rear=-.25-.46*cloth;
 const anchor=[chest[0]-.181,chest[1]+.125,.163];
 const tail=[rear+Math.sin(t*6+age*.22)*.052-lean*.38,chest[1]-.40+cloth*.57+Math.abs(lean)*.22,.162+cloth*.095];
 m.part([anchor[0],anchor[1],anchor[2]-.29], [tail[0]+.037,tail[1]-.14,tail[2]-.34],'wedge',.324,.115,CAPE);
 leg(m,[hip[0]-.033,hip[1]-.027,-.109],far,true,rising&&airborne?.34:-.06);
 arm(m,shoulderB,handBack,true,phase);
 m.mesh('bevel',hip[0],hip[1]+.028,-.008,.312,.238,.357,UNDER,-.11*seek,0);
 m.mesh('bevel',hip[0]-.032,hip[1]+.005,.136,.265,.168,.133,'#6a5943',-.15,1);
 m.part([hip[0],hip[1]+.075,.014],[chest[0],chest[1]+.093,.019],'bevel',.302,.312,UNDER);
 m.mesh('sphere',chest[0]+.004,chest[1]+.035,.019,.346,.291,.367,'#7d6d56',-.13*seek,0);
 m.mesh('bevel',chest[0]+.012,chest[1]+.034,.151,.228,.247,.102,CERAMIC,-.17,0,0,.13);
 m.mesh('bevel',chest[0]-.033,chest[1]-.067,.189,.159,.043,.037,IRON,-.13,1);
 m.mesh('bevel',chest[0]-.024,chest[1]+.006,.213,.025,.164,.019,'#7c694c',-.31,1);
 m.mesh('bevel',chest[0]+.046,chest[1]+.001,.205,.141,.034,.024,BRASS,-.27,1);
 m.mesh('bevel',hip[0]-.047,hip[1]+.092,.178,.31,.067,.116,IRON,-.11,1);
 m.mesh('bevel',hip[0]+.06,hip[1]+.098,.243,.085,.082,.036,GILT,.12,1);
 m.mesh('bevel',hip[0]-.118,hip[1]-.035,.217,.113,.135,.112,'#8b613d',-.16,0);
 m.mesh('bevel',hip[0]-.118,hip[1]+.017,.276,.107,.035,.019,'#bf956a',-.16,0);
 leg(m,[hip[0]+.044,hip[1]-.02,.110],near,false,airborne?(rising?-.43:.2):(seek>0.12?Math.sin(age)*.18:0));
 m.mesh('bevel',chest[0]-.102,chest[1]+.114,.045,.328,.173,.431,RUST,.196,0);
 m.mesh('bevel',chest[0]-.082,chest[1]+.201,.077,.277,.081,.351,HEM,.10,0);
 m.mesh('wedge',chest[0]+.077,chest[1]+.080,.18,.223,.244,.134,POME,.34,0,0,-.20);
 m.part(anchor,tail,'bevel',.257,.089,RUST);
 m.part([anchor[0]-.064,anchor[1]-.071,anchor[2]+.037],[tail[0]-.046,tail[1]-.026,tail[2]+.041],'bevel',.041,.022,HEM);
 const flap=[tail[0]-.125-Math.sin(t*5.1+age)*(.023+cloth*.048),tail[1]-.141+cloth*.14,tail[2]-.012];
 m.part(tail,flap,'wedge',.239,.101,CAPE);
 m.part([tail[0]+.081,tail[1]+.017,tail[2]-.19],[flap[0]+.047,flap[1]-.037,flap[2]-.23],'wedge',.145,.117,POME);
 // Exposed hem saddlestitch and a tiny snap brighten the red shape without an outline shader.
 for(let i=0;i<4;i++){const h=mix(anchor,tail,.34+i*.127);m.mesh('bevel',h[0]-.087,h[1]-.019,h[2]+.047,.049,.012,.016,'#d69878',.20+cloth*.45);}
 m.mesh('bevel',anchor[0]+.11,anchor[1]-.031,anchor[2]+.108,.069,.063,.030,BRASS,.24,1);
 const n=head[1]-.167; m.mesh('cyl',head[0]-.034,n,.022,.126,.147,.139,UNDER,.15,1);
 m.mesh('bevel',head[0]-.059,head[1]-.034,head[2],.324,.338,.337,POME,.212);
 m.mesh('sphere',head[0]-.092,head[1]+.046,head[2]-.004,.307,.271,.339,RUST,.16);
 m.mesh('wedge',head[0]-.078,head[1]+.102,head[2]-.014,.29,.175,.340,HEM,.23,0,0,.22);
 m.mesh('bevel',head[0]+.034,head[1]-.024,head[2]+.084,.223,.219,.202,IRON,-.12,0,0,-.14);
 m.mesh('bevel',head[0]+.082,head[1]-.031,head[2]+.138,.172,.164,.129,CERAMIC,-.11,0,0,.24);
 m.mesh('bevel',head[0]+.115,head[1]-.023,head[2]+.209,.151,.053,.015,INK,-.07,0,0,.27);
 m.mesh('bevel',head[0]+.128,head[1]-.022,head[2]+.218,.092,.012,.011,phaseC(phase),-.087,3,0,.23);
 m.mesh('bevel',head[0]+.001,head[1]+.024,head[2]+.177,.258,.051,.071,HEM,.24,0,0,.09);
 m.mesh('torus',head[0]-.074,head[1]-.027,head[2]+.184,.09,.090,.025,BRASS,-.06,1);
 arm(m,shoulderF,handFront,false,phase,attacking?[angle,clamp(1-Math.abs(elapsed-.112)/.12),trail,combo===1?-1:1]:null,using);
 if(stagger>.03){
  const g=.05+.14*stagger,c=phaseC(phase);
  m.mesh('wedge',.32,1.28,.255,g,.025,.018,c,1.56,3);
  m.mesh('wedge',-.30,.54,.201,g,.019,.018,'#e0a163',-1.05,3);
 }
 if(quick>.025){
  m.mesh('wedge',-.49-.18*quick,.74,.104,.56*quick,.044,.036,phaseC(phase),.07,3);
  m.mesh('wedge',-.44-.21*quick,.57,-.12,.38*quick,.022,.027,'#e9bc98',.13,3);
 }
}
const V={root:'#504735',stone:'#807650',ivy:'#4b6543',gold:'#c29e65',glow:'#ffd58b'};
const H={root:'#242c3d',stone:'#5d667b',ivy:'#4a5575',gold:'#909cad',glow:'#b9d7ff'};
const warmup=(e,guess=.55)=>e.wind>0?.37+.63*ease(clamp(1-e.wind/(e.windBase||guess))):0;
function keeper(out,e,t,phase){
 const f=e.face<0?-1:1,hollow=phase===1||phase==='hollow',q=hollow?H:V,wind=warmup(e),sw=clamp((e.attack||0)*5.5),hit=clamp((e.hit||0)*8),m=rig(out,e.x,e.y,e.z??0,f),pulse=Math.sin(t*3.2+e.x*.31),walk=Math.sin(e.x*4.5+t*2.1)*clamp(Math.abs(e.vx||0)*.65);
 const hip=[-.115+.078*wind-.081*hit,.655+pulse*.018,.006],chest=[-.098-.142*hit-.138*wind+.277*sw,1.031+pulse*.02,.022],head=[chest[0]+.168,chest[1]+.151,.098];
 for(const j of [-1,1]){
  const foot=[walk*.19*j+j*.126,.079,j*.19],legRoot=[hip[0]-j*.022,hip[1],j*.133];
  const knee=[j*.08+.144+walk*.12*j,.337+Math.max(0,walk*j)*.061,j*.154];
  m.part(legRoot,knee,'bevel',.217,.244,q.root);
  m.mesh('bevel',knee[0],knee[1],knee[2],.238,.247,.287,q.stone,.57*j,0,.13);
  m.part(knee,foot,'bevel',.151,.195,IRON,1);
  m.mesh('bevel',foot[0]+.058,foot[1]-.02,foot[2],.37,.149,.295,q.root,.036);
 }
 m.mesh('bevel',hip[0],hip[1],.0,.464,.274,.56,q.root,.14,1);
 m.mesh('rock',chest[0]-.078,chest[1]+.016,-.037,.625,.517,.636,q.stone,.25,0,.18,.17);
 m.mesh('bevel',chest[0]-.173,chest[1]-.045,.249,.327,.39,.167,q.root,.37,1);
 m.mesh('torus',chest[0]-.125,chest[1]-.009,.365,.218,.221,.065,q.gold,.17,1);
 m.mesh('bevel',chest[0]-.123,chest[1]-.013,.407,.035,.165,.013,wind>.06?'#ffc984':q.ivy,.31,wind>.06?3:2);
 for(let i=0;i<4;i++){
  const u=(i-1.5)*.141;
  m.mesh('wedge',chest[0]-.21+u,chest[1]+.24+(i%2)*.023,-.068-i*.028,.264,.235,.224,hollow?q.stone:q.ivy,.36+i*.21,hollow?0:2,-.16,.31);
  if(!hollow)m.mesh('leaf',chest[0]-.26+u,chest[1]+.33,-.06-i*.06,.109,.208,.036,i%2?'#5d7547':'#607747',.52+i*.15,2);
 }
 const eye=wind>.03?'#ffc68e':hollow?'#bdd5ff':'#acb68d';
 m.mesh('sphere',head[0],head[1],head[2],.365,.301,.379,IRON,-.11,1);
 m.mesh('bevel',head[0]+.082,head[1]-.032,head[2]+.119,.344,.214,.211,q.gold,-.21,1,0,-.08);
 m.mesh('bevel',head[0]+.137,head[1]-.057,head[2]+.208,.247,.075,.035,INK,-.18);
 m.mesh('bevel',head[0]+.174,head[1]-.051,head[2]+.228,.113,.027,.025,eye,-.17,3);
 m.mesh('wedge',head[0]-.098,head[1]+.124,head[2]-.035,.285,.168,.238,q.stone,.55);
 for(const side of [-1,1]){
  const shoulder=[chest[0]+(side>0?-.165:.124),chest[1]+.07,side*.289], elbow=[chest[0]+.086-.38*wind+.22*sw,chest[1]-.18+.30*wind+.028*walk,side*.337], hand=[chest[0]+.268-.49*wind+.36*sw,chest[1]-.327+.54*wind-.063*walk,side*.341];
  m.part(shoulder,elbow,'bevel',.18,.203,q.root,1);joint(m,elbow,1.1,side>0);
  m.part(elbow,hand,'bevel',.193,.158,q.stone);
  m.mesh('rock',hand[0],hand[1],hand[2],.266,.281,.259,q.stone,-.11,0,.12);
  if(side>0)m.mesh('bevel',hand[0]+.045,hand[1],hand[2]+.126,.092,.205,.042,q.gold,.12,1);
 }
 if(hollow||hit>.1){m.mesh('wedge',chest[0]+.254,chest[1]-.130,.41,.31,.029,.043,hollow?'#a6cbff':'#faad73',-.305,3);}
}
function wraith(out,e,t,phase){
 const m=rig(out,e.x,e.y,e.z??0,e.face<0?-1:1),p=t*2.4+e.x*.85,wind=warmup(e),j=clamp((e.attack||0)*5),hit=clamp((e.hit||0)*10), y=.90+Math.sin(p)*.141+.16*wind-.14*hit;
 const root='#242f47', skin='#485e79', reef='#759dba', ghost='#abd9f8', warm='#e0b487';
 const core=[.105-.12*wind+.38*j,y,.01],shell='#526987';
 m.mesh('sphere',core[0]-.09,y,-.013,.423,.492,.327,root,-.40,7);
 m.mesh('bevel',core[0]-.04,y+.029,.133,.292,.329,.105,skin,-.45,7,.19,.14);
 m.mesh('torus',core[0]+.06,y+.017,.203,.293,.347,.063,reef,t*.45,7,.28,.17);
 m.mesh('sphere',core[0]+.07,y+.013,.235,.15,.191,.099,wind>.11?warm:ghost,.31,3);
 m.mesh('sphere',core[0]+.099,y+.076,.285,.044,.059,.043,wind>.1?'#ffd8aa':'#e3ecf1',0,3);
 for(let i=0;i<5;i++){
  const side=i%2?1:-1,u=i/4, k=p+i*1.4;
  const a=[core[0]+.06-.23*u, y+.095-.08*u, .04+side*.187];
  const b=[a[0]-(.19+.239*u)+Math.sin(k)*.063, a[1]+(.31-u*.56)+wind*.179, a[2]+side*.02];
  const c=[b[0]-(.19+.20*u)+Math.sin(k+1)*.083,b[1]-(.29-u*.12)-j*.092,b[2]-.17];
  m.part(a,b,'leaf',.121-.026*u,.086,shell,7);m.part(b,c,'wedge',.136,.060,i%2?reef:root,7);
  if(i<2)m.mesh('wedge',c[0]-.071,c[1]-.043,c[2]+.12,.156,.059,.041,ghost,-.5,3);
 }
 const earY=y+.105;
 for(const side of [-1,1]){
  m.mesh('wedge',core[0]+.04,earY+.235,side*.11,.184,.405,.12,skin,-.91,.0,.27*side);
  m.mesh('wedge',core[0]+.207,earY-.179,side*.148,.189,.249,.128,root,.91,7);
 }
 for(let k=0;k<5;k++){const a=k*TAU/5+p; m.mesh('rock',core[0]-.183+Math.cos(a)*.55,y-.32+Math.sin(a)*.32,-.157+k*.06,.019+(k%3)*.011,.039,.044,k%2?ghost:skin,a,k<3?3:7);}
}

const SILK='#dcd0ac', BRONZE_BLEACHED='#b99a72', SOLSTICE='#e8c48d',
  CERAMIC_WHITE='#e5d4b9', SHADOW_IRON='#2e3743', VOID='#23313c';
function ringPoint(orb,a,r,ax=0,ay=0){
 const x=Math.cos(a)*r,y=Math.sin(a)*r,zi=y*Math.sin(ax),yy=y*Math.cos(ax);
 return [orb[0]+x*Math.cos(ay)+zi*Math.sin(ay),orb[1]+yy,orb[2]-x*Math.sin(ay)+zi*Math.cos(ay)];
}
function arcRail(m,orb,{r,ax=0,ay=0,from=0,to=TAU,segments=16,th=.07,depth=.10,col,light=null,facet='bevel'}){
 let p=ringPoint(orb,from,r,ax,ay);
 for(let i=0;i<segments;i++){
  const a=lerp(from,to,(i+1)/segments),q=ringPoint(orb,a,r,ax,ay);
  m.part(p,q,facet,th,depth,col,1);
  if(light&&i%3===1){const s=mix(p,q,.55);s[2]+=.038;m.mesh('sphere',...s,th*.54,th*.53,th*.44,light,0,3);}
  p=q;
 }
}
function sentinel(out,e,t,phase){
 const f=e.face<0?-1:1,m=rig(out,e.x,e.y,e.z??0,f),h=phase===1||phase==='hollow';
 const mode=e.pattern?.id||'cleaver', wind=e.wind>0?clamp(1-e.wind/(e.windBase||.64)):0;
 const tell=e.wind>0?.23+ease(wind)*.77:0,attack=e.attack>0?e.attack:0;
 const snap=attack?1-ease(clamp((.26-attack)/.29)):0, hit=clamp((e.hit||0)*4.3),step=clamp(Math.abs(e.vx||0)/1.5);
 const exposed=e.exposed??(h&&((e.window||0)>0||e.wind>0));
 const trim=h?'#9eb0c2':'#b99a70',ingot=h?'#8d94aa':'#9d8969',iron=h?'#252c43':'#3e3c35';
 const lamp=exposed?'#9de9e1':e.wind>0&&e.swingPhase===phase?(mode==='shutter'?'#caa2f7':mode==='tremor'?'#ffb27c':'#ffd4a0'):h?'#abc4e3':'#efd2a0';
 const lean=-.16*tell+.17*snap-.1*hit, tocks=e.x*6.6, bb=1.54+.016*Math.sin(t*2.7)+.06*Math.sin(tocks*2)*step;
 const c=[lean,bb-.10*hit+(mode==='tremor'?.15*tell-.12*snap:0),.023];
 // A ceremonial twin-reality pendulum: no head or human shoulders. Three loaded legs under a crooked bell body.
 [-1,0,1].forEach((i)=>{
  const z=i*.28-.035*i*i,a=tocks+i*2.09,n=step*Math.sin(a),fu=.063+Math.max(0,Math.cos(a))*.121*step;
  const t=[c[0]+i*.26,c[1]-.516,z*.81],k=[i*.49+.108*n-.054,.54+Math.max(0,n)*.07,z*1.28],b=[i*.52+.195*n+.075,fu,z*1.35+.038];
  m.part(t,k,'bevel',.201,.164,iron,1);m.part(mix(t,k,.19),mix(t,k,.85),'wedge',.262,.208,ingot,1);
  m.mesh('bevel',...k,.333,.217,.243,trim,-.5*i,1,.13);
  m.part(k,b,'bevel',.152,.134,iron,1);m.part(mix(k,b,.15),mix(k,b,.68),'bevel',.114,.107,SILK);
  m.mesh('bevel',b[0]+.041,b[1]+.024,b[2],.35,.161,.245,iron,-.12*i,1);
  m.mesh('wedge',b[0]+.125,b[1]+.075,b[2],.218,.152,.213,trim,-.03*i,1);
  m.mesh('bevel',b[0]+.085,b[1]+.027,b[2]+.115,.087,.035,.018,lamp,0,exposed?3:1);
 });
 m.mesh('cyl',c[0],c[1]-.385,c[2],1.12,.168,.744,trim,.015,1);
 m.mesh('cyl',c[0],c[1]-.452,c[2],1.183,.085,.811,iron,.016,1);
 m.mesh('cyl',c[0],c[1]-.313,c[2],1.03,.061,.701,ingot,.032,1);
 m.mesh('cyl',c[0]-.035,c[1]-.252,c[2],.853,.434,.642,iron,.065,1);
 const ribs=12, wings=exposed?.19:0;
 for(let i=0;i<ribs;i++){
  const a=TAU*i/ribs+.13,cos=Math.cos(a),sin=Math.sin(a),gap=i===3||i===4;
  const low=[c[0]+cos*(.447+(gap?wings:0)),c[1]-.333-(gap&&exposed?.043:0),c[2]+sin*(.341+(gap?wings*.45:0))];
  const high=[c[0]-.075+cos*.288,c[1]+.422,c[2]+sin*.273],mid=mix(low,high,.61);
  if(gap&&exposed){m.part(high,low,'bevel',.118,.119,trim,1);m.part(high,mid,'wedge',.078,.104,SILK);continue;}
  m.part(low,mid,'bevel',.174,.184,i%3===0?trim:ingot,1);
  m.part(mid,high,'leaf',.201,.186,i%2===0?trim:ingot,1);
  const lo=mix(low,high,.12),hi=mix(low,high,.85);lo[2]+=sin*.062;hi[2]+=sin*.068;
  m.part(lo,hi,'bevel',.025,.029,i%2===0?CERAMIC_WHITE:iron);
 }
 m.mesh('cyl',c[0]-.077,c[1]+.414,c[2],.754,.094,.658,trim,.075,1);
 m.mesh('sphere',c[0]-.074,c[1]+.502,c[2],.692,.259,.594,ingot,.041,1);
 m.mesh('bevel',c[0]-.081,c[1]+.571,c[2],.202,.154,.197,iron,.1,1);
 const leverY=c[1]+.755+.083*tell, boomX=c[0]+(mode==='tremor'?.11:.262);
 m.part([c[0]-.081,c[1]+.561,c[2]],[boomX,leverY,c[2]],'bevel',.142,.136,trim,1);
 m.mesh('torus',boomX,leverY,c[2],.232,.247,.089,trim,.18,1,.02,.19);
 const charWidth=exposed?.32:.23;
 m.mesh('torus',c[0]+.026,c[1]+.091,.392,.373,.377,.089,iron,0,1);
 m.mesh('sphere',c[0]+.025,c[1]+.087,.421,charWidth,charWidth,.17,lamp,0,exposed||tell>.03?3:1);
 m.mesh('bevel',c[0]+.025,c[1]+.086,.519,.033,.197,.027,CERAMIC_WHITE,.09,3);
 if(!exposed){m.mesh('bevel',c[0]-.13,c[1]+.099,.49,.09,.429,.068,trim,-.128,1);m.mesh('bevel',c[0]+.15,c[1]+.097,.487,.083,.42,.061,trim,.12,1);}
 // The coupled clapper announces each pattern differently: sweep high/back, shutter wide, shock strike straight down.
 const B=[boomX,leverY,.16], rear=mode==='cleaver'?-tell*.48:mode==='tremor'?-.16*tell:-.24*tell;
 const p=[c[0]+.319+rear+.258*snap,c[1]+.22+tell*(mode==='shutter'?.33:.35),.49+.31*tell*(mode==='shutter'?1:0)];
 const mal=[p[0]+.252-.85*tell*(mode==='cleaver'?1:0)+.43*snap,
   p[1]-.426+.51*tell*(mode==='tremor'?1:0)-.43*snap*(mode==='tremor'?1:.28),p[2]+.06];
 m.part(B,p,'cyl',.079,.076,trim,1);joint(m,p,.82,true);m.part(p,mal,'bevel',.15,.117,iron,1);
 const head=mode==='shutter'?.45:.314;
 m.mesh('bevel',mal[0],mal[1],mal[2],head,.361,.236,iron,mode==='shutter'?.0:-.22,1);
 m.mesh('bevel',mal[0]+.009,mal[1]+.008,mal[2]+.113,head*.81,.27,.082,trim,mode==='shutter'?.12:-.22,1);
 m.mesh('bevel',mal[0]+.01,mal[1]+.014,mal[2]+.155,head*.65,.026,.025,lamp,mode==='shutter'?.12:-.22,tell>.02||snap>.3?3:1);
 if(exposed){m.mesh('torus',c[0]+.023,c[1]+.086,.535,.325,.328,.026,lamp,0,3);}
}
function architect(out,e,t,phase){
 const f=e.face<0?-1:1,m=rig(out,e.x,e.y,e.z??0,f),h=phase===1||phase==='hollow';
 const stage=e.stage||0,mode=e.pattern?.id||'verdict',tell=e.wind>0?.25+.75*ease(clamp(1-e.wind/(e.windBase||.8))):0;
 const release=e.attack>0?1-ease(clamp((.26-e.attack)/.26)):0, hurt=clamp((e.hit||0)*6);
 const converge=Boolean(e.converging),exposed=e.exposed??((e.window||0)>0&&(stage>0?converge:h));
 const broken=stage>0, aperture=exposed?.45:converge?.22:0;
 const iron=h?'#2b344e':'#363837',ivory=h?'#adbdd0':CERAMIC_WHITE,tan=h?'#737f9b':SOLSTICE;
 const cold=h?'#a8c9fc':'#f4ca89';
 const lamp=converge?'#abf1d2':exposed?'#fbebad':(e.wind>0&&e.swingPhase===phase)?mode==='prism'?'#d9b6fb':'#ffc983':cold;
 const y=1.756+.039*Math.sin(t*2.5)+.123*tell-.06*release+.14*aperture;
 const c=[.065*release-.072*tell-.166*hurt,y,.041],relief=broken?.13:0;
 // Two rooting feet and a levitated instrument body. Silhouette stays at roughly 3.3 m.
 for(const side of [-1,1]){
  const z=side*.21, w=Math.sin(e.x*5.5+side)*clamp(Math.abs(e.vx||0)/1.25),base=[side*.383+.14*w,.092+Math.max(0,w)*.11,z],node=[side*.31-.15*tell+.075*release,.54+hurt*.064,z];
  m.mesh('bevel',base[0]+.022,base[1]-.018,base[2],.489,.153,.32,iron,0,1);
  m.mesh('wedge',base[0]+.078,base[1]+.083,base[2],.335,.213,.267,ivory,side*-.12,1);
  m.part(base,node,'bevel',.183,.227,iron,1);
  m.part(mix(base,node,.27),node,'wedge',.342,.235,tan,1);
  m.mesh('torus',node[0],node[1],node[2]+.117,.211,.203,.061,ivory,0,1);
  const up=[c[0]+side*.235,c[1]-.82,side*.12];
  m.part(node,up,'bevel',.163,.151,iron,1);
  m.part(mix(node,up,.26),mix(node,up,.91),'leaf',.293,.221,tan,1);
 }
 m.mesh('sphere',c[0]-.033,c[1]-.814,.02,.535,.278,.453,iron,0,1);
 m.mesh('torus',c[0]-.01,c[1]-.67,.12,.563,.364,.157,tan,-.089,1,.44,.0);
 m.mesh('bevel',c[0]-.013,c[1]-.347,.032,.33,.616,.43,ivory,.115,1,0,.22);
 // Outer split meridians lock on stone stops, then pull away from the core in the opposite reality.
 const orb=[c[0],c[1]+.282,.152],rot=t*.64+(h?.31:0),spread=aperture+relief;
 const arcSweep=mode==='lattice'?.32*tell:mode==='reversal'?-.28*tell:.09*tell;
 arcRail(m,[orb[0]-.106,orb[1],-.045],{r:.73+spread*.23,ax:.23+arcSweep,ay:.56,from:rot+1.1,to:rot+5.2,segments:13,th:.072,depth:.192,col:tan,light:broken?lamp:null});
 arcRail(m,[orb[0]+.04,orb[1],.132],{r:.73+spread*.34,ax:-.46,ay:-.51+arcSweep,from:-rot-.88,to:-rot+3.45,segments:13,th:.060,depth:.135,col:ivory,light:converge?lamp:null});
 m.mesh('torus',orb[0],orb[1],.068,1.044,1.015,.128,iron,t*.24,1,.08,-.16);
 m.mesh('sphere',orb[0]+.016,orb[1]-.033,.096,.472,.565,.411,iron,0,1);
 m.mesh('torus',orb[0]+.016,orb[1]-.021,.353,.337,.378,.081,tan,t*.27,1,.143,-.151);
 m.mesh('sphere',orb[0]+.02,orb[1]-.022,.386,.182+spread*.118,.257+spread*.117,.167,lamp,.13,3);
 m.mesh('sphere',orb[0]+.033,orb[1]+.015,.470,.069,.111,.063,SILK,0,3);
 // Their face remains part of the central instrument, framed by the opening petals rather than another human torso.
 const helmet=[c[0]+.023,c[1]+.745,.264];
 m.mesh('bevel',helmet[0],helmet[1],helmet[2],.36,.464,.323,iron,-.11,1);
 m.mesh('wedge',helmet[0]-.109,helmet[1]+.143,helmet[2]-.06,.385,.414,.288,tan,.63,1,.14,.16);
 m.mesh('bevel',helmet[0]+.046,helmet[1]-.078,helmet[2]+.154,.277,.265,.105,ivory,-.19,0,0,.16);
 m.mesh('bevel',helmet[0]+.09,helmet[1]+.012,helmet[2]+.213,.193,.071,.028,VOID,-.145,1);
 m.mesh('bevel',helmet[0]+.095,helmet[1]+.012,helmet[2]+.236,.136,.018,.013,lamp,-.145,3);
 m.mesh('bevel',helmet[0]+.08,helmet[1]-.167,helmet[2]+.176,.091,.131,.078,tan,-.28,1);
 // Meridian petals are individually hinged. Behind and in front of the camera-facing dial, they scatter into three pairs.
 for(let i=0;i<6;i++){
  const a=TAU*i/6+PI/6+.122*Math.sin(t*.91+i)*spread+arcSweep,co=Math.cos(a),si=Math.sin(a),dark=i===2||i===5;
  const hinge=[orb[0]+co*.318,orb[1]+si*.318,.21+(dark?-.13:.18)];
  const open=.30+spread*.96+tell*(mode==='prism'?.26:mode==='lattice'?.085:.035);
  const back=converge?(i%2===0?.255:-.127):i%2===0?.075:-.064;
  const middle=[orb[0]+co*(.578+open*.31),orb[1]+si*(.578+open*.31)*.83,hinge[2]+back];
  const tip=[orb[0]+co*(.881+open*.68)+tell*(mode==='prism'?.15*si:0),orb[1]+si*(.881+open*.68)*.81+.041,hinge[2]+back*.58-.061];
  const s1=mix(hinge,middle,.21),s2=mix(hinge,middle,.94);
  m.part(hinge,middle,'bevel',.156,.143,iron,1);m.mesh('sphere',...middle,.178,.178,.165,tan,0,1);
  m.part(s1,s2,'wedge',.233,.133,tan,1);
  m.part(middle,tip,'leaf',.336+(exposed?.068:0),.145,dark?tan:ivory,1);
  const et=mix(middle,tip,.82),st=mix(middle,tip,.06);st[2]+=.103;et[2]+=.077;
  if(exposed||converge||tell>.4)m.part(st,et,'bevel',.025,.028,lamp,3);
 }
 // Long mechanical forelimbs lean into the current attack. Their contraction leaves an unmistakable opening near the core.
 for(const side of [-1,1]){
  const fz=side*.185,z=fz+.13, mount=[c[0]+side*.36,orb[1]-.103,z];
  const shiver=mode==='reversal'?side:1, lift=tell*(mode==='verdict'?.333:mode==='lattice'?.21:.087);
  const elbow=[mount[0]+side*(.295+aperture*.27),y-.146+lift,z+.04];
  const claw=[mount[0]+side*(.61+aperture*.19)+release*.40*shiver,y-.776+lift+.072*Math.sin(t*2+side),z+.069+side*.1];
  m.part(mount,elbow,'bevel',.181,.235,iron,1);m.mesh('rock',...elbow,.22,.238,.226,tan,.032,1);
  m.part(elbow,claw,'bevel',.153,.177,iron,1);m.part(mix(elbow,claw,.13),mix(elbow,claw,.75),'leaf',.262,.146,ivory,1);
  m.mesh('torus',claw[0],claw[1],claw[2]+.073,.237,.231,.067,tan,.0,1,.1);
  for(let i=0;i<3;i++){const v=i-1,a=[claw[0]+v*.093,claw[1]-.02,claw[2]+.05],b=[a[0]+v*.047,a[1]-.155,a[2]+i*.033];m.part(a,b,'wedge',.064,.113,ivory,1);}
  if(tell>.1){m.mesh('torus',claw[0],claw[1]-.19,claw[2]+.087,.148+tell*.18,.154+tell*.2,.027,lamp,side*t*.96,3,.2,.18*side);}
 }
 if(converge){
  for(let i=0;i<2;i++)arcRail(m,[orb[0],orb[1],.32],{r:1.038+i*.16,ay:i===0?-.66:.56,ax:i===0?.46:-.32,from:rot+i*PI,to:rot+i*PI+1.2,segments:6,th:.042,depth:.057,col:ivory,light:lamp});
 }
}
function drawEnemy(out,e,t=0,phase=0){
 if(e==null||e.dead===true||e.hp===0)return;
 switch(String(e.type||'keeper')){
  case 'wraith':case 'echo':return wraith(out,e,t,phase);
  case 'sentinel':case 'twin':case 'sentinelA':case 'sentinelB':return sentinel(out,e,t,phase);
  case 'architect':case 'fracturedArchitect':return architect(out,e,t,phase);
  default:return keeper(out,e,t,phase);
 }
}
return {drawDrifter,drawEnemy};
})();
function drawDrifter(out,p,t,phase){return FractureActors.drawDrifter(out,p,t,phase);}
function drawEnemy(out,e,t,phase){return FractureActors.drawEnemy(out,e,t,phase);}
