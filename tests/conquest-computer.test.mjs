import assert from 'node:assert/strict';
import test from 'node:test';
import { CONQUEST_ID, SIM_DT, levelById } from '../src/config.js';
import { fieldTeam } from '../src/briarford.js';
import { soloLineup } from '../src/solo-teams.js';
import { applyUnitBuff } from '../src/combat-buffs.js';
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

function postFight({ seat = 2, key = 'tynor', difficulty = 'normal', bothBots = false } = {}) {
  const roster = ['scott', 'alexander', 'sniper', 'turtle'];
  if (roster.includes(key)) roster[roster.indexOf(key)] = roster[seat];
  roster[seat] = { k:key, computer:difficulty };
  if (bothBots) roster[seat ^ 1] = { k:roster[seat ^ 1], computer:difficulty };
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

test('a Casual captain stays on the attack and stronger rivals judge whether they can reach the ring', () => {
  for (const [difficulty, range, progress] of [['casual', 7, 1], ['normal', 9, 4.9], ['brutal', 20, 0]]) {
    const { g, bot, rival, post, seat } = postFight({ difficulty });
    Object.assign(bot, { x:post.x + range, z:post.z });
    Object.assign(rival, { x:post.x, z:post.z });
    Object.assign(post, { claimant:0, progress });
    commandLaneComputer(g, seat);
    assert.equal(bot.raidSeat, 0, difficulty);
  }
});

function besieged(seat = 1, bothBots = false) {
  const { g, bot, rival } = postFight({ seat, key:'sven', bothBots });
  const friend = g.heroes[seat ^ 1], keep = g.hqFor(seat);
  for (const post of g.conquest.sites) post.owner = 1 - (seat >> 1);
  const sign = seat < 2 ? 1 : -1;
  Object.assign(bot, { x:keep.cx + sign * 9, z:keep.cz });
  Object.assign(friend, { x:keep.cx + sign * 5, z:keep.cz });
  Object.assign(rival, { x:keep.cx + sign * 11, z:keep.cz });
  return { g, seat, keep, sign, bot, rival, friend };
}

test('when a human is defending a healthy Keep, their partner can slip out onto a side road', () => {
  for (const seat of [1, 3]) {
    const { g, bot, keep } = besieged(seat);
    commandLaneComputer(g, seat);
    assert.equal(bot.orderKind, 'move');
    assert.ok(Math.abs(bot.orderZ - keep.cz) > 10, 'go around the fight');
    for (const post of g.conquest.sites) {
      const { g:other, bot:captain, friend } = besieged(seat);
      other.exec({ t:'horder', p:seat ^ 1, k:'attack', x:post.x, z:post.z });
      commandLaneComputer(other, seat);
      assert.equal(friend.orderZ, post.z);
      assert.deepEqual([captain.orderX, captain.orderZ], [bot.orderX, bot.orderZ],
        'ignore a partner’s private destination');
    }
    g.exec({ t:'hhalt', p:seat ^ 1, k:'hold' });
    const restored = copy(g);
    for (let tick = 0; tick < 120; tick++) {
      g.update(SIM_DT);
      restored.update(SIM_DT);
    }
    assert.ok(Math.abs(bot.z - keep.cz) > 10, 'reach the upper or lower road');
    assert.equal(stateHash(g), stateHash(restored));
  }
});

test('keep one captain on defense and hear the partner’s explicit recall on a breakout', () => {
  const { g, seat, bot, keep, friend, sign } = besieged(3, true);
  commandLaneComputer(g, seat ^ 1);
  commandLaneComputer(g, seat);
  const cover = [keep.cx + sign * 5, keep.cz];
  assert.equal([bot, friend].filter(h => h.orderKind === 'move').length, 1);
  assert.equal([bot, friend].filter(h => h.orderKind === 'hold' ||
    (h.orderX === cover[0] && h.orderZ === cover[1])).length, 1);
  const recall = besieged();
  commandLaneComputer(recall.g, 1);
  recall.g.exec({ t:'callKeep', p:0, attack:false });
  commandLaneComputer(recall.g, 1);
  assert.equal(recall.g.conquest.pings[0].ack, true);
  assert.deepEqual([recall.bot.orderX, recall.bot.orderZ], [recall.keep.cx + 5, recall.keep.cz]);
});

test('a captain stays with the defender when the Keep could fall during the crossing', () => {
  for (const seat of [1, 3]) {
    const { g, bot, keep, sign } = besieged(seat);
    keep.hp = keep.maxHp * .15;
    commandLaneComputer(g, seat);
    assert.deepEqual([bot.orderKind, bot.orderX, bot.orderZ], ['attack', keep.cx + sign * 5, keep.cz]);
  }
});

test('a flank responds to a guard only if a teammate can see them', () => {
  for (const [scout, hidden] of [[false, false], [true, false], [true, true]]) {
    const { g, bot, keep, friend } = besieged();
    const north = g.conquest.sites[1];
    Object.assign(g.heroes[3], { x:north.x - 9, z:north.z, weaveT:hidden ? 2 : 0 });
    if (scout) Object.assign(friend, { x:keep.cx + 7, z:keep.cz - 7 });
    commandLaneComputer(g, 1);
    assert.equal(bot.orderZ > keep.cz, scout && !hidden);
  }
});

test('a retreating captain spends an available leap toward cover before running', () => {
  for (const [key, skill] of [
    ['torren','horn_rush'], ['scott','stonebound'], ['turtle','bastion'],
    ['sniper','windstep'], ['corvin','raven_step'],
  ]) {
    const { g, bot, rival, seat } = postFight({ key });
    Object.assign(bot, { level:3, hp:bot.maxHp * .16, x:45, z:40.5 });
    Object.assign(rival, { x:41, z:40.5 });
    commandLaneComputer(g, seat);
    assert.ok(bot.x > 49, key + ' got closer to safety');
    assert.deepEqual([bot.orderKind, bot.orderX], ['move', g.hqFor(seat).cx - 5]);
    assert.deepEqual(g.events.filter(e => e.type === 'cast').map(e => e.key), [skill]);
    assert.equal(g.events.some(e => e.type === 'deny'), false);
  }
});

test('Corvin uses a safer feather but never returns to one left behind on a retreat', () => {
  for (const retreat of [false, true]) {
    const { g, bot, rival, seat } = postFight({ key:'corvin' });
    Object.assign(bot, { level:3, x:45, z:40.5 });
    g.exec({ t:'cast', p:seat, slot:0, x:retreat ? 50 : 40, z:40.5 });
    const prior = bot.x;
    assert.equal(prior, retreat ? 50 : 40);
    bot.hp = bot.maxHp * .15;
    Object.assign(rival, { x:prior - 2, z:bot.z });
    commandLaneComputer(g, seat);
    assert.equal(bot.x, retreat ? prior : 45);
    assert.equal(bot.orderX, g.hqFor(seat).cx - 5);
  }
});

test('a rooted Torren keeps the retreat order without spending his charge', () => {
  const { g, bot, rival, seat } = postFight({ key:'torren' });
  Object.assign(bot, { hp:bot.maxHp * .16, x:45, z:40.5 });
  Object.assign(rival, { x:41, z:40.5 });
  applyUnitBuff(bot, 'root', rival.id, 2, { root:1 });
  commandLaneComputer(g, seat);
  assert.equal(bot.x, 45);
  assert.deepEqual([bot.orderKind, bot.orderX], ['move', g.hqFor(seat).cx - 5]);
  assert.equal(g.events.some(e => e.type === 'deny' || e.type === 'cast'), false);
});

test('a wounded captain returns to a nearby friendly Spring only on a clear approach', () => {
  for (const seat of [1, 3]) {
    const { g, bot, post } = postFight({ seat });
    const forward = seat === 1 ? 1 : -1;
    g.exec({ t:'outpost', p:seat ^ 1, kind:'spring', site:post.id });
    Object.assign(bot, { x:post.x - 8 * forward, z:post.z, hp:bot.maxHp * .46 });
    commandLaneComputer(g, seat);
    assert.deepEqual([bot.orderKind, bot.orderX, bot.orderZ], ['move', post.x, post.z]);
    for (let t = 0; t < 330 && bot.raidSeat == null; t++) g.update(SIM_DT);
    assert.ok(g.conquest.springHealing[seat >> 1] > 0);
    assert.ok(bot.hp >= bot.maxHp * .65);
    assert.equal(bot.raidSeat, seat === 1 ? 2 : 0);
  }
  const { g, bot, rival, post } = postFight({ seat:1 });
  g.exec({ t:'outpost', p:0, kind:'spring', site:post.id });
  Object.assign(bot, { x:post.x - 8, z:post.z, hp:bot.maxHp * .46 });
  Object.assign(rival, { x:post.x + 6, z:post.z });
  commandLaneComputer(g, 1);
  assert.notEqual(bot.orderZ, post.z, 'avoid a visible ambush on the Spring');
  rival.weaveT = 2;
  commandLaneComputer(g, 1);
  assert.equal(bot.orderZ, post.z, 'a concealed rival cannot redirect the choice');
});

test('a captain intercepts a rival closing on a wounded partner, on either side', () => {
  for (const seat of [1, 3]) {
    const { g, bot, rival } = postFight({ seat });
    const friend = g.heroes[seat ^ 1], sign = seat === 1 ? 1 : -1;
    Object.assign(bot, { x:40 - 9 * sign, z:40.5 });
    Object.assign(friend, { hp:friend.maxHp * .52, x:40, z:40.5 });
    Object.assign(rival, { x:40 + 3 * sign, z:40.5 });
    commandLaneComputer(g, seat);
    assert.equal(bot.orderId, rival.id);
    const restored = copy(g);
    for (let t = 0; t < 60; t++) {
      g.update(SIM_DT);
      restored.update(SIM_DT);
    }
    assert.equal(stateHash(g), stateHash(restored));
    assert.ok(bot.attackSerial > 0);
    assert.equal(friend.orderId, null);
    rival.weaveT = 2;
    commandLaneComputer(g, seat);
    assert.equal(bot.orderId, null, 'end the pursuit when the enemy disappears');
  }
});

test('a rescue cannot out a concealed partner, expose a hidden foe, or override a call', () => {
  for (const option of ['ally', 'enemy', 'call', 'healthy', 'casual']) {
    const difficulty = option === 'casual' ? 'casual' : 'normal';
    const { g, bot, rival } = postFight({ seat:1, difficulty });
    const friend = g.heroes[0];
    Object.assign(bot, { x:31, z:40.5 });
    Object.assign(friend, { hp:friend.maxHp * (option === 'healthy' ? 1 : .5), x:40, z:40.5 });
    Object.assign(rival, { x:43, z:40.5 });
    if (option === 'ally') friend.weaveT = 2;
    if (option === 'enemy') rival.weaveT = 2;
    if (option === 'call') g.exec({ t:'callPost', p:0, site:1 });
    commandLaneComputer(g, 1);
    assert.equal(bot.orderId, null, option);
    if (option === 'call') assert.equal(bot.orderZ, g.conquest.sites[1].z);
    else assert.equal(bot.raidSeat, 2, option);
  }
});

test('an interception tolerates a sidestep and ends when the threat pulls away', () => {
  const { g, bot, rival } = postFight({ seat:1 });
  Object.assign(bot, { x:31, z:40.5 });
  Object.assign(g.heroes[0], { x:40, z:40.5, hp:g.heroes[0].maxHp * .52 });
  Object.assign(rival, { x:43, z:40.5 });
  commandLaneComputer(g, 1);
  assert.equal(bot.orderId, rival.id);
  rival.x = 47.5;
  commandLaneComputer(g, 1);
  assert.equal(bot.orderId, rival.id);
  rival.x = 50;
  commandLaneComputer(g, 1);
  assert.equal(bot.raidSeat, 2);

  const keep = g.hqFor(2);
  Object.assign(bot, { x:keep.cx - 8, z:keep.cz });
  Object.assign(g.heroes[0], { x:keep.cx - 13, z:keep.cz });
  Object.assign(rival, { x:keep.cx - 12, z:keep.cz });
  commandLaneComputer(g, 1);
  assert.equal(bot.raidSeat, 2, 'stay on the Keep once in striking distance');
});

test('a captain waits for an imminent wave but answers a Siege call immediately', () => {
  for (const call of [false, true]) {
    const { g, bot, post } = postFight({ seat:1, key:'sven' });
    Object.assign(bot, { x:post.x, z:post.z });
    post.waveT = 2;
    commandLaneComputer(g, 1);
    assert.equal(bot.orderKind, 'hold');
    if (call) {
      g.exec({ t:'callKeep', p:0, attack:true });
      commandLaneComputer(g, 1);
      assert.equal(g.conquest.pings[0].ack, true);
      assert.equal(g.conquest.reinforcements[0], 0);
    } else {
      for (let tick = 0; tick < 62; tick++) g.update(SIM_DT);
      assert.ok(g.conquest.reinforcements[0] >= 2);
    }
    assert.equal(bot.raidSeat, 2);
  }
});

test('an isolated captain fights the visible blocker until an escort arrives', () => {
  for (const seat of [1, 3]) {
    const { g, bot, rival } = postFight({ seat, key:'sven' });
    const foe = seat < 2 ? 2 : 0, keep = g.hqFor(foe), forward = seat < 2 ? 1 : -1;
    Object.assign(bot, { x:keep.cx - 19 * forward, z:keep.cz });
    Object.assign(rival, { x:keep.cx - 13 * forward, z:keep.cz });
    commandLaneComputer(g, seat);
    assert.equal(bot.raidSeat, null);
    assert.equal(bot.orderKind, 'attack');
    assert.ok(Math.abs(bot.orderX - keep.cx) < 8);
    rival.weaveT = 2;
    commandLaneComputer(g, seat);
    assert.equal(bot.raidSeat, foe, 'never wait on a hidden enemy');
    rival.weaveT = 0;
    Object.assign(g.heroes[seat ^ 1], { x:bot.x + forward, z:keep.cz });
    commandLaneComputer(g, seat);
    assert.equal(bot.raidSeat, foe);
  }
});

test('a viable ally finishes the crossing with a human even after the Siege call expires', () => {
  const { g, bot } = postFight({ seat:1, key:'turtle' });
  const keep = g.hqFor(2);
  for (const p of g.conquest.sites) p.owner = 1;
  for (const opponent of g.heroes.slice(2)) Object.assign(opponent, { x:40, z:23.5 });
  Object.assign(bot, { x:19, z:keep.cz });
  g.exec({ t:'horder', p:0, k:'attack', rival:2 });
  g.exec({ t:'callKeep', p:0, attack:true });
  commandLaneComputer(g, 1);
  assert.equal(g.conquest.pings[0].ack, true);
  assert.equal(bot.raidSeat, 2);
  for (let tick = 0; tick < 450; tick++) g.update(SIM_DT);
  assert.equal(g.conquest.pings[0], null);
  assert.equal(bot.raidSeat, 2);
  assert.ok(bot.attackSerial > 0 && keep.hp < keep.maxHp, 'reach and strike the Keep');
  g.exec({ t:'callKeep', p:0, attack:false });
  commandLaneComputer(g, 1);
  assert.equal(bot.raidSeat, null, 'a recall always wins');
});

test('losing one post does not pull an attacker off a nearly fallen Keep', () => {
  const { g, bot, post } = postFight({ seat:3, key:'sven' });
  const keep = g.hqFor(0);
  keep.hp = keep.maxHp * .1;
  Object.assign(bot, { x:keep.cx + 4, z:keep.cz });
  post.owner = 0;
  g.exec({ t:'horder', p:3, k:'attack', rival:0 });
  commandLaneComputer(g, 3);
  assert.equal(bot.raidSeat, 0);
});

test('Corvin resumes a committed raid after a Raven Step through the front line', () => {
  const { g, bot, rival } = postFight({ seat:2, key:'corvin' });
  const keep = g.hqFor(0);
  Object.assign(bot, { x:28, z:keep.cz });
  Object.assign(rival, { x:22, z:keep.cz });
  Object.assign(g.heroes[1], { x:20, z:keep.cz });
  g.exec({ t:'horder', p:2, k:'attack', rival:0 });
  commandLaneComputer(g, 2);
  assert.equal(bot.x, 22);
  assert.equal(bot.raidSeat, 0);
});

test('a Casual pair contests the richer ridge first, leaving a route into the ford', () => {
  for (const difficulty of ['casual', 'normal', 'brutal']) {
    const g = start(soloLineup('sniper', difficulty), difficulty);
    const [crossing, north, south] = g.conquest.sites;
    commandLaneComputer(g, 2);
    commandLaneComputer(g, 3);
    assert.equal(g.heroes[2].orderZ, crossing.z);
    assert.equal(g.heroes[3].orderZ, difficulty === 'casual' ? north.z : south.z);
    north.owner = 1;
    commandLaneComputer(g, 3);
    assert.equal(g.heroes[3].orderZ, south.z, 'after the first capture the ford is fair game');
  }
  const g = start(fieldTeam(['sniper', 'draco'], 'casual', true), 'casual');
  commandLaneComputer(g, 3);
  assert.equal(g.heroes[3].orderZ, g.conquest.sites[2].z, 'a human opponent retains their regular partner');
});

test('a new Fen can read the opening tip, march to South and call for help before a first capture', () => {
  const g = start(soloLineup('sniper', 'casual'), 'casual');
  const south = g.conquest.sites[2];
  g.inputLog = [];
  while (g.steps < 270) g.update(SIM_DT);
  g.exec({ t:'horder', p:0, k:'attack', x:south.x, z:south.z });
  while (g.steps < 356) g.update(SIM_DT);
  g.exec({ t:'callPost', p:0, site:south.id });
  while (g.time < 45 && !g.hero.dead && !g.conquest.contributions[0].captures) g.update(SIM_DT);
  assert.equal(g.hero.heroDeaths, 0, 'get a first wave before a first death');
  assert.equal(south.owner, 0);
  assert.equal(g.conquest.contributions[0].captures, 1);
  assert.ok(g.conquest.reinforcements[0] >= 3);
  assert.deepEqual(g.inputLog.map(([, c]) => c.t), ['horder', 'callPost']);
});
