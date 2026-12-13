import test from 'node:test';
import assert from 'node:assert/strict';
import { CONQUEST_ID, HEROES, levelById, xpForLevel } from '../src/config.js';
import { Game } from '../src/game.js';
import { TerrainField } from '../src/terrain.js';
import { heroAbilityEntries, heroAbilityUnlocked, abilityRequiredLevel, abilityCooldown } from '../src/hero-abilities.js';
import { spellRank, spellState } from '../src/hero-spells.js';
import { spellStateForBar } from '../src/spell-bar.js';

const level = levelById(CONQUEST_ID);
const map = new TerrainField(level.seed, level.theme, level);
function arena(key, snapshot = null) {
  const g = new Game(map, 'normal', [key, 'aaron', 'sven', 'turtle'], snapshot,
    level.id, 'campaign', { rngSeed: 42842 });
  if (!snapshot) {
    Object.assign(g.hero, { x: 30, z: 40 });
    Object.assign(g.heroes[2], { x: 32, z: 40 });
    spellState(g.hero);
    g.events = [];
  }
  return g;
}

test('every captain learns a second action by level 2 and a finisher at level 4 on their own key', () => {
  for (const [key, base] of Object.entries(HEROES)) {
    const before = structuredClone(base);
    const game = arena(key);
    const hero = game.hero;
    const entries = heroAbilityEntries(hero.def);
    const active = entries.filter(({ ability }) => !ability.passive);
    const fourActive = ['alexander', 'tiger', 'aaron'].includes(key);
    assert.equal(hero.def.ability, hero.def.abilities[0], key);
    assert.equal(entries.length, 4, key);
    assert.equal(active.length, fourActive ? 4 : 3, key);
    assert.deepEqual(active.map(({ ability }) => abilityRequiredLevel(ability)),
      fourActive ? [1, 1, 2, 4] : [1, 2, 4], key);
    if (base.abilities) {
      assert.deepEqual(entries.map(e => e.slot), heroAbilityEntries(base).map(e => e.slot), key);
    }
    const finish = active.at(-1);
    for (let lvl = 1; lvl <= 4; lvl++) {
      const ready = active.filter(e => heroAbilityUnlocked(hero, e.slot));
      assert.equal(ready.length, (fourActive ? 1 : 0) + (lvl < 2 ? 1 : lvl < 4 ? 2 : 3), key);
      for (const entry of active) {
        const bar = spellStateForBar(hero, entry);
        const unlocked = ready.includes(entry);
        assert.equal(bar.state, unlocked ? 'ready' : 'locked', key);
        if (unlocked) continue;
        const { x, z, id } = game.heroes[2];
        game.exec({ t:'cast', p:0, slot:entry.slot, x, z, id });
        assert.equal(abilityCooldown(hero, entry.slot), 0, key);
        assert.equal(hero.spells.mana, hero.def.mana || 0, key);
        assert.equal(game.events.some(e => e.type === 'cast'), false, key);
      }
      if (lvl < 4) game.addXp(hero, xpForLevel(lvl));
    }
    const { x, z, id } = game.heroes[2];
    game.exec({ t:'cast', p:0, slot:finish.slot, x, z, id });
    assert.ok(abilityCooldown(hero, finish.slot) > 0, key);
    assert.ok(game.events.some(e => e.type === 'cast' && e.key === finish.ability.key), key);
    assert.deepEqual(base, before, key + ' campaign kit mutated');
  }
});

test('a saved higher rank cannot bypass the level 6 and 8 milestones for a field finisher', () => {
  for (const key of Object.keys(HEROES)) {
    const hero = arena(key).hero;
    const slot = heroAbilityEntries(hero.def).filter(e => !e.ability.passive).at(-1).slot;
    Object.assign(hero.upgrades, { ult: 3, passive2: 3 });
    for (const level of [4, 5, 6, 7, 8]) {
      hero.level = level;
      assert.equal(spellRank(hero, slot), level < 6 ? 0 : level < 8 ? 1 : 2, key);
    }
  }
});
