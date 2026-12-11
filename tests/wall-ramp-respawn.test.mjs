import assert from 'node:assert/strict';
import test from 'node:test';
import { CASTLE_FLAGSHIP_ID, SIM_DT, levelById } from '../src/config.js';
import { deckPlot, groundBlocked, orderDeck, rampSurfaceLift, wallHeight, wallRamp, RAMP_WIDTH } from '../src/castle-wall-walk.js';
import { Game } from '../src/game.js';
import { stateHash } from '../src/lockstep-hash.js';
import { PARAPET_RISE, rampartLayer, standingRampKey } from '../src/rampart.js';
import { deckHeight, stepClimb, swarmY } from '../src/swarm.js';
import { TerrainField } from '../src/terrain.js';
import { SPILLWAY_ID } from '../src/config.js';

const level = levelById(CASTLE_FLAGSHIP_ID);
function southwest() {
  const map = new TerrainField(level.seed, level.theme, level);
  const game = new Game(map, 'normal', 'sniper', null, level.id, 'campaign', { rngSeed: 611, builderOpening: true });
  game.foundCity(map.sites.findIndex(site => site.referenceId === 'played-SW'));
  for (const plot of game.plots.filter(deckPlot)) game._construct(plot, true);
  return game;
}

function stepUntil(game, check, ticks = 400) {
  for (let count = 0; !check() && count < ticks; count++) game.update(SIM_DT);
  assert.ok(check(), 'condition reached in simulation');
}

test('a troop climbing a ramp stays on the walk surface', () => {
  assert.ok(RAMP_WIDTH > 0.9, 'the stair is wider than the old narrow tread');
  const game = southwest();
  const ramp = wallRamp(game, 79, 216);
  assert.ok(ramp);
  const troop = game._spawnUnit('ranger', ramp.x + 0.5 + ramp.dx, ramp.z + 0.5 + ramp.dz);
  let sampled = 0;
  for (let n = 0; n < 500 && !(troop.deck?.climb === 1 && !troop.deck.path?.length); n++) {
    game.update(SIM_DT);
    const climb = troop.deck?.climb;
    if (climb > 0.15 && climb < 0.95) {
      const lift = rampSurfaceLift(game.map, { ...ramp, top: troop.deck.top ?? ramp.top }, troop.x, troop.z);
      assert.ok(lift != null, 'climber is inside the ramp corridor');
      assert.ok(Math.abs(wallHeight(troop) - lift) < 1e-3, `lift ${wallHeight(troop)} vs surface ${lift}`);
      const ax = ramp.x + 0.5 + ramp.dx, az = ramp.z + 0.5 + ramp.dz;
      const vx = ramp.x + 0.5 - ax, vz = ramp.z + 0.5 - az;
      const len = Math.hypot(vx, vz) || 1;
      const lateral = Math.abs((troop.x - ax) * vz - (troop.z - az) * vx) / len;
      assert.ok(lateral < 0.05, 'climber stays on the ramp centreline');
      sampled++;
    }
  }
  assert.ok(sampled >= 3, 'sampled the climb');
  assert.equal(troop.deck.climb, 1);
  assert.equal(game._footprintSolid(troop.x, troop.z), true);
});

test('units inside the walls cannot route under a standing ramp', () => {
  const game = southwest();
  const ramp = wallRamp(game, 79, 216);
  const midX = ramp.x + 0.5 + ramp.dx * 0.5, midZ = ramp.z + 0.5 + ramp.dz * 0.5;
  const footX = ramp.x + 0.5 + ramp.dx, footZ = ramp.z + 0.5 + ramp.dz;
  assert.equal(groundBlocked(game, midX, midZ), true);
  assert.equal(game._safeTile(midX, midZ), false);
  assert.equal(game._safeTile(footX, footZ), true);
  const inside = game._spawnUnit('soldier', footX, footZ);
  inside.x = footX; inside.z = footZ;
  for (let n = 0; n < 8; n++) {
    game._moveActor(inside, Math.sign(midX - footX) || 1, Math.sign(midZ - footZ), 6, 0.35, midX, midZ);
    assert.equal(groundBlocked(game, inside.x, inside.z), false);
  }
  assert.ok(Math.hypot(inside.x - midX, inside.z - midZ) > 0.25);
});

test('ground movement checks gate mouths only when a stair obstructs the step', () => {
  const game = southwest();
  const ramp = wallRamp(game, 79, 216);
  const x = ramp.x + 0.5 + ramp.dx * 0.5, z = ramp.z + 0.5 + ramp.dz * 0.5;
  assert.equal(groundBlocked(game, x, z), true);
  let gateChecks = 0;
  const gate = [Math.floor(x) + 1, Math.floor(z)];
  game.plots.push({ get gate() { gateChecks++; return gate; } });
  assert.equal(groundBlocked(game, ramp.x + 0.5 + ramp.dx, ramp.z + 0.5 + ramp.dz), false);
  assert.equal(gateChecks, 0, 'clear ground needs no gate lookup');
  assert.equal(groundBlocked(game, x, z), false, 'the adjoining gate mouth stays open');
});

function checkGroundField(game, x, z) {
  const { pass } = game._goalField(x, z, true);
  const n = game.map.size;
  for (let tz = 0; tz < n; tz++) for (let tx = 0; tx < n; tx++) {
    const id = game.occ[tz * n + tx];
    const open = game.map.isWalkable(tx, tz) && (!id || game.gateIds.has(id))
      && !groundBlocked(game, tx + 0.5, tz + 0.5);
    assert.equal(pass(tx, tz), open, `ground field at ${tx},${tz}`);
  }
}

test('destroying a wall segment removes its ramp and rebuilding restores it', () => {
  const game = southwest();
  const brick = game.buildings.find(b => b.x === 79 && b.z === 216 && b.kind === 'wall');
  const ramp = wallRamp(game, 79, 216);
  assert.ok(ramp);
  checkGroundField(game, ramp.x, ramp.z);
  const midX = ramp.x + 0.5 + ramp.dx * 0.45, midZ = ramp.z + 0.5 + ramp.dz * 0.45;
  assert.equal(groundBlocked(game, midX, midZ), true);
  game._destroyBuilding(brick, true);
  assert.equal(wallRamp(game, 79, 216), null);
  assert.equal(groundBlocked(game, midX, midZ), false);
  assert.equal(game._safeTile(midX, midZ), true);
  const troop = game._spawnUnit('ranger', ramp.x + 0.5 + ramp.dx, ramp.z + 0.5 + ramp.dz);
  assert.equal(orderDeck(game, troop, 79.5, 216.5), false);
  const plot = game.plots.find(p => p.id === brick.plotId);
  game._rebuildPlot(plot);
  assert.ok(wallRamp(game, 79, 216));
  assert.equal(groundBlocked(game, midX, midZ), true);
  assert.equal(orderDeck(game, troop, 79.5, 216.5), true);
});

test('a kit ramp is unwalkable only while its wall segment stands', () => {
  const lv = levelById(SPILLWAY_ID);
  const game = new Game(new TerrainField(lv.seed, lv.theme, { size: lv.size, nests: lv.nests }), 'normal', 'scott', null, lv.id, 'survival', { rngSeed: 5 });
  for (const nest of game.nests) nest.musterT = 1e9;
  game.update(SIM_DT);
  const before = standingRampKey(game);
  assert.ok(before.includes('.'), 'a standing ramp is recorded');
  const hq = game.plots.find(p => p.kind === 'hq' && p.rampart);
  const [x, z] = hq.rampart.segments[0].ramps[0];
  const brick = game.buildings.find(b => b.alive && b.kind === 'wall' && b.x === x && b.z === z);
  assert.ok(brick);
  const approach = [x + 0.5, z + 0.5];
  checkGroundField(game, x, z);
  game._destroyBuilding(brick, true);
  checkGroundField(game, x, z);
  const after = standingRampKey(game);
  assert.notEqual(after, before);
  assert.equal(after.split(',')[0], '-');
  assert.equal(groundBlocked(game, approach[0], approach[1]), false);
  game._rebuildPlot(game.plots.find(p => p.id === brick.plotId));
  checkGroundField(game, x, z);
  assert.equal(standingRampKey(game), before);
});

test('a climbing enemy clears the parapet instead of passing through it', () => {
  const lv = levelById(SPILLWAY_ID);
  const game = new Game(new TerrainField(lv.seed, lv.theme, { size: lv.size, nests: lv.nests }), 'normal', 'scott', null, lv.id, 'survival', { rngSeed: 5 });
  for (const nest of game.nests) nest.musterT = 1e9;
  game.update(SIM_DT);
  const N = game.map.size;
  let spot = null;
  for (const b of game.buildings) {
    if (!b.alive || b.kind !== 'wall' || game.gateIds.has(b.id)) continue;
    if (game.map.isWalkable(b.x - 1, b.z) && game.map.isWalkable(b.x + 2, b.z)
      && !game.occ[b.z * N + b.x - 1] && !game.occ[b.z * N + b.x + 2]) { spot = b; break; }
  }
  assert.ok(spot);
  const zb = game._spawnZombie('skitter', spot.x - 0.6, spot.z + 0.5, true, true);
  zb.swarm = true;
  const k = spot.z * N + spot.x;
  zb.climb = { k, t: 0, x0: spot.x - 0.7, z0: spot.z + 0.5, x1: spot.x + 2.5, z1: spot.z + 0.5, h0: 0.4 };
  const crest = deckHeight(game) + PARAPET_RISE;
  let over = 0;
  for (let n = 0; n < 80 && zb.climb; n++) {
    stepClimb(game, zb, SIM_DT);
    if (!zb.climb) break;
    const onWall = Math.abs(zb.x - (spot.x + 0.5)) <= 0.45 && Math.abs(zb.z - (spot.z + 0.5)) <= 0.45;
    if (!onWall) continue;
    over++;
    assert.ok(swarmY(game, zb) >= crest - 1e-6, `height ${swarmY(game, zb)} under parapet ${crest}`);
  }
  assert.ok(over >= 2, 'the climb crossed the wall');
  assert.equal(zb.climb, null);
  assert.ok(zb.x > spot.x + 1);
});

function founded() {
  const lv = levelById(1);
  const game = new Game(new TerrainField(lv.seed, lv.theme, { size: lv.size, nests: lv.nests }), 'normal', 'scott', null, lv.id, 'campaign', { rngSeed: 3 });
  game.foundCity(0);
  return game;
}

test('hero respawn after death is walkable and can path away from the Keep', () => {
  const game = founded();
  const hero = game.heroes[0];
  game._damageUnit(hero, 1e9);
  assert.equal(hero.dead, true);
  hero.reviveT = 0;
  game.update(SIM_DT);
  assert.equal(hero.dead, false);
  assert.ok(game._safeTile(hero.x, hero.z));
  assert.equal(game._footprintSolid(hero.x, hero.z), false);
  const away = game._reseat(hero.x + 3, hero.z + 3, 6);
  assert.ok(away);
  assert.ok(game._fieldReach(hero, away[0], away[1]) >= 0);
});

test('restoring a hero on a standing ramp keeps the position and the lockstep hash', () => {
  const lv = levelById(SPILLWAY_ID);
  const map = new TerrainField(lv.seed, lv.theme, { size: lv.size, nests: lv.nests });
  const game = new Game(map, 'normal', 'scott', null, lv.id, 'survival', { rngSeed: 5 });
  for (const nest of game.nests) nest.musterT = 1e9;
  game.update(SIM_DT);
  const layer = rampartLayer(game);
  const ramp = layer.ramps[0];
  const N = layer.N;
  const x = (ramp.r2K % N) + 0.5, z = ((ramp.r2K / N) | 0) + 0.5;
  const hero = game.heroes[0];
  hero.x = x; hero.z = z;
  assert.equal(game._openTile(x, z), true);
  assert.equal(groundBlocked(game, x, z), true, 'the lower step is solid to ground walkers');
  const before = stateHash(game);
  const restored = new Game(map, 'normal', 'scott', game.snapshot(), lv.id, 'survival', { rngSeed: 5 });
  const back = restored.heroes[0];
  assert.equal(back.x, x);
  assert.equal(back.z, z);
  assert.equal(stateHash(restored), before);
});

test('no unit or enemy spawns inside a building footprint', () => {
  const game = founded();
  for (const building of game.buildings.filter(b => b.alive)) {
    const troop = game._spawnUnit('soldier', building.cx, building.cz);
    const zombie = game._spawnZombie('walker', building.cx, building.cz, true);
    assert.equal(game._footprintSolid(troop.x, troop.z), false, `${building.kind} troop`);
    assert.equal(game._footprintSolid(zombie.x, zombie.z), false, `${building.kind} zombie`);
    assert.ok(game._safeTile(troop.x, troop.z));
    troop.dead = true;
    zombie.dead = true;
  }
  const hero = game.heroes[0];
  hero.x = game.hq.cx;
  hero.z = game.hq.cz;
  game._unstickFootprints();
  assert.equal(game._footprintSolid(hero.x, hero.z), false);
  assert.ok(game._safeTile(hero.x, hero.z));
});
