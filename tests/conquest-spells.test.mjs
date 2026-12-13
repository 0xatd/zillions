import test from 'node:test';
import assert from 'node:assert/strict';
import { CONQUEST_ID, SIM_DT, levelById } from '../src/config.js';
import { Game } from '../src/game.js';
import { TerrainField } from '../src/terrain.js';
import { stateHash } from '../src/lockstep-hash.js';
import { spellAfterAttack, spellState, spellTarget, tauntTarget, updateSpells } from '../src/hero-spells.js';
import { unitBuffMod } from '../src/combat-buffs.js';

const level = levelById(CONQUEST_ID);
const map = new TerrainField(level.seed, level.theme, level);
function arena(key, rival = 'sven', snap = null) {
  const g = new Game(map, 'normal', [key, 'alexander', rival, 'tiger'], snap,
    level.id, 'campaign', { rngSeed: 123456 });
  if (!snap) {
    for (const [seat, h] of g.heroes.entries()) {
      h.x = [30, 29, 31, 32][seat];
      h.z = 44;
      g.addXp(h, 450); // Exercise complete skill sets at level 4.
      spellState(h);
    }
  }
  return g;
}
const troop = (g, seat) => g.units.find(u => !u.hero && u.ownerSeat === seat && !u.dead);
const place = (u, x, z = 44) => Object.assign(u, { x, z });
function advance(g, n) {
  for (let i = 0; i < n; i++) g.update(SIM_DT);
}

test('Axe draws hostile troops and heroes off their orders, then releases control on expiry or death', () => {
  const g = arena('axe'), [axe, ally, enemy, far] = g.heroes;
  place(far, 36);
  const unit = place(troop(g, 2), 32);
  g.exec({ t:'horder', p:2, k:'move', x:38, z:44 });
  g.castAbility(0, 0);
  for (const u of [axe, ally, far]) assert.equal(tauntTarget(g, u), null);
  for (const u of [unit, enemy]) assert.equal(tauntTarget(g, u), axe);
  const copy = arena('axe', 'sven', g.snapshot());
  assert.equal(tauntTarget(copy, copy.heroes[2]), copy.heroes[0]);
  g.castAbility(2, 1);
  g.dodgeRoll(2, 1, 0);
  assert.equal(enemy.spells.mana, enemy.def.mana);
  assert.ok(!enemy.dodgeT);
  for (const game of [g, copy]) advance(game, 17);
  assert.equal(stateHash(g), stateHash(copy));
  assert.ok(axe.hp < axe.maxHp);
  assert.equal(enemy.orderKind, 'move');
  assert.ok(enemy.x < 32);
  g._damageUnit(axe, 10000, null, enemy);
  assert.ok(!tauntTarget(g, enemy));
  const x = enemy.x;
  advance(g, 5);
  assert.ok(enemy.x > x);
  advance(copy, 80);
  assert.ok(!tauntTarget(copy, copy.heroes[2]));
  assert.ok(copy.heroes[2].x > 31);
});

test('Battle Hunger survives a reconnect after an earlier kill, then stops on a fresh guard kill', () => {
  for (const isHero of [true, false]) {
    const g = arena('axe');
    const enemy = isHero ? g.heroes[2] : place(troop(g, 2), 31);
    g._damageUnit(troop(g, 1), 10000, null, enemy);
    advance(g, 1);
    g.castAbility(0, 1, { id: enemy.id });
    assert.equal(g.heroes[0].spells.effects[0].kills, 1);
    const copy = arena('axe', 'sven', g.snapshot());
    const restored = copy.units.find(u => u.id === enemy.id);
    assert.equal(restored.killCount, 1);
    assert.equal(stateHash(g), stateHash(copy));
    restored.killCount++;
    assert.notEqual(stateHash(g), stateHash(copy));
    restored.killCount--;
    for (const game of [g, copy]) advance(game, 4);
    assert.equal(stateHash(g), stateHash(copy));
    assert.equal(copy.heroes[0].spells.effects.length, 1);
    copy.damageZombie(copy.zombies[0], 10000, restored.x, restored.z, null, null, true, restored);
    updateSpells(copy, copy.heroes[0], SIM_DT);
    assert.equal(restored.killCount, 2);
    assert.equal(copy.heroes[0].spells.effects.length, 0);
  }
});

test('Counter Helix counts attacks rather than spell ticks, bypasses armor and credits hostile kills', () => {
  const g = arena('axe'), [axe, ally, enemy, other] = g.heroes;
  const unit = place(troop(g, 3), 32);
  g.castAbility(2, 1);
  g.castAbility(3, 2, { x: axe.x, z: axe.z });
  for (let i = 0; i < 45; i++) updateSpells(g, other, SIM_DT);
  assert.ok(axe.hp < axe.maxHp);
  assert.equal(axe.spells.helixHits, 0);
  const before = [ally.hp, enemy.hp, unit.hp];
  other.hp = 70;
  for (let i = 0; i < 7; i++) g._damageUnit(axe, 1, null, enemy);
  assert.equal(ally.hp, before[0]);
  assert.equal(enemy.hp, before[1] - 100);
  assert.equal(unit.hp, before[2] - 100);
  assert.ok(other.dead);
  assert.equal(axe.heroKills, 1);
  assert.equal(axe.spells.helixCd, .3);
});

test('Culling Blade pierces Warcry and only a champion kill resets cooldown and grants armor', () => {
  for (const hero of [true, false]) {
    const g = arena('axe'), [axe, , rival] = g.heroes;
    const target = hero ? rival : place(troop(g, 2), 31);
    target.hp = 260;
    g.castAbility(2, 1);
    assert.ok(unitBuffMod(target, 'armor') > 0);
    g.castAbility(0, 2, { id: target.id });
    updateSpells(g, axe, .31);
    assert.equal(target.hp, -15);
    assert.equal(axe.spells.cullArmor, hero ? .015 : 0);
    assert.equal(axe.abilityCds[2], hero ? 0 : 80);
    assert.equal(axe.heroKills, hero ? 1 : 0);
  }
});

test('Sven cleaves through hostile troops and heroes while sparing his teammate and flank', () => {
  const g = arena('sven', 'axe'), [sven, ally, enemy, other] = g.heroes;
  place(ally, 33);
  const troopBehind = place(troop(g, 2), 34);
  const side = place(troop(g, 3), 32, 47);
  other.hp = 39;
  spellAfterAttack(g, sven, enemy, 100);
  assert.equal(ally.hp, ally.maxHp);
  assert.equal(enemy.hp, enemy.maxHp);
  assert.ok(other.dead);
  assert.equal(sven.heroKills, 1);
  assert.ok(troopBehind.hp < troopBehind.maxHp);
  assert.equal(side.hp, side.maxHp);
});

test('Aaron’s Choir and Aegis Ward heal and shield only members of the same team', () => {
  for (const seat of [0, 2]) {
    const g = arena('aaron', 'aaron'), hero = g.heroes[seat];
    const units = [...g.heroes, place(troop(g, seat), 32), place(troop(g, 2 - seat), 32)];
    const before = units.map(u => u.hp = g.alliedUnits(hero, u) ? u.maxHp - 80 : 1);
    g.castAbility(seat, 3);
    g._procShield(hero, 60);
    for (const [i, u] of units.entries()) {
      const sameTeam = g.alliedUnits(hero, u);
      assert.equal(u.hp - before[i], sameTeam ? 72 : 0);
      if (!sameTeam) assert.ok(!u.shieldHp);
    }
    assert.ok(units.some(u => u.shieldHp === 60));
    assert.equal(g.units.filter(u => u.ownerHeroId === hero.id && u.temp).length, 2);
  }
});

test('Channel casts halt an existing march and reject held movement before spending mana', () => {
  for (const [key, slot] of [['sniper',2], ['alexander',3], ['draco',2]]) {
    const g = arena(key), [hero, , rival] = g.heroes;
    hero.level = 7;
    const point = key === 'draco' ? { x: 33, z: 44 } : { id: rival.id };
    g.exec({ t:'hdir', p:0, x:1, z:0 });
    g.castAbility(0, slot, point);
    assert.equal(hero.spells.mana, hero.def.mana);
    assert.equal(hero.abilityCds[slot], 0);
    g.exec({ t:'hdir', p:0, x:0, z:0 });
    g.exec({ t:'horder', p:0, k:'move', x:38, z:44 });
    g.castAbility(0, slot, point);
    assert.equal(hero.orderKind, null);
    assert.ok(hero.abilityCds[slot] > 0);
    updateSpells(g, hero, 2.1);
    if (key === 'draco') assert.equal(hero.x, point.x);
    else assert.ok(rival.hp < rival.maxHp);
  }
});

test('Draco can relay to a visible allied post, with the same restrictions during targeting and arrival', () => {
  const g = arena('draco'), [hero, ally] = g.heroes;
  const site = g.conquest.sites[1];
  assert.ok(Math.hypot(site.x - hero.x, site.z - hero.z) > 18);
  const ability = hero.def.abilities[2];
  const legal = () => spellTarget(g, hero, ability, site);
  site.owner = 0;
  assert.ok(!legal(), 'hidden ground');
  place(ally, site.x, site.z);
  site.owner = 1;
  assert.ok(!legal(), 'rival post');
  site.owner = 0;
  assert.ok(legal());
  g.castAbility(0, 2, site);
  updateSpells(g, hero, .7);
  assert.deepEqual([hero.x, hero.z], [site.x, site.z]);
});

test('Every modern kit reaches enemy heroes and wave troops without damaging friends', () => {
  // One characteristic attack per kit, along with the remaining direct
  // damaging casts. Support-only Draco uses his field to slow both targets.
  const casts = {
    alexander: [0, 1, 3], aaron: [2], axe: [1, 2], draco: [0],
    lina: [0, 1, 2], nightshed: [0, 1, 2], sniper: [0, 2],
    sven: [0], tiger: [0, 1, 2, 3], tynor: [0, 1, 2],
  };
  for (const [key, slots] of Object.entries(casts)) for (const slot of slots) {
    for (const heroTarget of [true, false]) {
      const g = arena(key), [hero, ally, rival] = g.heroes;
      hero.level = 7;
      hero.facing = Math.PI / 2;
      const target = heroTarget ? rival : place(troop(g, 3), rival.x);
      place(ally, target.x);
      const ability = hero.def.abilities[slot];
      const name = [key, ability.key, heroTarget ? 'hero' : 'troop'].join(' ');
      g.castAbility(0, slot, { id: target.id, x: target.x, z: target.z });
      assert.ok(hero.spells.mana < hero.def.mana, name + ' casts');
      updateSpells(g, hero, (ability.delay || 0) + .5);
      if (key !== 'draco') assert.ok(target.hp < target.maxHp, name + ' hits');
      if (ability.slow) assert.ok(unitBuffMod(target, 'speed') < 0, name + ' slows');
      if (ability.stun) assert.ok(unitBuffMod(target, 'stun'), name + ' stuns');
      assert.equal(ally.hp, ally.maxHp, name + ' spares friends');
      assert.equal(unitBuffMod(ally, 'stun'), 0, name + ' skips friendly stuns');
      assert.equal(unitBuffMod(ally, 'speed'), 0, name + ' skips friendly slows');
    }
  }
});
