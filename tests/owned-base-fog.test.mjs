import test from 'node:test';
import assert from 'node:assert/strict';
import {Game} from '../src/game.js';
import {TerrainField} from '../src/terrain.js';
import {levelById} from '../src/config.js';
import {fogVisionSources,fogMobileSources,fogBuildingSources,paintBuildingSight,visibleInFog} from '../src/fog-of-war.js';

test('deepest built base keeps all four allies and every standing footprint clear (including after restore)',()=>{
 const l=levelById(3),make=sn=>new Game(new TerrainField(l.seed,l.theme,{size:l.size,nests:l.nests,levelId:l.id}),'normal',['alexander','scott','axe','lina'],sn,l.id,'campaign');
 const g=make(null);g.foundCity(0,0);for(const p of g.plots)if(!p.tier)g._construct(p,true);
 assert.ok(g.buildings.length>200);
 const sources=fogBuildingSources(g),mask=new Uint8Array(l.size*l.size);
 paintBuildingSight(mask,l.size,sources);
 for(const b of g.buildings){
   assert.ok(visibleInFog(sources,b.cx,b.cz));
   for(let dx=0;dx<b.size;dx++)for(let dz=0;dz<b.size;dz++)assert.equal(mask[(b.z+dz)*l.size+b.x+dx],255);
 }
 assert.equal(fogMobileSources(g).slice(0,4).every(s=>s.radius===19),true);
 const snap=g.snapshot(),peer=make(snap);
 assert.deepEqual(fogVisionSources(peer),fogVisionSources(g));
 const tower=g.buildings.find(b=>b.kind==='tower');
 g._destroyBuilding(tower,true);
 assert.notEqual(fogBuildingSources(g),sources);
 assert.ok(!fogBuildingSources(g).some(s=>s.x===tower.cx&&s.z===tower.cz));
});
