import assert from 'node:assert/strict';
import test from 'node:test';
import { CONQUEST_ID, levelById, SIM_DT } from '../src/config.js';
import { Game } from '../src/game.js';
import { TerrainField } from '../src/terrain.js';
import { abilityCooldown } from '../src/hero-abilities.js';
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

test('Nightshed assigns essence in command order and casts Fang without a distance requirement', () => {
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
