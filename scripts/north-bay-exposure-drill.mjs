// Matched 30-second threat fixtures, not original or naturally occurring spawn coordinates.
import assert from 'node:assert/strict';
import {CUSTOM_LEVELS,enableLocalCastleTrial,CASTLE_FLAGSHIP_ID} from '../src/config.js';import {TerrainField} from '../src/terrain.js';import {Game} from '../src/game.js';
enableLocalCastleTrial();const l=CUSTOM_LEVELS.find(l=>l.id===CASTLE_FLAGSHIP_ID),m=new TerrainField(l.seed,l.theme,{size:l.size,nests:l.nests});
for(const source of [[124,53],[146,55]])for(const gun of [false,true]){
 const g=new Game(m,'normal','scott',null,l.id,'campaign');g.foundCity(m.sites.findIndex(s=>s.referenceId==='P01'));
 for(const p of g.plots.filter(p=>p.coastalSalvage&&(gun||p.kind==='mine')))g._construct(p,true);
 const p=g.plots.find(p=>p.coastalSalvage&&p.kind==='mine'),mine=g.buildings.find(b=>b.plotId===p.id);
 const tb=g.buildings.find(b=>b.kind==='tower'),mineHP=mine.hp;
 if(!m.isWalkable(...source))throw Error('bad spawn');
 g._updateFlow(0);const rz=[];for(let i=0;i<3;i++)rz.push(g._spawnZombie('walker',source[0]+.2+i*.13,source[1]+.5,true,true)); 
 let first=null;
 for(let t=1;t<=30*30;t++){g.update(1/30);if(!first&&mine.hp<mineHP)first=t/30;}
 const survivors=rz.filter(z=>!z.dead).length;assert.equal(g.hq.hp,g.hq.maxHp);assert.equal(mine.hp>0,gun);assert.equal(survivors,gun?0:3);
 console.log(JSON.stringify({source,gun,firstMineDamage:first,mine:mine.hp,gunHp:tb?.hp,keep:g.hq.hp,waveAlive:survivors,start:mineHP}));
}
