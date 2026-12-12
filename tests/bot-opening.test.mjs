import test from 'node:test';
import assert from 'node:assert/strict';
import { CASTLE_FLAGSHIP_ID, enableLocalCastleTrial, levelById, SIM_DT } from '../src/config.js';
import { Game } from '../src/game.js';
import { TerrainField } from '../src/terrain.js';
import { botOpening } from '../src/first-run.js';
import { stateHash } from '../src/lockstep-hash.js';

function match(mode) {
  enableLocalCastleTrial();
  const level = levelById(CASTLE_FLAGSHIP_ID);
  const map = new TerrainField(level.seed, level.theme, { size: level.size, nests: 0 });
  const roster = [{ k: 'scott' }, { k: 'draco', computer: 'normal' }];
  return snap => new Game(map, 'normal', roster, snap, level.id, mode, { rngSeed: 43, builderOpening: true });
}

function until(game, reached, seconds = 30) {
  for (let i = 0; i < seconds / SIM_DT && !reached(); i++) game.update(SIM_DT);
  assert.ok(reached());
}

function found(game) {
  assert.equal(botOpening(game, 0), null);
  const site = game.map.sites[28];
  game.exec({ t: 'horder', p: 0, k: 'move', x: site.x, z: site.z });
  until(game, () => game.hqFor(0) && game.hqFor(1));
  assert.equal(botOpening(game, 1), null);
  assert.ok(!game.messages.some(m => /founds the city|Queued for builders|Stay inside an empty ruin/.test(m.text)));
}

test('bot opening uses current build offers, real crew delays, explicit orders and the local first squad', () => {
  const make = match('battle-or-ally');
  const game = make();
  found(game);
  const start = stateHash(game);
  const view = botOpening(game, 0);
  assert.equal(view.label, 'View Militia Camp');
  assert.equal(view.plot.ownerSeat, 0);
  const plot = view.plot, [offer] = game.plotOffers(plot);
  assert.match(view.detail, new RegExp(offer.cost + ' gold'));
  assert.match(botOpening(game, 0, plot.id).detail, /Choose Build/);
  assert.equal(botOpening(game, 0, game.hqFor(0).plotId), null);
  assert.equal(stateHash(game), start);

  const raise = { t: 'raise', id: plot.id, p: 0, b: offer.key };
  const gold = game.goldFor(0);
  game.exec(raise);
  assert.equal(game.goldFor(0), gold - offer.cost);
  assert.equal(botOpening(game, 0).progress, 0);
  assert.match(botOpening(game, 0).detail, /Queued/);
  assert.equal(game.messages.at(-1).player, 0);
  game.exec({ t: 'unraise', id: plot.id, p: 0 });
  assert.equal(game.goldFor(0), gold);
  assert.equal(botOpening(game, 0).action, 'view');
  assert.match(game.messages.at(-1).text, /gold returned/);
  assert.equal(game.messages.at(-1).player, 0);

  game.exec(raise);
  until(game, () => botOpening(game, 0).progress > 10);
  const building = botOpening(game, 0);
  assert.match(building.detail, /Building.*left/);
  const restored = make(JSON.parse(JSON.stringify(game.snapshot())));
  assert.deepEqual(botOpening(restored, 0), building);
  until(restored, () => botOpening(restored, 0)?.action === 'follow');
  const squad = botOpening(restored, 0);
  assert.match(squad.title, /2 troops defending/);
  assert.equal(restored.stanceFor(0), 'defend');
  assert.ok(restored.commanderBases[1].crew.completed > 0);
  const notices = restored.messages.filter(m => /Queued for builders|raised:|upgraded!/.test(m.text));
  assert.equal(notices.length, 1);
  assert.equal(notices[0].player, 0);
  const beforeFollow = restored.messages.length;
  restored.exec({ t: 'stance', p: 0, s: 'guard' });
  assert.equal(restored.messages.length, beforeFollow);
  assert.ok(restored.events.some(e => e.type === 'rally' && e.stance === 'guard' && e.player === 0));
  assert.match(botOpening(restored, 0).detail, /enemy Keep.*visible.*Teams.*Attack/);
  until(restored, () => squad.plot.musterSeq > 1);
  assert.equal(botOpening(restored, 0), null);
  const rival = restored.buildings.find(b => b.ownerSeat === 1 && b.kind === 'camp_militia');
  assert.ok(rival);
  const beforeLoss = restored.messages.length;
  restored._destroyBuilding(rival, true);
  assert.equal(restored.messages.length, beforeLoss, 'a rival camp does not ask the player to rebuild');
  restored._destroyBuilding(restored.buildings.find(b => b.plotId === squad.plot.id), true);
  assert.match(restored.messages.at(-1).text, /rebuild/);
  assert.equal(restored.messages.at(-1).player, 0);
});

test('cooperative opening respects another first camp and never directs a raid on an ally', () => {
  const game = match('campaign')();
  found(game);
  const ranger = game.plots.find(p => p.kind === 'camp_ranger' && p.ownerSeat === 0);
  game.exec({ t: 'raise', id: ranger.id, p: 0, b: 'build' });
  assert.equal(botOpening(game, 0).title, 'Ranger Camp');
  until(game, () => botOpening(game, 0)?.action === 'push');
  assert.equal(botOpening(game, 0).label, 'Push');
  assert.equal(game.stanceFor(0), 'defend');
  const beforePush = game.messages.length;
  game.exec({ t: 'stance', p: 0, s: 'attack' });
  assert.equal(game.messages.length, beforePush);
  assert.ok(game.events.some(e => e.type === 'rally' && e.stance === 'attack' && e.player === 0));
  assert.match(botOpening(game, 0).detail, /front.*diamond/);
  assert.doesNotMatch(botOpening(game, 0).detail, /Teams|Keep/);
  game.exec({ t: 'stance', p: 0, s: 'guard' });
  assert.equal(botOpening(game, 0), null);
});

test('returning bot squads reuse full-map paths without changing the replay hash', () => {
  const game = match('battle-or-ally')();
  const before = stateHash(game);
  const goal = i => game._goalField(120 + i % 20, 130 + Math.floor(i / 20), true);
  const fields = Array.from({ length: 120 }, (_, i) => goal(i));
  for (const [i, field] of fields.entries()) assert.equal(goal(i), field);
  for (let i = 120; i <= 160; i++) goal(i);
  assert.equal(game._goalFields.size, 160);
  assert.equal(stateHash(game), before);
  const last = goal(160);
  game._occStamp = (game._occStamp || 0) + 1;
  assert.notEqual(goal(160), last, 'changed occupancy still invalidates cached paths');
});

test('bot opening stays out of solo, human-only, legacy and finished games', () => {
  assert.equal(botOpening({ castleBotsV2: true, castleCapture: null }, 0), null);
  assert.equal(botOpening({ castleBotsV2: true, castleCapture: {}, computerSeats: {} }, 0), null);
  assert.equal(botOpening({ castleBotsV2: false }, 0), null);
  assert.equal(botOpening({ castleBotsV2: true, castleCapture: {}, computerSeats: { 1: 'normal' }, phase: 'live', over: true }, 0), null);
});
