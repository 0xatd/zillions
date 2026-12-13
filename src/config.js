import { CONQUEST_SIZE } from './lane-conquest.js';
import { LANE_DUEL_ID, LANE_TEST_ID, LANE_TEST_SIZE } from './lane-test.js';
import { AIRFIELD, COMBINED_ARMS_UNITS, MOTOR_POOL } from './combined-arms.js';
import { CAPTAIN_KITS } from './captain-kits.js';
import { DRACO_KIT } from './hero-draco.js';
import { LINA_KIT, SNIPER_KIT, AXE_KIT, SVEN_KIT, TYNOR_KIT, NIGHTSHED_KIT } from './hero-kits.js';
// Game balance & static definitions — continuous-siege conquest.
// The planet is a lane graph: your camps emit squads that walk out and take
// nodes, the hives emit squads that walk in. There is no day, no night, and
// no bell — pressure is produced by both sides and the front line is wherever
// the two flows meet.

import { makeRNG } from './utils.js';
import {
  MOD_KEYS as GEAR_MOD_KEYS, resolveItem, isRolledKey,
  rollLootKey, rollLootKeyForSlot, worldItemLevel,
  DAMAGE_TYPES, RESIST_CAP, VOID_ARMOR_SHARE, setSlots, WEAPON_SETS, equippedKeys, hasOwn,
  latticeMods, latticeDoctrines,
} from './items.js';

export const MAP_SIZE = 120;
export const SIM_DT = 1 / 30;          // fixed simulation timestep
export const COIN_CAP = 360;           // max coin entities on the ground
export const COIN_RADIUS = 3.0;        // heroes hoover coins within this range
export const PAY_RADIUS = 1.7;         // the "press B" nudge appears this close to a pay plate
// B with nothing selected opens the panel of the nearest actionable plot
// within this many tiles. A shortcut for the keyboard, never a requirement:
// every plot order works from anywhere on the map.
export const PLOT_PICK_RADIUS = 6;
export const PAY_RATE = 20;            // reference gold/second used to scale repair timers
// The dodge roll. Short, committed, and on a cooldown long enough that it is a
// read rather than a movement key you hold. The invulnerable window is shorter
// than the roll itself, so a badly-timed dodge still gets you hit at the end.
export const DODGE_CD = 3.2;           // seconds between rolls
export const DODGE_TIME = 0.34;        // how long the roll lasts
export const DODGE_IFRAMES = 0.24;     // untouchable for this much of it
export const DODGE_SPEED = 3.1;        // multiplier on move speed while rolling
export const WEAPON_SWAP_CD = 4;       // seconds between weapon-set swaps — a decision, not a toggle
export const UPGRADE_PAY_RATE = 50;    // kept so older balance checks still see the upgrade commitment rate

// Pay the full price up front, then wait. Cheap openings sit near 3 seconds
// and citadel-scale work sits near 8. Repair stays shorter so a breach can
// still be answered. Gold costs themselves are unchanged.
export function constructionSeconds(cost, mode = 'build') {
  const c = Math.max(0, Number(cost) || 0);
  if (mode === 'repair') {
    const seconds = Math.min(5, Math.max(1.5, c / PAY_RATE));
    return Math.round(seconds * 10) / 10;
  }
  const span = 3 + 5 * Math.min(1, Math.max(0, (c - 8) / 212));
  return Math.round(Math.min(8, Math.max(3, span)) * 10) / 10;
}
export const CITY_WALL_R = 15.6;       // rampart ring radius around the Keep
export const CITY_PAD_R = 27;         // the founders' pad: flat, buildable disc stamped at a city site
export const OUTPOST_PAD_R = 8;       // a road keep's pad: small, round, on the war road itself

// ---------- Siege: the constants that replaced day and night ----------
export const SIEGE = {
  incomeTick: 4.0,        // seconds between automatic income payouts
  incomePeriod: 40,       // a building's `income` is paid out over this many seconds
  repairHpPerGold: 45,    // structure HP restored per gold when repairing
  rebuildDiscount: 0.5,   // fraction of tier cost to raise a ruin again
  captureRadius: 7.0,     // presence radius around a lane node
  maxNodes: 12,          // maximum distinct lane nodes generated on a map
  captureTime: 6.0,       // seconds of uncontested presence to flip a node
  nodeIncome: 14,         // income a held node contributes, same period as buildings
  laneMaxDist: 46,        // longest lane the graph will connect
  laneNeighbors: 3,       // lanes out of each node
  raiderShare: 0.35,      // fraction of hive output that raids nodes, not the Keep
  hiveClaim: 0.42,        // share of the map's nodes the hive already holds
  scoutRadius: 17,        // survey a node by getting this close to it
};

// ---------- Nodes: the ground is terrain, the owner is a separate question ----------
// A node's KIND is a fact about the map — an ore field is an ore field, and you
// can read it off the land. Who holds it is a different fact, and you do not
// know it until you go and look. Kinds differ in what they pay and in what a
// Forward Camp built on them becomes, so which ground you take is a real choice.

export const NODE_KINDS = {
  ore: {
    name: 'Ore Field', icon: '⛏️', income: 2.0,
    blurb: 'Rich ground. Double resource yield.',
  },
  quarry: {
    name: 'Quarry', icon: '🪨', income: 1.0, outpostHp: 0.5,
    blurb: 'Stone at hand — a Forward Camp here is half again as tough.',
  },
  ford: {
    name: 'Ford', icon: '🌉', income: 0.8, outpostHp: 0.35, garrison: 1.5,
    blurb: 'A pinch in the land. Whoever holds it holds the road — and it is always guarded.',
  },
  clearing: {
    name: 'Clearing', icon: '🔥', income: 1.0, outpostCount: 1,
    blurb: 'A field kiln. Claim the yard and fire it — it pays gold while you hold the ground. The forest will not keep the horde out.',
  },
  barrow: {
    name: 'Barrow', icon: '⚰️', income: 0.9, firstClaim: { gold: 50, xp: 280 },
    blurb: 'Old graves under the crags. Something is buried here.',
  },
};

export const NODE_UNKNOWN = { name: 'Unsurveyed', icon: '❔', income: 1.0, blurb: 'Nobody has been close enough to see what is there.' };

// Named clearings — Kiln Yard, Ember Walk, Rust Hollow, The Moot — are
// expansion yards, not annexes of the fortress. `siteGap` is the minimum
// distance from every candidate fortress flag, so founding any of them still
// leaves a real trip. `radius` is the round walkable pad the kiln and camp
// share. `roadGap` keeps the first choice off a hive's war road; if that
// leaves a map short, a yard may sit beside a road rather than vanish.
export const CLEARING_YARD = {
  siteGap: 52,
  edge: 12,
  nestGap: 28,
  roadGap: 10,
  approachGap: 26,
  radius: 8,
};

// The clock. Threat rises with time, with every hive left standing, and with
// your own aggression — so the player can always see what they did to earn it.
export const THREAT = {
  perSecond: 1 / 190,
  perNest: 1 / 520,        // per living nest, per second
  perCapture: 0.12,        // one-off bump when you take a node
  perNestRazed: 0.35,      // one-off bump when you raze a hive
  max: 24,
};
export const THREAT_PERIOD = 190;      // seconds per threat level at base rate

export const TILE = {
  GRASS: 0, FOREST: 1, WATER: 2, MOUNTAIN: 3, SAND: 4, GOLDORE: 5, STONEORE: 6, PATH: 7, SHALLOW: 8, DECK: 9,
};

// Grimdark palette: ashen moorland, black pines, oily water, bone-dry ash.
export const TILE_INFO = {
  [TILE.DECK]: { walk: true, build: false, color: 0x929f98 },
  [TILE.SHALLOW]: { walk: true, build: false, color: 0x86bfc0 },
  [TILE.GRASS]:    { walk: true,  build: true,  color: 0x5a8a52 },
  [TILE.FOREST]:   { walk: false, build: false, color: 0x35603c }, // woods are walls — hordes funnel around them
  [TILE.WATER]:    { walk: false, build: false, color: 0x3fa0a8 },
  [TILE.MOUNTAIN]: { walk: false, build: false, color: 0xb8b4a6 },
  [TILE.SAND]:     { walk: true,  build: true,  color: 0xb8a878 },
  [TILE.GOLDORE]:  { walk: true,  build: true,  color: 0x9a8448 },
  [TILE.STONEORE]: { walk: true,  build: true,  color: 0x8a9490 },
  [TILE.PATH]:     { walk: true,  build: true,  color: 0x8a7a5e },
};

// ---------- Plots: the city is pre-designed; you buy it to life ----------
// Every plot kind has tiers. Select a plot and pay its price up front; it
// finishes after a short construction timer. `income` pays out on the siege income tick.
// Camps carry `count` + `every`: a squad of `count` every `every` seconds.

export const PLOT_KINDS = {
  motor_pool: MOTOR_POOL,
  airfield: AIRFIELD,
  hq: {
    name: 'The Keep', icon: '🏰',
    tiers: [
      { name: 'The Keep', cost: 0, hp: 5400, income: 10 },
      { name: 'Stone Keep', cost: 56, hp: 6500, income: 24 },
      { name: 'High Keep', cost: 100, hp: 9000, income: 42 },
      { name: 'Citadel Nexus', cost: 220, hp: 14000, income: 70 },
    ],
    desc: 'The heart of the city. If it falls, all is lost. Upgrades add income and armor.',
  },
  house: {
    name: 'House', icon: '🏠',
    tiers: [
      { name: 'Cottage', cost: 12, hp: 300, income: 6 },
      { name: 'House', cost: 18, hp: 420, income: 13 },
      { name: 'Manor', cost: 34, hp: 560, income: 24 },
      { name: 'Arcology', cost: 82, hp: 900, income: 44 },
    ],
    desc: 'Home to taxpaying settlers. Produces gold automatically over time.',
  },
  farm: {
    name: 'Farm', icon: '🌾',
    tiers: [
      { name: 'Field', cost: 8, hp: 240, income: 5 },
      { name: 'Farm', cost: 15, hp: 320, income: 11 },
      { name: 'Hydroponic Estate', cost: 58, hp: 520, income: 24 },
    ],
    desc: 'Cheap early coins from the soil.',
  },
  mill: {
    name: 'Mill', icon: '🌀',
    tiers: [
      { name: 'Windmill', cost: 20, hp: 380, income: 11 },
      { name: 'Great Mill', cost: 34, hp: 500, income: 23 },
      { name: 'Matter Mill', cost: 88, hp: 760, income: 44 },
    ],
    desc: 'Grinds a steady stream of coins.',
  },
  mine: {
    name: 'Gold Mine', icon: '⛏️',
    tiers: [
      { name: 'Gold Mine', cost: 30, hp: 480, income: 18 },
      { name: 'Deep Mine', cost: 48, hp: 640, income: 36 },
      { name: 'Planetary Bore', cost: 120, hp: 980, income: 70 },
    ],
    desc: 'Rich veins, far from safety. The best coins are the hardest to hold.',
  },
  tower: {
    name: 'Tower', icon: '🏹',
    tiers: [
      { name: 'Watchtower', cost: 20, hp: 560, dmg: 14, rof: 1.5, range: 10 },
      { name: 'Guard Tower', cost: 34, hp: 720, dmg: 26, rof: 1.6, range: 11 },
      {
        branch: true, // walk up and choose a doctrine before paying
        options: {
          ballista: { name: 'Ballista Tower', icon: '🎯', cost: 54, hp: 850, dmg: 72, rof: 0.7, range: 15,
            blurb: 'Slow, huge single hits at extreme range. Boss killer.' },
          flame: { name: 'Flame Tower', icon: '🔥', cost: 54, hp: 850, dmg: 13, rof: 1.7, range: 8.5, splash: 2.4,
            blurb: 'Fast burning splash. Melts packed hordes up close.' },
        },
      },
      {
        branch: true, // preserves the chosen doctrine for its capstone
        options: {
          ballista: { name: 'Rail Bastion', icon: '☄️', cost: 145, hp: 1400, dmg: 145, rof: 0.85, range: 18, splash: 0.8,
            blurb: 'A major long-range rail battery for champions and hive sieges.' },
          flame: { name: 'Plasma Crucible', icon: '🌋', cost: 145, hp: 1400, dmg: 29, rof: 2.1, range: 10, splash: 3.4,
            blurb: 'A major plasma capstone that erases packed pressure.' },
        },
      },
    ],
    desc: 'Automated defense. Select a tower and press T (or press T for the nearest one) to change what it shoots first.',
  },
  wall: {
    name: 'Barrier', icon: '🧱',
    perTile: true, // cost scales with segment length — but it's ONE purchase
    tiers: [
      { name: 'Razorwire Fence', cost: 0.75, hp: 220 },
      { name: 'Plasteel Barricade', cost: 1.45, hp: 520 },
      {
        branch: true, // stand at the gate and choose the segment's final form
        options: {
          shock: { name: 'Shock Fence', icon: '⚡', cost: 2.2, hp: 700, zap: 7,
            blurb: 'Electrified — everything chewing it takes damage and slows.' },
          bastion: { name: 'Bastion Wall', icon: '🧱', cost: 2.2, hp: 1400,
            blurb: 'Twice the armor. The dead gnaw a long time.' },
        },
      },
    ],
    desc: 'ONE payment at the gate raises this ENTIRE segment — never piece by piece. Upgrade it the same way; at the top, choose shock or bastion.',
  },
  camp_militia: {
    name: 'Militia Camp', icon: '⚔️',
    unit: 'soldier',
    tiers: [
      { name: 'Militia Camp', cost: 24, hp: 460, count: 2, every: 26 },
      { name: 'War Camp', cost: 44, hp: 600, count: 3, every: 20 },
      { name: 'Legion Foundry', cost: 110, hp: 900, count: 5, every: 16 },
    ],
    desc: 'Sturdy troopers. Musters a fresh squad on a timer, forever.',
  },
  camp_ranger: {
    name: 'Ranger Camp', icon: '🏹',
    unit: 'ranger',
    tiers: [
      { name: 'Ranger Camp', cost: 18, hp: 420, count: 2, every: 22 },
      { name: 'Ranger Lodge', cost: 34, hp: 540, count: 3, every: 17 },
      { name: 'Pathfinder Command', cost: 96, hp: 820, count: 5, every: 14 },
    ],
    desc: 'Fast, quiet scouts. The cheapest steady pressure you can buy.',
  },
  camp_sniper: {
    name: 'Sniper Nest', icon: '🎯',
    unit: 'sniper',
    tiers: [
      { name: 'Sniper Nest', cost: 34, hp: 420, count: 1, every: 30 },
      { name: 'Marksman Hall', cost: 56, hp: 540, count: 2, every: 26 },
      { name: 'Longshot Academy', cost: 132, hp: 820, count: 3, every: 20 },
    ],
    desc: 'Massive damage at extreme range — every shot echoes.',
  },
  kiln: {
    name: 'Kiln', icon: '🔥',
    onNode: true, // only on a clearing you already hold; the fire dies with the yard
    tiers: [
      { name: 'Field Kiln', cost: 20, hp: 340, income: 8,
        blurb: 'Pays gold while the yard is yours. Enemies can walk in from the trees.' },
      { name: 'Fired Kiln', cost: 32, hp: 500, income: 16,
        blurb: 'A hotter fire. Twice the gold, and still outside the walls.' },
    ],
    desc: 'The reason to hold a clearing. It pays gold on its own. Lose the yard and the kiln goes cold.',
  },
  outpost: {
    name: 'Forward Camp', icon: '⛺',
    unit: 'soldier',
    onNode: true, // only fundable on a lane node you already hold
    tiers: [
      { name: 'Forward Camp', cost: 34, hp: 620, count: 2, every: 24, income: 6 },
      { name: 'War Outpost', cost: 58, hp: 900, count: 3, every: 19, income: 12, dmg: 16, rof: 1.0, range: 6.2 },
      { name: 'Lane Bastion', cost: 86, hp: 1250, count: 4, every: 16, income: 16, dmg: 28, rof: 0.9, range: 6.8, splash: 1.1 },
      { name: 'Repair Bastion', cost: 165, hp: 1900, count: 5, every: 14, income: 24, dmg: 42, rof: 1.0, range: 7.2, splash: 1.4,
        repairRadius: 9, repairRate: 32 },
    ],
    desc: 'Raise it at a captured flag from anywhere inside the territory circle. It pays gold and musters troops; upgrades add a palisade, twin towers, heavier fire, and repairs.',
  },
  workshop: {
    name: 'Auto-Workshop', icon: '🔧',
    tiers: [
      { name: 'Repair Depot', cost: 46, hp: 620, repairRadius: 14, repairRate: 18 },
      { name: 'Drone Workshop', cost: 105, hp: 980, repairRadius: 18, repairRate: 42 },
      { name: 'City Fabricator', cost: 190, hp: 1450, repairRadius: 28, repairRate: 78 },
    ],
    desc: 'Automatically repairs damaged structures in range. Upgrade it to cover most of the city.',
  },
  hero_forge: {
    name: 'Hero Forge', icon: '⚛️',
    tiers: [
      { name: 'Hero Armory', cost: 55, hp: 700, heroDmg: 0.12, heroHp: 90, heroCdr: 0.05 },
      { name: 'Augmentation Forge', cost: 125, hp: 1100, heroDmg: 0.25, heroHp: 220, heroCdr: 0.12 },
      { name: 'Ascension Core', cost: 240, hp: 1700, heroDmg: 0.42, heroHp: 420, heroCdr: 0.22 },
    ],
    desc: 'A physical home for hero progression. Each tier upgrades every allied hero.',
  },
};

export const START_GOLD = 58;

export const UNITS = {
  ...COMBINED_ARMS_UNITS,
  ranger: {
    key: 'ranger', name: 'Ranger', icon: '🏹',
    hp: 70, dmg: 7, range: 7, rof: 1.4, speed: 4.6, noise: 6, color: 0x5f9e56,
  },
  soldier: {
    key: 'soldier', name: 'Trooper', icon: '🔫',
    hp: 140, dmg: 16, range: 8, rof: 2.2, speed: 3.4, noise: 16, color: 0x4a7ab8,
  },
  sniper: {
    key: 'sniper', name: 'Sniper', icon: '🎯',
    hp: 90, dmg: 65, range: 14, rof: 0.55, speed: 3.0, noise: 24, color: 0x8a6ac8,
  },
  // Temporary allied units spawned by hero ults (Tiger's clones, Aaron's spirit
  // sentinel) — real `units` entries reusing the same muster/damage/snapshot
  // path as camp troops, just tagged `temp` with a lifespan. These base stats
  // are fallback defaults; the cast that spawns one overrides hp/dmg per rank.
  tiger_clone: {
    key: 'tiger_clone', name: 'Tiger Echo', icon: '🐯',
    hp: 200, dmg: 20, range: 1.9, rof: 1.3, speed: 5.0, noise: 6, color: 0xd8721f, melee: true,
  },
  aaron_spirit: {
    key: 'aaron_spirit', name: 'Astral Sentinel', icon: '👻',
    hp: 220, dmg: 22, range: 8, rof: 0.9, speed: 3.8, noise: 10, color: 0x8fd6ff,
  },
};

// ---------- Base cultures: four defense armies ----------
// A culture is the look of your castle AND the men it musters. Every culture
// fields the same three trades from the same camps (militia / ranger /
// sniper), so building stays Thronefall-simple; what changes is how the
// squads fight. European is the reference line (the plain UNITS stats).
// Overrides are deterministic stat/behaviour keys the sim already reads:
// evadeChance and armor/thorns (damageUnit), splash (unit attacks), range,
// rof, speed. Damage, health and speed stay inside a narrow band of the
// European line — and every culture's trooper still drops a walker in the
// same number of shots — so the difficulty curve holds whichever culture
// the player picks. A slower front line matters as much as the hit points:
// a faster, frailer line runs into the hive blight and never masses.
export const CULTURE_ARMIES = {
  european: {
    name: 'European', banner: 'Star Knights',
    blurb: 'Balanced shield line, steady archers, heavy rail snipers.',
    units: {},
  },
  asian: {
    name: 'Asian', banner: 'Jade Lantern Dynasty',
    blurb: 'Swift glaive guards that slip blows, rapid repeaters, rocket fire-lances that blast packs.',
    units: {
      soldier: { name: 'Glaive Guard', hp: 132, dmg: 16, rof: 2.15, range: 7.7, speed: 3.55, evadeChance: 0.08,
        trait: 'Evades 8% of blows · quick' },
      ranger: { name: 'Repeater Archer', hp: 68, dmg: 6.4, rof: 1.55, range: 6.9, speed: 4.75,
        trait: 'Fast fire, short reach' },
      sniper: { name: 'Fire-Lance', hp: 86, dmg: 56, rof: 0.6, range: 12.5, splash: 1.25,
        trait: 'Rocket splash hits the pack' },
    },
  },
  south_american: {
    name: 'South American', banner: 'Sun Terrace Guard',
    blurb: 'Slow obsidian shieldbearers that wound what bites them, darting jaguar scouts, solar atlatls.',
    units: {
      soldier: { name: 'Obsidian Shieldbearer', hp: 148, dmg: 16, rof: 2.05, range: 7.6, speed: 3.25, armor: 0.08, thorns: 0.22,
        trait: '8% armour · reflects 22% of melee' },
      ranger: { name: 'Jaguar Scout', hp: 72, dmg: 6.8, rof: 1.48, range: 7.2, speed: 5.1,
        trait: 'Fast runners, longer darts' },
      sniper: { name: 'Solar Atlatl', hp: 92, dmg: 60, rof: 0.56, range: 13.2, splash: 0.7, armor: 0.06,
        trait: 'Sturdy, small splash' },
    },
  },
  middle_eastern: {
    name: 'Middle Eastern', banner: 'Mirage Court',
    blurb: 'Hard-hitting long-reach lancers, fast dune riders, astrolabe longguns with the longest sight.',
    units: {
      soldier: { name: 'Mirage Lancer', hp: 136, dmg: 16, rof: 2.15, range: 8.3, speed: 3.55,
        trait: 'Long reach, steady line' },
      ranger: { name: 'Dune Rider', hp: 68, dmg: 7, rof: 1.42, range: 7.6, speed: 5.15,
        trait: 'Mounted: fastest runners' },
      sniper: { name: 'Astrolabe Longgun', hp: 86, dmg: 66, rof: 0.52, range: 15.5, speed: 3.0,
        trait: 'Longest range in the game' },
    },
  },
};
export const DEFAULT_CULTURE = 'european';
export function cultureKey(key) {
  return typeof key === 'string' && Object.hasOwn(CULTURE_ARMIES, key) ? key : DEFAULT_CULTURE;
}
const _armyDefs = new Map();
// The unit definition a culture musters for a trade (cached, frozen shape).
export function unitDefFor(culture, key) {
  const base = UNITS[key];
  if (!base) return base;
  const army = CULTURE_ARMIES[cultureKey(culture)];
  const o = army.units[key];
  if (!o) return base;
  const id = `${cultureKey(culture)}:${key}`;
  if (!_armyDefs.has(id)) _armyDefs.set(id, { ...base, ...o, culture: cultureKey(culture) });
  return _armyDefs.get(id);
}

// ---------- The horde: roles, not stat blocks ----------
// Every entry asks the player a DIFFERENT question. `ranged` outranges walls,
// `burrow` walks through them, `siege` ignores your army entirely, and `call`
// makes everything nearby worse until you kill it.
export const ZOMBIES = {
  walker:  { hp: 32,  dmg: 5,  speed: 1.15, chase: 2.3, color: 0x86c24e, scale: 1.0,  score: 1 },
  runner:  { hp: 26,  dmg: 4,  speed: 1.7,  chase: 4.2, color: 0xd0c052, scale: 0.92, score: 2 },
  // A low, many-legged bug that only comes in surges (a level's kitWaves):
  // weak alone, it heaps at the walls and climbs them on its own dead.
  skitter: { hp: 20, dmg: 2, speed: 1.75, chase: 3.6, color: 0x9a6a3e, scale: 0.9, score: 1,
    desc: 'Comes from every side. Heaps against the walls; once the pile reaches the deck it climbs over.' },
  // Bone and bulk. Fire renders it; shock earths out through all that meat.
  brute:   { hp: 420, dmg: 26, speed: 0.85, chase: 1.6, color: 0xa060d8, scale: 1.75, score: 8,
    resist: { thermal: -0.25, shock: 0.3 }, desc: 'Winds up a heavy ground smash. Step out or interrupt it.' },
  spitter: {
    hp: 42, dmg: 11, speed: 1.05, chase: 1.95, color: 0xc9d84e, scale: 1.05, score: 3,
    ranged: 8.5, rof: 0.5,
    resist: { thermal: -0.2 },
    desc: 'Lobs acid at your position. Leave the marked ground; intercept it before it shells your walls.',
  },
  burrower: {
    hp: 58, dmg: 12, speed: 1.2, chase: 2.5, color: 0x8a6ad0, scale: 0.98, score: 4,
    burrow: true,
    desc: 'Tunnels under barriers and surfaces inside the rampart.',
  },
  sieger: {
    hp: 320, dmg: 36, speed: 0.8, chase: 1.5, color: 0xd0762e, scale: 1.6, score: 7,
    siege: true,
    // Plated for the walk in. Shock finds the seams; kinetic mostly does not.
    resist: { kinetic: 0.3, shock: -0.3 },
    desc: 'Walks past your army and eats your buildings. Intercept it.',
  },
  caller: {
    hp: 96, dmg: 6, speed: 1.25, chase: 2.4, color: 0x4ec9a8, scale: 1.18, score: 6,
    call: { radius: 8.5, dmg: 0.4, speed: 0.3 },
    // Whatever is doing the goading is barely here. Void unmakes it.
    resist: { void: -0.35, kinetic: 0.2 },
    desc: 'Goads everything nearby into a frenzy. Kill it first.',
  },
  breaker: {
    name: 'Armored Breaker', hp: 205, dmg: 30, speed: 0.82, chase: 1.62,
    color: 0xf0814e, scale: 1.48, score: 8, siege: true,
    resist: { kinetic: 0.44, shock: -0.35 },
    desc: 'Braces before smashing fortifications. Siege tanks can break its armor.',
  },
  brood: {
    name: 'Flying Brood', hp: 78, dmg: 12, speed: 2.2, chase: 4.05,
    color: 0xa77cdf, scale: 1.05, score: 5, air: true, airHeight: 3.2, antiAir: true,
    ranged: 2.35, rof: 0.9,
    desc: 'Flies over barriers and hunts aircraft. Anti-air squads can stop its dive.',
  },
  spore: {
    name: 'Spore Launcher', hp: 105, dmg: 21, speed: 0.92, chase: 1.72,
    color: 0xd9d653, scale: 1.26, score: 6, antiAir: true, airOnly: true,
    ranged: 13, rof: 0.62,
    desc: 'Launches long-range spores at aircraft. Ground troops can close on it.',
  },
};

// Tower targeting doctrine — the free tactical toggle (select a tower and press T).
export const TOWER_PRIORITY = [
  { key: 'nearest', name: 'Nearest', icon: '🎯', desc: 'Shoots whatever is closest.' },
  { key: 'strongest', name: 'Strongest', icon: '💀', desc: 'Shoots the biggest health pool in range.' },
  { key: 'siege', name: 'Siege first', icon: '🏚️', desc: 'Prioritises building-killers, then the nearest.' },
  { key: 'ranged', name: 'Ranged first', icon: '🧪', desc: 'Prioritises spitters and callers, then the nearest.' },
];

// ---------- Hive production: the enemy's economy ----------
// A living nest musters a squad on a timer. Both the timer and the squad get
// worse as Threat climbs, so the pressure curve is a consequence, not a script.

export function hiveInterval(threat) {
  // One hive must outproduce one human camp. The colony wins by taking ground,
  // stacking several producers, and destroying nests — never by waiting for a
  // single barracks to match the dead. Production ends only with the nest.
  return Math.max(5, 9 - threat * 0.18);
}

export function hiveSquad(threat, mult, mixThreat = threat) {
  // Size follows the real Threat clock. `mixThreat` can run ahead on a later
  // map so the next horde role shows up a little sooner without also inflating
  // the body count. Growth is linear and modest: a long siege gets harder,
  // it does not become a different game.
  const size = Math.max(3, Math.round((5 + threat * 0.72) * mult));
  const t = Number.isFinite(mixThreat) ? mixThreat : threat;
  const runner   = t >= 2 ? Math.min(0.26, 0.060 * (t - 1)) : 0;
  const spitter  = t >= 3 ? Math.min(0.15, 0.035 * (t - 2)) : 0;
  const caller   = t >= 4 ? Math.min(0.06, 0.015 * (t - 3)) : 0;
  const brute    = t >= 5 ? Math.min(0.09, 0.018 * (t - 4)) : 0;
  const sieger   = t >= 6 ? Math.min(0.10, 0.020 * (t - 5)) : 0;
  const burrower = t >= 7 ? Math.min(0.09, 0.020 * (t - 6)) : 0;
  const rest = runner + spitter + caller + brute + sieger + burrower;
  const walker = Math.max(0.12, 1 - rest);
  return { size, types: { walker, runner, spitter, caller, brute, sieger, burrower } };
}

// Horde bodies hit harder on later maps, and only once Threat is up. The
// opening is the same fight everywhere — a damage bonus from the first
// walker is what used to collapse a colony before it had an army. Health
// stays on the authored stat block so a trooper's shot-count against a
// walker does not flip between maps. Labyrinth hordes stay authored.
export function hordeDamageScale(level, mode = 'campaign', threat = 0) {
  if (mode === 'labyrinth' || level?.labyrinth) return 1;
  const idx = LEVELS.findIndex((l) => l.id === (level?.balanceLevel ?? level?.id));
  const step = idx >= 0 ? idx : Math.min(8, Math.max(0, (level?.id | 0) - 1));
  const ramp = Math.max(0, Math.min(1, (threat - 2) / 8));
  return 1 + step * 0.09 * ramp;
}

// The wave that walks in with the champion once every hive is razed. It
// closes the map. The first three Earth maps get a short escort; Barrow
// Hills and the Black Vale get a real army, so the champion is the fight.
// Galaxy worlds continue from the Black Vale count. The labyrinth keeps
// its own finale.
export function bossWaveCount(level, diffMult = 1) {
  const idx = LEVELS.findIndex((l) => l.id === (level?.balanceLevel ?? level?.id));
  // Earth: a small closer on the first maps, then a real army on the last
  // two so the champion is the fight and not a victory lap.
  const earth = [20, 26, 34, 70, 86];
  const step = idx >= 0 ? idx : Math.min(8, Math.max(0, (level?.id | 0) - 1));
  const base = idx >= 0 ? earth[idx] : Math.round(86 * (1.12 ** Math.max(0, step - 4)));
  const mult = Number.isFinite(diffMult) && diffMult > 0 ? diffMult : 1;
  return Math.max(8, Math.round(base * mult));
}

// Every whole Threat level, every hive musters at once. This is the drumbeat
// that replaced nightfall.
export const SURGE_MULT = 2.0;

// ---------- Heroes ----------
// You steer. The weapon fires itself. An aura hums. Vanguard keeps one special.
// Alexander, Tiger and Aaron carry four slots: Q, W, E, and an R ultimate.
// Those slots spend mana and cooldowns inside the simulation. Rank comes from
// upgrade points, never from the wall clock.

// A hero's ladder runs to 100. The first ten levels are exactly what they
// always were — the campaign is paced against them — and everything past ten is
// the long tail a persistent hero grinds out over many runs. At ~150 XP a
// minute, level 100 is about 350k XP: dozens of hours, which is the point.
export const HERO_MAX_LEVEL = 100;
export const XP_RADIUS = 14;                       // hero earns XP for kills nearby
export const xpForLevel = (lvl) => 80 + 70 * (lvl - 1);   // XP to go from lvl -> lvl+1

// Stat growth tapers after the campaign band. Paying full levelHp/levelDmg for
// ninety-nine levels would hand a grinder a hero with thirteen times the damage
// the game is balanced around; a quarter-rate tail keeps the ladder worth
// climbing without turning the campaign into a walkover.
export const HERO_FULL_GROWTH_LEVEL = 10;
export const HERO_LATE_GROWTH_SCALE = 0.25;
// How many levels' worth of stat growth a hero of this level has earned.
export function heroGrowthUnits(level) {
  const lvl = Math.max(1, Math.min(HERO_MAX_LEVEL, level | 0));
  const full = Math.min(lvl, HERO_FULL_GROWTH_LEVEL) - 1;
  const late = Math.max(0, lvl - HERO_FULL_GROWTH_LEVEL);
  return full + late * HERO_LATE_GROWTH_SCALE;
}

export const HERO_UPGRADE_KEYS = ['aura', 'passive1', 'passive2', 'ult'];
export const HERO_UPGRADE_MAX = 3;
// The choice budget does NOT grow with the ladder. Four branches at rank 3 is
// twelve ranks and a hero only ever earns nine points, so something always goes
// unbought — that tension is the hero build, and levels past it are stats.
export const HERO_UPGRADE_POINT_CAP = 9;

export function normalizeHeroUpgrades(upgrades = {}) {
  const out = {};
  for (const key of HERO_UPGRADE_KEYS) {
    const raw = Number(upgrades[key]) || 0;
    out[key] = Math.max(0, Math.min(HERO_UPGRADE_MAX, raw | 0));
  }
  return out;
}

export function heroUpgradePoints(level) {
  return Math.max(0, Math.min(HERO_UPGRADE_POINT_CAP, (level | 0) - 1));
}

export function heroSpentUpgrades(upgrades = {}) {
  const u = normalizeHeroUpgrades(upgrades);
  return HERO_UPGRADE_KEYS.reduce((sum, key) => sum + u[key], 0);
}

export function heroUnspentUpgrades(level, upgrades = {}) {
  return Math.max(0, heroUpgradePoints(level) - heroSpentUpgrades(upgrades));
}

export const abilityRank = (lvl, upgrades = null) => upgrades
  ? Math.min(3, 1 + normalizeHeroUpgrades(upgrades).ult)
  : (lvl >= 7 ? 3 : lvl >= 4 ? 2 : 1);

export const HEROES = {
  scott: {
    key: 'scott', name: 'Scott English', icon: '💥', color: 0xb32020, trim: 0xf4f1e8,
    tagline: 'Short range. Every trigger-pull is a verdict.',
    hp: 480, dmg: 62, range: 4.5, rof: 0.55, speed: 4.3, noise: 8,
    levelHp: 46, levelDmg: 8, regen: 3.0, shotgun: true, splash: 1.7, two_handed: true,
    aura: {
      key: 'gravity', name: 'Heavy Gravity', icon: '🪐', radius: 5.5, slow: 0.65, color: 0x7a9cf0,
      desc: 'Space itself thickens around Scott — the dead crawl 35% slower in his field.',
    },
    ability: {
      key: 'hammer', name: 'Gravity Hammer', icon: '🔨', cd: 13,
      cast: 'aoeDmg', radius: 3.6, dmg: [350, 550, 800], stun: [0.8, 1.0, 1.3],
      desc: 'Scott swings the gravity maul in a full circle — one cataclysmic blow, ten times the shotgun, everything close is paste.',
    },
    passives: [
      { key: 'scattercore', name: 'Scatter Core', icon: '🔩', mods: { dmg: 0.12, rof: 0.08 }, desc: 'Shotgun damage and reload speed.' },
      { key: 'siegeplate', name: 'Siege Plate', icon: '🛡️', mods: { hp: 90, regen: 0.7 }, desc: 'More health and in-combat regeneration.' },
    ],
  },
  alexander: {
    key: 'alexander', name: 'Alexander Thomas', icon: '🌿', color: 0x2f8f46, trim: 0xf3c53d,
    tagline: 'Ranged carry. Rifle shots hit harder with distance.',
    hp: 340, dmg: 36, range: 11.5, rof: 1.3, speed: 4.5, noise: 16,
    levelHp: 32, levelDmg: 4.6, regen: 2.0,
    mana: 380, manaRegen: 4, resource: 'Focus',
    distanceDamage: 0.018, two_handed: true,
    aura: {
      key: 'nanites', name: 'Nanite Swarm', icon: '🧬', radius: 5.5, regen: 6, color: 0x59c8b8,
      desc: 'A cloud of repair nanites knits the wounds of nearby troops and heroes (+6 hp/s).',
    },
    abilities: [
      {
        key: 'trueflight', name: 'Trueflight', icon: '🎯', spell: 'bolt', target: 'enemy',
        cd: [6, 5.5, 5], mana: [50, 55, 60], range: 13, delay: 0.12,
        damage: [84, 126, 176], stun: [0.15, 0.2, 0.25], types: { kinetic: 1 }, color: 0xf3c53d,
        desc: 'A precise shot at one visible enemy. It staggers them on the way in.',
      },
      {
        key: 'grenade', name: 'Kickback Charge', icon: '💣', cast: 'grenade',
        cd: 11, mana: 65, radius: 4, range: 5, hop: 3.2,
        dmg: [72, 112, 158], knock: [2.2, 2.8, 3.4], stun: [0.55, 0.65, 0.75],
        desc: 'Lob a concussion charge and hop backward. The blast flings the dead away and gives the rifle its range back.',
      },
      {
        key: 'glass_sight', name: 'Glass Sight', icon: '🔭', spell: 'aim', target: 'self',
        cd: [16, 14, 12], mana: 40, duration: 4, rangeBonus: [2, 2.5, 3], attackSpeed: [0.35, 0.5, 0.65],
        desc: 'For four seconds, attacks reach farther and fire faster. Movement drops to 35% while the sight is up.',
      },
      {
        key: 'meridian', name: 'Meridian', icon: '✦', spell: 'bolt', target: 'enemy', channel: true,
        cd: [48, 42, 36], mana: [130, 150, 170], range: 16, delay: 1.35,
        damage: [280, 400, 540], stun: 0.35, types: { kinetic: 1 }, color: 0xf3c53d,
        desc: 'Stand still and line up one visible enemy. Moving cancels the shot. It lands as one heavy hit.',
      },
    ],
    passives: [
      { key: 'deadeye', name: 'Deadeye Optics', icon: '🎯', mods: { dmg: 0.10, range: 0.55 }, desc: 'Rifle damage and attack range.' },
      { key: 'fieldkit', name: 'Field Kit', icon: '🧪', mods: { regen: 0.8, cdr: 0.06 }, desc: 'More self-repair and faster special recharge.' },
    ],
  },
  danny: {
    key: 'danny', name: 'Daniel Donovan', icon: '🗡️', color: 0x2468c9, trim: 0x111318,
    tagline: 'Long range. Now you see him. They never do.',
    hp: 290, dmg: 34, range: 13, rof: 1.1, speed: 4.6, noise: 12,
    levelHp: 27, levelDmg: 5, regen: 2.0, two_handed: true,
    aura: {
      key: 'siphon', name: 'Nutrient Siphon', icon: '💀', radius: 5.5, drain: 5, leech: 0.5, color: 0x7fd85e,
      desc: 'A necrotic field wicks the juices out of the dead near Daniel (5 hp/s) and feeds them back to him.',
    },
    ability: {
      key: 'weave', name: 'The Weave', icon: '🕸️', cd: 12,
      cast: 'weave', dur: [3, 4, 5], dmg: [50, 85, 130], speed: 1.6,
      desc: 'Daniel slips between the threads of the world — invisible, untouchable, walking THROUGH the dead and cutting every one he passes.',
    },
    passives: [
      { key: 'ghostmotor', name: 'Ghost Motor', icon: '👟', mods: { speed: 0.08, rof: 0.08 }, desc: 'Move speed and fire rate.' },
      { key: 'needlesight', name: 'Needle Sight', icon: '🪡', mods: { dmg: 0.10, range: 0.5 }, desc: 'Precision damage and attack range.' },
    ],
  },
  turtle: {
    key: 'turtle', name: 'Turtle Voss', icon: '🐢', color: 0x3f6b5e, trim: 0xb8ae86,
    tagline: 'Melee. Nothing gets past him twice.',
    hp: 640, dmg: 34, range: 1.8, rof: 0.9, speed: 3.6, noise: 8,
    levelHp: 58, levelDmg: 4, regen: 3.6, melee: true,
    armor: 0.16, thorns: 0.22,
    aura: {
      key: 'bulwark', name: 'Bulwark Field', icon: '🛡️', radius: 5.5, armor: 0.15, color: 0x8fd0ff,
      desc: 'A standing wave of plating hardens the air around Turtle — nearby troops shrug off 15% more of every hit.',
    },
    ability: {
      key: 'fortify', name: 'Last Stand', icon: '🐢', cd: 12,
      cast: 'fortify', radius: 7, dur: [3, 4, 5], armor: [0.30, 0.45, 0.60], thorns: [0.25, 0.40, 0.55],
      desc: 'Turtle plants his feet and roars — armor and thorns spike, and every zombie in earshot forgets there is anyone else on the field.',
    },
    passives: [
      { key: 'plating', name: 'Reactive Plating', icon: '🔩', mods: { hp: 110, armor: 0.05 }, desc: 'More max health and a harder shell.' },
      { key: 'ironwill', name: 'Iron Will', icon: '🦾', mods: { thorns: 0.08, regen: 1.0 }, desc: 'Thorns reflect harder, and he mends faster between hits.' },
    ],
  },
  john: {
    key: 'john', name: 'John Marlowe', icon: '🐼', color: 0x3a3a3f, trim: 0xf0ece0,
    tagline: 'Melee. Falls down. Gets up meaner.',
    hp: 430, dmg: 46, range: 1.9, rof: 1.0, speed: 4.4, noise: 9,
    levelHp: 40, levelDmg: 6, regen: 2.6, melee: true,
    critChance: 0.20, critMult: 2.2, evadeChance: 0.15,
    aura: {
      key: 'bravado', name: 'Reckless Bravado', icon: '🍶', radius: 5, crit: 0.15, color: 0xffb347,
      desc: "John fights like the bar is about to close, and it's contagious — nearby troops swing wilder and land more crits.",
    },
    ability: {
      key: 'brew', name: 'Last Call', icon: '🍻', cd: 12,
      cast: 'brew', radius: 4.2, dur: [4, 5, 6], slow: [0.40, 0.50, 0.60], dmg: [75, 115, 165],
      desc: "John cracks a keg open on the crowd — the blast splashes them, and the puddle that's left staggers and slows anyone still standing in it.",
    },
    passives: [
      { key: 'liquidcourage', name: 'Liquid Courage', icon: '🍺', mods: { critChance: 0.06, dmg: 0.06 }, desc: 'Bigger hits, more of them crits.' },
      { key: 'wobblestep', name: 'Wobble Step', icon: '👣', mods: { evadeChance: 0.06, speed: 0.06 }, desc: 'Harder to pin down, faster on his feet.' },
    ],
  },
  tiger: {
    key: 'tiger', name: 'Tiger Reyes', icon: '🐯', color: 0xd8721f, trim: 0x1c1a18,
    tagline: 'Warp caster. He bends a crowd, then breaks it.',
    hp: 360, dmg: 24, range: 7.5, rof: 1.05, speed: 4.6, noise: 12,
    levelHp: 34, levelDmg: 3.4, regen: 2.2,
    mana: 520, manaRegen: 5.2, resource: 'Strain',
    aura: {
      key: 'instinct', name: "Hunter's Instinct", icon: '🐾', radius: 5.5, dmgMult: 0.12, color: 0xffa64d,
      desc: 'The warp around Tiger makes nearby troops hit harder.',
    },
    abilities: [
      {
        key: 'rift_lance', name: 'Rift Lance', icon: '☄️', spell: 'wave', target: 'point',
        cd: [8, 7, 6], mana: [75, 85, 95], range: 12, radius: 1.55, speed: 15,
        damage: [64, 98, 142], types: { shock: 1 }, color: 0xd8721f,
        desc: 'Aim a travelling rift. Each enemy along the line is hit once.',
      },
      {
        key: 'stillpoint', name: 'Stillpoint', icon: '◎', spell: 'blast', target: 'point',
        cd: [12, 11, 9], mana: [90, 100, 115], range: 9, radius: 2.6, delay: 0.55,
        stun: [1.15, 1.45, 1.75], damage: [52, 80, 116], types: { shock: 1 }, color: 0xffd27a,
        desc: 'Aim a delayed burst. Enemies still inside when it opens are damaged and stunned.',
      },
      {
        key: 'dread_well', name: 'Dread Well', icon: '🌀', spell: 'zone', target: 'point',
        cd: [14, 13, 11], mana: [80, 90, 100], range: 10, radius: 3.6, delay: 0.25, duration: 6,
        damage: [12, 16, 22], slow: 0.58, types: { shock: 1 }, color: 0x6a4fae,
        desc: 'Aim a well that slows and wears down enemies who stay inside it.',
      },
      {
        key: 'unmake', name: 'Unmake', icon: '✴️', spell: 'blast', target: 'point',
        cd: [55, 48, 42], mana: [160, 190, 220], range: 10, radius: 3.8, delay: 0.7,
        stun: [1.5, 1.8, 2.2], damage: [180, 260, 350], types: { shock: 1 }, color: 0xfff1c9,
        desc: 'Aim a slow collapse. The burst damages and stuns everything still in the circle.',
      },
    ],
    passives: [
      { key: 'attunement', name: 'Rift Attunement', icon: '✴️', mods: { dmg: 0.08, cdr: 0.04 }, desc: 'More warp damage and a shorter recovery between casts.' },
      { key: 'strainwell', name: 'Strain Well', icon: '🔋', mods: { regen: 0.8, hp: 40 }, desc: 'More health and steadier recovery between fights.' },
    ],
  },
  aaron: {
    key: 'aaron', name: 'Aaron Whitlock', icon: '🔮', color: 0x6a4fae, trim: 0xf0d060,
    tagline: 'Support summoner. He mends the line and fills it.',
    hp: 330, dmg: 24, range: 10, rof: 1.0, speed: 4.4, noise: 14,
    levelHp: 30, levelDmg: 3.2, regen: 2.4,
    mana: 480, manaRegen: 5, resource: 'Conviction',
    aura: {
      key: 'ward', name: 'Warding Field', icon: '✨', radius: 6.5, regen: 5, haste: 0.22, color: 0x8fd6ff,
      desc: 'A shimmering ward keeps nearby allies mended (+5 hp/s) and quickens their hands (+22% attack rate).',
    },
    abilities: [
      {
        key: 'summon', name: 'Astral Sentinel', icon: '👻', cast: 'summon',
        cd: 16, mana: 85, dur: [22, 26, 32], hp: [280, 360, 460], dmg: [28, 38, 50],
        desc: 'Call one spirit sentinel. Casting again replaces the one already fighting.',
      },
      {
        key: 'mending_pulse', name: 'Mending Pulse', icon: '✚', spell: 'mend', target: 'self',
        cd: [9, 8, 7], mana: [60, 70, 80], radius: 6.5, heal: [58, 84, 116], color: 0xb7f0c8,
        desc: 'Mend yourself and every ally standing near you.',
      },
      {
        key: 'still_ward', name: 'Still Ward', icon: '✨', spell: 'ward', target: 'point',
        cd: [18, 16, 14], mana: [75, 85, 95], range: 10, radius: 4.2, delay: 0.2, duration: 8,
        slow: 0.62, heal: [10, 13, 17], damage: [6, 8, 11], types: { shock: 1 }, color: 0x8fd6ff,
        desc: 'Aim a ward. Allies inside recover over time. Enemies inside are slowed and worn down.',
      },
      {
        key: 'choir', name: 'Choir', icon: '🕊️', cast: 'choir',
        cd: [60, 54, 48], mana: [140, 170, 200], radius: 7,
        heal: [72, 104, 144], dur: [16, 18, 22], hp: [360, 440, 540], dmg: [36, 46, 58],
        desc: 'Replace your sentinel with two greater spirits and mend every ally near you.',
      },
    ],
    passives: [
      {
        key: 'aegisward', name: 'Aegis Ward', icon: '🛡️', mods: { auraR: 0.06 },
        proc: { key: 'wardshield', kind: 'shield', every: [8, 6.5, 5], amount: [60, 100, 140] },
        desc: 'Periodically shields the most wounded ally near him.',
      },
      { key: 'focuslens', name: 'Focus Lens', icon: '🔭', mods: { range: 0.5, dmg: 0.10 }, desc: 'More range and a little more punch.' },
    ],
  },
};

for (const key of ['alexander', 'aaron', 'tiger']) HEROES[key].ability = HEROES[key].abilities[0];

HEROES.lina = LINA_KIT;
HEROES.sniper = SNIPER_KIT;
HEROES.axe = AXE_KIT;
HEROES.sven = SVEN_KIT;
HEROES.tynor = TYNOR_KIT;
HEROES.nightshed = NIGHTSHED_KIT;
HEROES.draco = DRACO_KIT;
Object.assign(HEROES, CAPTAIN_KITS);

// Coin drops. Coins are no longer paid by the calendar — income is credited
// automatically and physical coins fall from combat and conquest only.
export const DROPS = {
  enemyCoins: 1, bruteCoins: 5, bossCoins: 20, nodeCoins: 18, nestCoins: 40,
};

// ---------- Items: WC3-style persistent gear ----------

export const ITEMS = {
  // Hero gear (quest rewards)
  targeting_optic: { name: 'Targeting Optic', icon: '🔭', kind: 'hero', dmg: 0.20, desc: '+20% attack damage.' },
  blast_padding: { name: 'Blast Padding', icon: '🦺', kind: 'hero', hp: 120, desc: '+120 max HP.' },
  servo_legs: { name: 'Servo Legs', icon: '🦿', kind: 'hero', speed: 0.10, desc: '+10% move speed.' },
  magnet_gauntlet: { name: 'Magnet Gauntlet', icon: '🧲', kind: 'hero', magnet: 2, desc: 'Coins leap to you from 2 tiles further.' },
  stim_rig: { name: 'Stim Rig', icon: '⚡', kind: 'hero', rof: 0.15, desc: '+15% attack rate.' },
  medicae: { name: 'Medicae Implant', icon: '💉', kind: 'hero', regen: 3, desc: '+3 HP/s regeneration.' },
  aura_amp: { name: 'Aura Amplifier', icon: '📡', kind: 'hero', auraR: 0.4, desc: '+40% aura radius.' },
  reactor_core: { name: 'Reactor Core', icon: '⚛️', kind: 'hero', cdr: 0.25, desc: 'Special recharges 25% faster.' },
  void_shard: { name: 'Void Shard', icon: '🔮', kind: 'hero', dmg: 0.35, desc: '+35% attack damage. It hums.' },
  chrono_loop: { name: 'Chrono Loop', icon: '⏳', kind: 'hero', cdr: 0.2, rof: 0.1, desc: 'Special -20% cooldown, +10% attack rate.' },
  // Boss signatures (dropped on first campaign kill)
  butchers_cleaver: { name: "Butcher's Cleaver", icon: '🔪', kind: 'hero', dmg: 0.25, desc: '+25% attack damage. Still warm.' },
  broodmother_heart: { name: "Broodmother's Heart", icon: '🫀', kind: 'hero', regen: 4, desc: '+4 HP/s. It still beats.' },
  shrieker_lung: { name: "Shrieker's Lung", icon: '🫁', kind: 'hero', auraR: 0.5, desc: '+50% aura radius.' },
  gravelord_plate: { name: "Gravelord's Plate", icon: '🛡️', kind: 'hero', hp: 200, desc: '+200 max HP.' },
  zillion_eye: { name: "The Zillion's Eye", icon: '👁️', kind: 'hero', cdr: 0.3, dmg: 0.1, desc: 'Special -30% cooldown, +10% damage.' },
  // Field finds — what the frontier itself is hiding. Weaker than quest gear,
  // but you can be carrying it ten seconds into a run, and it is the only gear
  // that grows during a survival run.
  worn_scope: { name: 'Worn Scope', icon: '🔭', kind: 'field', dmg: 0.10, desc: '+10% attack damage.' },
  flak_vest: { name: 'Flak Vest', icon: '🦺', kind: 'field', hp: 70, desc: '+70 max HP.' },
  runner_boots: { name: 'Runner Boots', icon: '👢', kind: 'field', speed: 0.07, desc: '+7% move speed.' },
  coin_lure: { name: 'Coin Lure', icon: '🧲', kind: 'field', magnet: 1, desc: 'Coins leap to you from 1 tile further.' },
  field_stim: { name: 'Field Stim', icon: '💊', kind: 'field', rof: 0.10, desc: '+10% attack rate.' },
  bandage_roll: { name: 'Bandage Roll', icon: '🩹', kind: 'field', regen: 1.5, desc: '+1.5 HP/s regeneration.' },
  ration_tin: { name: 'Ration Tin', icon: '🥫', kind: 'field', hp: 45, regen: 0.8, desc: '+45 max HP, +0.8 HP/s.' },
  oath_blade: { name: 'Oath Blade', icon: '🗡️', kind: 'field', dmg: 0.22, desc: '+22% attack damage. Someone swore on it.' },
  pilgrim_plate: { name: 'Pilgrim Plate', icon: '🛡️', kind: 'field', hp: 160, desc: '+160 max HP. Dented all over.' },
  quickfire_rig: { name: 'Quickfire Rig', icon: '⚙️', kind: 'field', rof: 0.16, cdr: 0.10, desc: '+16% attack rate, special recharges 10% faster.' },
  lodestone: { name: 'Lodestone', icon: '🧭', kind: 'field', magnet: 2, speed: 0.05, desc: 'Coins leap 2 tiles further, +5% move speed.' },
  war_horn: { name: 'War Horn', icon: '📯', kind: 'field', auraR: 0.3, troopDmg: 0.1, desc: '+30% aura radius, troops +10% damage.' },
  // Labyrinth blessings — the pick-1-of-3 boons a cleared chamber offers.
  // Chunkier than field finds on purpose: a labyrinth hero has no city, no
  // army and no towers, so the blessings ARE the build. Never in loot pools,
  // never in packs — they exist for one run and die with it.
  blessing_rampart: { name: 'Blessing of the Rampart', icon: '🧱', kind: 'blessing', hp: 180, desc: '+180 max HP. Be your own wall.' },
  blessing_ichor: { name: 'Blessing of Ichor', icon: '🩸', kind: 'blessing', regen: 4, desc: '+4 HP/s. The wounds close on their own.' },
  blessing_fangs: { name: 'Blessing of Fangs', icon: '🦷', kind: 'blessing', dmg: 0.3, desc: '+30% attack damage.' },
  blessing_trigger: { name: 'Blessing of the Trigger', icon: '🫰', kind: 'blessing', rof: 0.25, desc: '+25% attack rate.' },
  blessing_longsight: { name: 'Blessing of Longsight', icon: '👁️‍🗨️', kind: 'blessing', range: 2, desc: '+2 attack range.' },
  blessing_fleet: { name: 'Blessing of the Fleet', icon: '💨', kind: 'blessing', speed: 0.15, desc: '+15% move speed.' },
  blessing_focus: { name: 'Blessing of Focus', icon: '🧘', kind: 'blessing', cdr: 0.3, desc: 'Special recharges 30% faster.' },
  blessing_beacon: { name: 'Blessing of the Beacon', icon: '🔆', kind: 'blessing', auraR: 0.5, desc: '+50% aura radius.' },
  blessing_greed: { name: 'Blessing of Greed', icon: '🪙', kind: 'blessing', magnet: 3, desc: 'Coins leap to you from 3 tiles further.' },
  blessing_bulwark: { name: 'Blessing of the Bulwark', icon: '🛡️', kind: 'blessing', hp: 100, regen: 1.5, desc: '+100 max HP, +1.5 HP/s.' },
  blessing_frenzy: { name: 'Blessing of Frenzy', icon: '🌪️', kind: 'blessing', rof: 0.15, speed: 0.08, desc: '+15% attack rate, +8% move speed.' },
  blessing_execution: { name: 'Blessing of Execution', icon: '⚔️', kind: 'blessing', dmg: 0.18, cdr: 0.12, desc: '+18% damage, special recharges 12% faster.' },
  // Town relics (the civilization's treasures — help every city you found)
  masonry_codex: { name: 'Masonry Codex', icon: '📜', kind: 'relic', buildingHp: 0.25, desc: 'All structures +25% HP.' },
  tithe_ledger: { name: 'Tithe Ledger', icon: '📒', kind: 'relic', income: 0.2, desc: 'Income +20%.' },
  banner_keep: { name: 'Banner of the Keep', icon: '🚩', kind: 'relic', troopDmg: 0.2, desc: 'Troops +20% damage.' },
  ballistics_manual: { name: 'Ballistics Manual', icon: '📘', kind: 'relic', towerDmg: 0.2, desc: 'Towers +20% damage.' },
  warlord_crest: { name: "Warlord's Crest", icon: '🏵️', kind: 'relic', troopDmg: 0.15, towerDmg: 0.15, desc: 'Troops and towers +15% damage.' },
};

export const BOSS_DROPS = { 1: 'butchers_cleaver', 2: 'broodmother_heart', 3: 'shrieker_lung', 4: 'gravelord_plate', 5: 'zillion_eye' };

// What the map hides, and what the hero can carry off it.
export const FIELD_LOOT = {
  common: ['worn_scope', 'flak_vest', 'runner_boots', 'coin_lure', 'field_stim', 'bandage_roll', 'ration_tin'],
  rare: ['oath_blade', 'pilgrim_plate', 'quickfire_rig', 'lodestone', 'war_horn'],
};
export const BLESSING_KEYS = Object.keys(ITEMS).filter((k) => ITEMS[k].kind === 'blessing');
export const PACK_SLOTS = 4;          // how much a hero can carry off the field
export const LOOT_PICKUP_RADIUS = 1.6; // walk over it and it is yours
export const LOOT_REVEAL_RADIUS = 7;   // how close before you spot a hidden cache
export const LOOT_DROP_COOLDOWN = 2.5; // seconds before a dropped item can be picked up again

// The stat vocabulary lives in `items.js` so the gear layer and the authored
// table cannot drift apart. One list, one source.
export const MOD_KEYS = GEAR_MOD_KEYS;
export {
  rollLootKey, rollLootKeyForSlot, worldItemLevel, itemLines,
  DAMAGE_TYPES, DAMAGE_TYPE_INFO, RESIST_CAP, VOID_ARMOR_SHARE, ATTRIBUTES,
  WEAPON_SETS, setSlots, EQUIP_SLOTS, equippedKeys, slotsForPool, latticeMods, latticeDoctrines,
} from './items.js';

// Two kinds of key reach this function and both are legal:
//   'oath_blade'                  an authored item from ITEMS above
//   'scatter_mk2:7f3a91:62:2'     a rolled item, generated from the key itself
// Authored keys resolve from the table. Rolled keys resolve through
// `resolveItem()`, which is pure — so this stays a plain sum with no state.
// ---------- Weapons ----------
//
// The weapon used to BE the hero. `HEROES.scott` carried dmg, range, rof,
// shotgun and splash directly, which meant nothing else could ever be a
// weapon. The weapon block now lives on its own, and a hero references one.
//
// A hero's SIGNATURE weapon is generated from that hero's own definition, so
// an unequipped hero fights with exactly the numbers they always had. This is
// deliberate: introducing weapons must not move a single balance value. New
// weapon bases in `items.js` are new content on top, not a rebalance
// underneath.
export function signatureWeapon(heroKey, d = HEROES[heroKey]) {
  if (!d) return null;
  return {
    key: `sig_${heroKey}`, name: d.signatureName || `${d.name.split(' ')[0]}'s ${d.melee ? 'Blade' : 'Gun'}`,
    icon: d.icon, class: 'signature', signature: true, heroKey,
    dmg: d.dmg, rof: d.rof, range: d.range,
    splash: d.splash || 0, shotgun: !!d.shotgun, melee: !!d.melee, noise: d.noise || 0,
    critChance: d.critChance || 0, critMult: d.critMult || 1.75,
    types: { kinetic: 1 },
  };
}

export const SIGNATURE_WEAPONS = Object.fromEntries(
  Object.keys(HEROES).map((key) => [key, signatureWeapon(key)]),
);

// What this hero is actually swinging. An equipped weapon replaces the
// signature outright; the hero keeps levelDmg, hp, aura and ability.
// `equipment` is the character's slot map, and an empty one is the norm.
export function weaponFor(heroKey, equipment = null, set = 0, definition = HEROES[heroKey]) {
  const slot = setSlots(set).weapon;
  const equipped = equipment && equipment[slot];
  if (equipped) {
    const item = itemInfo(equipped);
    if (item && item.weapon) return item.weapon;
  }
  // Scenario rules can change a hero's basic attack. Resolve that signature
  // from the match definition without changing the campaign or other players.
  if (definition !== HEROES[heroKey]) return signatureWeapon(heroKey, definition);
  return SIGNATURE_WEAPONS[heroKey] || null;
}

// Does this character have a second set worth swapping to? A swap that lands
// on the same signature weapon is a wasted button, so the HUD asks first.
export function hasSecondSet(equipment = null) {
  return !!(equipment && (equipment.weapon2 || equipment.offhand2));
}

export function itemMods(items) {
  const m = {};
  for (const k of MOD_KEYS) m[k] = 0;
  for (const key of items || []) {
    const rolled = isRolledKey(key) ? resolveItem(key) : null;
    if (rolled) {
      for (const k of MOD_KEYS) if (rolled.mods[k]) m[k] += rolled.mods[k];
      continue;
    }
    if (!hasOwn(ITEMS, key)) continue;
    const it = ITEMS[key];
    for (const k of MOD_KEYS) if (it[k]) m[k] += it[k];
  }
  return m;
}

// An authored item's stat keys, and nothing else.
function authoredMods(it) {
  const out = {};
  for (const key of MOD_KEYS) if (it[key]) out[key] = it[key];
  return out;
}

// One accessor for "what is this key", whichever kind it is. The UI and the
// simulation both go through here instead of reaching for ITEMS directly.
export function itemInfo(key) {
  const rolled = isRolledKey(key) ? resolveItem(key) : null;
  if (rolled) return rolled;
  if (!hasOwn(ITEMS, key)) return null;
  const it = ITEMS[key];
  return {
    key, baseKey: key, base: it, slot: it.slot || null, name: it.name, icon: it.icon,
    ilvl: 0, rarity: 4, rarityName: 'Signature', rarityColor: '#d8a13a',
    // Only the stat keys. Handing the whole definition over as a mod bag made
    // itemLines() emit "+Oath Blade name" and "+🗡️ icon" into every tooltip.
    req: null, affixes: [], mods: authoredMods(it), local: {}, weapon: null, rolled: false, desc: it.desc,
  };
}

// ---------- Campaign: retaking EARTH — 5 fronts, 5 maps, 5 bosses ----------
// The authored campaign is the war for the homeworld. Win all five fronts and
// Earth is retaken — and turns out to be one star among many: the procedural
// galaxy (below) opens, and every frontier world you clear stays liberated on
// your profile.
// Fixed seeds mean every player fights on the same battlegrounds.
// Each map is a frontier lane graph: hive nests (the enemy's producing bases),
// neutral lane nodes to take, and 3 candidate city sites.
// Win by razing every hive and breaking the counterattack the last one calls.

// How much of a hive's health comes from the level's difficulty multiplier.
// Kept explicit because it is the main lever on campaign pacing.
export const NEST_HP_BASE = 9000;
export const NEST_HP_LEVEL_SHARE = 0.8;   // hp = base * (1 - share + share * level.mult)

export const LEVELS = [
  {
    id: 1, name: 'Greenfall Marches', seed: 20101, mult: 0.8, size: 200, nests: 3,
    // The shared bulkhead wall kit in survival and endless; the campaign keeps its walls.
    wallKit: 'bulkhead', wallKitModes: ['survival', 'endless'],
    economy: { startGold: 58, income: 1.0, pressure: 0.9 },
    quests: [
      { id: 'l1q1', name: 'First Blood', desc: 'Slay 150 of the dead', reward: 'targeting_optic', check: (g) => g.stats.kills >= 150 },
      { id: 'l1q2', name: 'Not One Stone', desc: 'Win without losing a single building', reward: 'masonry_codex', check: (g) => g.stats.lost === 0 },
      { id: 'l1q3', name: 'Ground Held', desc: 'Hold 4 lane nodes at once', reward: 'blast_padding', check: (g) => g.stats.bestHeld >= 4 },
    ],
    blurb: 'Rolling moorland and black pines. Learn to hold a line — then move it.',
    theme: { terrain: 'moor', city: 'bastion',
      palette: { grass: 0x4a9a72, forest: 0x3d8566, canopy: 0x9fd46a, water: 0x52b8d6, mountain: 0xd8cfb4, sand: 0xd2c08e, path: 0xc8a06a, sky: 0xc4ead8, skyTop: 0x5fa8b8, shadow: 0x1f3a5f } },
    boss: { name: 'The Butcher', icon: '🔪', hp: 2600, dmg: 60, speed: 1.1, chase: 2.1, scale: 3.0,
      color: 0x9c2f2f, score: 60, enrage: 0.5,
      desc: 'A mountain of meat and cleavers. Enrages at half health.' },
  },
  {
    id: 2, name: 'Rotmire', seed: 20202, mult: 0.92, size: 200, nests: 3,
    economy: { startGold: 64, income: 1.04, pressure: 0.94 },
    quests: [
      { id: 'l2q1', name: 'Drain the Fen', desc: 'Raze 2 hive nests', reward: 'tithe_ledger', check: (g) => g.stats.nests >= 2 },
      { id: 'l2q2', name: 'Untouchable', desc: 'Win without your hero falling', reward: 'servo_legs', check: (g) => g.stats.heroDeaths === 0 },
      { id: 'l2q3', name: 'Deep Pockets', desc: 'Collect 250 gold in one run', reward: 'magnet_gauntlet', check: (g) => g.stats.coins >= 250 },
    ],
    blurb: 'A drowned fen. Chokepoints everywhere — and so is the water.',
    theme: { terrain: 'fen', city: 'fort', liquidName: 'Bog water',
      palette: { grass: 0x6a8f52, forest: 0x557a46, canopy: 0xb8c95e, water: 0x4aa596, mountain: 0xbab29a, sand: 0xa69a64, path: 0x9a7f52, sky: 0xd6e2b4, skyTop: 0x6f9478, shadow: 0x22383e } },
    boss: { name: 'Plague Mother', icon: '🪳', hp: 3100, dmg: 40, speed: 0.9, chase: 1.7, scale: 3.2,
      color: 0x6e8f3a, score: 80, spawn: { every: 10, count: 5, type: 'walker' },
      desc: 'Every few seconds she births another brood. Kill her fast.' },
  },
  {
    id: 3, name: 'Cinder Wastes', seed: 20303, mult: 1.12, rewardMult: 1.3, size: 200, nests: 4,
    economy: { startGold: 72, income: 1.08, pressure: 1.0 },
    quests: [
      { id: 'l3q1', name: 'Swift Execution', desc: 'Kill the Shrieker within 90s', reward: 'stim_rig', check: (g) => g.stats.bossKillT != null && g.stats.bossKillT <= 90 },
      { id: 'l3q2', name: 'High Keep', desc: 'Upgrade to High Keep or better', reward: 'banner_keep', check: (g) => { const hq = g.plots.find((p) => p.kind === 'hq'); return hq && hq.tier >= 3; } },
      { id: 'l3q3', name: 'Ashes to Ashes', desc: 'Slay 600 of the dead', reward: 'medicae', check: (g) => g.stats.kills >= 600 },
    ],
    blurb: 'Ash plains cut by crag canyons. Whoever holds the passes holds the war.',
    // liquid: 'lava' switches the whole liquid treatment — glowing surface,
    // ember shoreline, bright crust rim — so molten channels can never be
    // mistaken for ground you can walk.
    theme: { terrain: 'wastes', city: 'outpost', liquid: 'lava', liquidName: 'Molten rock',
      palette: { grass: 0xe9a43e, forest: 0xc9783a, canopy: 0x8a3a2a, water: 0xd8461e, mountain: 0xf2d39a, sand: 0xf0bd62, path: 0xc0743c, sky: 0xffdca6, skyTop: 0xe58a52, shadow: 0x14304a } },
    boss: { name: 'The Shrieker', icon: '🦇', hp: 3900, dmg: 45, speed: 1.3, chase: 2.6, scale: 2.8,
      color: 0x8a5fae, score: 100, roar: { every: 12, radius: 13, dur: 4 },
      desc: 'Its scream overloads towers, silencing them for seconds at a time.' },
  },
  {
    id: 4, name: 'Barrow Hills', seed: 20404, mult: 1.19, rewardMult: 1.6, size: 200, nests: 4,
    economy: { startGold: 74, income: 1.08, pressure: 1.03 },
    quests: [
      { id: 'l4q1', name: 'Tomb Raider', desc: 'Raze 3 hive nests', reward: 'ballistics_manual', check: (g) => g.stats.nests >= 3 },
      { id: 'l4q2', name: 'Deathless', desc: 'Win without your hero falling', reward: 'aura_amp', check: (g) => g.stats.heroDeaths === 0 },
      { id: 'l4q3', name: 'A City That Stands', desc: 'End with 20 buildings standing (walls aside)', reward: 'reactor_core', check: (g) => g.buildings.filter((b) => b.alive && b.kind !== 'wall').length >= 20 },
    ],
    blurb: 'A field of grave mounds and blind hollows. The ground itself is on their side.',
    theme: { terrain: 'hills', city: 'crescent',
      palette: { grass: 0xcfe2ea, forest: 0xb4cddc, canopy: 0x4f86ad, water: 0x5aa8d8, mountain: 0xf2f8fa, sand: 0xb6cad8, path: 0x93a7bf, sky: 0xeaf4f7, skyTop: 0x8db3d2, shadow: 0x3b2f5c } },
    boss: { name: 'Gravelord', icon: '⚰️', hp: 4600, dmg: 52, speed: 0.95, chase: 1.8, scale: 3.4,
      color: 0x3f4b66, score: 130, armor: 0.22, spawn: { every: 14, count: 5, type: 'walker' },
      desc: 'Bone-plated (takes 22% less damage) and raises the dead as it walks.' },
  },
  {
    id: 5, name: 'The Black Vale', seed: 20505, mult: 1.5, rewardMult: 2.0, size: 200, nests: 5,
    economy: { startGold: 96, income: 1.16, pressure: 1.02 },
    quests: [
      { id: 'l5q1', name: 'Blind the Eye', desc: 'Kill The Zillion within 120s', reward: 'void_shard', check: (g) => g.stats.bossKillT != null && g.stats.bossKillT <= 120 },
      { id: 'l5q2', name: 'Total Occupation', desc: 'Hold 7 lane nodes at once', reward: 'warlord_crest', check: (g) => g.stats.bestHeld >= 7 },
      { id: 'l5q3', name: 'Legend', desc: 'Slay 1500 of the dead', reward: 'chrono_loop', check: (g) => g.stats.kills >= 1500 },
    ],
    blurb: 'A world split by one great rift. Three passes through it — and everything ends here.',
    theme: { terrain: 'vale', city: 'keyhole', liquidName: 'Void water',
      palette: { grass: 0x747e68, forest: 0x4e6252, canopy: 0x8eab78, water: 0x526579, mountain: 0x98958e, sand: 0x9d947e, path: 0x9e9178, sky: 0xb3bdbe, skyTop: 0x526777, shadow: 0x222c3b } },
    boss: { name: 'The Zillion', icon: '👁️', hp: 5600, dmg: 68, speed: 1.0, chase: 2.2, scale: 4.2,
      color: 0x2f1f3f, score: 250, enrage: 0.4, armor: 0.16,
      spawn: { every: 12, count: 4, type: 'runner' }, roar: { every: 16, radius: 13, dur: 3.2 },
      desc: 'Armored, enraging, screaming, and still spawning. The last wave of the war.' },
  },
];

// Local reconstruction studies live outside the server-supported planet band
// (1..1,000,000). Never append these to LEVELS: its length seeds the galaxy.
export const CASTLE_RECONSTRUCTION_ID = 1000001;
export const CUSTOM_LEVELS = [{
  ...LEVELS[0], id: CASTLE_RECONSTRUCTION_ID, name: 'Castle Defense — Terrain Study', layoutVersion: 4,
  seed: 281126, size: 384, nests: 0, balanceLevel: 1, localOnly: true, terrainStudy: true,
  reconstruction: true,
  blurb: 'Explore a first, coarse reconstruction from the recording. Choose a pocket and build on the existing terrain. Solo survey: no waves or rewards; boundaries still under review.',
  theme: { ...LEVELS[0].theme, terrain: 'castle_reconstruction', city: 'bastion' },
}];
// Only the authored flagship is public. Neither survey nor short trial
// belongs to the public catalog, profile progression or procedural galaxy.
export const CASTLE_TRIAL_ID=1000002;
export const CASTLE_FLAGSHIP_ID=1000003;
CUSTOM_LEVELS.push({...CUSTOM_LEVELS[0],id:CASTLE_FLAGSHIP_ID,name:'Iron Rain — The Long Siege',theme:{...CUSTOM_LEVELS[0].theme,castleStorySurfaces:true},
   customCategory:'iron-rain',castleFlagship:true,castleTrial:true,localOnly:false,terrainStudy:false,quests:[],
   boss:{...LEVELS[4].boss,name:'The Last Regent',hp:58000,desc:'Every signal nest has fallen. The Regent comes for your Keep.'},
   blurb:'Custom Castle Defense for 1–4 players. Found a stronghold. Break twelve invasion fronts, take optional field contracts, and hunt their captains. Raze the last front to face the Regent.'});
CUSTOM_LEVELS.push({
  ...LEVELS[0], id: LANE_TEST_ID, name: 'Lane Test — Twin Outposts',
  seed: 8048, size: LANE_TEST_SIZE, nests: 1, balanceLevel: 1, laneTest: true, localOnly: true, quests: [],
  economy: { startGold: 240, income: 1, pressure: 1 },
  theme: { ...LEVELS[2].theme, terrain: 'lane_test', city: 'bastion' },
  blurb: 'A prebuilt Keep faces an enemy outpost across one short lane. Test heroes, automatic troop waves, and upgrades immediately.',
});
CUSTOM_LEVELS.push({
  ...CUSTOM_LEVELS.find(level => level.id === LANE_TEST_ID),
  id: LANE_DUEL_ID, name: 'Twin Outposts — Duel',
  nests: 0, laneDuel: true,
  theme: { ...CUSTOM_LEVELS.find(level => level.id === LANE_TEST_ID).theme, laneDuel: true },
  blurb: 'Face a rival commander in a one-lane duel. Both sides start with a Keep, camp, tower and farm. Destroy the rival Keep to win.',
});
export const CONQUEST_ID = 1000008;
CUSTOM_LEVELS.push({
  ...CUSTOM_LEVELS.find(level => level.id === LANE_DUEL_ID),
  id: CONQUEST_ID, name: 'Conquest — Briarford', conquest: true, size: CONQUEST_SIZE, seed: 8080,
  economy: { startGold: 0, income: 1, pressure: 1 },
  theme: { ...LEVELS[0].theme, terrain: 'lane_test', laneDuel: true, conquest: true,
    palette: { ...LEVELS[0].theme.palette, grass: 0x589764, forest: 0x23634e, canopy: 0x7eb269,
      water: 0x278b8d, path: 0xb28a61, sand: 0xd8b77d } },
  blurb: 'Lead your hero in a 2v2 battle. Clear the guards and hold a post for five seconds to send reinforcements. Destroy the rival Keep.',
});
// The survival hold. Outside the server's planet band like the other customs;
// public (not localOnly), listed under Survival only. The fortress is standing
// when the match opens — both rings, the bastion and ward towers, one militia
// camp — and the purse is for growing the town behind the inner wall.
export const CAULDRON_ID = 1000006;
CUSTOM_LEVELS.push({
  ...LEVELS[0], id: CAULDRON_ID, name: 'The Cauldron',
  seed: 120606, size: 144, nests: 4, mult: 0.9, rewardMult: 1.3, balanceLevel: 2,
  cauldron: true, kitHold: true, survivalOnly: true, localOnly: false, quests: [],
  wallKit: 'bulkhead', wallKitModes: null,
  economy: { startGold: 110, income: 0.9, pressure: 0.95 },
  theme: { terrain: 'moor', city: 'cauldron', liquidName: 'Black water',
    night: true,
    palette: { grass: 0x343b44, forest: 0x1d242b, canopy: 0x2c3a44, water: 0x0c1a2e, mountain: 0x22272e, sand: 0x3e4248, path: 0x5f656e, sky: 0x1e2a3a, skyTop: 0x05080e, shadow: 0x04060a } },
  blurb: 'A square bulkhead hold under a sunless sky. Four blast-door gates, a rampart walk your heroes can climb by its ramps, an inner ward that only opens east and west, and a swarm coming down every lane. Hold the Cauldron.',
});
// The second kit hold: a ridge with a cliff on its north face, a slope down
// to a river that crosses the map, and a hold that uses all three. The wall
// kit's terrain pieces (cliff parapet, stepped runs, junctions, end caps,
// angled and curved corners, the bridge and causeway gates) all stand here.
export const SPILLWAY_ID = 1000007;
CUSTOM_LEVELS.push({
  ...LEVELS[0], id: SPILLWAY_ID, name: 'The Spillway',
  seed: 270707, size: 160, nests: 4, mult: 0.9, rewardMult: 1.3, balanceLevel: 2,
  kitHold: true, survivalOnly: true, localOnly: false, quests: [],
  wallKit: 'bulkhead', wallKitModes: null,
  // Swarm surges between the kit's typed waves: from every side at once.
  kitWaves: ['surge', 'mixed', 'swarm', 'surge', 'spitter', 'chewer'],
  economy: { startGold: 120, income: 0.9, pressure: 0.95 },
  theme: { terrain: 'moor', city: 'spillway', liquidName: 'Coolant river',
    night: true,
    palette: { grass: 0x3a4238, forest: 0x1f2a24, canopy: 0x2d3d33, water: 0x0d2436, mountain: 0x2a2c30, sand: 0x4a4a44, path: 0x62666a, sky: 0x1e2a3a, skyTop: 0x05080e, shadow: 0x04060a } },
  blurb: 'A bulkhead hold on a cliff-backed ridge. Its walls step down the slope to a river the hives can only cross at a bridge gate and a causeway gate; the cliff guards the north. Hold the Spillway.',
});
// Kit holds: prebuilt survival maps outside the campaign ladder.
export const KIT_HOLD_IDS = [CAULDRON_ID, SPILLWAY_ID];
export const isKitHold = (id) => KIT_HOLD_IDS.includes(Number(id));
export function enableLocalCastleTrial(){
 if(!CUSTOM_LEVELS.some(l=>l.id===CASTLE_TRIAL_ID)){
  const study=CUSTOM_LEVELS.find(l=>l.id===CASTLE_RECONSTRUCTION_ID);
  CUSTOM_LEVELS.push({...study,id:CASTLE_TRIAL_ID,name:'Castle Defense — Last Stand',
   castleTrial:true,localOnly:false,terrainStudy:false,quests:[],
   blurb:'Choose your ground and defend your Keep. Counterattack two enemy hives and defeat their commander. Local Iron Rain playtest; enemy placement is an original Zillions scenario.'});
 }
}
if(globalThis.__castleThreeSeatPreview===true && ['127.0.0.1','localhost','[::1]'].includes(globalThis.location?.hostname))enableLocalCastleTrial();
export const isLocalCastleTrial=id=>[CASTLE_TRIAL_ID,CASTLE_FLAGSHIP_ID].includes(Number(id))&&CUSTOM_LEVELS.some(l=>l.id===Number(id));
export function isCustomLevel(id) { return CUSTOM_LEVELS.some(level => level.id === Number(id)); }

// ---------- The galaxy: the campaign never runs out of planets ----------
//
// The five authored planets above are the war's first front. Past them the
// galaxy is procedural: `levelById(n)` builds planet n deterministically from
// its number alone, so every player's galaxy is the same galaxy and lockstep
// peers agree without shipping data. A galaxy planet is a seeded recombination
// of the systems the authored levels introduced — landform x city plan x
// palette x boss — with difficulty climbing steadily and no ceiling.

const GALAXY_TERRAINS = ['moor', 'fen', 'wastes', 'hills', 'vale'];
const GALAXY_PLANS = ['bastion', 'fort', 'star', 'crescent', 'keyhole'];
const GALAXY_NAMES_A = ['Ashen', 'Broken', 'Cold', 'Dim', 'Far', 'Grey', 'Hollow', 'Iron', 'Last', 'Mourn', 'Null', 'Pale', 'Red', 'Silent', 'Veiled'];
const GALAXY_NAMES_B = ['Reach', 'Verge', 'Drift', 'Expanse', 'Barrens', 'Threshold', 'March', 'Deep', 'Shelf', 'Crossing', 'Waste', 'Hollow', 'Terminus'];
const GALAXY_BLURBS = {
  moor: 'Open moorland under a strange sun.',
  fen: 'A drowned world. The causeways decide everything.',
  wastes: 'Canyon country: whoever holds the passes holds the war.',
  hills: 'Mounded, blind ground. They are always closer than they look.',
  vale: 'One great rift splits it. Cross it or die on your own side.',
};
const GALAXY_BOSS_EPITHETS = ['Elder', 'Vast', 'Twice-Born', 'Howling', 'Crowned', 'Blighted', 'Ancient'];

// A frontier world is one of three kinds, and the kind is a property of the
// planet NUMBER — so every player's galaxy holds the same holdouts and the
// same derelicts, and `levelById()` stays the one source of truth for what a
// world is. The cycle repeats every eight planets: five campaign worlds, two
// holdouts, one derelict, never two of a kind side by side.
export const GALAXY_WORLD_KINDS = {
  standard: {
    key: 'standard', label: 'Frontier world', icon: '\u{1F30D}',
    desc: 'A hive-held planet. Found a colony, take the lanes, raze every hive.',
  },
  holdout: {
    key: 'holdout', label: 'Holdout', icon: '\u{1F6E1}\uFE0F',
    desc: 'A world you outlast. Fewer hives, harder pressure, and the ground is the objective.',
  },
  derelict: {
    key: 'derelict', label: 'Derelict', icon: '\u{1F6F0}\uFE0F',
    desc: 'A stripped hulk of a planet. Poor ground, poorer treasury, and something worth finding inside it.',
  },
};

export function galaxyWorldKind(id) {
  const n = (id | 0) - LEVELS.length;
  if (n <= 0) return 'standard';
  const cycle = n % 8;
  return cycle === 3 || cycle === 6 ? 'holdout' : cycle === 5 ? 'derelict' : 'standard';
}

// Shift a 0xRRGGBB colour around the hue wheel without pulling in three.js.
// Exported because the galaxy layer varies a world's palette the same way.
export function shiftHue(hex, deg) {
  const r = (hex >> 16 & 255) / 255, g = (hex >> 8 & 255) / 255, b = (hex & 255) / 255;
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, d = mx - mn;
  let h = 0;
  const sat = d === 0 ? 0 : d / (1 - Math.abs(2 * l - 1));
  if (d > 0) {
    h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
    h *= 60;
  }
  h = ((h + deg) % 360 + 360) % 360;
  const c = (1 - Math.abs(2 * l - 1)) * sat, x = c * (1 - Math.abs((h / 60) % 2 - 1)), m = l - c / 2;
  const [r2, g2, b2] = h < 60 ? [c, x, 0] : h < 120 ? [x, c, 0] : h < 180 ? [0, c, x]
    : h < 240 ? [0, x, c] : h < 300 ? [x, 0, c] : [c, 0, x];
  const to = (v) => Math.round(Math.max(0, Math.min(1, v + m)) * 255);
  return (to(r2) << 16) | (to(g2) << 8) | to(b2);
}

// ---------- The Labyrinth: a hero gauntlet with no colony ----------
//
// A separate solo mode, not part of the war for Earth. Every game uses one
// authored branching dungeon; every required chamber holds a hive brood-node.
// Raze it and the chamber offers a blessing. Raze all of them and the
// labyrinth's champion walks. There is no founding, no gold sink, no army —
// only the heroes, what they carry, and what the chambers grant.
// Trial ids live far above the campaign/galaxy range so a labyrinth save can
// never be mistaken for campaign progress.
export const LABYRINTH_BASE_ID = 9001;
export const LABYRINTH_LIVES = 3;   // shared team lives; a fall spends one

export const LABYRINTH_LEVELS = [
  {
    id: 9001, name: 'Trial of the Howling Depth', seed: 91101, mult: 1.0, size: 136, nests: 6,
    labyrinth: true,
    economy: { startGold: 0, income: 0, pressure: 0.9 },
    quests: [],
    blurb: 'Choose a route through four of six chambers, then face the Butcher.',
    theme: { terrain: 'labyrinth', city: null, liquidName: 'Black water',
      palette: { grass: 0x74865e, forest: 0x5f7552, canopy: 0x9fb76a, water: 0x3a6c7e, mountain: 0x948ca2, sand: 0xa49878, path: 0x8a7c60, sky: 0xb4c4c4, skyTop: 0x5e7488, shadow: 0x1e2a3c } },
    boss: { name: 'The Butcher Below', icon: '🔪', hp: 3000, dmg: 55, speed: 1.1, chase: 2.2, scale: 3.0,
      color: 0x9c2f2f, score: 80, enrage: 0.5,
      desc: 'A mountain of meat and cleavers, fattened in the dark. Enrages at half health.' },
  },
  {
    id: 9002, name: 'Trial of the Drowned Vault', seed: 92202, mult: 1.35, size: 136, nests: 6,
    labyrinth: true,
    economy: { startGold: 0, income: 0, pressure: 1.0 },
    quests: [],
    blurb: 'The same descent, under fiercer pursuit. The broodmother waits at the end.',
    theme: { terrain: 'labyrinth', city: null, liquidName: 'Grave water',
      palette: { grass: 0x5a7a76, forest: 0x4a6a68, canopy: 0x7fb0a0, water: 0x3d7898, mountain: 0x8a9ab0, sand: 0x86907c, path: 0x6e7a70, sky: 0xa8bec4, skyTop: 0x4a6478, shadow: 0x18283a } },
    boss: { name: 'Vault Mother', icon: '🪳', hp: 4200, dmg: 42, speed: 0.95, chase: 1.8, scale: 3.2,
      color: 0x6e8f3a, score: 110, spawn: { every: 8, count: 5, type: 'walker' },
      desc: 'Every few seconds she births another brood. In a corridor, that is a wall.' },
  },
  {
    id: 9003, name: 'Trial of the Sunless Crown', seed: 93303, mult: 1.7, size: 136, nests: 6,
    labyrinth: true,
    economy: { startGold: 0, income: 0, pressure: 1.05 },
    quests: [],
    blurb: 'Six chambers and a king in the last one. Nobody has walked out of this trial.',
    theme: { terrain: 'labyrinth', city: null, liquidName: 'Void water',
      palette: { grass: 0x625d80, forest: 0x524c70, canopy: 0xa48ad0, water: 0x5a4690, mountain: 0x8a7ea4, sand: 0x7c7494, path: 0x6c6484, sky: 0x9e94bc, skyTop: 0x3e3864, shadow: 0x161230 } },
    boss: { name: 'The Sunless King', icon: '⚰️', hp: 6200, dmg: 60, speed: 0.95, chase: 1.9, scale: 3.6,
      color: 0x3f4b66, score: 170, armor: 0.3, spawn: { every: 11, count: 7, type: 'walker' }, enrage: 0.35,
      desc: 'Bone-plated, brood-raising, and furious at the end. Bring everything the chambers gave you.' },
  },
];

export function isLabyrinthLevel(id) {
  const n = id | 0;
  return n >= LABYRINTH_BASE_ID && n < LABYRINTH_BASE_ID + LABYRINTH_LEVELS.length;
}

export function isGalaxyLevel(id) { return (id | 0) > LEVELS.length && !isLabyrinthLevel(id) && !isCustomLevel(id); }

const GALAXY_KIND_BLURBS = {
  standard: 'Hive-held, and the hives are the war.',
  holdout: 'The hives here are few and the ground is the prize — hold it.',
  derelict: 'Stripped long before you landed. Whatever is left is buried.',
};

// The kind bends the treasury, not the difficulty curve: `mult` stays the one
// monotonic ladder so a world further out is always the harder world.
function galaxyEconomy(n, kind) {
  const startGold = Math.min(140, 96 + n * 4);
  const income = Math.min(1.25, 1.16 + n * 0.01);
  const pressure = Math.min(1.15, 1.08 + n * 0.01);
  if (kind === 'holdout') {
    return { startGold: Math.min(140, startGold + 12), income, pressure: Math.min(1.15, pressure + 0.04) };
  }
  if (kind === 'derelict') {
    return { startGold: Math.max(48, startGold - 24), income: Math.max(0.9, income - 0.1), pressure };
  }
  return { startGold, income, pressure };
}

// Every kind keeps three quests so the end screen reads the same everywhere;
// what they ask for is what the kind is about.
function galaxyQuests(id, kind, { kills, held, nests }) {
  const raze = { id: `g${id}q3`, name: 'Liberation', desc: 'Raze every hive', reward: null, check: (g) => g.stats.nests >= nests };
  if (kind === 'holdout') {
    const threat = 6 + (nests * 2);
    return [
      { id: `g${id}q1`, name: 'The Long Watch', desc: `Reach Threat ${threat}`, reward: null, check: (g) => g.threatLevel >= threat },
      { id: `g${id}q2`, name: 'Not One Step', desc: `Hold ${held} lane nodes at once`, reward: null, check: (g) => g.stats.bestHeld >= held },
      raze,
    ];
  }
  if (kind === 'derelict') {
    const salvage = 200 + nests * 60;
    return [
      { id: `g${id}q1`, name: 'Salvage Rights', desc: `Collect ${salvage} gold in one landing`, reward: null, check: (g) => g.stats.coins >= salvage },
      { id: `g${id}q2`, name: 'Nothing Left Standing', desc: `Slay ${Math.round(kills * 0.6)} of the dead`, reward: null, check: (g) => g.stats.kills >= Math.round(kills * 0.6) },
      raze,
    ];
  }
  return [
    { id: `g${id}q1`, name: 'Deeper Still', desc: `Slay ${kills} of the dead`, reward: null, check: (g) => g.stats.kills >= kills },
    { id: `g${id}q2`, name: 'Ground Held', desc: `Hold ${held} lane nodes at once`, reward: null, check: (g) => g.stats.bestHeld >= held },
    raze,
  ];
}

// Planet n of the galaxy, the same for everyone, forever.
export function galaxyLevel(id) {
  const n = id - LEVELS.length;           // 1st, 2nd, ... galaxy planet
  const rng = makeRNG((0x9a1a70 ^ Math.imul(id, 0x9e3779b1)) >>> 0);
  // Walk the 25 landform x plan combos with a stride co-prime to 25, so every
  // combination appears once before any repeats and neighbours never match.
  const combo = (n * 7) % 25;
  const terrain = GALAXY_TERRAINS[combo % 5];
  const city = GALAXY_PLANS[(combo / 5) | 0];
  const donor = LEVELS.find((l) => l.theme.terrain === terrain) || LEVELS[0];
  const hue = Math.round((rng() - 0.5) * 140);
  const palette = {};
  for (const [k, v] of Object.entries(donor.theme.palette)) palette[k] = shiftHue(v, hue);

  const name = `${GALAXY_NAMES_A[(id * 7) % GALAXY_NAMES_A.length]} ${GALAXY_NAMES_B[(id * 11) % GALAXY_NAMES_B.length]}`;
  // Difficulty climbs without ceiling, but gently — the galaxy continues
  // from the last Earth map instead of jumping past it.
  const mult = LEVELS[LEVELS.length - 1].mult + n * 0.2;
  const baseBoss = LEVELS[(id * 3) % LEVELS.length].boss;
  const boss = {
    ...baseBoss,
    name: `${GALAXY_BOSS_EPITHETS[(id * 5) % GALAXY_BOSS_EPITHETS.length]} ${baseBoss.name}`,
    hp: Math.round(baseBoss.hp * (1 + n * 0.18)),
    dmg: Math.round(baseBoss.dmg * (1 + n * 0.06)),
  };
  const kind = galaxyWorldKind(id);
  const kills = 800 + n * 200;
  const held = Math.min(9, 5 + (n >> 1));
  // Holdouts and derelicts both field fewer hives than a campaign world: a
  // holdout because the pressure comes from the ground you must keep, a
  // derelict because the planet is already picked over.
  const nests = kind === 'standard'
    ? Math.min(7, 4 + (n >> 2))
    : Math.max(3, Math.min(7, 4 + (n >> 2)) - 1);
  // Frontier worlds are big and get bigger: more ground between you and the
  // hives, longer lanes, more room for the front to be a place. Capped where
  // the flow-field and mesh still stay comfortable.
  const size = Math.min(248, 192 + n * 6);
  return {
    id, name, galaxy: true, seed: (77000 + id * 613) >>> 0,
    mult, rewardMult: 2.0 + n * 0.22, size, nests, worldKind: kind,
    economy: galaxyEconomy(n, kind),
    quests: galaxyQuests(id, kind, { kills, held, nests }),
    blurb: `${GALAXY_BLURBS[terrain]} ${GALAXY_KIND_BLURBS[kind]} Frontier world ${n} — the war goes on.`,
    theme: { terrain, city, palette },
    boss,
  };
}

// The one lookup the whole game uses. Ids 1..5 are the authored war, the 9001
// band is the Labyrinth trials, and everything else past the war is the
// procedural galaxy.
const _galaxyCache = new Map();
export function levelById(id) {
  const n = Math.max(1, id | 0);
  const custom = CUSTOM_LEVELS.find(level => level.id === n);
  if (custom) return custom;
  if (n <= LEVELS.length) return LEVELS[n - 1];
  if (isLabyrinthLevel(n)) return LABYRINTH_LEVELS[n - LABYRINTH_BASE_ID];
  if (!_galaxyCache.has(n)) _galaxyCache.set(n, galaxyLevel(n));
  return _galaxyCache.get(n);
}

export const DIFFICULTY = {
  casual: { label: 'Casual', mult: 0.5, ambient: 0.6 },
  normal: { label: 'Normal', mult: 1.0, ambient: 1.0 },
  // Brutal is a harder horde, not a faster loss. 1.7 scaled the Threat
  // clock and the squads together and every Earth map fell before the
  // colony had an army.
  brutal: { label: 'Brutal', mult: 1.18, rewardMult: 1.7, ambient: 1.5 },
};

// How much of the difficulty multiplier the Threat clock actually uses.
// Casual and Normal keep the full multiplier. Above Normal only part of
// the extra reaches the clock, so Brutal escalates — it does not skip
// the opening.
export function threatClockMult(diffMult = 1) {
  const m = Number.isFinite(diffMult) ? diffMult : 1;
  if (m <= 1) return m;
  return 1 + (m - 1) * 0.35;
}

// Squad size uses the same split. Nest health, the boss and the closing
// wave still take the full multiplier, so a Brutal finale is a real fight.
export function hordeCountMult(diffMult = 1) {
  const m = Number.isFinite(diffMult) ? diffMult : 1;
  if (m <= 1) return m;
  return 1 + (m - 1) * 0.45;
}
