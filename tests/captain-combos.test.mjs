import assert from 'node:assert/strict';
import test from 'node:test';
import { CONQUEST_ID, levelById, SIM_DT } from '../src/config.js';
import { Game } from '../src/game.js';
import { TerrainField } from '../src/terrain.js';
import { abilityCooldown } from '../src/hero-abilities.js';
import { unitBuffMod } from '../src/combat-buffs.js';
import { tickHeroProjectiles, updateHeroAttack } from '../src/hero-attacks.js';
import { combatTarget, spellAfterAttack, spellState, updateConquestSpells } from '../src/hero-spells.js';
import { stateHash } from '../src/lockstep-hash.js';

const level = levelById(CONQUEST_ID);
const map = new TerrainField(level.seed, level.theme, level);
function arena(key, snapshot = null) {
  const g = new Game(map, 'normal', [key,'aaron','danny','alexander'], snapshot,
    level.id, 'campaign', { rngSeed:31344 });
  if (snapshot) return g;
  g.units = [...g.heroes];
  g.zombies = [];
  for (const [i, hero] of g.heroes.entries()) {
    Object.assign(hero, { x:[30,32,37,55][i], z:40, level:4, cooldown:100 });
    g._refreshHeroDerived(hero, false);
    spellState(hero);
    g.exec({ t:'hhalt', k:'hold', p:i });
  }
  g.events = [];
  return g;
}

function restore(g) {
  const saved = arena(g.hero.key, JSON.parse(JSON.stringify(g.snapshot())));
  assert.equal(stateHash(saved), stateHash(g));
  return saved;
}

function cast(g, slot, aim = g.heroes[2]) {
  g.exec({ t:'cast', p:0, slot, x:aim.x, z:aim.z, id:aim.id });
  assert.ok(abilityCooldown(g.hero, slot) > 0, g.hero.key + ' slot ' + slot);
}

function release(g, target = g.heroes[2]) {
  g.hero.cooldown = 0;
  for (let i = 0; i < 12 && !g.hero.cooldown; i++) updateHeroAttack(g, g.hero, SIM_DT, 1, target, true);
  assert.ok(g.hero.cooldown > 0);
}

test('Tynor records pulse range on release, keeps it on refresh and restores a moving target', () => {
  for (const [range, band] of [[3.99,0],[4,1],[6.99,1],[7,2]]) {
    const g = arena('tynor');
    g.heroes[2].x = g.hero.x + range;
    release(g);
    // The target and shooter cross opposite range boundaries during flight.
    g.heroes[2].x = range < 4 ? 38 : 32;
    g.hero.x = 31;
    const loaded = restore(g);
    for (const run of [g, loaded]) {
      const [h, , foe] = run.heroes;
      for (let i = 0; i < 12; i++) tickHeroProjectiles(run, h, SIM_DT);
      assert.equal(h.spells.fractureBands[foe.id], band, String(range));
      spellAfterAttack(run, h, foe, 10);
      assert.equal(h.spells.fractureBands[foe.id], band);
      assert.equal(run.events.filter(e => e.type === 'fracturemark').length, 1);
    }
    assert.equal(stateHash(loaded), stateHash(g));
  }
});

test('Faultline judges a range change on cast even if target and shooter move again', () => {
  for (const [castRange, hitRange, crossed] of [[4,7,true],[7,4,false],[3.99,7,true]]) {
    const g = arena('tynor'), [hero, , target] = g.heroes;
    spellAfterAttack(g, hero, target, 1);
    target.x = hero.x + castRange;
    cast(g, 0);
    target.x = hero.x + hitRange;
    hero.x = 34;
    const loaded = restore(g);
    for (const run of [g,loaded]) {
      for (let i = 0; i < 12; i++) updateConquestSpells(run, SIM_DT);
      assert.equal(run.events.find(e => e.type === 'fractureburst').crossedBand, crossed);
      assert.equal(run.events.find(e => e.type === 'spellhit').damage, crossed ? 140 : 105);
      assert.equal(run.hero.spells.fractureBands[target.id], undefined);
    }
    assert.equal(stateHash(loaded), stateHash(g));
  }
});

test('Faultline stores no cast range for marks hidden in fog or Mistweave', () => {
  const g = arena('tynor'), [h, , concealed, unseen] = g.heroes;
  for (const target of [concealed, unseen]) spellAfterAttack(g, h, target, 1);
  concealed.weaveT = 2;
  unseen.x = 75;
  for (const target of [concealed, unseen]) assert.equal(combatTarget(g, h, target.id), null);
  cast(g, 0, { x:45, z:40 });
  assert.deepEqual(g.hero.spells.effects[0].castBands, {});
  assert.ok(!g.events.find(e => e.type === 'cast').targetId);
});

test('a pulse already in flight can finish marking before a later Faultline wave', () => {
  const g = arena('tynor');
  release(g);
  for (let i = 0; i < 6; i++) tickHeroProjectiles(g, g.hero, SIM_DT);
  g.hero.x = 32;
  cast(g, 0);
  assert.equal(g.hero.spells.fractures, undefined);
  const loaded = restore(g);
  for (const run of [g, loaded]) {
    for (let i = 0; i < 12; i++) {
      tickHeroProjectiles(run, run.hero, SIM_DT);
      updateConquestSpells(run, SIM_DT);
    }
    assert.equal(run.events.find(e => e.type === 'spellhit').damage, 140);
    assert.equal(run.events.filter(e => e.type === 'fractureburst').length, 1);
  }
  assert.equal(stateHash(g), stateHash(loaded));
});

test('Sivra assigns essence in command order and casts Fang without a distance requirement', () => {
  for (const first of [0,2]) {
    const g = arena('nightshed'), [h, ally, foe] = g.heroes;
    h.spells.essence = 4;
    ally.hp = 50;
    spellAfterAttack(g, h, foe, 1);
    foe.x = 34;
    cast(g, first);
    cast(g, 2 - first);
    const spent = first === 0 ? 3 : 1;
    assert.deepEqual(h.spells.effects.map(e => e.essenceSpent), [3,1]);
    assert.deepEqual(g.events.filter(e => e.type === 'cast').map(e => e.essenceSpent), [3,1]);
    assert.equal(h.spells.essence, 0);
    const loaded = restore(g);
    for (const run of [g,loaded]) {
      for (let i = 0; i < 129; i++) updateConquestSpells(run, SIM_DT);
      const burst = run.events.find(e => e.type === 'fractureburst');
      assert.equal(burst.venom, true);
      assert.equal(burst.crossedBand, false);
      const fang = run.events.find(e => e.type === 'spellhit' && e.slot === 0);
      assert.equal(fang.damage, 48 + 65 + spent * 9);
      const heal = 4 * (9 + 6 * (4 - spent));
      assert.ok(Math.abs(run.heroes[1].hp - 50 - heal) < 1e-8);
      assert.ok(Math.abs(foe.maxHp - run.heroes[2].hp - fang.damage - 4 * 9) < 1e-8);
      assert.equal(run.hero.spells.effects.length, 0);
    }
    assert.equal(stateHash(loaded), stateHash(g));
  }
});

test('Mira chains Wildfire through a crowd, refreshes Embers and loses them at 16 seconds', () => {
  for (const [rank, rate, speed] of [[0,.07,.01],[1,.14,.015],[2,.28,.025]]) {
    const g = arena('lina'), [h, , foe] = g.heroes;
    h.level = 8;
    h.upgrades.passive2 = rank;
    g._refreshHeroDerived(h, false);
    const base = g.heroStats(h);
    foe.x = 33;
    const soldiers = [];
    for (let i = 0; i < 8; i++) {
      const soldier = g._spawnUnit('soldier', 34 + i, 40, null, 2);
      soldiers.push(soldier);
    }
    // The hero evades the entire passing wave, which still hits every
    // soldier once. A later stun refreshes the shared attack-speed clock.
    foe.dodgeT = foe.dodgeIT = .3;
    cast(g, 0);
    for (let i = 0; i < 30; i++) updateConquestSpells(g, SIM_DT);
    assert.equal(foe.hp, foe.maxHp);
    for (const soldier of soldiers) assert.equal(soldier.hp, soldier.maxHp - 65);
    assert.equal(h.spells.soul, 7);
    assert.ok(h.spells.soulT < 16);
    assert.ok(Math.abs(g.heroStats(h).speed / base.speed - 1 - 7 * speed) < 1e-8);
    assert.ok(Math.abs(g.heroStats(h).rate / base.rate - 1 - 7 * rate) < 1e-8);
    foe.dodgeT = foe.dodgeIT = 0;
    cast(g, 1);
    const loaded = restore(g);
    for (const run of [g, loaded]) {
      const { spells } = run.hero;
      for (let i = 0; i < 18 && spells.effects.length; i++) updateConquestSpells(run, SIM_DT);
      assert.equal(spells.soul, 7);
      assert.equal(spells.soulT, 16);
      for (let i = 0; i < 479; i++) updateConquestSpells(run, SIM_DT);
      assert.equal(spells.soul, 7);
      updateConquestSpells(run, SIM_DT);
      assert.equal(spells.soul, 0);
      assert.equal(run.heroStats(run.hero).rate, base.rate);
      assert.equal(run.heroStats(run.hero).speed, base.speed);
    }
    assert.equal(stateHash(g), stateHash(loaded));
  }
});

test('Aldren protects a formation while only his own attack gains Lionheart and Broad Sweep', () => {
  for (const [rank, share] of [[0,.4],[1,.6],[2,.9]]) {
    const g = arena('sven'), [h, ally, front, behind] = g.heroes;
    h.level = 8;
    h.upgrades.passive2 = rank;
    g._refreshHeroDerived(h, false);
    front.x = 31.5;
    behind.x = 36;
    const inside = g._spawnUnit('soldier', 37, 42.5, null, 2);
    const outside = g._spawnUnit('soldier', 37, 43, null, 2);
    const friend = g._spawnUnit('soldier', 35, 40, null, 1);
    const far = g._spawnUnit('soldier', 37.5, 40, null, 1);
    const base = g.heroDmg(h);
    cast(g, 1);
    cast(g, 2);
    const loaded = restore(g);
    for (const run of [g, loaded]) {
      const see = unit => run.units.find(u => u.id === unit.id);
      for (const u of [h, ally, friend]) {
        assert.equal(unitBuffMod(see(u), 'armor'), .1);
        assert.equal(unitBuffMod(see(u), 'speed'), .15);
        assert.equal(unitBuffMod(see(u), 'damage'), u === h ? 1 : 0);
      }
      for (const u of [far, front, behind, inside, outside]) assert.equal(unitBuffMod(see(u), 'armor'), 0);
      assert.equal(run.heroDmg(run.hero), base * 2);
      release(run);
      assert.equal(see(front).maxHp - see(front).hp, base * 2);
      assert.ok(Math.abs(see(behind).maxHp - see(behind).hp - share * base * 2) < 1e-8);
      assert.ok(see(inside).hp < see(inside).maxHp);
      assert.equal(see(outside).hp, see(outside).maxHp);
      assert.equal(see(friend).hp, see(friend).maxHp);
      assert.equal(run.events.filter(e => e.type === 'groundstrike' && e.abilityKey === 'great_cleave').length, 1);
    }
    assert.equal(stateHash(g), stateHash(loaded));
  }
});

test('Broad Sweep follows Aldren’s facing when soldiers crowd into the same spot', () => {
  const g = arena('sven'), [h, , front, behind] = g.heroes;
  front.x = h.x;
  behind.x = h.x + 4;
  h.facing = Math.PI / 2;
  const outside = g._spawnUnit('soldier', h.x, h.z + 4, null, 2);
  release(g);
  assert.ok(behind.hp < behind.maxHp);
  assert.equal(outside.hp, outside.maxHp);
  assert.equal(h.facing, Math.PI / 2);
  const cue = g.events.find(e => e.type === 'groundstrike' && e.abilityKey === 'great_cleave');
  assert.deepEqual([cue.fx, cue.fz, cue.dx, cue.dz], [h.x, h.z, 1, 0]);
});

test('Aldren and Cairn hit a stacked soldier from either side without reaching in front of the first', () => {
  // The same overlapping lane soldiers on Node and JavaScriptCore.
  for (const key of ['sven', 'scott']) for (const side of [1, -1]) {
    for (const x of [20.30794860347737, 20.307948603477385]) {
      const g = arena(key), [hero, , first, second] = g.heroes;
      const flip = value => side === 1 ? value : 80 - value;
      Object.assign(hero, { x:flip(x), z:flip(38.6601343557126) });
      const point = { x:flip(20.719999999999807), z:flip(40.5) };
      Object.assign(first, point);
      Object.assign(second, point);
      const soldier = (dx, dz) => g._spawnUnit('soldier', point.x + side * dx, point.z + side * dz, null, 2);
      const justBehind = soldier(0, 1e-6), towardCaster = soldier(0, -1e-6), flank = soldier(3, 0);
      const shards = key === 'scott' ? { bonus:24, shards:hero.def.trait.range } : null;
      spellAfterAttack(g, hero, first, 100, hero, shards);
      for (const unit of [second, justBehind]) assert.ok(unit.hp < unit.maxHp, key);
      for (const unit of [first, towardCaster, flank]) assert.equal(unit.hp, unit.maxHp, key);
    }
  }
});

test('Brann pierces armor with Final Toll, only resetting on a defeated captain', () => {
  for (const rank of [0,1,2]) for (const state of ['lethal','shield','troop','evaded']) {
    const g = arena('axe'), [h, , rival] = g.heroes;
    h.level = 8;
    h.upgrades.ult = rank;
    g._refreshHeroDerived(h, false);
    const target = state === 'troop' ? g._spawnUnit('soldier', 32, 40, null, 2) : rival;
    target.x = 32;
    target.fortifyArmor = .6;
    target.hp = 275 + rank * 100;
    if (state === 'shield') target.shieldHp = 1;
    cast(g, 2, target);
    if (state === 'evaded') target.dodgeT = target.dodgeIT = .3;
    const loaded = restore(g);
    for (const run of [g, loaded]) {
      const foe = run.units.find(u => u.id === target.id);
      for (let i = 0; i < 12; i++) updateConquestSpells(run, SIM_DT);
      assert.equal(!!foe.dead, state === 'lethal' || state === 'troop', state);
      if (state === 'shield') assert.equal(foe.hp, 1);
      if (state === 'evaded') assert.equal(foe.hp, 275 + rank * 100);
      assert.equal(abilityCooldown(run.hero, 2) === 0, state === 'lethal');
      assert.equal(run.hero.spells.cullArmor, state === 'lethal' ? .015 : 0);
      const hit = run.events.find(e => e.type === 'spellhit' && e.abilityKey === 'culling_blade');
      assert.equal(!!hit?.refreshed, state === 'lethal');
    }
    assert.equal(stateHash(g), stateHash(loaded));
  }
});

test('Brann ends Blood Oath on a kill and Reversal counts direct attacks through shields', () => {
  const g = arena('axe'), [h, , foe, second] = g.heroes;
  foe.x = 31.5;
  second.x = 32.75;
  cast(g, 1);
  for (let i = 0; i < 30; i++) updateConquestSpells(g, SIM_DT);
  assert.ok(Math.abs(foe.maxHp - foe.hp - 12) < 1e-8);
  foe.killCount = 1;
  updateConquestSpells(g, SIM_DT);
  assert.equal(h.spells.effects.length, 0);
  const hp = foe.hp;
  h.shieldHp = 150;
  for (let i = 0; i < 10; i++) g._damageUnit(h, 2, null, foe, { spell:true });
  assert.equal(h.spells.helixHits, 0);
  for (let i = 0; i < 6; i++) g._damageUnit(h, 2, null, foe);
  assert.equal(foe.hp, hp);
  assert.equal(h.spells.helixHits, 6);
  g._damageUnit(h, 2, null, foe);
  assert.equal(foe.hp, hp - 100);
  assert.equal(second.hp, second.maxHp - 100);
  assert.equal(h.hp, h.maxHp);
  assert.equal(g.events.filter(e => e.type === 'groundstrike' && e.abilityKey === 'counter_helix').length, 1);
});

test('Cairn’s charged shards keep the firing direction through an overlap and a turn', () => {
  for (const gap of [0,2]) {
    const g = arena('scott'), [h, , front, behind] = g.heroes;
    front.x = h.x + gap;
    behind.x = h.x + 4;
    h.facing = Math.PI / 2;
    const outside = g._spawnUnit('soldier', h.x, h.z + 4, null, 2);
    h.spells.faultT = 1;
    release(g);
    assert.equal(h.spells.faultT, 0);
    // The target can reach the firing position while Cairn turns away.
    front.x = h.x;
    h.facing = 0;
    const loaded = restore(g);
    for (const run of [g, loaded]) {
      for (let i = 0; i < 6; i++) tickHeroProjectiles(run, run.hero, SIM_DT);
      const shards = run.events.find(e => e.type === 'heroimpact' && e.empowered === 'fault_charge');
      assert.deepEqual([shards.dx,shards.dz], [1,0]);
      assert.deepEqual([shards.fx,shards.fz], [h.x,h.z]);
      assert.equal(run.heroes[3].hp, behind.maxHp - 24);
      assert.equal(run.units.find(u => u.id === outside.id).hp, outside.maxHp);
    }
    assert.equal(stateHash(loaded), stateHash(g));
  }
});

test('Soulbloom announces its landing once, including saved and unpowered casts', () => {
  for (const amount of [0,1,2,3,6]) {
    const g = arena('nightshed');
    g.hero.spells.essence = amount;
    cast(g,2);
    const spent = Math.min(3,amount);
    assert.equal(g.events.find(e => e.type === 'cast').essenceSpent,spent);
    const cues = game => game.events.filter(e => e.type === 'groundstrike');
    for (let i = 0; i < 8; i++) updateConquestSpells(g,SIM_DT);
    assert.equal(cues(g).length,0);
    const waiting = restore(g);
    updateConquestSpells(waiting,SIM_DT);
    const [cue] = cues(waiting);
    assert.equal(cue.abilityKey,'soulbloom');
    assert.equal(cue.heroId,waiting.hero.id);
    assert.equal(cue.essenceSpent,spent);
    const opened = restore(waiting);
    for (const run of [waiting,opened]) {
      for (let i = 0; i < 120; i++) updateConquestSpells(run,SIM_DT);
    }
    assert.equal(cues(waiting).length,1);
    assert.equal(cues(opened).length,0);
    assert.equal(stateHash(opened),stateHash(waiting));
  }
});
