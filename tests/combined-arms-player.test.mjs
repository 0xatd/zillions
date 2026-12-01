import test from 'node:test';
import assert from 'node:assert/strict';
import { Game } from '../src/game.js';
import { levelById, SIM_DT } from '../src/config.js';
import { TerrainField } from '../src/terrain.js';
import { generatePlots } from '../src/plots.js';
import { fogMobileSources } from '../src/fog-of-war.js';
import { alliedMatchup } from '../src/combined-arms.js';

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
  game._updatePlots(offer.time + SIM_DT);
}

test('combined arms pads preserve the original plans and are available from every pilot site', () => {
  for (const id of [3, 4]) {
    for (let siteIdx = 0; siteIdx < terrain(id).sites.length; siteIdx++) {
      const original = terrain(id);
      const pilot = terrain(id);
      const legacy = generatePlots(original, original.sites[siteIdx], { levelId: id, siteIdx });
      const plan = generatePlots(pilot, pilot.sites[siteIdx], { levelId: id, siteIdx, mode: 'campaign' });
      const signature = plot => [plot.id, plot.kind, plot.x, plot.z, plot.size];
      assert.deepEqual(plan.slice(0, legacy.length).map(signature), legacy.map(signature));
      assert.deepEqual(pilot.tiles, original.tiles);
      assert.equal(plan.filter(plot => plot.kind === 'motor_pool').length, 2);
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
