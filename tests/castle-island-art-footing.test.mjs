import assert from 'node:assert/strict';
import test from 'node:test';
import {CUSTOM_LEVELS,TILE} from '../src/config.js';
import {TerrainField} from '../src/terrain.js';
test('North Bay tide-gauge footprint stays in the grove, away from the settlement and ford',()=>{
 const level=CUSTOM_LEVELS.find(l=>l.reconstruction),m=new TerrainField(level.seed,level.theme,{size:level.size,nests:level.nests});
 const H=m.size-4,W=H*190/238,x=(m.size-W)/2+.347*W,z=2+.026*H;
 for(let zz=Math.floor(z-1.4);zz<=Math.floor(z+1.4);zz++)for(let xx=Math.floor(x-1.6);xx<=Math.floor(x+1.6);xx++){
  assert.equal(m.tiles[m.idx(xx,zz)],TILE.FOREST);
  assert.equal(m.isBuildable(xx,zz),false);
 }
});

import {COASTAL_RUINS,applyCoastalRuinTerrain,tideAnnexFooting,coastPoint} from '../src/castle-coastal-ruins.js';
test('North Bay berm has a low ford approach, intact settlement floor and protected inland annex',()=>{
 const level=CUSTOM_LEVELS.find(l=>l.reconstruction),m=new TerrainField(level.seed,level.theme,{size:level.size,nests:level.nests});
 const tiles=m.tiles.slice();applyCoastalRuinTerrain(m);assert.deepEqual(m.tiles,tiles);
 const [x,z]=coastPoint(m,.329,.045),h=(a,b)=>m.heightAt(Math.floor(x+a),Math.floor(z+b));
 assert.ok(h(-10,0)>h(0,5)+.6);
 assert.ok(h(6,-6)>h(0,5)+1.3);
 const annex=tideAnnexFooting(m);assert.ok(annex);
 for(let j=-1;j<=1;j++)for(let i=-2;i<=1;i++)assert.equal(m.tiles[m.idx(annex.x+i,annex.z+j)],TILE.FOREST);
 assert.equal(COASTAL_RUINS.P01.rebuildKind,'tower');
});
