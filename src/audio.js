/* FRACTURE ◆ Native procedural stereo audio, no assets or dependencies.
   update(phase, theme, intensity, paused, {ambientPan, shelter, boss, transit, danger})
   Optional dynamics are normalized; ambientPan ranges from -1 to 1.
   sound(name, {strength, pan, surface, phase, stage}) is backward-compatible with a number.
   Both arrangements share one serial index. Phase never rewinds that index.
*/
(function(){
'use strict';
const limit=(x,a=0,b=1)=>Math.max(a,Math.min(b,Number.isFinite(x)?x:a));
const hz=n=>440*2**((n-69)/12);
const lerp=(a,b,v)=>a+(b-a)*v;
const STAGE={start:0,depart:0,enter:0,wind:1,anticipate:1,attack:2,strike:2,release:2,recover:3,arrive:3,resolve:4};
function rng(seed){return()=>{seed=(seed+0x6D2B79F5)|0;let a=Math.imul(seed^(seed>>>15),1|seed);a^=a+Math.imul(a^(a>>>7),61|a);return ((a^(a>>>14))>>>0)/4294967296;};}
// Shared interval material at 78 BPM. Each world plays exactly the same index,
// revoiced as a breath/plucked mode or as sparse, bowed inharmonic resonance.
const ROOMS=[
 {root:48, chord:[0,7,14], lead:[0,null,7,12,null,10,7,null,3,5,null,10,14,null,10,7], air:1050, void:540},
 {root:45, chord:[0,7,15], lead:[7,12,null,14,19,17,null,12,7,null,10,12,null,17,14,10], air:1720, void:780},
 {root:43, chord:[0,7,14], lead:[0,7,null,2,9,null,14,12,7,null,5,9,null,12,9,5], air:850, void:570},
 {root:46, chord:[0,7,16], lead:[0,null,4,7,14,null,11,7,4,null,9,11,16,null,14,9], air:1150, void:855},
 {root:50, chord:[0,7,16], lead:[0,7,12,16,null,19,14,9,0,null,7,12,14,16,null,7], air:1230, void:445}
];
const SYNTH={reed:[0,1,.049,.173,.024,.051,.019,.025],felt:[0,1,.22,.072,.027,.016],bow:[0,1,.47,.19,.35,.073,.13,.054,.039],shell:[0,1,.31,.055,.28,.028,.092,.031,.048],ferrite:[0,1,.36,.14,.055,.19,.071,.038,.014]};
class FractureAudio{
 constructor(){
  this.ctx=null;this.master=null;this.analyser=null;this.enabled=true;this.music=.68;this.effects=.75;this.muted=false;
  this.phase=0;this.theme=0;this.intensity=0;this.paused=false;this.serial=0;this.voices=0;this.next=0;this.nextParams=0;this.details={};this.duckUntil=-1;this.duckAmount=0;this.lastStage=-1;this.confirmations=0;this.waves={};this.rand=rng(0xf4ac7);this.lastSound={};
 }
 start(){
  if(!this.enabled)return Promise.resolve(false);
  if(!this.ctx){
   const A=window.AudioContext||window.webkitAudioContext;
   if(!A){this.enabled=false;return Promise.resolve(false);}
   try{
    try{this.ctx=new A({latencyHint:'interactive'});}catch{this.ctx=new A();}
    this.build();
   }catch(e){this.enabled=false;try{this.ctx?.close();}catch{}this.ctx=null;return Promise.resolve(false);}
  }
  try{return this.ctx.state==='running'?Promise.resolve(true):Promise.resolve(this.ctx.resume()).then(()=>this.ctx.state==='running',()=>false);}catch{return Promise.resolve(false);}
 }
 gain(v){const n=this.ctx.createGain();n.gain.value=v;return n;}
 filter(kind,h,q=.707){const n=this.ctx.createBiquadFilter();n.type=kind;n.frequency.value=h;n.Q.value=q;return n;}
 setParam(param,value,t,time=.06){param.setTargetAtTime(value,t,time);}
 stereo(node,output,pan){if(this.ctx.createStereoPanner&&Math.abs(pan)>.01){const p=this.ctx.createStereoPanner();p.pan.value=limit(pan,-1,1);node.connect(p);p.connect(output);return p;}node.connect(output);return null;}
 build(){
  const c=this.ctx;this.master=this.gain(this.muted?0:1.10);this.analyser=c.createAnalyser();this.analyser.fftSize=1024;this.analyser.smoothingTimeConstant=.82;
  const safety=this.filter('highpass',27), comp=c.createDynamicsCompressor();
  comp.threshold.value=-19;comp.knee.value=18;comp.ratio.value=3.4;comp.attack.value=.014;comp.release.value=.24;
  this.master.connect(safety);safety.connect(comp);comp.connect(this.analyser);this.analyser.connect(c.destination);
  this.musicBus=this.gain(this.music);this.fxBus=this.gain(this.effects);this.ambBus=this.gain(.69*this.effects);this.musicLow=this.filter('lowpass',6550);this.musicDuck=this.gain(1);this.driveBus=this.gain(0);this.driveBus.connect(this.ambBus);
  this.musicBus.connect(this.musicLow);this.musicLow.connect(this.musicDuck);this.musicDuck.connect(this.master);this.fxBus.connect(this.master);this.ambBus.connect(this.master);
  this.stems=[this.gain(this.phase===0?1:.0001),this.gain(this.phase===1?1:.0001)];
  this.sends=[this.gain(.18),this.gain(.45)];this.fxSend=this.gain(.21);
  const space=this.filter('lowpass',2550,.62), fxSpace=this.filter('lowpass',3100,.69);
  this.stems.forEach((s,i)=>{s.connect(this.musicBus);s.connect(this.sends[i]);this.sends[i].connect(space);});this.fxSend.connect(fxSpace);
  // Separate returns reserve mixer levels; feedback is intentionally bounded.
  const rt=this.gain(.77);rt.connect(this.musicBus);
  [[.123,-.46,.20],[.263,.53,.18],[.419,-.34,.11]].forEach(([times,pan,vol],i)=>{
   const d=c.createDelay(.6), g=this.gain(vol);d.delayTime.value=times;space.connect(d);d.connect(g);this.stereo(g,rt,pan);
   if(i===1){const f=this.gain(.22);g.connect(f);f.connect(space);}
   const e=c.createDelay(.6),ev=this.gain(vol*.76);e.delayTime.value=times*.86;fxSpace.connect(e);e.connect(ev);this.stereo(ev,this.fxBus,pan);
  });
  const now=c.currentTime;this.next=now+.18;
  const n=Math.ceil(c.sampleRate*3.0), b=c.createBuffer(1,n,c.sampleRate), bytes=b.getChannelData(0), white=rng(0x92d153);let pink=0;
  for(let i=0;i<n;i++){const w=white()*2-1;pink=pink*.972+w*.028;const edge=Math.min(1,i/128,(n-1-i)/128);bytes[i]=(w*.7+pink*.65)*edge;}
  this.noise=b;
  for(const [k,v] of Object.entries(SYNTH))this.waves[k]=c.createPeriodicWave(new Float32Array(v.length),new Float32Array(v));
  this.wind=[];for(let i=0;i<2;i++){
   const src=c.createBufferSource(),f=this.filter('bandpass',i?620:1100,i?.66:1.03),v=this.gain(0);
   src.buffer=this.noise;src.loop=true;src.connect(f);f.connect(v);src.start(now,i*.44);const pn=this.stereo(v, this.ambBus, i?.22:-.24);this.wind.push({f,v,pn});
  }
  const drone=c.createOscillator();drone.setPeriodicWave(this.waves.bow);this.drone=drone;drone.frequency.value=40;
  const dg=this.gain(0), df=this.filter('lowpass',225);this.droneGain=dg;drone.connect(df);df.connect(dg);dg.connect(this.ambBus);drone.start();
  const drive=c.createOscillator(),driveLP=this.filter('lowpass',290),driveAmp=this.gain(.52);drive.setPeriodicWave(this.waves.ferrite);drive.frequency.value=46;
  const trem=c.createOscillator(),pump=this.gain(.18);trem.frequency.value=2.1;trem.connect(pump);pump.connect(driveAmp.gain);
  drive.connect(driveLP);driveLP.connect(driveAmp);const pd=this.stereo(driveAmp,this.driveBus,.15);
  this.drive={drive,driveLP,driveAmp,trem,pd};drive.start();trem.start();
 }
 settings(music=this.music,effects=this.effects,mute=this.muted){
  this.music=limit(music,0,1);this.effects=limit(effects,0,1);this.muted=!!mute;
  if(this.ctx){const t=this.ctx.currentTime;this.setParam(this.master.gain,this.muted?0:1.10,t,.023);this.setParam(this.musicBus.gain,this.music*(this.paused?.32:1),t,.05);this.setParam(this.fxBus.gain,this.effects,t,.036);this.setParam(this.ambBus.gain,.69*this.effects,t,.060);}
 }
 get running(){return this.ctx?.state==='running';}
 envelope(a,t,d,amp,attack,release){a.setValueAtTime(.00005,t);a.exponentialRampToValueAtTime(Math.max(.000058,amp),t+attack);a.exponentialRampToValueAtTime(.00005,t+Math.max(attack+.007,d)+release);}
 track(src,...nodes){this.voices++;src.onended=()=>{this.voices=Math.max(0,this.voices-1);for(const n of [src,...nodes])try{n?.disconnect();}catch{}};}
 tone(f,d,amp,o={}){
  if(!this.running||this.voices>100||!(f>=19&&f<17000))return;
  const c=this.ctx,t=o.t??c.currentTime+.007,attack=o.attack??.009,rel=o.rel??.055;
  const v=this.gain(0),s=c.createOscillator();
  if(this.waves[o.wave])s.setPeriodicWave(this.waves[o.wave]);else s.type=o.wave||'sine';
  s.frequency.setValueAtTime(f,t);if(o.end)s.frequency.exponentialRampToValueAtTime(Math.max(20,o.end),t+Math.max(.02,d*.80));
  this.envelope(v.gain,t,d,amp,attack,rel);s.connect(v);const p=this.stereo(v,o.bus||this.fxBus,o.pan||0);
  const wet=o.wet?this.gain(o.wet):null;if(wet){v.connect(wet);wet.connect(this.fxSend);}
  s.start(t);s.stop(t+Math.max(attack+.008,d)+rel+.02);this.track(s,v,p,wet);
 }
 grit(d,amp,o={}){
  if(!this.running||this.voices>100)return;
  const c=this.ctx,t=o.t??c.currentTime+.007,attack=o.attack??.005,rel=o.rel??.062;
  const v=this.gain(0),s=c.createBufferSource(),f=this.filter(o.kind||'bandpass',o.f||1160,o.q||.82);
  s.buffer=this.noise;s.loop=d+rel+1>this.noise.duration;
  if(o.end)f.frequency.exponentialRampToValueAtTime(Math.max(33,o.end),t+d);
  this.envelope(v.gain,t,d,amp,attack,rel);
  s.connect(f);f.connect(v);const p=this.stereo(v,o.bus||this.fxBus,o.pan||0);
  const wet=o.wet?this.gain(o.wet):null;if(wet){v.connect(wet);wet.connect(this.fxSend);}
  s.start(t,this.rand()*Math.max(.05,this.noise.duration-d-rel-.15));s.stop(t+Math.max(attack+.008,d)+rel+.02);this.track(s,v,f,p,wet);
 }
 stateDuck(seconds,depth=.58){const t=this.ctx.currentTime;this.duckUntil=Math.max(this.duckUntil,t+seconds);this.duckAmount=Math.max(this.duckAmount,limit(depth));}
 update(phase=0,theme=0,intensity=0,paused=false,detail={}){
  this.phase=phase===1||phase===true||phase==='Hollow'||phase==='hollow'?1:0;
  this.theme=limit(Math.floor(theme),0,ROOMS.length-1);this.intensity=limit(intensity);this.paused=!!paused;
  const d=detail||{};this.details={
   ambientPan:limit(d.ambientPan ?? 0,-1,1), shelter:limit(d.shelter ?? 0),
   boss:limit(d.boss===true?1:d.boss), transit:limit(d.transit===true?1:d.transit),
   danger:limit(d.danger), stage:typeof d.stage==='number'?limit(d.stage,0,4):undefined};
  const {ambientPan,shelter,boss,transit,danger,stage}=this.details;
  if(!this.running)return;
  const t=this.ctx.currentTime,p=ROOMS[this.theme],v=this.phase?0:1,h=1-v;
  if(t>=this.nextParams){
   this.nextParams=t+.038;
   if(this.duckUntil<=t)this.duckAmount=0;
   this.setParam(this.musicDuck.gain,1-this.duckAmount,t,this.duckAmount?.027:.33);
   const acoustic=(this.paused?.29:1)*lerp(1,.34,shelter);
   const swing=.13*Math.sin(t*.191+this.theme*.84);
   if(this.wind[0].pn)this.setParam(this.wind[0].pn.pan,limit(ambientPan*.76-.22+swing,-.94,.94),t,.21);
   if(this.wind[1].pn)this.setParam(this.wind[1].pn.pan,limit(ambientPan*.70+.22-swing,-.94,.94),t,.28);
   if(this.drive.pd)this.setParam(this.drive.pd.pan,limit(ambientPan*.53+Math.sin(t*.94)*.17,-.92,.92),t,.17);
   this.setParam(this.drive.drive.frequency,43+transit*18+danger*4,t,.32);
   this.setParam(this.drive.driveLP.frequency,188+transit*380+boss*75,t,.23);
   this.setParam(this.drive.trem.frequency,1.45+transit*3.2,t,.18);
   this.setParam(this.driveBus.gain,(transit*.105+boss*.027)*acoustic,t,.31);
   // Crossfade stems and ambiences on the same clock; scheduler is never reset by phase.
   this.setParam(this.stems[0].gain,v*.96+.0001,t,.102);this.setParam(this.stems[1].gain,h*.98+.0001,t,.102);
   this.setParam(this.sends[0].gain,v*.14+.03,t,.130);this.setParam(this.sends[1].gain,h*.29+.08,t,.145);
   this.setParam(this.wind[0].v.gain,(v*.072+.010)*acoustic*(1-boss*.38),t,.16);
   this.setParam(this.wind[1].v.gain,(h*.078+.009)*acoustic*(1-boss*.25),t,.16);
   this.setParam(this.wind[0].f.frequency,(p.air+this.intensity*225)*lerp(1,.63,shelter),t,.21);
   this.setParam(this.wind[1].f.frequency,(p.void+this.intensity*220)*lerp(1,.59,shelter),t,.21);
   this.setParam(this.drone.frequency,hz(p.root-24)*(1+this.intensity*.038),t,.44);
   this.setParam(this.droneGain.gain,(.006+h*.022+this.intensity*.025+danger*.018+boss*.031)*acoustic,t,.20);
   this.setParam(this.musicBus.gain,this.music*(this.paused?.32:1),t,.13);
   this.setParam(this.musicLow.frequency,this.paused?1000:lerp(6750,3950,shelter),t,.15);
  }
  if(stage!==undefined&&stage!==this.lastStage&&boss>.25&&this.lastStage!==-1)this.sound('boss',{stage,strength:.66+boss*.33,pan:ambientPan*.35});
  if(stage!==undefined)this.lastStage=stage;else if(boss<.2)this.lastStage=-1;
  const interval=60/78/2;
  if(this.next<t-.27){const skip=Math.floor((t-this.next)/interval);this.serial+=skip;this.next+=skip*interval;if(this.next<t+.015)this.next=t+.015;}
  while(this.next<t+.13){
   const at=this.next,i=this.serial++,j=i%16, phrase=(i>>>4)%4;
   const n=p.lead[j], space=(phrase===2&&j>=7)||(phrase===3&&j%8>=5)||transit>.68&&j%4!==0;
   this.next+=interval;
   if(this.paused)continue;
   if(n!=null&&!space){
    const f=hz(p.root+12+n), bright=this.stems[0], shade=this.stems[1],pan=i%4===0?-.24:.21;const mv=(1-boss*.49-transit*.18)*(phrase===1?1.10:.94);
    if(i%4===2||i%8===3){
     this.tone(f,.54,.043*mv,{t:at,wave:'reed',attack:.098,rel:.17,pan,bus:bright,end:f*1.0015});
     this.grit(.24,.006*mv,{t:at+.04,f:f*3,q:1.4,attack:.08,pan,bus:bright});
    }else{
     this.tone(f,.25,.048*mv,{t:at,wave:'felt',attack:.005,rel:.12,pan,bus:bright});
     this.tone(f*2.73,.041,.010*mv,{t:at,attack:.003,pan,bus:bright});
    }
    if(i%4!==1){
     const q=f*(i%8===4?.5:1);
     this.tone(q,.62,.039*mv,{t:at+.017,wave:'bow',end:q*.997,attack:.10,rel:.29,pan:-pan,bus:shade});
     this.tone(q*1.506,.32,.010*mv,{t:at+.041,wave:'sine',attack:.09,rel:.21,pan,bus:shade});
    }
   }
   if(i%8===0&&!(phrase===2&&j===8)){
    const change=i%16===8?(this.theme%2?2:-2):0;
    p.chord.forEach((x,j)=>{
     const f=hz(p.root+x+change-(j===0?12:0)),pan=(j-1)*.29, a=at+j*.043;
     this.tone(f,2.22,.020*(1-boss*.40),{t:a,wave:'felt',attack:.40,rel:.58,pan,bus:this.stems[0]});
     this.tone(f*(j===1?1.0038:1),2.51,.026*(1-boss*.31),{t:a+.023,wave:'bow',attack:.52,rel:.71,pan:-pan,bus:this.stems[1]});
    });
   }
   if(i%8===4&&phrase!==2&&boss<.35){
    this.tone(hz(p.root-16),.25,.045+this.intensity*.025,{t:at,end:37,wave:'felt',attack:.023,rel:.16,bus:this.stems[1]});
    if(this.intensity>.33)this.grit(.072,.026*this.intensity,{t:at,f:1490,bus:this.stems[0]});
   }
   if(this.theme===2&&j%8===1&&boss<.45)this.grit(.25,.026,{t:at,f:1530,end:670,attack:.095,pan:ambientPan*.68,bus:this.stems[0]});
   if(j===14&&phrase!==3&&boss<.25&&transit<.28&&shelter<.72){ // Brief diegetic room markers, not a scrubbed sample loop.
    const aperture=[230,910,475,350,570][this.theme], bend=this.theme===1?aperture*1.42:aperture*.76;
    this.tone(aperture,.32,.015,{t:at,wave:this.theme===1?'reed':'shell',end:bend,attack:.056,pan:ambientPan*.75,rel:.23,bus:this.ambBus});
    this.grit(.25,.022,{t:at+.019,f:p.air,end:p.air*.54,pan:ambientPan*.59,attack:.076,rel:.20,bus:this.ambBus});
   }
   if(boss>.2){
    const beat=[0,3,7,8,12,15].indexOf(j);if(beat!==-1){
     const heavy=j===0||j===8, f=hz(p.root-24+(heavy?0:j===15?6:3));
     this.tone(f,heavy?.31:.19,(heavy?.096:.064)*boss,{t:at,wave:'ferrite',end:f*.72,attack:.018,rel:.18,bus:this.musicBus});
     this.grit(heavy?.12:.055,(heavy?.055:.031)*boss,{t:at+.014,f:heavy?430:1685,end:heavy?139:790,pan:(beat%3-1)*.25,bus:this.musicBus});
     if(j===15&&boss>.64)this.tone(hz(p.root+6),.41,.023*boss,{t:at,wave:'bow',end:hz(p.root+7),attack:.10,rel:.21,bus:this.musicBus});
    }
   }
   if(transit>.18&&j%2===0){
    const pan=limit(ambientPan*.62+(j%4===0?-.2:.2),-.83,.83), heavy=j%8===0;
    this.grit(heavy?.14:.06,(heavy?.056:.038)*transit,{t:at,f:heavy?527:1600,end:415,attack:.018,pan,bus:this.ambBus});
    this.tone(heavy?79:156,.10,.030*transit,{t:at,wave:'shell',end:heavy?51:111,pan,bus:this.ambBus});
   }
  }
 }
 impact(v,t=this.ctx.currentTime+.007,pan=0){
  this.tone(104,.115,.075*v,{t,end:39,wave:'felt',rel:.19,pan,wet:.14});
  this.grit(.115,.099*v,{t,f:380,end:121,kind:'lowpass',rel:.16,pan,wet:.18});
  this.grit(.034,.060*v,{t:t+.006,f:1680,pan,wet:.12});
 }
 chime(seq,v,t=this.ctx.currentTime+.008,base=50){
  seq.forEach((n,i)=>{
   const f=hz(base+n),a=t+i*.077,p=(i%3-1)*.23;
   this.tone(f,.40,.079*v,{t:a,wave:'felt',rel:.25,pan:p,wet:.39});
   this.tone(f*2.512,.082,.013*v,{t:a,attack:.008,pan:-p,wet:.18});
  });
 }
 sound(name,strength=1){
  if(!this.running||this.muted||typeof name!=='string')return;
  const p=this.ctx.currentTime,t=p+.008,o=typeof strength==='object'&&strength!==null?strength:{},v=limit(o.strength??(typeof strength==='number'?strength:1),.12,1.6),pan=limit(o.pan||0,-1,1);
  name=name.toLowerCase();const dt=name==='step'?.095:name==='shift'?.07:name==='echo'?.16:.035;
  if(p-(this.lastSound[name]??-10)<dt)return;this.lastSound[name]=p;
  switch(name){
   case 'shift':{
    const enteringHollow=(o.phase===1||o.phase==='hollow'||o.phase==='Hollow')||(o.phase===undefined&&this.phase===0), f=enteringHollow?434:208;
    this.stateDuck(.20,.49);
    // The transient is the collision commit. Its longer stereo tail follows the visible wave.
    this.tone(f,.24,.12*v,{t,end:enteringHollow?97:686,wave:enteringHollow?'bow':'reed',attack:.004,rel:.21,wet:.40});
    this.tone(f*1.498,.31,.07*v,{t:t+.027,end:enteringHollow?170:988,wave:'shell',pan:-.31,wet:.26,rel:.22});
    this.grit(.34,.13*v,{t:t+.009,f:enteringHollow?2730:450,end:enteringHollow?560:2780,attack:.018,rel:.19,wet:.31,pan:.40});
    this.impact(.47*v,t+.015);break;}
   case 'deny':this.tone(185,.115,.059*v,{t,end:103,wave:'felt',rel:.085});this.grit(.09,.045*v,{t,f:1070,end:440,wet:.21});break;
   case 'jump':this.tone(116,.095,.048*v,{t,end:193,wave:'felt'});this.grit(.082,.048*v,{t,f:835,end:1190,pan});break;
   case 'land':this.impact(.56*v,t,pan);break;
   case 'step':{
    const type=o.surface|| (this.phase?'glass':['stone','moss','wet','stone','metal'][this.theme]);
    const [freq,pitch]=({glass:[1900,323],stone:[1280,182],moss:[750,138],wet:[1050,190],metal:[1860,233]})[type]||[1080,170];
    this.grit(.045,.051*v,{t,f:freq,pan,wet:type==='wet'?.24:.10});this.tone(pitch,.035,.025*v,{t,end:pitch*.68,pan});break;}
   case 'dash':this.grit(.23,.105*v,{t,f:410,end:1950,rel:.15,pan,wet:.27});this.tone(227,.18,.088*v,{t,wave:'reed',end:670,pan,wet:.18});break;
   case 'attack':this.grit(.099,.101*v,{t,f:2760,end:833,pan});this.tone(352,.098,.052*v,{t,end:141,wave:'shell',pan,wet:.17});break;
   case 'hit':this.impact(v,t,pan);this.tone(393,.08,.064*v,{t:t+.014,end:212,wave:'shell',pan});break;
   case 'hurt':this.impact(.74*v,t,pan);this.tone(246,.22,.076*v,{t,end:74,wave:'bow',pan,wet:.20});break;
   case 'interact':this.chime([0,7],.51*v,t,49);break;
   case 'unlock':this.chime([0,7,12,19],.88*v,t,50);this.grit(.20,.044*v,{t:t+.08,f:2510,end:920,wet:.31});break;
   case 'checkpoint':this.chime([0,4,7,14],.71*v,t,52);break;
   case 'fall':this.grit(.41,.075*v,{t,f:1020,end:162,attack:.04,rel:.16,wet:.40});this.tone(133,.43,.059*v,{t,end:31,wave:'felt',wet:.26});break;
   case 'death':this.impact(.85*v,t);this.tone(146,.75,.084*v,{t,end:37,wave:'bow',attack:.024,rel:.32,wet:.42});this.chime([0,-3,-7],.39*v,t+.17,43);break;
   case 'anchor':this.impact(.60*v,t,pan);this.chime([0,7,12],.72*v,t+.055,45);break;
   case 'converge':this.chime([0,7,14,16,21],.80*v,t,45);this.tone(49,.91,.098*v,{t,end:63,wave:'bow',attack:.08,wet:.33,rel:.34});break;
   case 'boss':case 'stage':{
    const stage=typeof o.stage==='string'?STAGE[o.stage.toLowerCase()]??0:limit(o.stage??(v<.4?1:v<.7?2:0),0,4);
    if(stage===1){this.tone(95,.33,.082*v,{t,end:147,wave:'ferrite',attack:.035,rel:.085,pan,wet:.23});this.grit(.19,.056*v,{t,f:635,end:1820,attack:.04,pan});}
    else if(stage===2){this.stateDuck(.19,.36);this.impact(1.12*v,t,pan);this.tone(71,.40,.114*v,{t,end:38,wave:'ferrite',attack:.013,rel:.24,pan,wet:.33});}
    else if(stage===3){this.grit(.32,.068*v,{t,f:2200,end:570,pan,attack:.031,rel:.21,wet:.25});this.tone(213,.23,.057*v,{t:t+.021,end:149,wave:'shell',pan,wet:.25});}
    else if(stage===4){this.stateDuck(.26,.51);this.impact(1.27*v,t,pan);this.chime([0,3,7,12],.58*v,t+.31,44);}
    else{this.stateDuck(.24,.44);this.impact(1.08*v,t,pan);this.tone(63,.71,.103*v,{t,end:46,wave:'bow',attack:.033,rel:.29,pan,wet:.36});this.chime([0,1,6],.47*v,t+.26,43);}break;}
   case 'charge':{
    this.stateDuck(.34,.29);const f=hz(47+this.theme);
    this.tone(f,.58,.071*v,{t,wave:'felt',end:f*1.47,attack:.063,rel:.19,pan,wet:.33});
    this.tone(f*1.489,.45,.031*v,{t:t+.041,wave:'bow',end:f*2.00,attack:.071,rel:.17,pan:-pan,wet:.31});
    for(let i=0;i<3;i++)this.tone(f*(2.1+i*.34),.094,.023*v,{t:t+.071+i*.096,wave:'shell',pan:(i-1)*.24,wet:.29});break;}
   case 'pulse':{
    this.stateDuck(.19,.39);this.impact(.92*v,t,pan);
    this.tone(135,.36,.103*v,{t:t+.023,end:42,wave:'ferrite',attack:.014,rel:.25,pan,wet:.39});
    this.grit(.31,.075*v,{t:t+.034,f:1680,end:286,attack:.032,rel:.24,pan:-pan*.73,wet:.43});break;}
   case 'cross':{
    this.stateDuck(.29,.44);
    this.grit(.57,.087*v,{t,f:339,end:2280,attack:.042,rel:.25,pan,wet:.42});
    this.tone(173,.49,.078*v,{t,end:516,wave:'bow',attack:.026,rel:.24,pan:-pan*.69,wet:.43});
    this.chime([0,7,12],.44*v,t+.16,50);break;}
   case 'return':{
    this.tone(395,.39,.055*v,{t,end:181,wave:'reed',attack:.031,rel:.25,pan,wet:.43});
    this.grit(.29,.066*v,{t:t+.012,f:1540,end:532,pan,attack:.028,rel:.21,wet:.37});
    this.chime([12,7,0],.37*v,t+.11,47);break;}
   case 'echo':{
    const q=hz(54+this.theme), dest=o.phase===1?.77:1;
    [0,.12,.275].forEach((b,i)=>this.tone(q*(1+i*.497)*dest,.28,.056*v*(1-i*.23),{t:t+b,wave:i?'sine':'reed',attack:.025,rel:.25,pan:limit(pan+(i-1)*.31,-.91,.91),wet:.49}));break;}
   case 'abort':{
    this.stateDuck(.15,.28);this.tone(244,.16,.087*v,{t,end:97,wave:'ferrite',pan,wet:.17});
    this.tone(110,.23,.052*v,{t:t+.042,end:51,wave:'felt',pan,wet:.26});
    this.grit(.17,.073*v,{t,f:2250,end:410,pan,rel:.15});break;}
   case 'finish':this.stateDuck(.49,.56);this.chime([0,7,12,16,19,24],.92*v,t,50);this.tone(55,2.25,.079*v,{t,end:79,wave:'felt',attack:.25,rel:.65,wet:.36});break;
  }
 }
}
window.FractureAudio=FractureAudio;
})();
