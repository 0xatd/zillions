import test from 'node:test';
import assert from 'node:assert/strict';
import { advanceAttackPose, advanceHeroLocomotion, applyHeroLegPose } from '../src/hero-locomotion.js';

const hero = (x = 0, facing = 0, moving = true) => ({ x, z: 0, facing, moving, def: { speed: 4 } });
const dt = 1 / 60;

test('fractional simulation time animates grips between ticks without predicting a release', () => {
  const unit = Object.freeze({attack:Object.freeze({duration:.24,t:.14})});
  const draw = advanceAttackPose(null,unit,dt);
  const half = advanceAttackPose(draw,unit,dt,dt);
  const next = advanceAttackPose(half,{attack:{duration:.24,t:.14-2*dt}},dt);
  assert.ok(Math.abs(half.charge-(draw.charge+next.charge)/2)<1e-9);
  assert.deepEqual(advanceAttackPose(half,unit,0,dt),half);
  const end = advanceAttackPose(half,{attack:{duration:.24,t:.004}},dt,dt);
  assert.ok(end.charge>half.charge && end.charge<1);
  const cancel = advanceAttackPose(end,{},dt,dt);
  assert.equal(cancel.charge,end.charge);
  assert.equal(cancel.recovery,0);
  assert.ok(cancel.attackWeight<1);
  const released = Object.freeze({attackRecovery:.16});
  const follow = advanceAttackPose(null,released,dt);
  for(const hz of [60,90,120,144]) {
    const at = 1/hz;
    const landing = advanceAttackPose(follow,released,at,at);
    assert.ok(Math.abs(landing.recovery-(.16-at)/.24)<1e-9);
    assert.deepEqual(advanceAttackPose(landing,released,0,at),landing);
    assert.deepEqual(advanceAttackPose(landing,{},at,at),advanceAttackPose(landing,{},at));
  }
});

test('changing orders lowers an unfinished draw without advancing it to release', () => {
  const draw = Object.freeze({ attack:{ duration:.25, t:.10 } });
  const move = Object.freeze({ attack:null, attackRecovery:0 });
  let pose = advanceAttackPose(null,draw,dt);
  assert.equal(pose.charge,.6);
  assert.deepEqual(advanceAttackPose(pose,move,0),pose);
  for (let i=1; i<=6; i++) {
    const next = advanceAttackPose(pose,move,dt);
    assert.ok(next.attackWeight < pose.attackWeight);
    assert.equal(next.charge,pose.charge);
    assert.equal(next.recovery,0);
    pose = next;
  }
  assert.equal(advanceAttackPose(pose,move,dt),null);
  const restarted = advanceAttackPose(pose,draw,dt);
  assert.equal(restarted.attackWeight,1);
});

test('a landed strike can finish the same motion over a new order at different refresh rates', () => {
  const carry = advanceAttackPose(null,{ attackRecovery:.20 },dt);
  for (const fps of [30,60,120]) {
    let pose = carry;
    for (let i=0; i<fps/10; i++) pose = advanceAttackPose(pose,{},1/fps);
    assert.ok(Math.abs(pose.recovery-.1/.24)<1e-9);
    assert.equal(pose.charge,0);
    assert.equal(advanceAttackPose(pose,{},.11),null);
  }
});

test('confirmed distance drives alternating support and swing through intermittent simulation samples', () => {
  let state = null;
  let leftLift = 0, rightLift = 0;
  for (let frame = 0; frame < 90; frame++) {
    const unit = hero(Math.floor(frame / 2) * 4 / 30);
    state = advanceHeroLocomotion(state, unit, dt);
    assert.ok(state.legs.left.planted || state.legs.right.planted);
    assert.equal(unit.facing, 0);
    leftLift = Math.max(leftLift, state.legs.left.lift);
    rightLift = Math.max(rightLift, state.legs.right.lift);
  }
  assert.ok(leftLift > .08 && rightLift > .08);
  const x = state.x;
  const phase = state.phase;
  for (let frame = 0; frame < 60; frame++) state = advanceHeroLocomotion(state, hero(x, 0, false), dt);
  assert.ok(state.blend < .001);
  assert.ok(Math.abs(state.phase - phase) < .25);
  assert.ok(Math.abs(state.legs.left.pitch) < .001 && Math.abs(state.legs.right.pitch) < .001);
});

test('turns ease across the heading seam while aim and warps align immediately', () => {
  const initial = 3.10, desired = -3.10;
  let state = advanceHeroLocomotion(null, hero(0, initial), dt);
  state = advanceHeroLocomotion(state, hero(.06, desired), dt);
  assert.ok(state.yaw > initial && state.yaw < Math.PI);
  state = advanceHeroLocomotion(state, hero(.12, desired), dt, { aim: true });
  assert.equal(state.yaw, desired);
  state = advanceHeroLocomotion(state, hero(22, 1), dt);
  assert.equal(state.yaw, 1);
  assert.equal(state.blend, 0);
});

test('articulated leg pose preserves authored pivots and accommodates forward axes', () => {
  const limbs = { legL: { position: { y: .8 }, rotation: { x: .1 } } };
  const legs = { left: { pitch: -.4, lift: .08 } };
  applyHeroLegPose(limbs, legs, -1);
  assert.equal(limbs.legL.rotation.x, .5);
  assert.ok(Math.abs(limbs.legL.position.y - .88) < 1e-9);
  applyHeroLegPose(limbs, { left: { pitch: 0, lift: 0 } }, -1);
  assert.equal(limbs.legL.rotation.x, .1);
  assert.equal(limbs.legL.position.y, .8);
});
