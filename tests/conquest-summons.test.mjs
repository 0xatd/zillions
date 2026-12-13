import assert from 'node:assert/strict';
import test from 'node:test';
import { Game } from '../src/game.js';
import { CONQUEST_ID, levelById, SIM_DT } from '../src/config.js';
import { TerrainField } from '../src/terrain.js';
import { updateSpells } from '../src/hero-spells.js';
import { stateHash } from '../src/lockstep-hash.js';

const level = levelById(CONQUEST_ID);
const map = new TerrainField(level.seed, level.theme, level);
function field(key, saved = null) {
  const g = new Game(map, 'normal', [key, 'sven', 'sniper', 'lina'], saved,
    level.id, 'campaign', { rngSeed: 153 });
  if (saved) return g;
  Object.assign(g.hero, { x:30, z:40, level:4, facing:Math.PI / 2 });
  g._refreshHeroDerived(g.hero, false);
  g.events = [];
  return g;
}
const helpers = g => g.units.filter(u => !u.dead && u.temp && u.ownerHeroId === g.hero.id);

test('sentinels appear on reachable ground beside Aaron and their cues follow the actual landing', () => {
  for (const slot of [0, 3]) {
    const g = field('aaron');
    const [h, ally, foe] = g.heroes;
    // The east edge of this clearing is impassable for both spirit offsets.
    Object.assign(h, { x:19.5, z:22.5, hp:h.maxHp - 120 });
    Object.assign(ally, { x:18.5, z:22.5, hp:ally.maxHp - 40 });
    Object.assign(foe, { x:18.5, z:21.5, hp:foe.maxHp - 40 });
    assert.ok(g._safeTile(h.x,h.z) && !g._safeTile(h.x + 1.6,h.z));
    g.exec({ t:'cast', p:0, slot });
    const spirits = helpers(g);
    assert.equal(spirits.length, slot === 0 ? 1 : 2);
    for (const spirit of spirits) {
      assert.ok(g.clearStride(h, spirit.x, spirit.z));
      assert.deepEqual([spirit.holdX, spirit.holdZ], [spirit.x, spirit.z]);
      assert.equal(spirit.ownerSeat, 0);
    }
    const cue = g.events.find(e => e.type === 'summon');
    assert.deepEqual(cue.spirits, spirits.map(({id,x,z}) => ({id,x,z})));
    if (slot === 0) assert.deepEqual([cue.x, cue.z], [spirits[0].x, spirits[0].z]);
    else {
      const mend = g.events.find(e => e.type === 'mend');
      assert.deepEqual(mend.recipients.map(({id,heal}) => [id,heal]), [[h.id,72],[ally.id,40]]);
      assert.equal(foe.hp, foe.maxHp - 40);
    }
  }
});

test('Vanguard does not cross an occupied cell between two open formation points', () => {
  const g = field('draco'), h = g.hero, landing = {x:30.95, z:40};
  g.occ[40 * map.size + 31] = 99;
  assert.ok(g._safeTile(landing.x + 1.1, landing.z));
  assert.equal(g.clearStride(landing, landing.x + 1.1, landing.z), false);
  g.exec({ t:'cast', p:0, slot:1, ...landing });
  updateSpells(g, h, .6);
  const scouts = helpers(g);
  assert.equal(scouts.length, 2);
  for (const scout of scouts) assert.ok(g.clearStride(landing, scout.x, scout.z));
});

test('temporary troops retain their owner, remaining lifetime and individual stats through a replay save', () => {
  for (const [key,slot] of [['aaron',0], ['aaron',3], ['draco',1]]) {
    const g = field(key);
    g.exec({ t:'cast', p:0, slot, x:33, z:40 });
    for (let i = 0; i < 20; i++) g.update(SIM_DT);
    const copy = field(key, JSON.parse(JSON.stringify(g.snapshot())));
    assert.equal(stateHash(copy), stateHash(g), key);
    const helper = helpers(copy)[0];
    assert.ok(helper, key);
    for (const prop of ['ownerHeroId','expireT']) {
      const old = helper[prop];
      helper[prop]++;
      assert.notEqual(stateHash(copy), stateHash(g), key + ' ' + prop);
      helper[prop] = old;
    }
    const stats = helper.def;
    helper.def = { ...stats, dmg:stats.dmg + 1 };
    assert.notEqual(stateHash(copy), stateHash(g), key + ' damage');
    helper.def = stats;
    for (const match of [g,copy]) for (let i = 0; i < 60; i++) match.update(SIM_DT);
    assert.equal(stateHash(copy), stateHash(g), key);
  }
});
