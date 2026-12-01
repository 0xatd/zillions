import assert from 'node:assert/strict';import {CASTLE_FLAGSHIP_ID,enableLocalCastleTrial,levelById} from '../src/config.js';import {TerrainField} from '../src/terrain.js';import {Game} from '../src/game.js';
enableLocalCastleTrial();const l=levelById(CASTLE_FLAGSHIP_ID),m=new TerrainField(l.seed,l.theme,{size:l.size,nests:l.nests}),game=new Game(m,'normal','alexander',null,l.id,'campaign'),i=m.sites.findIndex(s=>s.referenceId==='P12');game.foundCity(i);
const target=game.plots.find(p=>p.kind==='mill'&&p.cx>150);
 const purchase=(id=>{const g=game,h=g.heroes[0],p=g.plots.find(v=>v.id===id),before=g.stats.spent;
 g.exec({t:'horder',k:'move',x:p.cx,z:p.cz,p:0});
 let t=0;while(g.buildTargetFor(h)?.plot!==p&&t++<1200)g.update(1/30);if(t>1200)throw Error('mill apron unreachable');
 g.exec({t:'hhalt',k:'stop',p:0});g.exec({t:'raise',p:0,id:g.buildTargetFor(g.heroes[0])?.plot.id});let n=0;while(!p.tier&&n++<500)g.update(1/30);
 return {tier:p.tier,paid:g.stats.spent-before,steps:t,buildTicks:n,at:[h.x,h.z],cost:g.tierDef(p,1).cost,income:g.tierDef(p,1).income};
 })(target.id);assert.equal(purchase.paid,20);assert.equal(purchase.tier,1);
const parts=game.plots.filter(p=>p.ruinSection&&p.name.startsWith('Assembly Portal')&&p.x>145&&p.x<158);
const hero=game.heroes[0];for(const p of parts){game.exec({t:'horder',k:'move',x:p.cx,z:p.cz,p:0});for(let n=0;n<1100&&Math.hypot(hero.x-p.cx,hero.z-p.cz)>4.4;n++)game.update(1/30);game.exec({t:'restoreRuin',p:0,id:p.id});}
game.exec({t:'horder',k:'move',x:150.5,z:220.5,p:0});for(let n=0;n<320;n++)game.update(1/30);game.setStance('defend');
for(let n=0;n<500;n++)game.update(1/30);const save=game.snapshot();
function raid(mobile){const g=new Game(m,'normal','alexander',save,l.id,'campaign'),mill=g.buildings.find(b=>b.plotId===target.id);
 if(mobile)g.exec({t:'rally',x:156.5,z:208.1,p:0});
 for(let k=0;k<420;k++)g.update(1/30);
 const deckAtStart=g.units.filter(u=>u.deck?.climb===1).length,before=mill.hp,wave=[];
 for(let n=0;n<10;n++)wave.push(g._spawnZombie('walker',154.7+(n%4)*.65,203.8-(n>>2)*.63,true,true));
 const shots=[];for(let t=0;t<1100&&!g.over;t++){g.events=[];g.update(1/30);for(const e of g.events)if(e.type==='shot')shots.push({id:e.fromId,tick:t});if(wave.every(w=>w.dead))break;}
 return {stance:g.stance,deckAtStart,before,after:Math.max(0,mill.hp),kills:wave.filter(w=>w.dead).length,shots:shots.length,army:g.units.filter(u=>!u.hero).length};}
const hold=raid(false),rotate=raid(true);assert.equal(hold.before,rotate.before);assert.equal(hold.after,0);assert.ok(hold.deckAtStart>0&&rotate.deckAtStart===0&&rotate.after>0);assert.equal(rotate.kills,10);console.log(JSON.stringify({site:'P12',target:[target.cx,target.cz],purchase,raid:'ten staged walkers, identical restored start, no towers',hold,rotate},null,2));