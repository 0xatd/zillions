// Mirror both keeps and both flank approaches. The clear centre road is
// deliberately wide enough for the opening two squads to fight side by side.
export const CONQUEST_SIZE = 80;
// On an even-width board the halfway line is between tiles, not the
// centre of either of them. Posts, guards and paved courts share this x.
const midline = CONQUEST_SIZE / 2;
export const POSTS = [
  { name: 'Crossroads', x: midline, z: 40.5 },
  { name: 'North Ridge', x: midline, z: 23.5 },
  { name: 'South Ford', x: midline, z: 57.5 },
];

// A post or tower can straddle the boundary between two columns. Route
// toward the nearer one on both approaches. Keep the true world target.
export function approachColumn(fromX, goalX) {
  return Number.isInteger(goalX) && fromX < goalX ? goalX - 1 : Math.floor(goalX);
}

// The exact flag order still identifies the post for bots, reissues and
// the local Shift queue. Keep ordinary clicks elsewhere on the court exact.
export const isPostCenter = (x, z) => POSTS.some(site => site.x === x && site.z === z);

// Walk around a teammate, without adding speed or pushing either hero.
// Base the turn on the actual route around a bend. Steering straight toward
// the destination there would alternate with the detour every other step.
function passPartner(game, hero, ally, seat, x, z) {
  const rx = ally.x - hero.x, rz = ally.z - hero.z;
  const gap = Math.hypot(rx, rz);
  if (gap >= 2) return;
  const distance = Math.hypot(x - hero.x, z - hero.z);
  if (distance <= .9) return;
  const direct = game.clearStride(hero, x, z);
  const detour = !direct && game._fieldDir(hero, x, z);
  if (!direct && !detour) return;
  const dx = detour ? detour[0] : (x - hero.x) / distance;
  const dz = detour ? detour[1] : (z - hero.z) / distance;
  const ahead = rx * dx + rz * dz, across = rz * dx - rx * dz;
  if (ahead <= 0 || ahead >= distance || Math.abs(across) >= 1.55) return;

  // Prefer the nearer shoulder. Break a head-on tie symmetrically, checking
  // which shoulder is open by a ridge. The normal route wins in a squeeze.
  const wing = seat % 2 ? -1 : 1;
  let side = Math.abs(across) < .04 ? (seat < 2 ? wing : -wing) : Math.sign(across);
  if (Math.abs(across) < .7 && !game._safeTile(ally.x + side*dz, ally.z - side*dx)) side = -side;
  const gain = Math.min(1, (2 - gap)*2, ahead*3);
  const turn = side * gain * Math.min(1.3, (1.55 - Math.abs(across)) / Math.max(.7, ahead));
  const step = .8 / Math.hypot(1, turn);
  const tx = hero.x + (dx + dz*turn)*step, tz = hero.z + (dz - dx*turn)*step;
  if (game.clearStride(hero, tx, tz)) return [tx, tz];
}

export function postApproachGoal(game, hero, x, z) {
  if (!isPostCenter(x, z)) return;
  const seat = game.heroes.indexOf(hero), ally = game.heroes[seat ^ 1];
  if (ally.dead || ally.hp <= 0) return;
  // Split only a shared destination or a crowded landing. Both spots are
  // within the 1.5-tile hold distance and close enough for opposing melee
  // captains to engage. Never reposition a partner already standing there.
  let slot;
  if (Math.hypot(hero.x - x, hero.z - z) <= 1.65) {
    const paired = ally.orderX === x && ally.orderZ === z;
    if ((paired && ally.moving) || Math.hypot(ally.x - x, ally.z - z) <= 2.5) {
      const melee = !!hero.weapon?.melee;
      const front = melee !== !!ally.weapon?.melee ? melee : seat % 2;
      const wing = paired || ally.z === z ? (front ? 1 : -1) : Math.sign(z - ally.z);
      x += (seat < 2 ? -1 : 1) * (front ? .125 : .625);
      z += wing * (front ? 1.25 : 1.125);
      if (game.clearStride(hero, x, z)) slot = [x, z];
    }
  }
  return passPartner(game, hero, ally, seat, x, z) || slot;
}

// All open ground in Briarford is connected. A click in water, a cliff
// or a building means its closest walkable tile, favouring the near side
// on a tie. Stop scanning once even the nearest centre in the next ring
// is farther away. This uses no path state or random draws.
export function nearestConquestGround(game, actor, x, z) {
  // At a column boundary route on the open side, even if the blocked
  // side is closer to the actor. One command quantum disambiguates it.
  const open = game._safeTile(x, z);
  if (Number.isInteger(x) && open !== game._safeTile(x - .5, z)) return [x + (open ? 1 : -1) / 64, z];
  if (open) return [x, z];
  const size = game.map.size, cx = Math.floor(x), cz = Math.floor(z);
  let best = null, gap = Infinity, travel = Infinity;
  for (let r = 1; r < size && (r - .5) ** 2 <= gap; r++) {
    for (let j = Math.max(0, cz - r); j <= Math.min(size - 1, cz + r); j++) {
      // Only visit the perimeter. Interior rows have two end tiles.
      const stride = Math.abs(j - cz) === r ? 1 : 2 * r;
      for (let i = cx - r; i <= cx + r; i += stride) {
        if (i < 0 || i >= size) continue;
        const px = i + .5, pz = j + .5;
        const d = (x - px) ** 2 + (z - pz) ** 2;
        if (d > gap || !game._safeTile(px, pz)) continue;
        const walk = (actor.x - px) ** 2 + (actor.z - pz) ** 2;
        if (d === gap && walk >= travel) continue;
        best = [px, pz];
        gap = d;
        travel = walk;
      }
    }
  }
  return best || [x, z];
}

export function buildConquestTerrain(map, tile) {
  const size = map.size;
  map.elev = new Float32Array(size * size).fill(.38);
  map.tiles.fill(tile.WATER);
  for (let z = 12; z < 69; z++) {
    for (let x = 3; x < size - 3; x++) {
      const edge = Math.min(x, size - 1 - x);
      const dz = Math.abs(z - 40);
      // The two small bays force flankers to choose a bridgehead or
      // return through the centre. Keep the diagonal from each base clear.
      if (dz + Math.max(0, 22 - edge) * .86 > 26 + Math.sin(edge * .57)) continue;
      const i = map.idx(x, z);
      const dx = midline - .5 - edge;
      let kind = tile.GRASS;
      const flank = Math.min(17, Math.max(0, edge - 16) * .85);
      const road = dz <= 2 || (edge >= 14 && Math.abs(dz - flank) < 1.8)
        || (dx < 1.6 && dz < 18);
      const courtyard = POSTS.some(post => Math.hypot(post.x - x - .5, post.z - z - .5) <= 4.8);
      const ridge = Math.hypot((dx - 6.5) * .82, dz - 8.5);
      if (courtyard || road) kind = tile.PATH;
      else if (ridge <= 3.3) kind = z < 40 ? tile.MOUNTAIN : tile.WATER;
      else if (ridge < 4.2) kind = z < 40 ? tile.FOREST : tile.SAND;
      else if (dz >= 24 || Math.hypot(edge - 10, dz - 13) < 3.8
        || Math.hypot(edge - 23, dz - 17) < 3.1) kind = tile.FOREST;
      else if (edge < 5 || dz > 22) kind = tile.SAND;
      map.tiles[i] = kind;
      map.elev[i] = kind === tile.MOUNTAIN ? .83 : kind === tile.WATER ? .16
        : .46 + Math.min(1, Math.max(0, (38 - z) / 16)) * .11;
    }
  }
  map.sites = [{ x: 10.5, z: 40.5, name: 'West Keep' }, { x: 69.5, z: 40.5, name: 'East Keep' }];
  map.nestSpots = [];
  map.nodeSpots = [];
  map.chokes = [];
  map.features = [];
}

// Each partner commands one barracks and one watchtower. A single Keep,
// owned by the first player on the side, anchors both sets of plots.
export function conquestPlots(seat) {
  const south = seat % 2;
  const plots = [
    ['camp_militia', 11, south ? 46 : 33, 2],
    ['tower', 16, south ? 43 : 36, 2],
  ];
  if (!south) plots.unshift(['hq', 8, 38, 5]);
  return plots.map(([kind, west, z, size], index) => {
    const x = seat < 2 ? west : CONQUEST_SIZE - west - size;
    return { id: (seat + 1) * 100000 + index + 1, kind, x, z, size, cx: x + size / 2,
      cz: z + size / 2, tier: 0, paid: 0, branch: null, ruined: false, ownerSeat: seat };
  });
}
