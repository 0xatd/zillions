import assert from 'node:assert/strict';
import test from 'node:test';
await import('../scripts/resolve-three.mjs');
const { Color, Scene }=await import('three');
const { watchmen }=await import('../src/briarford-watch.js');
const { HordeArt }=await import('../src/horde-art.js');

test('four guard shapes keep the colony meshes and use at most eight instances apiece',()=>{
  const scene=new Scene(), art=new HordeArt(scene,16);
  const old=art.sets.walker, before=scene.children.length;
  assert.equal(art.sets.post_walker,undefined);
  art.install(watchmen,8);
  art.install(watchmen,8);
  assert.equal(scene.children.length,before+12);
  assert.equal(old,art.sets.walker);
  const totals=new Set();
  for(const type of Object.keys(watchmen)){
    const set=art.sets[type];
    let triangles=0;
    for(const m of set.meshes){
      assert.equal(m.instanceMatrix.count,8);
      const g=m.geometry;
      assert.ok(g.boundingSphere.radius>0);
      triangles+=g.index.count/3;
      for(const a of Object.values(g.attributes))assert.ok(a.array.every(Number.isFinite));
    }
    assert.ok(triangles<1000);
    totals.add(triangles);
    for(let i=0;i<9;i++)art.write(type,2,0,i,0,.1,.2,1,1,1,1,.1,.2,new Color('white'),0xffdd66);
    art.commit();
    for(const m of set.meshes){
      assert.equal(m.count,8);
      assert.ok(m.instanceMatrix.array.every(Number.isFinite));
    }
  }
  assert.equal(totals.size,4);
  art.begin();
  art.commit();
  for(const m of scene.children)assert.equal(m.count,0);
  art.dispose();
  assert.equal(scene.children.length,0);
});
