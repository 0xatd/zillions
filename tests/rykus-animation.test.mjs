import test from 'node:test';
import assert from 'node:assert/strict';
import { rykusCarryPose, rykusRiflePose } from '../src/rykus-animation.js';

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
