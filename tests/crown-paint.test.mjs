import assert from 'node:assert/strict';
import test from 'node:test';
import '../scripts/resolve-three.mjs';
import { loadPaint } from '../src/crown/paint.js';

const { Scene, Matrix4 }=await import('three');
const { flames }=await import('../src/crown/scene-flame.js');

test('a missing road falls back without losing the meadow and can load on retry',async t=>{
  const original=globalThis.Image;
  t.after(()=>{if(original)globalThis.Image=original;else delete globalThis.Image;});
  const requested=[];
  globalThis.Image=class {
    async decode() {
      requested.push(this.src);
      if(this.src.endsWith('road.webp')&&requested.length===2)throw Error('Offline');
    }
  };
  const first=await loadPaint('hold');
  assert.deepEqual(requested,['assets/crown/moss.webp','assets/crown/road.webp']);
  assert.deepEqual(Object.keys(first),['moss']);
  const next=await loadPaint('hold');
  assert.equal(next.moss,first.moss);
  assert.equal(next.road.src,'assets/crown/road.webp');
  assert.equal(requested.length,3);
  assert.deepEqual(Object.keys(await loadPaint('delve')),['floor']);
});

test('torchlight obeys depth and vanishes with an offscreen or extinguished flame',()=>{
  const world=new Scene();
  const a={x:2,y:1.5,z:1,size:1},b={x:7,y:2,z:5,size:1};
  const update=flames(world,[a,b],{});
  const point=new Matrix4();
  assert.equal(world.children.length,2);
  for(const lamp of world.children) {
    assert.equal(lamp.material.depthTest,true);
    assert.equal(lamp.material.depthWrite,false);
  }
  update(2,()=>true);
  assert.ok(world.children.every(o=>o.count===2));
  a.off=true;
  update(3,()=>true);
  for(const lamp of world.children) {
    assert.equal(lamp.count,1);
    lamp.getMatrixAt(0,point);
    assert.deepEqual(point.elements.slice(12,15),[7,2,5]);
  }
  update(4,x=>x<6);
  assert.ok(world.children.every(o=>!o.count&&!o.visible));
});
