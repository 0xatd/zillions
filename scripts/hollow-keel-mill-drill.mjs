import assert from 'node:assert/strict';import {CASTLE_FLAGSHIP_ID,enableLocalCastleTrial,levelById} from '../src/config.js';import {TerrainField} from '../src/terrain.js';import {Game} from '../src/game.js';
enableLocalCastleTrial();const l=levelById(CASTLE_FLAGSHIP_ID),m=new TerrainField(l.seed,l.theme,{size:l.size,nests:l.nests}),game=new Game(m,'normal','alexander',null,l.id,'campaign'),i=m.sites.findIndex(s=>s.referenceId==='P05');game.foundCity(i);
const target=game.plots.find(p=>p.kind==='mill'&&p.cz>90);
 const purchase=(id=>{const g=game,h=g.heroes[0],p=g.plots.find(v=>v.id===id),before=g.stats.spent;
 g.exec({t:'horder',k:'move',x:p.cx,z:p.cz,p:0});
 let t=0;while(g.buildTargetFor(h)?.plot!==p&&t++<1200)g.update(1/30);if(t>1200)throw Error('mill apron unreachable');
 g.exec({t:'hhalt',k:'stop',p:0});g.exec({t:'raise',p:0,id:g.buildTargetFor(g.heroes[0])?.plot.id});let n=0;while(!p.tier&&n++<500)g.update(1/30);
 return {tier:p.tier,paid:g.stats.spent-before,steps:t,buildTicks:n,at:[h.x,h.z],cost:g.tierDef(p,1).cost,income:g.tierDef(p,1).income};
 })(target.id);assert.equal(purchase.paid,20);assert.equal(purchase.tier,1);
 const outcome=(id=>{const g=game,h=g.heroes[0],parts=g.plots.filter(p=>p.ruinSection&&p.name.startsWith('Slip Gate'));for(const p of parts){g.exec({t:'horder',k:'move',x:p.cx,z:p.cz,p:0});let i=0;while(Math.hypot(h.x-p.cx,h.z-p.cz)>4.5&&i++<1200)g.update(1/30);g.exec({t:'restoreRuin',p:0,id:p.id});}g.setStance('defend');for(let n=0;n<1200;n++)g._updateUnits(1/30);
 const mill=g.buildings.find(b=>b.plotId===id);const before=mill.hp;
 const shooters=g.units.filter(u=>u.deck?.climb===1).map(u=>u.id),start=[[151,97],[152,98],[153,97],[154,98]],wave=start.map(([x,z])=>g._spawnZombie('walker',x+.5,z+.5,true,true));
 const shots=[];let minHP=mill.hp;for(let i=0;i<900&&!g.over;i++){g.events=[];g.update(1/30);minHP=Math.min(minHP,mill.hp);for(const e of g.events)if(e.type==='shot'&&shooters.includes(e.fromId))shots.push({id:e.fromId,tick:i});if(wave.every(u=>u.dead))break;}
 return {start,before,after:mill.hp,minHP,shooters,shots,repairs:parts.filter(p=>p.tier).length,kills:wave.filter(z=>z.dead).length,hasTower:g.buildings.some(b=>b.kind==='tower')};
 })(target.id);console.log(JSON.stringify({target:[target.cx,target.cz],purchase,outcome},null,2));