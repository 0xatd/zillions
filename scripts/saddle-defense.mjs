import {CUSTOM_LEVELS,CASTLE_FLAGSHIP_ID,enableLocalCastleTrial} from '../src/config.js';import {TerrainField} from '../src/terrain.js';import {Game} from '../src/game.js';
import assert from 'node:assert/strict';import {writeFileSync} from 'node:fs';
enableLocalCastleTrial();const l=CUSTOM_LEVELS.find(l=>l.id===CASTLE_FLAGSHIP_ID),m=new TerrainField(l.seed,l.theme,{size:l.size,nests:l.nests}),g=new Game(m,'normal','scott',null,l.id,'campaign');g.foundCity(m.sites.findIndex(s=>s.referenceId==='defended-west-cove'));
const h=g.heroes[0],ward=g.plots.filter(p=>p.name?.startsWith('Stable'));
for(const p of ward){h.x=p.cx+.9;h.z=p.cz;while(g.gold<g.tierDef(p,1).cost)g.update(1/30);g.exec({t:'restoreRuin',p:0,id:p.id});assert.equal(p.tier,1);}
g.setStance('defend');let troop;
for(let n=0;n<1500&&!troop;n++){g.update(1/30);troop=g.units.find(u=>u.deck?.climb===1);}
assert.ok(troop);const approach=[65.5,125.3];assert.ok(m.isWalkable(...approach.map(Math.floor))&&!g.occ[m.idx(...approach.map(Math.floor))]);const enemy=g._spawnZombie('brute',...approach,true,true),hp=enemy.hp;let shot;
for(let n=0;n<180&&!shot;n++){g.events=[];g.update(1/30);shot=g.events.find(e=>e.type==='shot'&&e.fromId===troop.id&&e.fy>2);}
assert.ok(shot&&enemy.hp<hp);const save=g.snapshot();writeFileSync(process.env.QA_OUTPUT+'/sortie-save.json',JSON.stringify(save));writeFileSync(process.env.QA_OUTPUT+'/sortie.json',JSON.stringify({fixture:'paid southern Stable line; spawned brute on empty exterior feed-mill approach, no towers',approach,ward:ward.map(p=>[p.id,p.tier]),troop:{id:troop.id,x:troop.x,z:troop.z,height:troop.deck.height},enemyHP:[hp,enemy.hp],shot},null,2));
