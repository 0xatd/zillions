import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Game } from '../src/game.js';
import { TerrainField } from '../src/terrain.js';
import { HEROES, CONQUEST_ID, levelById, SIM_DT } from '../src/config.js';
import { fieldTeam } from '../src/briarford.js';
import { heroAbilityEntries, heroAbilityUnlocked, setAbilityCooldown, abilityCooldown } from '../src/hero-abilities.js';
import { preparePractice, refillPractice } from '../src/hero-practice.js';

test('all twenty practice leaders can use every action without touching the next match', () => {
  const level = levelById(CONQUEST_ID);
  const map = new TerrainField(level.seed, level.theme, level);
  for (const key of Object.keys(HEROES)) {
    const lineup = fieldTeam([{ k:key }], 'normal');
    const start = () => new Game(map, 'normal', lineup, null, level.id, 'campaign', { rngSeed:9217 });
    const game = start(), h = game.hero;
    const spawn = [h.x, h.z];
    game.inputLog = [];
    preparePractice(game);
    assert.equal(game.inputLog, null);
    assert.notDeepEqual([h.x, h.z], spawn);
    assert.ok(game.heroes.every(hero => hero.level === 4));
    assert.ok(!game.events.length);
    for (const { slot } of heroAbilityEntries(h.def)) {
      assert.ok(heroAbilityUnlocked(h, slot), key + ' ' + slot);
      setAbilityCooldown(h, slot, 20);
    }
    h.hp = 3;
    h.spells.mana = 0;
    if (h.def.ability.charges) h.spells.charges[0] = { count:0, t:18 };
    refillPractice(h);
    assert.equal(h.hp, h.maxHp);
    assert.equal(h.spells.mana, h.def.mana || 0);
    if (h.def.ability.charges) assert.equal(h.spells.charges[0].count, h.def.ability.charges);
    for (const { slot } of heroAbilityEntries(h.def)) assert.equal(abilityCooldown(h, slot), 0);
    game.update(SIM_DT);
    assert.throws(() => preparePractice(game), /fresh Conquest/);
    const fresh = start();
    assert.equal(fresh.hero.level, 1);
    assert.deepEqual([fresh.hero.x, fresh.hero.z], spawn);
  }
});
