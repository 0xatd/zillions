import test from 'node:test';
import assert from 'node:assert/strict';
import {CASTLE_FLAGSHIP_ID, enableLocalCastleTrial, levelById} from '../src/config.js';
import {TerrainField} from '../src/terrain.js';
import {Game} from '../src/game.js';
import {stateHash} from '../src/lockstep-hash.js';

test('The Long Siege holds its Regent until every reachable front falls; save at each transition',()=>{
 enableLocalCastleTrial();
 const l=levelById(CASTLE_FLAGSHIP_ID),map=new TerrainField(l.seed,l.theme,{size:l.size,nests:0});
 const make=s=>new Game(map,'normal',['scott'],s,l.id,'campaign');
 let g=make();g.foundCity(map.sites.findIndex(s=>s.referenceId==='defended-river-fortress'),0);
 assert.equal(g.liveNests(),12);
 const order=[3,9,1,8,5,7,0,11,4,6,10,2];
 for(const id of order.slice(0,-1)){
  g._damageNest(g.nests[id],1e6);g._updateSiege(1/30);assert.equal(g.boss,null);assert.equal(g.over,false);
 }
 const last=g.nests[2];g._damageNest(last,last.maxHp*.5);assert.equal(g.boss,null);
 const old=g.snapshot();g=make(old);assert.equal(g.liveNests(),1);assert.equal(g.nests[2].hp,last.hp);
 g._damageNest(g.nests[2],1e6);g._updateSiege(1/30);
 assert.equal(g.boss.cfg.name,'The Last Regent');assert.equal(g.finalStand,true);assert.equal(g.over,false);
 assert.ok(Math.hypot(g.boss.x-last.x,g.boss.z-last.z)<2);
 const bossId=g.boss.id;g=make(g.snapshot());g._updateSiege(1/30);assert.equal(g.boss.id,bossId);assert.equal(g.zombies.filter(z=>z.boss).length,1);
 const hash=stateHash(g);g.castleQuests.next+=1;assert.notEqual(hash,stateHash(g));
 g.damageZombie(g.boss,1e7);assert.equal(g.won,true);
});
