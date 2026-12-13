import assert from 'node:assert/strict';
import test from 'node:test';
import { Game } from '../src/game.js';
import { CONQUEST_ID, HEROES, SIM_DT, levelById } from '../src/config.js';
import { TerrainField } from '../src/terrain.js';
import { unitBuffMod } from '../src/combat-buffs.js';
import {
  applySpellAttackImpact, rollSpellAttack, spellAfterAttack, spellRank, spellState, spellTarget, updateConquestSpells,
} from '../src/hero-spells.js';
import { castInLane } from '../src/conquest-combat-ai.js';
import { abilityCooldown, heroAbilityEntries, setAbilityCooldown } from '../src/hero-abilities.js';
import { stateHash } from '../src/lockstep-hash.js';

const level = levelById(CONQUEST_ID);
const map = new TerrainField(level.seed, level.theme, level);
const fresh = (keys, save) => new Game(map, 'normal', keys, save, level.id, 'campaign', { rngSeed: 31341 });
const restore = g => fresh(g.heroKeys, JSON.parse(JSON.stringify(g.snapshot())));
const place = (actor, x, z = 40) => Object.assign(actor, { x, z });
function arena(key, partner = 'alexander') {
  const g = fresh([key, partner, 'sven', 'tynor']);
  g.units = [...g.heroes];
  g.zombies = [];
  for (const [i, hero] of g.heroes.entries()) {
    place(hero, [30, 32, 33, 35][i]);
    hero.level = 4;
    g._refreshHeroDerived(hero, false);
    spellState(hero);
    hero.cooldown = 100;
    g.exec({ t:'hhalt', k:'hold', p:i });
  }
  g.events = [];
  return g;
}
function cast(g, slot, aim = g.heroes[2]) {
  g.exec({ t:'cast', slot, p:0, id:aim.id, x:aim.x, z:aim.z });
  assert.ok(abilityCooldown(g.hero, slot) > 0, g.hero.key + ' accepted ' + slot);
}
function tick(g, n) {
  for (let i = 0; i < n; i++) g.update(SIM_DT);
}

test('Briarford grants veteran finishers without moving old actions or changing base heroes', () => {
  for (const key of ['scott', 'danny', 'john', 'turtle']) {
    const g = arena(key), h = g.hero;
    assert.equal(HEROES[key].abilities, undefined);
    assert.equal(HEROES[key].trait, undefined);
    assert.deepEqual(heroAbilityEntries(h.def).map(e => e.slot), [0, 1, 3, 2]);
    assert.equal(h.def.ability.key, HEROES[key].ability.key);
    assert.deepEqual(g.heroUpgradeChoices(h).map(o => o.key), ['aura','passive1','passive2','ult']);
    h.level = 3;
    const target = g.heroes[2];
    g.exec({ t:'cast', p:0, slot:2, id:target.id, x:target.x, z:target.z });
    assert.equal(abilityCooldown(h, 2), 0);
    h.level = 4;
    cast(g, 2);
    tick(g, 4);
    const copy = restore(g);
    assert.equal(stateHash(copy), stateHash(g), key + ' save');
    for (const match of [copy, g]) tick(match, 195);
    assert.equal(stateHash(copy), stateHash(g), key + ' continuation');
  }
});

test('Scott charges a close shot once and projects shards past the target without hitting allies', () => {
  const g = arena('scott');
  const [hero, ally, target, behind] = g.heroes;
  place(ally, 35.1);
  place(behind, 35);
  const off = g._spawnZombie('brute', 34, 44, true);
  cast(g, 0);
  const shot = rollSpellAttack(g, hero, target, 62);
  assert.equal(shot.damage, 86);
  assert.equal(rollSpellAttack(g, hero, target, 62).damage, 62);
  spellAfterAttack(g, hero, target, shot.damage, hero, shot.onHit);
  assert.equal(behind.hp, behind.maxHp - 24);
  assert.equal(ally.hp, ally.maxHp);
  assert.equal(off.hp, off.maxHp);
  cast(g, 1, { x:31, z:40 });
  assert.equal(hero.spells.faultT, 4);
  updateConquestSpells(g, 4.1);
  assert.equal(rollSpellAttack(g, hero, target, 62).damage, 62);
});

test('Aftershock exposes a delayed rim that can be dodged by stepping into the center', () => {
  const g = arena('scott');
  const [, , core, overlap] = g.heroes;
  const rim = g._spawnZombie('brute', 37, 40, true);
  const leaves = g._spawnZombie('brute', 37, 40.7, true);
  cast(g, 2);
  updateConquestSpells(g, .24);
  assert.equal(core.hp, core.maxHp);
  updateConquestSpells(g, .05);
  assert.equal(core.hp, core.maxHp - 75);
  assert.equal(overlap.hp, overlap.maxHp - 75);
  place(leaves, 33);
  updateConquestSpells(g, .7);
  assert.equal(core.hp, core.maxHp - 75);
  assert.equal(overlap.hp, overlap.maxHp - 150);
  assert.equal(rim.hp, rim.maxHp - 75);
  assert.equal(leaves.hp, leaves.maxHp);
});

test('Danny leaves stealth on a legal Nightthorn and the next attack consumes Ambush', () => {
  const g = arena('danny'), [hero, ally, target] = g.heroes;
  cast(g, 0);
  g.exec({ t:'cast', slot:1, p:0, id:ally.id });
  assert.ok(hero.stealth);
  cast(g, 1);
  assert.equal(hero.stealth, false);
  const first = rollSpellAttack(g, hero, target, 34);
  assert.equal(first.damage, 70);
  assert.equal(rollSpellAttack(g, hero, target, 34).damage, 34);
  applySpellAttackImpact(g, target, first.onHit, hero.x, hero.z, hero);
  assert.ok(unitBuffMod(target, 'speed') < 0);
  const natural = arena('danny');
  cast(natural, 0);
  tick(natural, 95);
  assert.ok(natural.hero.spells.ambushT > 3);
});

test('Briar Snare spreads only from a living curse and retains pinned targets across restore', () => {
  for (const cursed of [true, false]) {
    const g = arena('danny'), [, ally, primary, second] = g.heroes;
    const guard = g._spawnZombie('brute', 33, 41, true);
    const troop = g._spawnUnit('soldier', 32, 41, null, 2);
    troop.maxHp = troop.hp = 150;
    cast(g, 1);
    if (!cursed) primary.killCount = 1;
    cast(g, 2);
    updateConquestSpells(g, .3);
    assert.ok(primary.hp <= primary.maxHp - 137);
    assert.equal(unitBuffMod(primary, 'root'), 1);
    assert.equal(ally.hp, ally.maxHp);
    assert.equal(secondaryLoss(second), cursed ? 68.5 : 0);
    assert.equal(secondaryLoss(guard), cursed ? 68.5 : 0);
    assert.equal(secondaryLoss(troop), cursed ? 68.5 : 0);
    const copy = restore(g);
    assert.equal(unitBuffMod(copy.heroes[3], 'root'), Number(cursed));
    tick(copy, 50);
    assert.equal(unitBuffMod(copy.heroes[2], 'root'), 0);
  }
  function secondaryLoss(unit) { return unit.maxHp - unit.hp; }
});

test('Shell Guard chooses an endangered allied hero over a troop and cannot refresh every tick', () => {
  const g = arena('turtle'), [hero, ally, foe] = g.heroes;
  const troop = g._spawnUnit('soldier', 31, 41, null, 0);
  ally.hp = ally.maxHp * .45;
  troop.hp = foe.hp = 1;
  updateConquestSpells(g, SIM_DT);
  assert.equal(unitBuffMod(ally, 'armor'), .15);
  assert.equal(unitBuffMod(foe, 'armor'), 0);
  assert.equal(unitBuffMod(troop, 'armor'), 0);
  ally.hp = ally.maxHp;
  updateConquestSpells(g, 1);
  assert.equal(unitBuffMod(troop, 'armor'), 0);
  assert.equal(hero.spells.shellT, 9);
  updateConquestSpells(g, 9);
  assert.equal(unitBuffMod(troop, 'armor'), .15);
  assert.deepEqual(g.events.filter(e => e.type === 'shieldproc' && e.abilityKey === 'shell_guard')
    .map(e => e.targetId), [ally.id, troop.id]);
});

test('Iron Circle follows Turtle and shields each friendly unit once, including later arrivals', () => {
  const g = arena('turtle'), [hero, ally, enemy] = g.heroes;
  const troop = g._spawnUnit('soldier', 36, 41, null, 0);
  cast(g, 2);
  updateConquestSpells(g, SIM_DT);
  assert.equal(ally.shieldHp, 45);
  assert.equal(hero.shieldHp, 45);
  assert.equal(enemy.shieldHp, 0);
  assert.equal(enemy.hp, enemy.maxHp - 12);
  assert.ok(!troop.shieldHp);
  const before = stateHash(g);
  ally.shieldHp = 0;
  assert.notEqual(stateHash(g), before);
  place(hero, 35);
  updateConquestSpells(g, 1);
  assert.equal(ally.shieldHp, 0);
  assert.equal(troop.shieldHp, 45);
  assert.deepEqual(g.events.filter(e => e.type === 'shieldproc' && e.abilityKey === 'iron_circle')
    .map(e => e.targetId), [hero.id, ally.id, troop.id]);
  const shielded = stateHash(g);
  troop.shieldHp = 0;
  assert.notEqual(stateHash(g), shielded);
});

test('Second Wind counts only basic hits and pays double inside the caster’s own brew', () => {
  for (const own of [true, false]) {
    const g = arena('john', 'john'), [hero, , target] = g.heroes;
    hero.hp = 50;
    g.exec({ t:'cast', slot:0, p:own ? 0 : 1 });
    for (let i = 0; i < 2; i++) spellAfterAttack(g, hero, target, 20);
    assert.equal(hero.hp, 50);
    spellAfterAttack(g, hero, target, 20);
    assert.equal(hero.hp, own ? 106 : 78);
    assert.equal(hero.spells.brewHits, 0);
    const heal = g.events.find(e => e.type === 'mend' && e.abilityKey === 'second_wind');
    assert.equal(heal.soaked, own ? true : undefined);
    assert.equal(heal.recipients[0].heal, own ? 56 : 28);
  }
});

test('Barrel Roll ends precisely at the selected point, mending allies only at impact', () => {
  const g = arena('john'), [hero, ally, rival, far] = g.heroes;
  place(ally, 36);
  place(far, 39);
  hero.hp = ally.hp = 1;
  cast(g, 2, { x:36, z:40 });
  updateConquestSpells(g, .35);
  assert.equal(ally.hp, 1);
  assert.equal(rival.hp, rival.maxHp - 102);
  assert.ok(unitBuffMod(rival, 'stun'));
  updateConquestSpells(g, .15);
  assert.equal(ally.hp, 64);
  assert.equal(hero.hp, 1);
  assert.equal(far.hp, far.maxHp);
  assert.equal(hero.spells.effects.length, 0);
});

test('Barrel Roll clamps a distant aim to the end of its path', () => {
  const g = arena('john');
  const h = g.hero, ab = h.def.abilities[2];
  const far = { x:70, z:40 };
  assert.deepEqual(spellTarget(g, h, ab, far), { x:h.x + ab.range, z:h.z });
  cast(g, 2, far);
  assert.equal(h.spells.effects[0].remaining, ab.range);
});

test('Coil Tide travels at a steady speed, marks once, lingers at the point and caps essence', () => {
  const g = arena('nightshed'), [hero, ally, rival, far] = g.heroes;
  const guard = g._spawnZombie('brute', 33, 41, true);
  const troop = g._spawnUnit('soldier', 33, 39, null, 2);
  place(far, 39);
  assert.equal(hero.def.abilities[0].name, 'Venom Fang');
  assert.equal(hero.def.abilities[1].name, 'Coil Tide');
  assert.equal(HEROES.nightshed.abilities[1].spell, 'blast');
  cast(g, 1, { x:38, z:40 });
  updateConquestSpells(g, .5);
  assert.equal(hero.spells.effects[0].x, 34);
  assert.equal(ally.hp, ally.maxHp);
  assert.equal(far.hp, far.maxHp);
  assert.equal(hero.spells.essence, 3);
  for (const u of [rival, guard, troop]) assert.ok(hero.spells.fractures[u.id] > g.time);
  updateConquestSpells(g, .6);
  assert.equal(hero.spells.effects[0].x, 38);
  assert.equal(far.hp, far.maxHp - 41);
  assert.equal(hero.spells.essence, 3);
  assert.equal(rival.hp, rival.maxHp - 41);
  cast(g, 0, far);
  updateConquestSpells(g, .5);
  assert.ok(!hero.spells.fractures[far.id]);
  assert.equal(far.hp, far.maxHp - 41 - 48 - 65 - 27);
  updateConquestSpells(g, 2.5);
  assert.equal(hero.spells.effects.length, 0);
});

test('Only Tynor changes the detonation by crossing a range band on this field', () => {
  for (const key of ['tynor','nightshed']) {
    const losses = [];
    for (const x of [30,24]) {
      const g = arena(key), [hero, , rival] = g.heroes;
      spellAfterAttack(g, hero, rival, 25);
      place(hero, x);
      cast(g, 0);
      updateConquestSpells(g, .8);
      losses.push(rival.maxHp - rival.hp);
    }
    assert.equal(losses[0] !== losses[1], key === 'tynor');
  }
});

test('veteran rivals use their finishers and a cornered Rykus spends Windstep on distance', () => {
  for (const key of ['john','danny','scott','turtle','sniper']) {
    const g = arena(key), [hero, ally, rival] = g.heroes;
    const slots = [];
    if (key !== 'sniper') {
      setAbilityCooldown(hero, 0, 1);
      setAbilityCooldown(hero, 1, 1);
    }
    castInLane(g, hero, 'normal', [hero, ally], [rival], cmd => {
      slots.push(cmd.slot);
      g.exec({ ...cmd, p:0 });
    });
    assert.deepEqual(slots, [key === 'sniper' ? 1 : 2]);
    assert.ok(abilityCooldown(hero, slots[0]) > 0);
    if (key === 'sniper') assert.ok(hero.x < 30);
  }
});

const veteranNames = ['scott', 'danny', 'turtle', 'john'];
test('veteran signature upgrades require levels 2, 4 and 6 and carry the finisher at 6, 8 and 10', () => {
  for (const key of veteranNames) {
    const g = arena(key), h = g.hero;
    const choice = () => g.heroUpgradeChoices(h).find(c => c.key === 'ult');
    for (const [rank, level] of [2, 4, 6].entries()) {
      h.level = level - 1;
      g._refreshHeroDerived(h);
      assert.equal(choice().requiredLevel, level, key);
      g.exec({ p:0, t:'heroUpgrade', key:'ult' });
      assert.equal(choice().rank, rank);
      h.level = level;
      g.exec({ p:0, t:'heroUpgrade', key:'ult' });
      assert.equal(choice().rank, rank + 1);
      assert.equal(spellRank(h, 0), rank + 1);
    }
    h.upgrades.aura = 0;
    h.upgrades.passive1 = 3;
    assert.equal(spellRank(h, 1), 0);
    for (const [rank, level] of [4, 6, 8, 10].entries()) {
      h.level = level;
      assert.equal(spellRank(h, 2), rank, key);
      assert.equal(spellRank(h, 0), level === 4 ? 2 : 3);
    }
    g._refreshHeroDerived(h);
    cast(g, 2);
    const effect = h.spells.effects.at(-1);
    assert.ok(effect.damage > h.def.abilities[2].damage[2], key);
    assert.ok(abilityCooldown(h, 2) < h.def.abilities[2].cd[2], key);
    const copy = restore(g);
    assert.equal(stateHash(copy), stateHash(g), key + ' save');
    for (const match of [g, copy]) tick(match, 40);
    assert.equal(stateHash(copy), stateHash(g), key);
  }
});

test('every signature investment changes actual effects without a second damage multiplier', () => {
  for (const key of veteranNames) for (let rank = 0; rank <= 3; rank++) {
    const g = arena(key), hero = g.hero;
    hero.level = 6;
    hero.upgrades.ult = rank;
    g._refreshHeroDerived(hero, false);
    const soldier = g._spawnUnit('soldier', 31, 40, null, 2);
    const guard = g._spawnZombie('brute', 31, 40, true);
    soldier.hp = soldier.maxHp = guard.hp = guard.maxHp = 1000;
    cast(g, 0);
    if (key === 'scott') {
      assert.equal(1000 - soldier.hp, [140, 180, 225, 275][rank]);
      assert.equal(1000 - guard.hp, [350, 450, 560, 690][rank]);
      assert.equal(guard.stunT, [.8, 1, 1.15, 1.3][rank]);
    } else if (key === 'turtle') {
      assert.equal(hero.fortifyT, [3, 3.5, 4, 4.5][rank]);
      assert.equal(hero.fortifyArmor, [.3, .4, .5, .6][rank]);
      assert.equal(hero.fortifyThorns, [.25, .35, .45, .55][rank]);
    } else if (key === 'danny') {
      assert.equal(hero.weaveDmg, [50, 95, 145, 205][rank]);
      assert.equal(hero.weaveT, [3, 3.5, 4, 4.5][rank]);
    } else {
      assert.equal(1000 - soldier.hp, [75, 120, 175, 240][rank]);
      assert.equal(g.brews[0].t, 4 + rank);
      g._updateBrews(SIM_DT);
      assert.ok(Math.abs(unitBuffMod(soldier, 'speed') + .4 + rank * .05) < 1e-8);
      assert.ok(Math.abs(guard.slowMul - 1 - unitBuffMod(soldier, 'speed')) < 1e-8);
    }
  }
});

test('the third passive investment still improves the veteran combat trait', () => {
  for (const key of veteranNames) for (let rank = 0; rank <= 3; rank++) {
    const g = arena(key), [hero, ally, target] = g.heroes;
    hero.upgrades.passive2 = rank;
    g._refreshHeroDerived(hero, false);
    assert.equal(spellRank(hero, 3), rank, key);
    if (key === 'turtle') {
      ally.hp = 10;
      updateConquestSpells(g, SIM_DT);
      assert.equal(unitBuffMod(ally, 'armor'), [.15, .2, .25, .3][rank]);
    } else if (key === 'john') {
      hero.hp = 10;
      for (let i = 0; i < 3; i++) spellAfterAttack(g, hero, target, 10);
      assert.equal(hero.hp, 10 + [28, 39, 53, 70][rank]);
    } else {
      cast(g, 0);
      if (key === 'danny') cast(g, 1);
      const bonus = key === 'scott' ? [24, 33, 45, 60] : [36, 50, 68, 90];
      assert.equal(rollSpellAttack(g, hero, target, 30).damage, 30 + bonus[rank]);
    }
  }
});
