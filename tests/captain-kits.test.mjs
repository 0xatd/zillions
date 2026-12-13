import assert from 'node:assert/strict';
import test from 'node:test';
import { HEROES, CONQUEST_ID, SIM_DT, levelById } from '../src/config.js';
import { TerrainField } from '../src/terrain.js';
import { Game } from '../src/game.js';
import { stateHash } from '../src/lockstep-hash.js';
import { heroAbilityEntries, abilityCooldown } from '../src/hero-abilities.js';
import {
  spellAfterAttack, spellManaCost, rollSpellAttack, applySpellAttackImpact, spellState, spellTarget,
  tauntTarget, updateConquestSpells,
} from '../src/hero-spells.js';
import { unitBuffMod } from '../src/combat-buffs.js';
import { castInLane } from '../src/conquest-combat-ai.js';

const keys = ['rowan', 'iska', 'corvin', 'torren', 'vesper', 'kesh'];
const level = levelById(CONQUEST_ID);
const map = new TerrainField(level.seed, level.theme, level);
const game = (heroes, snap = null) => new Game(map, 'normal', heroes, snap,
  level.id, 'campaign', { rngSeed: 2245 });
const restored = g => game(g.heroKeys, JSON.parse(JSON.stringify(g.snapshot())));
const place = (actor, x, z = 40) => Object.assign(actor, { x, z });
function arena(key, rival = 'sven', ally = 'alexander') {
  const g = game([key, ally, rival, 'draco']);
  g.units = [...g.heroes];
  g.zombies = [];
  for (const [seat, h] of g.heroes.entries()) {
    place(h, [30, 33, 35, 56][seat]);
    h.level = 4;
    g._refreshHeroDerived(h, false);
    spellState(h);
    h.cooldown = 100;
    g.exec({ t:'hhalt', k:'hold', p:seat });
  }
  g.events = [];
  return g;
}
function cast(g, slot, point = g.heroes[2], p = 0) {
  g.exec({ t:'cast', p, slot, x:point.x, z:point.z, id:point.id });
  assert.ok(abilityCooldown(g.heroes[p], slot) > 0, g.heroKeys[p] + ' cast ' + slot);
}
function tick(g, count) {
  for (let i = 0; i < count; i++) g.update(SIM_DT);
}
function targets(g, x = 34) {
  const rival = place(g.heroes[2], x);
  const troop = g._spawnUnit('soldier', x, 40.6, null, 2);
  const guard = g._spawnZombie('brute', x, 39.4, true);
  for (const unit of [rival, troop, guard]) unit.maxHp = unit.hp = 1000;
  return [rival, troop, guard];
}

test('six match kits have early actions, passive ranks and a level-four ultimate', () => {
  for (const key of keys) {
    const g = arena(key), h = g.hero;
    assert.equal(HEROES[key].name.toLowerCase(), key);
    assert.deepEqual(heroAbilityEntries(h.def).map(({slot}) => slot), [0, 1, 3, 2]);
    assert.ok(h.def.abilities[3].passive);
    h.level = 1;
    for (const slot of [1,2,3]) g.exec({ t:'cast', slot, p:0, id:g.heroes[2].id, x:35, z:40 });
    assert.equal(h.spells.mana, h.def.mana);
    assert.equal(h.spells.effects.length, 0);
    cast(g, 0);
    h.level = 2;
    cast(g, 1);
    assert.equal(abilityCooldown(h, 2), 0);
    h.level = 100;
    g._refreshHeroDerived(h);
    for (const choice of g.heroUpgradeChoices(h)) {
      g.upgradeHero(0, choice.key);
      g.upgradeHero(0, choice.key);
    }
    assert.equal(h.skillPoints, 0);
    assert.ok(Object.values(g.heroStats(h)).every(Number.isFinite));
  }
});

test('Rowan roots rival troops and captains without silencing them, then releases their orders', () => {
  const g = arena('rowan', 'torren');
  const [enemy, troop, guard] = targets(g);
  cast(g, 0);
  updateConquestSpells(g, .1);
  assert.equal(enemy.hp, 1000);
  updateConquestSpells(g, .1);
  assert.equal(enemy.hp, 1000 - 58 * (1 - enemy.def.armor));
  for (const target of [troop, guard]) assert.equal(target.hp, 942);
  for (const target of [enemy, troop]) {
    assert.equal(unitBuffMod(target, 'root'), 1);
    assert.equal(unitBuffMod(target, 'stun'), 0);
    assert.equal(g._moveActor(target, 1, 0, 4, .1), false);
  }
  assert.ok(g.hero.spells.effects[0].hit.includes(guard.id));
  assert.equal(unitBuffMod(g.heroes[1], 'root'), 0);
  g.exec({ t:'horder', k:'move', p:2, x:40, z:40 });
  g.dodgeRoll(2, 1, 0);
  g.exec({ t:'cast', p:2, slot:0, x:40, z:40 });
  assert.equal(enemy.dodgeT, 0);
  assert.equal(abilityCooldown(enemy, 0), 0);
  cast(g, 1, enemy, 2);
  tick(g, 10);
  assert.equal(enemy.x, 34);
  assert.equal(enemy.orderKind, 'move');
  assert.equal(guard.speedMul, 0);
  tick(g, 28);
  assert.ok(enemy.x > 34);
});

test('Rowan matures a patch once and overlapping flowers choose the strongest hit', () => {
  const g = arena('rowan'), h = g.hero;
  const [rival] = targets(g, 32);
  cast(g, 0);
  updateConquestSpells(g, .2);
  const seed = h.spells.effects[0];
  for (let i = 0; i < 5; i++) spellAfterAttack(g, h, rival, 25);
  assert.equal(seed.growth, 3);
  assert.ok(seed.radius > 3.5);
  const stages = g.events.filter(e => e.type === 'seedgrowth');
  assert.deepEqual(stages.map(e => e.growth), [1, 2]);
  for (const e of stages) {
    assert.deepEqual([e.heroId, e.heroKey, e.slot, e.abilityKey], [h.id, 'rowan', 3, 'deep_roots']);
    assert.deepEqual([e.x, e.z], [seed.x, seed.z]);
    assert.ok(Math.abs(e.radius - h.def.ability.radius - h.def.trait.growth * e.growth) < 1e-8);
  }
  updateConquestSpells(g, .3);
  updateConquestSpells(g, .3);
  assert.equal(rival.hp, 1000 - 58 * 2);
  cast(g, 1);
  updateConquestSpells(g, SIM_DT);
  assert.equal(rival.hp, 1000 - 58 * 2 - 52 - 3 * 14);
  assert.equal(g.heroes[1].hp, g.heroes[1].maxHp);
});

test('Rowan can plant and bloom in one input window, then feed a seed with Heartwood', () => {
  const g = arena('rowan'), [h, ally, rival] = g.heroes;
  ally.hp -= 200;
  cast(g, 0);
  cast(g, 1);
  cast(g, 2);
  updateConquestSpells(g, .14);
  assert.equal(rival.hp, rival.maxHp);
  updateConquestSpells(g, .1);
  assert.equal(rival.hp, rival.maxHp - 58 - 52 - 17);
  assert.equal(ally.hp, ally.maxHp - 200 + 22);
  updateConquestSpells(g, 2.1);
  assert.equal(h.spells.effects[0].growth, 3);
  assert.deepEqual(g.events.filter(e => e.type === 'seedgrowth').map(e => e.growth), [1, 2]);
});

test('Iska shatters only her own Chill and the mark expires without a second hit', () => {
  const g = arena('iska', 'sven', 'iska');
  const [h, ally] = g.heroes, enemies = targets(g);
  cast(g, 0);
  updateConquestSpells(g, .3);
  for (const u of enemies) assert.ok(h.spells.chill[u.id] > 0);
  cast(g, 1, enemies[0], 1);
  updateConquestSpells(g, .3);
  assert.equal(ally.spells.chill, undefined);
  assert.equal(unitBuffMod(enemies[0], 'stun'), 0);
  assert.equal(enemies[0].hp, 1000 - 65 - 45);
  cast(g, 1);
  updateConquestSpells(g, .3);
  assert.equal(enemies[0].hp, 1000 - 65 - 45 - 45 - 48);
  for (const u of enemies) {
    assert.ok(u.stunT > 0 || unitBuffMod(u, 'stun'));
    assert.equal(h.spells.chill[u.id], undefined);
  }
  const shot = rollSpellAttack(g, h, enemies[0], 33);
  applySpellAttackImpact(g, enemies[0], shot.onHit, h.x, h.z, h);
  spellAfterAttack(g, h, enemies[0], shot.damage);
  assert.ok(unitBuffMod(enemies[0], 'speed') < 0);
  assert.ok(h.spells.chill[enemies[0].id] > 0);
  g.time += 3.01;
  updateConquestSpells(g, .01);
  assert.equal(h.spells.chill[enemies[0].id], undefined);
});

test('Whiteout checks each pulse on its own clock and freezes only chilled enemies on the last', () => {
  const g = arena('iska');
  const [h, , rival, late] = g.heroes;
  cast(g, 2);
  updateConquestSpells(g, 2.5);
  assert.equal(rival.hp, rival.maxHp - 37 * 3);
  place(late, rival.x);
  updateConquestSpells(g, 2);
  assert.equal(rival.hp, rival.maxHp - 37 * 4);
  assert.equal(late.hp, late.maxHp - 37);
  assert.equal(unitBuffMod(rival, 'stun'), 1);
  assert.equal(unitBuffMod(late, 'stun'), 0);
  assert.equal(h.spells.effects.length, 0);
});

test('Corvin cuts the dash path, charges once and slashes before returning to the feather', () => {
  const g = arena('corvin'), h = g.hero;
  const [rival, troop, guard] = targets(g, 35);
  const off = g._spawnZombie('brute', 32, 42, true);
  cast(g, 0, {x:37, z:40});
  assert.equal(h.x, 36.5);
  updateConquestSpells(g, .1);
  for (const u of [rival, troop, guard]) assert.equal(u.hp, 939);
  assert.equal(off.hp, off.maxHp);
  assert.equal(rollSpellAttack(g, h, rival, 40).damage, 75);
  assert.equal(rollSpellAttack(g, h, rival, 40).damage, 40);
  cast(g, 1);
  assert.equal(h.x, 30);
  assert.ok(h.spells.quillT > 0);
  updateConquestSpells(g, .1);
  assert.equal(rival.hp, 939 - 59);
  assert.equal(off.hp, off.maxHp);
  assert.equal(h.spells.effects.length, 0);
});

test('Corvin cannot return through a new wall and Dusk Fall refreshes his dash only on a kill', () => {
  for (const lethal of [false, true]) {
    const g = arena('corvin'), [h, , rival] = g.heroes;
    cast(g, 0);
    updateConquestSpells(g, .1);
    const clear = g._safeTile.bind(g);
    g._safeTile = (x, z) => Math.floor(x) !== 32 && clear(x, z);
    cast(g, 1);
    assert.equal(h.x, 35);
    updateConquestSpells(g, .1);
    const before = rival.hp = lethal ? 190 : 380;
    cast(g, 2);
    updateConquestSpells(g, .1);
    assert.equal(rival.hp, before);
    updateConquestSpells(g, .1);
    assert.equal(!!rival.dead, lethal);
    assert.equal(abilityCooldown(h, 0) === 0, lethal);
    assert.equal(rival.hp, before - 106 - Math.min(110, (rival.maxHp - before) * .35));
  }
});

test('a forward Raven Step or Horn Rush keeps an ordered march to a post, including through restore', () => {
  for (const key of ['corvin', 'torren']) {
    const g = arena(key), h = g.hero;
    for (const foe of g.heroes.slice(2)) place(foe, 60);
    g.exec({ t:'horder', p:0, k:'attack', x:43, z:43 });
    cast(g, 0, { x:34, z:40 });
    assert.equal(h.x, 34);
    assert.deepEqual([h.orderKind, h.orderX, h.orderZ], ['attack', 43, 43], key);
    const copy = restored(g);
    assert.equal(stateHash(copy), stateHash(g));
    for (const match of [g, copy]) tick(match, 15);
    assert.ok(h.x > 34, key);
    assert.equal(stateHash(copy), stateHash(g));
    if (key === 'corvin') {
      cast(g, 1);
      assert.equal(h.x, 30);
      assert.equal(h.orderKind, null);
      tick(g, 8);
      assert.equal(h.x, 30);
    }
  }
});

test('retreats, sidesteps, overshoots and dashes off a pursuit end the previous march', () => {
  for (const key of ['corvin', 'torren']) {
    for (const mode of ['back', 'side', 'past', 'pursuit', 'move', 'raid']) {
      const g = arena(key), h = g.hero;
      const rival = place(g.heroes[2], 37);
      const order = { t:'horder', k:mode === 'move' ? 'move' : 'attack', p:0, x:40, z:40 };
      if (mode === 'pursuit') order.id = rival.id;
      if (mode === 'raid') order.rival = 2;
      if (mode === 'past') order.x = 32;
      g.exec(order);
      if (mode === 'pursuit') assert.equal(h.orderId, rival.id);
      else if (mode === 'raid') assert.equal(h.raidSeat, 2);
      else assert.equal(h.orderKind, order.k);
      const x = mode === 'back' ? 26 : mode === 'side' ? 30 : 34;
      cast(g, 0, { x, z:mode === 'side' ? 44 : 40 });
      assert.deepEqual([h.orderKind, h.orderId, h.orderX, h.orderZ, h.raidSeat],
        [null, null, null, null, null], key + ' ' + mode);
    }
  }
});

test('Corvin does not earn a fresh Quill or a phantom dash at his own feather', () => {
  const g = arena('corvin'), [h, , rival] = g.heroes;
  cast(g, 0);
  updateConquestSpells(g, SIM_DT);
  assert.equal(rollSpellAttack(g, h, rival, 40).damage, 75);
  place(h, 30);
  place(rival, 31);
  const hp = rival.hp;
  g.events.length = 0;
  cast(g, 1);
  updateConquestSpells(g, SIM_DT);
  assert.equal(rival.hp, hp - 59);
  assert.ok(!g.events.some(e => e.type === 'stride'));
  assert.ok(!h.spells.effects.some(e => e.kind === 'feather'));
  assert.equal(rollSpellAttack(g, h, rival, 40).damage, 40);
});

test('Torren charges through the line, gains capped armor and guards allies for a delayed counter', () => {
  const g = arena('torren'), [h, ally] = g.heroes;
  const enemies = targets(g);
  cast(g, 0, {x:45, z:40});
  assert.equal(h.x, 36);
  updateConquestSpells(g, SIM_DT);
  for (const u of enemies) {
    assert.equal(u.hp, 1000 - 67);
    assert.ok(unitBuffMod(u, 'stun') || u.stunT > 0);
  }
  assert.equal(unitBuffMod(h, 'armor'), .18);
  cast(g, 1);
  assert.equal(unitBuffMod(ally, 'armor'), .19);
  assert.equal(unitBuffMod(enemies[0], 'armor'), 0);
  g._damageUnit(h, 5, null, enemies[0], { spell:true });
  for (let i = 0; i < 2; i++) g._damageUnit(h, 5, null, enemies[0]);
  assert.equal(h.spells.effects[0].counters, 2);
  updateConquestSpells(g, 2.4);
  assert.equal(enemies[0].hp, 933);
  updateConquestSpells(g, .2);
  assert.equal(enemies[0].hp, 933 - 38 - 2 * 13);
});

test('Torren taunts captains, troops and guards but the final bell follows him', () => {
  const g = arena('torren'), h = g.hero;
  const [rival, troop, guard] = targets(g, 31);
  cast(g, 2);
  assert.equal(tauntTarget(g, rival), h);
  assert.equal(tauntTarget(g, troop), h);
  assert.equal(guard.targetU, h);
  place(h, 37);
  place(troop, 35);
  updateConquestSpells(g, 1.51);
  assert.equal(troop.hp, 881);
  assert.equal(guard.hp, 1000);
  assert.equal(rival.hp, 1000);
});

test('Vesper spends thread only on a valid stitch and heals allies while damaging foes at the same point', () => {
  const g = arena('vesper'), [h, ally] = g.heroes;
  const [rival, troop, guard] = targets(g);
  const friend = g._spawnUnit('soldier', 34, 40, null, 1);
  for (const unit of [friend, ally]) unit.hp = 1;
  for (let i = 0; i < 4; i++) spellAfterAttack(g, h, rival, 20);
  g.exec({ t:'cast', p:0, slot:0, x:70, z:40 });
  assert.equal(h.spells.thread, 3);
  assert.equal(h.spells.mana, h.def.mana);
  cast(g, 0);
  assert.equal(h.spells.thread, 0);
  updateConquestSpells(g, .11);
  for (const u of [friend, ally]) assert.equal(u.hp, Math.min(u.maxHp, 1 + 44 + 33));
  const cues = g.events.filter(e => e.abilityKey === 'moon_stitch' && ['mend', 'groundstrike'].includes(e.type));
  assert.deepEqual(cues.map(e => e.thread), [3, 3]);
  for (const u of [rival, troop, guard]) assert.equal(u.hp, 945);
  assert.equal(h.hp, h.maxHp);
});

test('each Silver Thread discounts only Moon Stitch and pays for a valid cast exactly once', () => {
  const g = arena('vesper'), h = g.hero, rival = g.heroes[2];
  for (const cost of [47, 41, 35, 29]) {
    assert.equal(spellManaCost(h, 0), cost);
    assert.equal(spellManaCost(h, 1), 64);
    assert.equal(spellManaCost(h, 2), 115);
    spellAfterAttack(g, h, rival, 20);
  }
  const order = { t:'cast', p:0, slot:0, x:rival.x, z:rival.z };
  h.spells.mana = 28;
  g.exec(order);
  assert.equal(h.spells.thread, 3);
  assert.equal(h.spells.mana, 28);
  assert.equal(abilityCooldown(h, 0), 0);
  h.spells.mana = 29;
  g.exec({ ...order, x:70 });
  assert.equal(h.spells.thread, 3);
  assert.equal(h.spells.mana, 29);
  const copy = restored(g);
  for (const match of [g, copy]) {
    const hero = match.hero, commands = [];
    castInLane(match, hero, 'normal', [hero], [match.heroes[2]], cmd => commands.push(cmd));
    assert.equal(commands[0].slot, 0);
    match.exec({ ...commands[0], p:0 });
    assert.equal(hero.spells.thread, 0);
    assert.equal(hero.spells.mana, 0);
    assert.equal(hero.spells.effects.at(-1).thread, 3);
    assert.equal(spellManaCost(hero, 0), 47);
    tick(match, 4);
  }
  assert.equal(stateHash(copy), stateHash(g));
});

test('Vesper heals and damages each crossing once and Moonwake never heals a rival', () => {
  const g = arena('vesper'), [h, ally, rival] = g.heroes;
  h.hp = ally.hp = 1;
  cast(g, 1);
  updateConquestSpells(g, .1);
  assert.equal(h.hp, 47);
  assert.equal(ally.hp, 47);
  assert.equal(rival.hp, rival.maxHp);
  updateConquestSpells(g, .3);
  updateConquestSpells(g, .4);
  assert.equal(h.hp, 47);
  assert.equal(ally.hp, 47);
  assert.equal(rival.hp, rival.maxHp - 57);
  cast(g, 2);
  updateConquestSpells(g, 4.3);
  assert.equal(ally.hp, 47 + 38 * 4);
  assert.equal(rival.hp, rival.maxHp - 57);
  assert.ok(unitBuffMod(ally, 'speed') > 0 && unitBuffMod(rival, 'speed') < 0);
});

test('Kesh aims a bounded fan, builds heat per enemy, and spends it on a self heal and blast', () => {
  const g = arena('kesh'), [h, ally] = g.heroes;
  const [rival, troop, guard] = targets(g, 32);
  const outside = place(g.heroes[3], 32, 43);
  const behind = g._spawnZombie('brute', 29, 40, true);
  const far = g._spawnZombie('brute', 35.5, 40, true);
  assert.equal(spellTarget(g, h, h.def.ability, h), null);
  cast(g, 0, {x:59, z:40});
  updateConquestSpells(g, SIM_DT);
  for (const u of [rival, troop]) assert.equal(u.hp, 923);
  assert.equal(guard.hp, 1000 - 77 * 1.25, 'brutes are vulnerable to heat');
  for (const u of [outside, behind, far]) assert.equal(u.hp, u.maxHp);
  assert.equal(h.spells.heat, 3);
  assert.equal(rollSpellAttack(g, h, rival, 41).damage, 50);
  spellAfterAttack(g, h, rival, 41);
  assert.equal(h.spells.heat, 4);
  h.hp = ally.hp = 5;
  cast(g, 1);
  assert.equal(h.spells.heat, 0);
  updateConquestSpells(g, SIM_DT);
  assert.equal(h.hp, 5 + 32 + 15 * 4);
  assert.equal(ally.hp, 5);
  assert.equal(rival.hp, 923 - 32 - 15 * 4);
});

test('Kesh carries Caldera and its pulses stop when he falls', () => {
  const g = arena('kesh'), [h, , rival] = g.heroes;
  cast(g, 2);
  updateConquestSpells(g, SIM_DT);
  assert.equal(h.spells.heat, 1);
  assert.equal(rival.hp, rival.maxHp);
  place(h, 34);
  updateConquestSpells(g, 1);
  assert.equal(rival.hp, rival.maxHp - 29);
  g._damageUnit(h, 9999, null, rival);
  updateConquestSpells(g, 2);
  assert.equal(h.spells.heat, 0);
  assert.equal(h.spells.effects.length, 0);
  assert.equal(rival.hp, rival.maxHp - 29);
});

test('all six active kits continue identically after a live JSON snapshot and independent future orders', () => {
  for (const key of keys) {
    const g = arena(key);
    place(g.heroes[2], 33);
    cast(g, 0);
    tick(g, 3);
    cast(g, 2);
    tick(g, 4);
    const copy = restored(g);
    assert.equal(stateHash(g), stateHash(copy), key + ' snapshot');
    for (const match of [g, copy]) {
      cast(match, 1);
      tick(match, 92);
      match.exec({t:'horder',p:0,k:'attack',x:45,z:40});
      tick(match, 72);
    }
    assert.equal(stateHash(g), stateHash(copy), key + ' continuation');
    assert.deepEqual(g.hero.spells, copy.hero.spells, key + ' effects');
  }
});

test('each new rival can cast its primary through the ordinary combat command', () => {
  for (const key of keys) {
    const g = arena(key);
    const [hero, ally, target] = g.heroes;
    hero.level = 1;
    const orders = [];
    castInLane(g, hero, 'normal', [hero, ally], [target], order => {
      orders.push(order.slot);
      g.exec({ ...order, p:0 });
    });
    assert.deepEqual(orders, [0], key);
    assert.ok(abilityCooldown(hero, 0) > 0);
  }
});

test('field waves and fans accept a distant direction but reject zero aim before spending', () => {
  for (const key of ['iska','lina','tiger','tynor','nightshed','vesper','kesh']) {
    const g = arena(key);
    const h = g.hero, slot = key === 'vesper' ? 1 : 0, ab = h.def.abilities[slot];
    const mana = h.spells.mana;
    assert.equal(spellTarget(g, h, ab, h), null, key);
    g.exec({ t:'cast', slot, p:0, x:h.x, z:h.z });
    assert.equal(h.spells.mana, mana);
    assert.equal(abilityCooldown(h, slot), 0);
    const far = { x:70, z:40 };
    const point = spellTarget(g, h, ab, far);
    assert.ok(Math.abs(point.x - h.x - ab.range) < .000001);
    assert.equal(point.z, h.z);
    cast(g, slot, far);
    assert.equal(h.spells.effects[0].remaining ?? h.spells.effects[0].range, ab.range);
  }
});

test('Kesh banks or spends heat in command order even when a whole combo arrives on one step', () => {
  for (const [slots, before, spent, banked] of [
    [[0, 1], 0, 3, 0], [[0, 1], 3, 4, 0], [[1, 0], 2, 2, 3], [[2, 0, 1], 0, 4, 0], [[1, 2], 4, 4, 1],
  ]) {
    const g = arena('kesh');
    targets(g, 32);
    g.hero.spells.heat = before;
    g.hero.hp = 75;
    for (const slot of slots) cast(g, slot);
    const copy = restored(g);
    for (const match of [g, copy]) {
      const [hero, , rival] = match.heroes;
      updateConquestSpells(match, SIM_DT);
      const burst = 32 + 15 * spent;
      assert.equal(hero.hp, 75 + burst);
      assert.equal(rival.hp, 1000 - burst - (slots.includes(0) ? 77 : 0) - (slots.includes(2) ? 29 : 0));
      assert.equal(hero.spells.heat, banked);
      const cues = match.events.filter(e => e.abilityKey === 'kiln_heart' && ['mend', 'groundstrike'].includes(e.type));
      assert.deepEqual(cues.map(e => e.heat), [spent, spent]);
      if (slots.includes(2)) {
        const pulse = match.events.find(e => e.abilityKey === 'caldera' && e.pulse === 1);
        assert.equal(pulse.heat, 1);
      }
    }
    assert.equal(stateHash(g), stateHash(copy));
  }
});
