import assert from 'node:assert/strict';
import test from 'node:test';
import { Game } from '../src/game.js';
import { TerrainField } from '../src/terrain.js';
import { CASTLE_FLAGSHIP_ID, SIM_DT, levelById } from '../src/config.js';

const level = levelById(CASTLE_FLAGSHIP_ID);
const fork = [77.5, 223.5];
const gates = [[79.5, 223.5], [90.5, 228.5], [109.5, 230.5]];
const distance = (unit, point) => Math.hypot(unit.x - point[0], unit.z - point[1]);

function setup(stance = 'guard') {
  const map = new TerrainField(level.seed, level.theme, level);
  const game = new Game(map, 'normal', 'scott', null, level.id, 'campaign');
  game.foundCity(map.sites.findIndex(site => site.referenceId === 'played-SW'));
  for (const plot of game.plots) {
    if (plot.ruinSection || plot.kind === 'tower') game._construct(plot, true);
  }
  game.setStance(stance);
  const squad = game.units.filter(unit => !unit.hero);
  [game.heroes[0], ...squad].forEach((unit, i) => {
    unit.x = 77 + (i % 2) * .6;
    unit.z = 223 + (i >> 1) * .4;
  });
  return { game, squad };
}

function move(game, squad, [x, z]) {
  game.exec({ t: 'uorder', p: 0, k: 'move', x, z, ids: squad.map(unit => unit.id) });
}

function track(game, squad, target, seconds = 15) {
  const proximity = gates.map(() => Infinity);
  for (let i = 0; i < seconds / SIM_DT; i++) {
    game.update(SIM_DT);
    for (const unit of squad) {
      for (const [index, gate] of gates.entries()) {
        proximity[index] = Math.min(proximity[index], distance(unit, gate));
      }
    }
  }
  assert.ok(squad.every(unit => distance(unit, target) < 3 && unit.holdOrder),
    JSON.stringify(squad.map(unit => [unit.x, unit.z, unit.holdOrder])));
  return proximity;
}

test('one directed squad move traverses the guarded Pearl Bell ford and holds beyond it', () => {
  const { game, squad } = setup();
  const target = [91.5, 233.5];
  move(game, squad, target);
  const passed = track(game, squad, target);
  assert.ok(passed[0] < .65 && passed[1] < .65, JSON.stringify(passed));
  move(game, squad, fork);
  const returned = track(game, squad, fork);
  assert.ok(returned[0] < .65 && returned[1] < .65, JSON.stringify(returned));
});

test('one squad click per direction traverses the western portage and holds outside all gates', () => {
  const { game, squad } = setup();
  const target = [89.5, 244.5];
  move(game, squad, target);
  const outward = track(game, squad, target);
  assert.ok(outward.every(distance => distance > 1.5), JSON.stringify(outward));
  move(game, squad, fork);
  const inward = track(game, squad, fork);
  assert.ok(inward.every(distance => distance > .8), JSON.stringify(inward));
  game.setStance('attack');
  assert.ok(squad.every(unit => !unit.holdOrder));
});

test('Push honors a replacement move before arrival and Defend resets the squad', () => {
  const { game, squad } = setup('attack');
  move(game, squad, [91.5, 233.5]);
  for (let i = 0; i < 15; i++) game.update(SIM_DT);
  const alternate = [79.5, 238.5];
  move(game, squad, alternate);
  track(game, squad, alternate);
  game.setStance('defend');
  assert.ok(squad.every(unit => !unit.holdOrder));
});

test('classic Greenfall Guard and Push still spend a move on arrival', () => {
  const classic = levelById(1);
  const map = new TerrainField(classic.seed, classic.theme, classic);
  const game = new Game(map, 'normal', ['scott', 'sniper'], null, classic.id, 'campaign');
  game.foundCity(0);
  for (const stance of ['guard', 'attack']) {
    game.setStance(stance);
    const [x, z] = game._reseat(game.hq.cx + 6, game.hq.cz + 4);
    const troop = game._spawnUnit('ranger', x, z);
    const target = [[4, 0], [-4, 0], [0, 4], [0, -4]]
      .map(([dx, dz]) => [x + dx, z + dz])
      .find(([tx, tz]) => game._safeTile(tx, tz) && game._fieldReach(troop, tx, tz) > 0);
    assert.ok(target);
    move(game, [troop], target);
    assert.equal(troop.holdOrder, true);
    for (let tick = 0; tick < 180 && troop.holdOrder; tick++) game.update(SIM_DT);
    assert.equal(troop.holdOrder, false, stance);
    assert.ok(distance(troop, target) <= 1.4, stance);
  }
});
