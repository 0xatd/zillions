import test from 'node:test';
import assert from 'node:assert/strict';
import { CONQUEST_ID, HEROES, SIM_DT, levelById } from '../src/config.js';
import { applyUnitBuff } from '../src/combat-buffs.js';
import { Game } from '../src/game.js';
import { TerrainField } from '../src/terrain.js';
import { stateHash } from '../src/lockstep-hash.js';
import { castleSideResult } from '../src/castle-relations.js';

const level = levelById(CONQUEST_ID);
const start = (roster, snap = null) => new Game(new TerrainField(level.seed, level.theme, level),
  'normal', roster, snap, level.id, 'campaign', { rngSeed: 123456 });
const copy = game => start(game.heroKeys, JSON.parse(JSON.stringify(game.snapshot())));

function tick(game, count = 1) {
  for (let i = 0; i < count; i++) game.update(SIM_DT);
}
function until(game, predicate, limit = 60) {
  for (let i = 0; i < limit && !predicate(); i++) tick(game);
  assert.ok(predicate(), 'timed out at tick ' + game.steps);
}

function raid(game, seat) {
  const rival = seat < 2 ? 2 : 0;
  const keep = game.hqFor(rival), hero = game.heroes[seat];
  hero.x = keep.cx + (seat < 2 ? -1 : 1) * (game.heroRange(hero) + 1.8);
  hero.z = keep.cz;
  const command = { t: 'horder', p: seat, k: 'attack', rival };
  game.exec(command);
  return { game, command, keep, hero };
}

// Full fixed ticks, with the other three human captains stopped. Isolate
// hero damage by leaving camp troops out and putting towers on cooldown.
function fixture(key = 'sniper', seat = 0) {
  const roster = ['sniper', 'draco', 'sniper', 'turtle'];
  roster[seat] = key;
  const game = start(roster);
  for (let p = 0; p < roster.length; p++) game.exec({ t: 'hhalt', k: 'stop', p });
  game.units = game.heroes.slice();
  for (const b of game.buildings) if (b.kind === 'tower') b.cooldown = 100;
  game.events.length = 0;
  return raid(game, seat);
}

test('Siege approaches from either side, stops at weapon reach and respects haste', () => {
  for (const [key, seat] of [['sniper', 0], ['sven', 2]]) {
    const { game, hero, keep } = fixture(key, seat);
    hero.x = keep.cx + (seat === 0 ? -19 : 19);
    hero.hasteT = 7;
    hero.hasteMult = 1.5;
    tick(game);
    assert.ok(hero.moving && !hero.attack);
    until(game, () => hero.attack?.building, 150);
    const reach = game.heroRange(hero) + keep.size / 2;
    const distance = Math.hypot(hero.x - keep.cx, hero.z - keep.cz);
    assert.ok(distance <= reach && distance > reach - .2);
    assert.equal(hero.moving, false);
    assert.equal(hero.attack.cycle, 1 / (hero.weapon.rof * hero.hasteMult));
    assert.equal(keep.hp, keep.maxHp);
    until(game, () => keep.hp < keep.maxHp);
    assert.equal(hero.attackSerial, 1);
  }
});

test('a ranged Siege winds up, releases and hits the exact Keep after flight', () => {
  const { game, hero, keep } = fixture();
  const hp = keep.hp;
  // Ignore unit-only procs and critical rolls against masonry.
  hero.mods.critChance = 1;
  hero.level = 2;
  const expected = game.heroDmg(hero);
  tick(game);
  assert.equal(hero.attack.id, keep.id);
  assert.equal(hero.attack.building, true);
  assert.equal(keep.hp, hp);
  until(game, () => hero.attackShots.length);
  const release = game.events.find(e => e.type === 'herorelease');
  assert.equal(release.targetKind, 'building');
  assert.equal(release.targetId, keep.id);
  assert.deepEqual([release.tx, release.tz, release.targetSize], [keep.cx, keep.cz, keep.size]);
  assert.equal(hero.attackShots[0].t, release.duration);
  assert.equal(hero.attackShots[0].onHit, null);
  assert.equal(game.events.some(e => e.type === 'shot' && e.fromId === hero.id), false);
  const cooldown = hero.cooldown;
  game.exec({ t:'hdir', p:0, x:-1, z:0 });
  tick(game, Math.ceil(release.duration / SIM_DT) - 1);
  assert.equal(keep.hp, hp);
  assert.equal(game.events.some(e => e.type === 'bhit' || e.type === 'underattack'), false);
  tick(game);
  assert.equal(keep.hp, hp - expected);
  assert.ok(hero.cooldown < cooldown && hero.cooldown > 0);
  assert.equal(hero.attackRecovery, 0);
  assert.equal(game.events.filter(e => e.type === 'underattack').length, 1);
  const [hit] = game.events.filter(e => e.type === 'heroimpact');
  assert.equal(hit.serial, release.serial);
  assert.equal(hit.targetKind, 'building');
  assert.equal(hit.damage, expected);
  assert.equal(hit.crit, false);
  tick(game, 15);
  assert.equal(game.events.filter(e => e.type === 'heroimpact').length, 1);
});

test('an East melee partner contacts once at release and reports only remaining health', () => {
  const { game, keep, hero } = fixture('sven', 3);
  keep.hp = 9;
  tick(game);
  const ticks = Math.ceil(hero.attack.duration / SIM_DT);
  tick(game, ticks - 1);
  assert.equal(keep.hp, 9);
  assert.equal(hero.attackSerial, 0);
  tick(game);
  assert.equal(hero.attackShots.length, 0);
  assert.equal(game.events.find(e => e.type === 'herorelease').duration, 0);
  const impacts = game.events.filter(e => e.type === 'heroimpact');
  assert.equal(impacts.length, 1);
  assert.equal(impacts[0].damage, 9);
  assert.equal(impacts[0].targetId, keep.id);
  assert.deepEqual(castleSideResult(game.castleRelations).winners, [2, 3]);
  assert.equal(game.over, true);
});

test('movement, stop, hold, dodge, stuns, loss of reach and death interrupt preparation', () => {
  for (const key of ['sven', 'sniper']) {
    for (const action of ['move', 'stop', 'hold', 'hdir', 'dodge', 'stun', 'displace', 'death']) {
      const { game, keep, hero } = fixture(key);
      tick(game, 4);
      assert.ok(hero.attack?.building);
      if (action === 'stun') applyUnitBuff(hero, 'rival_stun', 1002, 1, { stun:1 });
      else if (action === 'death') game._damageUnit(hero, 1e4);
      else if (action === 'displace') hero.x -= 10;
      else if (action === 'move') game.exec({ t:'horder', k:'move', p:0, x:20, z:40 });
      else if (action === 'stop' || action === 'hold') game.exec({ t:'hhalt', k:action, p:0 });
      else game.exec({ t:action, p:0, x:-1, z:0 });
      tick(game, 12);
      // Hold may immediately start a fresh attack on a nearby rival.
      assert.equal(game.events.some(e => e.type === 'herorelease' && e.targetId === keep.id),
        false, key + ' ' + action);
      assert.ok(!hero.attack?.building);
      assert.equal(keep.hp, keep.maxHp);
    }
  }
});

test('reissuing Siege every tick on either rival seat neither delays nor accelerates any hero', () => {
  function sustained(key, repeat) {
    const { game, hero, keep, command } = fixture(key);
    const frames = [];
    for (let i = 0; i < 120; i++) {
      if (repeat) game.exec({ ...command, rival: 2 + (i % 2) });
      tick(game);
      if (hero.attackSerial > frames.length) frames.push(game.steps);
    }
    const cycle = 1 / (hero.weapon.rof * SIM_DT);
    assert.ok(frames.length >= 2, key);
    for (let i = 1; i < frames.length; i++) {
      const elapsed = frames[i] - frames[i-1];
      assert.ok(elapsed >= cycle - 1e-7 && elapsed < cycle + 2, key + ' missed its attack rate');
    }
    return { frames, hp: keep.hp };
  }
  for (const key of Object.keys(HEROES)) assert.deepEqual(sustained(key, true), sustained(key, false), key);
});

test('changing priority before release aborts Siege but a released arrow survives shooter death', () => {
  const { game, keep, hero, command } = fixture();
  tick(game, 4);
  const foe = game.heroes[2];
  game.exec({ t: 'horder', p:0, k:'attack', x:foe.x, z:foe.z, id:foe.id });
  assert.equal(hero.attack, null);
  tick(game, 6);
  assert.equal(hero.attack.id, foe.id);
  assert.equal(keep.hp, keep.maxHp);
  game.exec(command);
  until(game, () => hero.attackShots[0]?.building);
  const expected = keep.hp - hero.attackShots[0].damage;
  game._damageUnit(hero, 1e4);
  tick(game, 24);
  assert.ok(hero.dead);
  assert.equal(keep.hp, expected);
  assert.equal(game.events.filter(e => e.type === 'heroimpact').length, 1);
});

test('mid-windup, in-flight and recovery snapshots restore the same attack and hash', () => {
  for (const stage of ['windup', 'flight', 'recovery']) {
    const { game, keep, hero } = fixture(stage === 'recovery' ? 'sven' : 'sniper', 1);
    tick(game, 3);
    if (stage === 'flight') until(game, () => hero.attackShots.length);
    if (stage === 'recovery') {
      until(game, () => keep.hp < keep.maxHp);
      assert.ok(hero.attackRecovery > 0);
    }
    const peer = copy(game);
    for (let i = 0; i < 72; i++) {
      assert.equal(stateHash(game), stateHash(peer), stage + ' at tick ' + game.steps);
      tick(game);
      tick(peer);
    }
    assert.equal(peer.hqFor(2).hp, keep.hp);
    assert.ok(hero.attackSerial >= 3);
  }
});

test('a changed building identity, allegiance or shot payload is never silently accepted', () => {
  const { game, hero, keep } = fixture();
  until(game, () => hero.attackShots.length);
  const changed = copy(game);
  changed.heroes[0].attackShots[0].damage++;
  assert.notEqual(stateHash(changed), stateHash(game));
  for (const mode of ['replacement', 'ally']) {
    const peer = copy(game), target = peer.hqFor(2);
    if (mode === 'replacement') target.id += 500;
    else peer.castleRelations.sides[2] = 0;
    assert.notEqual(stateHash(peer), stateHash(game));
    peer.exec({t:'hhalt', k:'stop', p:0});
    tick(peer, 18);
    assert.equal(target.hp, keep.maxHp);
    assert.equal(peer.events.some(e => e.type === 'heroimpact'), false);
  }
});

test('two lethal shots or swings landing on the same tick allow a draw', () => {
  for (const key of ['sniper', 'sven']) {
    const game = start([key, 'draco', key, 'turtle']);
    const east = raid(game, 0).keep;
    const west = raid(game, 2).keep;
    east.hp = west.hp = 1;
    until(game, () => game.over);
    assert.equal(game.events.filter(e => e.type === 'heroimpact' && e.targetKind === 'building').length, 2);
    assert.ok(castleSideResult(game.castleRelations).draw);
  }
});
