import '../scripts/resolve-three.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
const { Scene } = await import('three');
const { clearRykusFields, syncRykusFields } = await import('../src/rykus-presentation.js');

test('a deployed field persists in the scene after the caster is removed or killed', () => {
  const app = { scene: new Scene(), map: { groundY: () => 0 } };
  const field = { key: 'shrapnel', x: 18, z: 23, radius: 4, delay: .4, t: 10 };
  const hero = { dead: false, spells: { effects: [field] } };
  syncRykusFields(app, [hero], () => true, 1);
  const boundary = app.scene.getObjectByName('microdrone-field');
  assert.ok(boundary.visible);
  assert.equal(boundary.geometry.drawRange.count, 48);

  hero.dead = true;
  field.delay = 0;
  syncRykusFields(app, [hero], () => true, 2);
  assert.equal(boundary.parent, app.scene);
  assert.ok(boundary.visible);
  assert.equal(boundary.geometry.drawRange.count, 60);

  syncRykusFields(app, [hero], () => false, 2);
  assert.equal(boundary.visible, false);
  clearRykusFields(app);
  assert.equal(boundary.parent, null);
});
