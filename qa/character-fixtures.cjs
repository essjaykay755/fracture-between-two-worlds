const assert=require('node:assert/strict'), vm=require('node:vm'), fs=require('node:fs'),path=require('node:path');
const base=path.join(__dirname,'..','src');
const c=vm.createContext({});
vm.runInContext(['rooms','sim','actors'].map(x=>fs.readFileSync(path.join(base,x+'.js'),'utf8')).join('\n'),c);
const out=vm.runInContext(`(()=>{
 const g=new FractureGame();g.mode='play';g.spawn(0,[2.8,0],0,true);
 const X=FractureActors;let last=null,planted=0,err=0,maxY=0,minLoad=0,firstAir=null,landing=0,lateral=0,minYaw=Infinity,maxYaw=-Infinity,turnMid=0,rows=[];
 const keys=i=>i<50?['right']:i<57?['right','jump']:i<64?['right','jump','attack']:i<84?['right']:i<109?['left']:i<131?[]:i<143?['right']:i<162?['left']:[];
 for(let i=0;i<185;i++){
  g.step(new Set(keys(i)));const p={...g.p,visualKey:g.generation},F=X.pose(p,g.time), frame=JSON.stringify(F);
  const front=[],back=[];X.drawDrifter(front,p,g.time,0);X.drawDrifter(back,p,g.time,1);
  if(frame!==JSON.stringify(X.pose(p,g.time)))throw Error('double mesh passes advanced the pose');
  for (const arr of [front,back])for(const item of arr){
   if(item.length!==12||item.some((v,j)=>j!==0&&j!==7&&!Number.isFinite(v))||Math.min(...item.slice(4,7))<=0)throw Error('invalid mesh '+JSON.stringify(item));
  }
  for(let f=0;f<2;f++){
    const a=F.contacts[f].anchor,prev=last?.feet[f];
    if(a&&prev&&p.ground&&last.ground&&Math.abs(p.x-a[0])<.549&&Math.abs(last.x-prev[0])<.549){
     planted++;err=Math.max(err,Math.abs(a[0]-prev[0]-(p.motion.supportVX||0)*(g.time-last.t)));
    }
  }
  if(i%10===0)rows.push([i,p.x,p.y,F.yaw,F.load,F.air,F.contacts.map(f=>f.p[1])]);
  if(!p.ground&&p.y>.19){if(firstAir===null)firstAir=i;maxY=Math.max(maxY,p.y);}
  if(i>75&&p.ground&&F.land>.014)landing++;
  minLoad=Math.min(minLoad,F.load);lateral=Math.max(lateral,Math.abs(F.hipTwist-F.chestTwist));
  minYaw=Math.min(minYaw,F.yaw);maxYaw=Math.max(maxYaw,F.yaw);if(F.yaw>.35&&F.yaw<2.79)turnMid++;
  last={x:p.x,t:g.time,feet:F.contacts.map(f=>f.anchor?.slice()),ground:p.ground};
 }
 g.links.sluice=true;g.links.sluice_t=g.time-1.05;g.spawn(6,[20.5,1.1],1,true);
 let tram=0,drift=0,cur=null;
 for(let i=0;i<64;i++){
  g.step(new Set());const p={...g.p,visualKey:g.generation},P=X.pose(p,g.time);
  if(i>30&&p.groundID==='anchor-tram'&&Math.abs(p.groundVX)>.20&&P.contacts.every(x=>x.anchor)){
   if(P.r>.010||p.motion.mode!=='idle')throw Error('coasting rider played a run pose');
   if(cur){tram++;drift=Math.max(drift,Math.abs(P.contacts[0].anchor[0]-cur-(p.groundVX||0)*STEP));}
   cur=P.contacts[0].anchor[0];
  }else cur=null;
 }
 return {planted,err,maxY,firstAir,landing,minLoad,lateral,minYaw,maxYaw,turnMid,tram,drift,rows};
})()`,c);
assert.ok(out.planted>=70);assert.ok(out.err<.025,'foot anchor slips');assert.ok(out.maxY>.85);assert.ok(out.landing>=3);assert.ok(out.minLoad<-.075);assert.ok(out.lateral>.18);assert.ok(out.turnMid>=5);assert.ok(out.maxYaw>2.80);assert.ok(out.tram>=9);assert.ok(out.drift<1e-8,'tram pose drifted relative the deck');
console.log(JSON.stringify({...out,test:'render-only controls, contact, terrain landing, yaw and phase-pass invariants'},null,2));
