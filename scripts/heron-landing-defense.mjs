// Controlled counterfactual: same paid lower landing mill, snapshot, release tick,
// enemies and hero position. Change only the squad's order before the raid.
import assert from 'node:assert/strict';import {CASTLE_FLAGSHIP_ID,enableLocalCastleTrial,levelById} from '../src/config.js';import{Game}from'../src/game.js';import{TerrainField}from'../src/terrain.js';
enableLocalCastleTrial();const l=levelById(CASTLE_FLAGSHIP_ID),map=new TerrainField(l.seed,l.theme,{size:l.size,nests:l.nests}),s=map.sites.findIndex(s=>s.referenceId==='defended-river-fortress'),prep=new Game(map,'normal','scott',null,l.id,'campaign');prep.foundCity(s);const f=prep.plots.find(p=>p.ferryMill),hero=prep.heroes[0];function drive(g,h,x,z){g.exec({t:'horder',k:'move',p:0,x,z});let n=0;while(Math.hypot(x-h.x,z-h.z)>1.2&&n++<2000)g.update(1/30);return n;}
prep.setStance('defend');prep.exec({t:'horder',k:'move',p:0,x:f.cx,z:f.cz});let n=0;while(prep.buildTargetFor(hero)?.plot!==f&&n++<2000)prep.update(1/30);prep.exec({t:'raise',p:0,id:prep.buildTargetFor(prep.heroes[0])?.plot.id});while(!f.tier&&n++<2400)prep.update(1/30);assert.equal(f.tier,1);
drive(prep,hero,220.8,143.45);const snap=prep.snapshot(),steps=720,raid=Array.from({length:7},(_,i)=>[238.1+Math.floor(i/3)*.6,153.7+(i%3)*.64]);
function run(forward){
 const g=new Game(map,'normal','scott',structuredClone(snap),l.id,'campaign');const farm=g.buildings.find(b=>b.plotId===f.id);
 const pt=forward?[232.1,154.3]:[220.8,143.45];g.exec({t:'rally',p:0,x:pt[0],z:pt[1]});for(let i=0;i<steps;i++)g.update(1/30);
 const squads=g.units.filter(u=>!u.hero&&!u.dead),onwatch=squads.filter(u=>Math.hypot(u.x-f.cx,u.z-f.cz)<7).length;
 const enemies=raid.map(([x,z])=>g._spawnZombie('walker',x,z,true,true));let dmg=0,shots=0;const start=farm.hp,releaseStep=g.steps,initialDefenders=squads.map(u=>[+u.x.toFixed(1),+u.z.toFixed(1)]);for(let i=0;i<1500;i++){
 const before=farm.hp;g.events=[];g.update(1/30);dmg+=Math.max(0,before-farm.hp);shots+=g.events.filter(e=>e.type==='shot'&&squads.some(u=>u.id===e.fromId)).length;
 }
 return {order:forward?'hold the lower landing mill':'hold inside the keep',start,releaseStep,onwatch,initialDefenders,incomeActive:farm.alive,remainingHP:farm.hp,farmDamage:dmg,squadShots:shots,raidKilled:enemies.filter(z=>z.dead||z.hp<=0).length,keepHP:g.hq.hp};
}
const guarded=run(true),ungarded=run(false);console.log(JSON.stringify({probe:'Controlled local raid, not a claim about source spawns',deadlineSeconds:50,raiders:raid.length,guarded,unguarded:ungarded},null,2));assert.equal(guarded.releaseStep,ungarded.releaseStep);assert.equal(guarded.start,ungarded.start);assert.ok(guarded.onwatch>ungarded.onwatch);assert.ok(guarded.remainingHP>ungarded.remainingHP);assert.ok(guarded.incomeActive);
