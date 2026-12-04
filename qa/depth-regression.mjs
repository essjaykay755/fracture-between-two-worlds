/* Real Chromium / WebGL regression. Run after python build.py:
   CHROMIUM=/path/to/chrome-headless-shell PLAYWRIGHT_PATH=/path/to/playwright node qa/depth-regression.mjs
   An alternate HTML path may be passed to test a before/after build. */
import {createRequire} from 'node:module';
import {resolve,dirname} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
const require=createRequire(import.meta.url),{chromium}=require(process.env.PLAYWRIGHT_PATH||'playwright');
const root=resolve(dirname(fileURLToPath(import.meta.url)),'..');
const url=pathToFileURL(process.argv[2]||root+'/index.html').href+'?dev=1&graphics=webgl';
const before=process.argv.includes('--baseline'), errors=[];
const browser=await chromium.launch({executablePath:process.env.CHROMIUM,headless:true,ignoreDefaultArgs:true,args:['--remote-debugging-pipe','--headless','--no-sandbox','--disable-crash-reporter','--disable-breakpad','--enable-webgl','--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader','--disable-dev-shm-usage','--no-first-run']});
try{
 const page=await browser.newPage({viewport:{width:900,height:506},deviceScaleFactor:1});
 page.on('pageerror',e=>errors.push(e.message));
 await page.goto(url);await page.waitForFunction(()=>window.__game?.renderer?.g,undefined,{timeout:20000});
 const witness=await page.evaluate(()=>{
  __game.hold();
  const r=__game.renderer, gl=r.g, fake={room:{id:0,w:14,theme:0,nodes:[],exits:[],plats:[]},
   p:{ground:false,x:-10000,y:0,dash:0},mode:'title',time:3,platformPositions:()=>[{x:1.4,y:1.2,w:2.2,h:.46,mask:3}],
   hazards:()=>[],enemies:[],links:{},fronts:[],fx:[]};
  const stage=frStage(fake,0,3,2.5,false);
  const top=stage.filter(q=>q[0]==='bevel'&&q[2]+q[5]*.5>1.19).slice(0,5).map(q=>[q[7],q[2]+q[5]*.5]);
  function px(x,y,z){
   const [a,b]=r.project(x,y,z),arr=new Uint8Array(4);
   const sx=Math.floor(a*gl.drawingBufferWidth/r.canvas.clientWidth);
   const sy=gl.drawingBufferHeight-1-Math.floor(b*gl.drawingBufferHeight/r.canvas.clientHeight);
   gl.readPixels(sx,sy,1,1,gl.RGBA,gl.UNSIGNED_BYTE,arr);
   return [...arr].slice(0,3);
  }
  const observed=[];
  for(const quality of ['low','high']){
   const rows=[];
   for(let i=0;i<8;i++){
    const cam={x:2.1+i*.037,y:2.52+Math.sin(i*.71)*.022,pitch:-.34+Math.cos(i*.61)*.028};
    r.render({active:stage,phase:0,cam,focus:[2.3,1.2,-.45],t:3,quality,theme:4});
    rows.push([1.64,1.79,1.94,2.08,2.17,2.74,2.94,3.12,3.35].map(x=>px(x,1.2,-.49)));
   }
   const flicker=rows[0].map((_,i)=>Math.max(...rows.map(p=>p[i][0]))-Math.min(...rows.map(p=>p[i][0])));
   observed.push({quality,flicker,maxRedSwing:Math.max(...flicker)});
  }
  // Put the old green plane intentionally closer to the camera than new red:
  // the new color still wins inside the seam; outside remains old.
  const active=[['box',0,0,0,21,8,.06,'#dc1b20',0,3]],other=[['box',0,0,.08,21,8,.06,'#18d146',0,3]];
  r.render({active,other,phase:1,cam:{x:0,y:0},focus:[0,0,0],wave:{x:0,y:0,z:0,radius:3.5,age:.2,from:0},t:4,quality:'low',theme:4});
  const seam=[px(0,0,0),px(-6,0,.08)];
  return {top,observed,seam,glError:gl.getError()};
 });
 console.log(JSON.stringify(witness,null,2));
 if(errors.length||witness.glError)throw Error('WebGL/page regression: '+JSON.stringify({errors,witness}));
 if(!before&&witness.top.length!==2)throw Error('The two tread pieces must be the sole owners of y=1.2.');
 if(!before&&witness.observed.some(o=>o.maxRedSwing>21))throw Error('Unexpected change at a world-locked tread sample below camera jitter.');
 const [inn,out]=witness.seam;
 if(!(inn[0]>inn[1]*2&&out[1]>out[0]*2))throw Error('Depth range change broke two-reality clipping.');
}finally{await browser.close()}
