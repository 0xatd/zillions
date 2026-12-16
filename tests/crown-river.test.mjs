import { test } from 'node:test';
import assert from 'node:assert/strict';
import { missionSetup, newRun } from '../src/crown/journey.js';
import { createBattle, advance, order, restore, STEP } from '../src/crown/sim.js';
import { dist, walk, separate, visible } from '../src/crown/sim-field.js';
import { spawn } from '../src/crown/sim-combat.js';

const start=()=>createBattle(...missionSetup(newRun(0)));

// Use the actual three deck footprints, independently of the pathfinder.
function checkDry(u) {
  if (Math.abs(u.z-16)<3.5) {
    assert.ok([24,40,56].some(x=>Math.abs(u.x-x)<=1.5),
      u.kind+' left a bridge at '+u.x+', '+u.z);
  }
}

test('a river click stops on the near bank and a far shore order crosses a bridge',()=>{
  const g=start(), h=g.hero;
  assert.throws(()=>restore({...g,version:1}),/incompatible/);
  for (const b of g.brush) assert.ok(Math.abs(b.z-16)>=3.5+b.r);
  assert.ok(order(g,{type:'move',x:34,z:16}));
  assert.equal(h.goal.z,20);
  assert.equal(g.events.at(-1).z,20);
  advance(g,5);
  assert.ok(dist(h,{x:34,z:20})<.1);
  assert.ok(order(g,{type:'move',x:34,z:9}));
  advance(g,1);
  const copy=restore(g);
  advance(g,2.5);
  for(let i=0;i<50;i++) advance(copy,STEP);
  assert.deepEqual(restore(g),copy);
  assert.ok(dist(h,{x:34,z:9})<.1);
  assert.ok(order(g,{type:'attack',x:34,z:18}));
  assert.equal(h.goal.z,12);
  assert.ok(h.goal.attack);
  assert.ok(order(g,{type:'move',x:38,z:16}));
  assert.deepEqual(h.goal,{x:39,z:16,attack:false});
});

test('both teams can reach either shore via each bridge after a breach or a fresh start',()=>{
  const g=start();
  for (const side of [0,1]) for (const x of g.lanes) for (const dir of [-1,1]) {
    if (side && !g.breaches) {
      g.structures.find(s=>s.kind==='gate').hp=0;
      g.breaches++;
    }
    const u={side,x:x-5,z:16-7*dir};
    const to={x:x-5,z:16+7*dir};
    let crossed=false;
    for (let n=0;n<140 && walk(g,u,to,7,STEP);n++) {
      checkDry(u);
      if (Math.abs(u.z-16)<1 && Math.abs(u.x-x)<=1.5) crossed=true;
    }
    assert.ok(crossed);
    assert.ok(dist(u,to)<.1);
  }
});

test('dodge, leap, spawning and crowd separation respect banks and rails, arrows can pass over water',()=>{
  const g=start(), h=g.hero;
  Object.assign(h,{x:32,z:20,level:2});
  const opposite={x:32,z:12};
  assert.ok(visible(g,h,opposite));
  assert.ok(order(g,{type:'dodge',...opposite}));
  assert.ok(h.z>=19.5);
  assert.ok(order(g,{type:'cast',slot:1,...opposite}));
  assert.ok(h.z>=19.5);
  Object.assign(h,{x:24,z:20,dodgeCd:0});
  assert.ok(order(g,{type:'dodge',x:24,z:12}));
  assert.ok(h.z<16);
  for (const [x,z] of [[32,16],[38.51,16],[32,19.51],[32,12.49]]) {
    const group=['guard','brute','scout','archer','boss'].map(kind=>spawn(g,kind,x,z));
    group.forEach(checkDry);
    for (let i=0;i<24;i++) {
      separate(g,group);
      group.forEach(checkDry);
    }
  }
});

test('the Drowned march over all three bridges and evacuating wagons stay on their roads',()=>{
  const g=start(), crossings=new Set(), wagons=new Set();
  while (!g.outcome && g.time<90) {
    advance(g,STEP);
    for (const u of g.units) {
      checkDry(u);
      if (u.side && Math.abs(u.z-16)<.5) crossings.add(u.lane);
      if (u.kind==='wagon') {
        wagons.add(u.lane);
        assert.equal(u.x,g.lanes[u.lane]);
      }
    }
  }
  assert.equal(crossings.size,3);
  assert.equal(wagons.size,2);
  assert.ok(g.saved>=2);
});
