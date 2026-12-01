import test from 'node:test';import assert from 'node:assert/strict';
import * as T from '../vendor/three.module.js';
import {CUSTOM_LEVELS} from '../src/config.js';import {Game} from '../src/game.js';import {TerrainField} from '../src/terrain.js';
import {makeSettlementRuin,SETTLEMENT_RUINS} from '../src/castle-settlement-ruins.js';
import {MILL_ROADS,buildMillHaulroad} from '../src/castle-mill-haulroad.js';
test('gristwheel has a broken quadrant, claim beacon, restored rim and stayed inside its architectural pad',()=>{
 const def=SETTLEMENT_RUINS.P09;assert.equal(def.rebuildKind,'mill');
 const stages=['abandoned','claimed','restored'].map(s=>makeSettlementRuin(T,'P09',s));assert.ok(stages[1].children.length>stages[0].children.length);assert.ok(stages[2].children.length>stages[1].children.length);
 for(const g of stages){const bounds=new T.Box3().setFromObject(g);assert.ok(bounds.min.x> -2.3&&bounds.max.x<2.3&&bounds.max.z<2.3&&bounds.min.z> -2.3);}
});
test('mill bench retains both walkable invasion openings and both actual mill plots',()=>{
 const l=CUSTOM_LEVELS.find(r=>r.reconstruction),m=new TerrainField(l.seed,l.theme,{size:l.size,nests:l.nests}),g=new Game(m,'normal','scott',null,l.id,'campaign'),i=m.sites.findIndex(r=>r.referenceId==='P09'),s=m.sites[i];g.foundCity(i);g._updateFlow(0);
 assert.deepEqual([s.x,s.z],[136,151]);for(const [x,z] of [[116,143],[133,171]])assert.ok(Number.isFinite(g.flow.distAt(x,z)));
 assert.equal(g.plots.filter(p=>p.kind==='mill').length,2);assert.equal(MILL_ROADS.length,3);
 const strokes=buildMillHaulroad(T,m).getObjectByName('grist-terrace-haul-ruts').geometry.attributes.position;
 for(let j=0;j<strokes.count;j++)assert.ok(m.isWalkable(Math.floor(strokes.getX(j)),Math.floor(strokes.getZ(j))));
});
