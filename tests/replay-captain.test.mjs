import assert from 'node:assert/strict';
import test from 'node:test';
import { castOrders, nextCastOrder } from '../src/replay-captain.js';
import { HEROES } from '../src/config.js';
import { bannerHero } from '../src/briarford.js';
import { heroAbilitySlot } from '../src/hero-abilities.js';

test('Watch chapters follow the chosen seat, recorded slot and frame', () => {
  const log = [
    [4,{t:'cast'}], [12,{t:'horder',p:2}], [16,{t:'cast',slot:2,p:3}],
    [16,{t:'cast',slot:2,p:2}], [16,{t:'cast',slot:2,p:2}],
    [20,{t:'cast',slot:3,p:2}], [450,{t:'cast',slot:2,p:2}],
  ];
  const copy = structuredClone(log);
  assert.deepEqual(castOrders(log,0,0),[4]);
  assert.deepEqual(castOrders(log,2,0),[]);
  assert.deepEqual(castOrders(log,2,heroAbilitySlot(bannerHero(HEROES.sven),3)),[16,450]);
  assert.deepEqual(log,copy);
});

test('next spell order advances during pre-roll and wraps after the last order', () => {
  const frames = [12,135,890];
  assert.equal(nextCastOrder([],0),null);
  assert.equal(nextCastOrder(frames,0),12);
  assert.equal(nextCastOrder(frames,2,12),135);
  assert.equal(nextCastOrder(frames,104,135),135);
  assert.equal(nextCastOrder(frames,105,135),890);
  assert.equal(nextCastOrder(frames,135),890);
  assert.equal(nextCastOrder(frames,890),12);
  assert.equal(nextCastOrder(frames,920),12);
});
