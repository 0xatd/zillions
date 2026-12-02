import { readFile, writeFile } from 'node:fs/promises';
import { levelById, SIM_DT } from '../src/config.js';
import { Game } from '../src/game.js';
import { combinedArmsFor } from '../src/combined-arms.js';
import { paintMinimapBase } from '../src/minimap.js';
import { TerrainField } from '../src/terrain.js';
import { finiteMapFixtures, inventoryMap } from './map-site-inventory.mjs';

const seed = 2564382;
const selectedRoutes = new Set((process.env.QA_ROUTES || '').split(',').filter(Boolean));
const mapFilter = new Set((process.env.QA_MAPS || '').split(',').filter(Boolean));
const cases = finiteMapFixtures().filter(row => row.mode !== 'labyrinth'
  && (!mapFilter.size || mapFilter.has(String(row.level)) || mapFilter.has(`${row.mode}-${row.level}`)));
const evidence = { seed, revision: process.env.QA_REVISION || null, fixture: 'Real T1 camp roster and constructed walls, production squad movement and assigned-slot arrival, enemy and economy schedules paused', results: [] };
const output = process.env.QA_OUTPUT || '/tmp/zillions-squad-routes.json';
if (process.env.QA_RESUME === '1') {
  const prior = JSON.parse(await readFile(output, 'utf8'));
  if (prior.seed !== seed || prior.fixture !== evidence.fixture || (prior.revision ?? null) !== evidence.revision)
    throw Error('Resume evidence uses a different fixture or revision');
  evidence.results.push(...prior.results);
}
const checkpoint = () => writeFile(output, JSON.stringify(evidence, null, 2) + '\n');
const round = n => Math.round(n * 100) / 100;

function exercise(row, from, to, neighbor, fixedTerrain) {
  const level = levelById(row.level);
  const map = fixedTerrain || new TerrainField(level.seed, level.theme, { size: level.size, nests: level.nests });
  const game = new Game(map, 'normal', level.laneDuel ? ['scott', 'danny'] : 'scott', null, level.id, row.mode,
    { rngSeed: seed, builderOpening: true });
  const seat = level.laneDuel ? from.index : 0;
  if (!level.laneTest) game.foundCity(from.index, seat);
  if (game.site !== from.index && !level.laneDuel) throw Error('Founding did not select the source site');
  for (const wall of game.plots.filter(plot => plot.kind === 'wall' && plot.tier === 0)) game._construct(wall, true);
  const camp = game.plots.find(plot => plot.kind === 'camp_militia' && (plot.ownerSeat ?? 0) === seat)
    || game.plots.find(plot => plot.kind === 'camp_ranger' && (plot.ownerSeat ?? 0) === seat);
  if (!camp) throw Error('No ground troop camp in the source plan');
  if (!camp.tier) game._construct(camp, true);
  const troops = game.units.filter(unit => unit.camp === camp.id && !unit.hero && !unit.dead);
  if (!troops.length) throw Error('The camp mustered no live ground troops');
  game.zombies.length = 0;
  if (level.laneDuel) {
    game.units = game.units.filter(unit => unit.ownerSeat === seat);
    game.computerSeats = {};
    game._updateHero = () => {};
    game._updateTowers = () => {};
  }
  game._updateSiege = () => {};
  game._updateCamps = () => {};
  game.exec({ t: 'builderPause', p: seat, on: true });
  const goal = game._reseat(to.apron[0] + 0.5, to.apron[1] + 0.5);
  if (!goal) throw Error('No free destination near the destination apron');
  const [x, z] = goal;
  const arrivalTolerance = 1.42;
  const starts = troops.map(unit => ({ id: unit.id, kind: unit.key, at: [round(unit.x), round(unit.z)] }));
  const strategic = Boolean(combinedArmsFor(level.id, row.mode));
  const command = strategic ? { t: 'rally', p: seat, x, z }
    : { t: 'uorder', p: seat, k: 'move', ids: troops.map(unit => unit.id), x, z };
  game.exec(command);
  if (strategic ? game.stanceFor(seat) !== 'rally' : troops.some(unit => !unit.holdOrder)) throw Error('Route order was rejected');
  const slots = new Map(troops.map(unit => [unit.id, [unit.holdX, unit.holdZ]]));
  for (const slot of slots.values()) {
    if (Math.hypot(slot[0] - x, slot[1] - z) > 8) throw Error('Assigned formation slot is outside the destination apron');
  }
  const arrival = unit => !unit.dead && Math.hypot(unit.x - slots.get(unit.id)[0], unit.z - slots.get(unit.id)[1]) <= arrivalTolerance;
  const steps = Math.ceil((25 + neighbor.steps / 0.65) / SIM_DT);
  const closest = new Map();
  const trace = [];
  let settledSamples = 0;
  for (let i = 0; i <= steps && !game.over; i++) {
    game.update(SIM_DT);
    game.events.length = 0;
    if (i % 15 !== 0) continue;
    for (const unit of troops) {
      const [slotX, slotZ] = slots.get(unit.id);
      const distance = Math.hypot(unit.x - slotX, unit.z - slotZ);
      closest.set(unit.id, Math.min(distance, closest.get(unit.id) ?? Infinity));
    }
    if (i % 90 === 0) trace.push(troops.map(unit => [round(unit.x), round(unit.z)]));
    settledSamples = troops.every(arrival) ? settledSamples + 1 : 0;
    if (settledSamples >= 7) break;
  }
  const finish = troops.map(unit => ({
    id: unit.id, at: [round(unit.x), round(unit.z)], closestToSlot: round(closest.get(unit.id) ?? Infinity),
    slot: slots.get(unit.id).map(round), centerDistance: round(Math.hypot(unit.x - x, unit.z - z)),
    arrived: arrival(unit), dead: unit.dead,
  }));
  const minimap = paintMinimapBase(map);
  const pixel = ([x, z]) => {
    const column = Math.floor(x), row = Math.floor(z);
    const i = (row * minimap.width + column) * 4;
    return { column, row, walkable: map.isWalkable(column, row), rgba: Array.from(minimap.data.subarray(i, i + 4)) };
  };
  return {
    roster: starts, command, goal, arrivalTolerance, settledSeconds: Math.max(0, settledSamples - 1) / 2, seconds: round(game.time), finish, trace,
    minimap: {
      size: [minimap.width, minimap.height], start: starts.map(unit => pixel(unit.at)), goal: pixel(goal),
      terrainRoute: neighbor.routeSamples.map(([x, z]) => pixel([x, z])),
    },
    pass: settledSamples >= 7,
  };
}

for (const row of cases) {
  const { sites, landform, seed, size } = inventoryMap(row);
  // Reference founding fits structures without grading the registered field.
  // Procedural levels create a fresh terrain for every direction of travel.
  const fixedTerrain = landform === 'castle_reconstruction'
    ? new TerrainField(seed, levelById(row.level).theme, { size, nests: levelById(row.level).nests })
    : null;
  const directed = new Map();
  for (const from of sites) {
    for (const id of from.unreachable ?? []) {
      directed.set(`${from.id}>${id}`, { from, neighbor: { id, steps: null } });
    }
    for (const neighbor of from.neighbors ?? []) {
      const reverse = sites.find(site => site.id === neighbor.id);
      const forwardKey = `${from.id}>${neighbor.id}`;
      const reverseKey = `${neighbor.id}>${from.id}`;
      directed.set(forwardKey, { from, neighbor });
      if (!directed.has(reverseKey)) directed.set(reverseKey, {
        from: reverse, neighbor: { ...neighbor, id: from.id, routeSamples: neighbor.routeSamples.slice().reverse() },
      });
    }
  }
  for (const [link, { from, neighbor }] of directed) {
    if (selectedRoutes.size && !selectedRoutes.has(link)) continue;
    if (evidence.results.some(result => result.level === row.level && result.mode === row.mode && result.link === link)) continue;
    const metadata = { level: row.level, mode: row.mode, link, staticSteps: neighbor.steps };
    try {
      if (neighbor.steps == null) throw Error('No cardinal terrain route between the selected aprons');
      const to = sites.find(({ id }) => id === neighbor.id);
      const result = exercise(row, from, to, neighbor, fixedTerrain);
      evidence.results.push({ ...metadata, ...result });
      console.log(result.pass ? 'PASS' : 'FAIL', row.level, row.mode, link,
        `${result.finish.filter(unit => unit.arrived).length}/${result.finish.length}`, `${result.seconds}s`);
    } catch (error) {
      console.error('FAIL', row.level, row.mode, link, error.message);
      evidence.results.push({ ...metadata, pass: false, error: error.message });
    }
    await checkpoint();
  }
}
if (!evidence.results.length) throw Error('No routes matched');
if (evidence.results.some(({ pass }) => !pass)) process.exitCode = 1;
