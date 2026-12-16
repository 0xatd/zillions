import assert from 'node:assert/strict';
import test from 'node:test';
import '../scripts/resolve-three.mjs';

const { Scene, Box3 }=await import('three');
const { Masonry }=await import('../src/briarford-stone.js');
const { createBattle }=await import('../src/crown/sim.js');
const { ramparts, updateRamparts }=await import('../src/crown/scene-buildings.js');
const { reeds, randomPaint, seasonFor }=await import('../src/crown/scene-ground.js');
const { surface }=await import('../src/crown/scene-env-paint.js');

test('the painted ground tolerates missing or undecoded terrain images',()=>{
  assert.equal(surface(null,undefined,13),null);
  assert.equal(surface(null,{naturalWidth:0,naturalHeight:0},13),null);
  assert.equal(surface({createPattern:()=>null},{naturalWidth:256,naturalHeight:256},13),null);
});

test('the River Gate stays on its lot and all city meshes clear Fen at a crossing',()=>{
  const g=createBattle({id:1,kind:'hold',biome:'city',room:'gate'});
  const before=structuredClone(g.structures), rng=g.rng;
  const world=new Scene(), lights=[];
  const buildings=ramparts(world,g,seasonFor(g.mission),lights);
  const {mesh}=buildings.find(o=>o.b===g.keep);
  const bounds=new Box3().setFromObject(mesh);
  for(const [axis,size] of [['x',g.keep.w],['z',g.keep.d]]) {
    assert.ok(bounds.max[axis]<=g.keep[axis]+size/2);
    assert.ok(bounds.min[axis]>=g.keep[axis]-size/2);
  }
  assert.ok(lights.some(point=>point.smoke));
  assert.ok(lights.every(({x,z,y,size})=>[x,z,y,size].every(Number.isFinite)&&size>0));
  for(const z of [42,38,36.5]) {
    g.hero.z=z;
    updateRamparts(world,buildings,g,false);
    for(const {mesh} of buildings) {
      const sight=mesh.userData.keepViewer;
      assert.deepEqual([sight.x,sight.z],[g.hero.x,z]);
      // The new cape needs about 1.7 units of the 1.24-unit base mask.
      assert.ok(sight.w*1.24>=1.7&&sight.w*1.24<1.85);
    }
  }
  g.hero.hp=0;
  updateRamparts(world,buildings,g,false);
  assert.ok(buildings.every(({mesh})=>mesh.userData.keepViewer.w===0));
  assert.deepEqual(g.structures,before);
  assert.equal(g.rng,rng);
});

test('the thicket silhouette stays low and deterministic within a step of the cover radius',()=>{
  const foliage=()=>{
    const a=new Masonry();
    reeds(a,randomPaint(631),40,29,3.8,0x738951);
    return a.points;
  };
  const points=foliage();
  assert.ok(points.length>0);
  assert.deepEqual(points,foliage());
  for(let i=0;i<points.length;i+=3) {
    assert.ok(points[i+1]<1.72);
    assert.ok(Math.hypot(points[i]-40,points[i+2]-29)<4.1);
  }
});
