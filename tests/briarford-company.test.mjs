import test from 'node:test';
import assert from 'node:assert/strict';
await import('../scripts/resolve-three.mjs');
const { briarfordUnit }=await import('../src/briarford-art.js');
const { Box3 }=await import('three');

test('A banner soldier, Vanguard scout, Tiger echo and angel take one draw each, with separate poses and colors',()=>{
  const totals=new Set();
  for(const key of ['soldier','ranger','aaron_spirit','tiger_clone']){
    let paint=null;
    for(const foe of [false,true]){
      const actor=briarfordUnit({key},foe);
      const meshes=[];
      actor.node.traverse(part=>{ if(part.isMesh)meshes.push(part); });
      assert.equal(meshes.length,1);
      const g=meshes[0].geometry;
      const {position,color,normal}=g.attributes;
      assert.ok(g.index.count/3<800);
      totals.add(g.index.count);
      if(paint)assert.notDeepEqual(color.array,paint);
      paint=color.array;
      const resting=position.array.slice();
      for(const reduced of [false,true]){
        for(let i=0;i<6;i++){
          actor.animate(i,Math.sin(i)*.4,.5+.5*Math.sin(i),reduced);
          for(const attr of [position,normal])assert.ok(attr.array.every(Number.isFinite));
          assert.notDeepEqual(position.array,resting);
          const box=new Box3().setFromObject(actor.node,true);
          assert.ok(box.min.y>-.08 && box.max.y<1.9,key);
        }
      }
      actor.animate(0,0,0,false);
      assert.deepEqual(position.array,resting);
      g.dispose();
      meshes[0].material.dispose();
    }
  }
  assert.equal(totals.size,4);
});
