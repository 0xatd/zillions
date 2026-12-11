// Built curtains have a separate, ramp-accessible deck. The wall remains
// solid to ground pathfinding and boarding never opens a route for the horde.
import { RAMP_WIDTH, rampartGroundBlocked, rampartLayer } from './rampart.js';
export const DECK_HEIGHT=3.62;
export { RAMP_WIDTH };
const RAMP_CLEAR = 0.22;
// T3 canopy reaches 3.58 above the gate's tile, which can be higher
// than either curtain tile on a graded slope. Feet must clear both roofs.
export function deckHeight(map,p,x,z){
 const [gx,gz]=p.wardGate||p.gate||[x,z];
 const gateRoof = p.arch?.some(([ax, az]) => ax === x && az === z);
 return (gateRoof ? DECK_HEIGHT : 2.72) + Math.max(0,map.groundY(gx+.5,gz+.5)-map.groundY(x+.5,z+.5));
}
// Lift above local ground. On the deck, `height` is that lift. While climbing,
// `surface` is the ramp's walking line (foot ground to deck top), so the body
// stays on the stair instead of inside it.
export function wallHeight(u){
  const d = u.deck;
  if (!d) return 0;
  if ((d.climb || 0) >= 1) return d.height || DECK_HEIGHT;
  if (Number.isFinite(d.surface)) return d.surface;
  return (d.climb || 0) * (d.height || DECK_HEIGHT);
}
// World-Y of the stair surface above local ground. t = 0 at the foot, 1 on
// the deck. Null when (x, z) is off the ramp's corridor.
export function rampSurfaceLift(map, ramp, x, z) {
  const ax = ramp.x + .5 + ramp.dx, az = ramp.z + .5 + ramp.dz;
  const hx = ramp.x + .5, hz = ramp.z + .5;
  const vx = hx - ax, vz = hz - az, len2 = vx * vx + vz * vz;
  if (len2 < 1e-8) return null;
  const t = ((x - ax) * vx + (z - az) * vz) / len2;
  if (t < -0.05 || t > 1.05) return null;
  const px = ax + vx * t, pz = az + vz * t;
  if (Math.hypot(x - px, z - pz) > RAMP_WIDTH * .5) return null;
  const clamped = Math.max(0, Math.min(1, t));
  const y = map.groundY(ax, az) + ((ramp.top ?? 0) - map.groundY(ax, az)) * clamped;
  return y - map.groundY(x, z);
}
function castleBlocks(map, ramp, x, z) {
  const lift = rampSurfaceLift(map, ramp, x, z);
  return lift != null && lift > RAMP_CLEAR;
}
// A ground step here would pass under a standing stair. Climbers are placed
// by tickDeck and are not asked. A missing wall has no ramp, so the tiles open.
function besideGate(g, x, z) {
  const tx = x | 0, tz = z | 0;
  for (const plot of g.plots || []) {
    if (!plot.gate && !plot.arch) continue;
    for (const [ax, az] of plot.arch || (plot.gate ? [plot.gate] : [])) {
      if (Math.max(Math.abs(ax - tx), Math.abs(az - tz)) <= 1) return true;
    }
  }
  return false;
}
export function groundBlocked(g, x, z) {
  // A gate mouth stays open beside a stair. Only scan the plots for this
  // exception when a stair would actually block the step.
  const net = deckNetwork(g);
  for (const ramp of net.ramps.values()) if (castleBlocks(g.map, ramp, x, z)) return !besideGate(g, x, z);
  return rampartGroundBlocked(g, x, z) && !besideGate(g, x, z);
}
// Tiles whose centres sit inside a standing stair. Used to keep flow fields
// off the solid. Empty when the wall (and therefore the stair) is gone.
export function rampBlockTiles(g) {
  const keys = [];
  const N = g.map.size;
  const consider = (x, z) => {
    if (x < 0 || z < 0 || x >= N || z >= N) return;
    if (groundBlocked(g, x + 0.5, z + 0.5)) keys.push(z * N + x);
  };
  for (const ramp of deckNetwork(g).ramps.values()) {
    const steps = Math.max(Math.abs(ramp.dx), Math.abs(ramp.dz), 1);
    const ux = Math.sign(ramp.dx), uz = Math.sign(ramp.dz);
    for (let s = 0; s <= steps; s++) consider(ramp.x + ux * s, ramp.z + uz * s);
  }
  const layer = rampartLayer(g);
  if (layer) for (const ramp of layer.ramps) {
    const x1 = ramp.r1K % N, z1 = (ramp.r1K / N) | 0;
    const x2 = ramp.r2K % N, z2 = (ramp.r2K / N) | 0;
    consider(x1, z1); consider(x2, z2);
  }
  return keys;
}
export function appendMillGates(plots,individual=false){
 function ward(name,tiles,gate,arch,slots){
 const [x,z]=gate;plots.push({id:1+Math.max(...plots.map(p=>p.id)),kind:'wall',role:'rampart',name,x,z,size:1,cx:x+.5,cz:z+.5,anchor:gate,tiles,gate,arch,wallWalk:slots,tier:0,paid:0,branch:null});}
 ward('Haul Road Tollgate',[146,147,148,149].map(z=>[122,z]),[122,147],[[122,147],[122,148]],[[122,146,0,1],[122,149,1,0]]);
 ward('Sled Notch Gate',[132,133,134].map(x=>[x,161]),[133,161],[[133,161]],[[132,161,0,-1],[134,161,-1,0]]);
 if(individual){
  splitWardSections(plots,2);
 }
 return plots;
}
const DIRECTIONS = [[1, 0], [0, 1], [-1, 0], [0, -1]];
const networks = new WeakMap();

export const deckPlot = plot => plot?.kind === 'wall' && plot.role !== 'outer'
  && (plot.wardTiles?.length || plot.wallWalk?.length);

function deckNetwork(g) {
  const previous = networks.get(g);
  if (previous && previous.stamp === g._occStamp) return previous;
  const tiles = new Map(), authored = new Map();
  if (!g?.buildings || !g?.plots || !g?.map) {
    const empty = { tiles, ramps: new Map(), stamp: g?._occStamp };
    if (g) networks.set(g, empty);
    return empty;
  }
  const walls = new Map(g.buildings.filter(building => building.kind === 'wall' && building.alive)
    .map(building => [building.id, building]));
  const gateDecks = new Map();
  for (const building of walls.values()) {
    if (building.gate) gateDecks.set(g.map.idx(building.x, building.z), building);
  }
  for (const plot of g.plots) {
    if (!deckPlot(plot)) continue;
    for (const [x, z, dx, dz] of plot.wallWalk || []) authored.set(g.map.idx(x, z), [dx, dz]);
    for (const [x, z] of plot.tiles || []) {
      const key = g.map.idx(x, z);
      // Raising the shutter clears the lane at ground level. The gatehouse
      // still carries the deck until the structure itself is destroyed.
      const building = walls.get(g.occ[key]) || gateDecks.get(key);
      if (building?.plotId !== plot.id) continue;
      const height = deckHeight(g.map, plot, x, z);
      tiles.set(key, { id: building.id, x, z, height, top: g.map.groundY(x + .5, z + .5) + height,
        seat: plot.ownerSeat ?? 0, expansion: plot.expansionSite });
    }
  }
  const ramps = new Map();
  for (const [key, [dx, dz]] of authored) {
    const tile = tiles.get(key);
    if (!tile) continue;
    const { x, z } = tile;
    // Interior cells of a straight deck with the same access direction do
    // not each need a ramp. Both ends and isolated sections remain usable.
    const sameDirection = (x, z) => {
      const next = g.map.idx(x, z), heading = authored.get(next), neighbor = tiles.get(next);
      return heading?.[0] === dx && heading?.[1] === dz && neighbor?.seat === tile.seat
        && neighbor.expansion === tile.expansion && Math.abs(neighbor.top - tile.top) <= 1;
    };
    if (sameDirection(x + dz, z + dx) && sameDirection(x - dz, z - dx)) continue;
    // Open ground only. _safeTile also rejects the stair's own solid, and asking
    // it while the network is being built would recurse.
    const clear = step => g._openTile(x + .5 + dx * step, z + .5 + dz * step);
    if (!clear(1)) continue;
    // One tile, the same step wallWalk names. A longer run put the stair
    // solid on the courtyard passage the ladder is supposed to leave open.
    ramps.set(key, { ...tile, dx, dz });
  }
  const network = { tiles, ramps, stamp: g._occStamp };
  networks.set(g, network);
  return network;
}

export function wallRamp(g, x, z) {
  return deckNetwork(g).ramps.get(g.map.idx(x, z)) || null;
}

function deckRoutes(g, start) {
  const net = deckNetwork(g), key = g.map.idx(start.x, start.z);
  const queue = [start], previous = new Map([[key, null]]);
  for (const tile of queue) {
    for (const [dx, dz] of DIRECTIONS) {
      if (!g.map.inBounds(tile.x + dx, tile.z + dz)) continue;
      const next = g.map.idx(tile.x + dx, tile.z + dz), target = net.tiles.get(next);
      if (!target || previous.has(next) || target.seat !== start.seat || target.expansion !== start.expansion
        || Math.abs(target.top - tile.top) > 1) continue;
      previous.set(next, tile);
      queue.push(target);
    }
  }
  return { queue, path(target) {
    let from = previous.get(g.map.idx(target.x, target.z));
    if (!from) return from === null ? [] : null;
    const path = [target];
    while (from !== start) {
      path.push(from);
      from = previous.get(g.map.idx(from.x, from.z));
    }
    return path.reverse();
  } };
}

function accessPoint(ramp) {
  return [ramp.x + .5 + ramp.dx, ramp.z + .5 + ramp.dz];
}

function safeRamps(g, u) {
  return [...deckNetwork(g).ramps.values()].filter(ramp => ramp.seat === (u.ownerSeat ?? 0)
    && g._safeTile(...accessPoint(ramp))).sort((a, b) => {
    const dist = ramp => Math.hypot(ramp.x + .5 + ramp.dx - u.x, ramp.z + .5 + ramp.dz - u.z);
    return dist(a) - dist(b) || a.id - b.id;
  });
}

function reserved(g, u, target) {
  return g.units.some(other => other !== u && !other.dead && other.deck
    && (other.deck.path?.at(-1)?.id ?? other.deck.id) === target.id);
}

export function station(g, u, forward = null) {
  if (!g.hqFor(u.ownerSeat) || u.hero || u.def.air || u.def.range < 4 || g.stanceFor(u.ownerSeat) !== 'defend' || u.deck) return;
  if (forward && forward.expansionSite == null) return;
  const full = new Set();
  for (const ramp of safeRamps(g, u)) {
    if (full.has(ramp.id) || ramp.expansion !== forward?.expansionSite
      || g._fieldReach(u, ...accessPoint(ramp)) < 0) continue;
    const routes = deckRoutes(g, ramp);
    const post = routes.queue.find(tile => !reserved(g, u, tile));
    if (!post) {
      for (const tile of routes.queue) full.add(tile.id);
      continue;
    }
    u.deck = { ...ramp, climb: 0, mode: 'station', path: routes.path(post) };
    return;
  }
}

export function orderDeck(g, u, x, z) {
  if (u.def.air) return false;
  const net = deckNetwork(g);
  const target = net.tiles.get(g.map.idx(Math.floor(x), Math.floor(z)));
  if (!target || target.seat !== (u.ownerSeat ?? 0)) {
    if (u.deck) u.deck.mode = 'leave';
    return false;
  }
  const plan = (start, alreadyAboard) => {
    const routes = deckRoutes(g, start), path = routes.path(target);
    if (!path) return false;
    // A group click fans out along the same connected crest.
    const post = reserved(g, u, target) ? deckRoutes(g, target).queue.find(tile => !reserved(g, u, tile)) : target;
    if (!post) return false;
    u.deck = { ...(alreadyAboard ? u.deck : start), climb: alreadyAboard ? 1 : 0,
      mode: 'manual', path: routes.path(post) };
    return true;
  };
  const aboard = u.deck?.climb === 1 && net.tiles.get(g.map.idx(u.deck.x, u.deck.z));
  if (aboard) {
    if (plan(aboard, true)) return true;
    u.deck.mode = 'leave';
    return false;
  }
  for (const ramp of safeRamps(g, u)) {
    if (g._fieldReach(u, ...accessPoint(ramp)) >= 0 && plan(ramp, false)) return true;
  }
  return false;
}

// A kit rampart deck (wall-manning.js): one tile, boarded straight from the
// open tile beside it. It is not part of the authored wall-walk network.
function tickKitDeck(g, u, dt) {
  const d = u.deck;
  const ax = d.x + .5 + d.dx, az = d.z + .5 + d.dz, live = g.occ[g.map.idx(d.x, d.z)] === d.id;
  if (!live || !g._openTile(ax, az)) {
    if (d.climb) [u.x, u.z] = g._reseat(ax, az) || [ax, az];
    delete u.deck;
    return false;
  }
  // An explicit order outranks Defend: climb down, then let the hold point run.
  const want = !u.holdOrder && !d.leave && (g.stanceFor?.(u.ownerSeat) ?? g.stance) === 'defend';
  if (!d.climb && !want) { delete u.deck; return false; }
  if (!d.climb) {
    const dx = ax - u.x, dz = az - u.z, n = Math.hypot(dx, dz);
    if (n > .16) {
      u.moving = g._moveActor(u, dx / n, dz / n, u.def.speed * .85, Math.min(dt, n / (u.def.speed * .85)), ax, az);
      u.facing = Math.atan2(dx, dz);
      return true;
    }
  }
  d.climb = Math.min(1, Math.max(0, d.climb + (want ? 1 : -1) * dt / .9));
  u.x = ax - d.dx * d.climb;
  u.z = az - d.dz * d.climb;
  const deckTop = g.map.groundY(d.x + .5, d.z + .5) + (d.height || DECK_HEIGHT);
  d.surface = rampSurfaceLift(g.map, { x: d.x, z: d.z, dx: d.dx, dz: d.dz, top: deckTop }, u.x, u.z);
  u.moving = d.climb > 0 && d.climb < 1;
  if (!d.climb) delete u.deck;
  return true;
}

export function tickDeck(g, u, dt) {
  const d = u.deck;
  if (!d) return false;
  if (d.kit) return tickKitDeck(g, u, dt);
  const net = deckNetwork(g), key = g.map.idx(d.x, d.z), current = net.tiles.get(key);
  if (current?.id !== d.id) {
    if (d.climb) [u.x, u.z] = g._reseat(u.x, u.z) || [u.x, u.z];
    delete u.deck;
    return false;
  }
  if (!d.mode) {
    d.mode = 'station';
    if (d.climb === 1) d.height = current.top - g.map.groundY(u.x, u.z);
  }
  // Wall manning can call a unit down (d.leave) to cover another stretch.
  const want = !d.leave && (d.mode === 'manual' ? u.holdOrder
    : !u.holdOrder && (g.stanceFor?.(u.ownerSeat) ?? g.stance) === 'defend');
  const leaving = !want || d.mode === 'leave';
  if (d.climb === 1 && leaving && d.mode !== 'exit') {
    const ramps = safeRamps(g, u), routes = deckRoutes(g, current);
    const exit = ramps.find(ramp => routes.path(ramp));
    if (!exit) {
      u.moving = false;
      return true;
    }
    d.path = routes.path(exit);
    d.mode = 'exit';
  }
  const next = d.path?.[0];
  if (next && d.climb === 1) {
    const tile = net.tiles.get(g.map.idx(next.x, next.z));
    if (tile?.id !== next.id) {
      u.x = d.x + .5;
      u.z = d.z + .5;
      d.height = current.height;
      d.path = [];
      if (leaving) d.mode = 'leave';
      return true;
    }
    const dx = next.x + .5 - u.x, dz = next.z + .5 - u.z;
    const length = Math.hypot(dx, dz), step = u.def.speed * dt;
    const fraction = length > step ? step / length : 1;
    const oldTop = g.map.groundY(u.x, u.z) + d.height;
    u.x += dx * fraction;
    u.z += dz * fraction;
    u.facing = Math.atan2(dx, dz);
    u.moving = true;
    d.height = oldTop + (tile.top - oldTop) * fraction - g.map.groundY(u.x, u.z);
    if (fraction === 1) {
      Object.assign(d, tile, { path: d.path.slice(1) });
    }
    return true;
  }
  if (d.climb === 1 && !leaving && d.mode !== 'exit') {
    u.moving = false;
    return true;
  }
  const ramp = net.ramps.get(key) || (Number.isFinite(d.dx) && Number.isFinite(d.dz) ? d : null);
  if (!ramp || !g._safeTile(...accessPoint(ramp))) {
    if (d.climb === 1) { d.mode = 'leave'; return true; }
    if (d.climb) [u.x, u.z] = g._reseat(u.x, u.z) || [u.x, u.z];
    delete u.deck;
    return false;
  }
  if (!d.climb && leaving) { delete u.deck; return false; }
  const [ax, az] = accessPoint(ramp);
  if (!d.climb) {
    const dx = ax - u.x, dz = az - u.z, length = Math.hypot(dx, dz);
    if (length > .16) {
      u.moving = g._moveActor(u, dx / length, dz / length, u.def.speed * .85,
        Math.min(dt, length / (u.def.speed * .85)), ax, az);
      u.facing = Math.atan2(dx, dz);
      return true;
    }
  }
  const descending = leaving || d.mode === 'exit';
  d.climb = Math.min(1, Math.max(0, d.climb + (descending ? -1 : 1) * dt / .9));
  u.x = ax - ramp.dx * d.climb;
  u.z = az - ramp.dz * d.climb;
  d.surface = rampSurfaceLift(g.map, { x: ramp.x, z: ramp.z, dx: ramp.dx, dz: ramp.dz, top: current.top }, u.x, u.z);
  if (d.climb >= 1) d.height = current.height;
  u.moving = d.climb > 0 && d.climb < 1;
  if (!d.climb) delete u.deck;
  return true;
}

export function splitWardSections(plots,count){
  const wards=plots.splice(-count);
  let id=Math.max(...plots.map(p=>p.id))+1;
  for(const p of wards){
   const groups=[p.arch,...p.wallWalk.map(([x,z])=>[[x,z]])];
   for(const [i,tiles] of groups.entries()){
    const [x,z]=tiles[0];plots.push({...p,id:id++,tiles,x,z,cx:x+.5,cz:z+.5,anchor:[x,z],wardGate:p.gate,wardTiles:p.tiles,gate:i?null:p.gate,arch:i?[]:p.arch,wallWalk:i?[p.wallWalk[i-1]]:[],ruinSection:true,name:p.name+(i?' · '+(groups.length===3?(i===1?'left':'right'):'section '+i)+' curtain':'')});
   }
  }
 return plots;
}
