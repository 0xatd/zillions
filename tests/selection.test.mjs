import { tickOccupation } from '../src/castle-occupation.js';
// RTS selection: box-select own troops, right-click moves them as one, the
// hero keeps his own flow when nothing else is selected. The pure helpers are
// tested directly; the sim side through `uorder` on a real game.
import test from 'node:test';
import assert from 'node:assert/strict';
import { Game } from '../src/game.js';
import { TerrainField } from '../src/terrain.js';
import { CASTLE_FLAGSHIP_ID, levelById, SIM_DT } from '../src/config.js';
import { stateHash } from '../src/lockstep-hash.js';
import { guestCommand } from '../src/multiplayer-command.js';
import { authoredWardKey, sharedAuthoredWard } from '../src/fortification-group.js';
import { selectionOrders, unitsInBox, plotsInBox, applySelection, pointerOrder } from '../src/combat-input.js';

// Greenfall retains the direct squad orders covered by these legacy tests.
function fresh(seedLevel = 1) {
  const level = levelById(seedLevel);
  const map = () => new TerrainField(level.seed, level.theme, { size: level.size, nests: level.nests });
  const game = new Game(map(), 'normal', 'scott', null, seedLevel);
  game.foundCity(0, 0);
  game.gold = 500;
  game.zombies = [];
  // A few troops near the Keep, as a muster would leave them.
  const hq = game.hq;
  const troops = [];
  for (let i = 0; i < 4; i++) {
    const seat = game._reseat(hq.cx + 3 + i, hq.cz + 4) || [hq.cx + 3 + i, hq.cz + 4];
    troops.push(game._spawnUnit(i % 2 ? 'ranger' : 'soldier', seat[0], seat[1], null));
  }
  return { game, troops, level };
}

// An open tile a few walk-tiles from the troop, so arrival is a short walk
// rather than the long way round the city wall.
function nearGoal(game, u, radius = 6) {
  let best = null;
  for (let dz = -radius; dz <= radius; dz++) for (let dx = -radius; dx <= radius; dx++) {
    if (Math.max(Math.abs(dx), Math.abs(dz)) < 3) continue;
    const x = u.x + dx, z = u.z + dz;
    if (!game._safeTile(x, z)) continue;
    const reach = game._fieldReach(u, x, z);
    if (reach > 0 && reach <= 9 && (!best || reach < best.reach)) best = { x: Math.round(x * 8) / 8, z: Math.round(z * 8) / 8, reach };
  }
  assert.ok(best, 'an open tile within a short walk');
  return best;
}

// Run the sim until the troop reaches its hold point (or its order is spent
// on arrival, in guard/attack), with a generous cap so a detour round one
// house never flakes.
function walkUntilArrived(game, u, cap = 900) {
  let ticks = 0;
  while (ticks < cap && u.holdOrder && Math.hypot(u.x - u.holdX, u.z - u.holdZ) > 1.4) { game._updateUnits(SIM_DT); ticks++; }
  return ticks;
}

test('a right-click orders the selection: troops as one uorder, the hero alone as before', () => {
  assert.deepEqual(selectionOrders({ troops: [], hero: false, k: 'move', x: 10.004, z: 20.006 }),
    [{ t: 'horder', k: 'move', x: 10, z: 20 }]);
  assert.deepEqual(selectionOrders({ troops: [7, 3, 7], hero: false, k: 'move', x: 1, z: 2 }),
    [{ t: 'uorder', k: 'move', x: 1, z: 2, ids: [3, 7] }]);
  const both = selectionOrders({ troops: [3], hero: true, k: 'attack', x: 1, z: 2, id: 9 });
  assert.deepEqual(both, [
    { t: 'uorder', k: 'attack', x: 1, z: 2, ids: [3], id: 9 },
    { t: 'horder', k: 'attack', x: 1, z: 2, id: 9 },
  ]);
  assert.deepEqual(pointerOrder({ button: 2, enemy: true }), { t: 'horder', k: 'attack' }, 'a plain right-click on an enemy still reads as attack');
});

test('box-select picks own living troops on screen, never the hero, and shift adds', () => {
  const units = [
    { id: 1, hero: true, dead: false, hp: 10, x: 50, y: 50 },
    { id: 2, dead: false, hp: 10, x: 60, y: 60 },
    { id: 3, dead: false, hp: 10, x: 150, y: 150 },
    { id: 4, dead: true, hp: 0, x: 70, y: 70 },
    { id: 5, dead: false, hp: 10, x: 80, y: 80 },   // behind the camera
  ];
  const project = (u) => ({ x: u.x, y: u.y, behind: u.id === 5 });
  assert.deepEqual(unitsInBox(units, { x0: 40, y0: 40, x1: 100, y1: 100 }, project), [2]);
  assert.deepEqual(unitsInBox(units, { x0: 100, y0: 100, x1: 40, y1: 40 }, project), [2], 'a backwards drag is the same box');
  assert.deepEqual(unitsInBox(units, { x0: 40, y0: 40, x1: 200, y1: 200 }, project), [2, 3]);
  assert.deepEqual(unitsInBox([], { x0: 0, y0: 0, x1: 9, y1: 9 }, project), []);
  assert.deepEqual(applySelection(new Set([9]), [2, 3]), [2, 3], 'a plain click or box replaces');
  assert.deepEqual(applySelection(new Set([9]), [2, 3], { shift: true }), [2, 3, 9], 'shift adds');
  assert.deepEqual(applySelection(new Set([9, 2]), [2], { shift: true, toggle: true }), [9], 'shift-click toggles off');
  assert.deepEqual(applySelection(new Set([9]), [2, 2, 2]), [2], 'no duplicates');
});

test('the validator takes a well-formed uorder and nothing else', () => {
  assert.deepEqual(guestCommand({ t: 'uorder', x: 12.006, z: 8.004, k: 'move', ids: [5, 3, 5] }, 1, 2),
    { t: 'uorder', p: 1, x: 12, z: 8, k: 'move', ids: [3, 5] });
  assert.deepEqual(guestCommand({ t: 'uorder', x: 1, z: 2, k: 'attack', ids: [3], id: 9 }, 1, 2),
    { t: 'uorder', p: 1, x: 1, z: 2, k: 'attack', ids: [3], id: 9 });
  for (const bad of [
    { t: 'uorder', x: 1, z: 2, ids: [] }, { t: 'uorder', x: 1, z: 2, ids: 'abc' },
    { t: 'uorder', x: 1, z: 2, ids: [1.5] }, { t: 'uorder', x: -1, z: 2, ids: [1] },
    { t: 'uorder', x: 1, z: 2, k: 'attack', ids: [1], id: 'nine' },
    { t: 'uorder', x: 1, z: 2, ids: Array.from({ length: 65 }, (_, i) => i) },
  ]) assert.equal(guestCommand(bad, 1, 2), null, JSON.stringify(bad));
});

test('uorder moves the picked troops to a formation around the point and nobody else', () => {
  const { game, troops } = fresh();
  const [a, b] = troops;
  const target = nearGoal(game, a);
  const keepOthers = troops.slice(2).map((u) => [u.holdX, u.holdZ]);
  game.exec({ t: 'uorder', p: 0, x: target.x, z: target.z, k: 'move', ids: [b.id, a.id, 9999] });
  for (const u of [a, b]) {
    assert.ok(u.holdOrder, 'picked troops carry the explicit order');
    assert.ok(Math.hypot(u.holdX - target.x, u.holdZ - target.z) < 2.5, 'each lands within a formation spacing of the point');
    assert.equal(u.focusId, null);
  }
  troops.slice(2).forEach((u, i) => assert.deepEqual([u.holdX, u.holdZ], keepOthers[i], 'unpicked troops keep their slots'));
  // They actually walk there. In defend stance the hold point IS the order, so
  // it stays set (a muster never re-seats them) until the next stance or rally.
  const ticks = walkUntilArrived(game, a);
  assert.ok(ticks < 900, 'the troop reached its slot');
  assert.ok(Math.hypot(a.x - a.holdX, a.z - a.holdZ) <= 1.6, 'the troop arrived at its slot');
  assert.equal(a.holdOrder, true, 'defend keeps the ordered slot');
  assert.equal(b.holdOrder, true);
});

test('an attack uorder focuses the enemy while it lives, then releases', () => {
  const { game, troops } = fresh();
  const mob = { id: 5001, type: 'walker', x: game.hq.cx + 8, z: game.hq.cz, hp: 60, maxHp: 60, dead: false, def: { dmg: 1 } };
  game.zombies.push(mob);
  const [a] = troops;
  game.exec({ t: 'uorder', p: 0, x: mob.x, z: mob.z, k: 'attack', ids: [a.id], id: mob.id });
  assert.equal(a.focusId, mob.id);
  assert.ok(Math.hypot(a.holdX - mob.x, a.holdZ - mob.z) < 2);
  game._updateUnits(SIM_DT);
  assert.equal(a.target, mob, 'the focused enemy is the target');
  mob.dead = true; mob.hp = 0;
  game._updateUnits(SIM_DT);
  assert.equal(a.focusId, null, 'a dead focus is released');
});

test('a stance or rally order spends explicit troop orders; a muster does not', () => {
  const { game, troops } = fresh();
  const [a] = troops;
  const target = nearGoal(game, a);
  game.exec({ t: 'uorder', p: 0, x: target.x, z: target.z, k: 'move', ids: [a.id] });
  assert.ok(a.holdOrder);
  game._anchorDefense(); // what a muster calls in defend stance
  assert.ok(a.holdOrder, 'a muster re-seats everyone else, not the ordered troop');
  game.exec({ t: 'stance', p: 0, s: 'guard' });
  assert.equal(a.holdOrder, false, 'a stance change re-plans the whole army');
  game.exec({ t: 'uorder', p: 0, x: target.x, z: target.z, k: 'move', ids: [a.id] });
  assert.ok(a.holdOrder);
  // In guard stance the explicit order outranks the escort until arrival.
  const ticks = walkUntilArrived(game, a);
  assert.ok(ticks < 900, 'the guard-stance order was spent');
  assert.ok(Math.hypot(a.x - target.x, a.z - target.z) < 2.5, 'the troop walked to its order under guard instead of escorting');
  const rally = nearGoal(game, game.heroes[0], 8);
  game.exec({ t: 'rally', p: 0, x: rally.x, z: rally.z });
  assert.equal(game.stance, 'rally');
  assert.equal(a.holdOrder, false, 'a rally point re-plans the army');
});

test('troop orders ride in the snapshot and the lockstep hash', () => {
  const { game, troops, level } = fresh();
  const [a] = troops;
  const target = nearGoal(game, a);
  const before = stateHash(game);
  game.exec({ t: 'uorder', p: 0, x: target.x, z: target.z, k: 'move', ids: [a.id] });
  assert.notEqual(stateHash(game), before, 'a peer that dropped the order hashes differently');
  const snap = game.snapshot();
  const saved = snap.units.find((u) => u.id === a.id);
  assert.equal(saved.ho, 1);
  const reloaded = new Game(new TerrainField(level.seed, level.theme, { size: level.size, nests: level.nests }), 'normal', 'scott', snap, level.id);
  const back = reloaded.units.find((u) => u.id === a.id);
  assert.equal(back.holdOrder, true);
  assert.ok(Math.hypot(back.holdX - a.holdX, back.holdZ - a.holdZ) < 1e-6);
  reloaded._updateUnits(SIM_DT); game._updateUnits(SIM_DT);
  assert.equal(stateHash(reloaded), stateHash(game), 'a restored peer steps in lockstep');
});

test('two peers issuing the same uorder stay in lockstep', () => {
  const make = () => fresh();
  const A = make(), B = make();
  const ids = A.troops.slice(0, 3).map((u) => u.id);
  const target = nearGoal(A.game, A.troops[0]);
  for (const g of [A.game, B.game]) g.exec({ t: 'uorder', p: 0, x: target.x, z: target.z, k: 'move', ids });
  for (let i = 0; i < 180; i++) { A.game._updateUnits(SIM_DT); B.game._updateUnits(SIM_DT); }
  assert.equal(stateHash(A.game), stateHash(B.game));
});

test('wall and gate groups quote and commit all costs in one simulation order', () => {
  const level = levelById(CASTLE_FLAGSHIP_ID);
  const map = new TerrainField(level.seed, level.theme, { size: level.size, nests: level.nests });
  const game = new Game(map, 'normal', 'scott', null, level.id, 'campaign');
  game.foundCity(map.sites.findIndex(site => site.referenceId === 'played-SW'));
  const walls = game.plots.filter(plot => plot.kind === 'wall' && !plot.gate && plot.tier === 0 && !plot.work).slice(0, 2);
  const gates = game.plots.filter(plot => plot.kind === 'wall' && plot.gate && !plot.work).slice(0, 2);
  for (const gate of gates) if (!gate.tier) game._construct(gate, true);
  assert.equal(walls.length, 2);
  assert.equal(gates.length, 2);
  for (const group of [walls, gates]) {
    const ids = group.map(plot => plot.id);
    const mode = group === walls ? 'build' : 'upgrade';
    const offer = game.fortificationGroupOffers(ids, 0).find(offer => offer.mode === mode);
    assert.ok(offer, mode + ' has a shared offer');
    const command = { t: 'raiseGroup', p: 0, ids, b: offer.key, mode, cost: offer.cost };
    game.gold = offer.cost - 1;
    game.exec(command);
    assert.equal(game.gold, offer.cost - 1);
    assert.ok(group.every(plot => !plot.work), 'an unaffordable group leaves every member untouched');
    game.gold = offer.cost + 100;
    game.exec({ ...command, cost: offer.cost - 1 });
    assert.equal(game.gold, offer.cost + 100, 'stale quotes cannot charge');
    const spent = game.stats.spent;
    game.exec(command);
    assert.equal(game.gold, 100);
    assert.equal(game.stats.spent - spent, offer.cost);
    assert.ok(group.every(plot => plot.work?.mode === mode));
    game.exec(command);
    assert.equal(game.gold, 100, 'a repeated request cannot charge occupied plots');
  }
  assert.deepEqual(game.fortificationGroupOffers([walls[0].id, gates[0].id]), []);
});

test('guest fortification requests bind a sorted distinct plot group to the transport seat', () => {
  const request = { t: 'raiseGroup', ids: [30, 14], b: 'build', mode: 'build', cost: 45 };
  assert.deepEqual(guestCommand(request, 1, 2), { ...request, p: 1, ids: [14, 30] });
  assert.equal(guestCommand({ ...request, p: 0 }, 1, 2), null);
  assert.equal(guestCommand({ ...request, ids: [30, 30] }, 1, 2), null);
  assert.equal(guestCommand({ ...request, cost: 0 }, 1, 2), null);
});


test('building boxes deduplicate wall sections and keep gates distinct', () => {
  const records = [
    { plotId: 8, kind: 'wall', x: 10, y: 10 },
    { plotId: 8, kind: 'wall', x: 12, y: 10 },
    { plotId: 9, kind: 'gate', x: 14, y: 10 },
    { plotId: 10, kind: 'wall', x: 16, y: 10 },
    { plotId: 12, kind: 'wall', x: 16, y: 10, behind: true },
    { plotId: 13, kind: 'wall', x: 24, y: 10 },
  ];
  const box = { x0: 19, y0: 12, x1: 9, y1: 8 };
  assert.deepEqual(plotsInBox(records, box, point => point), [8, 9, 10]);
  assert.deepEqual(plotsInBox(records, box, point => point, 'wall'), [8, 10]);
  assert.deepEqual(plotsInBox(records, box, point => point, 'gate'), [9]);
});


test('group construction cannot charge for another commander’s walls', () => {
  const level = levelById(CASTLE_FLAGSHIP_ID);
  const map = new TerrainField(level.seed, level.theme, { size: level.size, nests: level.nests });
  const game = new Game(map, 'normal', ['scott', 'danny'], null, level.id, 'battle-or-ally');
  for (const [player, ref] of ['P14', 'played-SW'].entries()) {
    const site = map.sites.find(site => site.referenceId === ref);
    Object.assign(game.heroes[player], { x: site.x, z: site.z + 3 });
  }
  game.zombies = [];
  tickOccupation(game, 15);
  const walls = game.plots.filter(plot => plot.kind === 'wall' && !plot.gate && plot.ownerSeat === 1).slice(0, 2);
  const ids = walls.map(plot => plot.id);
  const [quote] = game.fortificationGroupOffers(ids, 1);
  assert.ok(quote, 'the actual owner can quote the group');
  const before = game.goldFor(0);
  game.exec({ t: 'raiseGroup', p: 0, ids, b: quote.key, mode: quote.mode, cost: quote.cost });
  assert.equal(game.goldFor(0), before);
  assert.ok(walls.every(plot => !plot.work));
});


test('a single authored section buys its gate and curbs, including after partial restoration', () => {
  const level = levelById(CASTLE_FLAGSHIP_ID);
  const map = new TerrainField(level.seed, level.theme, { size: level.size, nests: level.nests });
  const game = new Game(map, 'normal', 'scott', null, level.id, 'campaign');
  game.foundCity(map.sites.findIndex(site => site.referenceId === 'P21'));
  const gate = game.plots.find(plot => plot.ruinSection && plot.gate && plot.name.startsWith('Rake'));
  const group = game.plots.filter(plot => authoredWardKey(plot) === authoredWardKey(gate));
  assert.ok(sharedAuthoredWard(group));
  assert.ok(group.some(plot => !plot.gate && plot.tiles.length === 1));
  assert.ok(group.every(plot => plot.name.startsWith('Rake')));
  const ids = group.map(plot => plot.id);

  const [whole] = game.fortificationGroupOffers(ids);
  assert.equal(whole.mode, 'build');
  assert.equal(whole.orders.length, group.length);
  const action = { t: 'raiseGroup', p: 0, ids, b: whole.key, mode: whole.mode, cost: whole.cost };
  game.gold = whole.cost - 1;
  game.exec(action);
  assert.ok(group.every(plot => !plot.work));

  game._construct(group.find(plot => !plot.gate), true);
  const partial = game.fortificationGroupOffers(ids).find(offer => offer.mode === 'build');
  assert.equal(partial.orders.length, group.length - 1);
  assert.ok(partial.orders.some(({ plot }) => !!plot.gate));
  game.gold = whole.cost + 100;
  game.exec(action);
  assert.ok(group.every(plot => !plot.work), 'a stale total cannot charge');
  game.exec({ ...action, cost: partial.cost });
  assert.equal(game.gold, whole.cost + 100 - partial.cost);
  assert.ok(group.every(plot => plot.tier === 1 || plot.work?.mode === 'build'));
  assert.ok(gate.work?.mode === 'build');

  const restore = new Game(map, 'normal', 'scott', game.snapshot(), level.id, 'campaign');
  assert.equal(stateHash(restore), stateHash(game));
  assert.deepEqual(game.fortificationGroupOffers([gate.id, game.plots.find(plot =>
    plot.kind === 'wall' && !plot.gate && plot.name.startsWith('Ash')).id]), []);
  assert.equal(authoredWardKey({ ...gate, tiles: [[0, 0]] }), null, 'a fallback anchor cannot pull in remote ruins');
});
