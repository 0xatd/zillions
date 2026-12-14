import assert from 'node:assert/strict';
import test from 'node:test';
import { CONQUEST_ID, DODGE_IFRAMES, SIM_DT, levelById } from '../src/config.js';
import { Game } from '../src/game.js';
import { stateHash } from '../src/lockstep-hash.js';
import { guestCommand } from '../src/multiplayer-command.js';
import { TerrainField } from '../src/terrain.js';

const level = levelById(CONQUEST_ID);
const map = new TerrainField(level.seed, level.theme, level);
const match = (key, snapshot = null) => new Game(map, 'normal', [key, 'alexander', 'vesper', 'turtle'],
  snapshot, level.id, 'campaign', { rngSeed: 124 });
const tick = (g, n = 1) => { for (let i = 0; i < n; i++) g.update(SIM_DT); };
const attack = (g, { x, z, id }) => g.exec({ t:'horder', p:0, k:'attack', x, z, id });
const march = g => attack(g, { x:47, z:40.5 });
const halt = (g, k) => g.exec({ t:'hhalt', p:0, k });
const ticks = duration => Math.ceil((duration - 1e-8) / SIM_DT);

// Full simulation ticks on the middle road. Leave both players in control,
// with no incidental troops, incoming attacks or pre-existing cooldowns.
function road(key, distance = 1) {
  const g = match(key);
  g.zombies = [];
  g.units = g.heroes.slice();
  for (let p = 0; p < 4; p++) g.exec({ t:'hhalt', p, k:'stop' });
  Object.assign(g.hero, { x:30, z:40.5, cooldown:0 });
  Object.assign(g.heroes[2], { x:30 + distance, z:40.5 });
  g.events.length = 0;
  return g;
}

test('confirming a contact or holding ground preserves the current swing and attack rate', () => {
  for (const key of ['sniper', 'turtle', 'vesper']) {
    const releases = [];
    for (const intent of ['uninterrupted', 'pursue', 'hold']) {
      const g = road(key), [h, , rival] = g.heroes;
      march(g);
      const times = [];
      for (let i = 0; i < 60; i++) {
        if (i >= 4 && intent === 'pursue') attack(g, rival);
        if (i >= 4 && intent === 'hold') halt(g, 'hold');
        tick(g);
        if (h.attackSerial > times.length) times.push(g.steps);
      }
      assert.ok(rival.hp < rival.maxHp && times.length >= 2, key + ' ' + intent);
      assert.equal(h.orderId, intent === 'pursue' ? rival.id : null);
      if (intent === 'hold') assert.equal(h.orderKind, 'hold');
      releases.push(times);
    }
    assert.deepEqual(releases[1], releases[0], key + ' pursue');
    assert.deepEqual(releases[2], releases[0], key + ' hold');
  }
});

test('a fresh target requires its own windup and Stop still cancels at the last tick', () => {
  const g = road('sniper'), [h, , rival, other] = g.heroes;
  Object.assign(other, { x:32, z:40.5 });
  march(g);
  tick(g, 5);
  assert.equal(h.attack.id, rival.id);
  attack(g, other);
  assert.equal(h.attack, null);
  tick(g);
  assert.equal(h.attack.id, other.id);
  assert.equal(h.attack.t, h.attack.duration);
  tick(g, ticks(h.attack.duration) - 1);
  assert.equal(h.attackSerial, 0);
  halt(g, 'stop');
  tick(g, 12);
  assert.equal(h.attack, null);
  assert.equal(h.attackSerial, 0);
});

test('shots against rivals and camp guards get their full flight after a JSON rejoin', () => {
  for (const [key, distance, guard] of [['sniper', 2], ['sniper', 8], ['vesper', 6], ['vesper', 5, true]]) {
    const g = road(key, distance);
    if (guard) g.heroes[2].x = 55;
    const target = guard ? g._spawnZombie('walker', 30 + distance, 40.5, true) : g.heroes[2];
    attack(g, target);
    for (let i = 0; i < 30 && !g.hero.attackSerial; i++) tick(g);
    const release = g.events.find(e => e.type === 'herorelease' && e.fromId === g.hero.id);
    assert.equal(release.targetId, target.id);
    assert.equal(g.hero.attackShots[0].t, release.duration);
    const peer = match(key, JSON.parse(JSON.stringify(g.snapshot())));
    const frames = ticks(release.duration);
    for (const run of [g, peer]) run.exec({ t:'horder', p:0, k:'move', x:24, z:40.5 });
    for (let frame = 1; frame <= frames; frame++) {
      for (const run of [g, peer]) {
        tick(run);
        const impacts = run.events.filter(e => e.type === 'heroimpact' && e.fromId === run.hero.id);
        assert.equal(impacts.length, frame === frames ? 1 : 0, key + ' frame ' + frame);
        if (frame === frames) assert.equal(impacts[0].targetId, target.id);
      }
      assert.equal(stateHash(peer), stateHash(g), key + ' frame ' + frame);
    }
  }
});

test('a guest dodge is resolved on impact, from the last immune tick to the first vulnerable one', () => {
  const window = ticks(DODGE_IFRAMES);
  for (const age of [1, window, window + 1]) {
    const g = road('sniper', 10), [h, , target] = g.heroes;
    attack(g, target);
    for (let i = 0; i < 30 && !h.attackSerial; i++) tick(g);
    const flight = ticks(h.attackShots[0].duration);
    assert.ok(flight > window);
    tick(g, flight - age);
    g.exec(guestCommand({ t:'dodge', x:1, z:0 }, 2, 4, g));
    assert.equal(g.events.find(e => e.type === 'dodge').heroId, target.id);
    tick(g, age);
    const avoided = age <= window;
    const [hit] = g.events.filter(e => e.type === 'heroimpact' && e.targetId === target.id);
    assert.equal(hit.damage === 0, avoided);
    assert.equal(target.hp === target.maxHp, avoided);
    assert.equal(g.events.some(e => e.type === 'evade' && e.dodgeId === target.id), avoided);
    assert.ok(target.dodgeT > 0, 'the tail of the roll is vulnerable');
  }
});

test('non-damaging and passive evades never signal a successful dodge', () => {
  const g = road('sniper'), h = g.hero;
  h.mods.evadeChance = 1;
  g._damageUnit(h, 55);
  g.exec({ t:'dodge', p:0, x:-1, z:0 });
  g._damageUnit(h, 0);
  const evades = g.events.filter(e => e.type === 'evade');
  assert.equal(evades.length, 2);
  assert.ok(evades.every(e => !('dodgeId' in e)));
});
