/* A source-level geometry regression, separate from the native readback test.
   Counts differently colored, co-oriented, overlapping coplanar FRONT faces
   of axis-aligned boxes/bevels in each room/phase. Not a general mesh audit. */
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const folder=process.argv[2]||path.resolve(__dirname,'..');
const baseline=process.argv.includes('--baseline');
global.window=global;global.localStorage={getItem(){return null},setItem(){}};
for(const s of ['rooms','art','actors','sim','stage'])vm.runInThisContext(fs.readFileSync(folder+'/src/'+s+'.js','utf8'));
function audit(A){
 const M=new Map();let count=0;
 for(const q of A){
  if(!['box','bevel'].includes(q[0])||q[8]||q[10]||q[11])continue;
  for(let ax=0;ax<3;ax++){
   const j=(ax+1)%3,k=(ax+2)%3,plane=q[ax+1]+q[ax+4]/2,key=ax+','+Math.round(plane*1e5);
   const t=q[0]==='box'?.5:.39,u=q[j+1],v=q[k+1],h=q[j+4]*t,w=q[k+4]*t;
   const q1={a:u-h,b:u+h,c:v-w,d:v+w,col:q[7],m:q[9]},prev=M.get(key)||[];
   for(const q2 of prev){
    if(q1.col===q2.col&&q1.m===q2.m)continue;
    const x=Math.min(q1.b,q2.b)-Math.max(q1.a,q2.a),y=Math.min(q1.d,q2.d)-Math.max(q1.c,q2.c);
    if(x>.0001&&y>.0001)count++;
   }
   prev.push(q1);M.set(key,prev);
  }
 }return count;
}
const G=new FractureGame(), witnessed=[];
for(const R of ROOMS)for(let phase=0;phase<2;phase++){
 G.spawn(R.id,R.start,phase,true);G.mode='play';
 const A=buildArt(R,phase), S=[], before=JSON.stringify(G.platformPositions(phase));
 for(const x of [Math.min(14,R.w/2),R.w*.5,Math.max(R.w-14,R.w/2)])S.push(...frStage(G,phase,0,x));
 assert.equal(JSON.stringify(G.platformPositions(phase)),before,'Depth presentation must not mutate colliders');
 const n=audit(A.concat([...new Map(S.map(q=>[JSON.stringify(q),q])).values()]));witnessed.push({room:R.id,phase,pairs:n});
}
const total=witnessed.reduce((m,q)=>m+q.pairs,0);
console.log(JSON.stringify({samples:witnessed.length,total,witnessed},null,2));
if(!baseline)assert.equal(total,0,'Two differently shaded front faces still own the same plane and area');
