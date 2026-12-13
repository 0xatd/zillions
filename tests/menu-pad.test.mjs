import test from 'node:test';
import assert from 'node:assert/strict';
import { menuPadEdge } from '../src/menu-pad.js';

function press(previous, keys, axes = []) {
  const buttons = [];
  for (const key of keys) buttons[key] = { pressed:true };
  return menuPadEdge({ buttons, axes }, previous);
}

test('confirm and back require fresh edges, including after a battle', () => {
  const first = press(undefined, [0]);
  assert.equal(first.action, 'accept');
  assert.ok(!press(first.state, [0]).action);
  const end = press(null, [0,1]);
  assert.ok(!end.action);
  assert.ok(!press(end.state, [0,1]).action);
  const released = press(end.state, []);
  assert.equal(press(released.state, [1]).action, 'back');
  assert.equal(press(released.state, [0]).action, 'accept');
});

test('a simultaneous direction and confirm cannot change focus and press the new target', () => {
  const both = press(undefined, [13,0]);
  assert.equal(both.action, 'down');
  assert.ok(!press(both.state, [0]).action);
  assert.equal(press(undefined, [1,0]).action, 'back');
  assert.equal(press(undefined, [], [-1,0]).action, 'left');
  assert.equal(press(undefined, [], [0,-1]).action, 'up');
  assert.equal(press(undefined, [15]).action, 'right');
  assert.ok(!press(undefined, [], [.1,-.2]).action);
});
