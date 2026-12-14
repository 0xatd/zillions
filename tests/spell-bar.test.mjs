import test from 'node:test';
import assert from 'node:assert/strict';
import { castSlot } from '../src/combat-input.js';
import { HEROES } from '../src/config.js';
import { bannerHero } from '../src/briarford.js';
import { heroAbilityEntries } from '../src/hero-abilities.js';
import { abilityKeyLabel, defaultBinds } from '../src/keybinds.js';
import { spellEmblem } from '../src/spell-emblems.js';
import { spellHelp, spellStateForBar } from '../src/spell-bar.js';

function leader(key) {
  const def = bannerHero(HEROES[key]);
  return { key, def, level: 1, spells: { mana: def.mana, charges: {}, effects: [] } };
}

test('every Briarford kit has authored, distinguishable silhouettes', () => {
  const emblems = new Map();
  for (const hero of Object.values(HEROES)) {
    const entries = heroAbilityEntries(bannerHero(hero));
    const seen = new Set();
    for (const { ability } of entries) {
      const { svg, fallback } = spellEmblem(hero.key, ability.key);
      assert.equal(fallback, false, hero.key + ' ' + ability.key);
      assert.equal(seen.has(svg), false, hero.key + ' repeats an emblem');
      seen.add(svg);
      emblems.set(ability.key, svg);
    }
  }
  assert.equal(new Set(emblems.values()).size, emblems.size);
  assert.equal(spellEmblem('future', 'unknown').fallback, true);
});

test('Rykus uses display keys but simulation slots for unlocks, cooldowns and aim', () => {
  const hero = leader('sniper');
  const [q, w, , r] = heroAbilityEntries(hero.def);
  const binds = { ...defaultBinds(), ability4: 'f' };
  assert.equal(abilityKeyLabel(binds, r.position), 'F');
  assert.equal(r.slot, 2);
  assert.equal(spellStateForBar(hero, r).meta, 'Level 4');
  assert.deepEqual(HEROES.sniper.abilities[2].rankLevels, [6,9,12]);
  assert.equal(spellStateForBar(hero, w).meta, 'Level 2');
  assert.equal(spellStateForBar(hero, q, 0).state, 'aiming');
  hero.level = 4;
  const passive = spellStateForBar(hero, w);
  assert.ok(passive.disabled);
  assert.equal(passive.state, 'passive');
  const aim = spellStateForBar(hero, r, 2);
  assert.equal(aim.state, 'aiming');
  assert.equal(spellHelp(hero, r, aim).type, 'Visible enemy');
  hero.abilityCds = [0, 0, 10];
  hero.spells.effects.push({ slot: 2, delay: 1 });
  assert.equal(spellStateForBar(hero, r).state, 'channel');
  hero.spells.effects.length = 0;
  const cooling = spellStateForBar(hero, r);
  assert.equal(cooling.timer, '10s');
  assert.equal(cooling.progress, 50);
  assert.equal(spellStateForBar(hero, q).state, 'ready');
});

test('a short cast lock never masks the next charge and mana warnings update', () => {
  const hero = leader('sniper');
  const [q] = heroAbilityEntries(hero.def);
  const full = spellStateForBar(hero, q);
  assert.equal(full.count, 3);
  assert.match(spellHelp(hero, q, full, true).note, /Quick cast on/);
  assert.match(spellHelp(hero, q, full, true, false).note, /Watching/);
  const charge = hero.spells.charges[0] = { count: 0, t: 17.5 };
  hero.abilCd = .2;
  const empty = spellStateForBar(hero, q);
  assert.equal(empty.timer, '18s');
  assert.equal(empty.progress, 50);
  assert.ok(empty.disabled);
  hero.abilCd = 0;
  charge.count = 1;
  assert.equal(spellStateForBar(hero, q).disabled, false);
  hero.spells.mana = 70.8;
  const low = spellStateForBar(hero, q);
  assert.equal(low.state, 'low');
  assert.equal(spellHelp(hero, q, low).note, 'Need 5 more mana');
  hero.dead = true;
  assert.equal(spellStateForBar(hero, q).state, 'down');
});

test("Mira's embers show the remaining window without replacing the stack count", () => {
  const hero = leader('lina');
  const entry = heroAbilityEntries(hero.def).find(e => e.ability.key === 'fiery_soul');
  Object.assign(hero.spells,{ soul:7, soulT:3.1 });
  const state = spellStateForBar(hero,entry);
  assert.equal(state.counter.badge,'7/7');
  assert.equal(state.counter.full,true);
  assert.match(spellHelp(hero,entry,state).facts,/7\/7 embers · 4s left/);
  hero.spells.soulT = hero.spells.soul = 0;
  const expired = spellStateForBar(hero,entry);
  assert.equal(expired.counter.badge,'0/7');
  assert.doesNotMatch(spellHelp(hero,entry,expired).facts,/left/);
});

test('the fourth key unlocks a finisher at level four for every Conquest hero', () => {
  for (const key of Object.keys(HEROES)) {
    const hero = leader(key);
    const ult = heroAbilityEntries(hero.def)[3];
    assert.equal(ult.position,3,key);
    assert.equal(abilityKeyLabel(defaultBinds(),ult.position),'R',key);
    assert.equal(castSlot('ability4',false,hero.def),ult.slot,key);
    assert.ok(!ult.ability.passive,key);
    assert.equal(spellStateForBar(hero,ult).meta,'Level 4',key);
    hero.level=4;
    assert.equal(spellStateForBar(hero,ult).state,'ready',key);
    assert.equal(ult.ability.key,hero.def.abilities[ult.slot].key,key);
  }
  for (const key of ['tynor','axe','sven','lina','draco']) {
    assert.equal(castSlot('ability4',false,bannerHero(HEROES[key])),2);
    assert.equal(castSlot('ability4',false,HEROES[key]),3);
  }
});
