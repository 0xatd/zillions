import { levelKit } from './wall-kit.js';
import { placement, protectCastleEconomy } from './castle-protected-economy.js';
import { combinedArmsFor } from './combined-arms.js';
import {caissonPlots} from './castle-pearl-bell.js';
import {saddlePlots} from './castle-empty-saddle.js';
import {descentPlots} from './castle-ninth-descent.js';
import {giantPlots} from './castle-painted-giant.js';
import {violetPlots} from './castle-violet-stair.js';
import {bellPlots} from './castle-bellwether.js';
import {rotaryPlots} from './castle-rotary-yard.js';
import {fitGateFlanks} from './castle-protected-towers.js';
import {faceWorks} from './castle-unfinished-face.js';
import {wingWorks} from './castle-letterwing.js';
import {hearthWorks} from './castle-harts-table.js';
import {jarWorks} from './castle-rain-jar.js';
import {kilnWorks} from './castle-red-kilns.js';
import {dialWorks} from './castle-night-dial.js';
import {gripWorks} from './castle-last-grip.js';
import {assemblySections} from './castle-last-assembly.js';
import {wickPlots} from './castle-wick-oak.js';
import {prismPlots} from './castle-prism-shelf.js';
import {heronPlots} from './castle-heron-ferry.js';
import {lungPlots} from './castle-blue-lung.js';
import {whalePlots} from './castle-lantern-whale.js';
import {loomPlots} from './castle-mourning-loom.js';
import {siphonPlots} from './castle-siphon-crown.js';
import {starlingPlots} from './castle-starling-fold.js';
import {emberPlots} from './castle-ember-vault.js';
import {keelSections} from './castle-hollow-keel.js';
import {stormglassPlots} from './castle-stormglass.js';
import {ledgerPlots} from './castle-white-ledger.js';
import {orchardPlots} from './castle-amber-orchard.js';
import {stormSections} from './castle-stormharp.js';
import {cutSections} from './castle-counterweight-cut.js';
import {appendQuietLineGates} from './castle-north-ravine.js';
import {appendMillGates} from './castle-wall-walk.js';
// The pre-designed city.
//
// Every level raises a city with a PLAN: a silhouette, a number of gates, a
// street pattern and a way of laying out its districts. A ringed bastion is not
// a square fort is not a star fort — the wall you defend, the ground you have
// to build on, and the number of ways in all change with the plan, so no two
// campaign levels feel like the same base with a different colour.
//
// The plan names a LANDFORM (src/site-plan.js) that the terrain raises under
// every site: a hilltop plateau, a fen island, a ridge spur, a valley head.
// The rampart is traced along that landform's rim, so the wall follows the
// land: where the rim is cliff or bog the land is the wall (free and
// indestructible), wall plots are raised only across the open rim, and the
// gates sit where the ramps climb onto the plateau. Inside, the districts
// cluster the way a real town does — houses huddled round the keep, fields
// grouped on the open flats, towers at the gates and over the cliffs —
// instead of concentric rows. The one ring left is the desert outpost, a
// deliberate last-stand set piece on open badlands.
//
// What every plan guarantees, because the game depends on it:
//   - a Keep at the centre, on levelled ground
//   - a boundary with NO holes: every tile of it is wall, crag, water or wood
//   - at least two entrances, each a ward — flanking towers and its own
//     muster camp, so the troops that hold a gate and the troops that push out
//     of it start at the gate
//   - all three camp kinds somewhere in the city
//   - enough plots for a full build-out
//
// Deterministic from the map, the site and the level alone, so every peer in a
// lockstep match generates the identical city.
import { TILE, CITY_WALL_R, levelById } from './config.js';
import { appendNorthBaySalvage } from './castle-coastal-ruins.js';
import { castleStudyPlots } from './castle-study-plots.js';
import { makeRNG } from './utils.js';
import { composeFortress } from './fortress-plan.js';
import { colonyRoads } from './colony-roads.js';
import { SITE_FORMS, LEDGE, rimForm, rimRadius, rimOpen, cityFacing as siteFacing } from './site-plan.js';
import { spillwayWalls } from './spillway.js';

const TAU = Math.PI * 2;
// Ward camps are handed out cheapest-first, so a two-gate city can still afford
// to man both entrances early.
const CAMP_KINDS = ['camp_ranger', 'camp_militia', 'camp_sniper'];
// The old ceiling on how much wall the land could close for free. Kept only as
// history: on a pad the land closes nothing, and the Labyrinth — the one map
// still allowed to lean on its mountain — is authored by hand instead.

// A square silhouette, clamped so the corners cannot run away to infinity.
// A square with its corners cut at 45 degrees: the chamfer line is |x|+|z| = c*R.
const chamferSquare = (t, R, c) => R / Math.max(Math.abs(Math.cos(t)), Math.abs(Math.sin(t)), (Math.abs(Math.cos(t)) + Math.abs(Math.sin(t))) / c);
const square = (t, R) => Math.min(R * 1.33, R / Math.max(Math.abs(Math.cos(t)), Math.abs(Math.sin(t))));

// ---------------------------------------------------------------------------
// City plans
// ---------------------------------------------------------------------------
// `radius(t, R)` is the rampart silhouette in the city's own frame, where t=0
// points at the enemy. `gates` are angles in that same frame, so a plan always
// turns its face toward the hives. `inner` adds a second, concentric ward
// around the Keep — the last chokepoint, the way Krak des Chevaliers and a
// Japanese honmaru put another wall between the enemy and the lord.
export const CITY_PLANS = {
  // Four gates, one ring. The readable one — open on every side, defended
  // everywhere or nowhere. The teaching base.
  bastion: {
    key: 'bastion',
    label: 'ringed bastion',
    blurb: 'A compact defensive ring shaped by the surrounding terrain. Hold the approaches, then push out.',
    scale: 1.0,
    gates: [0, Math.PI / 2, Math.PI, -Math.PI / 2],
    radius: (t, R) => R,
    layout: layoutBastion,
  },
  // A square fort with bastion corners and a solid back wall: three ways in,
  // gridded streets, and an inner bailey around the Keep.
  fort: {
    key: 'fort',
    label: 'square fort',
    blurb: 'Bastioned corners, gridded streets and an inner bailey. Three ways in.',
    scale: 0.95,
    gates: [0, Math.PI / 2, -Math.PI / 2],
    radius: square,
    layout: layoutFort,
  },
  // Five spurs, each carrying a tower, gates sunk into the valleys between
  // them: anything at a gate is in crossfire from two spurs at once.
  star: {
    key: 'star',
    label: 'star fort',
    blurb: 'Five towered spurs. Every gate sits in a crossfire — the farms sit outside it.',
    scale: 0.98,
    gates: [Math.PI * 0.2, Math.PI, -Math.PI * 0.2],
    radius: (t, R) => R * (1 + 0.17 * Math.cos(5 * t)),
    layout: layoutStar,
  },
  // A D-fort: a broad arc thrown forward at the enemy and a straight back wall
  // closing it off. One heavy front gate, one postern, one street between them.
  crescent: {
    key: 'crescent',
    label: 'crescent hold',
    blurb: 'A broad front arc and a straight back wall. One heavy gate, one postern.',
    scale: 1.06,
    gates: [0, Math.PI],
    radius: (t, R) => {
      const c = Math.cos(t);
      const arc = R * 1.12;
      // Behind the city the wall runs dead straight, at a fixed depth.
      return c < -0.25 ? Math.min(arc, (R * 0.62) / -c) : arc;
    },
    layout: layoutCrescent,
  },
  // A tight body with a long walled throat jutting at the enemy, and an inner
  // ward behind it. Everything that wants in walks the throat.
  keyhole: {
    key: 'keyhole',
    label: 'throat keep',
    blurb: 'A walled throat, a postern, and an inner ward. They come up the corridor or not at all.',
    scale: 0.95,
    gates: [0, Math.PI],
    radius: (t, R) => {
      const a = Math.atan2(Math.sin(t), Math.cos(t));
      return R * (0.74 + 0.68 * Math.exp(-((a / 0.22) ** 2)));
    },
    layout: layoutKeyhole,
  },
  // The desert last stand: an isolated octagonal fort on open badlands, a
  // gate on every quarter, swarms from every side. The only ring left.
  outpost: {
    key: 'outpost',
    label: 'badlands outpost',
    blurb: 'An octagon of wall on open badlands. Four gates, no cliffs, nowhere to fall back. Hold until relieved.',
    scale: 1.05,
    gates: [Math.PI / 8, (5 * Math.PI) / 8, (-3 * Math.PI) / 8, (-7 * Math.PI) / 8],
    radius: (t, R) => R * SITE_FORMS.outpost.base(t),
    layout: layoutOutpost,
  },
  // The survival hold: a square bulkhead hold, its corners cut at 45 degrees,
  // with a gate on every side and an inner ward whose two gates face east and
  // west. Surges from the north and south gates have to cross the yard and
  // come round to a ward gate; every wall section carries a rampart walk,
  // split at the gates, that heroes reach by its own ramps.
  cauldron: {
    key: 'cauldron',
    label: 'bulkhead hold',
    blurb: 'A square plated hold: four gates, a walkable rampart on every wall section, and an inner ward that only opens east and west.',
    scale: 1.18,
    facing: 0,
    gates: [0, Math.PI / 2, Math.PI, -Math.PI / 2],
    radius: (t, R) => chamferSquare(t, R, 1.66),
    inner: { radius: 8.6, gates: [0, Math.PI], shape: (t, r) => chamferSquare(t, r, 1.6) },
    layout: layoutCauldron,
  },
  // The Spillway: an authored hold on a ridge over a river (spillway.js).
  // The walls are drawn, not traced: a cliff parapet, a curved and an
  // angled corner, two walls stepping down the slope, a ward wall with a T
  // at each end and a cross on its spur, and two river crossings.
  spillway: {
    key: 'spillway',
    label: 'ridge and river hold',
    blurb: 'A hold on a cliff-backed ridge: walls step down the slope to a river crossed only at a bridge gate and a causeway gate.',
    scale: 1.0,
    facing: 0,
    gates: [0, Math.PI / 2, Math.PI],
    radius: () => 24,
    authored: spillwayWalls,
    layout: layoutSpillway,
  },
};

const PLAN_ORDER = Object.keys(CITY_PLANS).filter((k) => k !== 'outpost' && k !== 'cauldron' && k !== 'spillway');

function pickPlan(map, opts) {
  const named = opts.plan || (map.theme && map.theme.city);
  if (CITY_PLANS[named]) return CITY_PLANS[named];
  // No level to ask (a skirmish map, a test harness): take a stable plan from
  // the seed rather than always falling back to the same one.
  const key = ((map.seed || 0) >>> 0) + (opts.levelId || 0) * 7;
  return CITY_PLANS[PLAN_ORDER[key % PLAN_ORDER.length]];
}

// How far a site's rampart line reaches from its flag (the widest point of
// the wall ring). The claim radius for a town is built on this, so a hero
// standing at any gate counts as standing on the town's ground.
export function rampartReach(map, anchor = null, opts = {}) {
  const plan = pickPlan(map, opts);
  const rim = anchor && anchor.rim && anchor.rim.key === plan.key ? anchor.rim : null;
  const R = rim ? rim.R : CITY_WALL_R * plan.scale;
  const radiusAt = rim ? (t) => rimRadius(rim, t) + 1.0 : (t) => plan.radius(t, R);
  let reach = 0;
  for (let i = 0; i < 64; i++) reach = Math.max(reach, radiusAt((i / 64) * TAU));
  return reach;
}

// Which way is the war? The plan turns its face toward the hives, so the heavy
// gate, the towers and the camps end up on the side that gets hit.
const cityFacing = siteFacing;

const COMPASS = ['East', 'Southeast', 'South', 'Southwest', 'West', 'Northwest', 'North', 'Northeast'];
const compassName = (ang) => COMPASS[Math.round((((ang % TAU) + TAU) % TAU) / (Math.PI / 4)) % 8];
const angDiff = (a, b) => {
  const d = Math.abs(a - b) % TAU;
  return d > Math.PI ? TAU - d : d;
};

export function generatePlots(map, anchor = null, opts = {}) {
  const plots = makeLayoutPlots(map, anchor, opts);
  // A pristine founding must match a restored founding. Three skips a subtree
  // only on strict false; an absent damage flag can leave purchased rubble drawn.
  if (map.referenceStudy) for (const p of plots) p.ruined = !!p.ruined;
  return plots;
}

// Equal distances decide which footprint receives a synchronized plot ID.
// Math.hypot can differ by one rounding step between engines. Scale the two
// finite grid offsets explicitly to preserve the established V8 ordering.
function castlePlotDistance(x, z) {
  const scale = Math.max(Math.abs(x), Math.abs(z));
  if (!scale) return 0;
  const ratio = Math.min(Math.abs(x), Math.abs(z)) / scale;
  return scale * Math.sqrt(1 + ratio * ratio);
}

function makeLayoutPlots(map, anchor, opts) {
  if (map.referenceStudy) {
    const distance = opts.longSiege ? castlePlotDistance : Math.hypot;
    const site = anchor || map.sites[0];
    const plots = castleStudyPlots(map, site, opts.castlePlanVersion, distance);
    const original = opts.protectedEconomy ? new Map(plots.map(plot => [plot.id, placement(plot)])) : null;
    const finish = result => original ? protectCastleEconomy(map, site, result, original, distance) : result;
    if(opts.pearlBell&&site.referenceId==='played-SW')return finish(caissonPlots(map,plots));
    if(opts.emptySaddle&&site.referenceId==='defended-west-cove')return finish(saddlePlots(map,plots));
    if(opts.ninthDescent&&site.referenceId==='P27')return finish(descentPlots(map,plots));
    if(opts.paintedGiant&&site.referenceId==='P23')return finish(giantPlots(map,plots));
    if(opts.violetStair&&site.referenceId==='P21')return finish(violetPlots(map,plots));
    if(opts.bellTrench&&site.referenceId==='P18')return finish(bellPlots(map,plots));
    if(opts.rotaryYard&&site.referenceId==='P15')return finish(rotaryPlots(map,plots));
    if(opts.protectedGateTowers)fitGateFlanks(plots,site.referenceId);
    if(opts.wickOak&&site.referenceId==='played-south-central')return finish(wickPlots(map,plots));
    if(opts.prismShelf&&site.referenceId==='defended-east-shelf')return finish(prismPlots(map,plots));
    if(opts.heronFerry&&site.referenceId==='defended-river-fortress')return finish(heronPlots(map,plots));
    if(opts.blueLung&&site.referenceId==='P25')return finish(lungPlots(map,plots,opts.castlePlanVersion));
    if(opts.lanternWhale && site.referenceId==='P19')return finish(whalePlots(map,plots));
    if(opts.mourningLoom && site.referenceId==='P17')return finish(loomPlots(map,plots));
    if(opts.siphonCrown && site.referenceId==='P14')return finish(siphonPlots(map,plots));
    if(opts.starling && site.referenceId==='P10')return finish(starlingPlots(map,plots));
    if(opts.emberVault && site.referenceId==='P07')return finish(emberPlots(plots));
    if(opts.stormglass && site.referenceId==='P04')return finish(stormglassPlots(plots));
    if(opts.ravineGates && site.referenceId==='P06')return finish(appendQuietLineGates(site,plots,opts.ravineSections));
    if(opts.ledger&&site.referenceId==='P11')return finish(ledgerPlots(plots));
    if(opts.orchard&&site.referenceId==='P08')return finish(orchardPlots(plots));
    if(opts.harpSections && site.referenceId==='P03')return finish(stormSections(plots));
    // Keep authored trade roads open to their original holdings.
    if(opts.rainJar&&site.referenceId==='played-south')return jarWorks(plots);
    if(opts.hartsTable&&site.referenceId==='played-SE')return hearthWorks(plots);
    if(opts.letterwing&&site.referenceId==='P26')return wingWorks(plots);
    if(opts.stoneFace&&site.referenceId==='P22')return faceWorks(plots);
    if(opts.redKilns&&site.referenceId==='P20')return kilnWorks(plots);
    if(opts.nightDial&&site.referenceId==='P16')return dialWorks(plots);
    if(opts.gripWorks && site.referenceId==='P13')return gripWorks(plots,opts.gripBastions);
    if(opts.assemblySections && site.referenceId==='P12')return assemblySections(plots);
    if(opts.keelSections && site.referenceId==='P05')return keelSections(plots);
    if(opts.cutSections && site.referenceId==='P02')return finish(cutSections(plots,!opts.cutNorthThroat));
    if(opts.millGates && site.referenceId==='P09')return finish(appendMillGates(plots,opts.millSections));
    return finish(opts.northBaySalvage ? appendNorthBaySalvage(map,site,plots,opts.northBayLock,opts.baySections) : plots);
  }
  const N = map.size;
  const cx = anchor ? anchor.x : N / 2;
  const cz = anchor ? anchor.z : N / 2;
  const plan = pickPlan(map, opts);
  const rng = makeRNG(map.seed * 7 + 13 + (opts.siteIdx || 0) * 101);
  // The landform the terrain raised under this site, when it raised one for
  // this plan. The rampart line runs one tile out on its rim.
  const rim = anchor && anchor.rim && anchor.rim.key === plan.key ? anchor.rim : null;
  const form = rim ? rimForm(rim) : null;
  const rimOpenAt = (t) => !!rim && rimOpen(rim, t);
  const R = rim ? rim.R : CITY_WALL_R * plan.scale;
  const facing = rim ? rim.facing : (plan.facing ?? cityFacing(map, cx, cz));
  let plots = [];
  const taken = new Set(); // tile keys reserved by already-placed plots

  const radiusAt = rim ? (t) => rimRadius(rim, t) + 1.0 : (t) => plan.radius(t, R);
  const planGates = form ? form.gates : plan.gates;
  const reach = rampartReach(map, anchor, opts);

  // --- Found the city: level the INTERIOR to clean ground. The rampart band
  // itself is left exactly as the land made it — that band is where crag,
  // water and wood get to be the wall. The founders grade the earth too:
  // interior elevation is pulled toward the keep's ground, hard at the plaza
  // and fading toward the wall, so districts sit on terraced ground while the
  // rampart keeps the hill it was raised on.
  const keepElev = map.elev ? map.elev[Math.round(cz) * N + Math.round(cx)] : null;
  // An authored hold is raised on the land as drawn: no levelling.
  for (let z = 0; z < N && !plan.authored; z++) {
    for (let x = 0; x < N; x++) {
      const dx = x + 0.5 - cx, dz = z + 0.5 - cz;
      const d = Math.hypot(dx, dz);
      if (d > reach) continue;
      const edge = radiusAt(Math.atan2(dz, dx) - facing) - 2.2;
      if (d > edge) continue;
      const t = map.tiles[z * N + x];
      if (t !== TILE.GOLDORE && t !== TILE.STONEORE) map.tiles[z * N + x] = TILE.GRASS;
      if (keepElev != null) {
        const w = Math.min(1, Math.max(0, (edge - d) / 6)) * 0.85;
        const i = z * N + x;
        // The keep's motte: the plaza rises above the town on a graded mound,
        // so the seat of the city is visibly the top of it — height is
        // hierarchy, read at a glance from anywhere inside the walls.
        const motte = Math.max(0, 1 - d / 9) * 0.06;
        map.elev[i] = map.elev[i] * (1 - w) + keepElev * w + motte;
      }
    }
  }

  // --- The founders cut their own way in. The plan's two principal gates are
  // always opened through whatever the land put there, so a site can never be
  // sealed in with no way to sortie — everything else is left to the ground.
  const cutApproach = (t) => {
    // Cliff sites already have graded switchbacks. Never bulldoze a second,
    // straight route through their retaining rock when founding the colony.
    if (form?.cliffs && anchor?.switchbacks?.length) return;
    const world = t + facing;
    for (let d = -3; d <= 5; d += 0.5) {
      const r = radiusAt(t) + d;
      for (let s = -0.22; s <= 0.221; s += 0.03) {
        const x = Math.round(cx + Math.cos(world + s) * r);
        const z = Math.round(cz + Math.sin(world + s) * r);
        if (x < 1 || z < 1 || x >= N - 1 || z >= N - 1) continue;
        const k = z * N + x;
        const tile = map.tiles[k];
        if (tile === TILE.WATER) map.tiles[k] = TILE.SAND;       // a causeway
        else if (tile === TILE.MOUNTAIN || tile === TILE.FOREST) map.tiles[k] = TILE.GRASS;
      }
    }
  };
  if (!plan.authored) planGates.slice(0, 2).forEach(cutApproach);

  const reserve = (x, z, size, pad = 1) => {
    for (let dz = -pad; dz < size + pad; dz++) {
      for (let dx = -pad; dx < size + pad; dx++) taken.add((z + dz) * N + (x + dx));
    }
  };
  const markPathTile = (x, z) => {
    x = Math.round(x); z = Math.round(z);
    if (x < 1 || z < 1 || x >= N - 1 || z >= N - 1) return;
    const k = z * N + x;
    if (taken.has(k)) return;
    if (map.tiles[k] === TILE.GRASS || map.tiles[k] === TILE.PATH) map.tiles[k] = TILE.PATH;
    taken.add(k);
  };
  const streets = [];
  const markPathLine = (x0, z0, x1, z1) => {
    streets.push([[x0 + 0.5, z0 + 0.5], [x1 + 0.5, z1 + 0.5]]);
    const steps = Math.max(1, Math.ceil(Math.hypot(x1 - x0, z1 - z0) * 2));
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      markPathTile(x0 + (x1 - x0) * t, z0 + (z1 - z0) * t);
    }
  };
  const free = (x, z, size) => {
    for (let dz = 0; dz < size; dz++) {
      for (let dx = 0; dx < size; dx++) {
        if (!map.isBuildable(x + dx, z + dz)) return false;
        if (taken.has((z + dz) * N + (x + dx))) return false;
      }
    }
    return true;
  };

  // Spiral out from (x,z) to the nearest clear spot for a size×size plot.
  const findSpot = (x, z, size, maxR = 6) => {
    x |= 0; z |= 0;
    for (let r = 0; r <= maxR; r++) {
      for (let dz = -r; dz <= r; dz++) {
        for (let dx = -r; dx <= r; dx++) {
          if (Math.max(Math.abs(dx), Math.abs(dz)) !== r) continue;
          const nx = x + dx, nz = z + dz;
          if (nx < 2 || nz < 2 || nx + size > N - 2 || nz + size > N - 2) continue;
          if (free(nx, nz, size)) return [nx, nz];
        }
      }
    }
    return null;
  };

  let nextId = 1;
  const add = (kind, x, z, size, extra = {}, maxR = 6) => {
    const spot = findSpot(x, z, size, maxR);
    if (!spot) return null;
    const p = {
      id: nextId++, kind, x: spot[0], z: spot[1], size,
      cx: spot[0] + size / 2, cz: spot[1] + size / 2,
      tier: 0, paid: 0, branch: null, ...extra,
    };
    reserve(spot[0], spot[1], size);
    plots.push(p);
    return p;
  };

  // --- The Keep, dead center (tier 0 here; the game constructs it at start) ---
  const hq = add('hq', cx - 2, cz - 2, 4);
  reserve(cx - 4, cz - 4, 8, 0); // keep the plaza clear around it

  const wallIdBase = nextId;
  // --- A ring of rampart. Walk the silhouette one tile at a time so the line
  // stays 4-connected however sharply it turns. On a pad the wall is drawn,
  // not bargained for: every tile of every arc gets its stone. The one
  // exception is the Labyrinth, where the plan still leans on the mountain
  // the map is carved from — there the impassable ground closes the line.
  const naturalWalls = map.terrainKind === 'labyrinth' || (!!form && !form.ring);
  const traceRing = (radiusFn, gateAngles, { role, useTerrain, ox = cx, oz = cz, spin = facing }) => {
    const ringTiles = [];
    const seen = new Set();
    let last = null;
    const put = (x, z, ang) => {
      const k = z * N + x;
      if (seen.has(k)) return;
      seen.add(k);
      ringTiles.push({ x, z, ang });
    };
    const walkTo = (x, z, ang) => {
      if (!last) { put(x, z, ang); last = [x, z]; return; }
      let [lx, lz] = last;
      let guard = 0;
      while ((lx !== x || lz !== z) && guard++ < 4 * N) {
        if (lx !== x) lx += Math.sign(x - lx);
        else lz += Math.sign(z - lz);
        put(lx, lz, ang);
      }
      last = [x, z];
    };
    const steps = 2400;
    for (let s = 0; s < steps; s++) {
      const t = (s / steps) * TAU - Math.PI;
      const world = t + spin;
      const r = radiusFn(t);
      walkTo(Math.round(ox + Math.cos(world) * r), Math.round(oz + Math.sin(world) * r), t);
    }
    if (ringTiles[0]) walkTo(ringTiles[0].x, ringTiles[0].z, ringTiles[0].ang);

    // Preserve secondary war-road crossings as side entrances rather
    // than sealing them behind an arbitrary two-gate template.
    if(role==='outer') {
      gateAngles=[...gateAngles];
      for(const road of map.roadPaths || [])for(const [x,z] of road.pts) {
        if(Math.abs(Math.hypot(x-ox,z-oz)-radiusFn(0))>1)continue;
        const angle=Math.atan2(z-oz,x-ox)-spin;
        if(gateAngles.every(a=>angDiff(a,angle)>.8))gateAngles.push(angle);
      }
    }
    // Each gate angle owns the stretch of ring nearest to it.
    const groups = gateAngles.map(() => []);
    for (const tile of ringTiles) {
      let best = 0, bd = Infinity;
      gateAngles.forEach((g, i) => {
        const d = angDiff(tile.ang, g);
        if (d < bd) { bd = d; best = i; }
      });
      groups[best].push(tile);
    }

    // Outer gates must actually connect the courtyard to open country.
    // The desired compass angle alone can put an arch against a cliff.
    const outerGateOpen = tile => {
      const arch = new Set(ringTiles.filter(q=>Math.hypot(q.x-tile.x,q.z-tile.z)<=1.5).map(q=>q.z*N+q.x));
      const visited=new Set(),queue=[[ox,oz]];
      for(let i=0;i<queue.length;i++) {
        const [x,z]=queue[i],k=z*N+x;
        if(visited.has(k)||!map.inBounds(x,z)||!map.isWalkable(x,z)||(seen.has(k)&&!arch.has(k)))continue;
        visited.add(k);
        if(Math.hypot(x-ox,z-oz)>radiusFn(0)+3)return true;
        for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]])queue.push([x+dx,z+dz]);
      }
      return false;
    };
    const made = [];
    let natural = 0;
    gateAngles.forEach((t, i) => {
      const group = groups[i];
      if (!group.length) return;
      // Where the land is already impassable there is nothing to build. What is
      // left is the gap, and the gap is what a wall is for.
      const open = useTerrain ? group.filter((tile) => map.isWalkable(tile.x, tile.z)) : group;
      natural += group.length - open.length;
      if (!open.length) return;   // this whole side is cliff, lake or deep wood
      // The gate goes on the tile nearest the plan's gate angle — but only if
      // there is enough open wall here to hang a gatehouse on.
      let gateTile = null;
      // A narrow graded ramp is still an entrance. Requiring four wall
      // tiles sealed Black Vale's two-tile postern and invented a third gate.
      const rampTiles = role === 'rampart' && anchor?.switchbacks?.length
        ? open.filter(tile => map.swRoad?.[tile.z * N + tile.x]) : [];
      if (open.length >= 4 || rampTiles.length) {
        let bd = Infinity;
        for (const tile of (rampTiles.length ? rampTiles : open)) {
          if(role==='outer'&&!outerGateOpen(tile))continue;
          const d = angDiff(tile.ang, t);
          if (d < bd) { bd = d; gateTile = tile; }
        }
      }
      const mid = gateTile || open[open.length >> 1];
      const world = mid.ang + spin;
      const p = {
        id: nextId++, kind: 'wall', role,
        name: `${compassName(world)} ${role === 'inner' ? 'Ward' : gateTile ? 'Gate' : 'Wall'}`,
        x: open[0].x, z: open[0].z, size: 1,
        cx: mid.x + 0.5, cz: mid.z + 0.5,
        tiles: open.map((tile) => [tile.x, tile.z]),
        gate: gateTile ? [gateTile.x, gateTile.z] : null,
        anchor: [mid.x, mid.z],
        tier: 0, paid: 0, branch: null,
      };
      for (const [x, z] of p.tiles) taken.add(z * N + x);
      // The gate is an ARCH, not a slot: every wall tile in this plot within
      // arm's reach of the gate tile opens with it. A ring traced along
      // diagonal or stair-stepped ground is two tiles thick exactly where the
      // gate wants to be, and a one-tile door in a two-tile wall is just a
      // wall (QA 2026-08-16: full-built cities sealed their own gates).
      if (gateTile) {
        p.arch = open
          .filter((tile) => Math.hypot(tile.x - gateTile.x, tile.z - gateTile.z) <= 1.5)
          .map((tile) => [tile.x, tile.z]);
      }
      plots.push(p);
      if (gateTile) made.push({ gate: p.gate, ang: world, t: mid.ang, plot: p });
    });
    const owned = new Map(plots.filter(p => p.kind === 'wall' && p.role === role)
      .flatMap(p => p.tiles.map(([x,z]) => [z*N+x, p])));
    const perimeter = ringTiles.map(({x,z}) => {
      const p = owned.get(z*N+x);
      const gate = p?.arch?.some(([gx,gz]) => gx===x && gz===z);
      return {x,z,kind:p ? (gate ? 'gate' : 'wall') : 'terrain',plotId:p?.id ?? null};
    });
    return { gates: made, natural, length: ringTiles.length, perimeter };
  };

  const gateAngles = [...planGates];
  // An authored plan lays its own walls, tile for tile, in the Keep's frame.
  const authoredRing = () => {
    const made = [], innerMade = [], perimeter = [];
    for (const w of plan.authored()) {
      const tiles = w.tiles.map(([x, z]) => [Math.round(cx + x), Math.round(cz + z)]);
      const gate = w.gate ? [Math.round(cx + w.gate[0]), Math.round(cz + w.gate[1])] : null;
      const mid = gate || tiles[tiles.length >> 1];
      const p = {
        id: nextId++, kind: 'wall', role: w.role, name: w.name,
        x: tiles[0][0], z: tiles[0][1], size: 1, cx: mid[0] + 0.5, cz: mid[1] + 0.5,
        tiles, gate, anchor: [mid[0], mid[1]], tier: 0, paid: 0, branch: null,
        ...(w.piece ? { piece: w.piece } : {}), ...(w.crossing ? { crossing: w.crossing } : {}),
      };
      if (gate) p.arch = tiles.filter(([x, z]) => Math.hypot(x - gate[0], z - gate[1]) <= 1.5);
      for (const [x, z] of tiles) taken.add(z * N + x);
      plots.push(p);
      const arch = new Set((p.arch || []).map(([x, z]) => z * N + x));
      for (const [x, z] of tiles) perimeter.push({ x, z, kind: arch.has(z * N + x) ? 'gate' : 'wall', plotId: p.id });
      if (gate) {
        const ang = Math.atan2(gate[1] + 0.5 - cz, gate[0] + 0.5 - cx);
        (w.role === 'inner' ? innerMade : made).push({ gate, ang, t: ang - facing, plot: p });
      }
    }
    return { gates: made, inner: innerMade, natural: 0, length: perimeter.length, perimeter };
  };
  let rampart = plan.authored ? authoredRing() : traceRing(radiusAt, gateAngles, { role: 'rampart', useTerrain: naturalWalls });
  // A plan whose gates the ground closed entirely (only possible in the
  // Labyrinth now) is a city with no way out. The founders cut one more way
  // in — through the rock if they have to — in the widest stretch of wall
  // with no gate on it.
  if (rampart.gates.length < 2) {
    // Put it in the widest stretch of wall with no gate on it.
    const sorted = [...gateAngles].map((t) => Math.atan2(Math.sin(t), Math.cos(t))).sort((a, b) => a - b);
    let bestGap = -1, bestMid = Math.PI / 2;
    for (let i = 0; i < sorted.length; i++) {
      const a0 = sorted[i], a1 = sorted[(i + 1) % sorted.length] + (i + 1 === sorted.length ? TAU : 0);
      if (a1 - a0 > bestGap) { bestGap = a1 - a0; bestMid = (a0 + a1) / 2; }
    }
    gateAngles.push(bestMid);
    cutApproach(bestMid);
    for (const p of plots.filter((pl) => pl.kind === 'wall')) {
      for (const [x, z] of p.tiles) taken.delete(z * N + x);
    }
    plots = plots.filter((pl) => pl.kind !== 'wall');
    nextId = wallIdBase;
    rampart = traceRing(radiusAt, gateAngles, { role: 'rampart', useTerrain: naturalWalls });
  }
  const gates = rampart.gates;
  // Every gate's exit is a road out. A gate that opens onto a pocket of crag
  // or thick wood is a gate to nowhere — the sortie dies in the doorway
  // (QA 2026-08-16: four of a throat keep's seven gates did). Cut a causeway
  // radially outward from each rampart gate until it meets ground the whole
  // map can walk. The ray leaves the ring only at the gate itself — the ring
  // is single-valued in radius around the keep — so it can never open the
  // boundary anywhere else.
  {
    const outside = new Uint8Array(N * N);
    const stack = [];
    for (let i = 0; i < N; i++) {
      for (const [x, z] of [[i, 0], [i, N - 1], [0, i], [N - 1, i]]) {
        if (!outside[z * N + x] && map.isWalkable(x, z)) { outside[z * N + x] = 1; stack.push([x, z]); }
      }
    }
    while (stack.length) {
      const [x, z] = stack.pop();
      for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = x + dx, nz = z + dz;
        if (nx < 0 || nz < 0 || nx >= N || nz >= N || outside[nz * N + nx]) continue;
        if (!map.isWalkable(nx, nz)) continue;
        outside[nz * N + nx] = 1;
        stack.push([nx, nz]);
      }
    }
    for (const g of gates) {
      if ((form?.cliffs && anchor?.switchbacks?.length) || plan.authored) continue;
      const gx = g.gate[0] + 0.5, gz = g.gate[1] + 0.5;
      const len = Math.hypot(gx - cx, gz - cz) || 1;
      const ux = (gx - cx) / len, uz = (gz - cz) / len;
      const px = -uz, pz = ux;
      let linked = false;
      for (let d = 2.5; d <= 26 && !linked; d += 0.5) {
        for (const w of (d < 4 ? [0] : [-1, 0, 1])) {
          const x = Math.round(gx + ux * d + px * w);
          const z = Math.round(gz + uz * d + pz * w);
          if (x < 1 || z < 1 || x >= N - 1 || z >= N - 1) continue;
          if (outside[z * N + x]) { linked = true; break; }
          const t = map.tiles[z * N + x];
          if (t === TILE.WATER) map.tiles[z * N + x] = TILE.SAND;
          else if (t === TILE.MOUNTAIN || t === TILE.FOREST) map.tiles[z * N + x] = TILE.GRASS;
        }
      }
    }
  }

  // --- Local frame helpers: u runs toward the enemy, v runs across. Layouts
  // are written in this frame, so a plan reads the same whichever way the city
  // ends up facing.
  const cosF = Math.cos(facing), sinF = Math.sin(facing);
  const world = (u, v) => [cx + u * cosF - v * sinF, cz + u * sinF + v * cosF];
  const at = (u, v, size = 2) => {
    const [x, z] = world(u, v);
    return [Math.round(x - size / 2), Math.round(z - size / 2)];
  };
  const spot = (r, t, size = 2) => at(Math.cos(t) * r, Math.sin(t) * r, size);
  const road = (u0, v0, u1, v1) => {
    const [x0, z0] = world(u0, v0);
    const [x1, z1] = world(u1, v1);
    markPathLine(x0, z0, x1, z1);
  };
  // A spot just inside a gate and off to one side of it. Measured from the
  // gate tile itself rather than from an angle, so it lands correctly on a
  // square corner, a star valley or the mouth of a throat alike.
  const gateFlank = (g, side, back = 3.0, off = 2.4, size = 2) => {
    const ix = -Math.cos(g.ang), iz = -Math.sin(g.ang);
    return [
      Math.round(g.gate[0] + 0.5 + ix * back - iz * side * off - size / 2),
      Math.round(g.gate[1] + 0.5 + iz * back + ix * side * off - size / 2),
    ];
  };

  // --- The inner ward, for the plans that keep one: a second wall around the
  // Keep with its own gates, so losing the outer line is not losing the city.
  let inner = plan.authored ? { gates: rampart.inner } : null;
  if (inner) {
    for (const g of inner.gates) {
      for (const side of [-1, 1]) add('tower', ...gateFlank(g, side, -2.2, 2.2), 2, { innerGate: true });
    }
  }
  if (plan.inner && !rim) {
    const ir = plan.inner.radius;
    // A plan may turn its ward gates off the outer gates' axis (the Cauldron
    // puts them a half-ring away); the default keeps the classic bent approach.
    const innerGates = plan.inner.gates || [plan.gates[0], plan.gates[0] + Math.PI];
    inner = traceRing(plan.inner.shape ? (t) => plan.inner.shape(t, ir) : () => ir, innerGates,
      { role: 'inner', useTerrain: false });
    // Towers stand OUTSIDE the inner gates, in the yard between the two walls:
    // whatever gets through the outer line has to cross that yard under fire.
    for (const g of inner.gates) {
      for (const side of [-1, 1]) add('tower', ...gateFlank(g, side, -2.2, 2.2), 2, { innerGate: true });
    }
  }

  // --- A wall kit's rampart walk (wall-kit.js): laid out once both rings
  // stand, before streets and districts, so its ramps are never built over.
  const kit = opts.levelId != null ? levelKit(levelById(opts.levelId), opts.mode) : null;
  if (kit?.rampart) hq.rampart = planRampartWalk(map, plots, taken, cx, cz, kit);

  // --- Streets: from every gate to the plaza, before anything is built, so
  // the streets are streets and not the gaps between buildings — and so the
  // city can never grow itself shut (QA 2026-08-16: a full-built city sealed
  // its own plaza; the hero reached 0 of 4 gates). Where there is an inner
  // ward the road bends to the ward's own gate first — the bent approach that
  // Krak des Chevaliers made famous, and a longer walk under the towers. The
  // lines run gate tile to gate tile (not to a radius), so a road cannot stop
  // short and leave the last stretch to the districts to close.
  for (const g of gates) {
    const wardRow = inner?.gates[0]?.gate[1];
    if (plan.authored && inner?.gates.length && g.gate[1] < wardRow) {
      markPathLine(g.gate[0], g.gate[1], cx, cz);
    } else if (inner) {
      let best = null, bd = Infinity;
      for (const ig of inner.gates) {
        const d = angDiff(g.ang, ig.ang);
        if (d < bd) { bd = d; best = ig; }
      }
      if (best) markPathLine(g.gate[0], g.gate[1], best.gate[0], best.gate[1]);
    } else {
      markPathLine(g.gate[0], g.gate[1], cx, cz);
    }
  }
  if (inner) for (const ig of inner.gates) markPathLine(ig.gate[0], ig.gate[1], cx, cz);

  // --- The interior: everything the rampart and the land enclose, read by
  // flood from the keep. Terrain-adapted districts are placed only on it,
  // with a tile of walkable margin all round so no building ever closes a
  // lane against a wall or a cliff foot.
  let interior = null;
  const wallList = [];
  const computeInterior = () => {
    interior = new Uint8Array(N * N);
    const wallK = new Set();
    for (const p of plots) if (p.kind === 'wall') for (const [x, z] of p.tiles) { wallK.add(z * N + x); wallList.push([x, z]); }
    const sx = Math.round(cx), sz = Math.round(cz);
    const stack = [[sx, sz]];
    interior[sz * N + sx] = 1;
    while (stack.length) {
      const [x, z] = stack.pop();
      for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = x + dx, nz = z + dz;
        if (nx < 1 || nz < 1 || nx >= N - 1 || nz >= N - 1) continue;
        const k = nz * N + nx;
        if (interior[k] || wallK.has(k) || !map.isWalkable(nx, nz)) continue;
        if (Math.hypot(nx + 0.5 - cx, nz + 0.5 - cz) > reach + 4) continue;
        interior[k] = 1;
        stack.push([nx, nz]);
      }
    }
  };
  const insideSpot = (x, z, size) => {
    for (let dz = -1; dz <= size; dz++) {
      for (let dx = -1; dx <= size; dx++) if (!interior[(z + dz) * N + (x + dx)]) return false;
    }
    return free(x, z, size);
  };
  const addInside = (kind, x, z, size = 2, extra = {}, maxR = 12) => {
    if (!rim) return add(kind, x, z, size, extra, Math.min(maxR, 10));
    if (!interior) computeInterior();
    x |= 0; z |= 0;
    for (let r = 0; r <= maxR; r++) {
      for (let dz = -r; dz <= r; dz++) {
        for (let dx = -r; dx <= r; dx++) {
          if (Math.max(Math.abs(dx), Math.abs(dz)) !== r) continue;
          if (insideSpot(x + dx, z + dz, size)) return add(kind, x + dx, z + dz, size, extra, 0);
        }
      }
    }
    return null;
  };

  // Pick the best interior spot for a district kind and build a plot there.
  // Scores are deterministic (a positional hash stands in for "the founders'
  // whim"), so every peer lays out the same town.
  const jit = (x, z) => {
    let h = Math.imul(x * 73856093 ^ z * 19349663 ^ (opts.siteIdx || 0) * 83492791, 0x27d4eb2d);
    h ^= h >>> 15;
    return ((h >>> 0) % 1000) / 1000;
  };
  const nearestOf = (kinds, x, z) => {
    let best = 99;
    for (const p of plots) if (kinds.includes(p.kind)) best = Math.min(best, Math.hypot(p.cx - x, p.cz - z));
    return best;
  };
  const wallDist = (x, z) => {
    let best = 99;
    for (const [wx, wz] of wallList) best = Math.min(best, Math.hypot(wx + 0.5 - x, wz + 0.5 - z));
    return best;
  };
  const SCORE = {
    // Houses huddle on the keep's sheltered side (away from the hives), in a
    // knot rather than a ring.
    house: (x, z, d) => {
      const back = -((x - cx) * cosF + (z - cz) * sinF) / Math.max(1, d);
      return -d * 0.8 + back * 3 - Math.abs(nearestOf(['house', 'hq'], x, z) - 3.2) * 0.9 + jit(x, z) * 1.2;
    },
    farm: (x, z, d) => {
      const nf = nearestOf(['farm'], x, z);
      return d * 0.3 + (nf < 4.5 ? 4 : 0) - Math.min(nf, 12) * 0.2 - (nearestOf(['house'], x, z) < 3.5 ? 3 : 0)
        + jit(x, z) * 1.5;
    },
    mill: (x, z) => -Math.abs(nearestOf(['farm'], x, z) - 3) * 2 - (nearestOf(['mill'], x, z) < 7 ? 20 : 0) + jit(x, z),
    tower: (x, z) => -Math.abs(wallDist(x, z) - 3.2) * 1.5 + Math.min(nearestOf(['tower'], x, z), 9) * 0.8 + jit(x, z) * 0.5,
  };
  function fillDistrict(kind, n) {
    if (!interior) computeInterior();
    const score = SCORE[kind];
    const ext = Math.ceil(reach + 3);
    let made = 0;
    for (let k = 0; k < n; k++) {
      let best = null, bs = -Infinity;
      for (let z = Math.round(cz) - ext; z <= Math.round(cz) + ext; z++) {
        for (let x = Math.round(cx) - ext; x <= Math.round(cx) + ext; x++) {
          if (x < 2 || z < 2 || x > N - 4 || z > N - 4 || !insideSpot(x, z, 2)) continue;
          const px = x + 1, pz = z + 1;
          const d = Math.hypot(px - cx, pz - cz);
          if (d < 4.5) continue;
          const sc = score(px, pz, d);
          if (sc > bs) { bs = sc; best = [x, z]; }
        }
      }
      if (!best || !add(kind, best[0], best[1], 2, {}, 0)) break;
      made++;
    }
    return made;
  }

  const campPlots = [];
  const addCamp = (kind, x, z, maxR = 6) => {
    const camp = rim ? addInside(kind, x, z, 2, {}, maxR + 4) : add(kind, x, z, 2, {}, maxR);
    if (camp) campPlots.push(camp);
    return camp;
  };

  // Gate defenders are placed against their own entrance, not by the generic
  // spiral search (which could drift a tower six tiles into another district).
  // Keep the aperture and approach road reserved; a tower may abut a wall,
  // but its entire footprint must remain on the interior's buildable ground.
  const addGateTower = (g, side) => {
    if (!interior) computeInterior();
    const gx = g.gate[0] + .5, gz = g.gate[1] + .5;
    const ix = -Math.cos(g.ang), iz = -Math.sin(g.ang);
    const candidates = [];
    for (let z = Math.floor(gz) - 6; z <= gz + 5; z++) {
      for (let x = Math.floor(gx) - 6; x <= gx + 5; x++) {
        const dx = x + 1 - gx, dz = z + 1 - gz;
        const back = dx * ix + dz * iz;
        const flank = (-dx * iz + dz * ix) * side;
        const distance = Math.hypot(dx, dz);
        if (back < .5 || flank < 1.8 || distance > 5.5 || !free(x, z, 2)) continue;
        if (![0, 1].every(oz => [0, 1].every(ox => interior[(z + oz) * N + x + ox]))) continue;
        candidates.push({ x, z, score: distance + Math.abs(back - 1.5) * .35 });
      }
    }
    candidates.sort((a, b) => a.score - b.score || a.z - b.z || a.x - b.x);
    const chosen = candidates[0];
    const defense = { gateId: g.plot.id, side };
    if (chosen) return add('tower', chosen.x, chosen.z, 2, { gateDefenses: [defense] }, 0);
    // Adjacent wetland gates can share the bastion between them. Keep that
    // explicit instead of inventing a distant defender or blocking the road.
    const shared = plots.filter(p => p.kind === 'tower' && p.gateDefenses?.length)
      .filter(p => {
        const dx = p.cx - gx, dz = p.cz - gz;
        return Math.hypot(dx, dz) <= 6 && (-dx * iz + dz * ix) * side >= 1.8;
      }).sort((a, b) => Math.hypot(a.cx-gx,a.cz-gz)-Math.hypot(b.cx-gx,b.cz-gz))[0];
    if (shared) { shared.gateDefenses.push(defense); return shared; }
    return (rim ? addInside : add)('tower', ...gateFlank(g, side), 2, { gateDefenses: [defense] }, 6);
  };

  // --- Every entrance is a WARD. Towers flanking the gate, and a muster camp
  // inside it: the squads that hold this gate and the squads that push out of
  // it start here, not on the other side of town. Mycenae's gate bastion, a
  // hillfort's guarded passage, a bailey's barracks — same idea, same reason.
  // Reserve every gate's defenders before a neighbouring ward's camp can
  // consume the tight space between two adjacent entrances.
  for (const g of gates) for (const side of [-1, 1]) addGateTower(g, side);
  gates.forEach((g, i) => {
    const camp = addCamp(CAMP_KINDS[i % CAMP_KINDS.length], ...gateFlank(g, i % 2 ? 1 : -1, 6.5, 4.2));
    if (camp) { g.camp = camp; g.plot.ward = camp.kind; }
  });

  const C = {
    map, N, cx, cz, R, plan, facing, rng, gates, radiusAt,
    add, at, spot, road, gateFlank, addCamp, inner, addInside,
  };
  if (rim) {
    if (!interior) computeInterior();
    layoutLandform(C);
  } else plan.layout(C);

  // Major progression lives in-world. Place support after the plan districts
  // so each workshop lands beside structures it can actually maintain.
  addInside('hero_forge', ...spot(5.0, -Math.PI / 2), 2, {}, 10);
  if (rim) {
    // Houses first, huddled round the keep: they are what the walls are for.
    fillDistrict('house', 6);
  }
  const supportAnchors = plots.filter((p) => p.kind === 'house' || p.kind === 'farm');
  const placeWorkshop = (anchor, fallbackAngle) => {
    if (anchor) {
      for (const [dx, dz] of [[3, 0], [-3, 0], [0, 3], [0, -3]]) {
        const workshop = rim ? addInside('workshop', anchor.x + dx, anchor.z + dz, 2, {}, 2)
          : add('workshop', anchor.x + dx, anchor.z + dz, 2, {}, 3);
        if (workshop) return workshop;
      }
    }
    return addInside('workshop', ...spot(7.0, fallbackAngle), 2, {}, 10);
  };
  placeWorkshop(supportAnchors[0], Math.PI);
  placeWorkshop(supportAnchors.at(-1), 0);

  // --- Whatever camp kinds the entrances did not cover get a home behind the
  // Keep, so the player always has all three doctrines available.
  CAMP_KINDS.forEach((kind, i) => {
    if (campPlots.some((c) => c.kind === kind)) return;
    if (rim) {
      const camp = addInside(kind, ...spot(8.5, Math.PI + (i - 1) * 0.8), 2, {}, 14);
      if (camp) { campPlots.push(camp); return; }
    }
    for (const [r, t] of [[9.4, Math.PI + (i - 1) * 0.55], [11.5, Math.PI + (i - 1) * 0.9],
      [8.0, Math.PI / 2 + i], [12.5, -Math.PI / 2 - i * 0.6]]) {
      if (addCamp(kind, ...spot(r, t))) return;
    }
    addCamp(kind, ...spot(10.5, Math.PI), 10);
  });

  // --- Gold mines on real ore veins (the risky money), with a guard tower ---
  const clusters = oreClusters(map, cx, cz);
  for (const cl of clusters.slice(0, 3)) {
    const mine = add('mine', cl.x - 1, cl.z - 1, 2);
    if (mine) add('tower', mine.x + 3, mine.z, 2);
  }

  // --- Outer works: KEEPS ON THE WAR ROADS. Not a fence wherever the crags
  // happened to pinch — a small geometric fort on the road to the hive, at the
  // anchors the terrain stamped: a round palisade with a gate facing the city
  // and a gate facing the hive (the road runs through it), and a tower behind
  // the city gate. Bought in two arcs, so it is paid for the same way a city
  // wall is: gate first, ring second. The wild-choke picker survives only as
  // a fallback for maps that shipped no road anchors at all.
  const outerPerimeters = [];
  const keepAnchors = plan.authored ? [] : pickOutpostKeeps(map, cx, cz, reach);
  for (const a of keepAnchors) {
    const KR = 6.4;
    const ox = Math.round(a.x), oz = Math.round(a.z);
    // A wild fallback anchor gets the same treatment the terrain gives the
    // road anchors: a small pad, so the keep is a drawn thing on levelled
    // ground, not a sketch over a crag.
    if (a.wild) {
      for (let dz = -7; dz <= 7; dz++) {
        for (let dx = -7; dx <= 7; dx++) {
          if (dx * dx + dz * dz > KR * KR + 1 || !map.inBounds(ox + dx, oz + dz)) continue;
          map.tiles[map.idx(ox + dx, oz + dz)] = TILE.GRASS;
        }
      }
    }
    const ring = traceRing(() => KR, [0, Math.PI],
      { role: 'outer', useTerrain: true, ox, oz, spin: a.gateAng });
    outerPerimeters.push({kind:'fort',cx:ox,cz:oz,radius:KR,tiles:ring.perimeter});
    for (const p of plots) {
      if (p.role === 'outer' && !p.keep) { p.keep = [ox, oz]; p.wild = !!a.wild; }
    }
    for (const g of ring.gates) markPathLine(ox,oz,g.gate[0],g.gate[1]);
    for (const g of ring.gates) {
      // Side bastion, not a tower planted in the gate's central transit lane.
      const gx=g.gate[0]+.5,gz=g.gate[1]+.5;
      const ix=(ox-gx)/Math.hypot(ox-gx,oz-gz), iz=(oz-gz)/Math.hypot(ox-gx,oz-gz);
      const candidates=[];
      for(let z=oz-6;z<=oz+5;z++)for(let x=ox-6;x<=ox+5;x++) {
        const dx=x+1-gx,dz=z+1-gz,back=dx*ix+dz*iz,flank=-dx*iz+dz*ix;
        if(back<.5 || Math.abs(flank)<2 || Math.hypot(dx,dz)>5 || !free(x,z,2))continue;
        if(![0,1].every(dz=>[0,1].every(dx=>Math.hypot(x+dx+.5-ox,z+dz+.5-oz)<KR-.5)))continue;
        candidates.push({x,z,score:Math.hypot(dx,dz)+Math.abs(back-1.4)});
      }
      candidates.sort((a,b)=>a.score-b.score||a.z-b.z||a.x-b.x);
      const best=candidates[0];
      if(best)add('tower',best.x,best.z,2,{outerDefense:g.plot.id,keep:[ox,oz]},0);
    }
    // A keep is a destination, not a picture: if the flood from the city
    // cannot reach its centre, cut a causeway — a promise is a road.
    if (!map._floodWalkable(Math.round(cx), Math.round(cz))[oz * N + ox]) {
      map._bridge(Math.round(cx), Math.round(cz), ox, oz);
    }
  }

  if (rim) {
    // --- Districts on the flats. Fields cluster on the open ground away from
    // the keep, a mill beside each field group, a couple of extra towers over
    // the most exposed wall, and the rest topped up house/field alternately.
    // Terrace steps are spoken for before the districts move in, so the
    // town settles onto the terraces and the steps stay unbroken cliffs.
    if (!form.ring && map.ledgeW) {
      const tierAt = terraceTierFn({ cx, cz, facing, radiusAt, seed: map.seed + (opts.siteIdx || 0) * 31 });
      for (const k of terraceSteps(map, cx, cz, reach, tierAt)) if (map.tiles[k] === TILE.GRASS) taken.add(k);
    }
    fillDistrict('house', 3);
    fillDistrict('farm', 8);
    fillDistrict('mill', 2);
    for (let i = 0; plots.length < 46 && i < 30; i++) {
      if (!fillDistrict(i % 3 === 1 ? 'house' : 'farm', 1)) break;
    }
    // --- Groves: knots of trees along the cliff tops inside the walls, the
    // dressing that makes a plateau read as a place. Only in the land-closed
    // sectors, never within two tiles of a plot or a street, and reverted
    // wholesale if they would pocket a single building.
    if (!form.ring) {
      const near = new Uint8Array(N * N);
      for (const p of plots) {
        if (p.kind === 'wall') continue;
        for (let dz = -2; dz < p.size + 2; dz++) for (let dx = -2; dx < p.size + 2; dx++) {
          const x = p.x + dx, z = p.z + dz;
          if (x >= 0 && z >= 0 && x < N && z < N) near[z * N + x] = 1;
        }
      }
      const placed = [];
      const ext = Math.ceil(reach + 2);
      for (let z = Math.round(cz) - ext; z <= Math.round(cz) + ext; z++) {
        for (let x = Math.round(cx) - ext; x <= Math.round(cx) + ext; x++) {
          if (x < 2 || z < 2 || x > N - 3 || z > N - 3) continue;
          const k = z * N + x;
          if (!interior[k] || near[k] || map.tiles[k] !== TILE.GRASS) continue;
          const px = x + 0.5 - cx, pz = z + 0.5 - cz;
          const t = Math.atan2(Math.sin(Math.atan2(pz, px) - facing), Math.cos(Math.atan2(pz, px) - facing));
          const d = Math.hypot(px, pz);
          if (d < radiusAt(t) - 5.5 || rimOpenAt(t)) continue;
          if (jit(x >> 2, z >> 2) < 0.45 || jit(x, z) < 0.25) continue;
          map.tiles[k] = TILE.FOREST;
          placed.push(k);
        }
      }
      if (placed.length) {
        const seen = new Uint8Array(N * N);
        const wallK = new Set(wallList.map(([x, z]) => z * N + x));
        const st = [Math.round(cz) * N + Math.round(cx)];
        seen[st[0]] = 1;
        while (st.length) {
          const k = st.pop();
          const x = k % N, z = (k / N) | 0;
          for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
            const nk = (z + dz) * N + (x + dx);
            if (seen[nk] || wallK.has(nk) || !map.isWalkable(x + dx, z + dz)) continue;
            if (Math.hypot(x + dx - cx, z + dz - cz) > reach + 4) continue;
            seen[nk] = 1; st.push(nk);
          }
        }
        const pocketed = plots.some((p) => {
          if (p.kind === 'wall' || p.role === 'outer' || Math.hypot(p.cx - cx, p.cz - cz) > reach) return false;
          for (let dz = -1; dz <= p.size; dz++) for (let dx = -1; dx <= p.size; dx++) {
            if (seen[(p.z + dz) * N + (p.x + dx)]) return false;
          }
          return true;
        });
        if (pocketed) for (const k of placed) map.tiles[k] = TILE.GRASS;
      }
    }
  } else {
    // --- Fallback for maps with no landform (test harnesses): rows.
    for (let row = 0; plots.length < 48 && row < 12; row++) {
      const r = 5.4 + row * 2.3;
      const kind = row % 2 ? 'farm' : 'house';
      const count = Math.max(6, Math.round((TAU * r) / 4.0));
      for (let i = 0; i < count && plots.length < 48; i++) {
        const t = ((i + (row % 2) / 2) / count) * TAU;
        if (r > radiusAt(t) - 3.2) continue;
        add(kind, ...spot(r, t), 2, {}, 0);
      }
    }
  }

  if (hq) {
    hq.plan = {
      key: plan.key, label: plan.label, blurb: plan.blurb,
      facing, reach, gates: gates.map((g) => g.ang),
      streets,
      entrances: gates.length,
      perimeters: [{kind:'base',cx,cz,radius:reach,tiles:rampart.perimeter}, ...outerPerimeters],
      natural: rampart.natural,
      naturalShare: rampart.length ? rampart.natural / rampart.length : 0,
      inner: !!inner,
      landform: form ? form.label : null,
      outerWorks: plots.filter((p) => p.role === 'outer').length,
    };
  }

  // --- Camp aprons: every barracks gets a dirt apron and a spur to the plaza,
  // so a muster camp never looks dropped in a field.
  const plotAt = (x, z) => plots.some((p) => {
    if (p.kind === 'wall') return false;
    return x >= p.x && x < p.x + p.size && z >= p.z && z < p.z + p.size;
  });
  const paintPathTile = (x, z) => {
    x = Math.round(x); z = Math.round(z);
    if (x < 1 || z < 1 || x >= N - 1 || z >= N - 1 || plotAt(x, z)) return;
    const k = z * N + x;
    if (map.tiles[k] === TILE.GRASS || map.tiles[k] === TILE.PATH) map.tiles[k] = TILE.PATH;
  };
  const paintPathLine = (x0, z0, x1, z1) => {
    const steps = Math.max(1, Math.ceil(Math.hypot(x1 - x0, z1 - z0) * 2));
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      paintPathTile(x0 + (x1 - x0) * t, z0 + (z1 - z0) * t);
    }
  };
  for (const camp of campPlots) {
    for (let x = camp.x - 1; x <= camp.x + camp.size; x++) {
      paintPathTile(x, camp.z - 1);
      paintPathTile(x, camp.z + camp.size);
    }
    for (let z = camp.z - 1; z <= camp.z + camp.size; z++) {
      paintPathTile(camp.x - 1, z);
      paintPathTile(camp.x + camp.size, z);
    }
    const toward = Math.atan2(cz - camp.cz, cx - camp.cx);
    paintPathLine(camp.cx, camp.cz, camp.cx + Math.cos(toward) * 6, camp.cz + Math.sin(toward) * 6);
  }

  composeFortress(map, plots, hq);

  if (rim && !form.ring && map.ledgeW) {
    computeInterior();
    raiseTerraces(map, plots, interior, { cx, cz, facing, radiusAt, seed: map.seed + (opts.siteIdx || 0) * 31 });
  }

  // Append pilot infrastructure without renumbering existing plots. Site
  // terraces already exist, so fit pads next to the finished street network
  // instead of carving a new road through a rampart or onto a lower ledge.
  const roster = combinedArmsFor(opts.levelId, opts.mode);
  if (roster?.ground && hq) {
    const baseRoads = colonyRoads(map, plots, { paint: false });
    const streetTiles = new Set(baseRoads.tiles.map(([x, z]) => z * N + x));
    const isStreet = (x, z) => streetTiles.has(z * N + x);
    const padSlots = [];
    const reserveSlots = [];
    for (let z = Math.max(2, Math.floor(cz - reach)); z <= Math.min(N - 4, cz + reach); z++) {
      for (let x = Math.max(2, Math.floor(cx - reach)); x <= Math.min(N - 4, cx + reach); x++) {
        if (Math.hypot(x + 1 - cx, z + 1 - cz) >= reach || !free(x, z, 2)) continue;
        reserveSlots.push([x, z]);
        if ([0, 1].some(dx => [0, 1].some(dz => isStreet(x + dx, z + dz)))) continue;
        const fronts = [-1, 0, 1, 2].some(d => isStreet(x - 1, z + d) || isStreet(x + 2, z + d)
          || isStreet(x + d, z - 1) || isStreet(x + d, z + 2));
        if (fronts) padSlots.push([x, z]);
      }
    }
    const addPad = (kind, angle) => {
      const [x, z] = spot(9, angle);
      const score = ([tx, tz]) => Math.hypot(tx - x, tz - z);
      const rank = (slots) => slots.filter(([tx, tz]) => free(tx, tz, 2))
        .sort((a, b) => score(a) - score(b));
      const nearest = rank(padSlots)[0] || rank(reserveSlots).find(([tx, tz]) => {
        // A cramped hilltop can still use a spot off the main streets when
        // there is room to join it without disconnecting existing frontage.
        const trial = { id: nextId, kind, x: tx, z: tz, cx: tx + 1, cz: tz + 1, size: 2 };
        const roads = colonyRoads(map, [...plots, trial], { paint: false });
        const connected = new Set(roads.connections.map(connection => connection.plotId));
        const priorPads = plots.filter(plot => plot.kind === 'motor_pool' || plot.kind === 'airfield');
        return connected.has(nextId) && priorPads.every(plot => connected.has(plot.id))
          && baseRoads.connections.every(connection => connected.has(connection.plotId));
      });
      if (nearest) add(kind, ...nearest, 2, {}, 0);
    };
    addPad('motor_pool', -Math.PI / 3);
    addPad('motor_pool', 2 * Math.PI / 3);
    if (roster.air) addPad('airfield', Math.PI / 2);
  }
  if (hq) hq.plan.roads = colonyRoads(map, plots);
  return plots;
}

// What the ground at a candidate site would do for the city raised on it:
// how much of the rampart line the land already closes, before a coin is spent.
// The player rides up to a flag and gets told this, because "half your wall is
// already there" is the whole reason to prefer one site over another.
export function surveySite(map, site, opts = {}) {
  const plan = pickPlan(map, opts);
  const rim = site.rim && site.rim.key === plan.key ? site.rim : null;
  const R = rim ? rim.R : CITY_WALL_R * plan.scale;
  const facing = rim ? rim.facing : cityFacing(map, site.x, site.z);
  const gs = rim ? rimForm(rim).gates : plan.gates;
  const cut = gs.slice(0, 2); // the two gates the founders always cut open
  let total = 0, natural = 0;
  for (let i = 0; i < 240; i++) {
    const t = (i / 240) * TAU - Math.PI;
    if (cut.some((g) => angDiff(t, g) < 0.19)) continue;
    const world = t + facing;
    const r = rim ? rimRadius(rim, t) + 1.0 : plan.radius(t, R);
    const x = Math.round(site.x + Math.cos(world) * r);
    const z = Math.round(site.z + Math.sin(world) * r);
    total++;
    if (!map.isWalkable(x, z)) natural++;
  }
  return { plan, natural: total ? natural / total : 0 };
}

// Which ground the outer works stand on. The default read is a KEEP ON THE
// ROAD — the anchors the terrain stamped at 60% and 85% of the way to each
// hive, nearest first. Only when a map shipped no road anchors at all (the
// Labyrinth, a skirmish scratch) does the old wild-choke picker get a turn.
function pickOutpostKeeps(map, cx, cz, reach) {
  const anchors = (map.outpostSpots || [])
    .map((o) => ({ ...o, d: Math.hypot(o.x - cx, o.z - cz) }))
    .filter((o) => o.d > reach + 8 && o.d < 64)
    .sort((a, b) => (a.d - b.d) || (a.x - b.x) || (a.z - b.z));
  if (anchors.length) return anchors.slice(0, 3).map((o) => ({
    x: o.x, z: o.z, name: o.name, gateAng: o.gateAng,
  }));
  const facing = cityFacing(map, cx, cz);
  return pickOuterWorks(map, cx, cz, facing, reach).map((c) => ({
    x: c.x, z: c.z, name: c.name, wild: true,
    gateAng: Math.atan2(cz - c.z, cx - c.x),
  }));
}

// The fallback: when no road anchors exist, the land's own chokepoints —
// close enough to the city to matter, on the side the horde comes from, and
// spread out so they are three separate decisions rather than one wall in
// three pieces.
function pickOuterWorks(map, cx, cz, facing, reach) {
  const spots = map.chokeSpots || [];
  if (!spots.length) return [];
  const scored = [];
  for (const c of spots) {
    const d = Math.hypot(c.x - cx, c.z - cz);
    if (d < reach + 7 || d > 46) continue;
    const toward = Math.atan2(c.z - cz, c.x - cx);
    const facingAlign = Math.cos(toward - facing); // 1 = square on the war road
    scored.push({ ...c, d, score: c.score + facingAlign * 9 - d * 0.22 });
  }
  // A site with no pinch in easy reach still gets offered the nearest one on
  // the planet — a longer ride to the works, never a site with no works at all.
  if (!scored.length) {
    let best = null, bd = Infinity;
    for (const c of spots) {
      const d = Math.hypot(c.x - cx, c.z - cz);
      if (d < reach + 7 || d >= bd) continue;
      bd = d; best = { ...c, d, score: c.score };
    }
    if (best) scored.push(best);
  }
  scored.sort((a, b) => (b.score - a.score) || (a.x - b.x) || (a.z - b.z));
  const kept = [];
  for (const c of scored) {
    if (kept.length >= 3) break;
    if (kept.some((k) => Math.hypot(k.x - c.x, k.z - c.z) < 16)) continue;
    kept.push(c);
  }
  return kept;
}

// ---------------------------------------------------------------------------
// Layouts — one per plan. All of them work in the city's local frame, where
// +u is the direction the horde comes from. Gate towers and ward camps are
// placed for every plan by `generatePlots`; a layout only lays out the
// districts and the towers that are its own idea.
// ---------------------------------------------------------------------------

// Concentric and even-handed: houses around the plaza, farms and mills on the
// diagonals, and a second tower ring behind the wall.
function layoutBastion(C) {
  const { add, spot, R } = C;
  for (let i = 0; i < 8; i++) add('house', ...spot(6.8, (i / 8) * TAU + Math.PI / 8), 2);
  for (let i = 0; i < 4; i++) add('farm', ...spot(10.4, (i / 4) * TAU + Math.PI / 4), 2);
  add('mill', ...spot(10.4, -Math.PI / 2 + 0.4), 2);
  add('mill', ...spot(10.4, Math.PI / 2 - 0.4), 2);
  for (let i = 0; i < 4; i++) add('tower', ...spot(13.0, (i / 4) * TAU + Math.PI / 4), 2);
  // Two far fields for greedy players, outside the wall entirely.
  for (let i = 0; i < 2; i++) add('farm', ...spot(R + 4 + C.rng() * 3, C.rng() * TAU), 2);
}

// Gridded streets inside a bastioned square, with the economy in the quarter
// behind the Keep — the ground the back wall protects.
function layoutFort(C) {
  const { add, at, road, R } = C;
  const S = R * 0.92;
  road(0, -S, 0, S);                 // the cross street between the side gates
  road(-6, -S * 0.75, -6, S * 0.75); // a back lane behind the Keep
  // Corner bastions: the square's whole point.
  for (const [su, sv] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) {
    add('tower', ...at(su * (S - 3.6), sv * (S - 3.6)), 2);
  }
  for (const u of [3.5, -3.5]) {
    for (const v of [-10, -5.5, 5.5, 10]) add('house', ...at(u, v), 2);
  }
  for (const v of [-9.5, -4.5, 4.5, 9.5]) add('farm', ...at(-9.5, v), 2);
  add('mill', ...at(-13, -4), 2);
  add('mill', ...at(-13, 4), 2);
}

// Five towered spurs. The wall has no room behind it, so the farms live
// outside — a real bargain, not a free lunch.
function layoutStar(C) {
  const { add, spot, R } = C;
  for (let i = 0; i < 5; i++) add('tower', ...spot(R * 1.17 - 2.8, (i / 5) * TAU), 2);
  for (let i = 0; i < 7; i++) add('house', ...spot(6.6, (i / 7) * TAU + 0.3), 2);
  add('mill', ...spot(9.6, 0.9), 2);
  add('mill', ...spot(9.6, -0.9), 2);
  for (let i = 0; i < 3; i++) add('tower', ...spot(11.0, Math.PI + (i - 1) * 0.9), 2);
  for (const t of [Math.PI - 0.9, Math.PI - 0.35, Math.PI + 0.35, Math.PI + 0.9]) {
    add('farm', ...spot(R * 1.42, t), 2);
  }
}

// One street from the heavy front gate to the postern at the back, houses
// lining it, and every spare tower stacked on the arc that faces the horde.
function layoutCrescent(C) {
  const { add, at, spot, road, R, radiusAt } = C;
  road(R * 1.0, 0, -R * 0.5, 0);
  road(3, -9, 3, 9);
  for (const t of [-0.95, -0.5, 0.5, 0.95]) add('tower', ...spot(radiusAt(t) - 2.8, t), 2);
  for (const t of [-1.5, 1.5]) add('tower', ...spot(R * 0.78, t), 2);
  for (const v of [-4, 4]) {
    for (const u of [-8.5, -4, 4.5, 9]) add('house', ...at(u, v), 2);
  }
  for (const v of [-8.5, 8.5]) {
    add('farm', ...at(-8, v), 2);
    add('mill', ...at(-3, v), 2);
  }
  add('farm', ...at(-12.5, -3), 2);
  add('farm', ...at(-12.5, 3), 2);
}

// The throat is the whole design: towers down its length and a pair covering
// its mouth, so the corridor is under fire from end to end.
function layoutKeyhole(C) {
  const { add, at, road, R } = C;
  road(R * 1.3, 0, -R * 0.55, 0);
  road(-5, -R * 0.5, -5, R * 0.5);
  for (const v of [-2.6, 2.6]) add('tower', ...at(R * 1.12, v), 2);
  for (const v of [-5.0, 5.0]) add('tower', ...at(R * 0.66, v), 2);
  for (const u of [-1, -5.5]) {
    for (const v of [-9, -5, 5, 9]) add('house', ...at(u, v), 2);
  }
  for (const v of [-8, -3, 3, 8]) add('farm', ...at(-10, v), 2);
  add('mill', ...at(-13.5, -3.5), 2);
  add('mill', ...at(-13.5, 3.5), 2);
}

// The terrain-adapted layout's signature: towers where THIS landform wants
// them — over the cliffs that flank the approach, on the spur tips, down the
// valley mouth, at the outpost's corners. The rest of the town is clustered
// by fillDistrict, so the plan only states what makes it this place.
function layoutLandform(C) {
  const { addInside, spot, radiusAt, plan } = C;
  const SIG = {
    bastion: [1.0, -1.0, Math.PI],
    fort: [0.62, -0.62],
    star: [0, (TAU * 2) / 5, -(TAU * 2) / 5],
    crescent: [0.95, -0.95, 1.9, -1.9],
    keyhole: [0.5, -0.5],
    outpost: [0, Math.PI / 2, Math.PI, -Math.PI / 2],
  };
  for (const t of SIG[plan.key] || []) addInside('tower', ...spot(radiusAt(t) - 4.2, t), 2, {}, 4);
}

function layoutOutpost(C) {
  const { add, spot, R } = C;
  for (let i = 0; i < 8; i++) add('tower', ...spot(R - 3.5, (i / 8) * TAU), 2);
  for (let i = 0; i < 6; i++) add('house', ...spot(6.6, (i / 6) * TAU + 0.4), 2);
  for (let i = 0; i < 4; i++) add('farm', ...spot(10, (i / 4) * TAU + 0.8), 2);
}

// The Cauldron: the town lives inside the ward, the yard between the rings is
// killing ground. Houses and mills hug the Keep behind the inner wall; a tower
// stands in every cut corner just inside the rampart; the farms sit out in the
// yard north and south of the ward — exposed, and worth defending.
function layoutCauldron(C) {
  const { add, spot, radiusAt, plan } = C;
  const ward = plan.inner ? plan.inner.radius : C.R * 0.5;
  for (let i = 0; i < 6; i++) add('house', ...spot(ward - 2.6, (i / 6) * TAU + Math.PI / 6), 2);
  // The ward's own corners, inside the cut walls.
  add('mill', ...spot(ward - 3.2, (3 * Math.PI) / 4), 2, {}, 4);
  add('mill', ...spot(ward - 3.2, (-3 * Math.PI) / 4), 2, {}, 4);
  for (const t of [Math.PI / 4, (3 * Math.PI) / 4, (5 * Math.PI) / 4, (7 * Math.PI) / 4]) {
    add('tower', ...spot(radiusAt(t) - 3.6, t), 2, { bastion: true });
  }
  for (const t of [Math.PI / 2, (3 * Math.PI) / 2]) add('farm', ...spot(ward + 3.6, t + 0.35), 2);
  for (const t of [0, Math.PI]) add('house', ...spot(ward + 4.6, t + 0.55), 2);
}

// The Spillway: the town lives on the ridge inside the ward; the farms sit
// on the slope below it, between the ward wall and the river. A bastion tower
// stands inside each corner of the hold.
function layoutSpillway(C) {
  const { add, at } = C;
  for (const [u, v] of [[-6, -4], [6, -4], [-9, 1], [9, 1], [-4, 4], [4, 4]]) add('house', ...at(u, v), 2);
  add('mill', ...at(-12, -5), 2, {}, 4);
  add('mill', ...at(12, -5), 2, {}, 4);
  for (const [u, v] of [[-15, -4], [15, -4], [-16, 13], [16, 13]]) add('tower', ...at(u, v), 2, { bastion: true }, 3);
  for (const [u, v] of [[-14, 11], [-4, 12], [3, 12], [13, 11]]) add('farm', ...at(u, v), 2, {}, 3);
}

// The rampart walk for a plan that has one. Deck tiles are the wall tiles
// clear of every gate: the arch and the tile either side of it (where the gate
// pylons stand) are not walkable, so each section of wall between two gates is
// its own segment. Every segment gets a ramp near each gate it runs to: two
// ground tiles running straight in from a straight run of wall, reserved here
// so nothing is ever built on them. Ramps are [deckX, deckZ, dx, dz], with
// (dx, dz) pointing from the ramp up onto the deck.
function planRampartWalk(map, plots, taken, cx, cz, kit) {
  const N = map.size;
  const walls = plots.filter((p) => p.kind === 'wall' && (p.role === 'rampart' || p.role === 'inner'));
  const wallK = new Set(), arch = new Set(), gates = [];
  for (const p of walls) {
    for (const [x, z] of p.tiles) wallK.add(z * N + x);
    for (const [x, z] of p.arch || []) arch.add(z * N + x);
    if (p.gate) gates.push(p.gate);
  }
  const pylon = new Set();
  for (const k of arch) {
    const x = k % N, z = (k / N) | 0;
    for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) {
      const n = (z + dz) * N + x + dx;
      if (wallK.has(n) && !arch.has(n)) pylon.add(n);
    }
  }
  const deck = [...wallK].filter((k) => !arch.has(k) && !pylon.has(k)).sort((a, b) => a - b);
  const deckK = new Set(deck);
  const segOf = new Map();
  const segments = [];
  for (const start of deck) {
    if (segOf.has(start)) continue;
    const id = segments.length, tiles = [], stack = [start];
    segOf.set(start, id);
    while (stack.length) {
      const k = stack.pop();
      tiles.push(k);
      const x = k % N, z = (k / N) | 0;
      for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const n = (z + dz) * N + x + dx;
        if (deckK.has(n) && !segOf.has(n)) { segOf.set(n, id); stack.push(n); }
      }
    }
    tiles.sort((a, b) => a - b);
    segments.push({ id, keys: tiles });
  }
  const open = (x, z) => x > 1 && z > 1 && x < N - 2 && z < N - 2 && map.isWalkable(x, z)
    && !wallK.has(z * N + x) && !taken.has(z * N + x);
  const rampTiles = new Set();
  for (const s of segments) {
    const cands = [];
    for (const k of s.keys) {
      const x = k % N, z = (k / N) | 0;
      // Inward: the axis step toward the Keep.
      const vx = cx - (x + 0.5), vz = cz - (z + 0.5);
      const [dx, dz] = Math.abs(vx) >= Math.abs(vz) ? [Math.sign(vx), 0] : [0, Math.sign(vz)];
      // A straight run: both neighbours along the wall are deck of this segment.
      const along = [[x + dz, z + dx], [x - dz, z - dx]];
      if (!along.every(([ax, az]) => segOf.get(az * N + ax) === s.id)) continue;
      const foot = [[x + dx, z + dz], [x + 2 * dx, z + 2 * dz], [x + 3 * dx, z + 3 * dz]];
      if (!foot.every(([fx, fz]) => open(fx, fz))) continue;
      // The ramp's sides stay ground: never wall a ramp in.
      if (foot.slice(0, 2).some(([fx, fz]) => [[fx + dz, fz + dx], [fx - dz, fz - dx]].some(([ax, az]) => wallK.has(az * N + ax)))) continue;
      cands.push({ x, z, dx: -dx, dz: -dz });
    }
    const picked = [];
    // One ramp beside each gate the section runs to, a few tiles past the
    // gate pylons; a section that touches no gate gets one in its middle.
    const near = gates.filter(([gx, gz]) => s.keys.some((k) => Math.hypot(k % N - gx, ((k / N) | 0) - gz) <= 3));
    const goals = near.length ? near.map(([gx, gz]) => (c) => Math.abs(Math.hypot(c.x - gx, c.z - gz) - kit.rampart.rampOffset))
      : [(c) => -Math.min(...gates.map(([gx, gz]) => Math.hypot(c.x - gx, c.z - gz)))];
    for (const score of goals) {
      const best = cands
        .filter((c) => picked.every((p) => Math.hypot(p.x - c.x, p.z - c.z) >= 4))
        .filter((c) => ![1, 2].some((i) => rampTiles.has((c.z - i * c.dz) * N + c.x - i * c.dx)))
        .sort((a, b) => score(a) - score(b) || a.z - b.z || a.x - b.x)[0];
      if (!best) continue;
      picked.push(best);
      for (const i of [1, 2]) {
        const k = (best.z - i * best.dz) * N + best.x - i * best.dx;
        rampTiles.add(k); taken.add(k);
      }
    }
    s.ramps = picked.map((c) => [c.x, c.z, c.dx, c.dz]);
  }
  return {
    height: kit.rampart.height,
    // A stub of wall with no room for a ramp (common where the land closes
    // the line) is plain wall, not walk: every walk segment can be climbed.
    segments: segments.filter((s) => s.ramps.length).map((s, id) => ({ id, tiles: s.keys.map((k) => [k % N, (k / N) | 0]), ramps: s.ramps })),
    pylons: [...pylon].sort((a, b) => a - b).map((k) => [k % N, (k / N) | 0]),
  };
}

// Find clusters of gold-ore tiles, nearest-to-the-city first.
function oreClusters(map, cx, cz) {
  const N = map.size;
  const ore = [];
  for (let z = 0; z < N; z++) {
    for (let x = 0; x < N; x++) {
      if (map.tiles[z * N + x] === TILE.GOLDORE) ore.push([x, z]);
    }
  }
  const clusters = [];
  const used = new Set();
  for (let i = 0; i < ore.length; i++) {
    if (used.has(i)) continue;
    const stack = [i];
    used.add(i);
    const members = [];
    while (stack.length) {
      const j = stack.pop();
      members.push(ore[j]);
      for (let k = 0; k < ore.length; k++) {
        if (used.has(k)) continue;
        if (Math.abs(ore[k][0] - ore[j][0]) + Math.abs(ore[k][1] - ore[j][1]) < 7) {
          used.add(k);
          stack.push(k);
        }
      }
    }
    const x = Math.round(members.reduce((s, m) => s + m[0], 0) / members.length);
    const z = Math.round(members.reduce((s, m) => s + m[1], 0) / members.length);
    const d = Math.hypot(x - cx, z - cz);
    if (d > 12 && d < 48) clusters.push({ x, z, d, n: members.length });
  }
  return clusters.sort((a, b) => a.d - b.d);
}

// ---------------------------------------------------------------------------
// Terraces
// ---------------------------------------------------------------------------
// The plateau is not one flat floor: the keep stands on a crown, the
// districts on a terrace below it, the rampart on the outer terrace. Each step
// is a one-tile cliff (crag: nothing walks it) wherever the step is clear of a
// plot and its margin; streets, plot margins and a few cut gaps are the ramps,
// and they are the ONLY walkable links between tiers. A flood from the keep
// re-opens a gap anywhere a cliff would seal ground off, so every walkable
// tile inside stays reachable. Heights live in map.ledgeH (renderer only).
function terraceTierFn({ cx, cz, facing, radiusAt, seed }) {
  const ph1 = (seed % 97) * 0.37, ph2 = (seed % 89) * 0.53;
  return (x, z) => {
    const px = x + 0.5 - cx, pz = z + 0.5 - cz;
    const a = Math.atan2(pz, px);
    const t = Math.atan2(Math.sin(a - facing), Math.cos(a - facing));
    const f = Math.hypot(px, pz) / Math.max(4, radiusAt(t) - 1);
    // Not rings: the hill climbs AWAY from the war. Toward the hives (t = 0)
    // the town steps down fast to the outer terrace the gates open onto;
    // behind the keep the middle terrace runs on to the cliff top.
    const back = -Math.cos(t);
    if (f < 0.3 + 0.06 * back + 0.05 * Math.sin(2 * a + ph1)) return 2;
    if (f < 0.6 + 0.32 * back + 0.07 * Math.sin(3 * a + ph2)) return 1;
    return 0;
  };
}

// The step tiles of the terrace plan: the upper-side tile of every tier change.
// Reserved before the districts are laid out, so houses and fields settle on
// the terraces and the steps run as unbroken cliffs between them.
function terraceSteps(map, cx, cz, reach, tierAt) {
  const N = map.size;
  const out = [];
  const ext = Math.ceil(reach + 3);
  const sx = Math.round(cx), sz = Math.round(cz);
  for (let z = sz - ext; z <= sz + ext; z++) {
    for (let x = sx - ext; x <= sx + ext; x++) {
      if (x < 2 || z < 2 || x >= N - 2 || z >= N - 2) continue;
      const t = tierAt(x, z);
      if (t <= 0) continue;
      if ([[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dz]) => tierAt(x + dx, z + dz) < t)) out.push(z * N + x);
    }
  }
  return out;
}

function raiseTerraces(map, plots, interior, { cx, cz, facing, radiusAt, seed }) {
  const N = map.size;
  const H = [LEDGE.out, LEDGE.mid, LEDGE.top];
  const tier = new Int8Array(N * N).fill(-1);
  const locked = new Uint8Array(N * N);
  const ext = Math.ceil(Math.max(...Array.from({ length: 32 }, (_, i) => radiusAt((i / 32) * TAU))) + 3);
  const sx = Math.round(cx), sz = Math.round(cz);
  const tierAt = terraceTierFn({ cx, cz, facing, radiusAt, seed });
  for (let z = sz - ext; z <= sz + ext; z++) {
    for (let x = sx - ext; x <= sx + ext; x++) {
      if (x < 1 || z < 1 || x >= N - 1 || z >= N - 1) continue;
      const k = z * N + x;
      if (interior[k] || map.tiles[k] === TILE.FOREST) tier[k] = tierAt(x, z);
    }
  }
  // A plot sits on ONE tier: the tier under its centre.
  const foot = new Uint8Array(N * N);
  for (const p of plots) {
    if (p.kind === 'wall') continue;
    const tc = tier[Math.floor(p.cz) * N + Math.floor(p.cx)];
    if (tc < 0) continue;
    for (let dz = 0; dz < p.size; dz++) {
      for (let dx = 0; dx < p.size; dx++) {
        foot[(p.z + dz) * N + (p.x + dx)] = 1;
        const k = (p.z + dz) * N + (p.x + dx);
        if (tier[k] < 0 || locked[k]) continue;
        tier[k] = tc; locked[k] = 1;
      }
    }
  }
  // Cliffs: open grass on the upper side of a step, clear of plots and streets.
  const cliff = new Uint8Array(N * N);
  const N4 = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  // Inside the walls the tiers meet in soft grassy banks, not crag: the only
  // cliff on the landform is its rim, one clean continuous wall. (The cliff
  // machinery below stays for the reachability repair, which then has
  // nothing to cut.)
  // Isolated cliff stubs (a single tile with no cliff neighbour) read as
  // rubble, not a terrace edge: leave them as ramp.
  for (let k = 0; k < N * N; k++) {
    if (!cliff[k]) continue;
    const x = k % N, z = (k / N) | 0;
    let n = 0;
    for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) if ((dx || dz) && cliff[(z + dz) * N + x + dx]) n++;
    if (n === 0) cliff[k] = 0;
  }
  const walls = new Set();
  for (const p of plots) if (p.kind === 'wall') for (const [x, z] of p.tiles) walls.add(z * N + x);
  // Reachability is judged with every plot BUILT (footprints solid), from the
  // ground round the keep, so a full build-out can never seal a district.
  const hqPlot = plots.find((p) => p.kind === 'hq');
  const open = (k) => !cliff[k] && !foot[k] && !walls.has(k) && tier[k] >= 0 && map.isWalkable(k % N, (k / N) | 0);
  const ringOf = (p) => {
    const r = [];
    for (let dz = -1; dz <= p.size; dz++) for (let dx = -1; dx <= p.size; dx++) {
      if (dx >= 0 && dz >= 0 && dx < p.size && dz < p.size) continue;
      r.push((p.z + dz) * N + (p.x + dx));
    }
    return r;
  };
  // The town is the LARGEST ground region touching the keep: a scrap of the
  // keep's margin boxed in by steps is a pocket to open up, not the town.
  const flood = () => {
    const lab = new Int32Array(N * N);
    const seeds = hqPlot ? ringOf(hqPlot).filter(open) : [sz * N + sx];
    let best = 0, bestN = -1, id = 0;
    for (const s0 of seeds) {
      if (lab[s0]) continue;
      id++;
      let n = 1;
      const st = [s0];
      lab[s0] = id;
      while (st.length) {
        const k = st.pop();
        const x = k % N, z = (k / N) | 0;
        for (const [dx, dz] of N4) {
          const nk = (z + dz) * N + x + dx;
          if (lab[nk] || !open(nk)) continue;
          lab[nk] = id; n++; st.push(nk);
        }
      }
      if (n > bestN) { bestN = n; best = id; }
    }
    const seen = new Uint8Array(N * N);
    for (let k = 0; k < N * N; k++) if (lab[k] === best && best) seen[k] = 1;
    return seen;
  };
  for (let guard = 0; guard < 120; guard++) {
    const seen = flood();
    // A plot with no reached ground beside it gets the first step tile of its
    // margin cut into a ramp.
    let fixed = false;
    for (const p of plots) {
      if (p.kind === 'wall' || tier[Math.floor(p.cz) * N + Math.floor(p.cx)] < 0) continue;
      const ring = ringOf(p);
      if (ring.some((k) => seen[k])) continue;
      const c = ring.find((k) => cliff[k]);
      if (c != null) { cliff[c] = 0; fixed = true; break; }
    }
    if (fixed) continue;
    if (hqPlot) {
      const pocket = ringOf(hqPlot).find((k) => open(k) && !seen[k]);
      if (pocket != null) {
        // Cut the nearest step tile to that scrap of margin.
        const px = pocket % N, pz = (pocket / N) | 0;
        let bestK = -1, bd = Infinity;
        for (let dz = -3; dz <= 3; dz++) for (let dx = -3; dx <= 3; dx++) {
          const k = (pz + dz) * N + px + dx;
          if (!cliff[k]) continue;
          const d = Math.abs(dx) + Math.abs(dz);
          if (d < bd) { bd = d; bestK = k; }
        }
        if (bestK >= 0) { cliff[bestK] = 0; continue; }
      }
    }
    // First cliff tile (scan order) that separates reached from unreached
    // ground becomes a two-tile ramp.
    let cut = -1;
    for (let k = 0; k < N * N && cut < 0; k++) {
      if (!cliff[k]) continue;
      const x = k % N, z = (k / N) | 0;
      let a = false, b = false;
      for (const [dx, dz] of N4) {
        const nk = (z + dz) * N + x + dx;
        if (!open(nk)) continue;
        if (seen[nk]) a = true; else b = true;
      }
      if (a && b) cut = k;
    }
    if (cut < 0) break;
    cliff[cut] = 0;
    const x = cut % N, z = (cut / N) | 0;
    for (const [dx, dz] of N4) { const nk = (z + dz) * N + x + dx; if (cliff[nk]) { cliff[nk] = 0; break; } }
  }
  // Commit: cliffs become crag, every tier tile gets its height; towers stand
  // on a raised knoll over their gate; tier changes across walkable ground
  // (the ramps) are eased over two passes so slopes are walkable-looking.
  const hgt = new Float32Array(N * N);
  for (let k = 0; k < N * N; k++) {
    if (tier[k] < 0) continue;
    hgt[k] = H[tier[k]];
    if (cliff[k]) { map.tiles[k] = TILE.MOUNTAIN; hgt[k] += LEDGE.lip * 0.6; }
  }
  for (const p of plots) {
    if (p.kind !== 'tower') continue;
    for (let dz = -1; dz <= p.size; dz++) {
      for (let dx = -1; dx <= p.size; dx++) {
        const k = (p.z + dz) * N + (p.x + dx);
        if (tier[k] < 0 || cliff[k]) continue;
        const inner = dx >= 0 && dz >= 0 && dx < p.size && dz < p.size;
        hgt[k] += inner ? 0.42 : 0.2;
      }
    }
  }
  for (let pass = 0; pass < 4; pass++) {
    const next = hgt.slice();
    for (let k = 0; k < N * N; k++) {
      if (tier[k] < 0 || cliff[k] || (foot[k] && pass > 1) || !map.isWalkable(k % N, (k / N) | 0)) continue;
      const x = k % N, z = (k / N) | 0;
      let sum = 0, n = 0, diff = false;
      for (let dz = -1; dz <= 1; dz++) {
        for (let dx = -1; dx <= 1; dx++) {
          const nk = (z + dz) * N + x + dx;
          if (tier[nk] < 0 || cliff[nk] || !map.isWalkable(x + dx, z + dz)) continue;
          if (tier[nk] !== tier[k]) diff = true;
          sum += hgt[nk]; n++;
        }
      }
      if (diff && n) next[k] = sum / n;
    }
    hgt.set(next);
  }
  for (let k = 0; k < N * N; k++) {
    if (tier[k] < 0) continue;
    map.ledgeH[k] = hgt[k];
    map.ledgeW[k] = 1;
  }
  map.terraceCliff = cliff;
}
