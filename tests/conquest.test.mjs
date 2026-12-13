import test from 'node:test';
import assert from 'node:assert/strict';
import { CONQUEST_ID, SIM_DT, levelById } from '../src/config.js';
import { CAPTURE_SECONDS, WAVE_SECONDS, advanceConquest } from '../src/conquest.js';
import { commandLaneComputer } from '../src/lane-computer.js';
import { buildShareReplay, openReplay, playReplayTo, replayShare, validateShareReplay } from '../src/share-replay.js';
import { rivalInView } from '../src/fog-of-war.js';
import { guestCommand } from '../src/multiplayer-command.js';
import { Game } from '../src/game.js';
import { TerrainField } from '../src/terrain.js';
import { stateHash } from '../src/lockstep-hash.js';
import { castleSideResult } from '../src/castle-relations.js';

const level = levelById(CONQUEST_ID);
function start(roster = 'sniper', snap = null, difficulty = 'normal') {
  return new Game(new TerrainField(level.seed, level.theme, level), difficulty, roster,
    snap, level.id, 'campaign', { rngSeed: 123456 });
}

test('Conquest fixes sides, drops outside advantages and shares two Keeps', () => {
  const game = start([{ k: 'sniper', camp: { level: 22, relics: ['targeting_optic'] }, team: 3 }, 'draco']);
  assert.deepEqual(game.castleRelations.sides, [0, 0, 1, 1]);
  assert.deepEqual(game.computerSeats, { 2: 'normal', 3: 'normal' });
  assert.deepEqual(game.relics, []);
  assert.strictEqual(game.hqFor(0), game.hqFor(1));
  assert.strictEqual(game.hqFor(2), game.hqFor(3));
  assert.notEqual(game.hqFor(0), game.hqFor(2));
  for (const [seat, hero] of game.heroes.entries()) {
    assert.equal(hero.level, 1);
    assert.equal(game.stanceFor(seat), 'attack');
    assert.ok(game.units.some(u => u.ownerSeat === seat && !u.hero));
  }
  game._damageBuilding(game.hqFor(3), 99999);
  game.update(SIM_DT);
  assert.deepEqual(castleSideResult(game.castleRelations).winners, [0, 1]);
  assert.equal(game.over, true);
});

test('Guards and opponents deny capture, a clear hold reinforces now and on each wave', () => {
  const g = start();
  const post = g.conquest.sites[0];
  const enter = h => { h.x = post.x; h.z = post.z; };
  const guests = () => g.units.filter(u => u.conquestPost === 0);
  enter(g.heroes[0]);
  advanceConquest(g, CAPTURE_SECONDS);
  assert.equal(post.owner, null);
  g.zombies = g.zombies.filter(z => !post.guardIds.includes(z.id));
  advanceConquest(g, CAPTURE_SECONDS - 1);
  assert.equal(post.progress, 4);
  enter(g.heroes[2]);
  advanceConquest(g, 1);
  assert.equal(post.contested, true);
  assert.equal(post.progress, 0);
  g.heroes[2].x = 60;
  advanceConquest(g, CAPTURE_SECONDS);
  assert.equal(post.owner, 0);
  assert.equal(guests().length, 3);
  advanceConquest(g, WAVE_SECONDS);
  assert.equal(guests().length, 5);
  g.heroes[0].x = 20;
  enter(g.heroes[2]);
  advanceConquest(g, CAPTURE_SECONDS);
  assert.equal(post.owner, 1);
  assert.deepEqual(g.conquest.captures, [1, 1]);
  assert.deepEqual(g.conquest.reinforcements, [5, 3]);
  assert.ok(guests().slice(-3).every(u => u.ownerSeat >= 2));
});

test('A post rally directs the allied bot, expires and leaves human and enemy orders alone', () => {
  const g = start();
  assert.deepEqual(g.heroKeys, ['sniper', 'draco', 'tiger', 'turtle']);
  const post = g.conquest.sites[2];
  g.exec({ t: 'rally', p: 0, x: post.x + 2, z: post.z });
  assert.deepEqual(g.conquest.pings, [{ player: 0, site: 2, until: 12 }, null]);
  assert.equal(g.stanceFor(0), 'attack');
  for (let i = 0; i < 15; i++) g.update(SIM_DT);
  assert.equal(g.heroes[1].orderZ, post.z);
  assert.equal(g.heroes[0].orderKind, null);
  assert.equal(g.conquest.pings[1], null);
  for (let i = 15; i < 12 / SIM_DT; i++) g.update(SIM_DT);
  assert.equal(g.conquest.pings[0], null);
  g.exec({ t: 'rally', p: 0, x: 23, z: 40 });
  assert.equal(g.stanceFor(0), 'rally');
  assert.equal(g.conquest.pings[0], null);
});

test('Conquest bots defeat guards, take posts and finish an undefended match after resuming', () => {
  const g = start();
  g.inputLog = [];
  for (let i = 0; i < 13 / SIM_DT; i++) g.update(SIM_DT);
  const snapshot = JSON.parse(JSON.stringify(g.snapshot()));
  const before = stateHash(g);
  assert.ok(g.zombies.length < 8);
  const finish = game => {
    while (!game.over && game.steps < 600 / SIM_DT) game.update(SIM_DT);
    assert.ok(game.conquest.captures[1] > 0);
    assert.equal(game.events.some(e => e.type === 'deny'), false);
    assert.deepEqual(castleSideResult(game.castleRelations)?.winners, [2, 3]);
    assert.ok(game.time >= 90, 'a beginner should have time to return and fight');
    return [game.steps, stateHash(game)];
  };
  const result = finish(g);
  assert.deepEqual(g.inputLog, [], 'computer actions must regenerate without playback commands');
  const restored = start(snapshot.heroKeys, snapshot);
  assert.equal(stateHash(restored), before);
  const post = restored.conquest.sites[0];
  post.progress += 1;
  assert.notEqual(stateHash(restored), before, 'capture clock belongs to the lockstep state');
  post.progress = snapshot.conquest.sites[0].progress;
  assert.deepEqual(finish(restored), result);
});

test('The Keep, flank and post footprints are connected and starting forces are equal', () => {
  const g = start(['tynor', 'tynor', 'tynor', 'tynor']);
  assert.deepEqual(g.computerSeats, {});
  const open = (x, z) => g._safeTile(x + .5, z + .5);
  const queue = [[19, 39]];
  const seen = new Set();
  for (const [x, z] of queue) {
    const i = g.map.idx(x, z);
    if (seen.has(i) || !open(x, z)) continue;
    seen.add(i);
    queue.push([x + 1, z], [x - 1, z], [x, z + 1], [x, z - 1]);
  }
  for (const actor of [...g.conquest.sites, ...g.units, ...g.zombies]) {
    assert.ok(seen.has(g.map.idx(Math.floor(actor.x), Math.floor(actor.z))));
  }
  for (const seat of [0, 1]) {
    const troops = p => g.units.filter(u => u.ownerSeat === p).map(u => [u.key, u.maxHp]);
    assert.deepEqual(troops(seat), troops(seat + 2));
    assert.equal(g.hqFor(seat).maxHp, g.hqFor(seat + 2).maxHp);
    assert.equal(g.goldFor(seat), g.goldFor(seat + 2));
  }
});

test('Restored controller metadata recreates the same replay and rematch lineup', () => {
  const g = start([{ k: 'draco' }, { k: 'tiger', human: true }, { k: 'turtle', computer: 'brutal' }]);
  assert.deepEqual(g.heroKeys, ['draco', 'tiger', 'turtle', 'sniper']);
  assert.deepEqual(g.computerSeats, { 2: 'brutal', 3: 'normal' });
  const snapshot = JSON.parse(JSON.stringify(g.snapshot()));
  const restored = start(snapshot.heroKeys, snapshot);
  assert.deepEqual(restored.heroSetups, g.heroSetups);
  assert.deepEqual(start(restored.heroSetups).computerSeats, g.computerSeats);
  assert.ok(!restored.messages.some(m => m.text.includes('city stands')), 'rejoining should not show a siege message');
});

test('An invited ally can call a post but cannot redirect the host, buy their camp or switch sides', () => {
  const g = start(['tynor', 'scott']);
  const send = input => guestCommand(input, 1, g.heroes.length, g);
  const post = g.conquest.sites[1];
  const rally = { t: 'rally', x: post.x, z: post.z };
  for (const p of [0, 2, 3]) {
    assert.equal(send({ ...rally, p }), null);
    assert.equal(send({ ...rally, t: 'horder', k: 'attack', p }), null);
  }
  g.exec(send(rally));
  assert.equal(g.conquest.pings[0].player, 1);
  assert.equal(g.conquest.pings[1], null);
  assert.equal(g.heroes[0].orderKind, null);
  const camp = g.plots.find(p => p.ownerSeat === 0 && p.kind === 'camp_militia');
  g.commanderBases[1].gold = 100;
  g.exec(send({ t: 'raise', id: camp.id }));
  assert.ok(!camp.work);
  assert.equal(g.goldFor(1), 100);
  g.exec(send({ t: 'diplomacy', action: 'offer', to: 2 }));
  assert.deepEqual(g.castleRelations.sides, [0, 0, 1, 1]);
});

test('Post approaches trade heavy resistance for early kills or a quick crossing', () => {
  const g = start();
  const [centre, north, south] = g.conquest.sites.map(post =>
    g.zombies.filter(z => post.guardIds.includes(z.id)));
  const strength = guards => guards.reduce((hp, z) => hp + z.hp, 0);
  assert.ok(strength(centre) > strength(north) && strength(north) > strength(south));
  assert.equal(north.filter(z => z.def.ranged).length, 2);
  assert.equal(south.filter(z => z.def.ranged).length, 0);
});

test('Changing difficulty scales opponents and leaves the allied reserve dependable', () => {
  for (const difficulty of ['casual', 'normal', 'brutal']) {
    const g = start('sniper', null, difficulty);
    assert.deepEqual(g.computerSeats, { 1: 'normal', 2: difficulty, 3: difficulty });
    const duo = start(['sniper', 'draco'], null, difficulty);
    assert.deepEqual(duo.computerSeats, { 2: difficulty, 3: difficulty });
    for (const seat of [0, 1]) {
      assert.equal(g.goldFor(seat), g.goldFor(seat + 2));
      assert.equal(g.hqFor(seat).hp, g.hqFor(seat + 2).hp);
    }
  }
});

test('The selected difficulty teaches both teams to spend mana on support and control', () => {
  // Tiger has four active skills and starts with two. Draco gains his
  // second action at level 2 even on Brutal.
  for (const [difficulty, level, slots] of [
    ['casual', 2, [0, 0]], ['normal', 1, [0, 0]], ['normal', 2, [1, 1]],
    ['brutal', 1, [0, 1]], ['brutal', 2, [1, 1]],
  ]) {
    const g = start(['sniper', { k: 'draco', computer: difficulty }], null, difficulty);
    assert.deepEqual(g.computerSeats, { 1: difficulty, 2: difficulty, 3: difficulty });
    const [, draco, tiger] = g.heroes;
    g.zombies = [];
    g.inputLog = [];
    for (const [index, hero] of [draco, tiger].entries()) {
      hero.level = level;
      hero.moving = true;
      hero.x = 37 + index * 5;
      hero.z = 40.5;
    }
    for (const seat of [1, 2]) {
      const hero = g.heroes[seat];
      commandLaneComputer(g, seat);
      const spell = hero.spells.effects[0];
      assert.equal(spell.slot, slots[seat - 1]);
      assert.ok(hero.spells.mana < hero.def.mana);
      hero.spells.mana = 0;
      for (let i = 0; i < 8; i++) commandLaneComputer(g, seat);
      assert.equal(hero.spells.effects.length, 1);
    }
    assert.deepEqual(g.inputLog, []);
    assert.equal(g.events.some(e => e.type === 'deny'), false);
  }
});

test('A hurt commander backs off under pressure and keeps retreating after a reload', () => {
  const g = start();
  const h = g.heroes[1], enemy = g.heroes[2];
  h.x = 42; h.z = 42; h.hp = h.maxHp * .2;
  enemy.x = 43; enemy.z = 42;
  commandLaneComputer(g, 1);
  const cover = [g.hqFor(1).cx + 5, g.hqFor(1).cz];
  assert.deepEqual([h.orderKind, h.orderX, h.orderZ], ['move', ...cover]);
  const snap = JSON.parse(JSON.stringify(g.snapshot()));
  const restored = start(snap.heroKeys, snap);
  const retreating = restored.heroes[1];
  retreating.x = 26;
  commandLaneComputer(restored, 1);
  assert.deepEqual([retreating.orderKind, retreating.orderX, retreating.orderZ], ['move', ...cover]);
  [retreating.x, retreating.z] = cover;
  commandLaneComputer(restored, 1);
  assert.equal(retreating.orderKind, 'attack');
});

test('A comeback uses only visible threats when comparing two routes', () => {
  const g = start();
  const [centre] = g.conquest.sites;
  for (const post of g.conquest.sites) post.owner = 1;
  const [, bot, enemy] = g.heroes;
  enemy.x = centre.x;
  enemy.z = centre.z;
  commandLaneComputer(g, 1);
  assert.equal(bot.orderZ, centre.z, 'a hidden defender cannot change the destination');
  g.heroes[0].x = 33;
  commandLaneComputer(g, 1);
  assert.notEqual(bot.orderZ, centre.z, 'an allied scout reveals a better route');
});

test('A paid home camp sends two troops immediately and every 21 seconds thereafter', () => {
  const g = start(['tynor', 'scott']);
  const camp = g.plots.find(p => p.kind === 'camp_militia' && p.ownerSeat === 1);
  const count = () => g.units.filter(u => u.camp === camp.id).length;
  const tick = n => { for (let i = 0; i < n; i++) g._updateCamps(SIM_DT); };
  const wave = 21 / SIM_DT;
  assert.equal(count(), 1);
  tick(wave - 1);
  assert.equal(count(), 1);
  tick(1);
  assert.equal(count(), 2);
  const [offer] = g.plotOffers(camp);
  assert.equal(offer.cost, 42);
  assert.equal(offer.mode, 'upgrade');
  g.commanderBases[1].gold = offer.cost;
  g.exec(guestCommand({ t: 'raise', id: camp.id, b: offer.key }, 1, 4, g));
  assert.equal(g.goldFor(1), 0);
  assert.equal(camp.tier, 1);
  g._updatePlots(offer.time);
  assert.equal(camp.tier, 2);
  assert.equal(count(), 4);
  assert.deepEqual(g.plotOffers(camp), []);
  for (let n = 4; n <= 6; n += 2) {
    tick(wave - 1);
    assert.equal(count(), n);
    tick(1);
    assert.equal(count(), n + 2);
  }
});

test('A lone hero pressing the enemy gate without a wave cannot beat the towers', () => {
  const g = start('turtle');
  const keep = g.hqFor(2);
  g.hero.x = keep.cx - 18;
  g.hero.z = keep.cz;
  g.exec({ t: 'horder', p: 0, k: 'attack', x: keep.cx, z: keep.cz, rival: 2 });
  assert.equal(g.hero.raidSeat, 2);
  for (let step = 0; step < 30 / SIM_DT && !g.hero.dead; step++) g.update(SIM_DT);
  assert.equal(g.hero.dead, true);
  assert.ok(keep.hp > keep.maxHp * .9);
  assert.equal(g.over, false);
});

test('A Brutal pair splits a comeback and punishes a stationary rival', () => {
  const g = start('sniper', null, 'brutal');
  const [centre] = g.conquest.sites;
  const [target, , caster, partner] = g.heroes;
  for (const post of g.conquest.sites) post.owner = 0;
  commandLaneComputer(g, 2);
  commandLaneComputer(g, 3);
  assert.equal(caster.orderZ, centre.z);
  assert.notEqual(partner.orderZ, caster.orderZ);
  target.x = caster.x - 5;
  target.z = caster.z;
  commandLaneComputer(g, 2);
  assert.equal(caster.spells.effects[0].slot, 1);
  g.addXp(caster, 450);
  commandLaneComputer(g, 2);
  const burst = caster.spells.effects[1];
  assert.equal(burst.slot, 3);
  assert.deepEqual([burst.x, burst.z], [target.x, target.z]);
});

test('Replay launch and rewind both follow West and preserve human squad orders', () => {
  const g = start(['tynor', 'scott', 'turtle', 'draco']);
  g.inputLog = [];
  const troop = g.units.find(u => !u.hero && u.ownerSeat === 2);
  g.exec({ t: 'uorder', p: 2, ids: [troop.id], k: 'move', x: 50, z: 40 });
  for (let i = 0; i < 40; i++) g.update(SIM_DT);
  const replay = buildShareReplay(g);
  assert.deepEqual(replay.leaders.map(l => l.team), [0, 0, 1, 1]);
  assert.equal(replayShare(replay).status, 'verified');
  const session = openReplay(replay);
  const check = () => assert.deepEqual(session.game.heroes.map(hero => rivalInView(session.game, hero)), [false, false, true, true]);
  check();
  const initial = session.game;
  playReplayTo(session, 40, { snapEvery: 10 });
  playReplayTo(session, 12);
  assert.notEqual(session.game, initial);
  check();
});

test('An East victory is a West defeat in the recording and cannot claim world power', () => {
  const g = start('sniper');
  g.inputLog = [];
  while (!g.over && g.time < 600) g.update(SIM_DT);
  assert.deepEqual(castleSideResult(g.castleRelations)?.winners, [2, 3]);
  const replay = buildShareReplay(g);
  assert.equal(replay.won, false);
  assert.equal(replayShare(replay).status, 'verified');
  assert.equal(replayShare({ ...replay, won: true }).status, 'mismatch');
  for (const extra of [
    { worldArmy: [17] },
    { leaders: replay.leaders.map(l => ({ ...l, camp: { level: 3 } })) },
    { leaders: replay.leaders.map(l => ({ ...l, team: 0 })) },
    { log: [[0, { t: 'stance', p: 2, s: 'defend' }]] },
  ]) assert.equal(validateShareReplay({ ...replay, ...extra }).ok, false);
});

test('Casual yields under pressure earlier, while Brutal risks a final exchange', () => {
  for (const [difficulty, hp, retreat] of [
    ['casual', .4, true], ['normal', .4, false], ['normal', .2, true],
    ['brutal', .2, false], ['brutal', .15, true],
  ]) {
    const g = start('sniper', null, difficulty);
    const hero = g.heroes[2], enemy = g.heroes[0];
    hero.x = 45; hero.z = 40; hero.hp = hero.maxHp * hp;
    enemy.x = 44; enemy.z = 40;
    const keep = g.hqFor(2);
    commandLaneComputer(g, 2);
    const underCover = hero.orderKind === 'move' && hero.orderX === keep.cx - 5 && hero.orderZ === keep.cz;
    assert.equal(underCover, retreat, difficulty + ' at ' + hp);
    assert.equal(hero.hp, hero.maxHp * hp);
  }
});

test('Brutal clears the last hostile post before a siege and closes the gap under fire', () => {
  const g = start('sniper', null, 'brutal');
  const hero = g.heroes[2];
  const [centre, north, south] = g.conquest.sites;
  north.owner = south.owner = 1;
  centre.owner = 0;
  hero.x = centre.x + 6;
  hero.z = centre.z;
  commandLaneComputer(g, 2);
  assert.equal(hero.orderKind, 'attack', 'fight guards first');
  assert.equal(hero.raidSeat, null);
  g.zombies = g.zombies.filter(z => !centre.guardIds.includes(z.id));
  advanceConquest(g, SIM_DT);
  commandLaneComputer(g, 2);
  assert.deepEqual([hero.orderKind, hero.orderX, hero.orderZ], ['move', centre.x, centre.z]);
  hero.x = centre.x;
  commandLaneComputer(g, 2);
  assert.equal(hero.orderKind, 'hold');
  advanceConquest(g, CAPTURE_SECONDS);
  commandLaneComputer(g, 2);
  assert.equal(hero.raidSeat, 0);
});

test('the Crossroads brute pays gold and XP without adding hidden siege equipment', () => {
  const game = start('scott'), h = game.hero;
  const brute = game.zombies.find(z => z.type === 'brute');
  Object.assign(h,{ x:brute.x, z:brute.z-1 });
  game.rng = () => .01; // Forces the siege loot roll below six percent.
  game.damageZombie(brute,10000,h.x,h.z,null,null,true,h);
  assert.equal(brute.dead,true);
  assert.ok(game.coins.length > 0);
  assert.ok(h.xp > 0);
  assert.deepEqual(game.loot,[]);
  assert.ok(!game.events.some(e=>e.type==='lootdrop'));
});

test('Cairn sees one rank label when he upgrades Earthfall', () => {
  const game = start('scott');
  game.addXp(game.hero,450);
  game.upgradeHero(0,'ult');
  assert.equal(game.messages.at(-1).text,'Earthfall · Rank 1');
});
