export const LANE_DUEL_ID = 1000005;
export const LANE_Z = 23.5;
export const LANE_TEST_ID = 1000004;
export const LANE_TEST_SIZE = 48;

export function buildLaneTestTerrain(map, tile, duel) {
  const { size } = map;
  map.elev = new Float32Array(size * size).fill(.48);
  map.tiles.fill(tile.WATER);
  for (let z = 11; z <= 36; z++) {
    for (let x = 4; x <= 43; x++) {
      let kind = z >= 21 && z <= 26 ? tile.PATH : tile.GRASS;
      if (x >= 21 && x <= 27 && ((z >= 17 && z <= 19) || (z >= 28 && z <= 30))) {
        kind = tile.MOUNTAIN;
        map.elev[map.idx(x, z)] = .81;
      }
      map.tiles[map.idx(x, z)] = kind;
    }
  }
  map.sites = [{ x: 10.5, z: LANE_Z, name: 'West Keep' }];
  if (duel) map.sites.push({ x: 37.5, z: LANE_Z, name: 'East Keep' });
  map.nestSpots = duel ? [] : [[39, 23]];
  map.nodeSpots = [];
  map.chokes = [];
  map.features = [];
}

export function laneTestPlots(seat = null, mapSize = LANE_TEST_SIZE) {
  return [
    ['hq', 8, 21, 5],
    ['camp_militia', 14, 24, 2],
    ['tower', 16, 20, 2],
    ['farm', 8, 28, 2],
    ['camp_ranger', 13, 28, 2],
    ['camp_sniper', 13, 17, 2],
    ['hero_forge', 8, 16, 2],
    ['workshop', 5, 18, 2],
  ].map(([kind, westX, z, size], i) => {
    const x = seat === 1 ? mapSize - westX - size : westX;
    return { id: i + 1 + (seat == null ? 0 : 100000 * (seat + 1)), kind, x, z, size,
      cx: x + size / 2, cz: z + size / 2, tier: 0, paid: 0, branch: null, ruined: false,
      ...(seat == null ? {} : { ownerSeat: seat }) };
  });
}

export function advanceLaneTest(game, dt) {
  game._updateIncome(dt);
  game._updateScouting();
  if (game.level.laneDuel) return;
  const nest = game.nests[0];
  if (!nest.alive) {
    game._gameOver(true);
    return;
  }
  nest.musterT -= dt;
  if (nest.musterT > 0) return;
  nest.musterT += 20;
  const roster = game.diffKey === 'casual' ? ['walker', 'walker']
    : game.diffKey === 'brutal' ? ['walker', 'walker', 'runner', 'spitter']
    : ['walker', 'walker', 'spitter'];
  roster.forEach((key, index) => {
    game._spawnZombie(key, nest.x - 3, nest.z + (index - (roster.length - 1) / 2) * 1.1, true, true);
  });
}
