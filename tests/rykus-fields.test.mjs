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

test('visible active fields show descending drones and interior ground flashes', () => {
  const app = { scene: new Scene(), map: { groundY: () => 0 }, motionPreference: { matches: false } };
  const field = { key: 'shrapnel', x: 18, z: 23, radius: 4, delay: .4, t: 10 };
  const hero = { spells: { effects: [field] } };
  syncRykusFields(app, [hero], () => true, 1);
  const descent = app.scene.getObjectByName('microdrone-descent');
  const flash = app.scene.getObjectByName('microdrone-ground-flash');
  assert.equal(descent.count, 0);
  assert.equal(flash.count, 0);

  field.delay = 0;
  field.t = 9.5;
  syncRykusFields(app, [hero], () => true, 2);
  assert.ok(descent.count > 0 && flash.count > 0);
  assert.ok(descent.count + flash.count <= 5);

  syncRykusFields(app, [hero], (x, z) => x === 18 && z === 23, 2);
  assert.equal(descent.count, 0);
  assert.equal(flash.count, 0);

  app.motionPreference.matches = true;
  syncRykusFields(app, [hero], () => true, 2);
  assert.equal(descent.count, 0);
  assert.ok(flash.count > 0 && flash.count <= 2);
  clearRykusFields(app);
  assert.equal(app.scene.children.length, 0);
});
