import test from 'node:test';
import assert from 'node:assert/strict';
import {Game} from '../src/game.js';
import {TerrainField} from '../src/terrain.js';
import {levelById,SIEGE,SIM_DT} from '../src/config.js';
import {placeCrewAtWork} from '../src/builders.js';
function fresh(heroes='scott'){const l=levelById(5),m=new TerrainField(l.seed,l.theme,{size:l.size,nests:l.nests});const g=new Game(m,'normal',heroes,null,5);g.foundCity(0,0);g.gold=10000;return g;}
function finish(g,plot){if(plot.work?.manualCrew)placeCrewAtWork(g,g.builders,plot);const steps=Math.ceil((plot.work?.time||0)/SIM_DT)+2;for(let i=0;i<steps;i++)g._updatePlots(SIM_DT);}
test('one repair order heals when the timer ends and does not buy the upgrade',()=>{
 const g=fresh(),p=g.plots.find(p=>p.kind==='farm');g._construct(p,true);
 const b=g.buildings.find(b=>b.plotId===p.id);b.hp-=35;
 const h=g.heroes[0];h.x=p.cx;h.z=p.cz;
 assert.equal(g.plotAction(p).mode,'repair');assert.ok(g.nextTier(p));
 const tier=p.tier,gold=g.gold,hurt=b.hp;
 g.exec({t:'raise',p:0,id:p.id});
 assert.equal(p.work.mode,'repair');assert.equal(b.hp,hurt,'repair waits for the timer');
 finish(g,p);
 assert.equal(b.hp,b.maxHp);assert.equal(p.tier,tier);assert.equal(p.work,null);
 assert.ok(gold-g.gold<=Math.ceil(35/SIEGE.repairHpPerGold)+1e-6);
 assert.equal(g.plotAction(p).mode,'build');
 const restored=new Game(new TerrainField(g.map.seed,levelById(5).theme,{size:g.map.size,nests:levelById(5).nests}),'normal','scott',g.snapshot(),5);
 assert.equal(restored.plots.find(q=>q.id===p.id).tier,tier);
 g.exec({t:'raise',p:0,id:p.id});
 assert.equal(p.tier,tier,'the upgrade waits for its own timer');
 finish(g,p);
 assert.equal(p.tier,tier+1,'a new order upgrades exactly once');
});
test('wall repair distributes all purchased HP; breaches rebuild before upgrades',()=>{
 const g=fresh(),p=g.plots.find(p=>p.kind==='wall'&&p.tiles.length>5);g._construct(p,true);
 const bs=g.buildings.filter(b=>b.plotId===p.id);bs[0].hp-=1;bs[1].hp-=100;
 const before=g.plotHpState(p).hp;g._repairPlot(p,50);
 assert.ok(Math.abs(g.plotHpState(p).hp-before-50)<1e-6,'repair must not waste HP on nearly-full segments');
 g._damageBuilding(bs[2],bs[2].maxHp+1);g.buildings=g.buildings.filter(b=>b.alive);
 assert.equal(g.plotAction(p).mode,'rebuild');
 g._rebuildPlot(p);assert.equal(g.plotHpState(p).missing,0);assert.equal(g.plotAction(p).mode,'repair');
});

test('a finished repair does not spend the next upgrade until a new order',()=>{
 const g=fresh(['scott','alexander']),p=g.plots.find(p=>p.kind==='tower');
 g._construct(p,true);g._construct(p,true);
 const b=g.buildings.find(b=>b.plotId===p.id);b.hp-=40;
 for (const hero of g.heroes) { hero.x = p.cx; hero.z = p.cz; }
 g.exec({t:'raise',p:0,id:p.id});
 assert.equal(p.work.mode,'repair');
 finish(g,p);
 assert.equal(g.plotAction(p).mode,'branch');
 assert.equal(p.tier,2);
 const gold=g.gold;
 g._updatePlots(1);
 assert.equal(g.gold,gold);assert.equal(p.tier,2,'repair completion must not buy the specialization');
 g.exec({t:'raise',p:1,id:p.id,b:'ballista'});
 assert.equal(p.branch,null,'the doctrine is committed when the timer ends');
 assert.equal(p.work.branch,'ballista');
 finish(g,p);
 assert.equal(p.tier,3);assert.equal(p.branch,'ballista');
});
