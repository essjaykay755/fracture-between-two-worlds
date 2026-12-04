/* Gameplay: all positions in metres, all simulation in fixed ticks. */
const STEP=1/60, RUN=6.5, ACCEL=48, AIR=39, GRAVITY=35, JUMP=10.8, WALL_JUMP=10.7,
      MAX_FALL=20, COYOTE=6, BUFFER=6, DASH_SPEED=15.8, DASH_TIME=.23,
      PLAYER_HALF=.33, PLAYER_H=1.55, SHIFT_COOLDOWN=.28, ANCHOR_TIME=4.5, CONVERGENCE_TIME=7, CONVERGENCE_RADIUS=16;
// Motion presentation runs alongside the mechanics. None of these values feed
// collision, velocity, phase, attack timing, or authored jump windows.
const FR_MOTION_LAND=.18, FR_MOTION_JUMP=.14, FR_MOTION_RAD_PER_METRE=5.6;
const clamp=(a,l,h)=>Math.max(l,Math.min(a,h));
const toward=(x,y,d)=>x<y?Math.min(x+d,y):Math.max(x-d,y);
function motionSeed(){
 return {mode:'idle',gait:0,stride:0,lean:0,turn:1,intent:0,landing:0,land:0,takeoff:0,launch:0,skid:0,impact:0,
         travel:0,contact:0,surface:'stone',ax:0,supportVX:0,supportVY:0};
}
const phaseHas=(mask,phase)=>((mask??3)&(1<<phase))!==0;
const overlaps=(l,b,r,t,x,y,w,h)=>r>x+1e-5&&l<x+w-1e-5&&t>y-h+1e-5&&b<y-1e-5;
const AV={
 echo:['Echo Sight','Hold E to unfold a window into the other reality. The shapes are visible, not solid.'],
 dash:['Phase Dash','Press Shift to dash. Only marked membranes yield. You have one dash per jump.'],
 anchor:['Reality Anchor','Press R near a marked carriage to hold it in place and carry it across realities.'],
 converge:['Convergence','Press C to let marked structures coexist for seven seconds. You can cast it again after the field fades.']
};
const BOSS={sentinel:{hp:5,w:1.28,h:2.72,wind:.64,range:4.0,speed:1.5},architect:{hp:8,w:1.95,h:3.5,wind:.8,range:5.0,speed:1.25}};
const FR_PATTERNS={
  sentinel:[
    {id:'cleaver',title:'Pendulum sweep',wind:.64,depth:1.72},
    {id:'shutter',title:'Meridian shutter',wind:.79,depth:1.15,front:true,width:.92,velocity:7.2,duration:.92},
    {id:'tremor',title:'Bell strike',wind:.73,depth:.62,front:true,width:.78,velocity:8.6,duration:1.05}
  ],
  architect:[
    {id:'verdict',title:'Verdict',wind:.80,depth:1.8},
    {id:'prism',title:'Split refraction',wind:.93,depth:.79,front:true,width:.68,velocity:7.4,duration:1.23},
    {id:'lattice',title:'Meridian lattice',wind:.92,depth:.58,front:true,width:.75,velocity:8.2,duration:1.15},
    {id:'reversal',title:'Counterflow',wind:.86,depth:1.20,front:true,width:.63,velocity:7.6,duration:1.12}
  ]
};
const MINOR={keeper:{hp:2,w:.75,h:1.22,wind:.46,range:1.35,speed:2},wraith:{hp:2,w:.68,h:.9,wind:.56,range:1.55,speed:2.45}};
class FractureGame {
 constructor(hooks={}){this.h=hooks;this.time=0;this.mode='title';this.r=0;this.phase=1;this.links={};this.bosses={};this.abilities={};this.secrets={};this.visited={};this.cp=null;this.wave=null;this.fx=[];this.keys=new Set();this.prevKeys=new Set();this.msg=null;this.defeated={};this.ending=false;this.cam={x:12,y:3.6};this.generation=0;this.spawn(0,ROOMS[0].start,1,true);this.mode='title'}
 get room(){return ROOMS[this.r]}
 spawn(r,at,phase,reset=false){
  this.r=r;this.phase=phase;const s=at||this.room.start;
  this.p={x:s[0],y:s[1],vx:0,vy:0,face:1,ground:false,wall:0,walk:0,attack:0,hit:0,dash:0,using:0,groundID:null,groundVX:0,groundVY:0,hp:5,coyote:0,buffer:0,airDash:true,combo:0,motion:motionSeed()};
  this.anchor=null;this.con=0;this.pendingCon=false;this.field=null;this.cd=0;this.shiftBuffer=0;this.shiftCount??=0;this.sinceHit=0;this.halt=0;this.death=0;this.wave=null;this.denied=0;this.dashBypass=null;this.shake=0;this.fx=[];this.fronts=[];this.relay=null;this.frozenInput=new Set();this.recoveryKeys=new Set();this.platMotion=new Map();this.mixSeed=246471+913*r;this.nodes=this.room.nodes||[];
  this.enemies=(this.room.enemies||[]).map((e,i)=>{const d=BOSS[e.type]||MINOR[e.type]||MINOR.keeper;return {...e,...d,ox:e.x,oy:e.y,home:e.x,maxHp:d.hp,id:r+':'+i,vx:0,face:-1,hit:0,wind:0,attack:0,rest:.8+i*.13,stage:0,active:false,dead:this.bosses[e.type]||this.defeated[r+':'+i]||false,spent:false,window:0,cycle:0}});
  this.cam={x:clamp(s[0]+4,5,Math.max(5,this.room.w-4)),y:Math.max(2.6,s[1]+2.65)};this.enterTime=this.time;this.generation++;this.lastSurface='stone';this.lastTune=0;
  if(this.mode!=='title')this.mark();
  if(!reset){this.h.room?.(this.room);this.sound('cross',.68)}
 }
 mark(){this.visited[this.r]=(this.visited[this.r]||0)|(1<<this.phase)}
 title(){this.mode='title';this.wave=null;this.ending=false;this.spawn(0,ROOMS[0].start,1,true);this.cam.x=12;this.cam.y=4.1}
 start(saved=null){
  this.mode='play';this.links={...(saved?.links||{})};this.abilities={...(saved?.abilities||{})};this.secrets={...(saved?.secrets||{})};this.bosses={...(saved?.bosses||{})};this.visited={...(saved?.visited||{})};this.defeated={};this.ending=!!saved?.ending;this.shiftCount=0;this.cp=saved?.cp||{r:0,at:ROOMS[0].start,phase:1};this.spawn(this.cp.r,this.cp.at,this.cp.phase,true);this.msg=null;this.h.room?.(this.room);if(!saved)this.say('The instrument wakes','Find a crossing. Press Q to look for the world beneath this one.',5.5);else if(this.ending)this.say('Aetheris endures','Two worlds. Neither erased.',5);this.persist();
 }
 snap(){return {version:1,cp:this.cp,abilities:{...this.abilities},secrets:{...this.secrets},links:{...this.links},bosses:{...this.bosses},visited:{...this.visited},ending:this.ending}}
 persist(){this.h.save?.(this.snap())}
 sound(name,s=1){this.h.sound?.(name,s)}
 say(title,text='',forSec=3.4){this.msg={title,text,end:this.time+forSec}}
 rand(){this.mixSeed=(Math.imul(1664525,this.mixSeed)+1013904223)>>>0;return this.mixSeed/4294967296}
 meets(o){return (!o.ability||this.abilities[o.ability])&&(!o.link||this.links[o.link])&&(!o.boss||this.bosses[o.boss])}
 nodeVisible(n,phase=this.phase){return phaseHas(n.mask,phase)&&(!(n.type==='ability'&&this.abilities[n.key]))&&(!(n.type==='secret'&&this.secrets[n.key]))&&(!(n.type==='finish'&&(this.ending||this.links.release)))}
 nearNode(){let best=null,dist=100;for(const n of this.nodes){if(!this.nodeVisible(n))continue;let dx=Math.abs(n.x-this.p.x),dy=Math.abs(n.y-this.p.y),rest=n.type==='checkpoint';if(rest&&(this.p.hp>=5||!this.p.ground||dx>.78||dy>.50))continue;
  let d=dx+dy*.55+(rest?.20:0);if(dx<1.72&&dy<1.65&&d<dist){best=n;dist=d}}return best}
 platformPositions(phase=this.phase,simTime=this.time,options={}){
  const res=[];
  for(let i=0;i<this.room.plats.length;i++){
   const o=this.room.plats[i],id=o.id||'p'+i;
   const hold=this.anchor?.id===id&&this.anchor.end>simTime;
   const conc=(o.converge&&this.con>simTime&&options.ignoreCon!==true&&this.inField(o.x+o.w*.5,o.y))||(this.ending&&this.r===0&&o.mask!==3);
   if(!hold&&!conc&&!phaseHas(o.mask,phase))continue;
   let x=o.x,y=o.y,vx=0,vy=0;
   if(hold){x=this.anchor.x;y=this.anchor.y}
   else if(o.move&&(!o.move.link||this.links[o.move.link])){
    const {a,s,axis}=o.move,j=simTime-(o.move.link?(this.links[o.move.link+'_t']||0):0), d=(1-Math.cos(j*s))*a*.5, v=Math.sin(j*s)*a*s*.5;
    if(axis==='y'){y+=d;vy=v}else{x+=d;vx=v}
   }
   res.push({...o,x,y,vx,vy,id});
  }
  for(let i=0;i<(this.room.gates||[]).length;i++){const o=this.room.gates[i];if(phaseHas(o.mask,phase)&&(o.membrane||!this.meets(o)))res.push({...o,id:'g'+i,gate:true,vx:0,vy:0})}
  return res;
 }
 hazards(phase=this.phase){return (this.room.hazards||[]).filter(h=>phaseHas(h.mask,phase)&&(!h.unless||!this.links[h.unless]))}
 clear(x,y,phase=this.phase,checkDamage=false,acceptOne=true){
  const a=[x-PLAYER_HALF+.008,y+.022,x+PLAYER_HALF-.008,y+PLAYER_H-.026];
  // A one-way deck cannot embed the player from below: only a downward
  // crossing near the top is solid. Use the same clearance rule at Shift.
  if(this.platformPositions(phase).some(o=>(!o.one||acceptOne&&y>=o.y-.100)&&overlaps(...a,o.x,o.y,o.w,o.h)))return false;
  if(checkDamage&&this.hazards(phase).some(o=>overlaps(...a,o.x,o.y,o.w,o.h)))return false;
  return true;
 }
 shiftOffset(){
  const p=this.p,dest=1-this.phase,dxs=[0,-.04,.04,-.08,.08,-.12,.12],dys=[0,.04,.08,.12];
  let offset=null;outer:for(const dy of dys)for(const dx of dxs){
   if(Math.hypot(dx,dy)>.121)continue;
   if(this.clear(p.x+dx,p.y+dy,dest,true)&&this.clear(p.x+dx,p.y+dy,this.phase,false)&&this.clear(p.x+dx*.5,p.y+dy*.5,this.phase,false)){offset=[dx,dy];break outer}
  }
  return offset;
 }
 attemptShift(){
  if(this.cd>0){this.shiftBuffer=.1;return false}
  const p=this.p,dest=1-this.phase,offset=this.shiftOffset();
  if(!offset){this.denied=.24;this.cd=.12;this.sound('abort');this.p.using=.15;return false}
  const from=this.phase;this.phase=dest;if(p.ground){p.vx+=p.groundVX;p.vy+=p.groundVY;p.coyote=COYOTE+1}p.x+=offset[0];p.y+=offset[1];p.ground=false;p.groundID=null;p.groundVX=0;p.groundVY=0;
  this.wave={x:p.x,y:p.y+.75,z:0,from,t:this.time,facing:p.face,move:p.vx};this.cd=SHIFT_COOLDOWN;this.shiftCount++;this.shiftBuffer=0;p.using=.24;this.mark();this.sound('shift',{strength:1,phase:this.phase,pan:p.face*.2});this.burst(p.x,p.y+.8,phaseHas(1,this.phase)?'#edc786':'#80dce2',14,2);return true;
 }
 doAnchor(){
  if(!this.abilities.anchor){this.sound('deny',.6);return}
  if(this.anchor&&this.anchor.end>this.time){this.anchor=null;this.sound('deny',.5);return}
  const p=this.p,z=this.platformPositions().filter(o=>o.anchor).sort((a,b)=>Math.abs(a.x+a.w*.5-p.x)-Math.abs(b.x+b.w*.5-p.x))[0];
  if(!z||Math.hypot(z.x+z.w*.5-p.x,(z.y-p.y)*.7)>6){this.say('No anchor in reach','Look for a carriage marked with a paired chevron.',2);this.sound('deny');return}
  this.anchor={id:z.id,x:z.x,y:z.y,end:this.time+ANCHOR_TIME};p.using=.32;this.sound('anchor');this.burst(z.x+z.w*.5,z.y,'#ecbd83',18,2.5);this.say('Reality Anchor','Carriage held across both realities.',2);
 }
 inField(x,y){return !!this.field&&Math.hypot(x-this.field.x,(y-this.field.y)*.9)<CONVERGENCE_RADIUS}
 doConverge(){
  if(!this.abilities.converge){this.sound('deny',.6);return}
  if(this.con>this.time){
   if(this.con-this.time<=.34){this.pendingCon=true;return 'queued'}
   this.sound('deny',.45);return;
  }
  this.pendingCon=false;
  this.con=this.time+CONVERGENCE_TIME;this.field={x:this.p.x,y:this.p.y+.7};this.p.using=.32;this.sound('converge');this.burst(this.p.x,this.p.y+.65,'#baf5ed',26,3);this.say('Convergence','Marked supports now exist in both realities.',2.7);
 }
 interact(n){
  if(!n)return;
  if(!this.meets(n)){this.say(n.title||'Route closed',n.text||'Something nearby keeps this path sealed.',2.6);this.sound('deny');return}
  let p=this.p;p.using=.32;
  if(n.type==='ability'){this.abilities[n.key]=true;let a=AV[n.key]||[n.title,n.text];this.say(a[0],a[1],5.4);this.sound('unlock');this.burst(n.x,n.y+1,'#f6df91',28,3);this.persist()}
  else if(n.type==='switch'){
    if(!this.links[n.key]){this.links[n.key]=true;this.links[n.key+'_t']=this.time;this.relay={x:n.x,y:n.y,t:this.time,key:n.key};this.sound('interact');this.burst(n.x,n.y+1,'#91f6dc',28,3);this.persist()}
    else this.sound('interact',.65);
    this.say(n.title||'Counterpart linked',n.text||'A mechanism responds in the other world.',4);
  }else if(n.type==='checkpoint'){this.checkpoint(n,true)}
  else if(n.type==='lore'){this.say(n.title||'Echo',n.text||'',5);this.sound('interact',.55)}
  else if(n.type==='secret'){this.secrets[n.key]=true;this.p.hp=5;this.sound('unlock');this.say(n.title||'A surviving memory',n.text||'An Aetherian memory, recovered.',5);this.persist()}
  else if(n.type==='portal'){this.cross(+n.key,n.at,n.phase)}
  else if(n.type==='finish'){this.finish(n)}
 }
 finish(n){
  this.links.release=true;this.con=this.time+CONVERGENCE_TIME;this.field={x:n.x,y:n.y+1};this.endingStart=this.time;
  this.cp={r:this.r,at:[n.x,n.y],phase:this.phase};this.p.hp=5;this.sound('finish');this.shake=.36;
  this.wave={x:n.x,y:n.y+1.9,z:-2,t:this.time,from:1-this.phase};this.persist();
  this.say('The Meridian realigns','Both skies are still here. Follow the lit arch on your right back to the Observatory.',7);
 }
 returnHome(){
  this.ending=true;this.links.stable=true;
  this.cp={r:0,at:ROOMS[0].start,phase:0};this.sound('return');this.persist();
  this.spawn(0,ROOMS[0].start,0,true);this.h.lap?.();this.say('Two worlds. Neither erased.','Walk out to the meridian balcony. Both paths are now held in the same world.',8);
  this.wave={x:6,y:1.1,z:-1,t:this.time,from:1};
 }
 cross(to,at,phase){
  if(!ROOMS[to])return;
  let target=ROOMS[to];let side=to>this.r?'left':'right';
  let y=at??target.arrive?.[side]??(side==='left'?target.start:[target.w-1.05,target.start[1]]);
  const keep=this.p.hp;this.spawn(to,y,phase??this.phase);if(!this.clear(this.p.x,this.p.y,this.phase,false)){if(this.clear(this.p.x,this.p.y,1-this.phase,false))this.phase=1-this.phase;else{this.p.x=target.start[0];this.p.y=target.start[1];if(!this.clear(this.p.x,this.p.y,this.phase,false))this.phase=1-this.phase}}
  this.p.hp=keep;this.mark();this.persist();
 }
 checkpoint(n,rest=false){
  let next={r:this.r,at:[n.x,n.y],phase:this.phase};
  if(!rest&&this.cp&&this.cp.r===next.r&&Math.abs(this.cp.at[0]-n.x)<.08&&this.cp.phase===this.phase)return;
  this.cp=next;this.p.hp=5;this.burst(n.x,n.y+1,'#e8d7a2',12,1.5);this.sound('checkpoint',.7);this.say(n.title||'Meridian shrine',rest?'Health restored.':'Checkpoint restored.',2.3);this.persist();
 }
 burst(x,y,col,count=15,force=2){for(let i=0;i<count;i++){if(this.fx.length>=192)this.fx.shift();const a=this.rand()*Math.PI*2,v=(.4+this.rand())*force;this.fx.push({x,y,z:this.rand()*.8-.4,vx:Math.cos(a)*v,vy:Math.sin(a)*v+force*.4,vz:(this.rand()-.5)*v,life:.22+this.rand()*.52,col,s:.025+this.rand()*.055})}}
 hurt(d=1,dir=0){
  if(this.p.hit>0||this.death||this.p.dash>0)return;
  let p=this.p;p.hp-=d;p.hit=1.05;p.vy=4;p.vx=dir*5;p.ground=false;p.groundID=null;this.shake=.24;this.sound('hurt');this.burst(p.x,p.y+.8,'#ed9778',18,3);
  if(p.hp<=0)this.die();
 }
 die(){if(this.death)return;this.death=.58;this.sound('death');this.burst(this.p.x,this.p.y+.76,'#d5a786',22,3.6)}
 respawn(held=[]){let c=this.cp||{r:0,at:ROOMS[0].start,phase:1};this.spawn(c.r,c.at,c.phase,true);
  this.recoveryKeys=new Set(held);this.prevKeys.clear();this.p.hit=.85;
  this.h.room?.(this.room);
  this.say('Returned to the shrine',this.recoveryKeys.size?'Release held controls to move again. Your progress is safe.':'Your abilities, links, and memories are safe.',2.8);this.persist()}
 bossVulnerable(e,phase=this.phase){
  if(!BOSS[e.type])return true;
  if(e.type==='sentinel')return phase===1&&(e.window>0||e.wind>0);
  return e.window>0&&((e.stage===0&&phase===1)||(e.stage===1&&this.con>this.time&&this.inField(e.x,e.y)));
 }
 patternFor(e){
  const pp=FR_PATTERNS[e.type];
  if(!pp)return null;
  if(e.type==='sentinel')return pp[e.stage?(e.cycle%2?1:2):e.cycle%2];
  return pp[e.stage?2+e.cycle%2:e.cycle%2];
 }
 emitFront(e){
  const k=e.pattern;if(!k?.front)return;
  const face=e.face, phase=e.swingPhase, color=phase?'#8aafef':'#f7b37e';
  // A crawling wave emerges past the melee contact line. Dash through it,
  // jump above it or shift. It never spawns under the boss or at a shrine.
  const shapes=k.id==='reversal'?[face,-face]:[face];
  for(const d of shapes)this.fronts.push({x:e.x+d*1.82,y:e.y+.10,dir:d,phase,w:k.width,vy:k.velocity,ttl:k.duration,span:k.duration,depth:k.depth*.63,color,hit:false,kind:k.id});
 }
 stepFronts(dt){
  const p=this.p;
  for(const a of this.fronts){
   const old=a.x;a.x+=a.dir*a.vy*dt;a.ttl-=dt;
   if(!a.hit&&a.phase===this.phase&&a.ttl>0&&p.hit<=0&&p.dash<=0&&p.y<a.y+a.depth&&p.y+PLAYER_H>a.y&&p.x+PLAYER_HALF>Math.min(old,a.x)-a.w*.5&&p.x-PLAYER_HALF<Math.max(old,a.x)+a.w*.5){
      this.hurt(1,a.dir);a.hit=true;
   }
  }
  this.fronts=this.fronts.filter(a=>a.ttl>0&&a.x>-.8&&a.x<this.room.w+.8);
 }
 combat(dt,attackPressed){
  const p=this.p;
  p.attackBuffer=Math.max(0,(p.attackBuffer||0)-dt);
  if(attackPressed)p.attackBuffer=.12;
  if(p.attackBuffer>0&&p.attack<.09){
   p.combo=(this.time-(p.lastStrike??-9)<.52)?(p.combo+1)%3:0;
   p.attack=.28;p.lastStrike=this.time;p.attackBuffer=0;p.didHit=false;this.sound('attack',.92+p.combo*.05)
  }
  this.stepFronts(dt);
  for(const e of this.enemies){
   if(e.dead)continue;
   const boss=!!BOSS[e.type],active=phaseHas(e.mask,this.phase);
   e.active=active;
   if(!active||Math.abs(e.x-p.x)>22)continue;
   e.hit=Math.max(0,e.hit-dt);e.window=Math.max(0,e.window-dt);e.stage=e.hp<=e.maxHp/2?1:0;
   let dx=p.x-e.x,dy=p.y-e.y,ad=Math.abs(dx);
   if(e.hit<=0&&e.wind<=0&&e.attack<=0&&ad>.08)e.face=Math.sign(dx);
   if(e.attack>0){
    e.attack=Math.max(0,e.attack-dt);
    if(!e.spent&&(!boss||e.swingPhase===this.phase)&&e.attack<.17&&ad<e.range&&(Math.sign(dx)===e.face||ad<.45)&&Math.abs(dy)<(e.pattern?.depth??(boss?1.8:.9))){
      this.hurt(1,e.face);e.spent=true;
    }
   }else if(e.wind>0){
    e.wind=Math.max(0,e.wind-dt);
    if(!e.wind){e.attack=.26;e.rest=boss?(e.stage?.83:1.14):1.04;e.spent=false;e.window=boss?(e.pattern?.front?1.34:1.16):.45;e.cycle++;this.sound(boss?(e.pattern?.front?'pulse':'boss'):'attack',boss?.68:.4);if(boss){this.burst(e.x,e.y+.15,'#c0a089',16,3.2);this.emitFront(e)}}
   }else if(e.hit<=0){
    e.rest-=dt;
    if(e.rest<=0&&ad<e.range+(boss?.4:.28)&&Math.abs(dy)<2.5){e.pattern=this.patternFor(e);e.windBase=e.pattern?.wind??MINOR[e.type]?.wind??.5;e.wind=e.windBase;e.swingPhase=this.phase;this.sound(boss?'charge':'boss',boss?.52:.12)}
    else if(ad<(boss?9:5)&&ad>(boss?1.7:.8)&&Math.abs(dy)<2.2){
      const nx=clamp(e.x+e.face*e.speed*dt,e.home-(boss?7:3),e.home+(boss?7:3));
      const floor=this.platformPositions().some(o=>nx>o.x+.17&&nx<o.x+o.w-.17&&Math.abs(o.y-e.oy)<.28);
      if(floor||e.type==='wraith'){e.vx=(nx-e.x)/dt;e.x=nx}else e.vx=0;
    }else e.vx=0;
   }
   e.y=e.oy+(e.type==='wraith'?Math.sin(this.time*3+e.ox)*.28:0);
   if(p.attack<=.222&&p.attack>=.105&&!p.didHit&&ad<1.36+e.w*.5&&Math.abs(dy)<1.15+e.h*.24&&(Math.sign(dx)===p.face||ad<.45)){
     let exposed=this.bossVulnerable(e);
     p.didHit=true;
     if(exposed){e.hp-=1;e.hit=.23;e.wind=0;e.attack=0;e.rest=Math.max(e.rest,.5);this.shake=.13;this.halt=e.hp<=0?7:4;this.sound('hit',boss?1:.75);this.burst(e.x,e.y+e.h*.45,'#f6dc9a',e.hp<=0?26:13,2.7);
       if(e.type==='architect'&&e.hp===4)this.say('Use Convergence','The Architect can only be struck through a Convergence field now.',4.2);
       if(e.hp<=0){e.dead=true;this.defeated[e.id]=true;if(boss){this.bosses[e.type]=true;this.fronts=[];this.say(e.type==='sentinel'?'The Twin Sentinel falls':'The Architect relents','The route ahead is open.',4);this.sound('unlock');this.persist()}}}
     else{this.sound('deny',.7);this.burst(e.x,e.y+e.h*.5,'#9cb8c6',7,1.6);}
   }
  }
 }
 motionFrame(p,dt,intent,previousVX,localDX,groundBefore,landed,impact,jumped){
  const m=p.motion,speed=Math.abs(p.vx),oldContact=Math.floor(m.gait/Math.PI);
  const braking=p.ground&&speed>1.45&&(intent===0||intent*p.vx<0);
  m.intent=intent;
  m.ax=clamp((p.vx-previousVX)/dt,-76,76);
  m.turn=toward(m.turn,p.face,dt*18);
  m.lean=toward(m.lean,clamp(p.vx/RUN*.79+m.ax*.0031,-1,1),dt*7.25);
  m.stride=toward(m.stride,p.ground&&p.dash<=0&&p.hit<=0?clamp(speed/RUN,0,1):0,dt*(p.ground?8.5:6.7));
  m.skid=toward(m.skid,braking?clamp(speed/RUN,0,1):0,dt*(braking?16:7.6));
  m.landing=Math.max(0,m.landing-dt);m.takeoff=Math.max(0,m.takeoff-dt);
  if(jumped)m.takeoff=FR_MOTION_JUMP;
  if(landed&&!groundBefore&&impact>1.65){m.impact=impact;m.landing=FR_MOTION_LAND;}
  if(!m.landing)m.impact=0;
  m.land=m.landing/FR_MOTION_LAND*clamp(m.impact/10.5,0,1);
  m.launch=m.takeoff/FR_MOTION_JUMP;
  m.supportVX=p.ground?p.groundVX:0;m.supportVY=p.ground?p.groundVY:0;
  if(landed)m.surface=landed.move||landed.anchor?'metal':this.room.theme===1?'moss':this.room.theme===2?'wet':this.room.theme===3?'metal':'stone';
  if(p.ground&&groundBefore&&p.dash<=0&&p.hit<=0){
   const meters=Math.abs(localDX);m.travel+=meters;m.gait+=meters*FR_MOTION_RAD_PER_METRE;
  }
  const contact=Math.floor(m.gait/Math.PI);
  m.contact=contact%2;
  if(contact!==oldContact&&speed>1.2&&m.landing<.115)this.sound('step',{strength:.30+.13*m.stride,surface:m.surface,pan:p.face*.13+(m.contact?-.045:.045)});
  m.mode=p.dash>0?'dash':p.hit>.70?'hurt':p.ground?(braking?'brake':speed>.30?'run':'idle'):(p.wall&&p.vy<0?'wall':p.vy>.20?'rise':'fall');
 }
 step(keys=this.keys){
  this.keys=keys;
  // A held key that caused a fall shouldn't immediately do it again after retry.
  if(this.recoveryKeys.size){
   for(const k of this.recoveryKeys)if(!keys.has(k))this.recoveryKeys.delete(k);
   if(this.recoveryKeys.size)keys=new Set([...keys].filter(k=>!this.recoveryKeys.has(k)));
  }
  const timeWas=this.time;this.time+=STEP;
  if(this.mode!=='play'){this.prevKeys=new Set(keys);return}
  if(this.death){
   this.death-=STEP;if(this.death<=0){this.respawn(keys);return}this.prevKeys=new Set(keys);return;
  }
  if(this.halt>0){for(const k of keys)if(!this.prevKeys.has(k))this.frozenInput.add(k);this.halt--;this.time=timeWas;return}
  const just=k=>(keys.has(k)&&!this.prevKeys.has(k))||this.frozenInput.has(k);
  const p=this.p,dt=STEP,previousVX=p.vx;let jumped=false;this.cd=Math.max(0,this.cd-dt);this.denied=Math.max(0,this.denied-dt);this.shake=Math.max(0,this.shake-dt);
  p.using=Math.max(0,p.using-dt);p.hit=Math.max(0,p.hit-dt);p.attack=Math.max(0,p.attack-dt);p.dash=Math.max(0,p.dash-dt);
  if(this.anchor&&this.anchor.end<=this.time){this.anchor=null;this.sound('deny',.45);}
  if(just('shift'))this.attemptShift();
  else if(this.shiftBuffer>0){this.shiftBuffer-=dt;if(this.cd<=0)this.attemptShift()}
  if(just('anchor'))this.doAnchor();
  if(just('converge')||(this.pendingCon&&this.con<=this.time))this.doConverge();
  if(just('interact')){const gen=this.generation;this.interact(this.nearNode());if(this.generation!==gen){this.prevKeys=new Set(keys);this.frozenInput.clear();return}}
  const d=(keys.has('right')?1:0)-(keys.has('left')?1:0);
  if(d)p.face=d;
  if(just('jump'))p.buffer=BUFFER;else p.buffer=Math.max(0,p.buffer-1);
  if(p.ground)p.coyote=COYOTE;else p.coyote=Math.max(0,p.coyote-1);
  const solids=this.platformPositions();
  const ride=solids.find(o=>o.id===p.groundID);
  if(p.ground&&ride){let past=this.platMotion.get(ride.id);let dx=past?ride.x-past.x:ride.vx*dt,dy=past?ride.y-past.y:ride.vy*dt;
    if(Math.abs(dx)<.4&&Math.abs(dy)<.4){p.x+=dx;p.y+=dy}p.groundVX=ride.vx;p.groundVY=ride.vy;
  }else if(p.ground&&!ride){p.ground=false;p.groundID=null;}
  this.platMotion=new Map(solids.map(o=>[o.id,o]));
  if(just('dash')&&this.abilities.dash&&p.airDash){
   p.dash=DASH_TIME;p.airDash=false;p.vx=p.face*DASH_SPEED;p.vy=0;p.ground=false;p.groundID=null;this.sound('dash');this.burst(p.x,p.y+.7,'#a8e8e6',12,2.5);
  }
  if(p.buffer>0&&(p.ground||p.coyote>0||p.wall)&&p.dash<=0){
   if(!p.ground&&!p.coyote&&p.wall){p.vx=-p.wall*7.2;p.face=-p.wall;p.vy=WALL_JUMP;p.wallLock=.13}else{p.vy=JUMP+(p.groundVY||0);p.vx+=p.groundVX||0}
   p.ground=false;p.groundID=null;p.groundVX=0;p.groundVY=0;p.coyote=0;p.buffer=0;jumped=true;this.sound('jump',.8);
  }
  p.wallLock=Math.max(0,(p.wallLock||0)-dt);
  if(p.dash<=0){if(p.wallLock<=0)p.vx=toward(p.vx,d*RUN,(p.ground?ACCEL:AIR)*dt);
   if(!keys.has('jump')&&this.prevKeys.has('jump')&&p.vy>3.2)p.vy=3.2;
   p.vy=Math.max(p.wall&&d===p.wall?-3.1:-MAX_FALL,p.vy-GRAVITY*dt)}
  if(this.dashBypass&&!solids.some(o=>o.id===this.dashBypass&&overlaps(p.x-PLAYER_HALF,p.y,p.x+PLAYER_HALF,p.y+PLAYER_H,o.x,o.y,o.w,o.h)))this.dashBypass=null;
  const oldX=p.x,oldY=p.y;let nx=p.x+p.vx*dt;
  p.wall=0;
  for(const o of solids){
   if(o.one||!(p.y+PLAYER_H>o.y-o.h+.035&&p.y<o.y-.06))continue;
   const left=o.x-PLAYER_HALF,right=o.x+o.w+PLAYER_HALF;
   if(p.vx>0&&oldX<=left+.025&&nx>=left){if(o.membrane&&p.dash>0){this.dashBypass=o.id;continue}nx=Math.min(nx,left);p.wall=1}
   if(p.vx<0&&oldX>=right-.025&&nx<=right){if(o.membrane&&p.dash>0){this.dashBypass=o.id;continue}nx=Math.max(nx,right);p.wall=-1}
  }
  if(p.wall){p.vx=0;p.dash=0}
  p.x=clamp(nx,.29,this.room.w-.29);
  let ny=p.y+p.vy*dt,landed=null,wasGround=p.ground;
  for(const o of solids){
   if(o.id===this.dashBypass||p.x+PLAYER_HALF<=o.x+.018||p.x-PLAYER_HALF>=o.x+o.w-.018)continue;
   if(p.vy<=0&&oldY>=o.y-.095&&ny<=o.y&&(!landed||o.y>landed.y)){ny=o.y;landed=o}
   else if(p.vy>0&&!o.one&&oldY+PLAYER_H<=o.y-o.h+.025&&ny+PLAYER_H>o.y-o.h){ny=Math.min(ny,o.y-o.h-PLAYER_H);p.vy=0}
  }
  const impact=landed?Math.max(0,(landed.vy||0)-p.vy):0;
  if(landed){if(!wasGround&&p.vy<-4.5){this.sound('land',clamp(-p.vy/12,.4,1.05));this.burst(p.x,landed.y+.03,'#c0b298',5,1.25)}p.vy=0;p.ground=true;p.groundID=landed.id;p.groundVX=landed.vx;p.groundVY=landed.vy;p.airDash=true}
  else {p.ground=false;p.groundID=null;}
  p.y=ny;
  p.walk+=Math.abs(p.x-oldX)*5.6;
  this.motionFrame(p,dt,d,previousVX,p.x-oldX,wasGround,landed,impact,jumped);
  if(p.y<-8.5){this.die();this.prevKeys=new Set(keys);this.frozenInput.clear();return}
  for(const h of this.hazards())if(overlaps(p.x-.26,p.y+.06,p.x+.26,p.y+1.3,h.x,h.y,h.w,h.h))this.hurt(1,p.x<h.x+h.w*.5?-1:1);
  this.combat(dt,just('attack'));
  for(const n of this.nodes)if(n.type==='checkpoint'&&this.nodeVisible(n)&&p.ground&&Math.abs(n.x-p.x)<.58&&Math.abs(n.y-p.y)<.55)this.checkpoint(n);
  for(const e of this.room.exits||[]){
   if((e.side==='left'?p.x<.52&&d<0:p.x>this.room.w-.52&&d>0)&&p.y>=-2&&phaseHas(e.mask,this.phase)){
    if(this.meets(e)){this.cross(e.to,e.at,e.phase);break}
    this.say(e.title||'Passage sealed',e.text||'Find what this gate needs before moving on.',1.6);
   }
  }
  if(this.r===9&&this.links.release&&!this.ending&&p.x>this.room.w-1.10&&d>0&&p.y>-1){this.returnHome();this.prevKeys=new Set(keys);return}
  const arena=this.enemies.find(e=>BOSS[e.type]&&!e.dead&&Math.abs(e.x-p.x)<9);
  const forward=1.35+p.face*.9+p.vx*.185;
  const goalX=clamp(arena?(p.x*.66+arena.x*.34+forward*.28):p.x+forward,5,Math.max(5,this.room.w-4)),
        goalY=Math.max(this.room.theme===4?2.75:2.55,p.y+2.05)+Math.min(0,p.vy)*.055;
  this.cam.x+=(goalX-this.cam.x)*(arena?.079:.091);
  this.cam.y+=(goalY-this.cam.y)*.075*Math.min(1,Math.abs(goalY-this.cam.y)/.38);
  this.cam.zoom=toward(this.cam.zoom??1,arena?.935:1,.0038);

  if(this.wave&&this.time-this.wave.t>.54)this.wave=null;
  this.fx=this.fx.filter(a=>(a.life-=dt)>0);
  for(const a of this.fx){a.x+=a.vx*dt;a.y+=a.vy*dt;a.z+=a.vz*dt;a.vy-=dt*4.2;}
  this.prevKeys=new Set(keys);this.frozenInput.clear();
 }
}
