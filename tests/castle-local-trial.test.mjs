import test from 'node:test';
import assert from 'node:assert/strict';
import {CASTLE_TRIAL_ID,CASTLE_RECONSTRUCTION_ID,enableLocalCastleTrial,isLocalCastleTrial,levelById} from '../src/config.js';
import {TerrainField} from '../src/terrain.js';
import {Game} from '../src/game.js';
import {shareBlockers} from '../src/share-link.js';
const make=(l,snap)=>new Game(new TerrainField(l.seed,l.theme,{size:l.size,nests:0}),'normal',['scott','alexander','danny'],snap,l.id,'campaign');
test('opt-in original castle match uses regular Keep, hives and commander; never adds waves to the study or changes campaign locks',()=>{
 assert.equal(isLocalCastleTrial(CASTLE_TRIAL_ID),false);
 enableLocalCastleTrial();const l=levelById(CASTLE_TRIAL_ID),g=make(l);
 assert.equal(g.nests.length,2);assert.ok(!g.level.terrainStudy && g.ironRain);
 assert.deepEqual(shareBlockers({level:l.id,seats:[{unlockedLevel:1}]}),[]);
 assert.equal(shareBlockers({level:5,seats:[{unlockedLevel:1}]}).length,1);
 g.foundCity(g.map.sites.findIndex(s=>s.referenceId==='defended-river-fortress'),0);
 assert.equal(g.liveNests(),2);assert.ok(g.hq&&g.heroes.length===3);const r=make(l,g.snapshot());assert.deepEqual(r.nests.map(n=>[n.x,n.z,n.hp,n.alive]),g.nests.map(n=>[n.x,n.z,n.hp,n.alive]));
 const study=make(levelById(CASTLE_RECONSTRUCTION_ID));assert.equal(study.nests.length,0);assert.equal(study.ironRain,null);
});
