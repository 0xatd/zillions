import '../scripts/resolve-three.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
const { Matrix4, Scene, Vector3 } = await import('three');
const {
  clearNightshedEffects, queueNightshedEssence, queueNightshedImpact, syncNightshedEffects,
} = await import('../src/nightshed-visuals.js');

function fixture(reduced = false) {
  const app = { scene: new Scene(), map: { groundY: () => 0 }, motionPreference: { matches: reduced } };
  const hero = { id: 7, key: 'nightshed', x: 19, z: 8, def: { abilities: [{ range: 12 }] } };
  return { app, hero, game: { heroes: [hero] } };
}

function positions(mesh) {
  const matrix = new Matrix4();
  return Array.from({ length: mesh.count }, (_, i) => {
    mesh.getMatrixAt(i, matrix);
    return new Vector3().setFromMatrixPosition(matrix);
  });
}

test('essence wisps travel toward the visible hero with a bounded instance budget', () => {
  const { app, game } = fixture();
  const event = { heroId: 7, x: 10, z: 8, count: 3 };
  const visible = () => true;
  queueNightshedEssence(app, game, event, x => x > 11);
  assert.equal(app._nightshedEffects, undefined, 'hidden origin cannot seed a tracker');
  queueNightshedEssence(app, game, event, x => x < 16);
  assert.equal(app._nightshedEffects, undefined, 'hidden receiver cannot seed a tracker');
  queueNightshedEssence(app, game, event, visible);
  const fx = app._nightshedEffects;
  syncNightshedEffects(app, game, visible, .20);
  const earlier = positions(fx.embers).at(-1);
  syncNightshedEffects(app, game, visible, .34);
  const later = positions(fx.embers).at(-1);
  assert.ok(later.x > earlier.x + 2);
  assert.notEqual(later.z, earlier.z);
  syncNightshedEffects(app, game, x => x < 15, .06);
  assert.equal(fx.embers.count, 0, 'motes cannot trace to a hero once they leave sight');

  for (let i = 0; i < 30; i++) queueNightshedEssence(app, game, event, visible);
  syncNightshedEffects(app, game, visible, .22);
  assert.equal(fx.motes.length, 54);
  assert.equal(fx.embers.count, 54);
  syncNightshedEffects(app, game, visible, 1);
  assert.equal(fx.embers.count, 0);
  clearNightshedEffects(app);
  assert.equal(app.scene.children.length, 0);
});

test('Nightshed eruptions occupy only visible wave segments and impacts', () => {
  const { app, game, hero } = fixture(true);
  hero.spells = { effects: [{
    key: 'faultline', kind: 'wave', slot: 0, sx: 12, sz: 8,
    dx: 1, dz: 0, speed: 20, remaining: 4, radius: 1.25,
  }] };
  syncNightshedEffects(app, game, x => x < 18, .04);
  const fx = app._nightshedEffects;
  const vents = positions(fx.rifts);
  assert.ok(vents.length >= 2);
  assert.ok(vents.every(point => point.x < 18));
  assert.equal(fx.shards.count, fx.rifts.count, 'reduced motion retains one crystal per vent');
  hero.spells.effects = [];
  queueNightshedImpact(app, { x: 15, z: 8, crossedBand: true }, () => true);
  syncNightshedEffects(app, game, () => false, .03);
  assert.equal(fx.rifts.count, 0);
  syncNightshedEffects(app, game, () => true, .04);
  assert.ok(fx.rifts.count > 0);
  syncNightshedEffects(app, game, () => true, .30);
  assert.equal(fx.rifts.count, 0);
});
