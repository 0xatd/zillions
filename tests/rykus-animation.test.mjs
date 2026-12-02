import test from 'node:test';
import assert from 'node:assert/strict';
import { RYKUS_SHIN, RYKUS_THIGH, rykusCarryPose, rykusRiflePose, rykusWalkPose } from '../src/rykus-animation.js';

test('Rykus braces into aim and recovers to a neutral rifle stance', () => {
  const neutral = { y: 0, z: 0, pitch: 0, roll: 0, armPitch: 0 };
  assert.deepEqual(rykusRiflePose('aim', 0), neutral);
  assert.ok(rykusRiflePose('aim', .8).armPitch < rykusRiflePose('aim', .2).armPitch);
  assert.ok(rykusRiflePose('aim', 1).pitch > 0);
  assert.ok(rykusRiflePose('recoil', 0).pitch < 0);
  assert.ok(rykusRiflePose('recoil', .42).pitch > 0);
  assert.deepEqual(rykusRiflePose('recoil', 1), neutral);
  assert.ok(rykusRiflePose('rail', 0).pitch < rykusRiflePose('recoil', 0).pitch);
  assert.deepEqual(rykusRiflePose('rail', 1), neutral);
});

test('Rykus bends the swing knee while the supporting boot stays level', () => {
  function bootHeight(leg, drop) {
    return RYKUS_THIGH + RYKUS_SHIN - drop -
      RYKUS_THIGH * Math.cos(leg.hip) - RYKUS_SHIN * Math.cos(leg.hip + leg.knee);
  }
  for (let i = 0; i < 100; i++) {
    const phase = i / 100;
    const { left, right, drop } = rykusWalkPose({ phase, blend: 1 });
    const support = phase < .60 ? left : right;
    assert.ok(Math.abs(bootHeight(support, drop)) < 1e-6);
    assert.ok(Math.abs(support.hip + support.knee + support.ankle) < 1e-6);
  }
  const stride = rykusWalkPose({ phase: .80, blend: 1 });
  assert.ok(bootHeight(stride.left, stride.drop) > .16);
  assert.ok(stride.left.knee < stride.right.knee - .4);
  const reduced = rykusWalkPose({ phase: .80, blend: 1 }, true);
  assert.ok(bootHeight(reduced.left, reduced.drop) < .09);
  const idle = rykusWalkPose({ phase: .80, blend: 0 });
  assert.ok(Object.values(idle.left).every(angle => Math.abs(angle) < 1e-6));
});


test('Rykus transfers chest weight to each step and returns to the combat stance', () => {
  const left = rykusCarryPose({ phase: .25, blend: 1, bank: 0 });
  const right = rykusCarryPose({ phase: .75, blend: 1, bank: 0 });
  assert.ok(left.yaw > .2 && right.yaw < -.2);
  assert.ok(left.roll < -.1 && right.roll > .1);
  const reduced = rykusCarryPose({ phase: .25, blend: 1 }, { reduced: true });
  assert.equal(reduced.yaw, left.yaw / 2);
  for (const input of [rykusCarryPose({ phase: .25, blend: 1 }, { combat: true }), rykusCarryPose({ phase: .75, blend: 0 })]) {
    assert.ok(Object.values(input).every(value => value === 0));
  }
});
