import test from 'node:test';
import assert from 'node:assert/strict';
import { Game } from '../src/game.js';
import { levelById, SIM_DT, TILE } from '../src/config.js';
import { TerrainField } from '../src/terrain.js';
import { generatePlots } from '../src/plots.js';
import { fogMobileSources } from '../src/fog-of-war.js';
import { alliedMatchup } from '../src/combined-arms.js';
import { placeCrewAtWork } from '../src/builders.js';

const terrain = id => {
  const level = levelById(id);
  return new TerrainField(level.seed, level.theme, level);
};
const gameFor = (id = 4, snap = null, mode = 'campaign') => new Game(
  terrain(id), 'normal', 'scott', snap, id, mode, { rngSeed: 43 },
);

function build(game, plot, branch) {
  const offer = game.plotOffers(plot).find(option => option.branch === (branch ?? null));
  assert.ok(offer);
  const gold = game.gold;
  game.exec({ t: 'raise', id: plot.id, b: branch, p: 0 });
  assert.ok(plot.work);
  assert.equal(game.gold, gold - offer.cost);
  assert.equal(plot.work.owner, 'crew');
  assert.equal(placeCrewAtWork(game, game.builders, plot), true);
  game._updatePlots(offer.time + SIM_DT);
}

test('combined arms pads preserve the original plans and are available from every pilot site', () => {
  for (const id of [2, 3, 4, 5]) {
    for (let siteIdx = 0; siteIdx < terrain(id).sites.length; siteIdx++) {
      const original = terrain(id);
      const pilot = terrain(id);
      const legacy = generatePlots(original, original.sites[siteIdx], { levelId: id, siteIdx });
      const plan = generatePlots(pilot, pilot.sites[siteIdx], { levelId: id, siteIdx, mode: 'campaign' });
      const signature = plot => [plot.id, plot.kind, plot.x, plot.z, plot.size];
      assert.deepEqual(plan.slice(0, legacy.length).map(signature), legacy.map(signature));
      // Paving may move around the new frontage. The underlying movement
      // terrain and every original building slot stay compatible with saves.
      const terrainType = tile => tile === TILE.PATH ? TILE.GRASS : tile;
      assert.deepEqual(pilot.tiles.map(terrainType), original.tiles.map(terrainType));
      assert.equal(plan.filter(plot => plot.kind === 'motor_pool').length, 2, `motor pools at ${id}/${siteIdx}`);
      assert.equal(plan.filter(plot => plot.kind === 'airfield').length, (id === 3 || id === 5) ? 1 : 0, `airfield at ${id}/${siteIdx}`);
    }
  }
  const normal = gameFor(1);
  normal.foundCity(0, 0);
  assert.ok(!normal.plots.some(plot => plot.kind === 'motor_pool'));
});

test('paid vehicle lines muster autonomously, upgrade future squads, and survive restore', () => {
  const game = gameFor();
  game.foundCity(0, 0);
  game.gold = 250;
  const [scoutPool, armorPool] = game.plots.filter(plot => plot.kind === 'motor_pool');
  build(game, scoutPool, 'recon');
  build(game, armorPool, 'armor');
  const scout = game.units.find(unit => unit.key === 'scout_jeep');
  const tank = game.units.find(unit => unit.key === 'siege_tank');
  assert.equal(scout.camp, scoutPool.id);
  assert.equal(tank.camp, armorPool.id);
  assert.ok(game._safeTile(scout.x, scout.z));
  assert.ok(game._safeTile(tank.x, tank.z));
  assert.equal(fogMobileSources(game, 2)[1].radius, 21);
  build(game, scoutPool);
  build(game, armorPool);
  assert.equal(scout.def.vision, 21);
  assert.equal(tank.def.dmg, 60);
  const back = gameFor(4, game.snapshot());
  const sensor = back.units.find(unit => unit.rosterUpgrade === 'sensors');
  const breach = back.units.find(unit => unit.rosterUpgrade === 'breach');
  assert.equal(sensor.def.detectRadius, 11.5);
  assert.equal(breach.def.dmg, 75);
  const restoredScout = back.plots.find(plot => plot.id === scoutPool.id);
  restoredScout.musterT = 0;
  back._campT = 0;
  back._updateCamps(0.5);
  const musters = back.units.filter(unit => unit.camp === scoutPool.id);
  assert.equal(musters.length, 3);
  assert.equal(musters[2].rosterUpgrade, 'sensors');
  assert.notEqual(musters[1].squadId, musters[2].squadId);
  back._damageBuilding(back.buildings.find(building => building.plotId === scoutPool.id), 100000);
  restoredScout.musterT = 0;
  back._campT = 0;
  back._updateCamps(0.5);
  assert.equal(back.units.filter(unit => unit.camp === scoutPool.id).length, 3);
});

test('snipers autonomously choose a dangerous specialist over a closer Runner', () => {
  const game = gameFor();
  game.foundCity(0, 0);
  const { x, z } = game.heroes[0];
  game.heroes[0].dead = true;
  game.units = [game.heroes[0]];
  game.nests = [];
  game.zombies = [];
  game._zombieBuckets = null;
  const sniper = game._spawnUnit('sniper', x, z);
  sniper.holdX = x;
  sniper.holdZ = z;
  const runner = game._spawnZombie('runner', x + 4, z, true);
  const caller = game._spawnZombie('caller', x + 6, z, true);
  game._updateUnits(SIM_DT);
  assert.equal(sniper.target, caller);
  assert.equal(runner.hp, runner.maxHp);
  assert.ok(caller.hp < caller.maxHp);
  assert.ok(alliedMatchup('soldier', 'runner') > 1);
  assert.ok(alliedMatchup('siege_tank', 'burrower') < 1);
});

test('Cinder Airfield musters interceptors before aircraft and keeps both with upgrades', () => {
  const game = gameFor(3);
  game.foundCity(0, 0);
  const airfield = game.plots.find(plot => plot.kind === 'airfield');
  assert.ok(airfield);
  assert.equal(game.plotOffers(airfield)[0].cost, 22);
  game.gold = 200;
  build(game, airfield);
  assert.equal(game.units.filter(unit => unit.key === 'anti_air').length, 2);
  assert.ok(game.units.every(unit => unit.key !== 'gunship'));
  build(game, airfield);
  const gunship = game.units.find(unit => unit.key === 'gunship');
  assert.equal(game.units.filter(unit => unit.rosterUpgrade === 'intercept').length, 2);
  assert.ok(gunship.def.air);
  const x = gunship.x;
  const walkable = game.map.isWalkable;
  game.map.isWalkable = () => false;
  assert.equal(game._moveActor(gunship, 1, 0, gunship.def.speed, 1), true);
  assert.ok(gunship.x > x);
  game.map.isWalkable = walkable;

  build(game, airfield);
  assert.ok(game.units.some(unit => unit.key === 'gunship' && unit.rosterUpgrade === 'gunpod'));
  assert.ok(game.units.every(unit => unit.key !== 'strike_plane'));
  const barrow = gameFor(4);
  barrow.foundCity(0, 0);
  assert.ok(!barrow.plots.some(plot => plot.kind === 'airfield'));
});

test('interceptors prioritize aircraft while infantry cannot shoot airborne enemies', () => {
  const game = gameFor(3);
  game.foundCity(0, 0);
  const { x, z } = game.heroes[0];
  game.heroes[0].dead = true;
  game.units = [...game.heroes];
  game.nests = [];
  game.zombies = [];
  const rifle = game._spawnUnit('soldier', x, z);
  const interceptor = game._spawnUnit('anti_air', x, z);
  for (const unit of [rifle, interceptor]) { unit.holdX = x; unit.holdZ = z; }
  const ground = game._spawnZombie('sieger', x + 3, z, true);
  const aircraft = game._spawnZombie('brute', x + 6, z, true);
  aircraft.def = { ...aircraft.def, air: true, airHeight: 3 };
  game._updateUnits(SIM_DT);
  assert.equal(rifle.target, ground);
  assert.equal(interceptor.target, aircraft);
  assert.equal(game.events.find(event => event.fromId === interceptor.id && event.type === 'shot').targetAirHeight, 3);
});

test('a scouted Push Lanes advance launches one sortie that resumes midflight and exits', () => {
  const game = gameFor(3);
  game.foundCity(0, 0);
  game.gold = 200;
  const airfield = game.plots.find(plot => plot.kind === 'airfield');
  build(game, airfield);
  build(game, airfield);
  build(game, airfield);
  const front = game._spawnUnit('scout_jeep', airfield.cx + 20, airfield.cz);
  front.targetGi = 0;
  game.zombies = [];
  game.nests.forEach(nest => { nest.alive = false; });
  const targets = [];
  for (const offset of [0, 1, -1]) {
    targets.push(game._spawnZombie('brute', front.x + 6, front.z + offset, true));
  }
  const def = game.tierDef(airfield, airfield.tier);
  game._muster(airfield, def);
  assert.ok(game.units.every(unit => unit.key !== 'strike_plane'), 'Defend does not launch sorties');

  game.exec({ t: 'stance', s: 'guard' });
  front.targetGi = 0;
  game._muster(airfield, def);
  assert.ok(game.units.every(unit => unit.key !== 'strike_plane'), 'Follow does not launch sorties');

  game.exec({ t: 'stance', s: 'attack' });
  front.targetGi = 0;
  for (const enemy of targets) enemy.x += 20;
  game._muster(airfield, def);
  assert.ok(game.units.every(unit => unit.key !== 'strike_plane'), 'Push does not launch at unseen enemies');
  for (const enemy of targets) enemy.x -= 20;
  game._muster(airfield, def);
  const plane = game.units.find(unit => unit.key === 'strike_plane');
  assert.equal(plane.sortiePhase, 'approach');
  game._muster(airfield, def);
  assert.equal(game.units.filter(unit => unit.key === 'strike_plane').length, 1);
  for (let i = 0; i < 10; i++) game._updateSortie(plane, SIM_DT);

  const snapshot = game.snapshot();
  const restored = gameFor(3, snapshot);
  const counterpart = restored.units.find(unit => unit.id === plane.id);
  assert.equal(counterpart.sortiePhase, 'approach');
  assert.deepEqual(counterpart.sortieTarget, plane.sortieTarget);
  const fly = (simulation, sortie) => {
    for (let tick = 0; tick < 300 && !sortie.dead; tick++) simulation._updateSortie(sortie, SIM_DT);
    assert.ok(sortie.dead);
    assert.equal(simulation.events.filter(event => event.type === 'shot' && event.fromId === sortie.id).length, 1);
    assert.equal(simulation.events.filter(event => event.type === 'sortie-exit').length, 1);
  };
  fly(game, plane);
  fly(restored, counterpart);
  assert.ok(targets.every(enemy => enemy.hp < enemy.maxHp));
  for (const target of targets) {
    const other = restored.zombies.find(enemy => enemy.id === target.id);
    assert.equal(other.hp, target.hp);
  }
});

test('autonomous acquisition takes a clear shot while a more valuable enemy is blocked or out of range', () => {
  const game = gameFor();
  game.foundCity(0, 0);
  const { x, z } = game.heroes[0];
  game.heroes[0].dead = true;
  game.units = [...game.heroes];
  game.zombies = [];
  game.nests = [];
  game.stance = 'attack';
  game._pushLane = () => {};
  const sniper = game._spawnUnit('sniper', x, z);
  const runner = game._spawnZombie('runner', x + sniper.def.range - 0.5, z, true);
  const blocked = game._spawnZombie('caller', x + 4, z, true);
  const distant = game._spawnZombie('caller', x + sniper.def.range + 1, z, true);
  game._wallBetween = (_x, _z, mx) => mx === blocked.x;
  game._updateUnits(SIM_DT);
  assert.equal(sniper.target, runner);
  assert.ok(runner.hp < runner.maxHp);
  assert.equal(distant.hp, distant.maxHp);
  assert.equal(blocked.hp, blocked.maxHp);
});
