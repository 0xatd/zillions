// Controlled opening. Buy just the seaward curtain, then release a small
// attack group outside the landing. No towers, shortcuts or staged soldiers.
import {CASTLE_FLAGSHIP_ID,enableLocalCastleTrial,levelById} from '../src/config.js';import {TerrainField} from '../src/terrain.js';import {Game} from '../src/game.js';import assert from 'node:assert/strict';
enableLocalCastleTrial();const l=levelById(CASTLE_FLAGSHIP_ID),m=new TerrainField(l.seed,l.theme,{size:l.size,nests:l.nests}),g=new Game(m,'normal','scott',null,l.id,'campaign');g.foundCity(m.sites.findIndex(s=>s.referenceId==='P07'));const p=g.plots.find(p=>p.ruinSection&&p.wallWalk.length&&p.x===273&&p.z===136),h=g.heroes[0];
g.exec({t:'horder',p:0,k:'move',x:p.cx,z:p.cz-1});for(let n=0;Math.hypot(h.x-p.cx,h.z-p.cz)>3&&n<1000;n++)g.update(1/30);
g.exec({t:'restoreRuin',p:0,id:p.id});assert.equal(p.tier,1);g.setStance('defend');for(let n=0;n<1600&&!g.units.some(u=>u.deck?.climb===1);n++)g.update(1/30);
const sent=g.units.find(u=>u.deck?.climb===1);assert.ok(sent);const attackers=Array.from({length:6},(_,i)=>g._spawnZombie('walker',270.7+(i%3)*.65,149.5+Math.floor(i/3)*.45,true,true));
const start=attackers.map(z=>[z.x,z.z]),shots=[],paths={};for(let tick=0;tick<1800&&attackers.some(z=>!z.dead);tick++){
 g.events=[];g.update(1/30);
 for(const e of g.events)if(e.type==='shot'&&e.fromId===sent.id&&e.fy>2)shots.push({seconds:tick/30,x:sent.x,z:sent.z,deck:e.fy});
 if(tick%60===0)paths[tick/30]=attackers.map(z=>[+z.x.toFixed(1),+z.z.toFixed(1),Math.ceil(z.hp)]);
}
assert.ok(shots.length);const tr=Math.max(...attackers.map((z,i)=>Math.hypot(z.x-start[i][0],z.z-start[i][1])));assert.ok(tr>2);
console.log(JSON.stringify({release:'Staged local control; not a claimed source spawn',start,travel:tr,wallShots:shots.length,firstWallShot:shots[0],killed:attackers.filter(z=>z.dead||z.hp<=0).length,headquartersHP:g.hq.hp,paths},null,2));
