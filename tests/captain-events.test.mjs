import assert from 'node:assert/strict';
import test from 'node:test';
import { CONQUEST_ID, levelById, SIM_DT } from '../src/config.js';
import { Game } from '../src/game.js';
import { TerrainField } from '../src/terrain.js';
import { stateHash } from '../src/lockstep-hash.js';
import { updateSpells } from '../src/hero-spells.js';
import { tickHeroProjectiles, updateHeroAttack } from '../src/hero-attacks.js';

const level = levelById(CONQUEST_ID);
function arena(key, snapshot = null) {
  const field = new Game(new TerrainField(level.seed, level.theme, level), 'normal',
    [key, 'aaron', 'sven', 'john'], snapshot, level.id, 'campaign', { rngSeed: 43151 });
  if (!snapshot) {
    Object.assign(field.hero, { x: 30, z: 40, level: 6 });
    Object.assign(field.heroes[2], { x: 33, z: 40 });
    field.events = [];
  }
  return field;
}

test('each field cue keeps the casting seat, spell key and resolved aim point', () => {
  for (const [key, slot, type] of [
    ['scott', 0, 'spellhit'], ['aaron', 0, 'summon'], ['sniper', 1, 'stride'],
    ['tiger', 1, 'groundstrike'], ['john', 1, 'brewzone'], ['aaron', 1, 'mend'],
  ]) {
    const game = arena(key);
    const hero = game.hero;
    const ab = hero.def.abilities[slot];
    game.exec({ t: 'cast', p: 0, slot, x: 33, z: 40 });
    updateSpells(game, hero, .75);
    const cue = game.events.find(e => e.type === type);
    const cast = game.events.find(e => e.type === 'cast');
    assert.deepEqual([cast.targetX, cast.targetZ], [ab.target === 'point' ? 33 : 30, 40], key);
    for (const event of [cast, cue]) {
      assert.ok(event, key + ' ' + type);
      assert.deepEqual([event.heroId, event.heroKey, event.slot, event.abilityKey], [hero.id, key, slot, ab.key]);
    }
    if (type === 'spellhit') assert.equal(cue.damage, game.heroes[2].maxHp - game.heroes[2].hp);
  }
});

test('an in-flight projectile retains its release duration and lands exactly once across restore', () => {
  const game = arena('sniper');
  const target = game.heroes[2];
  for (let i = 0; i < 18 && !game.hero.attackShots.length; i++) {
    updateHeroAttack(game, game.hero, SIM_DT, 1, target);
  }
  const release = game.events.find(e => e.type === 'herorelease');
  tickHeroProjectiles(game, game.hero, SIM_DT);
  const restored = arena('sniper', JSON.parse(JSON.stringify(game.snapshot())));
  for (const match of [game, restored]) {
    const [shot] = match.hero.attackShots;
    assert.equal(shot.duration, release.duration);
    assert.ok(shot.t > 0 && shot.t < shot.duration);
    tickHeroProjectiles(match, match.hero, .5);
    tickHeroProjectiles(match, match.hero, .5);
    assert.equal(match.events.filter(e => e.type === 'heroimpact').length, 1);
    assert.ok(match.heroes[2].hp < target.maxHp);
  }
  assert.equal(stateHash(game), stateHash(restored));
});
