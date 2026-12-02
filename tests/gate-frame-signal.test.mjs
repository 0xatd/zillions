import '../scripts/resolve-three.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
const { Color, Float32BufferAttribute, Group } = await import('three');
const { setGateFrameSignal } = await import('../src/building-art.js');
const { buildCardHtml } = await import('../src/build-panel.js');

test('gate lamps reuse the merged glow and recolor only the selected vertex range', () => {
  const mesh = new Group();
  const colors = new Float32BufferAttribute([
    1, 0, 0,  .5, .5, .5,  .5, .5, .5,  0, 0, 1,
  ], 3);
  mesh.userData.gateFrameSignal = { ranges: [[1, 3]], colors };
  const expected = open => {
    const col = new Color(open ? 0x8af2d8 : 0xffba62);
    return Array.from(new Float32Array([col.r, col.g, col.b, col.r, col.g, col.b]));
  };
  setGateFrameSignal(mesh, false);
  assert.deepEqual(Array.from(colors.array.slice(3, 9)), expected(false));
  const version = colors.version;
  setGateFrameSignal(mesh, false);
  assert.equal(colors.version, version, 'a steady gate does not upload colors again');
  setGateFrameSignal(mesh, true);
  assert.deepEqual(Array.from(colors.array.slice(3, 9)), expected(true));
  assert.deepEqual(Array.from(colors.array.slice(0, 3)), [1, 0, 0]);
  assert.deepEqual(Array.from(colors.array.slice(9)), [0, 0, 1]);
  assert.equal(mesh.children.length, 0);
});

test('gate cards distinguish shared defenses from closed rival-mode doors', () => {
  const card = { title: 'Gate', kind: 'plot', plotId: 4, plotKind: 'wall', tier: 1, gateOpen: false };
  assert.match(buildCardHtml(card), /Gate closed/);
  assert.match(buildCardHtml({ ...card, gateAdmitsAllies: true }), /Gate defended · allies can pass/);
});
