import test from 'node:test';
import assert from 'node:assert/strict';
import { HeroCameraEdge } from '../src/hero-camera.js';

test('aiming in a scrolling margin is distinct from a deliberate edge pan', () => {
  const edge = new HeroCameraEdge();
  const pan = (x,time) => edge.pan({x,y:340},1280,720,time).panX;
  assert.equal(pan(1260,0),0);
  assert.equal(pan(1260,100),0);
  edge.commit({x:1260,y:340,in:true});
  assert.equal(pan(1262,2300),0);
  assert.equal(pan(1278,2450),0);
  assert.ok(pan(1278,2600)>.9);
  assert.ok(pan(1278,3100)>.9);
  assert.equal(pan(2,3102),0);
  assert.ok(pan(2,3260)<-.9);
  edge.reset();
  assert.equal(pan(2,3420),0);
  assert.equal(pan(100,3580),0);
  assert.equal(pan(2,3780),0);
});
