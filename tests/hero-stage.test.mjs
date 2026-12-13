import test from 'node:test';
import assert from 'node:assert/strict';
import '../scripts/resolve-three.mjs';
import { HEROES } from '../src/config.js';
import { bannerHero } from '../src/briarford.js';

const THREE = await import('three');
const { stageEffects } = await import('../src/hero-stage-effects.js');

test('Hall casts and attack previews use two bounded surfaces and release them on every switch', () => {
  const stage = new THREE.Scene();
  const pivot = new THREE.Group();
  for (const name of ['socket_muzzle', 'socket_ability']) {
    const socket = new THREE.Group();
    socket.name = name;
    socket.position.set(.43, 1.24, .71);
    pivot.add(socket);
  }
  for (const def of Object.values(HEROES)) {
    const hero = bannerHero(def);
    const preference = { matches:false };
    const effects = stageEffects(stage, pivot, hero, null, preference);
    assert.equal(effects.sound(true), false);
    effects.update('idle', 0, {});
    assert.equal(stage.children.length, 0);
    const check = () => {
      assert.equal(stage.children.length, 2);
      let drawn = 0;
      for (const m of stage.children) {
        const n = m.geometry.drawRange.count;
        assert.ok(n < m.geometry.attributes.position.count);
        drawn += n;
        for (const a of Object.values(m.geometry.attributes)) {
          assert.ok(a.array.subarray(0, n * a.itemSize).every(Number.isFinite), def.key);
        }
      }
      assert.ok(drawn > 0, def.key);
    };
    for (const a of hero.abilities) {
      if (a.passive) continue;
      effects.start('cast', a.key);
      for (const t of [.27,.49,.82]) {
        pivot.rotation.y = t * 5;
        effects.update('cast', t, { skill:a.key, cast:1-t });
        check();
      }
    }
    effects.start('attack');
    effects.update('attack', .12, { charge:.71 });
    check();
    preference.matches = true;
    effects.update('attack', .26, { recovery:.87 });
    check();
    effects.update('idle', 2, {});
    assert.ok(stage.children.every(m => !m.visible));
    effects.dispose();
    assert.equal(stage.children.length, 0);
  }
});
