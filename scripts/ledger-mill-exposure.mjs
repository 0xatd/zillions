import {enableLocalCastleTrial,CASTLE_FLAGSHIP_ID,levelById} from '../src/config.js';import {Game} from '../src/game.js';import {TerrainField} from '../src/terrain.js';import assert from 'node:assert/strict';import {writeFileSync} from 'node:fs';
enableLocalCastleTrial();const l=levelById(CASTLE_FLAGSHIP_ID),results=[];
for(const guard of [false,true]){
 const m=new TerrainField(l.seed,l.theme,{size:l.size,nests:l.nests}),g=new Game(m,'normal','scott',null,l.id,'campaign');g.foundCity(m.sites.findIndex(s=>s.referenceId==='P11'));
 const h=g.heroes[0],p=g.plots.find(p=>p.kind==='mill'&&p.x===190),target=[191.5,191.5],gold=g.stats.spent;
 g.exec({t:'horder',p:0,k:'move',x:target[0],z:target[1]});let steps=0;
 while(steps++<1500&&g.buildTargetFor(h)?.plot.id!==p.id)g.update(1/30);
 assert.equal(g.buildTargetFor(h)?.plot.id,p.id);g.exec({t:'hhalt',p:0,k:'stop'});
 g.exec({t:'raise',p:0,id:g.buildTargetFor(g.heroes[0])?.plot.id});for(let i=0;i<360&&!p.tier;i++)g.update(1/30);assert.equal(p.tier,1);
 if(guard)writeFileSync(process.env.QA_OUTPUT+'/first-mill-save.json',JSON.stringify(g.snapshot()));
 const bill=g.stats.spent-gold,elapsed=g.time,mill=g.buildings.find(b=>b.plotId===p.id);
 const ward=g.plots.filter(p=>guard?p.name?.startsWith('West pulp'):p.name?.startsWith('Archive dispatch')).slice(2,5);
 for(const part of ward){h.x=part.cx+(guard?1:-1);h.z=part.cz;g.exec({t:'restoreRuin',id:part.id,p:0});assert.ok(part.tier);}
 h.x=g.hq.cx;h.z=g.hq.cz+3;g.setStance('defend');for(let i=0;i<700;i++)g.update(1/30);
 const onWall=g.units.filter(u=>u.deck?.climb===1).map(u=>u.id),foes=[];
 let shots=0,first=null,damageAt=null;const hp=mill.hp;let shotsWhileUp=0;
 for(let t=0;t<35*30;t++){
 if(t%15===0&&foes.length<6){const x=182.2,z=190.35+(foes.length%2)*.30;assert.ok(m.isWalkable(x|0,z|0));foes.push(g._spawnZombie('walker',x,z,true,true));}
 g.events=[];g.update(1/30);
 for(const e of g.events)if(e.type==='shot'&&onWall.includes(e.fromId)&&e.fy>2){shots++;if(mill.hp>0)shotsWhileUp++;first??=t/30;}
 if(mill.hp<hp)damageAt??=t/30;
 }
 writeFileSync(process.env.QA_OUTPUT+'/mill-'+(guard?'guarded':'exposed')+'.json',JSON.stringify(g.snapshot()));
 results.push({guard,travel:steps/30,millPayment:bill,millTier:p.tier,simTimeAfterPurchase:elapsed,totalSpent:g.stats.spent,defenderCount:onWall.length,shots,shotsWhileUp,first,firstMillDamage:damageAt,millHP:[hp,mill.hp],kills:foes.filter(z=>z.dead).length,keepHP:g.hq.hp});
}
assert.equal(results[0].totalSpent,results[1].totalSpent);console.log(JSON.stringify(results,null,2));
writeFileSync(process.env.QA_OUTPUT+'/mill-exposure.json',JSON.stringify({fixture:'Six walkers inserted on western paper road over 2.5 s; 35-second contact. Both layouts buy west paper mill and three shutter sections; only their position changes.',results},null,2));
