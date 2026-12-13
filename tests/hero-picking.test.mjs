import test from 'node:test';
import assert from 'node:assert/strict';
import '../scripts/resolve-three.mjs';
const { orderPulse, silhouetteDistance } = await import('../src/order-feedback.js');

test('a hero can be selected at their head, chest or boots as the camera turns', () => {
  for (const [dx, dy] of [[0,-34],[5,-40],[-4,-22],[1,-12]]) {
    for (const at of [-1.15,-.5,0,.5,1.15]) {
      assert.ok(silhouetteDistance(dx*at, dy*at, dx, dy) < 26);
    }
    assert.ok(silhouetteDistance(0, 0, dx, dy) < silhouetteDistance(dx,dy,dx,dy));
    assert.ok(silhouetteDistance(52,0,dx,dy) >= 26);
  }
  assert.ok(silhouetteDistance(21,0,0,-13,true)<26);
  assert.ok(silhouetteDistance(21,0,0,-13,false)>26);
});

test('order feedback has a stationary low motion setting and fades cleanly', () => {
  assert.equal(orderPulse(.7,true).size,orderPulse(.1,true).size);
  assert.ok(orderPulse(.7,false).size>orderPulse(.4,false).size);
  assert.equal(orderPulse(.7,true).opacity,1);
  assert.equal(orderPulse(-.01,true).opacity,0);
});
