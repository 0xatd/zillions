import assert from 'node:assert/strict';import {CASTLE_FLAGSHIP_ID,enableLocalCastleTrial,levelById} from '../src/config.js';import {TerrainField} from '../src/terrain.js';import {Game} from '../src/game.js';
enableLocalCastleTrial();const l=levelById(CASTLE_FLAGSHIP_ID),m=new TerrainField(l.seed,l.theme,{size:l.size,nests:l.nests}),game=new Game(m,'normal','alexander',null,l.id,'campaign'),i=m.sites.findIndex(s=>s.referenceId==='played-south');game.foundCity(i);
const target=game.plots.find(p=>p.kind==='mill'&&p.x===273);
 const buy=(id=>{const g=game,h=g.heroes[0],p=g.plots.find(v=>v.id===id),before=g.stats.spent;
 g.exec({t:'horder',k:'move',x:p.cx,z:p.cz,p:0});
 let t=0;while(g.buildTargetFor(h)?.plot!==p&&t++<1200)g.update(1/30);if(t>1200)throw Error('quarry apron unreachable');
 g.exec({t:'hhalt',k:'stop',p:0});g.exec({t:'raise',p:0,id:g.buildTargetFor(g.heroes[0])?.plot.id});let n=0;while(!p.tier&&n++<500)g.update(1/30);
 return {tier:p.tier,paid:g.stats.spent-before,steps:t,buildTicks:n,at:[h.x,h.z],cost:g.tierDef(p,1).cost,income:g.tierDef(p,1).income};
 });const purchase=buy(target.id);assert.ok(Math.abs(purchase.paid-20)<1e-6);assert.equal(purchase.tier,1);

game.heroes[0].order=null;const save=game.snapshot();
function play(addWatch){const g=new Game(m,'normal','alexander',save,l.id,'campaign'),h=g.heroes[0],p=g.plots.find(p=>p.name==='Mill Watch'),mill=g.buildings.find(b=>b.plotId===target.id);let cost=0;
if(addWatch){g.exec({t:'horder',k:'move',x:p.cx,z:p.cz,p:0});for(let t=0;t<1200&&g.buildTargetFor(h)?.plot!==p;t++)g.update(1/30);const before=g.stats.spent;g.exec({t:'hhalt',k:'stop',p:0});g.exec({t:'raise',p:0,id:g.buildTargetFor(g.heroes[0])?.plot.id});for(let t=0;t<600&&!p.tier;t++)g.update(1/30);cost=g.stats.spent-before;assert.equal(p.tier,1);}
g.exec({t:'horder',k:'move',x:284.5,z:368.1,p:0});for(let t=0;t<2000&&g.time<save.time+30;t++)g.update(1/30);
g.setStance('defend');const hp=mill.hp,gun=g.buildings.find(b=>b.plotId===p.id),wave=[];for(let n=0;n<6;n++)wave.push(g._spawnZombie('walker',273.08+(n%2)*.13,350.15+Math.floor(n/2)*.25,true,true));
let shots=0;for(let t=0;t<1200;t++){g.events=[];g.update(1/30);shots+=g.events.filter(e=>e.type==='shot'&&gun&&e.buildingId===gun.id).length;if(wave.every(w=>w.dead))break;}
return {purchase:cost,initial:hp,remaining:Math.max(0,mill.hp),kills:wave.filter(w=>w.dead).length,outpostShots:shots};}
const unguarded=play(false),guarded=play(true);console.log(JSON.stringify({mill:[target.cx,target.cz],millPurchase:purchase,unguarded,guarded},null,2));assert.ok(guarded.outpostShots>0&&guarded.remaining>unguarded.remaining);
