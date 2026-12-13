import test from 'node:test';
import assert from 'node:assert/strict';
import { Game } from '../src/game.js';
import { HEROES } from '../src/config.js';
import { bannerHero } from '../src/briarford.js';
import { heroAbilityEntries } from '../src/hero-abilities.js';
import { growthChoices, currentStrength } from '../src/spell-growth.js';
import { SPELL_UPGRADE_KEYS } from '../src/hero-spells.js';

const game = Object.create(Game.prototype);
const leader = (key, rank = 0) => ({
  key, def:bannerHero(HEROES[key]), level:10, mods:{},
  upgrades:Object.fromEntries(SPELL_UPGRADE_KEYS.map(k => [k,rank])),
});
const options = h => growthChoices(game,h,game.heroUpgradeChoices(h));

test('every field upgrade names a benefit and preserves saved keys in displayed spell order', () => {
  for (const key of Object.keys(HEROES)) for (const rank of [0,1]) {
    const h = leader(key, rank);
    const choices = options(h);
    const entries = heroAbilityEntries(h.def);
    assert.equal(choices.length, 4);
    for (const [index, c] of choices.entries()) {
      assert.ok(c.gains.length, key + ' ' + c.name);
      assert.doesNotMatch(c.gains.join('/'), /undefined|NaN|Infinity/);
      if (h.def.legacyUpgrades) continue;
      const {slot, ability} = entries[index];
      assert.equal(c.key, SPELL_UPGRADE_KEYS[slot]);
      assert.equal(c.spell, ability.key);
      assert.equal(c.name, ability.name);
      assert.equal(c.position, index);
      assert.equal(c.requiredLevel, ability.rankLevels[rank + 1]);
    }
  }
});

test('Rykus, Rowan and Iska show the right effect at the purchased rank', () => {
  assert.deepEqual(options(leader('sniper'))[1].gains, ['Bonus 20 → 50','Stun 0.2s → 0.3s']);
  const rowan = leader('rowan');
  assert.deepEqual(options(rowan)[0].gains, ['Damage 58 → 84','Root 1s → 1.2s','Cooldown 6s → 5.5s']);
  rowan.upgrades.aura++;
  assert.deepEqual(currentStrength(rowan,heroAbilityEntries(rowan.def)[0]), ['Damage 84','Root 1.2s']);
  assert.deepEqual(options(leader('iska',1))[2].gains, ['Duration 4s → 5s','Slow 22% → 29%']);
});
