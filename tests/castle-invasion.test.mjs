import test from 'node:test';
import assert from 'node:assert/strict';
import { CASTLE_FLAGSHIP_ID, levelById, SIM_DT } from '../src/config.js';
import { Game } from '../src/game.js';
import { TerrainField } from '../src/terrain.js';
import { tickOccupation } from '../src/castle-occupation.js';
import { tickCastleInvasion } from '../src/castle-invasion.js';
import { stateHash } from '../src/lockstep-hash.js';

const level = levelById(CASTLE_FLAGSHIP_ID);
const map = new TerrainField(level.seed, level.theme, { size: level.size, nests: level.nests });
const sites = ['P26', 'P13', 'P14', 'played-SW'].map(id => map.sites.find(s => s.referenceId === id));
function match(mode, count = 4, snapshot = null) {
  const heroes = ['scott', 'alexander', 'danny', 'john'].slice(0, count);
  const game = new Game(map, 'normal', heroes, snapshot, level.id, mode,
    { rngSeed: 43, builderOpening: true, instantTownClaim: true });
  game.castleBotsV2 = true;
  if (!snapshot) {
    for (const [p, site] of sites.slice(0, count).entries()) {
      Object.assign(game.heroes[p], { x: site.x, z: site.z + 3 });
      if (count === 1) game.foundCity(map.sites.indexOf(site));
      else tickOccupation(game, 15);
      assert.ok(game.hqFor(p));
    }
  }
  return game;
}

const patrols = game => game.events.filter(e => e.type === 'hivemuster' && e.invasionSeat != null);

for (const mode of ['campaign', 'battle-or-ally']) {
  test(mode + ' sends recurring hostile patrols into range of all four Keeps after preparation', () => {
    const game = match(mode);
    const start = mode === 'campaign' ? 110 : 30;
    const keeps = sites.map((_, seat) => game.hqFor(seat));
    const approached = new Set();
    const launches = [];
    while (game.steps < (start + 47) / SIM_DT && !game.over) {
      game.update(SIM_DT);
      for (const e of patrols(game)) {
        launches.push([e.invasionSeat, game.steps * SIM_DT, e.n]);
      }
      game.events.length = 0;
      if (game.steps % 15) continue;
      for (const z of game.zombies) {
        if (z.dead || !z.wave || !z.route) continue;
        keeps.forEach((k, seat) => {
          if (Math.hypot(k.cx - z.x, k.cz - z.z) < 19) approached.add(seat);
        });
      }
    }
    assert.deepEqual(launches, [start, start + 40].flatMap(t =>
      keeps.map((_, seat) => [seat, t + seat * 2, 2])));
    assert.deepEqual([...approached].sort(), [0, 1, 2, 3]);
  });
}

test('restoring an active patrol preserves movement and the next launch from a surviving front', () => {
  const game = match('battle-or-ally', 2);
  while (game.steps < 31 / SIM_DT && !game.over) game.update(SIM_DT);
  assert.ok(game.zombies.some(z => z.wave && z.route && z.routeI > 0));
  const snapshot = JSON.parse(JSON.stringify(game.snapshot()));
  function advance(g) {
    for (const nest of g.nests) if (nest.id !== 1) nest.alive = false;
    g.events.length = 0;
    while (g.steps < 70 / SIM_DT && !g.over) g.update(SIM_DT);
    assert.deepEqual(patrols(g).map(e => [e.invasionSeat, e.nestId]), [[1, 1], [0, 1]]);
    return stateHash(g);
  }
  const expected = advance(game);
  assert.equal(advance(match('battle-or-ally', 2, snapshot)), expected);
});

test('solo patrols stay small and respect pressure limits, disabled rules, and destroyed fronts', () => {
  const game = match('campaign', 1);
  game.ironRain.prep = 0;
  game.steps = 145 / SIM_DT;
  game.castleBotsV2 = false;
  game._updateSiege(SIM_DT);
  assert.equal(patrols(game).length, 0);
  game.castleBotsV2 = true;
  game._updateSiege(SIM_DT);
  assert.deepEqual(patrols(game).map(e => e.n), [1]);
  game.events.length = 0;
  game.steps += 60 / SIM_DT;
  const zombies = game.zombies;
  game.zombies = Array.from({ length: 80 }, () => ({ wave: true }));
  tickCastleInvasion(game);
  assert.equal(patrols(game).length, 0);
  game.zombies = zombies;
  for (const nest of game.nests) nest.alive = false;
  tickCastleInvasion(game);
  assert.equal(patrols(game).length, 0);
});

test('an empty seat or a finished game cannot draw a new patrol', () => {
  const game = match('battle-or-ally', 2);
  game.hqFor(0).alive = false;
  game.steps = 30 / SIM_DT;
  game._updateSiege(SIM_DT);
  assert.equal(patrols(game).length, 0);
  game.steps = 32 / SIM_DT;
  game.over = true;
  game._updateSiege(SIM_DT);
  assert.equal(patrols(game).length, 0);
});
