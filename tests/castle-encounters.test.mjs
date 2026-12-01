import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from '../vendor/three.module.js';
import { CASTLE_ENCOUNTERS } from '../src/castle-encounters.js';
import { CASTLE_RECONSTRUCTION_ID,levelById } from '../src/config.js';
import { TerrainField } from '../src/terrain.js';
import { buildInlandShrine } from '../src/castle-shrine-art.js';
test('registered encounters are immutable independent observations, never active hives',()=>{
 const level=levelById(CASTLE_RECONSTRUCTION_ID),m=new TerrainField(level.seed,level.theme,{size:level.size,nests:level.nests});
 assert.equal(m.referenceEncounters,CASTLE_ENCOUNTERS);assert.deepEqual(m.nestSpots,[]);
 assert.deepEqual(m.referenceUnlocatedEncounters.map(e=>e.uv),[null,null,null]);
 assert.equal(m.referenceUnlocatedEncounters.filter(e=>e.kind==='announced-summon').length,1);
 assert.equal(new Set(CASTLE_ENCOUNTERS.map(r=>r.id)).size,7);
 for(const r of CASTLE_ENCOUNTERS){
  assert.ok(r.landmark && r.samples.length);
  r.samples.forEach(({second,uv},i)=>{assert.ok(uv.every(v=>v>=0&&v<=1));assert.ok(Object.isFrozen(uv));if(i)assert.ok(second>r.samples[i-1].second);});
 }
 const [ship,north,,east]=CASTLE_ENCOUNTERS;
 assert.ok(ship.samples[0].uv.every(v=>v<.1));
 assert.ok(north.samples[0].uv[1]<.05&&north.samples.at(-1).uv[1]>.15);
 assert.ok(east.samples[0].uv[0]>.95&&east.samples.at(-1).uv[0]<.50);
});
test('inland landmark fits an open floor: no pillars when no blocked anchor exists',()=>{
 const g=new THREE.Group(),mat=new THREE.MeshBasicMaterial();
 buildInlandShrine(g,{isWalkable:()=>true,groundY:()=>3},10,10,()=>null,{hull:mat,dark:mat,amber:mat});
 assert.equal(g.children.length,17);assert.ok(g.children.every(c=>c.position.y+c.geometry.parameters.height/2<3.06));
});
