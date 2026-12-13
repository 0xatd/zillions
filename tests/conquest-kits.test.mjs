import assert from 'node:assert/strict';
import test from 'node:test';
import { CONQUEST_ID, HEROES, levelById, SIM_DT, weaponFor } from '../src/config.js';
import { rollItemKey, resolveItem } from '../src/items.js';
import { Game } from '../src/game.js';
import { TerrainField } from '../src/terrain.js';
import { castSlot } from '../src/combat-input.js';
import { spellTarget, spellState, updateSpells } from '../src/hero-spells.js';
import { heroAbility, heroAbilityEntries, abilityCooldown } from '../src/hero-abilities.js';
import { unitBuffMod } from '../src/combat-buffs.js';
import { stateHash } from '../src/lockstep-hash.js';
import { guestCommand } from '../src/multiplayer-command.js';

const level = levelById(CONQUEST_ID);
function field(key, snap = null, guest = false) {
  const g = new Game(new TerrainField(level.seed, level.theme, level), 'normal',
    guest ? ['tiger', key, 'sven', 'lina'] : [key, 'tiger', 'sven', 'lina'], snap, level.id, 'campaign', { rngSeed: 41517 });
  if (!snap) g.heroes.forEach((h, i) => {
    h.x = [26, 30, 29, 50][i];
    h.z = 40;
    g.addXp(h, 110);
    spellState(h);
  });
  return g;
}
function point(g, x = 30, z = 40) {
  g.exec({ t:'cast', p:0, slot:1, x, z });
}

test('All four single-skill heroes gain an active W on the field and keep their upgrade ladders', () => {
  for (const key of ['turtle','john','scott','danny']) {
    const g = field(key), h = g.hero;
    assert.equal(heroAbility(HEROES[key], 1), null);
    assert.deepEqual(heroAbilityEntries(h.def).map(a => a.slot), [0, 1, 3, 2]);
    assert.equal(castSlot('ability2', false, h.def), 1);
    assert.deepEqual(g.heroUpgradeChoices(h).map(c => c.key), ['aura','passive1','passive2','ult']);
    assert.ok(h.level >= 2);
    h.level = 1;
    g.castAbility(0, 1, { x: 30, z: 40, id: g.heroes[2].id });
    assert.equal(abilityCooldown(h,1), 0);
  }
});

test('Windstep on E cancels an old order and channel, keeps basic cooldown and leaves a slow at departure', () => {
  const g = field('sniper'), [h,ally,foe] = g.heroes;
  assert.equal(castSlot('ability3', false, h.def), 1);
  assert.equal(heroAbility(HEROES.sniper, 1).key, 'take_aim');
  const ab = heroAbility(h.def, 1);
  assert.equal(ab.key, 'windstep');
  foe.x = 26.5;
  ally.x = 26.6;
  h.cooldown = .54;
  const mana = h.spells.mana;
  g.exec({t:'horder',p:0,k:'move',x:21,z:40});
  const aim = {x:55, z:40};
  assert.deepEqual(spellTarget(g,h,ab,aim), {x:31.5,z:40});
  point(g, aim.x);
  assert.equal(h.cooldown, .54);
  assert.equal(h.x, 31.5);
  assert.equal(h.orderKind, null);
  assert.equal(h.spells.mana, mana - 45);
  assert.equal(h.spells.effects[0].x,26);
  point(g, 27);
  assert.equal(h.x,31.5);
  updateSpells(g,h,SIM_DT);
  assert.ok(unitBuffMod(foe, 'speed') < 0);
  assert.equal(unitBuffMod(ally, 'speed'), 0);
  const other = field('sniper');
  other.hero.level = 6;
  other.castAbility(0, 2, { id: other.heroes[2].id });
  assert.ok(other.hero.spells.effects.some(e => e.channel));
  point(other);
  assert.ok(!other.hero.spells.effects.some(e => e.channel));
});

test('A wall, blocked corner, active roll or invalid stride leaves cost, position and orders untouched', () => {
  const g = field('sniper'), h = g.hero;
  const check = () => {
    assert.deepEqual([h.x, h.z, abilityCooldown(h,1), h.spells.mana], [26,40,0,500]);
    assert.equal(h.orderKind,'move');
  };
  g.exec({t:'horder',p:0,k:'move',x:21,z:40});
  for (const [x,z] of [[26,40],[-1,40],[NaN,40],[Infinity,40],[26,300]]) {
    point(g,x,z);
    check();
  }
  h.dodgeT = .2;
  point(g);
  check();
  h.dodgeT = 0;
  const safe = g._safeTile.bind(g);
  g._safeTile = (x,z) => Math.floor(x) !== 28 && safe(x,z);
  point(g);
  check();
  g._safeTile = (x,z) => !(Math.floor(x) === 27 && Math.floor(z) === 40) && safe(x,z);
  point(g,29,43);
  check();
});

test('Vanguard lands a stun, Bastion protects allies, Hearthmist heals only nearby friends', () => {
  for (const key of ['scott','turtle','john']) {
    const g = field(key), [h,ally,rival] = g.heroes;
    ally.hp -= 80;
    rival.hp -= 80;
    point(g);
    updateSpells(g,h,.5);
    if (key === 'scott') {
      assert.equal(h.x,30);
      assert.ok(unitBuffMod(rival,'stun') > 0);
      assert.equal(unitBuffMod(ally,'stun'),0);
    } else if (key === 'turtle') {
      assert.equal(h.x,30);
      assert.equal(unitBuffMod(h,'armor'),.22);
      assert.equal(unitBuffMod(ally,'armor'),.22);
      assert.equal(unitBuffMod(rival,'armor'),0);
    } else {
      assert.equal(h.x,26);
      assert.equal(ally.hp,ally.maxHp-70);
      assert.equal(rival.hp,rival.maxHp-80);
    }
  }
});

test('Nightthorn trades stealth for a curse that a kill can break', () => {
  const g = field('danny'), [h,ally,rival] = g.heroes;
  g.castAbility(0,0);
  assert.ok(h.weaveT > 0);
  g.castAbility(0,1,{id:ally.id});
  assert.ok(h.stealth);
  g.castAbility(0,1,{id:rival.id});
  assert.ok(!h.stealth && !h.weaveT);
  updateSpells(g,h,.5);
  assert.ok(rival.hp < rival.maxHp && unitBuffMod(rival,'speed') < 0);
  const hp = rival.hp;
  rival.killCount = (rival.killCount || 0) + 1;
  updateSpells(g,h,.5);
  assert.equal(rival.hp,hp);
  assert.equal(h.spells.effects.length,0);
});

test('Soulbloom spends essence for healing without changing Tynor or other modes', () => {
  const g = field('nightshed'), [h,ally,foe] = g.heroes;
  assert.equal(heroAbility(HEROES.nightshed,2).key,'compression_well');
  assert.equal(heroAbility(field('tynor').hero.def,2).key,'compression_well');
  assert.equal(castSlot('ability4',false,h.def),2);
  g.addXp(h, 340);
  h.spells.essence = 5;
  ally.hp -= 100;
  g.castAbility(0,2,{x:70,z:40});
  assert.equal(h.spells.essence,5);
  g.castAbility(0,2,{x:30,z:40});
  assert.equal(h.spells.essence,2);
  updateSpells(g,h,1.3);
  assert.equal(ally.hp,ally.maxHp-73);
  assert.ok(foe.hp < foe.maxHp);
});

test('Field skill casts can be issued by a guest and survive a mid-effect rejoin', () => {
  for (const key of ['scott','turtle','sniper','john','danny','nightshed']) {
    const g = field(key, null, true), h = g.heroes[1];
    const slot = key === 'nightshed' ? 2 : 1;
    if (key === 'nightshed') g.addXp(h, 340);
    const cmd = guestCommand({ t:'cast', p:1, slot, x:27, z:40, id:g.heroes[2].id },1,4,g);
    assert.equal(cmd?.p,1);
    g.exec(cmd);
    assert.ok(abilityCooldown(h,slot) > 0,key);
    g.update(SIM_DT);
    const snap = JSON.parse(JSON.stringify(g.snapshot()));
    const hash = stateHash(g);
    for(let i=0;i<110;i++)g.update(SIM_DT);
    const copy = field(key, snap, true);
    assert.equal(stateHash(copy),hash,key);
    for(let i=0;i<110;i++)copy.update(SIM_DT);
    assert.equal(stateHash(copy),stateHash(g),key);
  }
});

test('Weave carries attack-move through a rival and closes to touch range on pursuit', () => {
  for (const aimed of [false,true]) {
    const g = field('danny'), [h,,rival] = g.heroes;
    const dest = aimed ? { x:rival.x, z:rival.z, id:rival.id } : { x:37, z:40 };
    g.exec({ t:'horder', k:'attack', p:0, ...dest });
    g._updateHeroOne(h, SIM_DT);
    assert.equal(h.moving, false, 'normally stops to shoot');
    const start = h.x;
    g.exec({ t:'cast', p:0, slot:0 });
    for (let i=0; i<24; i++) g._updateHeroOne(h,SIM_DT);
    assert.ok(h.x > start + 1.5, 'must not stop at ranged weapon distance while invisible');
    assert.deepEqual(h.weaveHits,[rival.id]);
    assert.equal(rival.hp,rival.maxHp-h.weaveDmg);
    if (!aimed) assert.ok(h.x > rival.x, 'continue past the target');
    else assert.ok(Math.hypot(h.x-rival.x,h.z-rival.z) <= 1.2);
    const after=h.x;
    g.castAbility(0,1,{id:rival.id});
    g._updateHeroOne(h, SIM_DT);
    assert.equal(h.weaveT, 0);
    assert.equal(h.x,after,'revealing with Nightthorn restores normal ranged behavior');
  }
});

test('Briarford basic attacks follow the field definition through refresh and save recovery', () => {
  const g = new Game(new TerrainField(level.seed, level.theme, level), 'normal',
    ['alexander', 'tiger', 'sven', 'lina'], null, level.id, 'campaign', { rngSeed: 41517 });
  const h = g.hero;
  const attack = game => [game.heroDmg(game.hero), game.heroRange(game.hero)];
  assert.deepEqual(attack(g), [34, 11]);
  g._refreshHeroDerived(h);
  assert.deepEqual(attack(g), [34, 11]);
  g.update(SIM_DT);
  const copy = field('alexander', JSON.parse(JSON.stringify(g.snapshot())));
  assert.deepEqual(attack(copy), [34, 11]);
  assert.equal(stateHash(copy), stateHash(g));
  for (const game of [g, copy]) {
    game.addXp(game.hero, 110);
    game.update(SIM_DT);
    assert.equal(game.hero.weapon.dmg, game.hero.def.dmg);
    assert.equal(game.hero.weapon.range, game.hero.def.range);
  }
  assert.equal(stateHash(copy), stateHash(g));
  const campaign = weaponFor('alexander');
  assert.deepEqual([campaign.dmg, campaign.range], [36, 11.5]);
  assert.equal(HEROES.alexander.dmg, campaign.dmg);
  assert.equal(HEROES.alexander.range, campaign.range);
});

test('every field signature matches its captain, while equipped gear retains priority', () => {
  for (const key of Object.keys(HEROES)) {
    const { def, weapon } = field(key).hero;
    assert.ok(weapon.signature);
    for (const stat of ['dmg','range','rof']) assert.equal(weapon[stat], def[stat], key + ' ' + stat);
  }
  const g = field('alexander');
  const weapon = rollItemKey('marksman_mk3', 'field-kit', 60, 1);
  g.hero.equipment = { weapon };
  g._refreshHeroDerived(g.hero);
  assert.deepEqual(g.hero.weapon, resolveItem(weapon).weapon);
  g.hero.equipment = {};
  g._refreshHeroDerived(g.hero);
  assert.deepEqual([g.hero.weapon.dmg, g.hero.weapon.range], [34, 11]);
});

test('Briarford limits stacked wave support and gives rivals time between sentinels', () => {
  const g = field('aaron'), h = g.hero;
  assert.equal(h.def.ability, heroAbility(h.def,0));
  assert.equal(g.heroAuraEffect(h).haste,.08);
  assert.equal(g.heroAuraEffect(h).regen,2);
  assert.equal(field('alexander').hero.def.aura.regen,2);
  g.exec({t:'cast',p:0,slot:0});
  const spirit = g.units.find(u => u.ownerHeroId === h.id);
  assert.equal(spirit.hp,140);
  assert.equal(spirit.def.dmg,15);
  assert.equal(spirit.expireT,10);
  assert.ok(spirit.expireT < abilityCooldown(h,0));
  assert.equal(HEROES.aaron.aura.regen,5);
  assert.equal(HEROES.aaron.ability.hp[0],280);
  assert.equal(HEROES.alexander.aura.regen,6);
});

test("Tiger's aura strengthens nearby friendly troops, never enemies or other heroes", () => {
  const g = field('sniper');
  const [hero,tiger] = g.heroes;
  const {x,z} = tiger;
  const near = g._spawnUnit('soldier',x,z,null,0);
  const far = g._spawnUnit('soldier',x+10,z,null,0);
  const enemy = g._spawnUnit('soldier',x,z,null,2);
  g._updateAuras(SIM_DT);
  assert.equal(near.auraDmg,1.12);
  assert.equal(far.auraDmg,1);
  assert.equal(enemy.auraDmg,1);
  assert.ok(!(hero.auraDmg > 1));
  tiger.dead = true;
  g._updateAuras(SIM_DT);
  assert.equal(near.auraDmg,1);
  assert.equal(HEROES.tiger.aura.dmgMult,.12);
});
