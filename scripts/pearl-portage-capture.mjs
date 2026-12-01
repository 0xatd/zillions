import {chromium} from 'playwright';
import {startReviewServer} from './playability-static-server.mjs';
import {portageRoutes} from '../src/castle-pearl-portage.js';
import {mkdirSync,writeFileSync,readFileSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
const out=process.env.QA_OUTPUT||'/tmp/pearl-portage',srv=await startReviewServer();
const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
try{for(const [name,line] of Object.entries(portageRoutes)){
 const p=await b.newPage({viewport:{width:960,height:600}});p.setDefaultTimeout(150000);
 await p.addInitScript(()=>window.__castleThreeSeatPreview=true);await p.goto(srv.url);await p.waitForFunction(()=>window.__app?.ui);
 await p.evaluate(s=>__app.startGame('normal',null,null,s),JSON.parse(readFileSync(out+'/'+name+'-start.json')));
 await p.waitForFunction(()=>__app.game?.phase!=='found'&&!__app._loadingZoom);
 await p.evaluate(()=>{const a=__app;a.paused=true;a.missionIntro=null;a.ui.hideMissionIntro();a.ui.hideCoach();a._cameraPinned=true;a.camYaw=-.25;a.camDist=a._camDistTarget=33;a.renderer.setAnimationLoop(null);});
 const frames=out+'/'+name+'-frames';mkdirSync(frames,{recursive:true});
 for(let i=0;i<130;i++){
  const {data,done,count}=await p.evaluate(([line,i])=>{const a=__app,g=a.game,h=g.heroes[0];let j=window.__routeIdx??1;
   for(let k=0;k<5;k++){if(j<line.length){let [x,z]=line[j];if(Math.hypot(h.x-x,h.z-z)<.6){j++;if(j<line.length)[x,z]=line[j];}
     if(j<line.length)g.exec({t:'horder',p:0,k:'move',x,z});}else window.__arriveTicks=(window.__arriveTicks||0)+1;
     g.update(1/30);}
   window.__routeIdx=j;a.focus.set(h.x+1,0,h.z+1.8);a._recenter=false;a.frame();
   return {data:a.renderer.domElement.toDataURL('image/jpeg',.88).split(',')[1],done:window.__arriveTicks>=85,count:g.units.filter(u=>!u.hero&&!u.dead&&Math.hypot(u.x-106.5,u.z-235.5)<7).length};},[line,i]);
  writeFileSync(frames+'/'+String(i).padStart(4,'0')+'.jpg',Buffer.from(data,'base64'));if(done){if(count<2)throw Error('Squad did not arrive');break;}if(i===129)throw Error('Route did not finish');}
 const r=spawnSync('ffmpeg',['-loglevel','error','-y','-framerate','6','-i',frames+'/%04d.jpg','-vf','scale=960:600','-c:v','libx264','-pix_fmt','yuv420p','-movflags','+faststart',out+'/'+name+'.mp4'],{encoding:'utf8'});if(r.status!==0)throw Error(r.stderr);console.log(name,'clip complete');await p.close();}
}finally{await b.close();await srv.close();}
