import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from '../vendor/three.module.js';
import {enableLocalCastleTrial,CASTLE_FLAGSHIP_ID as id,levelById} from '../src/config.js';
import {TerrainField} from '../src/terrain.js';
import {Game} from '../src/game.js';
import {fogVisionSources} from '../src/fog-of-war.js';
import {syncSiphon} from '../src/castle-siphon-crown.js';
test('paid reservoir masonry removes seven rendered rubble meshes immediately, including after destruction, repair and restore',()=>{
 enableLocalCastleTrial();const l=levelById(id),map=new TerrainField(l.seed,l.theme,{size:l.size,nests:l.nests}),make=s=>new Game(map,'normal','scott',s,id,'campaign'),game=make();
 game.foundCity(map.sites.findIndex(s=>s.referenceId==='P14'));
 const p=game.plots.find(p=>p.name==='Reservoir bay 5'),neighbor=game.plots.find(n=>n.id===p.id+1),h=game.heroes[0];h.x=p.cx+1;h.z=p.cz;
 const app=g=>({game:g,map,terrain:new THREE.Group(),myHero:()=>g.heroes[0]}),a=app(game);
 const seen=(a,p)=>{syncSiphon(a,THREE,fogVisionSources(a.game));const n=a.terrain.userData.siphonCrown.children.find(n=>n.userData.name===p.name);let meshes=0;n.traverseVisible(o=>{if(o.isMesh)meshes++});return [n.visible,meshes];};
 assert.deepEqual(seen(a,p),[true,7]);const beside=seen(a,neighbor);assert.equal(beside[0],true);
 function pay(first){const before=game.gold;game.exec({t:'restoreRuin',p:0,id:p.id});assert.equal(p.tier,1);assert.ok(before>game.gold);if(first)assert.equal(before-game.gold,4);}
 pay(true);assert.deepEqual(seen(a,p),[false,0]);assert.equal(p.ruined,false);assert.deepEqual(seen(a,neighbor),beside);
 const r=make(game.snapshot());assert.deepEqual(seen(app(r),p),[false,0]);
 const b=game.buildings.find(b=>b.plotId===p.id);game._damageBuilding(b,1000000);assert.equal(p.ruined,true);assert.deepEqual(seen(a,p),[true,7]);
 pay(false);assert.deepEqual(seen(a,p),[false,0]);assert.deepEqual(seen(app(make(game.snapshot())),p),[false,0]);assert.deepEqual(seen(a,neighbor),beside);
});
