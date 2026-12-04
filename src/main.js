/* Browser host, input, menus, presentation, and deterministic capture. */
(() => {
const D=document,$=x=>D.getElementById(x), restartTitle=$('title');
let cn=$('gl');
const SAVE='fracture:aetheris:save-v1', SET='fracture:aetheris:settings-v1';
const read=k=>{try{return JSON.parse(localStorage.getItem(k))}catch{return null}};
const write=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v));return true}catch{return false}};
const args=new URLSearchParams(location.search),appDev=args.get('dev')==='1';
const defaults={music:.64,effects:.75,mute:false,motion:matchMedia('(prefers-reduced-motion:reduce)').matches,quality:'auto',hints:true};
let prefs={...defaults,...(read(SET)||{})};
const validSave=s=>s?.version===1&&!!ROOMS[s.cp?.r]&&Array.isArray(s.cp.at)&&s.cp.at.length===2&&s.cp.at.every(Number.isFinite)&&s.cp.at[0]>=0&&s.cp.at[0]<=ROOMS[s.cp.r].w&&s.cp.at[1]>=-2&&s.cp.at[1]<16&&(s.cp.phase===0||s.cp.phase===1);
const fatal=m=>{const f=$('fatal');f.hidden=false;f.innerHTML='<div><h2>FRACTURE</h2><p></p><button id="reload" style="padding:10px 15px">Reload</button></div>';f.querySelector('p').textContent=m;$('reload').onclick=()=>location.reload()};
let renderer,compatible=false;
function useCompatibility(){
 const copy=cn.cloneNode(false);cn.replaceWith(copy);cn=copy;
 renderer=new FractureCompat(cn);compatible=true;
 $('screen').dataset.renderer='compatibility';
}
try{
  if(args.get('compat')==='1')useCompatibility();
  else {
    renderer=new FractureRenderer(cn);
    if(renderer.software&&args.get('graphics')!=='webgl')useCompatibility();
    else $('screen').dataset.renderer='webgl2';
  }
}catch(nativeError){
  try{useCompatibility()}catch(e){fatal('Neither WebGL 2 nor the 3D compatibility renderer could start in this browser. '+e.message);console.error(nativeError,e);return}
}
cn.addEventListener('webglcontextlost',ev=>{ev.preventDefault();fatal('The browser lost the graphics context. Reload to return to your last checkpoint.')});
const audio=new FractureAudio();
const updateAudio=()=>audio.settings(+prefs.music,+prefs.effects,prefs.mute);
let g,renderTick=0,menuMode=null,settingsBack='title',mapView=2,mapSimple=false,enterWall=-99,currentRoom=null,displayKeys='',artCache={},storage=true,shownGoal='',lastEcho=false;
let testMode=false,renderFrames=0,perf=[],lastRender=performance.now(),renderMs=[],prevPose=null;
const liveKeys=new Set(), heldCodes=new Set(), touchKeys=new Set(), edgeQueue=new Set();
g=new FractureGame({sound:(s,n)=>audio.sound(s,n),
 room:r=>{currentRoom=r;enterWall=g?.time||0;$('chapter').textContent='CHAPTER '+FR_ROMAN[r.theme]+' · '+FR_REGION[r.theme].toUpperCase();$('roomTitle').textContent=r.name;},
 save:s=>{storage=write(SAVE,s);updateContinue()},
 lap:()=>{currentRoom=ROOMS[0];enterWall=g.time;$('chapter').textContent='AETHERIS · TWO SKIES';$('roomTitle').textContent='The Observatory Endures';}
});
const kb={
 ArrowLeft:'left',KeyA:'left',ArrowRight:'right',KeyD:'right',Space:'jump',KeyW:'jump',ArrowUp:'jump',
 KeyQ:'shift',KeyE:'echo',ShiftLeft:'dash',ShiftRight:'dash',KeyJ:'attack',KeyF:'interact',KeyR:'anchor',KeyC:'converge'
};
function updateContinue(){const save=read(SAVE);$('contBtn').disabled=!validSave(save)}
updateContinue();
if(compatible){const tag=D.querySelector('.titleCorner .mono');tag.innerHTML='Two realities · One place<br>Compatibility graphics';}
function gesture(){try{const p=audio.start();p?.catch?.(()=>{});updateAudio()}catch{}}
function begin(useSave=false){const s=useSave?read(SAVE):null;if(useSave&&!validSave(s))return;gesture();g.start(useSave?s:null);clearKeys();hideMenu();restartTitle.hidden=true;$('hud').hidden=false;$('touch').hidden=false;}
function clearKeys(){liveKeys.clear();heldCodes.clear();touchKeys.clear();edgeQueue.clear();g.prevKeys.clear()}
function goTitle(){clearKeys();hideMenu();g.title();restartTitle.hidden=false;$('hud').hidden=true;$('touch').hidden=true;updateContinue();}
$('newBtn').onclick=()=>validSave(read(SAVE))?openMenu('new'):begin();
$('contBtn').onclick=()=>begin(true);
$('titleSettings').onclick=()=>{gesture();settingsBack='title';openMenu('settings')};
$('controlsBtn').onclick=()=>{gesture();settingsBack='title';openMenu('controls')};
$('mapBtn').onclick=()=>openMenu('map');$('pauseBtn').onclick=()=>openMenu('pause');
$('fullBtn').onclick=()=>{const req=document.fullscreenElement?document.exitFullscreen?.():$('screen').requestFullscreen?.();req?.catch?.(()=>{})};
if(!$('screen').requestFullscreen)$('fullBtn').hidden=true;
const button=(id,txt,primary=false)=>'<button id="'+id+'"'+(primary?' class="primary"':'')+'>'+txt+'</button>';
const menuShell=(lab,title,body,buttons)=>'<div class="eyebrow">'+lab+'</div><h2>'+title+'</h2>'+body+'<div class="menuButtons">'+buttons+'</div>';
function hideMenu(){menuMode=null;$('menu').hidden=true;}
function backMenu(){if(menuMode==='settings'||menuMode==='controls'){if(settingsBack==='pause')openMenu('pause');else hideMenu()}else hideMenu()}
function openMenu(m){
 clearKeys();menuMode=m;$('menu').hidden=false;
 const panel=$('panel');panel.id='panel';panel.style.width=m==='map'?'min(900px,94vw)':'';
 if(m==='new'){
   panel.innerHTML=menuShell('Meridian Archive','Begin again?','<p>A new journey replaces your previous checkpoint and discoveries.</p>',button('confirmNew','Begin journey',true)+button('back','Keep save'));
 }else if(m==='pause'){
   panel.innerHTML=menuShell('Aetheris','Journey paused','<p>'+g.room.name+' · '+(g.phase?'The Hollow':'The Verdant')+'</p>',button('back','Resume',true)+button('toMap','Map')+button('opts','Settings')+button('toKeys','Controls')+button('retry','Last checkpoint')+button('toTitle','Title'));
 }else if(m==='map'){
  panel.innerHTML=menuShell('Meridian Archive','Atlas of Aetheris','<p>Solid lines are routes you know. Broken lines are unopened leads. A second line marks a linked bypass or side chamber.</p><div id="mapMode"></div><div id="mapDiagram" role="img" aria-label="Diagram of the connected rooms in Aetheris"></div><div id="mapGrid"></div>',button('back','Return',true));
  let b=$('mapMode');for(const [i,label] of ['Verdant','Hollow','Both layers'].entries()){
   const k=D.createElement('button');k.textContent=label;k.setAttribute('aria-pressed',String(i===mapView));k.onclick=()=>{mapView=i;openMenu('map')};b.appendChild(k)
  }

  const layout=D.createElement('button');layout.className='layout';layout.textContent=mapSimple?'Diagram':'Read as list';layout.onclick=()=>{mapSimple=!mapSimple;openMenu('map')};b.appendChild(layout);
  $('mapDiagram').hidden=mapSimple;$('mapGrid').hidden=!mapSimple;
  const xy=[[58,105],[131,158],[212,101],[281,151],[352,100],[428,155],[499,98],[576,150],[648,97],[715,150],[230,67],[601,225]];
  const shortNames={0:'Observatory',1:'Root Gallery',2:'Aqueduct',3:'Valveworks',4:'Foundry',5:'Crucible',6:'Transit',7:'Split Spire',8:'Library',9:'Core',10:'Reservoir',11:'Belfry'};
  const svg=D.createElementNS('http://www.w3.org/2000/svg','svg');svg.setAttribute('viewBox','0 0 760 259');$('mapDiagram').append(svg);
  function draw(type,attr,body){let n=D.createElementNS(svg.namespaceURI,type);Object.entries(attr).forEach(([k,v])=>n.setAttribute(k,v));if(body)n.textContent=body;svg.append(n);return n}
  const seen=r=>!!((g.visited[r]||0)&(mapView===2?3:1<<mapView));
  for(const r of ROOMS){const [x,y]=xy[r.id];for(const e of r.exits){if(e.to<=r.id)continue;const [a,z]=xy[e.to];let lock=!seen(r.id)||!seen(e.to)||!g.meets(e);draw('path',{d:'M '+x+' '+y+' H '+((x+a)/2)+' V '+z+' H '+a,class:'links'+(lock?' off':'')});}}
  for(const [i,j,h,k] of [[0,3,52,'sluice'],[2,7,201,'spireRoute']]){const [x,y]=xy[i],[X,Y]=xy[j];draw('path',{d:'M '+x+' '+y+' V '+h+' H '+X+' V '+Y,class:'links loop'+(!g.links[k]?' off':'')});if(g.links[k])draw('text',{x:(x+X)/2,y:h-6,class:'readout'},k==='sluice'?'DRAINED CONDUIT':'SURVEY CABLE');}
  for(const r of ROOMS.filter(r=>r.id>=10)){
   const root=ROOMS.find(s=>s.nodes?.some(n=>n.type==='portal'&&+n.key===r.id));if(!root)continue;
   if(!seen(root.id)&&!seen(r.id)&&g.r!==r.id)continue;
   const [x,y]=xy[root.id],[a,z]=xy[r.id];draw('path',{d:'M '+x+' '+y+' L '+a+' '+z,class:'links loop'+(!seen(r.id)?' off':'')});
  }
  for(const i of [0,1,2,3,4]){const rr=ROOMS.filter(r=>r.theme===i);const main=rr.filter(r=>r.id<10),x=main.reduce((s,r)=>s+xy[r.id][0],0)/main.length;draw('text',{x,y:22,class:'epoch'},FR_ROMAN[i]+' · '+(i===0?'MERIDIAN':rr[0].chapter.toUpperCase()));}
  for(const r of ROOMS){const [x,y]=xy[r.id],live=g.r===r.id,vis=seen(r.id)||live;
   if(r.id>=10&&!vis&&!seen(r.id===10?2:7))continue;
   const sym=vis?(shortNames[r.id]||r.name):r.id===0?'Observatory':r.id>=10?'Side route':'Uncharted';
   if(live)draw('circle',{cx:x,cy:y,r:12,class:'present'});
   draw('path',{d:'M '+x+' '+(y-6)+' l 6 6 -6 6 -6 -6 Z',class:'dot'+(vis?' seen':'')+(mapView===1&&vis?' hollow':'')+(live?' live':'')});
   draw('text',{x:r.id===10?x+45:x,y:y+(r.id>=10?(r.id===10?2:21):r.id%2?24:-15),class:'label'+(!vis?' unseen':'')},sym.replace('Verdant Observatory','Observatory').replace('Sluice Valveworks','Valveworks').replace('Threshold Library','Library'));
   if(g.cp?.r===r.id)draw('text',{x,y:y+(r.id>=10?35:r.id%2?38:24),class:'readout'},'SHRINE');
  }
  let grid=$('mapGrid');for(let i=0;i<5;i++){let col=D.createElement('section');let h=D.createElement('header');h.textContent=FR_REGION[i].replace(/^The /,'');col.appendChild(h);
   for(const r of ROOMS.filter(z=>z.theme===i)){
    let c=D.createElement('div'), mask=g.visited[r.id]||0,seen=mapView===2?!!mask:!!(mask&(1<<mapView));
    c.className='cell';c.dataset.seen=+seen;c.dataset.live=+(g.r===r.id);
    c.textContent=seen||g.r===r.id?r.name:'Undiscovered';
    const e=D.createElement('em');e.textContent=(mask&1?'◇ ':'')+(mask&2?'◈ ':'')+(g.cp?.r===r.id?'· Shrine':'')+(g.r===r.id?' · Here':'');
    if(seen||g.r===r.id)c.appendChild(e);col.appendChild(c)
   }grid.appendChild(col)
  }
 }else if(m==='controls'){
   panel.innerHTML=menuShell('Meridian Archive','Controls','<p><kbd>A</kbd><kbd>D</kbd> or arrows · Move<br><kbd>Space</kbd> · Jump (hold for height; jump from walls)<br><kbd>Q</kbd> · Fracture Shift<br><kbd>F</kbd> · Interact<br><kbd>J</kbd> · Strike<br><kbd>E</kbd> · Hold Echo Sight after unlock<br><kbd>Shift</kbd> · Dash · <kbd>R</kbd> · Anchor · <kbd>C</kbd> · Convergence<br><kbd>M</kbd> · Atlas · <kbd>Esc</kbd> · Pause</p><p>Standard gamepad: stick or D-pad, A jump, X strike, Y shift, B dash, RB interact, LB Echo, LT Anchor, RT Convergence.</p>',button('back','Back',true));
 }else if(m==='settings'){
   panel.innerHTML=menuShell('Meridian Archive','Settings','<div class="settings"><label>Music<input id="music" type="range" min="0" max="1" step=".01" value="'+prefs.music+'"></label><label>Effects<input id="effects" type="range" min="0" max="1" step=".01" value="'+prefs.effects+'"></label><label>Mute<input id="mute" type="checkbox" '+(prefs.mute?'checked':'')+'></label><label>Reduced motion, flashing and shake<input id="motion" type="checkbox" '+(prefs.motion?'checked':'')+'></label><label>Journey hints<input id="hints" type="checkbox" '+(prefs.hints?'checked':'')+'></label><label>Rendering quality<select id="quality"><option value="auto">Auto</option><option value="high">High</option><option value="low">Low</option></select></label></div>',button('back','Back',true));
   $('quality').value=prefs.quality;for(const k of ['music','effects','mute','quality','motion','hints'])$(k).oninput=e=>{const n=e.target;prefs[k]=n.type==='checkbox'?n.checked:n.type==='range'?+n.value:n.value;write(SET,prefs);updateAudio()};
 }
 for(const [id,fn] of [['back',backMenu],['confirmNew',()=>begin(false)],['toMap',()=>openMenu('map')],['opts',()=>{settingsBack='pause';openMenu('settings')}],['toKeys',()=>{settingsBack='pause';openMenu('controls')}],['retry',()=>{hideMenu();g.respawn()}],['toTitle',goTitle]])if($(id))$(id).onclick=fn;
}
D.addEventListener('keydown',e=>{
 if(!e.metaKey&&!e.ctrlKey&&!e.altKey){
   if((kb[e.code]||['Escape','KeyM','Tab'].includes(e.code))&&(g.mode==='play'&&!menuMode||['Escape','KeyM'].includes(e.code)))e.preventDefault();
   if(!e.repeat)gesture();
   if(e.code==='Escape'&&!e.repeat){if(menuMode)backMenu();else if(g.mode==='play')openMenu('pause');return}
   if((e.code==='KeyM'||e.code==='Tab'&&!menuMode)&&!e.repeat&&g.mode==='play'){menuMode==='map'?hideMenu():openMenu('map');return}
   if(!menuMode&&kb[e.code]&&g.mode==='play'&&!e.repeat){const k=kb[e.code];heldCodes.add(e.code);if(!liveKeys.has(k))edgeQueue.add(k);liveKeys.add(k);}
 }
});
D.addEventListener('keyup',e=>{const k=kb[e.code];if(!k)return;heldCodes.delete(e.code);if(![...heldCodes].some(code=>kb[code]===k))liveKeys.delete(k)});
window.addEventListener('blur',()=>{clearKeys();if(g.mode==='play'&&!menuMode&&!appDev)openMenu('pause')});
D.addEventListener('visibilitychange',()=>{if(D.hidden)clearKeys()});
for(const el of D.querySelectorAll('[data-k]')){
 const k=el.dataset.k;el.onpointerdown=e=>{e.preventDefault();gesture();el.setPointerCapture(e.pointerId);touchKeys.add(k);edgeQueue.add(k)};
 el.onpointerup=el.onpointercancel=el.onlostpointercapture=()=>touchKeys.delete(k);
}
let padToggle=[false,false],padGesture=false,padConnected=false;
if(!/HeadlessChrome/i.test(navigator.userAgent)){
 window.addEventListener("gamepadconnected",()=>padConnected=true);
 window.addEventListener("gamepaddisconnected",()=>padConnected=[...(navigator.getGamepads?.()||[])].some(x=>x));
}
function padRead(){
 if(!padConnected)return new Set();
 const p=navigator.getGamepads?.()?.find(x=>x);
 if(!p){padToggle=[false,false];return new Set()}
 const a=p.axes[0]||0, bt=i=>p.buttons[i]?.pressed;
 if(!padGesture&&p.buttons.some(x=>x.pressed)){gesture();padGesture=true}
 if(bt(9)&&!padToggle[0]){if(g.mode==='play')menuMode?hideMenu():openMenu('pause');else if(!menuMode)begin(validSave(read(SAVE)))}
 if(bt(8)&&!padToggle[1]&&g.mode==='play')menuMode?hideMenu():openMenu('map');
 padToggle=[bt(9),bt(8)];
 let k=new Set();for(const [nm,cond] of [['left',a<-.31||bt(14)],['right',a>.31||bt(15)],['jump',bt(0)],['attack',bt(2)],['shift',bt(3)],['dash',bt(1)],['interact',bt(5)],['echo',bt(4)],['anchor',bt(6)],['converge',bt(7)]])if(cond)k.add(nm);
 return k;
}
const diamonds=Array.from({length:5},()=>{const e=D.createElement('i');e.className='hp';$('health').appendChild(e);return e});
const goaltext={
 1:['Cross the root gap','Hold Jump until the apex. Shift just before each landing.'],
 2:['Find the spillway','The farther ledge exists in the Hollow. Echo can show where it begins.'],
 3:['Reconnect the pressure feed','The valve is on the upper Hollow catwalk.'],
 4:['Follow the tempering line','Collect Phase Dash, then dash through the marked membrane.'],
 5:['Open the Crucible','Watch the Sentinel’s shutter. Strike its exposed Hollow side.'],
 6:['Transfer between rails','Board the Hollow tram. Anchor it near the far ledge and shift.'],
 7:['Find the Split Spire exit','Climb between the two bell rails. The new cable runs back to the canal.'],
 8:['Read both shelves','Convergence gives the missing bridge temporary weight.'],
 9:['Face the Architect','The highlighted ground is the danger line. Jump, dash or change realities.'],
 10:['Reach the seed archive','Trace the counterweight from the Hollow to the upper reservoir.'],
 11:['Cross the bell chamber','Pin the lift high before crossing to the Verdant catwalk.']
};
function goalFor(g){
 if(g.ending)return ['The Meridian endures','The Observatory remains open to both realities.'];
 if(g.r===0){
  if(g.p.x<7&&!g.shiftCount)return ['Test the instrument','Press Q to reveal the other version of this place.'];
  if(g.p.x<12&&g.phase===1)return ['Cross the first gap','Press Q before the edge. The bridge is intact in the Verdant.'];
  if(g.p.x<17&&g.phase===0)return ['Cross the first gap','Walk to the overlap, then shift to the amber rail.'];
  return ['Find the upper way out','The nearby rails alternate between worlds.'];
 }
 if(g.r===3&&g.links.sluice)return ['Pressure restored','The pump, drained bypass, and transit rail are now powered.'];
 if(g.r===4&&g.abilities.dash)return ['Cross the furnace','Jump from the raised lip. Dash late across the gap.'];
 if(g.r===6&&g.p.x>27)return ['Leave the transit platform','Use the service shrine before continuing into the Spire.'];
 if(g.r===5&&g.bosses.sentinel)return ['The shutter is open','Continue to Hollow Transit.'];
 if(g.r===9&&g.links.release)return ['Follow the lit arch','Return to the Observatory when you’re ready.'];
 if(g.r===9&&g.bosses.architect)return ['Climb to the meridian','Use the consoles above the arena to release both worlds.'];
 return goaltext[g.r]||['Explore Aetheris','Use the Atlas to revisit a connected room.'];
}
function setText(el,v){if(el&&el.textContent!==v)el.textContent=v}
function updateHud(){
 if(g.mode==='title')return;
 const p=g.p,r=g.room,gameOver=g.ending;
 D.documentElement.style.setProperty('--phase',g.phase?'var(--cool)':'var(--warm)');
 $('phaseMark').textContent=g.phase?'◈':'◇';$('phaseName').textContent=g.phase?'THE HOLLOW':'THE VERDANT';
 $('phaseRoom').textContent=r.name+(gameOver?' · Restored':'');
 diamonds.forEach((e,i)=>e.classList.toggle('on',i<p.hp));$('health').setAttribute('aria-label',p.hp+' of 5 health');
 $('arrival').classList.toggle('show',g.time-enterWall<2.55&&g.time-enterWall>.13);
 const goal=$('journeyMark'),v=goalFor(g);
 goal.hidden=!prefs.hints;
 if(shownGoal!==v.join('|')){shownGoal=v.join('|');setText(goal.querySelector('strong'),v[0]);setText(goal.querySelector('small'),v[1]);}
 const read=$('phaseReadiness'),preview=g.abilities.echo&&(liveKeys.has('echo')||touchKeys.has('echo'));
 read.hidden=!preview&&g.denied<=0;
 if(!preview&&g.denied>0){read.dataset.safe='0';setText(read,'Shift obstructed');}
 if(preview){const safe=!!g.shiftOffset();read.dataset.safe=+safe;setText(read,safe?'Echo lens · Shift clear':'Echo lens · Shift obstructed');}
 const msg=g.msg,m=$('message');m.hidden=!(msg&&msg.end>g.time);
 if(!m.hidden){setText(m.firstElementChild,msg.title);setText(m.lastElementChild,msg.text);}
 else if(g.r===1&&p.x>=7.5&&p.x<10.3&&p.y<2.45){m.hidden=false;m.firstElementChild.textContent='An unfinished crossing';m.lastElementChild.textContent='Hold Jump, move right, then press Q in the air to land on the amber shelf in the Hollow.'}
 else if(g.r===9&&g.links.release&&!g.ending){m.hidden=false;m.firstElementChild.textContent='The Meridian is open';m.lastElementChild.textContent='Follow the light to the right to return to the Observatory.'}
 let show=g.nearNode(),hint=$('hint');hint.hidden=!show||!!g.death||!!menuMode;
 if(!hint.hidden){
   const pp=renderer.project(show.x,show.y+(show.type==='finish'?3.21:2.24),0);
   hint.style.left=clamp(pp[0],85,cn.clientWidth-85)+'px';hint.style.top=clamp(pp[1],95,cn.clientHeight-100)+'px';
   if(hint.dataset.name!==show.title){hint.dataset.name=show.title||'';hint.innerHTML='<kbd>F</kbd> <span></span>';hint.lastElementChild.textContent=show.type==='checkpoint'?'Rest at shrine':show.title||'Interact';}
 }
 const keySig=Object.keys(g.abilities).sort().join()+String(gameOver)+String(storage);
 if(displayKeys!==keySig){displayKeys=keySig;
  $('strip').innerHTML='<span><kbd>A/D</kbd> Move</span><span><kbd>Space</kbd> Jump</span><span><kbd>Q</kbd> Shift</span><span><kbd>F</kbd> Use</span><span><kbd>J</kbd> Blade</span>'+(g.abilities.echo?'<span><kbd>E</kbd> Echo</span>':'')+(g.abilities.dash?'<span><kbd>Shift</kbd> Dash</span>':'')+(g.abilities.anchor?'<span><kbd>R</kbd> Anchor</span>':'')+(g.abilities.converge?'<span><kbd>C</kbd> Converge</span>':'')+(gameOver?'<span>Journey complete</span>':!storage?'<span>Saving unavailable in this browser</span>':'<span>Aetheris</span>');
  for(const el of $('touch').querySelectorAll('[data-k]'))if(AV[el.dataset.k])el.hidden=!g.abilities[el.dataset.k];
 }
 const until=g.anchor?g.anchor.end-g.time:g.con>g.time?g.con-g.time:0;
 const stat=$('status');stat.hidden=until<=0;stat.textContent=until>0?((g.anchor?'Anchor':g.pendingCon?'Convergence queued':'Convergence')+' · '+until.toFixed(1)+' s'):'';
 if(until>0)stat.style.color=until<1.15?'#fbb290':'var(--phase)';
 const boss=g.enemies.find(e=>!!BOSS[e.type]&&!e.dead&&Math.abs(e.x-p.x)<12);
 $('boss').hidden=!boss;
 if(boss){
  const vulnerable=g.bossVulnerable(boss);
  setText($('bossName'),boss.type==='sentinel'?'The Twin Sentinel':'The Fractured Architect');
  $('bossHP').style.transform='scaleX('+boss.hp/boss.maxHp+')';
  const vulnerableText=vulnerable?'Opening · Strike now':boss.wind>0?(boss.pattern?.title||'Attack loading')+' · '+(boss.swingPhase?'Hollow':'Verdant'):
    boss.type==='architect'&&boss.stage?'Use Convergence to expose the core':'Guard up';
  setText($('bossPattern'),vulnerableText);
  $('bossPattern').dataset.open=+vulnerable;
 }
 $('effect').style.boxShadow=prefs.motion?'none':g.denied>0?'inset 0 0 60px #9685c344':p.hit>.6?'inset 0 0 70px #ce6c6744':'none';
}
function animateArt(list,t,phase){
 // The paired static mesh kits are cached; rotate tagged assemblies without rebuilding them.
 if(typeof animateEnvironment==='function')return animateEnvironment(list,t,phase,g)||list;
 return list;
}
const lerp=(a,b,t)=>a+(b-a)*t;
const FR_MOTION_BLEND=['gait','stride','lean','turn','land','takeoff','skid','impact','travel','ax','launch','supportVX','supportVY'];
function frame(t, keys=liveKeys, blend=1){
 const title=g.mode==='title';const r=g.room;
 let tt=title?t:g.time;const fx=!prefs.motion;
 let cam=g.cam,wave=null,phase=g.phase,drawP={...g.p,visualKey:g.generation};
 if(!title&&prevPose?.gen===g.generation&&blend<1){
   const old=prevPose.p,p=g.p,oldC=prevPose.cam;
   // Render the avatar's inputs on the same interpolated clock as its body
   // and camera. Collision, buttons and phase decisions still use the tick.
   tt=lerp(prevPose.time,g.time,blend);
   drawP={...drawP,x:lerp(old.x,p.x,blend),y:lerp(old.y,p.y,blend),vx:lerp(old.vx,p.vx,blend),vy:lerp(old.vy,p.vy,blend),walk:lerp(old.walk,p.walk,blend)};
   if(old.motion&&p.motion){
    drawP.motion={...p.motion};
    for(const key of FR_MOTION_BLEND)if(Number.isFinite(old.motion[key])&&Number.isFinite(p.motion[key]))
     drawP.motion[key]=lerp(old.motion[key],p.motion[key],blend);
   }
   cam={...g.cam,x:lerp(oldC.x,g.cam.x,blend),y:lerp(oldC.y,g.cam.y,blend),zoom:lerp(oldC.zoom??1,g.cam.zoom??1,blend)};
 }
 let focus=[drawP.x,drawP.y+.8,0];
 if(title){
   let cyc=t%12,phaseCycle=(Math.floor(t/12)%2);
   phase=phaseCycle?1:0;
   cam={x:3.95+Math.sin(t*.166)*1.05,y:3.75+Math.sin(t*.19)*.24,zoom:.905+Math.cos(t*.14)*.027};
   focus=[9,2.85,-2];if(cyc>7.7&&cyc<9.3){const age=(cyc-7.7)/1.6;wave={x:9,y:2.3,z:-4,from:phase,age,facing:1,radius:1.4+153*age*age}}else if(cyc>=9.3)phase=1-phase;
   if(prefs.motion){cam={x:4.3,y:3.72,zoom:.93};phase=0;wave=null}
 }else{
   if(!prefs.motion&&g.shake>0)cam={...cam,x:cam.x+Math.sin(t*95)*g.shake*.24,y:cam.y+Math.cos(t*77)*g.shake*.21};
   if(g.wave){const age=clamp((g.time-g.wave.t)/.52,0,1);wave={...g.wave,age,radius:2.05+17*age+112*age*age};}
 }
 const needOther=!!wave||(!title&&keys.has('echo')&&g.abilities.echo);
 const scene=q=>{let id=r.id+':'+q;if(!artCache[id])artCache[id]=typeof buildArt==='function'?buildArt(r,q):[];
   return animateArt(artCache[id],tt,q).concat(frStage(g,q,tt,cam.x,fx,drawP));
 };
 renderer.render({active:scene(phase),other:needOther?scene(1-phase):null,phase,cam,focus,wave,echo:!wave&&!!needOther,t:tt,quality:prefs.quality,reduced:prefs.motion,theme:r.theme});
 renderFrames++;if(renderFrames%2===0)updateHud();
}
let base=performance.now(),acc=0;
function run(now){
 requestAnimationFrame(run);if(testMode){base=now;return}
 let span=(now-base)*.001;base=now;let keys=new Set([...liveKeys,...touchKeys,...padRead()]);
 if(!menuMode&&g.mode==='play'){acc+=Math.min(span,.16);let count=0;
   while(acc>=STEP&&count<9){
     const press=count===0&&edgeQueue.size?new Set([...keys,...edgeQueue]):keys;
     const p=g.p;prevPose={gen:g.generation,time:g.time,p:{x:p.x,y:p.y,vx:p.vx,vy:p.vy,walk:p.walk,motion:p.motion&&{...p.motion}},cam:{...g.cam}};
     g.step(press);if(count===0)edgeQueue.clear();count++;acc-=STEP;
   }
   if(count===9)acc=Math.min(acc,STEP);
 }else{acc=0;prevPose=null;}
 const nearby=g.enemies.find(e=>BOSS[e.type]&&!e.dead&&Math.abs(e.x-g.p.x)<12);
 const wind=g.mode==='title'?.20:nearby?.84:Math.min(.5,Math.abs(g.p.vx)/15);
 const isEcho=g.mode==='play'&&g.abilities.echo&&keys.has('echo')&&!menuMode;
 if(isEcho&&!lastEcho)g.sound('echo',.57);lastEcho=!!isEcho;
 const room=g.room;
 audio.update(g.phase,room.theme,wind,!!menuMode,{
   ambientPan:clamp((g.p.x-room.w*.5)/(room.w*.50),-1,1)*.54,
   shelter:room.theme===4?.91:room.id===3||room.id===10?.66:room.theme===1?.46:.24,
   boss:nearby?clamp(1-Math.abs(nearby.x-g.p.x)/13,.15,1):0,stage:nearby?.stage||0,
   transit:room.id===6&&g.links.sluice?(g.p.groundID==='anchor-tram'?1:.65):0,
   danger:g.p.y<-.7||nearby?.wind>0?.73:0
 });
 const start=performance.now();
 try{frame(now*.001,keys,!menuMode&&g.mode==='play'?clamp(acc/STEP,0,1):1)}catch(e){console.error(e);fatal('A rendering error interrupted the journey. Reload to return to the last checkpoint.');testMode=true;return}
 renderMs.push(performance.now()-start);perf.push(now-lastRender);lastRender=now;if(perf.length>260){perf.shift();renderMs.shift()}
}
if(appDev){
 window.__game={
  get sim(){return g},get renderer(){return renderer},get roomData(){return ROOMS},
  get audio(){return audio},get mode(){return g.mode},
  start:()=>begin(),hold:(b=true)=>{testMode=b;prevPose=null;},
  input:keys=>{liveKeys.clear();heldCodes.clear();keys.forEach(k=>liveKeys.add(k));},
  step:(n=1,draw=true)=>{testMode=true;for(let i=0;i<n;i++)g.step(liveKeys);if(draw){frame(g.time,liveKeys);updateHud()}return g.p;},
  draw:(t=g.time)=>{frame(t,liveKeys);updateHud()},
  warp:(room,phase=0,xy=null)=>{g.mode='play';g.spawn(room,xy??ROOMS[room].start,phase);restartTitle.hidden=true;$('hud').hidden=false;},
  prefs, perf,renderMs,goTitle,
 };
}
requestAnimationFrame(run);
})();
