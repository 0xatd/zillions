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
