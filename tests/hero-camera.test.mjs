import test from 'node:test';
import assert from 'node:assert/strict';
import { rainFraming, stepAimPan, frameConquest, HeroCameraEdge } from '../src/hero-camera.js';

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

test('a manual spell holds still for a short approach, then gradually follows on a long walk',()=>{
  const aimPanGain = (...args) => stepAimPan(...args,true,1/30).gain;
  assert.equal(aimPanGain(0,0,32,1.7),0);
  assert.equal(aimPanGain(1.1,-2,32,1.7),0);
  assert.equal(aimPanGain(0,3.2,47,1.7),0);
  assert.ok(Math.abs(aimPanGain(3,-4,47,1.7)-.36)<1e-8);
  const portrait=aimPanGain(2,1,32,.45);
  assert.ok(portrait>0&&portrait<1);
});

test('a cast or cancel keeps a second click stable, then fully resumes follow at any frame rate',()=>{
  for (const fps of [20,30,60,144]) {
    const dt = 1/fps, k = 1 - Math.exp(-6*dt);
    let dx = 3.2;
    let {margin} = stepAimPan(dx,0,37,1.7,true,dt);
    for (let frame=1; frame<=fps*2; frame++) {
      const pan = stepAimPan(dx,0,37,1.7,false,dt,margin);
      assert.ok(pan.margin<=margin);
      margin = pan.margin;
      const motion = dx * k * pan.gain;
      assert.ok(motion>=0 && motion/dt<=5.01);
      dx -= motion;
      if (frame*dt<=.07) assert.ok(3.2-dx<.1);
      if (frame*dt>=.65) assert.equal(margin,0);
    }
    assert.ok(dx<.001);
  }
  // Stepping back under the center removes all offset. No drift on
  // the next movement command, even if the previous spell was just cast.
  const {margin} = stepAimPan(0,0,37,1.7,false,1/60,3.2);
  assert.equal(stepAimPan(1,0,37,1.7,false,1/60,margin).gain,1);
});

test('portrait framing clears upgrades and keeps pick rays on the projected world point after rotation',async()=>{
  await import('../scripts/resolve-three.mjs');
  const { PerspectiveCamera, Vector3, Raycaster, Plane } = await import('three');
  const camera = new PerspectiveCamera(30,1,.5,600);
  camera.position.set(40,36,71);
  camera.lookAt(40,0,40);
  camera.updateMatrixWorld();
  const ground = new Plane(new Vector3(0,1,0),0);
  for (const [w,h,active,lift] of [[320,568,true,62],[390,844,true,64],[844,390,true,0],
      [1440,840,true,0],[320,568,true,62],[320,568,false,0]]) {
    camera.aspect = w/h;
    camera.updateProjectionMatrix();
    frameConquest(camera,w,h,active);
    const foot = new Vector3(40,0,40).project(camera);
    assert.ok(Math.abs(h*(1-foot.y)/2 - (h/2-lift)) < 1e-5);
    const target = new Vector3(44,0,38);
    const pointer = target.clone().project(camera);
    const ray = new Raycaster();
    ray.setFromCamera(pointer,camera);
    assert.ok(ray.ray.intersectPlane(ground,new Vector3()).distanceTo(target)<1e-5);
  }
});

test('the countershot keeps Fen and his own rain in frame after a retreat', () => {
  const effects = [{key:'shrapnel',x:43}];
  const hero = {key:'sniper',x:31,spells:{effects}};
  assert.equal(rainFraming(hero,2.4,69,.46),2.4);
  effects.push({key:'windstep'});
  const shift = rainFraming(hero,2.4,69,.46);
  assert.ok(shift>5 && shift<6);
  assert.equal(rainFraming(hero,0,37,1.65),0);
  effects[1] = {key:'assassinate',channel:true};
  assert.equal(rainFraming(hero,2.4,69,.46),shift);
  effects[0].x = 19;
  assert.equal(rainFraming(hero,-2.4,69,.46),-shift);
  hero.moving = true;
  assert.equal(rainFraming(hero,2.4,69,.46),2.4);
});
