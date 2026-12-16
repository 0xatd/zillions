// CHROME_PATH=/usr/bin/chromium node scripts/conquest-tracking-browser.mjs
// Aim at the body as Q goes down. Hold the cursor still across four or seven
// frames of movement, then send a mouse click at the original point.
import {chromium} from 'playwright';
import {startReviewServer} from './playability-static-server.mjs';
import assert from 'node:assert/strict';
const s=await startReviewServer(),errors=[];
const b=await chromium.launch({executablePath:process.env.CHROME_PATH,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const p=await b.newPage({viewport:{width:1440,height:840},reducedMotion:'reduce'});
p.setDefaultTimeout(90000);
p.on('pageerror',e=>errors.push(e.message));
try{
 await p.goto(s.url+'/?play=battles&quality=low&assetBase=',{waitUntil:'domcontentloaded'});
 await p.selectOption('#a-hero','sven');await p.click('#a-conquest');
 await p.waitForFunction(()=>__app.game?.conquest&&!__app._startLock&&!__app._loadingZoom&&!__app._preparingBattlefield);
 await p.evaluate(()=>{
   const a=__app,g=a.game,h=g.hero,f=g.heroes[2];
   a.renderer.setAnimationLoop(null);a.setFeel({...a.feel(),lockMouse:false,edgePan:false});
   g.units=g.heroes.slice();g.zombies=[];
   const camera=(n,d,dx,mode)=>{
     const x0=h.x,fx=f.x,start=a.focus.x;
     for(let i=1;i<=n;i++){
       h.x=x0+i*d/30;f.x=fx+i*dx/30;
       if(mode==='free')a._cameraPinned=false;
       a._updateCamera(1/30);
       a.camera.updateMatrixWorld(true);
     }
     return a.focus.x-start;
   };
   const point=()=>{
      const pos=a._projectSelectionPoint(f.x,f.z,1.3,a.canvas.getBoundingClientRect());
      return [Math.round(pos.x),Math.round(pos.y)];
   };
   window.stage=([mode,zoom,speed])=>{
     a._cancelAim();a._controlHero();a._cameraLock=mode==='lock';a._cameraPinned=true;a._recenter=false;a._keepPeek=null;
     a.camDist=a._camDistTarget=zoom;
     g.exec({t:'hhalt',p:0,k:'stop'});g.exec({t:'hhalt',p:2,k:'stop'});
     h.abilCd=0;h.spells.effects=[];h.spells.mana=h.def.mana;
     Object.assign(h,{x:34,z:40.5});Object.assign(f,{x:39,z:40.5});
     a.focus.set(34-speed*.13,0,40.5);camera(1,speed,0,mode);
     return point();
   };
   window.slew=([mode,,speed,rival,n])=>({camera:camera(n,speed,rival,mode),aim:point(),pending:a.pendingAbility});
 });
 const output=[];
 for(const mode of ['follow','lock','free']){
   for(const zoom of [32,47]){
     for(const rival of [0,-3,2]){
       for(const n of [4,7]){
         const input=[mode,zoom,4.6,rival,n];
         const xy=await p.evaluate(args=>stage(args),input);
         await p.keyboard.press('q');
         const result=await p.evaluate(args=>slew(args),input);
         await p.mouse.click(...xy);
         const accepted=await p.evaluate(()=>__app.myHero().abilCd>0);
         output.push({mode,zoom,rival,n,xy,accepted,...result});
       }
     }
   }
 }
 for(const mode of ['follow','free','lock']){
   const group=output.filter(r=>r.mode===mode);
   for(const r of group){
     assert.equal(r.pending,0,JSON.stringify(r));
     if(mode==='lock'){
       assert.ok(r.camera>.5,'explicit lock still tracks the hero as they aim');
     }else{
       assert.ok(Math.abs(r.camera)<.01,'hold camera during short casts');
       // After a quarter second a fast pursuer can legitimately run
       // out from under a stationary cursor. Do not magnetize the aim.
       if(r.rival===-3 && r.n===7)continue;
       assert.ok(r.accepted,JSON.stringify(r));
     }
   }
   console.log(mode,group.filter(r=>r.accepted).length,'of',group.length,'casts');
 }
 assert.deepEqual(errors,[]);
}finally{
 await b.close();
 await s.close();
}
