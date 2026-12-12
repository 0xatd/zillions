import test from 'node:test';
import assert from 'node:assert/strict';
import { CONQUEST_ID, SIM_DT, levelById } from '../src/config.js';
import { CAPTURE_SECONDS, WAVE_SECONDS, advanceConquest } from '../src/conquest.js';
import { Game } from '../src/game.js';
import { TerrainField } from '../src/terrain.js';
import { stateHash } from '../src/lockstep-hash.js';
import { castleSideResult } from '../src/castle-relations.js';

const level = levelById(CONQUEST_ID);
function start(roster = 'sniper', snap = null) {
  return new Game(new TerrainField(level.seed, level.theme, level), 'normal', roster,
    snap, level.id, 'campaign', { rngSeed: 123456 });
}

test('Conquest fixes sides, drops outside advantages and shares two Keeps', () => {
  const game = start([{ k: 'sniper', camp: { level: 22, relics: ['targeting_optic'] }, team: 3 }, 'draco']);
  assert.deepEqual(game.castleRelations.sides, [0, 0, 1, 1]);
  assert.deepEqual(game.computerSeats, { 2: 'normal', 3: 'normal' });
  assert.deepEqual(game.relics, []);
  assert.strictEqual(game.hqFor(0), game.hqFor(1));
  assert.strictEqual(game.hqFor(2), game.hqFor(3));
  assert.notEqual(game.hqFor(0), game.hqFor(2));
  for (const [seat, hero] of game.heroes.entries()) {
    assert.equal(hero.level, 1);
    assert.equal(game.stanceFor(seat), 'attack');
    assert.ok(game.units.some(u => u.ownerSeat === seat && !u.hero));
  }
  game._damageBuilding(game.hqFor(3), 99999);
  game.update(SIM_DT);
  assert.deepEqual(castleSideResult(game.castleRelations).winners, [0, 1]);
  assert.equal(game.over, true);
});

test('Guards and opponents deny capture, a clear hold reinforces now and on each wave', () => {
  const g = start();
  const post = g.conquest.sites[0];
  const enter = h => { h.x = post.x; h.z = post.z; };
  const guests = () => g.units.filter(u => u.conquestPost === 0);
  enter(g.heroes[0]);
  advanceConquest(g, CAPTURE_SECONDS);
  assert.equal(post.owner, null);
  g.zombies = g.zombies.filter(z => !post.guardIds.includes(z.id));
  advanceConquest(g, CAPTURE_SECONDS - 1);
  assert.equal(post.progress, 4);
  enter(g.heroes[2]);
  advanceConquest(g, 1);
  assert.equal(post.contested, true);
  assert.equal(post.progress, 0);
  g.heroes[2].x = 60;
  advanceConquest(g, CAPTURE_SECONDS);
  assert.equal(post.owner, 0);
  assert.equal(guests().length, 2);
  advanceConquest(g, WAVE_SECONDS);
  assert.equal(guests().length, 4);
  g.heroes[0].x = 20;
  enter(g.heroes[2]);
  advanceConquest(g, CAPTURE_SECONDS);
  assert.equal(post.owner, 1);
  assert.deepEqual(g.conquest.captures, [1, 1]);
  assert.deepEqual(g.conquest.reinforcements, [4, 2]);
  assert.ok(guests().slice(-2).every(u => u.ownerSeat >= 2));
});
