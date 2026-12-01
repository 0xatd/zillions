import test from 'node:test';
import assert from 'node:assert/strict';
import {CASTLE_DETAIL_NE} from '../src/castle-detail-ne.js';
import {CASTLE_RELIEF} from '../src/castle-reference-relief.js';
import {CUSTOM_LEVELS} from '../src/config.js';
import {TerrainField} from '../src/terrain.js';
import {Game} from '../src/game.js';
import {stateHash} from '../src/lockstep-hash.js';

test('NE relief changes real heights without sealing source routes, moving sites, or breaking restore',()=>{
 const level=CUSTOM_LEVELS[0],make=()=>new TerrainField(level.seed,level.theme,{size:level.size,nests:level.nests});
 // Works both before and after parent integrates the exported quadrant data.
 const saved=CASTLE_RELIEF.slice();
 try {
  CASTLE_RELIEF.splice(0,CASTLE_RELIEF.length,...saved.filter(f=>!CASTLE_DETAIL_NE.some(n=>n.id===f.id)));
  const before=make(),offset=CASTLE_RELIEF.length;
  CASTLE_RELIEF.push(...CASTLE_DETAIL_NE);
  const after=make();let changed=0;
  for(let z=0;z<after.size;z++)for(let x=0;x<after.size;x++){
   assert.equal(after.isWalkable(x,z),before.isWalkable(x,z),`NE detail changed access at ${x},${z}`);
   if(Math.abs(after.heightAt(x,z)-before.heightAt(x,z))>.01)changed++;
   if(after.isWalkable(x,z))for(const [dx,dz] of [[1,0],[0,1]])if(after.isWalkable(x+dx,z+dz))
    assert.ok(Math.abs(after.heightAt(x,z)-after.heightAt(x+dx,z+dz))<.221,'ungraded walkable ledge');
  }
  assert.ok(changed>500,'NE features did not produce substantive relief');
  for(let i=0;i<CASTLE_DETAIL_NE.length;i++)assert.ok(after.referenceRelief.some(v=>v===offset+i+1),`${CASTLE_DETAIL_NE[i].id} missed the terrain`);
  assert.deepEqual(after.sites,before.sites,'NE detail relocated founding ground');
  const g=new Game(after,'normal','scott',null,level.id,'campaign');g.foundCity(0);
  const h=g.heroes[0];
  for(const id of ['P03','P04','P08']){
   const s=after.sites.find(v=>v.referenceId===id);assert.ok(s);
   let step=0;
   for(;step<16000;step++){
    const dx=s.x+.5-h.x,dz=s.z+.5-h.z,d=Math.hypot(dx,dz);if(d<.5)break;
    g._moveActor(h,dx/d,dz/d,5,1/30,s.x+.5,s.z+.5);
    assert.ok(after.isWalkable(Math.floor(h.x),Math.floor(h.z)));
   }
   assert.ok(step<16000,`NE route to ${id} stalled`);
  }
  const restored=new Game(make(),'normal','scott',g.snapshot(),level.id,'campaign');
  assert.equal(stateHash(restored),stateHash(g));
  assert.deepEqual(restored.map.ledgeH,after.ledgeH);
 }finally{CASTLE_RELIEF.splice(0,CASTLE_RELIEF.length,...saved);}
});
