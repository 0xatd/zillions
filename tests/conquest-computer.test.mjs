import assert from 'node:assert/strict';
import test from 'node:test';
import { CONQUEST_ID, SIM_DT, levelById } from '../src/config.js';
import { atHomeKeep } from '../src/conquest.js';
import { Game } from '../src/game.js';
import { commandLaneComputer } from '../src/lane-computer.js';
import { stateHash } from '../src/lockstep-hash.js';
import { TerrainField } from '../src/terrain.js';

const level = levelById(CONQUEST_ID);
function start(roster, difficulty = 'normal', snap = null) {
  return new Game(new TerrainField(level.seed, level.theme, level), difficulty,
    roster, snap, level.id, 'campaign', { rngSeed:649576624 });
}
const copy = g => start(g.heroKeys, g.diffKey, JSON.parse(JSON.stringify(g.snapshot())));

test('a retreating captain guards the gate until healed before resuming a siege on either side', () => {
  for (const seat of [1, 2]) {
    const roster = ['sniper', 'aaron', 'scott', 'draco'];
    roster[seat] = { k:'sven', computer:'normal' };
    const g = start(roster);
    for (const post of g.conquest.sites) post.owner = seat >> 1;
    const keep = g.hqFor(seat), hero = g.heroes[seat];
    const x = keep.cx + (seat < 2 ? 5 : -5);
    const z = keep.cz;
    g._damageUnit(hero, hero.maxHp * .8);
    Object.assign(hero, { x, z });
    g.exec({ t:'horder', p:seat, k:'move', x, z });
    const hurt = hero.hp;
    commandLaneComputer(g, seat);
    assert.equal(hero.raidSeat, null, 'a retreat must not turn into a siege under the tower');
    assert.equal(hero.hp, hurt, 'no free healing');
    for (let tick = 0; tick < 60; tick++) g.update(SIM_DT);
    const restored = copy(g);
    for (const match of [g, restored]) {
      const captain = match.heroes[seat];
      for (let tick = 0; tick < 450 && captain.raidSeat == null; tick++) {
        assert.ok(atHomeKeep(match, captain, seat));
        match.update(SIM_DT);
      }
      assert.equal(captain.raidSeat, seat < 2 ? 2 : 0);
      assert.ok(captain.hp >= captain.maxHp * .6, 'let the normal Keep recovery run');
    }
    assert.equal(stateHash(g), stateHash(restored));
  }
});

test('a recovering captain answers a human call once out of critical health', () => {
  const g = start(['sniper', { k:'sven', computer:'normal' }, 'scott', 'danny']);
  const h = g.heroes[1], home = g.hqFor(1), post = g.conquest.sites[2];
  Object.assign(h, { x:home.cx + 5, z:home.cz, hp:h.maxHp * .18 });
  g.exec({ t:'callPost', p:0, site:post.id });
  commandLaneComputer(g, 1);
  assert.ok(!g.conquest.pings[0].ack);
  assert.notEqual(h.orderX, post.x);
  h.hp = h.maxHp * .5;
  commandLaneComputer(g, 1);
  assert.equal(g.conquest.pings[0].ack, true);
  assert.deepEqual([h.orderX, h.orderZ], [post.x, post.z]);
  assert.equal(g.heroes[0].orderX, null);
});

function postFight({ seat = 2, key = 'tynor', difficulty = 'normal' } = {}) {
  const roster = ['scott', 'alexander', 'sniper', 'turtle'];
  roster[seat] = { k:key, computer:difficulty };
  const g = start(roster, difficulty);
  const posts = g.conquest.sites;
  g.zombies = [];
  for (const post of posts) {
    post.owner = seat >> 1;
    post.guards = 0;
    post.waveT = 14;
  }
  const bot = g.heroes[seat], rival = g.heroes[seat < 2 ? 2 : 0];
  return { g, bot, rival, post:posts[1], seat };
}

test('a ranged captain crosses into a threatened friendly ring before firing', () => {
  for (const seat of [1, 2]) {
    const { g, bot, rival, post } = postFight({ seat });
    Object.assign(bot, { x:post.x + (seat < 2 ? -6 : 6), z:post.z });
    Object.assign(rival, { x:post.x, z:post.z });
    post.claimant = seat < 2 ? 1 : 0;
    post.progress = 3.5;
    commandLaneComputer(g, seat);
    assert.deepEqual([bot.orderKind, bot.orderX, bot.orderZ], ['move', post.x, post.z]);
    const restored = copy(g);
    for (let tick = 0; tick < 50; tick++) {
      g.update(SIM_DT);
      restored.update(SIM_DT);
    }
    assert.equal(post.owner, seat >> 1);
    assert.equal(post.contested, true);
    assert.equal(post.progress, 0);
    assert.ok(bot.attackSerial > 0, 'fight from inside the ring');
    assert.equal(stateHash(g), stateHash(restored));
  }
});

test('a Normal captain finishes the last second of a capture before setting off for a siege', () => {
  const { g, bot, post, seat } = postFight();
  Object.assign(bot, { x:post.x, z:post.z });
  Object.assign(post, { owner:0, claimant:1, progress:4 });
  commandLaneComputer(g, seat);
  assert.equal(bot.orderKind, 'hold');
  for (let tick = 0; tick < 35; tick++) g.update(SIM_DT);
  assert.equal(post.owner, 1);
  assert.equal(g.conquest.reinforcements[1], 3);
  assert.equal(bot.raidSeat, 0);
});

test('a hurt ally stays for a Spring pulse and can still answer a call to another post', () => {
  const { g, bot, post, seat } = postFight({ seat:1 });
  Object.assign(bot, { x:post.x, z:post.z, hp:bot.maxHp * .4 });
  g.exec({ t:'outpost', p:0, kind:'spring', site:post.id });
  commandLaneComputer(g, seat);
  assert.equal(bot.orderKind, 'hold');
  for (let tick = 0; tick < 31; tick++) g.update(SIM_DT);
  assert.ok(g.conquest.springHealing[0] > 0);
  g.exec({ t:'callPost', p:0, site:2 });
  commandLaneComputer(g, seat);
  assert.equal(bot.orderZ, g.conquest.sites[2].z);
  assert.equal(g.conquest.pings[0].ack, true);
});

test('a captain keeps marching when there is no time to interrupt a distant capture', () => {
  for (const [difficulty, range, progress] of [['casual', 7, 1], ['normal', 9, 4.9], ['brutal', 20, 0]]) {
    const { g, bot, rival, post, seat } = postFight({ difficulty });
    Object.assign(bot, { x:post.x + range, z:post.z });
    Object.assign(rival, { x:post.x, z:post.z });
    Object.assign(post, { claimant:0, progress });
    commandLaneComputer(g, seat);
    assert.equal(bot.raidSeat, 0, difficulty);
  }
});
