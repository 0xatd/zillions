import test from 'node:test';
import assert from 'node:assert/strict';
import { CONQUEST_ID, levelById, SIM_DT } from '../src/config.js';
import { Game } from '../src/game.js';
import { TerrainField } from '../src/terrain.js';
import { abilityCooldown } from '../src/hero-abilities.js';
import { spellAfterAttack, spellState } from '../src/hero-spells.js';
import { stateHash } from '../src/lockstep-hash.js';

const level = levelById(CONQUEST_ID);
const start = (roster, snapshot = null) => new Game(new TerrainField(level.seed, level.theme, level),
  'normal', roster, snapshot, level.id, 'campaign', { rngSeed: 123456 });

function tick(g, count = 1) {
  for (let i = 0; i < count; i++) g.update(SIM_DT);
}

// Use full fixed steps and cast commands. No nearby guards, troops or
// automatic weapons during the test, even if a channel clears Stop.
function duel(key, rival = key, ally = 'draco') {
  const g = start([key, ally, rival, 'draco']);
  g.units = g.heroes.slice();
  g.zombies = [];
  for (const [p, h] of g.heroes.entries()) {
    g.exec({ t: 'hhalt', k: 'stop', p });
    h.cooldown = 100;
    h.level = 6;
    g._refreshHeroDerived(h, false);
  }
  Object.assign(g.heroes[0], { x: 38.75, z: 40.5 });
  Object.assign(g.heroes[2], { x: 41.25, z: 40.5 });
  return g;
}

function cast(g, p, slot) {
  const target = g.heroes[p < 2 ? 2 : 0];
  g.exec({ t: 'cast', p, slot, id: target.id, x: target.x, z: target.z });
  assert.ok(abilityCooldown(g.heroes[p], slot) > 0, 'cast accepted');
}

test('opposing channels that finish together both land, including after a save', () => {
  for (const [key, slot] of [['alexander', 3], ['sniper', 2]]) {
    const g = duel(key);
    cast(g, 2, slot);
    cast(g, 0, slot);
    tick(g, 30);
    const copy = start(g.heroKeys, JSON.parse(JSON.stringify(g.snapshot())));
    for (const match of [g, copy]) {
      const [west, , east] = match.heroes;
      tick(match, 36);
      assert.ok(west.hp > 0 && west.hp < west.maxHp);
      assert.equal(west.hp, east.hp);
      assert.equal(west.spells.effects.length + east.spells.effects.length, 0);
    }
    assert.equal(stateHash(g), stateHash(copy));
  }
});

test('mutual spell kills count both takedowns and award neither dead caster XP', () => {
  for (const [key, slot] of [['lina', 0], ['sven', 0], ['axe', 1], ['danny', 1], ['sniper', 2]]) {
    const g = duel(key), [west, , east] = g.heroes;
    west.hp = east.hp = 1;
    cast(g, 0, slot);
    cast(g, 2, slot);
    tick(g, 65);
    assert.ok(west.dead && east.dead, key);
    assert.deepEqual([west.heroKills, east.heroKills, west.heroDeaths, east.heroDeaths], [1, 1, 1, 1]);
    assert.equal(west.reviveT, east.reviveT);
    assert.deepEqual([west.xp, east.xp], [0, 0]);
    assert.deepEqual(g.events.filter(e => e.type === 'heroElimination').map(e => e.xp), [0, 0]);
  }
});

test('death, a prior stun or a movement order still interrupts a pending channel', () => {
  for (const cause of ['death', 'stun', 'move']) {
    const g = duel('sniper', 'alexander'), [caster, , other] = g.heroes;
    cast(g, 0, 2);
    tick(g, 32);
    if (cause === 'death') g._damageUnit(caster, 9999, null, other);
    if (cause === 'stun') cast(g, 2, 0);
    if (cause === 'move') g.exec({ t: 'horder', p: 0, k: 'move', x: 34.5, z: 40.5 });
    tick(g, 34);
    assert.equal(other.hp, other.maxHp);
    assert.equal(caster.spells.effects.length, 0);
  }
});

test('a released bolt can finish its target after the caster dies', () => {
  const g = duel('alexander', 'sniper'), [caster, , other] = g.heroes;
  other.hp = 1;
  cast(g, 0, 0);
  g._damageUnit(caster, 9999, null, other);
  tick(g, 6);
  assert.ok(caster.dead && other.dead);
  assert.deepEqual([caster.heroKills, caster.xp], [1, 0]);
});

test('only living observers gain essence after a simultaneous spell or basic attack trade', () => {
  for (const spell of [true, false]) {
    const g = duel('nightshed', 'nightshed', 'nightshed');
    const [west, ally, east] = g.heroes;
    Object.assign(ally, { x: 39.5, z: 43.5 });
    for (const p of [0, 2]) {
      const h = g.heroes[p], target = g.heroes[2 - p];
      h.hp = 1;
      if (spell) cast(g, p, 0);
      else {
        h.cooldown = 0;
        g.exec({ t: 'horder', p, k: 'attack', id: target.id, x: target.x, z: target.z });
      }
    }
    tick(g, 30);
    assert.ok(west.dead && east.dead && !ally.dead);
    assert.deepEqual([west, ally, east].map(h => h.spells.essence || 0), [0, 1, 0]);
  }
});

test('two allied Oracles spend their own marks and each collect once from one death', () => {
  const g = duel('nightshed', 'sniper', 'nightshed');
  const [west, ally, target] = g.heroes;
  Object.assign(ally, { x: west.x, z: west.z });
  target.hp = 200;
  for (const p of [0, 1]) {
    spellAfterAttack(g, g.heroes[p], target, 1, { x: target.x - 8, z: target.z });
    cast(g, p, 0);
  }
  tick(g, 8);
  assert.equal(target.heroDeaths, 1);
  assert.deepEqual([west.heroAssists, ally.heroKills], [1, 1]);
  assert.deepEqual([west.spells.essence, ally.spells.essence], [1, 1]);
  const bursts = g.events.filter(e => e.type === 'fractureburst' && e.venom && !e.crossedBand);
  assert.deepEqual(bursts.map(e => e.fromId), [west.id, ally.id]);
});

test('two spells landing on one captain credit one kill, the prior hit, and no duplicate execution', () => {
  const g = duel('lina', 'sniper', 'lina');
  const [west, ally, target] = g.heroes;
  ally.x = west.x;
  ally.z = west.z;
  target.hp = 100;
  cast(g, 0, 0);
  cast(g, 1, 0);
  tick(g, 6);
  assert.equal(target.heroDeaths, 1);
  assert.deepEqual([west.heroAssists, ally.heroKills], [1, 1]);
  assert.deepEqual([west.xp, ally.xp], [18, 36]);

  const axes = duel('axe', 'sniper', 'axe');
  axes.heroes[2].hp = 40;
  for (const p of [0, 1]) {
    const h = axes.heroes[p];
    h.x = 39.5;
    h.z = 40.5;
    cast(axes, p, 2);
  }
  tick(axes, 15);
  const [first, second] = axes.heroes;
  assert.equal(first.heroKills + second.heroKills, 1);
  assert.equal(first.spells.cullArmor, .015);
  assert.equal(abilityCooldown(first, 2), 0);
  assert.equal(second.spells.cullArmor, 0);
  assert.ok(abilityCooldown(second, 2) > 0);
});

test('a healing pulse on the impact tick protects either side equally', () => {
  const hp = [];
  for (const p of [0, 2]) {
    const g = p === 0 ? duel('aaron', 'alexander') : duel('alexander', 'aaron');
    const healer = g.heroes[p];
    healer.hp = 40;
    cast(g, 2 - p, 0);
    tick(g, 3);
    cast(g, p, 1);
    tick(g);
    assert.ok(!healer.dead && healer.hp < 40);
    hp.push(healer.hp);
  }
  assert.equal(hp[0], hp[1]);
});

test('mirrored South attack-moves trigger both earned Counter Helixes, including after restore', () => {
  const roster = ['axe', 'nightshed', 'axe', 'nightshed'];
  const g = new Game(new TerrainField(level.seed, level.theme, level), 'normal', roster,
    null, level.id, 'campaign', { rngSeed: 3816266512 });
  const post = g.conquest.sites[2];
  for (let p = 0; p < 4; p++) g.exec({ t: 'horder', p, k: 'attack', x: post.x, z: post.z });
  // Both captains now take the same two extra strides around their ally.
  // Save on the final wind-up tick, immediately before both lethal hits.
  tick(g, 418);
  const copy = start(roster, JSON.parse(JSON.stringify(g.snapshot())));
  for (const match of [g, copy]) {
    const [west, , east] = match.heroes;
    assert.equal(west.hp, east.hp);
    assert.equal(west.attack.id, east.id);
    assert.equal(east.attack.id, west.id);
    assert.equal(west.attack.t, east.attack.t);
    assert.ok(west.attack.t > 0 && west.attack.t <= SIM_DT);
    assert.deepEqual([west.spells.helixHits, east.spells.helixHits], [6, 6]);
    match.events.length = 0;
    tick(match);
    assert.equal(match.events.filter(e => e.key === 'counter_helix').length, 2);
    assert.equal(match.events.filter(e => e.type === 'heroimpact').length, 2);
    assert.ok(west.dead && east.dead);
    assert.deepEqual([west.heroKills, east.heroKills], [1, 1]);
    assert.deepEqual(match.events.filter(e => e.type === 'heroElimination').map(e => e.xp), [0, 0]);
  }
  assert.equal(stateHash(g), stateHash(copy));
});

test('Last Stand and Counter Helix both land when the same pair of swings earns them', () => {
  for (const seat of [0, 2]) {
    const g = seat === 0 ? duel('axe', 'turtle') : duel('turtle', 'axe');
    const axe = g.heroes[seat], turtle = g.heroes[2 - seat];
    cast(g, 2 - seat, 0);
    for (const p of [0, 2]) {
      const h = g.heroes[p], target = g.heroes[2 - p];
      h.x = p ? 40.5 : 39.5;
      h.cooldown = 0;
      g.exec({ t: 'horder', p, k: 'attack', id: target.id, x: target.x, z: target.z });
    }
    tick(g);
    for (const h of [axe, turtle]) h.attack.t = SIM_DT;
    spellState(axe).helixHits = 6;
    // Each normal hit leaves enough health for its victim to react.
    axe.hp = g.heroDmg(turtle) + 3;
    turtle.hp = 90;
    g.events.length = 0;
    tick(g);
    assert.equal(g.events.filter(e => e.key === 'counter_helix').length, 1);
    assert.ok(axe.dead && turtle.dead);
    assert.deepEqual([axe.heroKills, turtle.heroKills], [1, 1]);
    assert.deepEqual([axe.xp, turtle.xp], [0, 0]);
  }
});

test('repeated North attack-moves cannot reroll the chosen guard or accelerate a shot', () => {
  function run(repeat) {
    const g = start(['sniper', 'tynor', 'sniper', 'tynor']);
    const post = g.conquest.sites[1];
    for (let i = 0; i < 240; i++) {
      for (const [p, h] of g.heroes.entries()) {
        if (!i || (repeat && h.orderKind === 'attack')) {
          g.exec({ t: 'horder', p, k: 'attack', x: post.x, z: post.z });
        }
      }
      tick(g);
    }
    const shots = g.events.filter(e => e.type === 'herorelease').map(e => [e.fromId, e.targetId]);
    assert.ok(shots.length > 0);
    return [stateHash(g), shots];
  }
  assert.deepEqual(run(true), run(false));
});

test('an explicit pursuit follows a moving hero, switches targets and respects Stop', () => {
  const g = duel('sniper'), [h, , rival, partner] = g.heroes;
  h.cooldown = 0;
  const attack = target => g.exec({ t: 'horder', k: 'attack', p: 0, id: target.id, x: target.x, z: target.z });
  partner.x = 41.5;
  partner.z = 40.5;
  attack(rival);
  tick(g);
  const pending = h.attack;
  assert.equal(pending.id, rival.id);
  rival.x += 1;
  attack(rival);
  assert.equal(h.orderX, rival.x);
  assert.equal(h.attack, pending);
  attack(partner);
  assert.equal(h.attack, null);
  tick(g);
  assert.equal(h.attack.id, partner.id);
  g.exec({ t: 'hhalt', p: 0, k: 'stop' });
  tick(g, 40);
  assert.equal(h.attackSerial, 0);
  assert.equal(h.orderKind, 'stop');
});
