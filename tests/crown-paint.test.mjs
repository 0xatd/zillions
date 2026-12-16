import assert from 'node:assert/strict';
import test from 'node:test';
import '../scripts/resolve-three.mjs';
import { poseTime, attackPhase, windup } from '../src/crown/scene-timing.js';
import { loadPaint } from '../src/crown/paint.js';

const { clearGateBar }=await import('../src/crown/scene-effects.js');
const { Scene, Matrix4 }=await import('three');
const { flames, plumeOpacity }=await import('../src/crown/scene-flame.js');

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
  const view={visible:()=>true,project:(x,z)=>({x,y:z}),pixels:1};
  const hero={hp:1,x:7,z:5};
  update(2,view,hero);
  assert.ok(a.opacity>.95&&b.opacity<.05);
  assert.ok(world.children.every(o=>o.count===2));
  a.off=true;
  update(3,view,hero);
  for(const lamp of world.children) {
    assert.equal(lamp.count,1);
    lamp.getMatrixAt(0,point);
    assert.deepEqual(point.elements.slice(12,15),[7,2,5]);
  }
  update(4,{...view,visible:x=>x<6},hero);
  assert.ok(world.children.every(o=>!o.count&&!o.visible));
});

test('fire in the foreground clears a hero silhouette at both wick and tip',()=>{
  for(const smoke of [true,false]) {
    assert.ok(plumeOpacity(0,0,1,smoke)<.05);
    assert.ok(plumeOpacity(.6,smoke?2:1,1,smoke)<.05);
    assert.equal(plumeOpacity(-4,1,1,smoke),1);
    assert.equal(plumeOpacity(0,-4,1,smoke),1);
  }
});

test('a gate bar cannot obscure Fen when he crosses the threshold',()=>{
  const gate={x:660,y:458},base={x:641,y:498},top={x:641,y:397};
  assert.equal(clearGateBar(gate,92,base,top,40,false),null);
  assert.ok(clearGateBar(gate,92,base,top,40,true).y>base.y+10);
  assert.ok(clearGateBar(gate,92,base,top,40,true,522).y>522+.8*40);
  const other={x:552,y:458};
  assert.equal(clearGateBar(other,92,base,top,40,false),other);
});

test('a basic arrow leaves at release, advances between ticks and clears on time',()=>{
  const hero={key:'sniper',id:1};
  const attack={source:1,ranged:true,kind:'hero'};
  const at=t=>attackPhase(attack,hero,t);
  assert.ok(at(.1)<0);
  assert.equal(at(windup('hero')),0);
  assert.ok(at(poseTime({time:.1,remainder:.024}))>0);
  assert.ok(at(.15)>at(.125));
  assert.equal(at(.262),1);
  assert.ok(attackPhase({...attack,source:2,kind:'archer'},hero,.1)<0);
  for(const kind of ['companion','keep','mage']) {
    assert.ok(attackPhase({...attack,source:2,kind},hero,.05)>0);
  }
});
