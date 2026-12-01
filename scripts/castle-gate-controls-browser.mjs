import assert from 'node:assert/strict';import {mkdirSync,writeFileSync} from 'node:fs';
import {chromium} from 'playwright';import {startReviewServer} from './playability-static-server.mjs';
const out=process.env.QA_OUTPUT||'/tmp/iron-rain-gates';mkdirSync(out,{recursive:true});
const server=await startReviewServer(),browser=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
try{for(const [tag,width,height] of [['laptop',1280,800],['phone',390,844]]){
 const p=await browser.newPage({viewport:{width,height},hasTouch:tag==='phone'}),errors=[];p.setDefaultTimeout(120000);p.on('pageerror',e=>errors.push(e.message));
 await p.addInitScript(()=>window.__castleThreeSeatPreview=true);await p.goto(server.url);await p.waitForFunction(()=>window.__app?.ui);
 await p.evaluate(async()=>{const a=__app;await a.startGame('normal',null,{heroes:['scott','danny','john','alexander'],myPlayer:1,role:'guest',level:1000003,mode:'battle-or-ally',match:{seed:999}});
 const g=a.game;g.zombies=[];['P13','played-SW','P01','P14'].forEach((id,i)=>{const s=g.map.sites.find(v=>v.referenceId===id);Object.assign(g.heroes[i],{x:s.x,z:s.z+3});});
 a.paused=true;a.missionIntro=null;a.mpRole=null;a.netMode=false;a.ui.setWaiting(false);a.ui.closeGameChat();a.ui.hideMissionIntro();a.ui.hideCoach();
 const {tickOccupation}=await import('/src/castle-occupation.js');tickOccupation(g,15);
 const q=g.plots.find(p=>p.name==='Pearl arch'&&p.ownerSeat===1);if(!q)throw Error('No Pearl arch');
 for(const w of g.plots.filter(p=>p.ownerSeat===1&&p.name?.startsWith('Pearl ')&&p.kind==='wall'))g._construct(w,true);
 a._handleEvents?.();a.ui.update(g,1);a.camYaw=-.26;a.focus.set(q.cx,0,q.cz);a.camDist=a._camDistTarget=27;a._recenter=false;a._cameraPinned=false;
 window.__gateId=q.id;
 });
 const frame=async()=>{const f=await p.evaluate(()=>__app.renderer.info.render.frame);await p.waitForFunction(f=>__app.renderer.info.render.frame>f+1,f);};await frame();const states=[];
 for(const expected of [false,true,false]){
   const state=await p.evaluate(()=>{const a=__app,g=a.game,q=g.plots.find(w=>w.id===__gateId),b=g.buildings.find(b=>b.plotId===q.id),r=a.buildingMeshes.get(b.id),v=r.mesh.position.clone();v.y+=1.25;v.project(a.camera);const cv=a.renderer.domElement.getBoundingClientRect(),x=cv.left+(v.x+1)*cv.width/2,y=cv.top+(1-v.y)*cv.height/2;return {open:q.gateOpen,occupied:g.occ[b.z*g.map.size+b.x]!==0,x,y,hit:document.elementFromPoint(x,y)?.tagName};});
   console.log(tag,state);assert.equal(state.open,expected);assert.equal(state.occupied,!expected);states.push(state);
   await p.screenshot({path:out+'/'+tag+'-'+states.length+(expected?'-open':'-shut')+'.jpg',quality:85});
   if(states.length<3){assert.equal(state.hit,'CANVAS');if(tag==='phone')await p.touchscreen.tap(state.x,state.y);else await p.mouse.click(state.x,state.y);await frame();}
 }assert.deepEqual(errors,[]);writeFileSync(out+'/'+tag+'.json',JSON.stringify(states,null,2));await p.close();
}}finally{await browser.close();await server.close();}
