import test from 'node:test';
import assert from 'node:assert/strict';
import { rykusRiflePose } from '../src/rykus-animation.js';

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
