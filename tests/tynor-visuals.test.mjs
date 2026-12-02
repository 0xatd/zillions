import '../scripts/resolve-three.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
const { Matrix4, PerspectiveCamera, Scene, Vector3 } = await import('three');
const { clearTynorCues, syncTynorCues } = await import('../src/tynor-visuals.js');

test('Tynor marks and an active seam get distinct pooled cues and honor sight', () => {
  const app = { scene: new Scene(), map: { groundY: () => 1 }, camera: new PerspectiveCamera() };
  const hero = {
    def: { abilities: [{ range: 13 }] },
    spells: {
      fractures: { 1: 12, 2: 12, 3: 9, 4: 12 },
      effects: [{ key: 'faultline', slot: 0, x: 23, z: 30, dx: 1, dz: 0, radius: 1.25, remaining: 10 }],
    },
  };
  const game = {
    time: 10, heroes: [hero],
    zombies: [
      { id: 1, x: 24, z: 30, hp: 50, def: { scale: 1 } },
      { id: 2, x: 40, z: 30, hp: 50, def: { scale: 1 } },
      { id: 3, x: 24, z: 28, hp: 50, def: { scale: 1 } },
      { id: 4, x: 24, z: 32, hp: 0, dead: true, def: { scale: 1 } },
    ],
  };
  syncTynorCues(app, game, hero, x => x < 30);
  const { marks, seams, tips } = app._tynorCues;
  assert.equal(marks.count, 1);
  assert.equal(seams.count, 1);
  assert.equal(tips.count, 1);
  const pose = new Matrix4();
  marks.getMatrixAt(0, pose);
  const position = new Vector3().setFromMatrixPosition(pose);
  assert.equal(position.x, 24);
  assert.ok(position.y > 2.6, 'the mark is above its target');
  tips.getMatrixAt(0, pose);
  assert.equal(position.setFromMatrixPosition(pose).x, 23);
  seams.getMatrixAt(0, pose);
  assert.ok(position.setFromMatrixPosition(pose).x < 23, 'the seam extends behind its moving tip');

  const retained = app._tynorCues;
  game.time = 13;
  hero.spells.effects = [];
  syncTynorCues(app, game, hero, () => true);
  assert.equal(app._tynorCues, retained);
  assert.equal(marks.count, 0);
  assert.equal(seams.count, 0);
  clearTynorCues(app);
  assert.equal(app.scene.children.length, 0);
  assert.equal(app._tynorCues, null);
});
