import { test } from 'node:test';
import assert from 'node:assert/strict';
import { attention, body, cadence, healthBars } from '../src/crown/scene-target.js';
import { stance } from '../src/crown/command-field.js';

test('a locked target wins over hover and a pursuing hero confirms an off-screen order',()=>{
  const h={hp:20,target:4,focusId:5,moving:true};
  assert.equal(stance(h),'Pursuing');
  assert.equal(attention(h,4,4),'lock');
  assert.equal(attention(h,5,5),'hover');
  assert.equal(attention(h,5,4),'auto');
  assert.equal(attention(h,7,4),'');
  h.hp=0;
  assert.equal(attention(h,4,4),'');
});

test('a leaping model and the topmost health bar can be hit only while displayed',()=>{
  const a={height:3,node:{visible:true,position:{x:4,y:1.5,z:12}}};
  assert.deepEqual(body(a),{x:4,height:4.5,z:12});
  a.node.visible=false;
  assert.equal(body(a),null);
  const b=healthBars();
  b.add(3,250,270,37,6);
  b.add(4,270,274,65,6);
  assert.equal(b.at(261,271),3);
  assert.equal(b.at(280,275),4);
  assert.equal(b.at(290,255),null);
  b.clear();
  assert.equal(b.at(261,271),null);
});

test('the attack timer uses the actual attack interval and clears when stopped or idle',()=>{
  const widths=[];
  const c={fillRect(x,y,w){widths.push(w);}};
  const h={attack:3,interval:.5};
  cadence(c,h,3.25,20,80,70);
  assert.equal(widths.at(-1),35);
  cadence(c,h,3.5,20,80,70);
  assert.equal(widths.at(-1),70);
  widths.length=0;
  cadence(c,h,4,20,80,70);
  cadence(c,{...h,holdFire:true},3.25,20,80,70);
  assert.deepEqual(widths,[]);
});
