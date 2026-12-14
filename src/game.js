import { trialProgress } from './scenario-journey.js';
import { simulationCoordinate } from './simulation-coordinate.js';
import { authoredWardKey, fortificationFamily, normalizeRaiseGroup, sharedAuthoredWard, validFortificationIds } from './fortification-group.js';
import { bannerHero } from './briarford.js';
import { acceptsUnitOrder, rallyAllowed, sameAttack } from './army-orders.js';
import { issueFieldOrder, noteBannerDamage } from './field-orders.js';
import { contributionRows, creditDamage, grantShield } from './conquest-contributions.js';
import { approachColumn, conquestPlots, nearestConquestGround, postApproachGoal } from './lane-conquest.js';
import { buildOutpost } from './outposts.js';
import { advanceConquest, KEEP_HEAL_DELAY, callKeep, callPost, conquestRoster, conquestTier, guardConquestPost, guardTieSide, pingConquestPost, setupConquest } from './conquest.js';
import { pushLaneDuel } from './lane-rival.js';
import { advanceLaneTest, LANE_Z, laneTestPlots } from './lane-test.js';
import { commandLaneComputer, commandScenarioComputer } from './lane-computer.js';
import { BATTLE_SNAPSHOT_VERSION } from './battle-versions.js';
import {
  canShootEnemy, combinedArmsFor, plotMusterRoster, troopDamageMultiplier, upgradeAlliedDef,
} from './combined-arms.js';
import { fogVisionSources, HERO_VISION_RADIUS, visibleInFog } from './fog-of-war.js';
import {occupationIntro} from './castle-capture-tutorial.js';
import { isCastleBotMatch } from './lobby-computers.js';
import {ownedGate,setCastleGate,reinforceDoor} from './castle-gates.js';
import { createSiegeDoctrine, resolveSiegeOrder, tickSiegeDoctrine } from './siege-doctrines.js';
import {OCCUPATION_AWARD,captureStatus,tickOccupation} from './castle-occupation.js';
import {CHARTER,expansionQuote,expansionAt,claimExpansion,loseExpansion} from './castle-expansions.js';
import {newCastleRelations,offerCastleAlliance} from './castle-relations.js';
import {seatAllied,unitSeat,raidTarget,rivalContact,strikeRival,finishCastleSides} from './castle-rival-combat.js';
import {castleScoutArrivals} from './castle-scout-arrivals.js';
import {station,tickDeck,wallHeight,orderDeck,groundBlocked,rampBlockTiles} from './castle-wall-walk.js';
import {gameKit,doorTier,waveTypeAt,waveIndexAt,waveElapsed,WAVE_TYPES} from './wall-kit.js';
import {rampartLayer,rampartStep,rampartStand,deckSegment,RAMPART_RANGE,rampartY} from './rampart.js';
import { supportedSiegeVolley, exposeRegent, launchCastleScouts, regentExposed, tickRegent } from './castle-long-siege.js';
import { STRONGHOLDS, fortressTiles, scheduleCastleOpening } from './castle-strongholds.js';
import { tickCastleInvasion } from './castle-invasion.js';
import { tickCastleQuests,onCastleQuestKill } from './castle-quests.js';
import { castleTrialNests } from './castle-local-trial.js';
import { beginApproach, checkApproach, fieldApproach, stepApproach, stopApproach } from './cast-approach.js';
import { cancelHeroAttack, tickHeroProjectiles, updateHeroAttack } from './hero-attacks.js';
import { noteFieldHit } from './conquest-recap.js';
import { recordHeroDamage } from './hero-eliminations.js';
import { attackHaste, FIELD_TIME_EPSILON, tickCombatTimer, tickUnitBuffs, unitBuffMod } from './combat-buffs.js';
import { primeAmbush } from './veteran-spells.js';
import { emitCast, emitSpellHit, healTarget, spellSource } from './spell-events.js';
import { slowGuard, tickGuardSlows } from './conquest-control.js';
import { tauntTarget, tauntRivals, applyRivalSpellControl, collectEssence, combatTarget, isRivalSpellTarget, spellOpponents, castSpell, updateSpells, updateConquestSpells, spellAttackSpeed, spellMoveSpeed, spellRangeBonus, spellState, spellOnAttackTaken, spellCooldownBase, spellManaCost, spellRank, SPELL_UPGRADE_KEYS } from './hero-spells.js';
import { dodgeProtected, heroAbility, heroAbilityUnlocked, abilityRequiredLevel, abilityCooldown, abilityCooldowns, setAbilityCooldown, tickAbilityCooldowns } from './hero-abilities.js';
// Core simulation — continuous siege.
//
// There is no day, no night and no bell. Both sides run an economy: your camps
// muster squads on a timer and push them out along the lane graph to take
// nodes; every living hive musters its own squads and sends them back. The
// front line is wherever the two flows meet, and Threat — which rises with the
// clock, with every hive still standing, and with your own conquests — decides
// how hard the hives push.
//
// Pure logic — rendering/audio consume `game.events` each frame.
import {
  PLOT_KINDS, UNITS, ZOMBIES, TILE, DIFFICULTY, LEVELS,
  SIM_DT, SIEGE, THREAT, SURGE_MULT, TOWER_PRIORITY, NODE_KINDS, hiveInterval, hiveSquad,
  bossWaveCount, hordeDamageScale, threatClockMult, hordeCountMult,
  DAMAGE_TYPES, RESIST_CAP, VOID_ARMOR_SHARE,
  DODGE_CD, DODGE_TIME, DODGE_IFRAMES, DODGE_SPEED,
  START_GOLD, COIN_CAP, COIN_RADIUS, PAY_RADIUS, constructionSeconds,
  NEST_HP_BASE, NEST_HP_LEVEL_SHARE, DROPS, itemMods, itemInfo, itemLines, weaponFor, hasSecondSet,
  latticeMods, latticeDoctrines,
  equippedKeys,
  WEAPON_SWAP_CD,
  rollLootKey, worldItemLevel,
  ITEMS, FIELD_LOOT, PACK_SLOTS, LOOT_PICKUP_RADIUS, LOOT_REVEAL_RADIUS, LOOT_DROP_COOLDOWN,
  HEROES, HERO_MAX_LEVEL, XP_RADIUS, xpForLevel, abilityRank, heroGrowthUnits, levelById,
  HERO_UPGRADE_KEYS, HERO_UPGRADE_MAX, normalizeHeroUpgrades, heroUnspentUpgrades,
  LABYRINTH_LIVES, BLESSING_KEYS,
  cultureKey, unitDefFor,
} from './config.js';
import {createBuilders, updateBuilders, builderCommand, supportsBuilderOpening, refreshBuilderWorkforce, crewUpgradeReady, workforceForBuilding} from './builders.js';
import { FlowField } from './flowfield.js';
import { manWalls, MANNING } from './wall-manning.js';
import { updateNight, snapNight, restoreNight } from './night.js';
import { noteBreach, updateBreaches, wingGates, snapBreaches, restoreBreaches } from './breach.js';
import { swarmRules, updatePiles, pressWall, stepClimb, addCorpse, surroundPoints, funnels, snapPiles, restorePiles, snapLadders, restoreLadders, floodSteer } from './swarm.js';
import { hiveRoster } from './hive-rosters.js';
import { generatePlots } from './plots.js';
import { CLAIM_SECONDS, CLAIM_RADIUS, DAILY_UNCLAIMED_SECONDS, KEEP_PRICE, townClaimRadius, heroOnSite, supportsInstantTownClaim } from './claim.js';
import { buildLaneGraph, createLaneFieldReader, nodeRoute, reachableFrom, routeWaypoints } from './lanes.js';
import { clamp, dist2, makeRNG } from './utils.js';

const IDLE = 0, WANDER = 1, AGGRO = 2;
const OUTPOST_PLOT_BASE = 5000;   // outpost plot ids never collide with city plots
const KILN_PLOT_BASE = 8000;      // one field kiln per clearing, stable across saves
const CINDER_MUSTER_RECOVERY = 8; // extra seconds before a Cinder hive repeats
const NEST_BLIGHT_R = 7.5;        // the poisoned ground around a living hive
const NEST_BLIGHT_DPS = 6;        // damage per second to anything standing in it
const SIEGE_GUARD_R = 3.6;        // closer than this and you deal with the guard first
const DIRECT_APPROACH_R = 24;     // inside this, walk straight at the objective
// Stop well inside a 1/64-tile command quantum without stepping onto an
// ambiguous grid corner. Applies to plain ground Moves on Briarford only.
const CONQUEST_MOVE_STOP = 1 / 1024;
const DIR4 = [[1, 0], [-1, 0], [0, 1], [0, -1]];
const POCKET_CAP = 150;           // reachable-tile flood-fill cap: below this, it's a sealed pocket
const FIRST_SIEGE_KINDS = new Set(['house', 'farm', 'tower', 'camp_militia']);
// Survival does not end on conquest. Rotate attacks across the captured
// approaches on a fixed tick so a restore cannot reset or double-spawn them.
const SURVIVAL_ASSAULT_TICKS = Math.round(24 / SIM_DT);
const SURVIVAL_ESCORT_THRESHOLD = 48;
const SURVIVAL_TROOPS_PER_BRUTE = 6;
const FIRST_SIEGE_REWARD = 24;
const FIRST_SIEGE_RELIEF = 180; // seconds after the opening build; no indefinite economy shelter

const LABYRINTH_DOOR_ID = 2000000000;
const snapNum = (v) => (Number.isFinite(v) ? v : 0);
const snapRoute = (route) => Array.isArray(route) ? route.map(([x, z]) => [snapNum(x), snapNum(z)]) : null;

export { combatBuckets, nearbyBuckets, sampleArmyPeak, ARMY_PEAK_SAMPLE_SECONDS } from './spatial.js';
import { combatBuckets, nearbyBuckets, sampleArmyPeak } from './spatial.js';

const DETOUR_DIRS = [1, 0, -1, 0, 0, 1, 0, -1, 1, 1, 1, -1, -1, 1, -1, -1];

// True when every grid tile the segment (x0,z0)->(x1,z1) passes through is
// open — an exact voxel traversal, so no blocked corner is skipped.
function segOpen(x0, z0, x1, z1, pass) {
  let tx = Math.floor(x0), tz = Math.floor(z0);
  const ex = Math.floor(x1), ez = Math.floor(z1);
  const dx = x1 - x0, dz = z1 - z0;
  const sx = dx > 0 ? 1 : -1, sz = dz > 0 ? 1 : -1;
  const idx = dx !== 0 ? Math.abs(1 / dx) : Infinity, idz = dz !== 0 ? Math.abs(1 / dz) : Infinity;
  let mx = dx !== 0 ? (dx > 0 ? tx + 1 - x0 : x0 - tx) * idx : Infinity;
  let mz = dz !== 0 ? (dz > 0 ? tz + 1 - z0 : z0 - tz) * idz : Infinity;
  for (let guard = 0; guard < 256; guard++) {
    if (!pass(tx, tz)) return false;
    if (tx === ex && tz === ez) return true;
    if (Math.abs(mx - mz) < 1e-9) {
      // Exactly through a corner: both side tiles count.
      if (!pass(tx + sx, tz) || !pass(tx, tz + sz)) return false;
      tx += sx; tz += sz; mx += idx; mz += idz;
    } else if (mx < mz) { tx += sx; mx += idx; } else { tz += sz; mz += idz; }
  }
  return false;
}

// v12: colony crew, corrected escort routing and committed combat windups.
// v14: timed hero attacks and released damage; older readers must not drop them.
// v16: retain Iron Rain preparation and one-time commander deployment.
// v17: preserve paid construction and the authored Iron Rain layout.
// v18: preserve combined-arms musters and specialist combat state.
// v19: preserve both ownership and combined-arms state in one save.
// v21: clearing yards moved. Older saves stay compatible only when the map
// is rebuilt with clearingYardsForSave(snap) so their outposts do not detach.
export const SNAPSHOT_VERSION = BATTLE_SNAPSHOT_VERSION;
export function clearingYardsForSave(snap) {
  // Schema upgrades do not relocate an existing settlement. Version 21
  // introduced the new layout and is independent of later file versions.
  return !snap || (snap.v >= 21 && snap.clearingYards !== false);
}
export const isCompatibleSnapshot = snap => {
  if (![SNAPSHOT_VERSION, 20, 19, 18, 17, 16, 15, 14, 13, 12].includes(snap?.v)) return false;
  const level = levelById(snap.level || 1);
  return !level?.reconstruction || snap.layoutVersion === level.layoutVersion;
};

// A dead swarm bug is worth this share of an ordinary kill's coin.
const SWARM_PURSE = 0.4;

export class Game {
  // heroKeys: a hero key string (solo) or an array of keys (co-op, one per player).
  // opts.rngSeed: the match seed (from the server-issued match ticket). Every
  // peer of a co-op match uses the same one; replays on the server reuse it.
  constructor(map, difficulty = 'normal', heroKeys = 'alexander', snap = null, levelId = 1, mode = 'campaign', opts = {}) {
    if (snap && !isCompatibleSnapshot(snap)) throw new Error('This saved siege uses an older colony layout. Start a new siege; account progression is unchanged.');
    this.map = map;
    // Old study saves replay the exact original plot-id/kind assignment.
    if(map.referenceStudy)this.castlePlanVersion=snap?(snap.castlePlanVersion??0):3;
    // A replay or restored game can run between two live ticks. Neither
    // should consume ids or reset the counter in the other simulation.
    this.nextId = 1000;
    // Sim steps taken so far — the clock the input log is keyed on.
    this.steps = 0;
    // When set to an array, every executed command is appended as
    // [step, command] so the server can replay the match (src/match-replay.js).
    this.inputLog = null;
    this.diffKey = difficulty;
    this.diff = DIFFICULTY[difficulty] || DIFFICULTY.normal;
    this.levelId = snap ? snap.level : levelId;
    this.mode = snap ? snap.mode || 'campaign' : mode;
    this.level = levelById(this.levelId || 1);
    // The fielded party owns the ruleset. Old Trial saves and recordings
    // keep their original hearts, hive production and retaliatory defenders.
    this.soloTrial = this.mode === 'labyrinth' && this.level.labyrinth === true
      && (!Array.isArray(heroKeys) || heroKeys.length === 1)
      && (snap ? snap.soloTrial === true && snap.heroKeys?.length === 1 : opts.soloTrial === true);
    this.baySections=!!this.level.castleFlagship&&(!snap||snap.baySections===true);
    this.northBayLock=!!this.level.castleFlagship&&(!snap||snap.northBayLock===true);
    this.wickOak=!!this.level.castleFlagship&&(!snap||snap.wickOak===true);
    this.prismShelf=!!this.level.castleFlagship&&(!snap||snap.prismShelf===true);
    this.heronFerry=!!this.level.castleFlagship&&(!snap||snap.heronFerry===true);
    this.blueLung=!!this.level.castleFlagship&&(!snap||snap.blueLung===true);
    this.lanternWhale=!!this.level.castleFlagship&&(!snap||snap.lanternWhale===true);
    this.mourningLoom=!!this.level.castleFlagship&&(!snap||snap.mourningLoom===true);
    this.siphonCrown=!!this.level.castleFlagship&&(!snap||snap.siphonCrown===true);
    this.starling=!!this.level.castleFlagship&&(!snap||snap.starling===true);
    this.emberVault=!!this.level.castleFlagship&&(!snap||snap.emberVault===true);
    this.stormglass=!!this.level.castleFlagship&&(!snap||snap.stormglass===true);
    this.ravineSections=!!this.level.castleFlagship&&(!snap||snap.ravineSections===true);
    this.ravineGates=!!this.level.castleFlagship&&(!snap||snap.ravineGates===true);
    this.millSections=!!this.level.castleFlagship&&(!snap||snap.millSections===true);
    this.ledger=!!this.level.castleFlagship&&(!snap||snap.ledger===true);
    this.orchard=!!this.level.castleFlagship&&(!snap||snap.orchard===true);
    this.harpSections=!!this.level.castleFlagship&&(!snap||snap.harpSections===true);
    this.cutNorthThroat=!!this.level.castleFlagship&&(!snap||snap.cutNorthThroat===true);
    this.gripBastions=!!this.level.castleFlagship&&(!snap||snap.gripBastions===true);
    this.rainJar=!!this.level.castleFlagship&&(!snap||snap.rainJar===true);
    this.hartsTable=!!this.level.castleFlagship&&(!snap||snap.hartsTable===true);
    this.letterwing=!!this.level.castleFlagship&&(!snap||snap.letterwing===true);
    this.stoneFace=!!this.level.castleFlagship&&(!snap||snap.stoneFace===true);
    this.redKilns=!!this.level.castleFlagship&&(!snap||snap.redKilns===true);
    this.nightDial=!!this.level.castleFlagship&&(!snap||snap.nightDial===true);
    this.gripWorks=!!this.level.castleFlagship&&(!snap||snap.gripWorks===true);
    this.pearlBell=!!this.level.castleFlagship&&(!snap||snap.pearlBell===true);
    this.emptySaddle=!!this.level.castleFlagship&&(!snap||snap.emptySaddle===true);
    this.ninthDescent=!!this.level.castleFlagship&&(!snap||snap.ninthDescent===true);
    this.paintedGiant=!!this.level.castleFlagship&&(!snap||snap.paintedGiant===true);
    this.violetStair=!!this.level.castleFlagship&&(!snap||snap.violetStair===true);
    this.bellTrench=!!this.level.castleFlagship&&(!snap||snap.bellTrench===true);
    this.rotaryYard=!!this.level.castleFlagship&&(!snap||snap.rotaryYard===true);
    this.protectedGateTowers=!!this.level.castleFlagship&&(!snap||snap.protectedGateTowers===true);
    this.protectedEconomy = !!this.level.castleFlagship
      && (snap ? snap.protectedEconomy === true : opts.protectedEconomy !== false);
    this.assemblySections=!!this.level.castleFlagship&&(!snap||snap.assemblySections===true);
    this.keelSections=!!this.level.castleFlagship&&(!snap||snap.keelSections===true);
    this.cutSections=!!this.level.castleFlagship&&(!snap||snap.cutSections===true);
    this.millGates=!!this.level.castleFlagship&&(!snap||snap.millGates===true);
    this.northBaySalvage=!!this.level.castleFlagship&&(!snap||snap.northBaySalvage===true);
    // The Keep's price is a gate, not a budget cut: every town now costs
    // KEEP_PRICE (src/claim.js), so the purse that lands starts with that much
    // more. After the claim a player holds exactly the gold the level was
    // tuned around — enough for any of the three openings (Cottage/Field,
    // Tower, Militia Camp) the first siege asks them to choose between.
    const economy = { startGold: START_GOLD, income: 1, pressure: 1, ...(this.level.economy || {}) };
    // A wall-kit survival map pays from kills only; the walls are the spend.
    const kitEconomy = this.mode === 'survival' ? gameKit(this)?.survival : null;
    if (kitEconomy) economy.income = kitEconomy.income;
    this.killGold = kitEconomy?.killGold ?? 1;
    this.waveNo = 0;
    this.economy = { ...economy, startGold: economy.startGold + (this.level.castleFlagship && (snap ? !!snap.commanderBases : Array.isArray(heroKeys) && heroKeys.length > 1) ? 0 : KEEP_PRICE) };
    this.boss = null;
    this.rngSeed = Number.isInteger(opts?.rngSeed) ? opts.rngSeed >>> 0 : 999;
    // The base culture: the castle's look and which army its camps muster
    // (config.js CULTURE_ARMIES). Part of the match like the difficulty.
    this.culture = cultureKey(snap ? snap.culture : opts?.culture);
    this.rng = makeRNG(this.rngSeed);

    this.gold = this.economy.startGold;
    this.coins = [];             // physical coins on the ground
    this.loot = [];              // items lying on the frontier, most of them hidden
    this._lootSerial = 0;        // per-game roll counter — see _scatterLoot()
    this._doctrineScorched = false;  // resolved by _refreshDoctrines()
    this._doctrineHollow = false;
    this.site = -1;              // chosen city site index (-1 = not founded yet)
    this.plots = [];             // generated when the city is founded
    this.buildings = [];
    this.units = [];
    this.zombies = [];
    this.occ = new Int32Array(map.size * map.size); // building id per tile
    this.gateIds = new Set();    // building ids friendlies may pass through
    this.flow = new FlowField(map);
    // The mirror field for the living: walls block, gates are the way through.
    // A squad caught inside its own rampart descends this to the nearest gate.
    this.exitField = new FlowField(map);
    // Swarm surges: corpse piles at the wall foot (state) and the field the
    // surge reads, where a wall is nearly open ground (derived, built with
    // the main field when the level runs surges).
    this.piles = new Map();
    this.swarmFlow = null;
    this.flowDirty = true;
    this.flowTimer = 0;

    // Hive nests: the enemy's producing bases. Each musters squads on its own
    // timer — raze one and you can hear the pressure drop.
    this.nests = (this.level.castleFlagship ? fortressTiles(map) : this.level.castleTrial ? castleTrialNests(map) : map.nestSpots || []).map((s, i) => {
      const hp = this.soloTrial
        ? Math.round(950 * (.5 + this.level.mult * .5) * Math.max(.8, this.diff.mult))
        : this.level.laneTest ? 3000 : Math.round(
          NEST_HP_BASE * (this.level.castleFlagship ? STRONGHOLDS[i].hp : 1) * (1 - NEST_HP_LEVEL_SHARE + NEST_HP_LEVEL_SHARE * this.level.mult)
          * Math.max(0.6, this.diff.mult),
        );
      return { id: i, x: s[0] + 0.5, z: s[1] + 0.5, hp, maxHp: hp, alive: true, musterT: this.level.castleFlagship ? 30+i*28 : 8 + i * 4, defendT: 0, ...(this.level.laneTest ? {name:'East Outpost'} : this.level.castleFlagship ? {name:STRONGHOLDS[i].name} : {}) };
    });

    // Lane nodes: the ground worth holding.
    // A node's KIND comes from the terrain and never changes. Its OWNER is a
    // separate fact, decided below, and the player does not learn it until they
    // have been close enough to survey the place.
    this.nodes = (map.nodeSpots || []).map((s, i) => ({
      id: i, x: s.x + 0.5, z: s.z + 0.5, name: s.name || `Node ${i + 1}`,
      kind: s.kind || 'clearing', def: NODE_KINDS[s.kind] || NODE_KINDS.clearing,
      owner: 'neutral', cap: 0, capOwner: null, gi: i, seen: false, looted: false,
    }));
    this.laneGraph = null;
    this.cityGi = -1;

    this.builders = null;
    this.builderOpening = (snap ? snap.builderOpening === true : opts.builderOpening === true)
      && !opts.worldArmy?.length && supportsBuilderOpening(this.level, this.mode);
    // Persist the simulation ruleset so old saves keep their original control
    // and placement logic, including when an unclaimed town is founded later.
    this.castleBotsV2 = !!(this.level.castleFlagship && this.builderOpening
      && (this.mode === 'campaign' || this.mode === 'battle-or-ally')
      && (snap ? snap.castleBotsV2 === true : opts.castleRules == null));
    this.armyRally = null;
    this.worldArmy = !this.level.castleFlagship && !this.level.conquest && Array.isArray(opts.worldArmy) ? opts.worldArmy.slice(0,4).map(n=>Math.max(0,Math.min(40,Math.floor(Number(n)||0)))) : [];
    this.expeditionLosses = this.worldArmy.map(()=>0);
    this.worldArmyDeployed = false;
    // Iron Rain is the standalone build/defend/conquer style. Expedition armies
    // and other custom modes keep their existing rules. Older saves opt out.
    this.ironRain = this.mode === 'campaign' && !this.worldArmy.length && !this.level.terrainStudy && !this.level.laneTest
      ? { prep: this.level.castleFlagship ? 80 : this.levelId === 1 ? 0 : ({casual:45, normal:30, brutal:20}[difficulty] ?? 30) + (this.levelId === 2 ? 20 : 0), commanderReleased: false }
      : null;
    this.stance = 'defend';      // army stance: defend | guard | attack (no micro)
    this.time = 0;
    this.threat = 0;             // the clock that replaced nightfall
    this.threatLevel = 1;
    // Campaign onboarding is a state machine, not a stack of timed tooltips.
    // It narrows the first build choice, names the first attack before it
    // arrives, and pays off the first defense. The state is lockstep-safe.
    this.firstSiege = this.mode === 'campaign' && this.levelId === 1
      ? { stage: 'opening', nestId: null, waveIds: [], reward: FIRST_SIEGE_REWARD, startedAt: null }
      : null;
    this.phase = 'found';
    this.claims = [];            // live claims { p, site, t, r } — the one order that needs the hero on the ground
    this.foundedAt = null;       // when the Keep rose — the daily clock counts from here
    this.finalStand = false;     // every hive razed — the counterattack is coming
    this.over = false;
    this.won = false;

    this.incomeT = SIEGE.incomeTick;
    this._incomeAcc = 0;
    this.incomeRate = 0;
    this._nodeT = 0;
    this._campT = 0;
    this._supportT = 0;
    this.brews = [];             // John's lingering beer-blast ground zones

    this.events = [];            // consumed by renderer/audio each frame
    this.messages = [];          // consumed by UI

    this.stats = {
      kills: 0, built: 0, lost: 0, coins: 0, nests: 0, nodes: 0, bestHeld: 0,
      heroDeaths: 0, troopsLost: 0, bossKillT: null, repaired: 0, spent: 0,
      damageTaken: {}, builtByKind: {}, lostByKind: {}, armyPeak: {},
    };
    this._armyPeakSampleAt = 0;

    // heroKeys entries: 'scott' (fresh) or { k, camp: { level, xp, items, relics } }
    // — the WC3-style persistent campaign hero each player brings along.
    const requested = Array.isArray(heroKeys) ? heroKeys : [heroKeys];
    const roster = this.level.conquest ? conquestRoster(snap?.heroKeys || requested, snap?.computerSeats, difficulty) : requested;
    this.heroSetups = (this.level.laneDuel && roster.length === 1 ? [...roster, 'sniper'] : roster)
      .map((e) => (typeof e === 'string' ? { k: e, camp: null } : { k: e.k, camp: e.camp || null, ...(Number.isInteger(e.team) && e.team >= 0 && e.team < 4 ? { team: e.team } : {}), ...(Object.hasOwn(DIFFICULTY, e.computer) ? { computer: e.computer } : e.human === true ? { human: true } : {}) }));
    this.heroKeys = this.heroSetups.map((e) => e.k);
    this.computerSeats = snap?.computerSeats ?? Object.fromEntries(this.heroSetups.flatMap((hero, index) =>
      index > 0 && hero.computer ? [[index, hero.computer]] : []));
    // Legacy Twin Outposts duel saves had an implicit computer in seat two.
    if (this.level.laneDuel && !this.level.conquest && !snap?.computerSeats && typeof roster[1] !== 'object') {
      this.computerSeats[1] ??= difficulty;
    }
    this.relics = [];
    for (const e of this.heroSetups) {
      for (const r of (e.camp && e.camp.relics) || []) if (!this.relics.includes(r)) this.relics.push(r);
    }
    this.relicMods = itemMods(this.relics);
    this.heroes = [];
    this.hero = null;            // heroes[0], kept for solo call sites

    // Labyrinth run state — zeros/nulls in every other mode.
    this.lives = 0;              // shared team lives; a hero's fall spends one
    this.checkpoint = null;      // where the fallen return: start, then each razed chamber
    this.blessingOffers = [];    // per-player [key,key,key] while a choice is open
    this.pursuitTime = 0;
    this.pursuitStage = 0;
    this.pursuitSpawnT = 120;
    this.labyrinthChoices = {};
    this.labyrinthEncounters = [];

    // Daily Siege only. Other modes leave these null so their snapshots and
    // lockstep hashes stay what they were.
    this.daily = null;
    this.dailyWave = 0;
    this.dailyCleared = 0;
    this.dailyMods = null;
    this.dailyResult = null;

    // Missing field on an older multiplayer save means one shared city, even after restore.
    this.commanderBases = (this.level.castleFlagship || this.level.laneDuel) && this.heroKeys.length > 1
      ? snap ? structuredClone(snap.commanderBases || null) : this.heroKeys.map(()=>({site:-1,gold:this.gold,incomeRate:0,incomeAcc:0,crew:null,stance:"defend",rally:null}))
      : null;
    this.instantTownClaim = (snap ? snap.instantTownClaim === true : opts.instantTownClaim === true)
      && !this.commanderBases && !opts.worldArmy?.length && supportsInstantTownClaim(this.level, this.mode);
    this.castleCapture=this.commanderBases && !this.level.laneDuel ? (snap?structuredClone(snap.castleCapture||null):{}) : null;
    this.soloCastleExpansion = this.level.castleFlagship && this.mode === 'campaign' && this.heroKeys.length === 1;
    // The existing ironRain snapshot carries this opt-in across saves.
    if (this.level.castleFlagship && this.ironRain && this.builderOpening
        && (snap ? snap.ironRain?.longSiege : opts.castleRules !== 58)) {
      this.ironRain.longSiege = true;
      // One hero must cross the whole map. Keep all twelve fronts, but
      // shorten solo sieges. Rebuild maximum HP before restoring current HP.
      if (this.soloCastleExpansion && this.diffKey !== 'brutal') {
        for (const nest of this.nests) nest.hp = nest.maxHp = Math.round(nest.maxHp * 0.9);
      }
    }
    this.castleExpansions = this.commanderBases || this.soloCastleExpansion ? structuredClone(snap?.castleExpansions || []) : null;
    this.castleRelations=this.commanderBases && (this.mode==='battle-or-ally' || this.level.laneDuel) ? (snap ? structuredClone(snap.castleRelations||null) : newCastleRelations('battle-or-ally',this.heroKeys.length)) : null;
    if (!snap && this.castleRelations && this.mode === 'battle-or-ally') {
      this.castleRelations.sides = this.heroSetups.map((hero, seat) => hero.team ?? seat);
    }
    if (snap) this._restore(snap);
    else {
      if (this.mode === 'daily') this._installDaily(opts?.daily);
      if (this.mode === 'labyrinth') this._setupLabyrinth();
      else if (this.level.conquest) setupConquest(this);
      else if (this.level.laneTest) this._setupLaneTest();
      else if (this.level.kitHold) this._setupCauldron();
      else this._setupStart();
    }
    this.siegeDoctrine = createSiegeDoctrine(this, snap);
  }

  // The day's spec is data. Gold modifiers apply once, before the opening.
  _installDaily(spec) {
    if (!spec || !Array.isArray(spec.waves)) return;
    this.daily = {
      day: String(spec.day || ''),
      seed: Number(spec.seed) >>> 0,
      waves: spec.waves.map((wave) => ({
        at: Number(wave.at) || 0,
        count: Math.max(0, wave.count | 0),
        kind: typeof wave.kind === 'string' ? wave.kind : 'walker',
      })),
      timeCap: Number(spec.timeCap) > 0 ? Number(spec.timeCap) : 600,
    };
    this.dailyMods = new Set(Array.isArray(spec.modifiers) ? spec.modifiers.filter((id) => typeof id === 'string') : []);
    if (this.dailyMods.has('fat_purse')) this.gold = Math.round(this.gold * 1.4);
    else if (this.dailyMods.has('thin_purse')) this.gold = Math.round(this.gold * 0.75);
  }

  _dailySnap() {
    return {
      day: this.daily.day,
      seed: this.daily.seed >>> 0,
      waves: this.daily.waves.map((wave) => ({ at: wave.at, count: wave.count, kind: wave.kind })),
      timeCap: this.daily.timeCap,
      mods: this.dailyMods ? [...this.dailyMods] : [],
      wave: this.dailyWave,
      cleared: this.dailyCleared,
    };
  }

  _campEvery(every) {
    return this.dailyMods?.has('slow_camps') ? every * 1.25 : every;
  }

  // ---------- save / restore (v6: protected cliff approaches and aligned posterns) ----------
  // Plot state restores BY ID and plot ids are positional, so any change to the
  // order `generatePlots` lays a city out invalidates older snapshots. Bump the
  // version when that happens — a stale save restores a house's tier onto a
  // gate tower and looks like a corrupted city.

  snapshot() {
    return {
      v: SNAPSHOT_VERSION, seed: this.map.seed, diff: this.diffKey, heroKeys: this.heroKeys, level: this.levelId, mode: this.mode,
      ...(this.map.clearingYards === false ? { clearingYards: false } : {}),
      ...(this.castleBotsV2 ? { castleBotsV2: true } : {}),
      ...(this.level.laneDuel || Object.keys(this.computerSeats).length ? { computerSeats: { ...this.computerSeats } } : {}),
      culture: this.culture,
      ...(this.protectedEconomy ? { protectedEconomy: true } : {}),
      ...(this.level.reconstruction ? { layoutVersion: this.level.layoutVersion,...(this.wickOak?{wickOak:true}:{}),...(this.prismShelf?{prismShelf:true}:{}),...(this.heronFerry?{heronFerry:true}:{}),...(this.blueLung?{blueLung:true}:{}),...(this.lanternWhale?{lanternWhale:true}:{}),...(this.mourningLoom?{mourningLoom:true}:{}),...(this.siphonCrown?{siphonCrown:true}:{}),...(this.starling?{starling:true}:{}),...(this.emberVault?{emberVault:true}:{}),...(this.stormglass?{stormglass:true}:{}),...(this.ravineSections?{ravineSections:true}:{}),...(this.ravineGates?{ravineGates:true}:{}),...(this.ledger?{ledger:true}:{}),...(this.orchard?{orchard:true}:{}),...(this.harpSections?{harpSections:true}:{}),...(this.cutNorthThroat?{cutNorthThroat:true}:{}),...(this.gripBastions?{gripBastions:true}:{}),...(this.rainJar?{rainJar:true}:{}),...(this.hartsTable?{hartsTable:true}:{}),...(this.letterwing?{letterwing:true}:{}),...(this.stoneFace?{stoneFace:true}:{}),...(this.redKilns?{redKilns:true}:{}),...(this.nightDial?{nightDial:true}:{}),...(this.gripWorks?{gripWorks:true}:{}),...(this.pearlBell?{pearlBell:true}:{}),...(this.emptySaddle?{emptySaddle:true}:{}),...(this.ninthDescent?{ninthDescent:true}:{}),...(this.paintedGiant?{paintedGiant:true}:{}),...(this.violetStair?{violetStair:true}:{}),...(this.bellTrench?{bellTrench:true}:{}),...(this.rotaryYard?{rotaryYard:true}:{}),...(this.protectedGateTowers?{protectedGateTowers:true}:{}),...(this.assemblySections?{assemblySections:true}:{}),...(this.keelSections?{keelSections:true}:{}),...(this.cutSections?{cutSections:true}:{}),...(this.millSections?{millSections:true}:{}),...(this.millGates?{millGates:true}:{}),castlePlanVersion:this.castlePlanVersion,...(this.baySections?{baySections:true}:{}),...(this.northBayLock?{northBayLock:true}:{}),...(this.northBaySalvage?{northBaySalvage:true}:{}) } : {}),
      ...(this.mode === 'daily' && this.daily ? { daily: this._dailySnap() } : {}),
      time: snapNum(this.time), threat: snapNum(this.threat), threatLevel: this.threatLevel,
      phase: this.phase, finalStand: this.finalStand ? 1 : 0,
      claims: this.claims.map((c) => ({ p: c.p, site: c.site, t: snapNum(c.t), r: c.r })),
      foundedAt: this.foundedAt == null ? null : snapNum(this.foundedAt),
      gold: snapNum(this.gold),
      ...(this.castleCapture?{castleCapture:structuredClone(this.castleCapture)}:{}),
      ...(this.castleExpansions?.length?{castleExpansions:structuredClone(this.castleExpansions)}:{}),
      ...(this.siegeDoctrine ? { siegeDoctrine: structuredClone(this.siegeDoctrine) } : {}),
      ...(this.castleRelations ? {castleRelations:structuredClone(this.castleRelations)} : {}),
      ...(this.conquest ? { conquest: structuredClone(this.conquest) } : {}),
      ...(this._conquestWarnings ? { conquestWarnings: structuredClone(this._conquestWarnings) } : {}),
      ...(this.commanderBases ? {commanderBases:structuredClone(this.commanderBases)} : {}),
      site: this.site, ...(this.commanderBases ? {commandHqId:this.hq?.id??null}:{}),
      stance: this.stance,
      worldArmy: [...this.worldArmy], expeditionLosses:[...this.expeditionLosses], worldArmyDeployed:this.worldArmyDeployed,
      armyRally: this.armyRally ? {...this.armyRally} : null,
      ironRain: this.ironRain ? { ...this.ironRain, prep: snapNum(this.ironRain.prep) } : null,
      ...(this.level.castleFlagship && this.castleQuests ? {castleQuests:structuredClone(this.castleQuests)} : {}),
      builders: this.builders ? JSON.parse(JSON.stringify(this.builders)) : null,
      ...(this.soloTrial ? { soloTrial: true } : {}),
      ...(this.builderOpening ? { builderOpening: true } : {}),
      ...(this.instantTownClaim ? { instantTownClaim: true } : {}),
      firstSiege: this.firstSiege ? {
        stage: this.firstSiege.stage, nestId: this.firstSiege.nestId,
        waveIds: [...this.firstSiege.waveIds], reward: this.firstSiege.reward, startedAt: this.firstSiege.startedAt,
      } : null,
      relics: [...this.relics],
      // Labyrinth run state. Offers are snapshotted so a save restored
      // mid-choice reproduces the exact same three options.
      lives: this.lives,
      checkpoint: this.checkpoint ? { x: snapNum(this.checkpoint.x), z: snapNum(this.checkpoint.z) } : null,
      blessingOffers: this.blessingOffers.map((o) => (o ? [...o] : null)),
      pursuit: [snapNum(this.pursuitTime), this.pursuitStage, snapNum(this.pursuitSpawnT)],
      labyrinthChoices: { ...this.labyrinthChoices },
      labyrinthEncounters: this.labyrinthEncounters.map((e) => ({ ...e })),
      flowSeeds: this.mode === 'labyrinth' ? [...(this._flowSeeds || [])] : null,
      flowT: snapNum(this.flowTimer),
      // A building change this tick marks the fields dirty; the live game
      // rebuilds them (and resets the clock) at the top of the next tick, so
      // a restored one must too.
      flowDirty: !!this.flowDirty,
      timers: {
        waveNo: this.waveNo | 0, incomeT: snapNum(this.incomeT), incomeAcc: snapNum(this._incomeAcc), incomeRate: snapNum(this.incomeRate),
        nodeT: snapNum(this._nodeT), campT: snapNum(this._campT), supportT: snapNum(this._supportT), armyPeakSampleAt: snapNum(this._armyPeakSampleAt), bossSpawnT: this.bossSpawnT != null ? snapNum(this.bossSpawnT) : null,
        // The under-attack alert's cooldown: its message takes an id.
        ...(this._uaT != null ? { uaT: snapNum(this._uaT) } : {}),
        ...(this._flood ? { flood: [this._flood.wave, this._flood.left] } : {}),
        ...(this._swarmPurse ? { swarmPurse: this._swarmPurse } : {}),
        ...(this._manT != null ? { manT: snapNum(this._manT) } : {}),
      },
      brews: this.brews.map((b) => ({
        ...(b.ownerSeat != null ? { ownerSeat: b.ownerSeat } : {}),
        x: snapNum(b.x), z: snapNum(b.z), r: snapNum(b.r),
        t: snapNum(b.t), slow: snapNum(b.slow), tickT: snapNum(b.tickT || 0),
      })),
      nests: this.nests.map((n) => [snapNum(n.hp), n.alive ? 1 : 0, snapNum(n.musterT), snapNum(n.defendT || 0),
        ...(n.specialistReadyAt != null ? [snapNum(n.specialistReadyAt)] : [])]),
      nodes: this.nodes.map((n) => [n.owner, snapNum(n.cap), n.capOwner || '', n.seen ? 1 : 0, n.empty ? 1 : 0, n.looted ? 1 : 0]),
      stats: {
        ...this.stats,
        damageTaken: { ...(this.stats.damageTaken || {}) },
        builtByKind: { ...(this.stats.builtByKind || {}) },
        lostByKind: { ...(this.stats.lostByKind || {}) },
        armyPeak: { ...(this.stats.armyPeak || {}) },
      },
      rng: this.rng.getState(), nextId: this.nextId, steps: this.steps, rngSeed: this.rngSeed, lootSerial: this._lootSerial || 0,
      plots: this.plots.map((p) => ({
                id: p.id, ...(ownedGate(this,p) ? {gateOpen: this.castleBotsV2 && this.commanderBases ? p.gateOpen : !!p.gateOpen} : {}), ...(p.doorTier?{doorTier:p.doorTier}:{}), ...(p.kind==="outpost" && p.ownerSeat!=null?{ownerSeat:p.ownerSeat}:{}), tier: p.tier, paid: 0, branch: p.branch,
        work: p.work ? {
          mode: p.work.mode, cost: snapNum(p.work.cost), time: snapNum(p.work.time),
          left: snapNum(p.work.left), branch: p.work.branch || null,
          owner: p.work.owner === 'crew' ? 'crew' : 'hero', player: p.work.player | 0,
          ...(p.work.manualCrew ? { manualCrew: true } : {}),
          hp: snapNum(p.work.hp || 0),
        } : null,
        ruined: p.ruined ? 1 : 0, musterT: p.musterT != null ? snapNum(p.musterT) : null,
        musterSeq: p.musterSeq || 0,
      })),
      buildings: this.buildings.map((b) => ({
        id: b.id, p: b.plotId, x: b.x, z: b.z, hp: snapNum(b.hp), g: b.gate ? 1 : 0,
        pr: b.priority || 0, cd: snapNum(b.cooldown || 0), stun: snapNum(b.stunT || 0),
      })),
      coins: this.coins.map((cn) => [cn.id, snapNum(cn.x), snapNum(cn.z), cn.v]),
      units: this.units.filter((u) => !u.hero).map((u) => ({
        id: u.id, ...(u.ownerSeat!=null?{ownerSeat:u.ownerSeat}:{}), expeditionOwner:u.expeditionOwner ?? null, k: u.key, x: snapNum(u.x), z: snapNum(u.z),
        order: this.units.indexOf(u), ...(this.conquest && u.dead ? { dead:true } : {}),
        hp: snapNum(u.hp), camp: u.camp || 0,
        ...(u.rosterUpgrade ? { rosterUpgrade: u.rosterUpgrade } : {}),
        ...(u.conquestPost != null ? { conquestPost: u.conquestPost } : {}),
        ...(u.sortiePhase ? {
          sortiePhase: u.sortiePhase, sortieTarget: u.sortieTarget.map(snapNum),
          sortieExit: u.sortieExit.map(snapNum),
        } : {}),
        ...(u.deck ? { deck: { ...u.deck } } : {}),
        hx: snapNum(u.holdX || u.x), hz: snapNum(u.holdZ || u.z), ho: u.holdOrder ? 1 : 0, fi: u.focusId ?? null,
        cd: snapNum(u.cooldown || 0), rt: snapNum(u.retargetT || 0), facing: snapNum(u.facing || 0),
        target: u.target ? u.target.id : null, targetNest: u.targetNest ? u.targetNest.id : null,
        node: u.targetNodeId != null ? u.targetNodeId : -1, gi: u.targetGi ?? -1,
        route: snapRoute(u.route), routeI: u.routeI || 0, routeStuck: snapNum(u.routeStuck || 0),
        routeBest: Number.isFinite(u.routeBest) ? snapNum(u.routeBest) : null, repathT: snapNum(u.repathT || 0),
        gateExit: u.gateExit ? 1 : 0, gateCool: snapNum(u.gateCool || 0),
        exitDx: u.exitDx != null ? snapNum(u.exitDx) : null,
        exitDz: u.exitDz != null ? snapNum(u.exitDz) : null,
        ...(this.conquest && u.killCount ? { killCount: u.killCount } : {}),
        ...(this.conquest && u.auraArmor ? { auraArmor: snapNum(u.auraArmor) } : {}),
        shield: snapNum(u.shieldHp || 0), spellBuffs:u.spellBuffs ? structuredClone(u.spellBuffs) : null,
        squad: u.squadId || null, squadI: u.squadIndex ?? -1, squadN: u.squadSize || 0,
        // Temporary allies (Tiger's clones, Aaron's spirit) carry a lifespan and
        // a per-instance stat override instead of the shared UNITS[key] def.
        temp: u.temp ? 1 : 0, expire: u.expireT != null ? snapNum(u.expireT) : null,
        ownerHero: u.ownerHeroId != null ? u.ownerHeroId : null,
        def: u.temp ? Object.fromEntries(
          ['hp', 'dmg', 'range', 'rof', 'speed', 'noise', 'color', 'melee', 'shotgun', 'splash']
            .filter((key) => u.def[key] != null)
            .map((key) => [key, typeof u.def[key] === 'number' ? snapNum(u.def[key]) : u.def[key]]),
        ) : null,
      })),
      heroes: this.heroes.map((h) => ({
        id: h.id, k: h.key, x: snapNum(h.x), z: snapNum(h.z), hp: snapNum(h.hp),
        order: this.units.indexOf(h),
        dead: !!h.dead, reviveT: snapNum(h.reviveT || 0),
        level: h.level, xp: snapNum(h.xp), cd: snapNum(h.abilCd), abilityCds: abilityCooldowns(h), spells: h.spells ? structuredClone(h.spells) : null,
        atkCd: snapNum(h.cooldown || 0), rt: snapNum(h.retargetT || 0), facing: snapNum(h.facing || 0),
        moving: !!h.moving, mx: snapNum(h.mx || 0), mz: snapNum(h.mz || 0), sprint: !!h.sprint, pay: !!h.payHold,
        ox: h.orderX == null ? null : snapNum(h.orderX), oz: h.orderZ == null ? null : snapNum(h.orderZ),
        ...(h.raidSeat!=null?{raidSeat:h.raidSeat,raidSite:h.raidSite??null}:{}), ok: h.orderKind || null, oi: h.orderId ?? null,
        attack: h.attack ? structuredClone(h.attack) : null, attackShots: structuredClone(h.attackShots || []),
        attackRecovery: h.attackRecovery || 0, attackSerial: h.attackSerial || 0,
        coinAcc: snapNum(h._coinAcc || 0), auraT: snapNum(h._auraT || 0),
        focusId: h.focusId ?? null,
        ...(this.conquest && h.killCount ? { killCount: h.killCount } : {}),
        ...(this.castleRelations ? {
          heroKills: h.heroKills, heroAssists: h.heroAssists, heroDeaths: h.heroDeaths,
          heroHits: { ...h.heroHits }, heroRewardStep: h.heroRewardStep,
        } : {}),
        target: h.target ? h.target.id : null, targetNest: h.targetNest ? h.targetNest.id : null,
        stealth: !!h.stealth, weaveT: snapNum(h.weaveT || 0), weaveDmg: snapNum(h.weaveDmg || 0),
        ...(h.weaveHits ? { weaveHits: [...h.weaveHits] } : {}),
        weaveKey: h.weaveKey || 0, hasteT: snapNum(h.hasteT || 0), hasteMult: snapNum(h.hasteMult || 1),
        ...(this.conquest && h.auraArmor ? { auraArmor: snapNum(h.auraArmor) } : {}),
        shield: snapNum(h.shieldHp || 0), spellBuffs:h.spellBuffs ? structuredClone(h.spellBuffs) : null,
        fortifyT: snapNum(h.fortifyT || 0), fortifyArmor: snapNum(h.fortifyArmor || 0), fortifyThorns: snapNum(h.fortifyThorns || 0),
        summonId: h._summonId != null ? h._summonId : null, procT: { ...(h._procT || {}) },
        items: [...(h.items || [])],
        pack: [...(h.pack || [])],
        equip: { ...(h.equipment || {}) },
        style: h.characterStyle ? structuredClone(h.characterStyle) : null,
        set: h.activeSet || 0, swapCd: snapNum(h.swapCd || 0),
        dodgeT: snapNum(h.dodgeT || 0), dodgeIT: snapNum(h.dodgeIT || 0),
        dodgeCd: snapNum(h.dodgeCd || 0),
        dodgeX: snapNum(h.dodgeX || 0), dodgeZ: snapNum(h.dodgeZ || 0),
        treeMods: h.treeMods ? { ...h.treeMods } : null,
        treeSets: h.treeSets ? h.treeSets.map((bag) => ({ ...bag })) : null,
        doctrines: [...(h.doctrines || [])],
        blessings: [...(h.blessings || [])],
        fallen: h.fallen ? 1 : 0,
        upgrades: { ...h.upgrades },
      })),
      loot: this.loot.map((l) => [l.key, snapNum(l.x), snapNum(l.z), l.hidden ? 1 : 0, snapNum(l.cool || 0)]),
      zombies: this.zombies.map((z) => [z.type, snapNum(z.x), snapNum(z.z), snapNum(z.hp), z.state, z.wave ? 1 : 0, z.boss ? 1 : 0, z.enraged ? 1 : 0, {
        id: z.id, dx: snapNum(z.dirX || 0), dz: snapNum(z.dirZ || 0),
        ...(this.conquest && z.dead ? { dead:true } : {}),
        timer: snapNum(z.timer || 0), atk: snapNum(z.atkT || 0),
        windup: z.windup ? { ...z.windup } : null, killCount:z.killCount||0,
        targetU: z.targetU ? z.targetU.id : null, anim: snapNum(z.phase || 0), hit: snapNum(z.hitFlash || 0),
        stun: snapNum(z.stunT || 0), slow: snapNum(z.slowT || 0), slowMul: snapNum(z.slowMul || 1),
        ...(z.fieldSlows ? { fieldSlows: { ...z.fieldSlows } } : {}),
        progress: snapNum(z.progressT || 0), px: snapNum(z.px || 0), pz: snapNum(z.pz || 0),
        retarget: snapNum(z.retarget || 0), stuck: snapNum(z.stuckT || 0), burst: !!z.burst,
        route: snapRoute(z.route), routeI: z.routeI || 0, routeStuck: snapNum(z.routeStuck || 0),
        routeBest: Number.isFinite(z.routeBest) ? snapNum(z.routeBest) : null, repathT: snapNum(z.repathT || 0),
        frenzy: snapNum(z.frenzy || 0), speedMul: snapNum(z.speedMul || 1), raider: !!z.raider,
        armor: snapNum(z.armor || 0), maxHp: snapNum(z.maxHp || 0),
        ...(z.dailyWave != null ? { dailyWave: z.dailyWave } : {}),
        ...(z.stride ? { stride: snapNum(z.stride) } : {}),
        spawnT: snapNum(z.spawnT || 0), roarT: snapNum(z.roarT || 0), bossPhase: z.bossPhase || 0,
        // A spitter mid-volley holds still while _spitTarget is set.
        spit: z._spitTarget ? z._spitTarget.id : null,
        ...(z.swarm ? { swarm: 1, pressK: z.pressK ?? null, pressT: snapNum(z.pressT || 0),
          climb: z.climb ? { ...z.climb } : null,
          ...(z.ladderK != null ? { ladderK: z.ladderK, latch: [z.latchX, z.latchZ] } : {}),
          ...(z.fall ? { fall: { ...z.fall } } : {}),
          ...(z.pour ? { pour: 1 } : {}) } : {}),
      }]),
      piles: snapPiles(this),
      ladders: snapLadders(this),
      breaches: snapBreaches(this),
      night: snapNight(this),
    };
  }

  _restore(snap) {
    this._restoring = true;
    if (snap.daily && this.mode === 'daily') {
      const saved = snap.daily;
      this.daily = {
        day: saved.day,
        seed: Number(saved.seed) >>> 0,
        waves: (saved.waves || []).map((wave) => ({ at: wave.at, count: wave.count, kind: wave.kind })),
        timeCap: saved.timeCap,
      };
      this.dailyMods = new Set(saved.mods || []);
      this.dailyWave = saved.wave || 0;
      this.dailyCleared = saved.cleared || 0;
    }
    if (this.level.conquest) {
      this.conquest = structuredClone(snap.conquest);
      if (this.conquest) this.conquest.contributions ??= contributionRows(this);
    }
    if (this.conquest && snap.conquestWarnings) this._conquestWarnings = structuredClone(snap.conquestWarnings);
    this.time = snap.time;
    this.threat = snap.threat || 0;
    this.threatLevel = snap.threatLevel || 1;
    this.phase = snap.phase === 'found' ? 'found' : 'live';
    this.finalStand = this.mode !== 'survival' && !!snap.finalStand; // legacy Survival saves could set a campaign finale
    this.ironRain = snap.ironRain ? { ...snap.ironRain } : null;
    if(this.level.castleFlagship && snap.castleQuests)this.castleQuests=structuredClone(snap.castleQuests);
    this.gold = snap.gold;
    this.claims = Array.isArray(snap.claims) ? snap.claims.map((c) => ({ p: c.p | 0, site: c.site | 0, t: +c.t || 0, r: +c.r || CLAIM_RADIUS })) : [];
    this.foundedAt = snap.foundedAt == null ? null : +snap.foundedAt;
    this.site = snap.site ?? -1;
    this.stance = snap.stance || 'defend';
    this.worldArmy = [...(snap.worldArmy || [])]; this.expeditionLosses=[...(snap.expeditionLosses||[])];this.worldArmyDeployed=!!snap.worldArmyDeployed;
    this.armyRally = snap.armyRally ? {...snap.armyRally} : null;
    this.builders = this.mode !== 'labyrinth' && snap.builders ? JSON.parse(JSON.stringify(snap.builders)) : null;
    this.firstSiege = snap.firstSiege ? {
      stage: snap.firstSiege.stage || 'opening', nestId: snap.firstSiege.nestId ?? null,
      waveIds: [...(snap.firstSiege.waveIds || [])], reward: snap.firstSiege.reward || FIRST_SIEGE_REWARD,
      startedAt: Number.isFinite(snap.firstSiege.startedAt) ? snap.firstSiege.startedAt : snap.firstSiege.stage === 'opening' ? null : this.time,
    } : null;
    if (this.site >= 0) {
      const primary=this.commanderBases?.findIndex(b=>b.site===this.site)??0;
      const savedIds=new Set(snap.plots.map(q=>q.id));
      this.plots=primary>=0?this._sitePlots(this.site,primary).filter(q=>!this.commanderBases||savedIds.has(q.id)):[];
      this._claimed = true; // ownership comes from the save, not a fresh roll
      this._buildLaneSystems(this.map.sites[this.site]);
      if(this.commanderBases || this.soloCastleExpansion){
        // Preserve original claim/iteration order even when the host claims last.
        for(const group of new Set(snap.plots.map(q=>Math.floor(q.id/100000)))){
          const seat=group-1,base=this.commanderBases?.[seat],annex=this.expansionAt(group-10);
          if(base?.site>=0 && seat!==primary)this.plots.push(...this._sitePlots(base.site,seat).filter(q=>savedIds.has(q.id)));
          else if(group>=10 && annex?.state==='held')this.plots.push(...this._sitePlots(annex.site,annex.ownerSeat,true).filter(q=>savedIds.has(q.id)));
        }
        const byId=new Map(this.plots.map(q=>[q.id,q]));this.plots=snap.plots.map(ps=>byId.get(ps.id)).filter(Boolean);
        if (this.commanderBases) this.builders=this.commanderBases[0].crew;
      }
    }
    this.relics = [...(snap.relics || [])];
    this.relicMods = itemMods(this.relics);
    this.lives = snap.lives ?? 0;
    this.checkpoint = snap.checkpoint ? { x: snap.checkpoint.x, z: snap.checkpoint.z } : null;
    this.blessingOffers = (snap.blessingOffers || []).map((o) => (o ? [...o] : null));
    [this.pursuitTime, this.pursuitStage, this.pursuitSpawnT] = snap.pursuit || [0, 0, 120];
    this.labyrinthChoices = { ...(snap.labyrinthChoices || {}) };
    this.labyrinthEncounters = (snap.labyrinthEncounters || []).map((e) => ({ ...e }));
    if (this.mode === 'labyrinth' && !this.labyrinthEncounters.length) {
      this.labyrinthEncounters = (this.map.labyrinthLayout?.encounters || []).map((e) => ({
        key: e.key, nest: e.nest, status: 'waiting', wave: 0, waveT: 0,
      }));
    }
    if (this.mode === 'labyrinth' && this.checkpoint) {
      // offMap is not snapshotted; it is a pure function of the map and any
      // point inside the corridor, and the checkpoint always is one — so the
      // same pruning re-derives the exact same partition on every restore.
      this._pruneUnreachable(this.checkpoint);
    }
    const timers = snap.timers || {};
    this.waveNo = timers.waveNo ?? this.waveNo ?? 0;
    this.incomeT = timers.incomeT ?? this.incomeT;
    this._incomeAcc = timers.incomeAcc ?? 0;
    this.incomeRate = timers.incomeRate ?? 0;
    this._nodeT = timers.nodeT ?? 0;
    this._campT = timers.campT ?? 0;
    this._supportT = timers.supportT ?? 0;
    this._armyPeakSampleAt = timers.armyPeakSampleAt ?? 0;
    if (timers.uaT != null) this._uaT = timers.uaT;
    this._swarmPurse = timers.swarmPurse || 0;
    this._flood = timers.flood ? { wave: timers.flood[0], left: timers.flood[1] } : undefined;
    if (timers.manT != null) this._manT = timers.manT;
    this.bossSpawnT = timers.bossSpawnT ?? null;
    (snap.nests || []).forEach(([hp, alive, musterT, defendT, specialistReadyAt], i) => {
      if (this.nests[i]) {
        this.nests[i].hp = hp;
        this.nests[i].alive = !!alive;
        if (musterT != null) this.nests[i].musterT = musterT;
        if (defendT != null) this.nests[i].defendT = defendT;
        if (specialistReadyAt != null) this.nests[i].specialistReadyAt = specialistReadyAt;
      }
    });
    (snap.nodes || []).forEach(([owner, cap, capOwner, seen, empty, looted], i) => {
      const n = this.nodes[i];
      if (!n) return;
      n.owner = owner || 'neutral';
      n.cap = cap || 0;
      n.capOwner = capOwner || null;
      n.seen = !!seen;
      n.empty = !!empty;
      n.looted = !!looted;
    });
    this.stats = {
      nests: 0, nodes: 0, bestHeld: 0, heroDeaths: 0, troopsLost: 0, bossKillT: null, repaired: 0,
      spent: 0, damageTaken: {}, builtByKind: {}, lostByKind: {}, armyPeak: {}, ...snap.stats,
      damageTaken: { ...(snap.stats?.damageTaken || {}) },
      builtByKind: { ...(snap.stats?.builtByKind || {}) },
      lostByKind: { ...(snap.stats?.lostByKind || {}) },
      armyPeak: { ...(snap.stats?.armyPeak || {}) },
    };
    this.loot = (snap.loot || []).map(([key, x, z, hidden, cool]) => ({
      id: this.nextId++, key, x, z, hidden: !!hidden, cool: cool || 0,
    }));

    // Before timed orders, crew escrow lived on the crew, not the plot.
    // Repay it once on import and let the crew plan using its current reserve.
    for (const crew of this.commanderBases ? this.commanderBases.map(b=>b.crew) : [this.builders]) {
      if (!(crew?.paid > 0)) continue;
      const paid=crew.paid;
      this._creditSeat(crew.ownerSeat??0,paid);
      this.stats.spent=Math.max(0,this.stats.spent-paid);
      crew.spent=Math.max(0,(crew.spent||0)-paid);
      Object.assign(crew,{paid:0,job:null,route:[],replan:0});
    }
    for (const ps of snap.plots) {
      const p = this.plots.find((o) => o.id === ps.id);
      if (p) {
        if(this.commanderBases && p.kind==="outpost")p.ownerSeat=ps.ownerSeat;
        // A pre-door save on a door kit keeps friendly passage.
        // An unbuilt gate has no owner decision yet. Do not restore it as closed.
        if (ownedGate(this,p)) p.gateOpen = this.castleBotsV2 && this.commanderBases
          ? ps.gateOpen : ps.gateOpen ?? (!!gameKit(this)?.doors || !!this.commanderBases);
        if(ps.doorTier)p.doorTier=ps.doorTier;
        p.tier = ps.tier; p.paid = 0; p.branch = ps.branch;
        p.work = ps.work && ps.work.mode ? {
          mode: ps.work.mode, cost: ps.work.cost, time: ps.work.time, left: ps.work.left,
          branch: ps.work.branch || null,
          owner: ps.work.owner === 'crew' ? 'crew' : 'hero',
          player: ps.work.player | 0, hp: ps.work.hp || 0,
          ...(ps.work.manualCrew ? { manualCrew: true } : {}),
        } : null;
        // Older snapshots parked a partial hold on the plot. Return it.
        if (!p.work && ps.paid > 0) {
          this._creditSeat(ps.ownerSeat??0,ps.paid);
          this.stats.spent = Math.max(0, this.stats.spent - ps.paid);
        }
        p.ruined = !!ps.ruined;
        if (ps.musterT != null) p.musterT = ps.musterT;
        p.musterSeq = ps.musterSeq || 0;
      }
    }
    for (const bs of snap.buildings) {
      const plot = this.plots.find((o) => o.id === bs.p);
      if (!plot) continue;
      const def = this.tierDef(plot, plot.tier);
      const b = this._addBuilding(plot, bs.x, bs.z, def, !!bs.g, bs.id, bs.hp);
      if (b) {
        b.priority = bs.pr || 0;
        b.cooldown = bs.cd || 0;
        b.stunT = bs.stun || 0;
      }
    }
    this.hq = (this.commanderBases && this.buildings.find(b=>b.id===snap.commandHqId)) || this.buildings.find((b) => b.kind === 'hq') || (this.commanderBases && this.buildings.find(b=>b.expansionHall));
    this.coins = (snap.coins || []).map((saved) => {
      const [id, x, z, v] = saved.length >= 4 ? saved : [this.nextId++, saved[0], saved[1], saved[2]];
      return { id, x, z, v };
    });
    this.brews = (snap.brews || []).map((b) => ({
      ...(b.ownerSeat != null ? { ownerSeat: b.ownerSeat } : {}),
      x: b.x, z: b.z, r: b.r, t: b.t, slow: b.slow, tickT: b.tickT || 0,
    }));

    const actorsById = new Map();
    const zombiesById = new Map();
    const pendingActorTargets = [];
    const pendingZombieTargets = [];
    const autonomousArmy = combinedArmsFor(this.levelId, this.mode);
    let hadDirectArmyOrders = false;

    for (const us of snap.units) {
      const u = this._spawnUnit(us.k, us.x, us.z, us.camp || null, us.ownerSeat, us.rosterUpgrade);
      if (us.ownerSeat != null) u.ownerSeat = us.ownerSeat;
      if (this.conquest && us.dead) u.dead = true;
      if (us.conquestPost != null) u.conquestPost = us.conquestPost;
      u.expeditionOwner = us.expeditionOwner ?? null;
      if (us.k === 'strike_plane') {
        u.sortiePhase = us.sortiePhase;
        u.sortieTarget = us.sortieTarget;
        u.sortieExit = us.sortieExit;
      }
      u.id = us.id; // keep saved ids so they can't collide with future spawns
      u.hp = us.hp;
      u.deck=us.deck?{...us.deck}:null;u.holdX = us.hx; u.holdZ = us.hz; u.holdOrder = !!us.ho; u.focusId = us.fi ?? null;
      u.cooldown = us.cd || 0;
      u._restoreOrder = us.order ?? Number.MAX_SAFE_INTEGER;
      u.retargetT = us.rt || 0;
      u.facing = us.facing || 0;
      if (us.node != null && us.node >= 0) u.targetNodeId = us.node;
      u.targetGi = us.gi ?? -1;
      u.route = us.route || null;
      u.routeI = us.routeI || 0;
      u.routeStuck = us.routeStuck || 0;
      u.routeBest = us.routeBest == null ? Infinity : us.routeBest;
      u.repathT = us.repathT || 0;
      u.gateExit = !!us.gateExit;
      u.gateCool = us.gateCool || 0;
      u.exitDx = us.exitDx ?? null;
      u.exitDz = us.exitDz ?? null;
      // Guards strike before this tick's aura refresh. Preserve the armor
      // in effect at the snapshot boundary, including a pending slam.
      if (this.level.conquest) u.auraArmor = snapNum(us.auraArmor);
      u.shieldHp = us.shield || 0;u.spellBuffs=us.spellBuffs ? structuredClone(us.spellBuffs) : null;
      if (this.level.conquest) u.killCount = us.killCount || 0;
      u.squadId = us.squad || null;
      u.squadIndex = us.squadI ?? -1;
      u.squadSize = us.squadN || 0;
      if (autonomousArmy && (u.holdOrder || u.focusId != null)) {
        hadDirectArmyOrders = true;
        u.holdOrder = false; u.focusId = null;
        u.route = null; u.targetGi = -1; u.gateExit = false;
      }
      if (us.temp) {
        u.temp = true;
        u.expireT = us.expire;
        u.ownerHeroId = us.ownerHero;
        const savedDef = us.def || (us.defHp != null ? { hp: us.defHp, dmg: us.defDmg } : null);
        if (savedDef) u.def = { ...u.def, ...savedDef };
        u.maxHp = savedDef && savedDef.hp != null ? savedDef.hp : u.maxHp;
      }
      actorsById.set(u.id, u);
      pendingActorTargets.push([u, us]);
    }
    for (const hs of snap.heroes) {
      const h = this._spawnHero(hs.k, hs.x, hs.z, {
        level: hs.level, xp: hs.xp, items: hs.items || [], pack: hs.pack || [], upgrades: hs.upgrades || {},
        equipment: hs.equip || {},
        treeMods: hs.treeMods || null,
        treeSets: hs.treeSets || null,
        doctrines: hs.doctrines || [],
        activeSet: hs.set || 0,
        characterStyle: hs.style || null,
      });
      if (hs.id) h.id = hs.id;
      if (hs.blessings && hs.blessings.length) {
        h.blessings = [...hs.blessings];
        this._refreshPackMods(h); // blessings count toward mods before hp lands
      }
      h.fallen = !!hs.fallen;
      h.swapCd = hs.swapCd || 0;
      h.dodgeT = hs.dodgeT || 0; h.dodgeIT = hs.dodgeIT || 0;
      h.dodgeCd = hs.dodgeCd || 0;
      h.dodgeX = hs.dodgeX || 0; h.dodgeZ = hs.dodgeZ || 0;
      // Old saves can restore heroes into crag/water or inside fresh
      // footprints — reseat to the nearest safe tile, frontier fallback if
      // the whole area is sealed. Same guarantee the launch path has.
      // A hero on a standing ramp's lower step is legal: that tile is open
      // ground the stair solid only closes to ground walkers. Reseating them
      // with the ground predicate moves the hero and breaks the lockstep hash.
      if (!this._openTile(h.x, h.z)) {
        const seat = this._reseat(h.x, h.z);
        if (seat) { h.x = seat[0]; h.z = seat[1]; }
        else { const [fx, fz] = this._frontierSpawnPoints(1)[0]; h.x = fx; h.z = fz; }
      }
      h.hp = hs.hp;
      h.abilCd = hs.cd || 0;
      h.abilityCds = Array.from({length: 6}, (_, slot) => Number.isFinite(hs.abilityCds?.[slot]) ? Math.max(0, hs.abilityCds[slot]) : 0);
      if (hs.abilityCds) h.abilCd = h.abilityCds[0];
      h.spellBuffs=hs.spellBuffs ? structuredClone(hs.spellBuffs) : null;
      h.spells = hs.spells ? structuredClone(hs.spells) : null;
      h._restoreOrder = hs.order ?? Number.MAX_SAFE_INTEGER;
      h.cooldown = hs.atkCd || 0;
      h.focusId = hs.focusId ?? null;
      if (this.level.conquest) h.killCount = hs.killCount || 0;
      h.heroKills = hs.heroKills || 0;
      h.heroAssists = hs.heroAssists || 0;
      h.heroDeaths = hs.heroDeaths || 0;
      h.heroHits = { ...hs.heroHits };
      h.heroRewardStep = hs.heroRewardStep || 0;
      h.retargetT = hs.rt || 0;
      h.facing = hs.facing || 0;
      h.moving = !!hs.moving;
      h.mx = hs.mx || 0;
      h.mz = hs.mz || 0;
      h.orderX = hs.ox == null ? null : hs.ox;
      h.orderZ = hs.oz == null ? null : hs.oz;
      h.raidSeat=this.castleRelations?hs.raidSeat??null:null;h.raidSite=hs.raidSite??null;
      h.orderKind = ['attack','move','stop','hold'].includes(hs.ok) ? hs.ok : null;
      h.attack = hs.attack ? structuredClone(hs.attack) : null;
      h.attackShots = structuredClone(hs.attackShots || []);
      h.attackRecovery = hs.attackRecovery || 0;
      h.attackSerial = hs.attackSerial || 0;
      h.orderId = Number.isInteger(hs.oi) ? hs.oi : null;
      h.sprint = !!hs.sprint;
      h.payHold = !!hs.pay;
      h._coinAcc = hs.coinAcc || 0;
      h._auraT = hs.auraT || 0;
      h.stealth = !!hs.stealth;
      h.weaveT = hs.weaveT || 0;
      h.weaveDmg = hs.weaveDmg || 0;
      if (hs.weaveHits) h.weaveHits = [...hs.weaveHits];
      h.weaveKey = hs.weaveKey || 0;
      h.hasteT = hs.hasteT || 0;
      h.hasteMult = hs.hasteMult || 1;
      if (this.level.conquest) h.auraArmor = snapNum(hs.auraArmor);
      h.shieldHp = hs.shield || 0;
      h.fortifyT = hs.fortifyT || 0;
      h.fortifyArmor = hs.fortifyArmor || 0;
      h.fortifyThorns = hs.fortifyThorns || 0;
      h._summonId = hs.summonId != null ? hs.summonId : null;
      h._procT = { ...(hs.procT || {}) };
      actorsById.set(h.id, h);
      pendingActorTargets.push([h, hs]);
      if (hs.dead) {
        h.dead = true;
        h.reviveT = hs.reviveT;
        // An instant field spell can kill between steps. Keep fallen actors
        // in their original slots until both peers run the same cleanup.
        if (!this.conquest || (hs.order ?? -1) < 0) this.units = this.units.filter((u) => u !== h);
      }
    }
    restorePiles(this, snap.piles);
    restoreLadders(this, snap.ladders);
    restoreBreaches(this, snap.breaches);
    restoreNight(this, snap.night);
    for (const [type, x, z, hp, state, wave, boss, enraged, meta = {}] of snap.zombies) {
      let zb = null;
      if (boss) {
        this._spawnBoss(null);
        zb = this.boss;
        if (!zb) continue;
      } else {
        zb = this._spawnZombie(type, x, z, state === 2, !!wave);
        if (!zb) continue;
      }
      if (meta.id) zb.id = meta.id;
      zb.x = x; zb.z = z; zb.hp = hp; zb.state = state;
      if (this.conquest && meta.dead) zb.dead = true;
      if (meta.maxHp) zb.maxHp = meta.maxHp;
      if (meta.dailyWave != null) zb.dailyWave = meta.dailyWave;
      if (meta.stride) zb.stride = meta.stride;
      zb.dirX = meta.dx || 0; zb.dirZ = meta.dz || 0;
      zb.timer = meta.timer || 0; zb.atkT = meta.atk || 0;
      zb.windup = meta.windup ? { ...meta.windup } : null;zb.killCount=meta.killCount||0;
      zb.phase = meta.anim || 0; zb.hitFlash = meta.hit || 0;
      if (meta.fieldSlows) zb.fieldSlows = { ...meta.fieldSlows };
      zb.stunT = meta.stun || 0; zb.slowT = meta.slow || 0; zb.slowMul = meta.slowMul || 1;
      zb.progressT = meta.progress || 0; zb.px = meta.px || 0; zb.pz = meta.pz || 0;
      zb.retarget = meta.retarget || 0; zb.stuckT = meta.stuck || 0; zb.burst = !!meta.burst;
      zb.route = meta.route || null; zb.routeI = meta.routeI || 0;
      zb.routeStuck = meta.routeStuck || 0; zb.routeBest = meta.routeBest == null ? Infinity : meta.routeBest; zb.repathT = meta.repathT || 0;
      zb.frenzy = meta.frenzy || 0; zb.speedMul = meta.speedMul || 1; zb.raider = !!meta.raider;
      if (meta.armor) zb.armor = meta.armor;
      if (meta.spawnT != null) zb.spawnT = meta.spawnT;
      if (meta.roarT != null) zb.roarT = meta.roarT;
      zb.bossPhase = meta.bossPhase || 0;
      if (meta.swarm) {
        zb.swarm = true; zb.pressK = meta.pressK ?? null; zb.pressT = meta.pressT || 0;
        zb.climb = meta.climb ? { ...meta.climb } : null;
        zb.ladderK = meta.ladderK ?? null;
        [zb.latchX, zb.latchZ] = meta.latch || [0, 0];
        zb.fall = meta.fall ? { ...meta.fall } : null;
        zb.pour = meta.pour ? 1 : 0;
      }
      if (enraged) {
        zb.enraged = true;
        zb.def = { ...zb.def, speed: zb.def.speed * 1.5, chase: zb.def.chase * 1.5, dmg: Math.round(zb.def.dmg * 1.3) };
      }
      zombiesById.set(zb.id, zb);
      pendingZombieTargets.push([zb, meta]);
    }

    for (const [u, saved] of pendingActorTargets) {
      if (saved.target != null) {
        u.target = zombiesById.get(saved.target) || null;
        // A target that died this tick is gone from the save; the live actor
        // still holds it, sees it dead and re-acquires next tick — so do we.
        if (!u.target) u.retargetT = 0;
      }
      if (saved.targetNest != null) u.targetNest = this.nests[saved.targetNest] || null;
    }
    for (const [zb, meta] of pendingZombieTargets) {
      if (meta.targetU != null) {
        zb.targetU = actorsById.get(meta.targetU) || null;
        // Earlier saves could still name a troop killed on the save tick.
        if (!zb.targetU && this.mode !== 'daily') zb.retarget = 0;
      }
      if (meta.spit != null) zb._spitTarget = this.buildings.find((b) => b.id === meta.spit) || null;
    }
    this.units.sort((a, b) => (a._restoreOrder ?? 0) - (b._restoreOrder ?? 0));
    for (const u of this.units) delete u._restoreOrder;
    // Before the rival takedown counters, saves could keep a displaced
    // builder and deleted plot IDs at a fallen Keep. Repair those saves
    // only. Current saves retain in-progress outpost jobs and routes.
    if (this.castleCapture && this.castleRelations && snap.heroes[0]?.heroKills == null) {
      this.commanderBases.forEach((base,p) => {
        if (base.site < 0 && base.crew && this.hqFor(p)?.expansionHall) this._maybeLastCenterLost(p, true);
      });
    }
    if (hadDirectArmyOrders && (this.stance === 'defend' || this.stance === 'rally')) this._anchorDefense();
    if (snap.v < 20) {
      const defenders = this.units.filter(unit => !unit.hero && this.stanceFor(unit.ownerSeat) === 'defend'
        && !unit.holdOrder);
      for (const unit of defenders) {
        if (!unit.deck || !this._forwardDefensePost(unit)) continue;
        const { x, z, dx, dz } = unit.deck;
        if (unit.deck.climb) [unit.x, unit.z] = this._reseat(x + .5 + dx, z + .5 + dz) || [unit.x, unit.z];
        unit.deck = null;
      }
      if (defenders.length) this._anchorDefense(null, false, defenders);
    }
    if (timers.bossSpawnT != null) this.bossSpawnT = timers.bossSpawnT;

    this.rng.setState(snap.rng);
    this.nextId = snap.nextId;
    this.steps = Number.isInteger(snap.steps) ? snap.steps : 0;
    if (Number.isInteger(snap.rngSeed)) this.rngSeed = snap.rngSeed >>> 0;
    if (Number.isInteger(snap.lootSerial)) this._lootSerial = snap.lootSerial;
    this.flowDirty = true;
    if (this.mode === 'labyrinth' && Array.isArray(snap.flowSeeds)) {
      // Rebuild the exact hunting field the save was using — recomputing from
      // the heroes' restored positions would give a slightly different field
      // and desync a restored peer from an uninterrupted one. Empty seeds
      // (every hero down, revives pending) still compute: that fills the
      // field with Infinity, matching the live game's state at that moment.
      this._restoreLabyrinthDoors();
      this._flowSeeds = [...snap.flowSeeds];
      this.flow.compute(this.occ, this._flowSeeds, this.gateIds, false, undefined, this._rampSolids());
      const restoreGateTiles = [];
      for (let i = 0; i < this.occ.length; i++) {
        const id = this.occ[i];
        if (id !== 0 && this.gateIds.has(id)) restoreGateTiles.push(i);
      }
      this.exitField.compute(this.occ, restoreGateTiles, this.gateIds, true, undefined, this._rampSolids());
      this._computeEnclosure();
      this.flowDirty = false;
      this.flowTimer = snap.flowT ?? 0;
    } else if (this.phase === 'live') {
      // Siege fields are a pure function of the buildings, so build them now
      // and keep the saved refresh clock. Leaving them dirty recomputed on
      // the first tick and reset the clock to 2.5 s — a restored peer then
      // refreshed on a different beat from an uninterrupted one (found by the
      // playthrough check's mid-match restore).
      this._updateFlow(0);
      this.flowTimer = snap.flowT ?? 0;
      if (snap.flowDirty) this.flowDirty = true;
    }
    // Conquest reconnects already have live status by the post buttons.
    if (!this.conquest) this.msg(this.mode === 'labyrinth'
      ? '📂 The labyrinth remembers you — the trial continues.'
      : '📂 The city stands as you left it — the siege continues.', 'info');
    this._restoring = false;
  }

  // ---------- setup ----------

  // The run opens un-founded: heroes ride a wild frontier dotted with marked
  // city sites, lane nodes and hive nests. Claim a site to raise the city.
  _setupLaneTest() {
    if (this.level.laneDuel) {
      this.heroSetups.forEach((hero, seat) => this._spawnHero(hero.k, seat ? 34 : 14, LANE_Z, hero.camp));
      for (const [seat, hero] of this.heroes.entries()) {
        this.foundCity(seat, seat);
        hero.x = seat ? 29 : 19;
        hero.z = LANE_Z;
        this._creditSeat(seat, this.level.economy.startGold - this.goldFor(seat));
        for (const plot of this.plots) {
          if (plot.ownerSeat === seat && ['camp_militia', 'tower', 'farm'].includes(plot.kind)) this._construct(plot, true);
        }
        this.setStance('attack', seat);
      }
      this.messages.length = 0;
      this.msg('Destroy the rival Keep. Your troops push the lane while you lead your hero and upgrade the base.', 'info');
      return;
    }

    this.heroSetups.forEach((hero, i) => this._spawnHero(hero.k, 14, 22 + i, hero.camp));
    this.stance = 'attack';
    this.foundCity(0);
    this.hero.x = 19;
    this.hero.z = 23.5;
    for (const plot of this.plots) {
      if (['camp_militia', 'tower', 'farm'].includes(plot.kind)) this._construct(plot, true);
    }
    this.nests[0].musterT = 1;
    this.gold = this.level.economy.startGold;
    this.messages.length = 0;
    this.msg('Twin Outposts: troops push by default. Upgrade your base or fight beside the wave. Destroy the East Outpost to win.', 'info');
  }

  // ---------- the Cauldron setup ----------

  // The survival hold opens standing: the Keep, both rings, the bastion and
  // ward towers and the militia camp by the south-east gate are already up, the
  // gate towers are stakes for the players to raise, and the purse is for
  // growing the town behind the inner wall. The heroes muster on the war road
  // nearest the first nest, and the first surge waits for them to get inside.
  _setupCauldron() {
    this.phase = 'found';
    this.claims = [];
    this.foundedAt = null;
    const N = this.map.size;
    const site = this.map.sites
      .map((s, idx) => ({ s, idx, d: Math.hypot(s.x - N / 2, s.z - N / 2) }))
      .sort((a, b) => a.d - b.d)[0];
    this.heroSetups.forEach((e, i) => this._spawnHero(e.k, site.s.x - 2 + (i % 2) * 3, site.s.z + 7 + Math.floor(i / 2) * 2, e.camp));
    this.foundCity(site.idx, 0);
    for (const plot of this.plots) {
      if (plot.kind === 'wall' || (plot.kind === 'tower' && (plot.bastion || plot.innerGate))) this._construct(plot, true);
    }
    const militia = this.plots.find((p) => p.kind === 'camp_militia');
    if (militia) this._construct(militia, true);
    this.nests.forEach((n, i) => { n.musterT = 45 + i * 10; });
    this.gold = this.level.economy.startGold;
    this.stance = 'defend';
    this.messages.length = 0;
    this.msg(`${this.level.name}: the hold is yours and the first surge is on its way. Raise the gate towers, grow the ward, and hold every lane.`, 'info');
  }

  _setupStart() {
    this.phase = 'found';
    this.claims = [];
    this.foundedAt = null;
    const spawns = this.level.castleFlagship
      ? castleScoutArrivals(this.map, this.nests, this.nodes, this.heroSetups.length, this.rngSeed, this.castleRelations?.sides)
      : this._frontierSpawnPoints(this.heroSetups.length);
    this.heroSetups.forEach((e, i) => this._spawnHero(e.k, spawns[i][0], spawns[i][1], e.camp));
    this._scatterCreeps();
    this._scatterLoot();
    // In bot matches the capture panel covers both the ride and the timer.
    if (!isCastleBotMatch(this)) this.msg(this.castleCapture ? occupationIntro : '🏳️ The frontier is yours to claim. Ride to a marked site and use Build to found your city.', 'info');
  }

  // ---------- labyrinth setup ----------

  // The Labyrinth: no founding, no colony, no army — the run opens live, with
  // the heroes standing in the safest sanctuary and every chamber's brood nest
  // between them and the way out. Each razed nest offers a blessing and moves
  // the checkpoint forward; raze them all and the champion walks.
  _setupLabyrinth() {
    this.phase = 'live';
    // Lives are a shared team pool. A bigger party burns through them faster,
    // so each extra hero banks one more.
    this.lives = LABYRINTH_LIVES + (this.heroSetups.length - 1);
    const start = this._labyrinthStart();
    this.checkpoint = { x: start.x, z: start.z };
    this._pruneUnreachable(start);
    const spawns = this._frontierSpawnPoints(this.heroSetups.length, start);
    this.heroSetups.forEach((e, i) => this._spawnHero(e.k, spawns[i][0], spawns[i][1], e.camp));
    this._scatterCreeps();
    this._scatterLoot();
    this.labyrinthChoices = {};
    this.labyrinthEncounters = (this.map.labyrinthLayout?.encounters || []).map((e) => ({
      key: e.key, nest: e.nest, status: 'waiting', wave: 0, waveT: 0,
    }));
    const { total } = trialProgress(this);
    this.msg(`🌀 Choose one path at each fork. Clear ${total} chambers and defeat the champion. ${this.lives} lives.`, 'info');
  }

  // The start sanctuary: of the flattened sites the terrain offers, take the
  // one farthest from the nearest brood nest — the ground the hive wants least.
  _labyrinthStart() {
    let best = this.map.sites[0], bd = -1;
    for (const s of this.map.sites) {
      let nearest = Infinity;
      for (const [nx, nz] of this.map.nestSpots || []) {
        nearest = Math.min(nearest, dist2(s.x, s.z, nx, nz));
      }
      if (nearest > bd) { bd = nearest; best = s; }
    }
    return best;
  }

  // Anything the start sanctuary cannot walk to does not exist for this trial:
  // an unreachable brood nest would make the run unwinnable, and an
  // unreachable node is a lie on the minimap.
  _pruneUnreachable(start) {
    const N = this.map.size;
    const seen = new Uint8Array(N * N);
    const sx = Math.round(start.x), sz = Math.round(start.z);
    const queue = [[sx, sz]];
    seen[sz * N + sx] = 1;
    while (queue.length) {
      const [x, z] = queue.pop();
      for (const [dx, dz] of DIR4) {
        const nx = x + dx, nz = z + dz;
        if (nx < 0 || nz < 0 || nx >= N || nz >= N) continue;
        const k = nz * N + nx;
        if (seen[k] || !this.map.isWalkable(nx, nz)) continue;
        seen[k] = 1;
        queue.push([nx, nz]);
      }
    }
    const reachable = (x, z) => {
      for (let dz = -2; dz <= 2; dz++) {
        for (let dx = -2; dx <= 2; dx++) {
          const tx = (x | 0) + dx, tz = (z | 0) + dz;
          if (tx >= 0 && tz >= 0 && tx < N && tz < N && seen[tz * N + tx]) return true;
        }
      }
      return false;
    };
    for (const nest of this.nests) {
      if (reachable(nest.x, nest.z)) continue;
      nest.offMap = true;
      nest.alive = false;
      nest.hp = 0;
    }
    for (const node of this.nodes) node.offMap = !reachable(node.x, node.z);
  }

  // A razed chamber offers each player a choice of three blessings. Offers are
  // drawn from the shared seeded RNG in player order, so lockstep peers draw
  // identically; a new razing overwrites an ignored older offer.
  _offerBlessings() {
    for (let p = 0; p < this.heroes.length; p++) {
      const h = this.heroes[p];
      if (!h) continue;
      const pool = BLESSING_KEYS.filter((k) => !(h.blessings || []).includes(k));
      const offer = [];
      while (offer.length < 3 && pool.length) {
        const i = (this.rng() * pool.length) | 0;
        offer.push(pool.splice(i, 1)[0]);
      }
      this.blessingOffers[p] = offer.length ? offer : null;
    }
    this.emit({ type: 'blessing' });
    if (!this.soloTrial) this.msg('✨ The chamber falls silent — choose a blessing before you go deeper.', 'info');
  }

  // Lockstep-safe pick: an index over the wire, ignored when stale/invalid.
  chooseBlessing(p, i) {
    const offer = this.blessingOffers[p];
    const h = this.heroes[p];
    if (!offer || !h || i < 0 || i >= offer.length) return;
    const key = offer[i];
    h.blessings = h.blessings || [];
    h.blessings.push(key);
    this.blessingOffers[p] = null;
    this._refreshPackMods(h);
    this.emit({ type: 'blessed', x: h.x, z: h.z });
    this.msg(`✨ ${h.def.name} takes the ${itemInfo(key)?.name || 'blessing'}.`, 'info');
  }

  // Terrain generation owns the centre of the map. It may place deep forest,
  // water, or crag there, so fixed centre coordinates can seal an entire
  // co-op party inside impassable ground. Find the nearest connected patch of
  // walkable tiles and place every hero on that patch deterministically.
  // `anchor` overrides the search centre (the labyrinth anchors on its start
  // sanctuary instead of the map middle).
  _frontierSpawnPoints(count, anchor = null) {
    const N = this.map.size;
    const cx = anchor ? Math.round(anchor.x) : N >> 1;
    const cz = anchor ? Math.round(anchor.z) : N >> 1;
    const candidates = [];
    for (let z = 1; z < N - 1; z++) {
      for (let x = 1; x < N - 1; x++) {
        if (this.map.isWalkable(x, z)) candidates.push([x, z]);
      }
    }
    candidates.sort((a, b) => {
      const ad = (a[0] - cx) ** 2 + (a[1] - cz) ** 2;
      const bd = (b[0] - cx) ** 2 + (b[1] - cz) ** 2;
      return ad - bd || a[1] - b[1] || a[0] - b[0];
    });

    const required = Math.max(1, count);
    const checked = new Set();
    for (const [sx, sz] of candidates) {
      const startKey = sz * N + sx;
      if (checked.has(startKey)) continue;
      const queue = [[sx, sz]];
      const component = [];
      checked.add(startKey);
      for (let i = 0; i < queue.length && component.length < Math.max(12, required); i++) {
        const [x, z] = queue[i];
        component.push([x + 0.5, z + 0.5]);
        for (const [dx, dz] of [[1, 0], [0, 1], [-1, 0], [0, -1]]) {
          const nx = x + dx, nz = z + dz, key = nz * N + nx;
          if (nx <= 0 || nz <= 0 || nx >= N - 1 || nz >= N - 1
            || checked.has(key) || !this.map.isWalkable(nx, nz)) continue;
          checked.add(key);
          queue.push([nx, nz]);
        }
      }
      if (component.length >= required) return component.slice(0, required);
    }
    throw new Error('Map has no connected walkable frontier spawn');
  }

  // Claim a town: the player's `found` order. The hero must be standing on the
  // town's ground and the Keep's price must be in the purse. Standard Custom
  // Games can found here on the command tick. The timed variant settles via
  // _updateClaims and breaks if the hero leaves the town's ground.
  claimTown(siteIdx, p = 0) {
    if (this.castleCapture || this.phase !== 'found' || this.over || !Number.isInteger(siteIdx)) return;
    const site = this.map.sites[siteIdx];
    if (!site) return;
    const hero = this.heroes[p];
    const r = townClaimRadius(this, siteIdx);
    if (!heroOnSite(hero, site, r)) { this.emit({ type: 'claimDenied', p, site: siteIdx, reason: 'far' }); return; }
    if (this.gold + 1e-6 < KEEP_PRICE) { this.emit({ type: 'claimDenied', p, site: siteIdx, reason: 'gold' }); return; }
    if (this.instantTownClaim) {
      this.gold -= KEEP_PRICE;
      this.foundCity(siteIdx, p);
      return;
    }
    if (this.claims.some((c) => c.p === p && c.site === siteIdx)) return; // pressing B again does not restart the count
    this.claims = this.claims.filter((c) => c.p !== p); // a claim on another town replaces this hero's old one
    this.claims.push({ p, site: siteIdx, t: 0, r });
    this.emit({ type: 'claimStarted', p, site: siteIdx });
  }

  _updateClaims(dt) {
    if (!this.claims.length || this.phase !== 'found' || this.over) return;
    const done = [];
    for (const c of this.claims) {
      const hero = this.heroes[c.p], site = this.map.sites[c.site];
      if (!heroOnSite(hero, site, c.r)) { done.push([c, 'left']); continue; }
      c.t += dt;
      if (c.t + 1e-9 < CLAIM_SECONDS) continue;
      if (this.gold + 1e-6 < KEEP_PRICE) { done.push([c, 'gold']); continue; }
      // First claim to settle owns the town; everyone else's claim falls away.
      this.gold -= KEEP_PRICE;
      done.push([c, 'founded']);
      this.claims = this.claims.filter((o) => o !== c);
      this.claims.forEach((o) => done.push([o, 'beaten']));
      this.claims = [];
      this.foundCity(c.site, c.p);
      break;
    }
    if (!done.length) return;
    for (const [c, reason] of done) {
      this.claims = this.claims.filter((o) => o !== c);
      this.emit({ type: 'claimEnded', p: c.p, site: c.site, reason });
    }
  }

  canFound(p=0) {
    return !this.over && (this.commanderBases ? Number.isInteger(p) && !!this.commanderBases[p] && !this.hqFor(p) && !this.heroes[p]?.dead : this.phase==='found');
  }
  hqFor(p=0) {
    if (this.level.conquest) p -= p % 2;
    return this.commanderBases ? this.buildings.find(b=>b.kind==='hq' && b.alive && b.ownerSeat===p) || this.buildings.find(b=>b.expansionHall && b.alive && b.ownerSeat===p) || null : this.hq;
  }
  goldFor(p=0) { return this.commanderBases ? this.commanderBases[p]?.gold ?? 0 : this.gold; }
  _creditSeat(p,v) {
    if(this.commanderBases){const b=this.commanderBases[p];if(b)b.gold+=v;this.gold=this.commanderBases[0].gold;}
    else this.gold+=v;
  }
  _partyReward(v) {
    if(!this.commanderBases){this.gold+=v;return;}
    this.commanderBases.forEach((_,i)=>this._creditSeat(i,v/this.commanderBases.length));
  }
  alliedUnits(a,b){return seatAllied(this,unitSeat(this,a),unitSeat(this,b));}
  stanceFor(p=0){return this.commanderBases?.[p]?.stance ?? this.stance;}
  _ownsPlot(p,plot){return !this.commanderBases || plot?.ownerSeat===p || (plot?.kind==='outpost' && plot.ownerSeat==null && this.hqFor(p));}
  captureStatus(p){return captureStatus(this,p);}
  _occupyExpansion(p,s,proof){if(proof===OCCUPATION_AWARD)return claimExpansion(this,p,s,proof);}
  expansionAt(site){return expansionAt(this,site);}
  expansionQuote(p,site){return expansionQuote(this,p,site);}
  _sitePlots(siteIdx,p,expansion=false){
    if (this.level.conquest) return conquestPlots(p);
    if (this.level.laneTest) return laneTestPlots(this.level.laneDuel ? p : null, this.map.size);
    const site=this.map.sites[siteIdx];
    const plots=generatePlots(this.map, site, { levelId: this.levelId, siteIdx, mode: this.mode, longSiege:this.castleBotsV2 || this.ironRain?.longSiege, castlePlanVersion:this.castlePlanVersion,wickOak:this.wickOak,prismShelf:this.prismShelf,heronFerry:this.heronFerry,blueLung:this.blueLung,lanternWhale:this.lanternWhale,mourningLoom:this.mourningLoom,siphonCrown:this.siphonCrown,starling:this.starling,emberVault:this.emberVault,stormglass:this.stormglass,ravineSections:this.ravineSections,ravineGates:this.ravineGates,ledger:this.ledger,orchard:this.orchard,harpSections:this.harpSections,cutNorthThroat:this.cutNorthThroat,gripBastions:this.gripBastions,rainJar:this.rainJar,hartsTable:this.hartsTable,letterwing:this.letterwing,stoneFace:this.stoneFace,redKilns:this.redKilns,nightDial:this.nightDial,gripWorks:this.gripWorks,pearlBell:this.pearlBell,emptySaddle:this.emptySaddle,ninthDescent:this.ninthDescent,paintedGiant:this.paintedGiant,violetStair:this.violetStair,bellTrench:this.bellTrench,rotaryYard:this.rotaryYard,protectedGateTowers:this.protectedGateTowers,protectedEconomy:this.protectedEconomy,assemblySections:this.assemblySections,keelSections:this.keelSections,cutSections:this.cutSections,millGates:this.millGates,millSections:this.millSections,northBaySalvage:this.northBaySalvage,baySections:this.baySections,northBayLock:this.northBayLock });
    if (!this.commanderBases && !expansion) return plots;
    // Adjacent authored layouts occasionally reuse the same masonry or farm.
    // The first claim reserves that footprint, including its not-yet-built plots.
    // Never put two owners into one occupancy cell or displace an existing plan.
    const footprint=plot=>plot.tiles || Array.from({length:plot.size**2},(_,n)=>
      [plot.x+n%plot.size,plot.z+Math.floor(n/plot.size)]);
    const reserved=new Set();
    for(const other of this.plots)if(this.soloCastleExpansion || (other.ownerSeat!=null && other.kind!=='outpost')){
      for(const [x,z] of footprint(other))reserved.add(z*this.map.size+x);
    }
    return plots.filter(plot=>!footprint(plot).some(([x,z])=>reserved.has(z*this.map.size+x)))
      .map(plot=> expansion ? {...plot,expansionSite:siteIdx,...(this.commanderBases ? { ownerSeat: p } : {}),id:plot.id+100000*(siteIdx+10),
        ...(plot.kind==='hq'?{kind:'outpost',expansionHall:true}:{} )} : {...plot,ownerSeat:p,id:plot.id+100000*(p+1)});
  }

  foundCity(siteIdx, p = 0, proof = null) {
    if(this.castleCapture && proof!==OCCUPATION_AWARD)return;
    if (!this.canFound(p)) return;
    const first=this.site<0, firstForOwner=!this.commanderBases?.[p]?.crew;
    const site = this.map.sites[siteIdx];
    if (!site) return;
    if(this.commanderBases && (this.commanderBases.some(b=>b.site===siteIdx) || this.expansionAt(siteIdx)?.state==='held' ||
       !Number.isInteger(siteIdx) || Math.hypot(this.heroes[p].x-site.x,this.heroes[p].z-site.z)>=8))return;
    const localPlots=this._sitePlots(siteIdx,p);
    if(!localPlots.some(plot=>plot.kind==='hq'))return;
    if (first) {
      this.site = siteIdx;
      this.foundedAt = this.time;
      if (this.siegeDoctrine) this.siegeDoctrine.start = this.steps;
    }
    this.plots.push(...localPlots);
    if(this.commanderBases)this.commanderBases[p].site=siteIdx;

    const hqPlot = localPlots.find((pl) => pl.kind === 'hq');
    this._construct(hqPlot, true); // the Keep rises with the founding
    const keep=this.buildings.find(b=>b.plotId===hqPlot.id);
    if(first || !this.hq?.alive)this.hq=keep;
    let localFront;
    if (first) {
      this._buildLaneSystems(site);
      if (this.level.castleFlagship && this.ironRain && !this.commanderBases) {
        localFront = scheduleCastleOpening(this.nests, this.laneGraph, this.cityGi);
      }
    }
    this.heroes.forEach((h, i) => {
      if (h.dead || (this.commanderBases && i!==p)) return;
      // Founding formation prefers the classic line south of the Keep, but
      // each hero falls back to the first free ring tile if their slot is
      // unwalkable (fen/crag at the site edge) or already footprinted.
      const fx = keep.cx - 1 + i * 2, fz = keep.cz + 3.5;
      if (this.map.isWalkable(fx | 0, fz | 0) && this.occ[(fz | 0) * this.map.size + (fx | 0)] === 0) {
        h.x = fx; h.z = fz;
      } else {
        const at = this._keepStand(keep);
        h.x = at[0]; h.z = at[1];
      }
    });
    this.phase = 'live';
    if(this.commanderBases){this.commanderBases[p].crew??=createBuilders(this,p);this.builders=this.commanderBases[0].crew;}
    else if (this.mode !== 'labyrinth') this.builders = createBuilders(this);
    if (this.builderOpening) refreshBuilderWorkforce(this,p);
    if (firstForOwner && (!this.worldArmyDeployed || this.commanderBases) && this.mode === 'campaign') {
      this.worldArmyDeployed = true;
      this.worldArmy.forEach((count,player) => {
        const hero=this.heroes[player];if(!hero || (this.commanderBases && player!==p))return;
        for(let i=0;i<count;i++) {
          const seat=this._reseat(hero.x+(i%5)-2,hero.z+2+Math.floor(i/5)) || [hero.x,hero.z];
          const unit=this._spawnUnit('soldier',seat[0],seat[1],null,player);unit.expeditionOwner=player;
        }
      });
    }
    // A fresh defense starts with a small mixed squad per commander. Existing
    // expedition armies replace it; restoring a save never calls founding.
    if(firstForOwner && !this.builderOpening && !this.level.laneTest && (this.mode==='campaign'||this.castleRelations)&&!this.worldArmy.length){
      for(const hero of this.heroes){
        if(this.commanderBases && hero!==this.heroes[p])continue;
        ['soldier','soldier','ranger','ranger','ranger'].forEach((key,i)=>{
          const seat=this._reseat(hero.x+i-2,hero.z+2)||[hero.x,hero.z];
          this._spawnUnit(key,seat[0],seat[1],null,p);
        });
      }
    }
    if (firstForOwner && this.stanceFor(p) === 'defend') this._anchorDefense(p);
    if (first && this.firstSiege) {
      const reachable = this.nests.filter((n) => n.alive && !n.offMap);
      const live = reachable.length ? reachable : this.nests.filter((n) => n.alive);
      const closest = live.sort((a, b) => dist2(a.x, a.z, site.x, site.z) - dist2(b.x, b.z, site.x, site.z))[0];
      this.firstSiege.nestId = closest?.id ?? null;
      for (const nest of live) {
        nest.musterT = nest === closest ? (this.ironRain ? ({casual:15, normal:10, brutal:7}[this.diffKey] ?? 10) : 10) : Math.max(nest.musterT, 38 + nest.id * 3);
        if (this.dailyMods?.has('eager_nests')) nest.musterT *= 0.8;
      }
    }
    if (this.ironRain && this.levelId === 3) {
      // The opposed west/east hives launch together. The southern hives
      // arrive later so players can see and respond to the first split.
      for (const nest of this.nests) nest.musterT = nest.id < 2 ? 12 : 26 + (nest.id - 2) * 8;
    }
    this.flowDirty = true;
    this.emit({ type: 'founded', player:p, site: siteIdx, x: site.x, z: site.z });
    const founder = this.heroes[p];
    const plan = hqPlot && hqPlot.plan;
    const where = site.name ? ` at ${site.name}` : '';
    const shape = ['defended-west-cove','P27','P23','P21','P18','P15','P22','P20','P16','P13','P12','P02','P04','P05','P07','P08','P10','P11'].includes(site.referenceId) ? ' '+site.hint : plan ? ` The plan is a ${plan.label}: ${plan.blurb}` : '';
    if (!this.castleCapture) {
      this.msg(`🏰 ${founder ? founder.def.name : 'The company'} claims the town${where} for ${KEEP_PRICE} gold!${shape} Choose your opening: Economy, Defense, or Army.`, 'info');
    } else if (!isCastleBotMatch(this)) {
      this.msg(`🏰 ${founder ? founder.def.name : 'The company'} founds the city${where}!${shape} Choose your opening: Economy, Defense, or Army.`, 'info');
    }
    if (localFront && this.ironRain.longSiege) launchCastleScouts(this, localFront);
  }

  firstSiegeRelief() {
    const siege = this.firstSiege;
    return !!siege && siege.stage !== 'complete'
      && (siege.startedAt == null || this.time - siege.startedAt < FIRST_SIEGE_RELIEF);
  }

  firstSiegePlotVisible(plot) {
    if (!this.firstSiege || this.firstSiege.stage !== 'opening' || plot.tier > 0) return true;
    return FIRST_SIEGE_KINDS.has(plot.kind);
  }

  firstSiegePlotActionable(plot) {
    if (!this.firstSiege || this.firstSiege.stage !== 'opening') return true;
    return plot.tier === 0 && FIRST_SIEGE_KINDS.has(plot.kind);
  }

  firstSiegeStatus() {
    if (!this.firstSiege) return null;
    if (this.firstSiege.stage === 'opening') {
      const job = this.plots.find((plot) => plot.work && plot.tier === 0 && FIRST_SIEGE_KINDS.has(plot.kind));
      if (job) return {
        title: 'OPENING UNDER CONSTRUCTION',
        detail: `${PLOT_KINDS[job.kind].name} is rising · ${Math.max(0, Math.ceil(job.work.left / this.workRate(job.work)))}s. The marked hive waits until it stands.`,
        nest: this.nests[this.firstSiege.nestId] || null,
      };
      return {
        title: 'CHOOSE YOUR OPENING',
        detail: 'Economy: Cottage or Field · Defense: Tower · Army: Militia Camp',
        nest: this.nests[this.firstSiege.nestId] || null,
      };
    }
    if (this.firstSiege.stage === 'warning') {
      const nest = this.nests[this.firstSiege.nestId];
      return {
        title: `FIRST SIEGE · ${Math.max(0, Math.ceil(nest?.musterT || 0))}s`,
        detail: 'Walkers screen a brute and acid spitters. Build a tower, set the army to Defend, and use your hero ability when the wave reaches the gate.',
        nest,
      };
    }
    if (this.firstSiege.stage === 'defend') return {
      title: `${this.firstSiegeRelief()?'FIRST ATTACK':'REINFORCEMENTS ACTIVE'} · ${this.firstSiege.waveIds.length} remain`,
      detail: this.firstSiegeRelief()?'Gold contacts mark the first attack. Hunt down the remaining spitters.':'New attacks are arriving. Clear the gold-marked enemies to finish the first defense.',
    };
    return null;
  }

  // The next wave, for the HUD: seconds to the soonest muster (or the next
  // front assault once the hives are dead) and its wave type. Read-only.
  waveClock() {
    if (this.phase !== 'live' || this.over) return null;
    const kit = this.mode === 'survival' && gameKit(this);
    if (kit?.wavePeriod) {
      const left = kit.wavePeriod - (waveElapsed(this) % kit.wavePeriod);
      const now = this.waveNo | 0;
      return { seconds: Math.max(0, left), number: now + 1, type: waveTypeAt(this, now + 1), typed: true,
        current: now, currentType: now > 0 ? waveTypeAt(this, now) : null, boss: (now + 1) % 5 === 0 };
    }
    const live = this.nests.filter((n) => n.alive && !n.offMap);
    const seconds = live.length ? Math.min(...live.map((n) => n.musterT))
      : (SURVIVAL_ASSAULT_TICKS - ((this.steps || 0) % SURVIVAL_ASSAULT_TICKS)) * SIM_DT;
    return { seconds: Math.max(0, seconds), number: (this.waveNo | 0) + 1,
      type: kit ? waveTypeAt(this, (this.waveNo | 0) + 1) : WAVE_TYPES.mixed, typed: !!kit };
  }

  upcomingSiege() {
    if (this.phase !== 'live' || this.over) return [];
    const stage = this.firstSiege?.stage;
    if (!this.ironRain && stage) return [];
    const live = this.nests.filter(nest => nest.alive && !nest.offMap);
    if (stage === 'opening' || (stage === 'defend' && this.firstSiegeRelief())) return [];
    if (stage === 'warning') {
      const source = live.find(nest => nest.id === this.firstSiege.nestId);
      if (source) return [{ nest: source, seconds: Math.ceil(source.musterT) }];
    }
    const prep = this.ironRain?.prep || 0;
    const fronts = live.map(nest => ({
      nest,
      seconds: Math.ceil(prep + nest.musterT),
      roster: hiveRoster(this.levelId, this.mode, nest.id, this.time - (this.foundedAt || 0) + prep + nest.musterT, nest.specialistReadyAt),
    }));
    if (this.level.laneTest) return fronts;
    if (!this.ironRain) return fronts.filter(front => front.roster && front.seconds <= 7);
    const next = Math.min(...fronts.map(front => front.seconds));
    return fronts.filter(front => front.seconds <= next + 2 || (front.roster && front.seconds <= 7));
  }

  specialistAlert() {
    if (this.phase !== 'live' || this.over) return null;
    const age = this.time - (this.foundedAt || 0);
    const prep = this.ironRain?.prep || 0;
    const launched = new Set(this.nests.filter(nest => nest.specialistReadyAt != null)
      .map(nest => hiveRoster(this.levelId, this.mode, nest.id)));
    let best = null;
    for (const nest of this.nests) {
      if (!nest.alive || nest.offMap) continue;
      const roster = hiveRoster(this.levelId, this.mode, nest.id);
      if (!roster || launched.has(roster)) continue;
      // Show a composition advisory before the first exact launch is known.
      // The clock stays accurate when another ordinary wave is mustering.
      if (age < Math.max(0, roster.at - 26)) continue;
      const delay = prep + nest.musterT;
      const seconds = age + delay >= roster.at ? Math.max(0, Math.ceil(delay)) : null;
      if (!best || roster.at < best.roster.at || (roster.at === best.roster.at && (seconds ?? Infinity) < (best.seconds ?? Infinity))) {
        best = { nest, roster, seconds };
      }
    }
    return best;
  }

  rotmireOpenings() {
    if (!this.ironRain || this.levelId !== 2 || !this.laneGraph) return [];
    const candidates = this.nodes.filter(node => !node.offMap && ['quarry', 'ore'].includes(node.kind)).map(node => {
      const route = nodeRoute(this.laneGraph, this.cityGi, node.gi);
      const distance = route ? route.slice(1).reduce((sum, next, i) => sum + this.laneGraph.cost.get(`${route[i]}:${next}`), 0) : Infinity;
      return { node, distance };
    }).filter(({ distance }) => Number.isFinite(distance)).sort((a, b) => a.distance - b.distance);
    return ['quarry', 'ore'].map(kind => candidates.find(({ node }) => node.kind === kind)).filter(Boolean);
  }

  // Wire the planet's lane graph: capture nodes, then the hives, then the city.
  // Also drops a Forward Camp plot on every capture node — you can only fund it
  // once that node is yours.
  // Iron Rain's authored ground is immutable during founding. Stage the
  // fixed spawn fields under the deployment screen rather than on Claim.
  async primeFoundingRoutes(yieldFrame) {
    if (!this.map.referenceStudy || this.phase !== 'found') return;
    const read = this._foundingLaneField = createLaneFieldReader(this.map);
    for (const point of [...this.nodes, ...this.nests]) {
      await yieldFrame();
      read(point.x | 0, point.z | 0);
    }
  }

  _buildLaneSystems(site) {
    const points = [
      ...this.nodes.map((n) => ({ x: n.x, z: n.z })),
      ...this.nests.map((n) => ({ x: n.x, z: n.z })),
      { x: site.x, z: site.z },
    ];
    this.nodes.forEach((n, i) => { n.gi = i; });
    this.nests.forEach((n, i) => { n.gi = this.nodes.length + i; });
    this.cityGi = this.nodes.length + this.nests.length;
    this.laneGraph = buildLaneGraph(this.map, points, SIEGE, this._foundingLaneField);
    this._foundingLaneField = null;

    // Anything the city cannot walk to is marooned — an island, a lake-locked
    // shelf. Leaving it on the map would be content the player can see and
    // never reach, and a marooned HIVE would make the map unwinnable, because
    // the win condition is razing every one of them.
    const reach = reachableFrom(this.laneGraph, this.cityGi);
    for (const node of this.nodes) node.offMap = !reach.has(node.gi);
    for (const nest of this.nests) {
      if (reach.has(nest.gi)) continue;
      nest.offMap = true;
      nest.alive = false;   // unreachable, so it can never muster or be razed
      nest.hp = 0;
    }

    if (!this._claimed) { this._claimed = true; this._claimNodes(); }

    for (const node of this.nodes) {
      if (node.offMap) continue;
      if (this.plots.some((pl) => pl.nodeId === node.id)) continue;
      this._buildNodeWorks(node);
    }
  }

  // What the Field Kiln shows on the yard label. Same formula as the build card.
  _kilnGoldPerMin() {
    const income = PLOT_KINDS.kiln.tiers[0].income;
    return income / SIEGE.incomePeriod * 60 * (this.economy?.income || 1) * (1 + (this.relicMods?.income || 0));
  }

  // Ground you take is ground you can fortify. The flag is the single anchor:
  // one Forward Camp grows into a fenced, twin-towered frontier fort.
  // A clearing also gets a field kiln beside the camp — the gold you walked
  // out here for. Offsets are fixed so every peer and every reload agrees.
  _buildNodeWorks(node) {
    const x = (node.x | 0) - 1;
    const z = (node.z | 0) - 1;
    this.plots.push({
      id: OUTPOST_PLOT_BASE + node.id, kind: 'outpost', nodeId: node.id,
      x, z, size: 2, cx: node.x, cz: node.z,
      tier: 0, paid: 0, branch: null, ruined: false,
    });
    if (node.kind !== 'clearing') return;
    const n = node.x | 0, m = node.z | 0;
    const offsets = [[-5, -1], [-1, -5], [3, -1], [-1, 3], [-4, -4], [2, -4], [-4, 2], [2, 2]];
    for (const [dx, dz] of offsets) {
      const kx = n + dx, kz = m + dz;
      let open = true;
      for (let iz = 0; iz < 2 && open; iz++) for (let ix = 0; ix < 2; ix++) {
        if (!this.map.isBuildable(kx + ix, kz + iz)) open = false;
      }
      const overlapsCamp = kx < n + 1 && kx + 2 > n - 1 && kz < m + 1 && kz + 2 > m - 1;
      if (!open || overlapsCamp) continue;
      this.plots.push({
        id: KILN_PLOT_BASE + node.id, kind: 'kiln', nodeId: node.id,
        x: kx, z: kz, size: 2, cx: kx + 1, cz: kz + 1,
        tier: 0, paid: 0, branch: null, ruined: false,
      });
      return;
    }
  }

  // The hive got here first. It holds some of the good ground already — but
  // which ground is not something you can read off the terrain, so you have to
  // go and look. Seeded, so both lockstep peers claim identically.
  _claimNodes() {
    const pool = this.nodes.filter((n) => !n.offMap);
    if (!pool.length) return;
    // Deterministic shuffle, then claim from the far end of the map inward:
    // the hive's grip is strongest where you are not.
    const cx = this.hq ? this.hq.cx : this.map.size / 2;
    const cz = this.hq ? this.hq.cz : this.map.size / 2;
    const claimSeed = ((this.map.seed || 0) >>> 0)
      ^ Math.imul((this.site + 1) >>> 0, 0x9e3779b1)
      ^ Math.imul((this.levelId || 1) >>> 0, 0x85ebca6b)
      ^ Math.imul((cx | 0) + ((cz | 0) << 8), 0xc2b2ae35);
    const claimRng = makeRNG(claimSeed);
    const ranked = pool
      .map((n) => [dist2(n.x, n.z, cx, cz) * (0.75 + claimRng() * 0.5), n])
      .sort((a, b) => b[0] - a[0]);
    const want = Math.round(pool.length * SIEGE.hiveClaim);
    for (let i = 0; i < ranked.length; i++) {
      const node = ranked[i][1];
      if (i < want) node.owner = 'hive';
      // Some neutral ground is simply empty — a gift, if you find it first.
      else node.empty = claimRng() < 0.3;
    }
  }

  // Survey: get close enough and you learn who holds it and what it is.
  _updateScouting() {
    const r2 = SIEGE.scoutRadius * SIEGE.scoutRadius;
    for (const node of this.nodes) {
      if (node.seen || node.offMap) continue;
      for (const u of this.units) {
        if (u.dead) continue;
        if (dist2(u.x, u.z, node.x, node.z) > r2) continue;
        node.seen = true;
        const holder = node.owner === 'hive' ? 'The hive holds it.'
          : node.empty ? 'Nobody is on it.' : 'It is guarded.';
        const kilnNote = node.kind === 'clearing'
          ? ` Field kiln pays +${this._kilnGoldPerMin().toFixed(1)} gold/min while you hold the yard.`
          : '';
        this.msg(`${node.def.icon} Surveyed ${node.name} — ${node.def.name}.${kilnNote} ${holder}`, 'info');
        this.emit({ type: 'nodeseen', x: node.x, z: node.z, id: node.id });
        break;
      }
    }
  }

  _scatterCreeps() {
    const N = this.map.size;
    const count = Math.round(110 * this.diff.ambient);
    let placed = 0, guard = 0;
    while (placed < count && guard++ < count * 30) {
      const x = 2 + this.rng() * (N - 4), z = 2 + this.rng() * (N - 4);
      // Sites are creep-free staging ground — except in the labyrinth, where
      // only the start sanctuary is safe and the other flats are just rooms.
      if (this.mode === 'labyrinth') {
        const cp = this.checkpoint;
        if (cp && Math.hypot(x - cp.x, z - cp.z) < 18) continue;
      } else if (this.map.sites.some((s) => Math.hypot(x - s.x, z - s.z) < 26)) continue;
      if (!this.map.isWalkable(x | 0, z | 0)) continue;
      const type = this.rng() < 0.92 ? 'walker' : 'runner';
      this._spawnZombie(type, x, z, false);
      placed++;
    }
    // Every hive nest keeps a garrison — razing one is a fight, not a stroll.
    for (const n of this.nests) {
      const guards = 6 + Math.round(4 * (this.diff.rewardMult ?? this.diff.mult));
      for (let i = 0; i < guards; i++) {
        const a = this.rng() * Math.PI * 2, r = 2 + this.rng() * 4;
        const x = n.x + Math.cos(a) * r, z = n.z + Math.sin(a) * r;
        if (this.map.isWalkable(x | 0, z | 0)) {
          this._spawnZombie(this.rng() < 0.85 ? 'walker' : 'runner', x, z, false);
        }
      }
    }
    // Ground is guarded in proportion to who claims it: hive-held nodes are a
    // real fight, neutral ones a skirmish, and the empty ones are free.
    for (const node of this.nodes) {
      if (node.offMap || node.empty) continue;
      const base = node.owner === 'hive' ? 7 : 3;
      const guards = Math.round((base + 2 * (this.diff.rewardMult ?? this.diff.mult)) * (node.def.garrison || 1));
      for (let i = 0; i < guards; i++) {
        const a = this.rng() * Math.PI * 2, r = 1.5 + this.rng() * 3.5;
        const x = node.x + Math.cos(a) * r, z = node.z + Math.sin(a) * r;
        if (this.map.isWalkable(x | 0, z | 0)) {
          this._spawnZombie(node.owner === 'hive' && this.rng() < 0.25 ? 'runner' : 'walker', x, z, false);
        }
      }
    }
  }

  // ---------- helpers ----------

  msg(text, kind = 'info', player = null, attack = null) {
    const message = { text, kind, t: this.time };
    // Builder feedback belongs to the commander who paid for it. Shared
    // cities still have a single queue and a single public feed.
    if (player != null && (this.conquest || isCastleBotMatch(this))) {
      if (this.computerSeats[player]) return;
      message.player = player;
    }
    if (attack && this.conquest) message.attack = { x: attack.cx, z: attack.cz, ownerSeat: attack.ownerSeat };
    else if (attack && this.castleRelations && isCastleBotMatch(this)) message.attack = { x: attack.cx, z: attack.cz };
    this.messages.push(message);
  }
  emit(e) { this.events.push(e); }

  get isNight() { return false; } // kept so old call sites read false, not undefined
  // Marooned nodes are excluded everywhere: they are not capturable, not
  // counted, and not drawn.
  activeNodes() { return this.nodes.filter((n) => !n.offMap); }
  heldNodes() { return this.nodes.filter((n) => !n.offMap && n.owner === 'player').length; }
  liveNests() { return this.nests.filter((n) => n.alive).length; }

  // ---------- plots & construction ----------

  // Definition of a plot's tier (1-based). Handles wall per-tile cost & branches.
  tierDef(plot, tier) {
    const kind = PLOT_KINDS[plot.kind];
    if(plot.expansionHall && tier===1)return {...kind.tiers[0],name:'Chartered Outpost',hp:CHARTER.hp,income:CHARTER.income,every:CHARTER.musterEvery,count:CHARTER.count};
    const t = kind.tiers[tier - 1];
    if (!t) return null;
    if (this.level.conquest) return conquestTier(plot.kind, tier, t);
    // A Forward Camp is shaped by the ground under it: stone makes it tough,
    // open ground lets it muster more.
    if (plot.kind === 'outpost') {
      const node = this.nodes[plot.nodeId];
      const nd = node && node.def;
      if (nd) {
        return {
          ...t,
          hp: Math.round(t.hp * (1 + (nd.outpostHp || 0))),
          count: t.count + (nd.outpostCount || 0),
        };
      }
    }
    if (t.branch) {
      const opt = t.options[plot.branch];
      if (!opt) return null;
      const def = { ...opt, branch: plot.branch };
      if (kind.perTile) def.cost = Math.ceil(def.cost * plot.tiles.length);
      return def;
    }
    if (t.lines) return Object.hasOwn(t.lines, plot.branch) ? t.lines[plot.branch] : null;
    if (kind.perTile) {
      return { ...t, cost: Math.ceil(t.cost * plot.tiles.length) };
    }
    if (plot.watchRangeBonus && t.range) return { ...t, range: t.range + plot.watchRangeBonus };
    return t;
  }

  // What the next purchase on this plot is, or null when maxed / awaiting a branch pick.
  nextTier(plot) {
    if (this.level.conquest && (plot.kind !== 'camp_militia' || plot.tier >= 2)) return null;
    if(plot.expansionHall)return null; // Specialist troops, defenses and economy use the adjacent plots.
    const kind = PLOT_KINDS[plot.kind];
    const idx = plot.tier + 1;
    if (idx > kind.tiers.length) return null;
    const t = kind.tiers[idx - 1];
    if (t && t.branch && !plot.branch) {
      const options = {};
      for (const [key, opt] of Object.entries(t.options)) {
        options[key] = { ...opt, cost: kind.perTile ? Math.ceil(opt.cost * plot.tiles.length) : opt.cost };
      }
      return { branch: true, options };
    }
    const def = this.tierDef(plot, idx);
    return def ? { def, cost: def.cost } : null;
  }

  // A Forward Camp only exists on ground you actually hold.
  // Anything raised on a lane node — camp, tower or palisade — only exists on
  // ground you actually hold.
  plotLocked(plot) {
    if(plot.expansionSite!=null && this.time<(this.expansionAt(plot.expansionSite)?.activeAt??0))return true;
    if (plot.nodeId == null) return false;
    const node = this.nodes[plot.nodeId];
    return !node || node.owner !== 'player';
  }

  // Health of everything standing on a plot, plus how much of it is missing.
  plotHpState(plot) {
    let hp = 0, maxHp = 0, count = 0;
    for (const b of this.buildings) {
      if (b.plotId !== plot.id || !b.alive) continue;
      hp += b.hp; maxHp += b.maxHp; count++;
    }
    const total = plot.kind === 'wall' ? plot.tiles.length : 1;
    return { hp, maxHp, count, total, missing: total - count };
  }

  // Where you stand to fund a plot. With a hero, measure reach against the
  // whole footprint so upgrades work from every side and corner.
  payPoint(plot, h = null) {
    // A barrier is paid for at its gate — or, on a stretch of wall the ground
    // left with no gate, at the middle of the stretch.
    if (plot.kind === 'wall') {
      const [ax, az] = plot.anchor || plot.gate;
      return [ax + 0.5, az + 0.5];
    }
    // The capture boundary is the outpost's interaction area. Once the node is
    // owned, the player can build, upgrade, repair, or rebuild its fort from
    // anywhere inside the circle instead of hunting for a tiny pay plate.
    if (plot.nodeId != null && h) {
      const node = this.nodes[plot.nodeId];
      if (node && dist2(h.x, h.z, node.x, node.z) <= SIEGE.captureRadius * SIEGE.captureRadius) {
        return [h.x, h.z];
      }
    }
    if (h) {
      return [
        clamp(h.x, plot.x, plot.x + plot.size),
        clamp(h.z, plot.z, plot.z + plot.size),
      ];
    }
    if (plot.tier === 0) return [plot.cx, plot.cz];
    if (!plot._plate) {
      const s = plot.size;
      const cands = [
        [plot.cx, plot.z + s + 0.9], [plot.cx, plot.z - 0.9],
        [plot.x + s + 0.9, plot.cz], [plot.x - 0.9, plot.cz],
      ];
      plot._plate = cands.find(([x, z]) => this.map.isWalkable(x | 0, z | 0)) || cands[0];
    }
    return plot._plate;
  }

  // What an order at this plot would do and what it
  // costs. One verb, four jobs: raise, upgrade, rebuild a ruin, repair damage.
  plotAction(plot) {
    if (this.level.conquest && plot?.kind !== 'camp_militia') return null;
    if (!plot || plot.work || this.plotLocked(plot)) return null;
    if (plot.ruined) {
      const def = this.tierDef(plot, plot.tier);
      if (!def) return null;
      const state = this.plotHpState(plot);
      const share = plot.kind === 'wall' ? Math.max(0, state.missing) / Math.max(1, state.total) : 1;
      const cost = Math.max(1, Math.ceil(def.cost * SIEGE.rebuildDiscount * share));
      return { mode: 'rebuild', cost, def, label: `Rebuild ${def.name}` };
    }
    const state = this.plotHpState(plot);
    if (state.maxHp > 0 && state.hp < state.maxHp - 0.5) {
      const cost = Math.max(1, Math.ceil((state.maxHp - state.hp) / SIEGE.repairHpPerGold));
      return { mode: 'repair', cost, label: 'Repair', hp: state.hp, maxHp: state.maxHp };
    }
    const nt = this.nextTier(plot);
    if (nt) return nt.branch ? { mode: 'branch', nt } : { mode: 'build', cost: nt.cost, nt, def: nt.def, label: nt.def.name };
    return null;
  }

  // The hero's nearest actionable plot — what the build hint points
  // into. Shared by the sim and by the HUD prompt.
  buildTargetFor(h) {
    let best = null, bd = Infinity, bestAct = null, bestPoint = null;
    const seat=this.heroes.indexOf(h);
    const yardReach = SIEGE.captureRadius * SIEGE.captureRadius;
    const payReach = PAY_RADIUS * PAY_RADIUS;
    for (const plot of this.plots) {
      if (!this._ownsPlot(seat,plot))continue;
      if (!this.firstSiegePlotActionable(plot)) continue;
      const act = this.plotAction(plot);
      if (!act || act.mode === 'branch') continue;
      const [px, pz] = this.payPoint(plot, h);
      const node = plot.nodeId != null ? this.nodes[plot.nodeId] : null;
      const inYard = !!(node && dist2(h.x, h.z, node.x, node.z) <= yardReach);
      if (!inYard && dist2(h.x, h.z, px, pz) > payReach) continue;
      // Inside a yard the nearer footprint wins, so the kiln and the camp
      // are each orderable without one swallowing the other.
      const d = dist2(h.x, h.z, plot.cx, plot.cz);
      if (d < bd) { bd = d; best = plot; bestAct = act; bestPoint = [px, pz]; }
    }
    if (!best) return null;
    // `nt` is kept for the HUD, which has always read target.nt.
    return { plot: best, act: bestAct, nt: bestAct.nt || { def: bestAct.def, cost: bestAct.cost }, payPoint: bestPoint };
  }

  // Centre of a plot: the Keep's heart, a wall stretch's anchor.
  plotCenter(plot) {
    if (plot.kind === 'wall') {
      const [ax, az] = plot.anchor || plot.gate || [plot.cx, plot.cz];
      return [ax + 0.5, az + 0.5];
    }
    return [plot.cx, plot.cz];
  }

  // Is the hero standing at this plot's pay plate? Drives the "press B" nudge
  // and the bots. It is NOT a requirement: a plot order arrives from the
  // building panel and works from anywhere on the map.
  heroInRange(h, plot) {
    if (!h || h.dead || !plot) return false;
    const [px, pz] = this.payPoint(plot, h);
    const node = plot.nodeId != null ? this.nodes[plot.nodeId] : null;
    if (node && dist2(h.x, h.z, node.x, node.z) <= SIEGE.captureRadius * SIEGE.captureRadius) return true;
    return dist2(h.x, h.z, px, pz) <= PAY_RADIUS * PAY_RADIUS;
  }

  // What the build card can start here. Empty while a job is already running.
  plotOffers(plot) {
    if (!plot || plot.work || this.plotLocked(plot) || !this.firstSiegePlotActionable(plot)) return [];
    const act = this.plotAction(plot);
    if (!act) return [];
    if (act.mode === 'branch') {
      return Object.entries(act.nt.options).map(([key, opt]) => ({
        key, mode: plot.tier > 0 ? 'upgrade' : 'build', branch: key,
        label: opt.name, icon: opt.icon || PLOT_KINDS[plot.kind].icon,
        cost: opt.cost, time: constructionSeconds(opt.cost, 'upgrade'),
        blurb: opt.blurb || '', ...(this.builderOpening && plot.tier > 0 ? { crewUpgrade: true } : {}),
      }));
    }
    const mode = act.mode === 'build' && plot.tier > 0 ? 'upgrade' : act.mode;
    const def = act.def;
    const capacity = mode === 'repair' ? null : this.workforceForPlot(plot, plot.tier + (mode === 'rebuild' ? 0 : 1));
    return [{
      key: mode, mode, branch: null,
      ...(capacity ? { workforce: capacity } : {}),
      label: act.label || def?.name || PLOT_KINDS[plot.kind].name,
      icon: mode === 'repair' ? '🔧' : mode === 'rebuild' ? '🏗️' : mode === 'upgrade' ? '⬆️' : PLOT_KINDS[plot.kind].icon,
      cost: act.cost, time: constructionSeconds(act.cost, mode),
      blurb: this._offerBlurb(plot, def, mode),
      ...(this.builderOpening && mode === 'upgrade' ? { crewUpgrade: true } : {}),
    }];
  }

  workforceForPlot(plot, tier) {
    if (!this.builderOpening || (plot.kind !== 'workshop' && plot.kind !== 'hq')) return null;
    const seat = plot.ownerSeat ?? 0;
    const hasWorkshop = this.plots.some(candidate => candidate.kind === 'workshop' && this._ownsPlot(seat, candidate));
    const workforce = workforceForBuilding(plot.kind, tier, hasWorkshop);
    return workforce.workers > 1 ? workforce : null;
  }

  _offerBlurb(plot, def, mode) {
    if (mode === 'repair') return 'Pays for the missing health. The building keeps fighting, and the health returns when the timer ends.';
    if (mode === 'rebuild') return 'Raises the ruin at half price. It stands when the timer ends.';
    if (def?.roster && def.blurb) return def.blurb;
    const current = plot.tier > 0 ? this.tierDef(plot, plot.tier) : null;
    let workforce = '';
    const crew = this.workforceForPlot(plot, plot.tier + 1);
    if (crew) {
      const rate = Math.round((crew.rate - 1) * 100);
      const repair = def?.repairRate ? ' Auto-repairs nearby structures.' : '';
      workforce = ` Staffs up to ${crew.workers} builders and speeds crew work by ${rate}%.${repair}`;
    }
    if (mode === 'upgrade' && current && def) {
      const bits = [];
      if (def.hp && def.hp !== current.hp) bits.push(`HP ${current.hp} → ${def.hp}`);
      if (def.income && this.economy.income === 0) bits.push('No building income');
      else if ((def.income || 0) !== (current.income || 0)) bits.push(`income ${current.income || 0} → ${def.income || 0}`);
      if ((def.dmg || 0) !== (current.dmg || 0)) bits.push(`damage ${current.dmg || 0} → ${def.dmg || 0}`);
      if ((def.count || 0) !== (current.count || 0)) bits.push(`squad ${current.count || 0} → ${def.count || 0}`);
      const change = bits.join(' · ');
      return `${change || def.name}. Keeps working until the upgrade finishes.${workforce}`;
    }
    if (def?.blurb) return def.blurb + workforce;
    const parts = [];
    if (def?.income) parts.push(this.economy.income === 0 ? 'No building income' : `income ${def.income}`);
    if (def?.dmg) parts.push(`${def.dmg} damage`);
    if (def?.count) parts.push(`${def.count} troops every ${def.every}s`);
    if (def?.hp) parts.push(`${def.hp} HP`);
    const details = parts.length ? parts.join(' · ') : 'Rises when the timer ends.';
    return details + (workforce && parts.length ? '.' : '') + workforce;
  }

  // Shared by the hero order and the colony crew. The price leaves the purse
  // immediately. The structure changes only when the timer reaches zero.
  beginWork(plot, action, owner = {}) {
    if (!plot || plot.work || this.plotLocked(plot) || this.phase !== 'live' || this.over) return false;
    const payer=owner.player??0;
    if(!this._ownsPlot(payer,plot))return false;
    const cost = action?.cost;
    if (!(cost > 0) || this.goldFor(payer) < cost - 1e-6) {
      if (owner.owner === 'hero') this.msg('Not enough gold.', 'info', payer);
      return false;
    }
    const mode = action.mode === 'build' && plot.tier > 0 ? 'upgrade' : action.mode;
    if (!['build', 'upgrade', 'repair', 'rebuild'].includes(mode)) return false;
    const time = constructionSeconds(cost, mode);
    if(this.commanderBases && plot.kind==="outpost" && plot.ownerSeat==null)plot.ownerSeat=payer;
    this._creditSeat(payer,-cost);
    this.stats.spent += cost;
    const crew=this.commanderBases?.[payer]?.crew ?? this.builders;
    if (owner.owner === 'crew' && crew) crew.spent += cost;
    plot.paid = 0;
    plot.work = {
      mode, cost, time, left: time,
      branch: action.branch || null,
      owner: owner.owner === 'crew' ? 'crew' : 'hero',
      player: payer,
      ...(owner.manualCrew ? { manualCrew: true } : {}),
      hp: mode === 'repair' ? cost * SIEGE.repairHpPerGold : 0,
    };
    if (owner.manualCrew && crew) {
      (crew.manualQueue ||= []).push(plot.id);
      const verb = { repair: 'Repairing', rebuild: 'Rebuilding', upgrade: 'Upgrading', build: 'Building' }[mode] || 'Building';
      const label = action.label || PLOT_KINDS[plot.kind].name;
      crew.reason = `${verb} ${label}: player order`;
      const order = mode === 'repair' ? `Repair ${this.tierDef(plot, plot.tier)?.name || PLOT_KINDS[plot.kind].name}` : label;
      this.msg(`Queued for builders · ${order}`, 'info', payer);
    }
    plot.payFx = 0.35;
    const h = this.heroes[owner.player | 0] || this.heroes[0];
    const from = owner.manualCrew && crew ? crew : h;
    const [px, pz] = this.payPoint(plot, h);
    this.emit({
      type: 'paycoin', fx: from?.x ?? px, fz: from?.z ?? pz, tx: px, tz: pz,
      n: Math.min(8, Math.max(2, Math.ceil(cost / 8))),
    });
    if (owner.owner !== 'crew') {
      const verb = mode === 'repair' ? 'Repairing' : mode === 'rebuild' ? 'Rebuilding' : mode === 'upgrade' ? 'Upgrading' : 'Building';
      this.msg(`${verb} ${action.label || PLOT_KINDS[plot.kind].name} · ${time.toFixed(1)}s`, 'info', payer);
    }
    return true;
  }

  cancelWork(plot, reason = 'Cancelled') {
    const work = plot?.work;
    if (!work) return false;
    plot.work = null;
    plot.paid = 0;
    this._creditSeat(work.player,work.cost);
    this.stats.spent = Math.max(0, this.stats.spent - work.cost);
    const crew=this.commanderBases?.[work.player]?.crew ?? this.builders;
    if (work.owner === 'crew' && crew) {
      crew.spent = Math.max(0, crew.spent - work.cost);
      if (work.manualCrew) crew.manualQueue = crew.manualQueue?.filter(id => id !== plot.id) || [];
      if (crew.job?.id === plot.id) {
        crew.job = null;
        crew.route = [];
        crew.paid = 0;
      }
      crew.status = reason;
    }
    const h = this.heroes[work.player | 0] || this.heroes[0];
    if (h) h._coinAcc = 0;
    const [px, pz] = this.payPoint(plot, h);
    this.emit({
      type: 'refundcoin', fx: px, fz: pz, tx: h?.x ?? px, tz: h?.z ?? pz,
      n: Math.min(24, Math.max(1, Math.ceil(work.cost))), v: work.cost,
    });
    const coins = Math.ceil(work.cost);
    this.msg(`↩️ ${coins} gold returned.`, 'info', work.player);
    return true;
  }

  // A plot order from the building panel. The hero can be anywhere on the
  // map — the panel is the verb, not the walk. Only the plot's own state
  // (visible, unlocked, idle) and the purse decide.
  orderRaise(c) {
    if (this.phase !== 'live' || this.over) return;
    const player = c.p || 0;
    const hero = this.heroes[player];
    const plot = this.plots.find((item) => item.id === c.id);
    if (!hero || hero.dead || !plot || plot.work || !this.firstSiegePlotActionable(plot)) return;
    const offers = this.plotOffers(plot);
    const offer = c.b
      ? offers.find((item) => item.branch === c.b || item.key === c.b)
      : (offers.length === 1 ? offers[0] : null);
    if (!offer) return;
    this.requestPlotWork(plot, offer, player);
  }

  requestPlotWork(plot, offer, player) {
    const crew = this.commanderBases?.[player]?.crew ?? this.builders;
    // The hero never constructs. A living crew walks to the plot and the
    // timer runs only while that crew is on site. Labyrinth has no crew.
    const manualCrew = !!crew && this.mode !== 'labyrinth';
    return this.beginWork(plot, offer, { owner: manualCrew ? 'crew' : 'hero', player, manualCrew });
  }

  crewUpgradeStatus(plot) {
    const work = plot?.work;
    if (!work?.manualCrew) return null;
    const crew = this.commanderBases?.[work.player]?.crew ?? this.builders;
    // Only report delays. On site, the panel uses the actual work mode and timer.
    if (crewUpgradeReady(this, crew, plot)) return null;
    if (crew?.job?.id === plot.id) return crew.status;
    if (crew?.recover > 0) return 'Crew recovering';
    if (crew?.status === 'Retreating') return 'Crew retreating';
    return 'Queued for builders';
  }

  fortificationWardFor(plot, player) {
    const key = authoredWardKey(plot);
    if (key == null) return [];
    return this.plots.filter(candidate => authoredWardKey(candidate) === key
      && this._ownsPlot(player, candidate) && !this.plotLocked(candidate) && this.firstSiegePlotVisible(candidate));
  }

  isWholeFortificationWard(plots, player) {
    if (!sharedAuthoredWard(plots)) return false;
    const ward = this.fortificationWardFor(plots[0], player);
    return ward.length === plots.length && ward.every(plot => plots.includes(plot));
  }

  fortificationGroupOffers(ids, player = 0) {
    if (!validFortificationIds(ids) || this.phase !== 'live' || this.over
      || !this.heroes[player] || this.heroes[player].dead) return [];
    const byId = new Map(this.plots.map(plot => [plot.id, plot]));
    const plots = [...ids].sort((a, b) => a - b).map(id => byId.get(id));
    const family = fortificationFamily(plots[0]);
    if (!family || plots.some(plot => !plot || !this._ownsPlot(player, plot))) return [];
    const ward = this.isWholeFortificationWard(plots, player);
    if (!ward && plots.some(plot => fortificationFamily(plot) !== family)) return [];
    const grouped = new Map();
    for (const plot of plots) {
      for (const offer of this.plotOffers(plot)) {
        const key = `${offer.mode}:${offer.key}`;
        if (!grouped.has(key)) grouped.set(key, {
          key: offer.key, mode: offer.mode, family: ward ? 'ward' : family,
          branch: offer.branch ? offer.label : '', cost: 0, orders: [],
        });
        const group = grouped.get(key);
        group.cost += offer.cost;
        group.orders.push({ plot, offer });
      }
    }
    // An authored section can contain already intact or damaged pieces.
    // The chosen action applies to every selected piece that can take it.
    return [...grouped.values()].filter(group => ward || group.orders.length === plots.length);
  }

  orderRaiseGroup(command) {
    const request = normalizeRaiseGroup(command);
    if (!request) return false;
    const player = command.p ?? 0;
    const purchase = this.fortificationGroupOffers(request.ids, player)
      .find(offer => offer.key === request.b && offer.mode === request.mode && offer.cost === request.cost);
    if (!purchase) {
      this.msg('Selected defenses changed. Check their current cost.', 'info', player);
      return false;
    }
    if (this.goldFor(player) < purchase.cost - 1e-6) {
      this.msg('Not enough gold for the selected defenses.', 'info', player);
      return false;
    }
    // All orders are validated before the treasury or any plot changes.
    for (const { plot, offer } of purchase.orders) this.requestPlotWork(plot, offer, player);
    return true;
  }

  orderCancel(c) {
    if (this.phase !== 'live' || this.over) return;
    const hero = this.heroes[c.p || 0];
    if (!hero || hero.dead) return;
    const plot = this.plots.find((item) => item.id === c.id);
    if (this.canCancelWork(plot, c.p || 0)) this.cancelWork(plot, 'Cancelled');
  }

  canCancelWork(plot, player) {
    return !!plot?.work && (plot.work.owner === 'crew' ? player === (plot.work.player??0) : player === plot.work.player);
  }

  _workInvalid(plot, work) {
    if (this.plotLocked(plot) || (work.manualCrew && !this._ownsPlot(work.player, plot))) return 'Territory lost';
    if (work.mode === 'rebuild') return plot.ruined ? null : 'Already rebuilt';
    if (plot.ruined) return 'Structure lost';
    if (work.mode === 'build' && plot.tier > 0) return 'Already built';
    return null;
  }

  _finishWork(plot) {
    const work = plot.work;
    if (!work) return;
    plot.work = null;
    plot.paid = 0;
    const crew=this.commanderBases?.[work.player]?.crew ?? this.builders;
    if (work.manualCrew && crew) crew.manualQueue = crew.manualQueue?.filter(id => id !== plot.id) || [];
    if (work.owner === 'crew' && crew?.job?.id === plot.id) {
      crew.completed++;
      crew.job = null;
      crew.route = [];
      crew.paid = 0;
      crew.replan = 1;
      crew.status = 'Planning';
    }
    if (work.mode === 'repair') {
      this._repairPlot(plot, work.hp || work.cost * SIEGE.repairHpPerGold);
      this.stats.repaired += work.cost;
      this.msg('Repair complete.', 'info', work.player);
      return;
    }
    if (work.branch) plot.branch = work.branch;
    if (work.mode === 'rebuild') this._rebuildPlot(plot);
    else this._construct(plot);
    // A scaffold was walkable. A hero still standing on it must move to
    // the same legal tile on all peers, not only on a later snapshot load.
    if (work.mode === 'build' || work.mode === 'rebuild') {
      const solid = new Set(this.buildings.filter(b => b.alive && b.plotId === plot.id && !this.gateIds.has(b.id)).map(b => b.id));
      for (const hero of this.heroes) {
        if (hero.dead || !solid.has(this.occ[(hero.z | 0) * this.map.size + (hero.x | 0)])) continue;
        const seat = this._reseat(hero.x, hero.z) || this._frontierSpawnPoints(1)[0];
        [hero.x, hero.z] = seat;
      }
    }
  }

  workRate(work) {
    if (work?.owner !== 'crew') return 1;
    const crew = this.commanderBases?.[work.player]?.crew ?? this.builders;
    return crew?.rate ?? 1;
  }

  // Construction runs on its own. The hero can leave, fight, and cast.
  _updatePlots(dt) {
    if (this.over || this.phase !== 'live') return;
    for (const plot of this.plots) {
      const work = plot.work;
      if (!work) continue;
      const invalid = this._workInvalid(plot, work);
      if (invalid) {
        this.cancelWork(plot, invalid);
        continue;
      }
      if (work.manualCrew && !crewUpgradeReady(this, this.commanderBases?.[work.player]?.crew ?? this.builders, plot)) continue;
      work.left = Math.max(0, Math.round((work.left - dt * this.workRate(work)) * 1000) / 1000);
      plot.payFx = 0.3;
      if (work.left > 0) continue;
      this._finishWork(plot);
    }
  }

  _repairPlot(plot, hp) {
    const damaged = this.buildings.filter((b) => b.plotId === plot.id && b.alive && b.hp < b.maxHp);
    if (!damaged.length) return;
    // Distribute the purchased HP without losing it to nearly-full sections.
    // Stable building order keeps co-op deterministic.
    let remaining = hp;
    let pending = damaged;
    while (pending.length && remaining > 1e-8) {
      const each = remaining / pending.length;
      for (const b of pending) {
        const restored = Math.min(b.maxHp - b.hp, each);
        b.hp += restored;
        remaining -= restored;
      }
      pending = pending.filter(b => b.hp < b.maxHp - 1e-8);
    }
    this.emit({ type: 'repair', x: plot.cx, z: plot.cz });
  }

  // Raise a ruin again at a discount — the ground remembers the plan.
  _rebuildPlot(plot) {
    const def = this.tierDef(plot, plot.tier);
    if (!def) return;
    if (plot.kind === 'wall') {
      const arch = new Set((plot.arch || (plot.gate ? [plot.gate] : [])).map(([x, z]) => x + ',' + z));
      for (const [x, z] of plot.tiles) {
        if (this.occ[z * this.map.size + x] === 0 && !this.buildings.some(b=>b.alive && b.plotId===plot.id && b.x===x && b.z===z)) {
          this._addBuilding(plot, x, z, def, arch.has(x + ',' + z));
          this.emit({ type: 'build', kind: 'wall', plotId: plot.id, tier: plot.tier, x: x + 0.5, z: z + 0.5, quiet: true });
        }
      }
    } else if (!this.buildings.some((b) => b.plotId === plot.id)) {
      this._addBuilding(plot, plot.x, plot.z, def, false);
      this.emit({ type: 'build', kind: plot.kind, plotId: plot.id, tier: plot.tier, x: plot.cx, z: plot.cz });
    }
    plot.ruined = false;
    if (plot.kind === 'workshop' || plot.kind === 'hq') refreshBuilderWorkforce(this,plot.ownerSeat ?? 0);
    if (plotMusterRoster(PLOT_KINDS[plot.kind], def).length) plot.musterT = this._campEvery(def.every);
    this.msg(`${PLOT_KINDS[plot.kind].icon} ${def.name} stands again.`, 'info', plot.ownerSeat);
  }

  _construct(plot, free = false) {
    const nextTier = plot.tier + 1;
    const def = this.tierDef(plot, nextTier);
    if (!def) return false;
    plot.tier = nextTier;
    if (!free) {
      // This counts completed construction purchases. A tier upgrade is a
      // purchase of that plot kind; free setup and discounted rebuilds are not.
      this.stats.built++;
      this.stats.builtByKind[plot.kind] = (this.stats.builtByKind[plot.kind] || 0) + 1;
    }

    if (plot.kind === 'wall') {
      // One building per rampart tile; the gate ARCH (every wall tile the
      // plan opened beside the gate tile — a ring traced over stairs and
      // diagonals is thicker than one tile there) lets friendlies through.
      const arch = new Set((plot.arch || (plot.gate ? [plot.gate] : [])).map(([x, z]) => x + ',' + z));
      // One building per rampart tile; the gate tile lets friendlies through.
      if (plot.tier === 1) {
        for (const [x, z] of plot.tiles) {
          this._addBuilding(plot, x, z, def, arch.has(x + ',' + z));
        }
      } else {
        const doors = gameKit(this)?.doors ? doorTier(gameKit(this), plot).hpMult : 1;
        for (const b of this.buildings) {
          if (b.plotId === plot.id) { b.def = def; b.maxHp = Math.round(this._bhp(def, plot.kind) * (b.gate ? doors : 1)); b.hp = b.maxHp; }
        }
      }
    } else if (plot.tier === 1) {
      this._addBuilding(plot, plot.x, plot.z, def, false);
    } else {
      for (const b of this.buildings) {
        if (b.plotId === plot.id) { b.def = def; b.maxHp = this._bhp(def, plot.kind); b.hp = b.maxHp; }
      }
    }

    if (plot.kind === 'wall' && plot.role !== 'outer' && this.stanceFor(plot.ownerSeat) === 'defend') {
      this._anchorDefense(plot.ownerSeat);
    }
    // Camps are faucets: they muster a squad now, then again on their timer.
    const roster = plotMusterRoster(PLOT_KINDS[plot.kind], def);
    if (roster.length) {
      plot.musterT = this._campEvery(def.every);
      this._muster(plot, def);
    }
    if (plot.kind === 'hero_forge') {
      for (const h of this.heroes) this._refreshHeroDerived(h);
      this.msg(`⚛️ ${def.name}: all heroes gain +${Math.round(def.heroDmg * 100)}% damage, +${def.heroHp} HP, and ${Math.round(def.heroCdr * 100)}% cooldown reduction.`, 'info');
    }

    if (plot.kind === 'workshop' || plot.kind === 'hq') refreshBuilderWorkforce(this,plot.ownerSeat ?? 0);
    this.emit({ type: 'build', kind: plot.kind, plotId: plot.id, tier: plot.tier, x: plot.cx, z: plot.cz });
    if (!free) {
      if (roster.length) {
        const troops = roster.map(({ key, count }) => `${count} ${this.unitDef(key).name}${count === 1 ? '' : 's'}`).join(' · ');
        const guard = def.dmg ? ` Short-range guns add ${def.dmg} damage at ${def.range} tiles.` : '';
        const advice = isCastleBotMatch(this)
          ? '' : ' Defend holds each base; Follow escorts heroes; Push takes the lanes.';
        this.msg(`${PLOT_KINDS[plot.kind].icon} ${def.name} raised: ${troops} every ${def.every}s.${guard}${advice}`, 'info', plot.ownerSeat);
      } else {
        this.msg(`${PLOT_KINDS[plot.kind].icon} ${def.name} ${plot.tier > 1 ? 'upgraded' : 'raised'}!`, 'info', plot.ownerSeat);
      }
      if (this.firstSiege?.stage === 'opening' && plot.tier === 1 && FIRST_SIEGE_KINDS.has(plot.kind)) {
        this.firstSiege.stage = 'warning';
        this.firstSiege.startedAt = this.time;
        this.msg('⚠️ Opening chosen. The first hive is marked — watch its countdown and prepare the gate.', 'warn');
      }
    }
    return true;
  }

  // Structure HP through the civilization's relics (Masonry Codex et al).
  _bhp(def, kind) {
    let hp = Math.round(def.hp * (1 + this.relicMods.buildingHp));
    if (this.dailyMods) {
      if (kind === 'hq' && this.dailyMods.has('brittle_keep')) hp = Math.round(hp * 0.7);
      else if (kind && kind !== 'hq' && this.dailyMods.has('iron_walls')) hp = Math.round(hp * 1.2);
    }
    return hp;
  }

  _addBuilding(plot, x, z, def, gate, id = null, hp = null) {
    const size = plot.kind === 'wall' ? 1 : plot.size;
    const maxHp = this._bhp(def, plot.kind);
    const b = {
      id: id || this.nextId++, plotId: plot.id, ...(plot.expansionSite!=null?{expansionSite:plot.expansionSite,expansionHall:!!plot.expansionHall}:{}), ...(plot.ownerSeat!=null?{ownerSeat:plot.ownerSeat}:{}), kind: plot.kind, key: plot.kind,
      def, x, z, size,
      cx: x + size / 2, cz: z + size / 2,
      hp: hp != null ? hp : maxHp, maxHp, alive: true, cooldown: 0, gate, priority: 0,
    };
    this.buildings.push(b);
    for (let dz = 0; dz < size; dz++) for (let dx = 0; dx < size; dx++) {
      this.occ[(z + dz) * this.map.size + (x + dx)] = b.id;
    }
    this._occStamp = (this._occStamp || 0) + 1;
    if(gate && ownedGate(this,plot)){
      const kit=gameKit(this);
      // New commander walls must leave a way out for heroes, crews and troops.
      // An explicit gate order survives repairs and snapshot restoration.
      plot.gateOpen ??= this.castleBotsV2 && this.commanderBases ? true : (kit?.doors?.startOpen?.[plot.role] ?? false);
      if(kit?.doors){b.maxHp=Math.round(b.maxHp*doorTier(kit,plot).hpMult);if(hp==null)b.hp=b.maxHp;}
      if(plot.gateOpen)this.occ[z*this.map.size+x]=0;
      if(!this.commanderBases&&!kit?.doors)this.gateIds.add(b.id); // a shared castle gate stays friendly-passable; a kit door shut is solid to all
    }else if(gate)this.gateIds.add(b.id);
    const N = this.map.size;
    // Eject anyone standing on the fresh foundation — you pay standing ON the
    // plot, so the new walls must not entomb you.
    // The horde too: a creep left inside a fresh wall tile, or sealed in a
    // nook by it, can never walk again (playthrough check, QA 2026-10-27).
    const actors = this.builders && this.builders.hp > 0 && !this.builders.recover
      ? [...this.units, ...this.zombies, this.builders]
      : this.zombies.length ? [...this.units, ...this.zombies] : this.units;
    for (const u of actors) {
      if (u.dead) continue;
      const ux = u.x | 0, uz = u.z | 0;
      if (ux >= x && ux < x + size && uz >= z && uz < z + size) {
        this._ejectActor(u, x + (size >> 1), z + (size >> 1));
      }
    }
    // This building can also seal someone in from the OUTSIDE: they never set
    // foot on the new foundation, so the loop above never sees them, but the
    // last open gap in whatever room/nook they were standing in just became
    // a wall. Flood-fill their reachable ground (capped, so this stays cheap)
    // — anyone whose whole reachable area is a small sealed pocket, not the
    // open map, gets moved to the nearest tile that is NOT part of that
    // pocket, i.e. just outside whatever just sealed them in.
    const bx = x + (size >> 1), bz = z + (size >> 1);
    for (const u of actors) {
      if (u.dead) continue;
      const ux = u.x | 0, uz = u.z | 0;
      if (ux >= x && ux < x + size && uz >= z && uz < z + size) continue; // already handled above
      if (Math.max(Math.abs(ux - bx), Math.abs(uz - bz)) > size + 12) continue; // too far to be affected
      if (this.occ[uz * N + ux] > 0) continue; // not on solid ground themselves
      const pocket = this._reachablePocket(ux, uz, POCKET_CAP);
      if (pocket.size >= POCKET_CAP) continue; // plenty of open ground reachable — not sealed
      this._ejectActor(u, ux, uz, pocket);
    }
    this.flowDirty = true;
    return b;
  }

  // Flood-fill the walkable, unoccupied (or gate) ground reachable from
  // (sx, sz), 4-directionally, stopping once `cap` tiles have been visited.
  // If the returned set is smaller than `cap`, that IS the actor's entire
  // reachable area — a sealed pocket, not a sample of the open map.
  _reachablePocket(sx, sz, cap) {
    const N = this.map.size;
    const visited = new Set([sz * N + sx]);
    const queue = [[sx, sz]];
    for (let qi = 0; qi < queue.length && visited.size < cap; qi++) {
      const [x, z] = queue[qi];
      for (const [dx, dz] of DIR4) {
        const nx = x + dx, nz = z + dz;
        if (nx < 0 || nz < 0 || nx >= N || nz >= N) continue;
        const idx = nz * N + nx;
        if (visited.has(idx) || !this.map.isWalkable(nx, nz)) continue;
        const occId = this.occ[idx];
        if (occId !== 0 && !this.gateIds.has(occId)) continue;
        visited.add(idx);
        queue.push([nx, nz]);
        if (visited.size >= cap) break;
      }
    }
    return visited;
  }

  // Ring-search out from (cx, cz) for the nearest walkable, unoccupied tile
  // and drop the actor there. Used both for someone caught standing ON a
  // fresh foundation and for someone a fresh foundation just sealed in from
  // the outside — the caller picks the search origin accordingly. `pocket`,
  // when given, is the actor's known sealed-off reachable set: candidates
  // inside it are skipped, since hopping there would just be the same trap.
  _ejectActor(u, cx, cz, pocket = null) {
    // A manually placed foundation can cover even a paused crew. Reuse the
    // same safe placement as troops, but discard travel from its old position.
    if (u === this.builders) { u.route = []; u.replan = 0; }
    const N = this.map.size;
    let fallback = null;
    for (let r = 1; r < 24; r++) {
      for (let dz = -r; dz <= r; dz++) {
        for (let dx = -r; dx <= r; dx++) {
          if (Math.max(Math.abs(dx), Math.abs(dz)) !== r) continue;
          const nx = cx + dx, nz = cz + dz;
          if (nx < 1 || nz < 1 || nx >= N - 1 || nz >= N - 1) continue;
          const idx = nz * N + nx;
          if (pocket && pocket.has(idx)) continue;
          const occId = this.occ[idx];
          // ...and never into a fresh pocket: a hero standing on a new wall
          // tile was dropped into the one-tile nook beside it, between the
          // wall and a cliff, and stood there for the rest of the match.
          if (this.map.isWalkable(nx, nz) && (occId === 0 || this.gateIds.has(occId))) {
            if (this._reachablePocket(nx, nz, POCKET_CAP).size >= POCKET_CAP) {
              u.x = nx + 0.5; u.z = nz + 0.5;
              return;
            }
            // Small rooms everywhere (the labyrinth): nearest free tile it is.
            if (!fallback) fallback = [nx + 0.5, nz + 0.5];
          }
        }
      }
    }
    if (fallback) { u.x = fallback[0]; u.z = fallback[1]; }
  }

  // Walkable and not inside a solid building. Ignores stair volumes: the ramp
  // network asks this while it is being built.
  _openTile(x, z) {
    const id = this.occ[(z | 0) * this.map.size + (x | 0)];
    return this.map.isWalkable(x | 0, z | 0) && (id === 0 || id === undefined || this.gateIds.has(id));
  }

  clearStride(h, x, z) {
    return this._safeTile(x, z) && segOpen(h.x, h.z, x, z, (tx, tz) => this._safeTile(tx + .5, tz + .5));
  }

  _safeTile(x, z) {
    return this._openTile(x, z) && !groundBlocked(this, x, z);
  }

  // Nearest walkable cell outside every solid footprint. Ring order is fixed,
  // so every peer picks the same tile.
  _clearSpawn(x, z) {
    // Only a solid building footprint is illegal. Unwalkable terrain is the
    // caller's problem (flyers, edge spawns); moving those changes the sim.
    if (!this._footprintSolid(x, z)) return [x, z];
    return this._reseat(x, z, 18) || [x, z];
  }

  // The Keep's front plaza, then the nearest open cell. Reviving on the
  // Keep's own centre leaves the hero inside the footprint.
  _keepStand(home) {
    if (!home) return this._frontierSpawnPoints(1)[0];
    const frontZ = home.cz + (home.size || 4) / 2 + 1.5;
    return this._clearSpawn(home.cx, frontZ) || this._clearSpawn(home.cx, home.cz) || [home.cx, frontZ];
  }

  _footprintSolid(x, z) {
    const id = this.occ[(z | 0) * this.map.size + (x | 0)];
    return id > 0 && !this.gateIds.has(id);
  }

  // Anyone left inside a solid building, or under a standing stair, is moved
  // to the nearest open cell. Deck climbers and heroes on a rampart belong there.
  _unstickFootprints() {
    const stuck = (u) => {
      if (!u || u.dead || u.def?.air || u.deck || u.climb) return;
      if (u.hero && rampartY(this, u) > 0.05) return;
      if (!this._footprintSolid(u.x, u.z)) return;
      const seat = this._reseat(u.x, u.z, 18);
      if (!seat) return;
      u.x = seat[0]; u.z = seat[1];
      if (u.holdX != null && this._footprintSolid(u.holdX, u.holdZ)) {
        u.holdX = seat[0]; u.holdZ = seat[1];
      }
    };
    // Heroes and the crew only. Troops already slide out in _moveActor, and
    // yanking a body that is merely grazing a wall drops it behind the line.
    // Zombies pressed into a gate must not be popped onto the far side.
    for (const u of this.units) if (u.hero) stuck(u);
    if (this.builders) stuck(this.builders);
  }

  _rampSolids() {
    const N = this.map.size;
    const mask = this._rampSolid || (this._rampSolid = new Uint8Array(N * N));
    if (this._rampSolid && this._rampSolidStamp === this._occStamp && this._rampSolidReady) return mask;
    this._rampSolidReady = true;
    mask.fill(0);
    this._rampSolidStamp = this._occStamp;
    for (const key of rampBlockTiles(this)) if (key >= 0 && key < mask.length) mask[key] = 1;
    return mask;
  }

  // Does the straight line from (x0,z0) to (x1,z1) cross a friendly wall or
  // building? Fixed sample stride, capped length — deterministic, cheap, and
  // only ever a hint: it decides whether a squad should take the gate, never
  // where it steps. Gates do not count as walls (they are the way through).
  _wallBetween(x0, z0, x1, z1) {
    const N = this.map.size;
    const d = Math.hypot(x1 - x0, z1 - z0);
    const steps = Math.min(80, Math.ceil(d * 2));
    for (let i = 1; i <= steps; i++) {
      const t = i / steps;
      const idx = ((z0 + (z1 - z0) * t) | 0) * N + ((x0 + (x1 - x0) * t) | 0);
      const id = this.occ[idx];
      if (id !== 0 && !this.gateIds.has(id)) return true;
    }
    return false;
  }

  // Gate discipline with hysteresis: a squad standing IN the arch retriggers
  // the wall test the moment it clears the exit (the line from the gate to
  // the next objective often clips a wall tangent) and vibrates on the
  // threshold. After a completed exit the squad is immune for a couple of
  // seconds — long enough to walk through the door and let normal routing
  // take over from the other side.
  _wantsGate(actor, tx, tz) {
    if ((actor.gateCool || 0) > 0) return false;
    // With a closed circuit of walls the question is simply "am I inside and
    // is my destination outside". The straight-line wall test alone sent a
    // squad that had just left by the north gate straight back in, because
    // the line to a hive in the south crosses the whole compound.
    const enc = this._enclosure;
    if (enc) {
      const N = this.map.size;
      const inA = enc[(actor.z | 0) * N + (actor.x | 0)] === 1;
      const inT = enc[(tz | 0) * N + (tx | 0)] === 1;
      return inA && !inT;
    }
    // No closed circuit (walls half built, or a breach): only stone right in
    // front of the squad counts — a far target's line crossing the whole
    // compound is not a reason to turn back for a gate.
    // Houses are walked round (the detour), not left by a gate.
    const d = Math.hypot(tx - actor.x, tz - actor.z);
    const k = d > 6 ? 6 / d : 1;
    const N = this.map.size, steps = Math.ceil(Math.min(d, 6) * 2);
    for (let i = 1; i <= steps; i++) {
      const t = (i / steps) * k;
      const id = this.occ[((actor.z + (tz - actor.z) * t) | 0) * N + ((actor.x + (tx - actor.x) * t) | 0)];
      if (id !== 0 && !this.gateIds.has(id) && this._wallIds && this._wallIds.has(id)) return true;
    }
    return false;
  }

  // Derived (never snapshotted): the ground the city's walls close off,
  // flooded from the keep with every structure, gates included, as a stop.
  // Null when the circuit leaks — no walls yet, or a breach.
  _computeEnclosure() {
    this._enclosure = null;
    this._wallIds = new Set();
    for (const b of this.buildings) if (b.alive && b.kind === 'wall') this._wallIds.add(b.id);
    if (!this.hq || !this.hq.alive || !this.gateIds.size) return;
    const N = this.map.size, occ = this.occ;
    const enc = this._enclosureBuf || (this._enclosureBuf = new Uint8Array(N * N));
    enc.fill(0);
    const stack = [];
    const r = Math.ceil((this.hq.size || 2) / 2) + 1;
    for (let dz = -r; dz <= r; dz++) for (let dx = -r; dx <= r; dx++) {
      const x = (this.hq.cx | 0) + dx, z = (this.hq.cz | 0) + dz;
      if (x < 0 || z < 0 || x >= N || z >= N) continue;
      const k = z * N + x;
      if (!enc[k] && occ[k] === 0 && this.map.isWalkable(x, z)) { enc[k] = 1; stack.push(k); }
    }
    let count = stack.length;
    const CAP = 9000;
    while (stack.length) {
      const k = stack.pop();
      const x = k % N, z = (k / N) | 0;
      if (x === 0 || z === 0 || x === N - 1 || z === N - 1) return;
      for (let i = 0; i < 4; i++) {
        const nk = k + (i === 0 ? 1 : i === 1 ? -1 : i === 2 ? N : -N);
        if (enc[nk] || occ[nk] !== 0 || !this.map.isWalkable(nk % N, (nk / N) | 0)) continue;
        enc[nk] = 1; stack.push(nk);
        if (++count > CAP) return;
      }
    }
    // Footprints touching the inside (houses, and the inner face of the
    // wall) read as inside too, so a destination on one is not "outside".
    for (let k = 0; k < N * N; k++) {
      if (enc[k] || occ[k] === 0 || this.gateIds.has(occ[k])) continue;
      const x = k % N, z = (k / N) | 0;
      if ((x > 0 && enc[k - 1] === 1) || (x < N - 1 && enc[k + 1] === 1) || (z > 0 && enc[k - N] === 1) || (z < N - 1 && enc[k + N] === 1)) enc[k] = 2;
    }
    for (let k = 0; k < N * N; k++) if (enc[k] === 2) enc[k] = 1;
    this._enclosure = enc;
  }

  // A squad mid-descent can wedge into a concave building corner: every
  // strictly-lower neighbour is diagonal and its flanking tiles are stone,
  // so dirAt has nothing legal to offer. Shove it onto the nearest tile that
  // is strictly closer to a gate — fixed ring order, deterministic, and at
  // most three tiles (the same charity _ejectActor already extends).
  _exitUnstick(x, z) {
    const here = this.exitField.distAt(x, z);
    for (let r = 1; r <= 3; r++) {
      for (let dz = -r; dz <= r; dz++) {
        for (let dx = -r; dx <= r; dx++) {
          if (Math.max(Math.abs(dx), Math.abs(dz)) !== r) continue;
          const nx = x + dx, nz = z + dz;
          if (nx < 0 || nz < 0 || nx >= this.map.size || nz >= this.map.size) continue;
          const id = this.occ[nz * this.map.size + nx];
          if (id !== 0 && !this.gateIds.has(id)) continue;
          if (!this.map.isWalkable(nx, nz)) continue;
          if (this.commanderBases && !segOpen(x+.5,z+.5,nx+.5,nz+.5,(a,b)=>this._safeTile(a,b))) continue;
          if (this.exitField.distAt(nx, nz) < here) return [nx, nz];
        }
      }
    }
    return null;
  }

  // Deterministic nearest-safe-tile scan: expanding square rings, the
  // _ejectActor pattern generalized. Validates positions coming back from
  // old saves and guarantees stance fallbacks never land inside a footprint
  // or on unwalkable terrain. Returns null if nothing safe within maxR.
  _reseat(x, z, maxR = 12) {
    if (this._safeTile(x, z)) return [x, z];
    const N = this.map.size;
    for (let r = 1; r <= maxR; r++) {
      for (let dz = -r; dz <= r; dz++) {
        for (let dx = -r; dx <= r; dx++) {
          if (Math.max(Math.abs(dx), Math.abs(dz)) !== r) continue;
          const nx = (x | 0) + dx + 0.5, nz = (z | 0) + dz + 0.5;
          if (nx < 1 || nz < 1 || nx >= N - 1 || nz >= N - 1) continue;
          if (this._safeTile(nx, nz)) return [nx, nz];
        }
      }
    }
    return null;
  }

  // Camps and outposts muster a fresh squad on their own timer — this is the
  // faucet that replaced the dawn refill.
  _updateCamps(dt) {
    // Four home camps have individual 21-second clocks. Resolve them on
    // the same tick as the banners so upgrading one cannot shift a wave
    // by a pooled half-second or add a frame to every half-second tick.
    const step = this.conquest ? dt : 0.5;
    if (!this.conquest) {
      this._campT -= dt;
      if (this._campT > 0) return;
      this._campT = step;
    }
    const training = this.siegeDoctrine?.choices[0] === 'muster' ? step * 1.25 : step;
    for (const plot of this.plots) {
      if (plot.expansionSite != null && this.plotLocked(plot)) continue;
      if (plot.tier === 0 || plot.ruined) continue;
      const def = this.tierDef(plot, plot.tier);
      if (!def?.every || !plotMusterRoster(PLOT_KINDS[plot.kind], def).length) continue;
      const standing = this.buildings.some((b) => b.plotId === plot.id && b.alive);
      if (!standing) continue;
      const every = this._campEvery(def.every);
      plot.musterT = (plot.musterT != null ? plot.musterT : every) - training;
      if (plot.musterT <= (this.conquest ? 1e-8 : 0)) {
        plot.musterT = every;
        this._muster(plot, def);
      }
    }
  }

  // Paid support infrastructure removes repair laps. It restores structures
  // for free after construction, but never chooses or buys upgrades for the
  // player. That keeps gold decisions intentional and co-op deterministic.
  _updateSupport(dt) {
    this._supportT -= dt;
    if (this._supportT > 1e-9) return;
    const step = 0.5;
    this._supportT = step;
    for (const source of this.buildings) {
      if (!source.alive || !source.def.repairRate || !source.def.repairRadius) continue;
      const r2 = source.def.repairRadius * source.def.repairRadius;
      const damaged = this.buildings.filter((b) => b.alive && seatAllied(this,b.ownerSeat,source.ownerSeat) && b !== source && b.hp < b.maxHp - 0.5
        && dist2(source.cx, source.cz, b.cx, b.cz) <= r2);
      if (!damaged.length) continue;
      const amount = source.def.repairRate * step / damaged.length;
      for (const b of damaged) b.hp = Math.min(b.maxHp, b.hp + amount);
      this.emit({ type: 'repair', x: source.cx, z: source.cz, auto: true });
    }
  }

  _muster(plot, def) {
    const roster = plotMusterRoster(PLOT_KINDS[plot.kind], def);
    // Conquest camps face each other. The first wave is constructed before
    // setupConquest installs the live capture state.
    const direction = this.level.conquest && plot.ownerSeat >= 2 ? -1 : 1;
    let total = 0;
    for (const { key, count, upgrade } of roster) {
      const squadId = `${plot.id}:${plot.musterSeq || 0}`;
      plot.musterSeq = (plot.musterSeq || 0) + 1;
      for (let i = 0; i < count; i++) {
        const a = (i / Math.max(1, count)) * Math.PI * 2;
        let sx = plot.cx + Math.cos(a) * 1.6 * direction, sz = plot.cz + 1.4 + Math.sin(a) * 0.8;
        // Terrain-hugging districts put some doorsteps on a cliff lip.
        if (!this._safeTile(sx, sz)) [sx, sz] = this._reseat(sx, sz) || [sx, sz];
        const u = this._spawnUnit(key, sx, sz, plot.id, plot.ownerSeat, upgrade);
        u.squadId = squadId;
        u.squadIndex = i;
        u.squadSize = count;
      }
      total += count;
    }
    if (this.stanceFor(plot.ownerSeat) === 'defend') this._anchorDefense(plot.ownerSeat);
    if (def.sortie && this.stanceFor(plot.ownerSeat) === 'attack') this._launchSortie(plot);
    this.emit({ type: 'muster', x: plot.cx, z: plot.cz, n: total, kind: plot.kind });
  }

  // Strike sorties use a scouted target near the current advance. Choosing a
  // point at launch lets enemy anti-air intercept the aircraft on approach.
  _launchSortie(plot) {
    if (this.units.some(unit => !unit.dead && unit.camp === plot.id && unit.sortiePhase)) return;
    const fronts = this.units.filter(unit => !unit.dead && !unit.def.air && !unit.hero
      && (!this.commanderBases || unit.ownerSeat === plot.ownerSeat)
      && unit.def.range > 0 && unit.targetGi >= 0 && dist2(unit.x, unit.z, plot.cx, plot.cz) > 14 ** 2);
    if (!fronts.length) return;

    const frontBuckets = combatBuckets(fronts);
    const vision = fogVisionSources(this);
    const scouted = ({ x, z }) => {
      if (!visibleInFog(vision, x, z)) return false;
      for (const unit of nearbyBuckets(frontBuckets, fronts, x, z, 18)) {
        if (dist2(unit.x, unit.z, x, z) <= 18 ** 2) return true;
      }
      return false;
    };
    const contacts = this.zombies.filter(enemy => !enemy.dead && !enemy.def.air && scouted(enemy));
    let target = null;
    let score = 2;
    // A full target footprint is already worth a sortie. Bounding the search
    // keeps dense late-game swarms from making a muster frame expensive.
    const fullCluster = 12;
    const buckets = combatBuckets(contacts);
    for (const enemy of contacts) {
      let clustered = 0;
      for (const other of nearbyBuckets(buckets, contacts, enemy.x, enemy.z, 4.2)) {
        if (dist2(enemy.x, enemy.z, other.x, other.z) <= 4.2 ** 2) clustered++;
        if (clustered === fullCluster) break;
      }
      if (clustered > score) { target = enemy; score = clustered; }
      if (score === fullCluster) break;
    }
    if (!target) target = this.nests.find(nest => nest.alive && scouted(nest));
    if (!target) return;

    const dx = target.x - plot.cx, dz = target.z - plot.cz;
    const distance = Math.hypot(dx, dz);
    if (distance <= 0.1) return;
    const plane = this._spawnUnit('strike_plane', plot.cx, plot.cz, plot.id, plot.ownerSeat);
    const limit = this.map.size - 0.5;
    plane.sortiePhase = 'approach';
    plane.sortieTarget = [target.x, target.z];
    plane.sortieExit = [target.x + dx / distance * 14, target.z + dz / distance * 14]
      .map(value => Math.max(0.5, Math.min(limit, value)));
    plane.facing = Math.atan2(dx, dz);
    plane.moving = true;
    this.msg('Strike plane inbound on the scouted front.', 'info');
  }

  _updateSortie(plane, dt) {
    const [x, z] = plane.sortiePhase === 'approach' ? plane.sortieTarget : plane.sortieExit;
    const dx = x - plane.x, dz = z - plane.z;
    const distance = Math.hypot(dx, dz);
    if (distance > plane.def.speed * dt) {
      plane.moving = this._moveActor(plane, dx / distance, dz / distance, plane.def.speed, dt);
      plane.facing = Math.atan2(dx, dz);
      return;
    }
    plane.x = x;
    plane.z = z;
    if (plane.sortiePhase === 'egress') {
      plane.dead = true;
      this.emit({ type: 'sortie-exit', fromId: plane.id, x, z });
      return;
    }
    plane.sortiePhase = 'egress';
    const radius2 = plane.def.splash ** 2;
    for (const enemy of nearbyBuckets(this._zombieBuckets, this.zombies, x, z, plane.def.splash)) {
      if (enemy.dead || enemy.def.air) continue;
      const distance2 = dist2(enemy.x, enemy.z, x, z);
      if (distance2 <= radius2) this.damageZombie(enemy, plane.def.dmg * (1 - 0.55 * distance2 / radius2), x, z);
    }
    for (const nest of this.nests) {
      if (nest.alive && dist2(nest.x, nest.z, x, z) <= radius2) this._damageNest(nest, plane.def.dmg);
    }
    const headingX = Math.sin(plane.facing), headingZ = Math.cos(plane.facing);
    this.emit({
      type: 'shot', kind: plane.key, fromId: plane.id,
      fx: x - headingX * 1.75, fz: z - headingZ * 1.75, tx: x, tz: z, fy: plane.def.muzzleHeight,
    });
    this.wakeZombies(x, z, plane.def.noise);
  }

  // Cycle a tower's targeting doctrine. Free, instant, and the cheapest real
  // decision on the board — and it works from anywhere: the tower picked in
  // the building panel if any, else the one nearest the hero, however far.
  cycleTowerPriority(p = 0, id = null) {
    const h = this.heroes[p];
    if (!h || h.dead) return;
    const towers = this.buildings.filter((b) => this._ownsPlot(p,b) && b.alive && b.kind === 'tower' && b.def.dmg);
    let best = id != null ? towers.find((b) => b.plotId === id) : null;
    if (!best) {
      let bd = Infinity;
      for (const b of towers) {
        const d = dist2(h.x, h.z, b.cx, b.cz);
        if (d < bd) { bd = d; best = b; }
      }
    }
    if (!best) { this.emit({ type: 'deny' }); return; }
    best.priority = ((best.priority || 0) + 1) % TOWER_PRIORITY.length;
    const mode = TOWER_PRIORITY[best.priority];
    this.emit({ type: 'towerpriority', x: best.cx, z: best.cz });
    this.msg(`${mode.icon} ${best.def.name} now targets: ${mode.name} — ${mode.desc}`, 'info');
  }

  _destroyBuilding(b, byZombie) {
    const lostHome = byZombie && this.castleCapture && (b.kind === 'hq' || b.expansionHall)
      && this.hqFor(b.ownerSeat) === b;
    b.alive = false;
    b.hp = 0;
    for (let dz = 0; dz < b.size; dz++) for (let dx = 0; dx < b.size; dx++) {
      const i = (b.z + dz) * this.map.size + (b.x + dx);
      if (this.occ[i] === b.id) { this.occ[i] = 0; this._occStamp = (this._occStamp || 0) + 1; }
    }
    this.gateIds.delete(b.id);
    this.buildings = this.buildings.filter((o) => o !== b);
    if (b.kind === 'workshop' || b.kind === 'hq') refreshBuilderWorkforce(this,b.ownerSeat ?? 0);
    if (b.kind === 'hero_forge') for (const h of this.heroes) this._refreshHeroDerived(h);
    this.flowDirty = true;
    if (byZombie && b.expansionHall){
      this.stats.lost++;loseExpansion(this,b.expansionSite);
      if(this.hq===b)this.hq=this.buildings.find(k=>k.kind==='hq'||k.expansionHall)||null;
      if (this.stanceFor(b.ownerSeat) === 'defend') this._anchorDefense(b.ownerSeat);
      this._maybeLastCenterLost(b.ownerSeat, lostHome);return;
    }
    // A kit wall tile or door down: the swarm pours in, the stretch's troops
    // fall back to the next line.
    const breach = byZombie && b.kind === 'wall' ? noteBreach(this, b) : null;
    // The presentation's cue: shake, dust, a beat of slow-mo (render-only).
    if (breach) this.emit({ type: 'breach', x: b.cx, z: b.cz, gate: this.gateIds.has(b.id) || !!this.plots.find((q) => q.id === b.plotId)?.gate, into: breach.into });
    if (breach && this.stanceFor(b.ownerSeat ?? 0) === 'defend') this._anchorDefense(b.ownerSeat ?? 0);
    if (byZombie) {
      // A line can lose several cells in one combat tick. Keep its remaining
      // defenders posted until the entire section falls.
      const sectionLost = b.kind === 'wall'
        && !this.buildings.some(building => building.plotId === b.plotId)
        && this.plots.some(plot => plot.id === b.plotId && plot.role !== 'outer');
      if ((b.kind === 'outpost' || sectionLost) && this.stanceFor(b.ownerSeat) === 'defend') {
        this._anchorDefense(b.ownerSeat);
      }
      this.stats.lost++;
      this.stats.lostByKind[b.kind] = (this.stats.lostByKind[b.kind] || 0) + 1;
      this.emit({ type: 'bdestroyed', x: b.cx, z: b.cz });
      if (b.kind === 'hq' && this.commanderBases) {
        if(this.castleCapture){
          const owner=b.ownerSeat,base=this.commanderBases[owner],site=base.site;
          base.site=-1;
          const e=this.expansionAt(site)||{site};if(!this.expansionAt(site))this.castleExpansions.push(e);
          Object.assign(e,{ownerSeat:null,lastOwner:owner,state:'ruined',activeAt:null});
          for(const rem of [...this.buildings])if(rem.ownerSeat===owner && rem.expansionSite==null && rem.kind!=='outpost')this._destroyBuilding(rem,false);
          this.plots=this.plots.filter(q=>!(q.ownerSeat===owner&&q.expansionSite==null&&q.kind!=='outpost'));
          this.emit({type:'expansionLost',site,player:owner,ownerSeat:owner});
        }
        if(this.hq===b)this.hq=this.buildings.find(k=>k.kind==='hq'||k.expansionHall)||null;
        this._maybeLastCenterLost(b.ownerSeat, lostHome);return;
      }
      if (b.kind === 'hq') { this.defeatCause = 'keep_destroyed'; this._gameOver(false); return; }
      const plot = this.plots.find((p) => p.id === b.plotId);
      if (plot) plot.ruined = true;
      if (this.conquest && b.kind === 'tower') {
        this.msg(`${b.ownerSeat < 2 ? 'West' : 'East'} tower destroyed.`, 'warn');
        return;
      }
      // Nothing rebuilds itself any more — a ruin is a bill.
      const open = breach?.into > 0 ? wingGates(this, breach.into).filter((q) => q.gateOpen) : [];
      this.msg(open.length
        ? `🧱 The wall is breached! Shut the ${open.map((q) => q.name || 'Ward Gate').join(' and ')} to seal that wing.`
        : b.kind === 'wall'
        ? '🧱 The wall is breached! Select the gate and rebuild it.'
        : `${PLOT_KINDS[b.kind].icon} ${b.def.name} destroyed! Select the ruin and rebuild it at half price.`, 'bad', b.ownerSeat);
    }
  }

  _maybeLastCenterLost(p, lostHome = false){
    const home = this.hqFor(p);
    if (home) {
      if (lostHome && home.expansionHall) {
        // Do not leave the crew working at a deleted plot, or make a
        // surviving outpost wait for a cross-map walk to start building.
        const crew = this.commanderBases[p].crew;
        if (crew) {
          const remaining = new Set(this.plots.filter(q => q.ownerSeat === p).map(q => q.id));
          crew.approved = (crew.approved || []).filter(id => remaining.has(id));
          if (crew.manualQueue) crew.manualQueue = crew.manualQueue.filter(id => remaining.has(id));
          if (!remaining.has(crew.job?.id)) {
            [crew.x, crew.z] = this._commanderRevive(this.heroes[p]);
            Object.assign(crew, { job: null, route: [], paid: 0, replan: 0, frontier: null });
          }
        }
        if (this.stanceFor(p) === 'defend') this._anchorDefense(p, true);
      }
      return;
    }
    if (this.level.conquest) {
      (this._fallenKeeps ??= []).push(p, p + 1);
      return;
    }
    if(this.castleRelations){(this._fallenKeeps??=[]).push(p);return;}
    if(this.commanderBases.some((b,i)=>this.hqFor(i)||(!b.crew && !this.heroes[i]?.fallen)))return;
    this.defeatCause='keep_destroyed';this._gameOver(false);
  }

  // ---------- the siege clock ----------

  _updateSiege(dt) {
    if (this.level.conquest) { advanceConquest(this, dt); return; }
    if (this.level.laneTest) { advanceLaneTest(this, dt); return; }
    if (this.level.terrainStudy) { this._updateIncome(dt); this._updateScouting(); return; }
    if (this.phase !== 'live' || this.over) return;

    // Preparation pauses reinforcements and escalation, not construction or
    // contested ground. Only time beyond the countdown advances enemy timers.
    const preparing = Math.min(dt, this.ironRain?.prep || 0);
    if (this.ironRain) this.ironRain.prep = Math.max(0, this.ironRain.prep - dt);
    const pressureDt = dt - preparing;

    // Threat: the clock the player can blame themselves for.
    const before = this.threatLevel;
    // Nest count is capped for the clock: a five-hive map should mean MORE
    // sieges, not a faster clock on top of more sieges. Razing below three
    // still visibly slows it, which is the reward for pushing.
    if (pressureDt > 0 && !this.firstSiegeRelief()) this.threat = Math.min(THREAT.max, this.threat
      + (THREAT.perSecond + THREAT.perNest * Math.min(3, this.liveNests())) * pressureDt * (this.level.castleFlagship ? .31 : 1) * threatClockMult(this.diff.mult));
    this.threatLevel = Math.max(1, Math.floor(this.threat) + 1);
    // Solo Trials have authored room waves, rear pursuit and a champion.
    // Do not stack the six campaign hive streams on top of those encounters.
    if (!this.soloTrial && this.threatLevel > before) this._surge();

    this._updateIncome(dt);
    this._updateScouting();
    if(this.level.castleFlagship)tickCastleQuests(this,dt);
    if (this.mode === 'survival') this._updateKitWaves();
    if (!this.soloTrial && pressureDt > 0) this._updateHives(pressureDt);
    if (pressureDt > 0 && this.castleBotsV2) tickCastleInvasion(this);
    this._updateNodeBlight(dt);
    this._updateNodes(dt);
    if (this.mode === 'labyrinth') this._updateLabyrinthEncounters(dt);
    if (this.mode === 'labyrinth' && !this.finalStand) this._updatePursuit(dt);

    // Campaign: raze every hive and the survivors call one last counterattack.
    if (this.mode === 'survival' && !this.liveNests()) this._updateSurvivalFront();
    if (this.mode !== 'survival' && !this.castleRelations && this.mode !== 'daily' && !this.finalStand && this.nests.length && !this.liveNests()) {
      this.finalStand = true;
      if(this.level.castleFlagship){
        this.ironRain.commanderReleased=true;
        this._spawnBoss(this.ironRain.lastStronghold ?? 0);
      } else if (this.ironRain) {
        this.msg('All enemy bases destroyed. Defeat their remaining commander to secure the field.', 'info');
      } else if (this.mode === 'labyrinth') {
        // No Keep to hold. The champion rises from the deepest razed chamber
        // with its last brood — kill it and the trial is cleared.
        const last = this._deepestChamber();
        this.msg('👑 Every chamber lies silent — and the labyrinth\'s champion rises from the deepest one. Kill it and walk out.', 'bad');
        this._spawnBoss(last ? last.id : null);
        if (last && last.id != null) {
          const w = hiveSquad(this.threat, this.diff.mult * this.level.mult * this.economy.pressure);
          this._spawnHorde(Math.round(18 * this.diff.mult * this.level.mult), [last.id], w.types);
        }
      } else {
        const count = bossWaveCount(this.level, this.diff.mult);
        const name = this.level.boss?.name || 'The champion';
        this.msg(`👑 BOSS WAVE — ${name} leads ${count} of the dead against the Keep.`, 'bad');
        this._spawnBoss(null);
        this._edgeAssault(count);
      }
    }
    if (!this.level.castleFlagship && this.ironRain && this.finalStand && !this.boss) this._gameOver(true);
  }

  _updateLabyrinthEncounters(dt) {
    const layout = this.map.labyrinthLayout;
    if (!layout) return;
    for (const def of layout.encounters || []) {
      const state = this.labyrinthEncounters.find((e) => e.key === def.key);
      const room = layout.rooms[def.room];
      const nest = this.nests[def.nest];
      if (!state || !room || !nest || state.status === 'sealed' || state.status === 'cleared') continue;
      if (def.choice && this.labyrinthChoices[def.choice] && this.labyrinthChoices[def.choice] !== def.key) {
        state.status = 'sealed';
        nest.offMap = true; nest.alive = false; nest.hp = 0;
        continue;
      }
      const entered = this.heroes.some((h) => !h.dead && dist2(h.x, h.z, room.x, room.z) < 100);
      if (state.status === 'waiting' && entered) {
        if (def.choice && !this.labyrinthChoices[def.choice]) {
          this.labyrinthChoices[def.choice] = def.key;
          for (const other of layout.encounters) {
            if (other.choice !== def.choice || other.key === def.key) continue;
            const otherState = this.labyrinthEncounters.find((e) => e.key === other.key);
            const otherNest = this.nests[other.nest];
            if (otherState) otherState.status = 'sealed';
            if (otherNest) { otherNest.offMap = true; otherNest.alive = false; otherNest.hp = 0; }
            this._setLabyrinthDoors(other, true);
          }
          this.msg(`🚪 ${room.label} chosen. The other route seals behind stone.`, 'info');
        }
        state.status = 'active';
        this._setLabyrinthDoors(def, true);
        state.waveT = 0;
        this.emit({ type: 'roomstart', key: def.key, x: room.x, z: room.z });
        this.msg(`⚔️ ${room.label} — ${this._labyrinthObjective(def.kind)}`, 'bad');
      }
      if (state.status !== 'active') continue;
      if (!nest.alive) {
        state.status = 'cleared';
        this._setLabyrinthDoors(def, false);
        this.emit({ type: 'roomclear', key: def.key, x: room.x, z: room.z });
        this.msg(`✨ ${room.label} is clear. Choose your blessing, then move.`, 'info');
        continue;
      }
      state.waveT -= dt;
      if (state.wave < def.waves && state.waveT <= 0) {
        state.wave++;
        state.waveT = def.kind === 'holdout' ? 9 : 13;
        this._spawnLabyrinthRoomWave(room, def.kind, state.wave);
      }
    }
  }

  _setLabyrinthDoors(def, closed) {
    const rooms = this.map.labyrinthLayout?.rooms;
    const room = rooms?.[def.room];
    if (!room) return;
    for (const fromIndex of def.from || []) {
      const from = rooms[fromIndex];
      if (!from) continue;
      const dx = from.x - room.x, dz = from.z - room.z;
      const d = Math.hypot(dx, dz) || 1;
      const ux = dx / d, uz = dz / d, px = -uz, pz = ux;
      const cx = room.x + ux * 9, cz = room.z + uz * 9;
      for (let i = -4; i <= 4; i++) {
        const x = Math.round(cx + px * i), z = Math.round(cz + pz * i);
        if (!this.map.inBounds(x, z) || !this.map.isWalkable(x, z)) continue;
        const at = z * this.map.size + x;
        if (closed && this.occ[at] === 0) this.occ[at] = LABYRINTH_DOOR_ID;
        else if (!closed && this.occ[at] === LABYRINTH_DOOR_ID) this.occ[at] = 0;
        this._occStamp = (this._occStamp || 0) + 1;
      }
    }
    this.flowDirty = true;
  }

  _restoreLabyrinthDoors() {
    if (this.mode !== 'labyrinth') return;
    for (const def of this.map.labyrinthLayout?.encounters || []) {
      const state = this.labyrinthEncounters.find((e) => e.key === def.key);
      if (state?.status === 'sealed') {
        const nest = this.nests[def.nest];
        if (nest) nest.offMap = true;
      }
      if (state?.status === 'active' || state?.status === 'sealed') this._setLabyrinthDoors(def, true);
    }
  }

  _labyrinthObjective(kind) {
    return ({
      bridge: 'hold the bridge and break the brood heart.',
      seals: 'survive the rotunda ambush and shatter its heart.',
      ambush: 'crypts are opening on every side.',
      causeway: 'stay on the causeways; the cells are flooding.',
      crypts: 'side crypts open behind the team. Keep the corridor clear.',
      holdout: 'survive four waves while Crown Gate unlocks.',
    })[kind] || 'clear the chamber.';
  }

  _spawnLabyrinthRoomWave(room, kind, wave) {
    const base = kind === 'holdout' ? 5 + wave * 2 : 4 + wave * 2;
    const count = Math.round(base * this.diff.mult * Math.min(1.35, this.level.mult));
    const types = kind === 'bridge' ? ['walker', 'runner']
      : kind === 'causeway' ? ['runner', 'spitter']
        : kind === 'crypts' ? ['walker', 'brute']
          : kind === 'holdout' ? ['walker', 'runner', 'brute']
            : ['walker', 'runner', 'spitter'];
    let spawned = 0, guard = 0;
    while (spawned < count && guard++ < count * 20) {
      const a = this.rng() * Math.PI * 2, r = 5 + this.rng() * 4;
      const x = room.x + Math.cos(a) * r, z = room.z + Math.sin(a) * r;
      if (!this.map.isWalkable(x | 0, z | 0)) continue;
      if (this._spawnZombie(types[(this.rng() * types.length) | 0], x, z, true, true)) spawned++;
    }
    this.emit({ type: 'roomwave', x: room.x, z: room.z, wave });
  }

  // The rear horde always enters through the authored starting sanctuary.
  // It escalates from scouts to a sustained flood, but never spawns ahead of
  // the party or replaces the final-boss objective.
  _updatePursuit(dt) {
    const roomFight = this.labyrinthEncounters.some((e) => e.status === 'active');
    const choosing = this.blessingOffers.some((o) => o && o.length);
    if (roomFight || choosing) return;
    this.pursuitTime += dt;
    const stage = this.pursuitTime < 120 ? 0 : this.pursuitTime < 240 ? 1
      : this.pursuitTime < 360 ? 2 : 3;
    if (stage !== this.pursuitStage) {
      this.pursuitStage = stage;
      this.emit({ type: 'pursuit', stage });
      this.msg(stage === 1 ? '⚠️ Something is following from the Last Lantern.'
        : stage === 2 ? '☠️ The dead are pouring into the passages behind you.'
          : '🚨 THE FLOOD HAS BEGUN. Reach the Sunless Throne.', 'bad');
    }
    this.pursuitSpawnT -= dt;
    if (stage === 0 || this.pursuitSpawnT > 0) return;
    const start = this.map.labyrinthLayout?.start || this._labyrinthStart();
    const living = this.heroes.filter((h) => !h.dead);
    if (living.some((h) => dist2(h.x, h.z, start.x, start.z) < 196)) {
      this.pursuitSpawnT = 4;
      return;
    }
    const sizes = [0, 4, 8, 14];
    const intervals = [120, 20, 11, 5];
    const types = stage === 1 ? ['walker'] : stage === 2
      ? ['walker', 'walker', 'runner'] : ['walker', 'runner', 'brute'];
    let spawned = 0, guard = 0;
    const target = Math.round(sizes[stage] * this.diff.mult);
    while (spawned < target && guard++ < target * 20) {
      const a = this.rng() * Math.PI * 2, r = 1 + this.rng() * 5;
      const x = start.x + Math.cos(a) * r, z = start.z + Math.sin(a) * r;
      if (!this.map.isWalkable(x | 0, z | 0)) continue;
      const type = types[(this.rng() * types.length) | 0];
      if (this._spawnZombie(type, x, z, true, true)) spawned++;
    }
    this.pursuitSpawnT = intervals[stage];
    this.flowDirty = true;
  }

  // The chamber farthest from the current checkpoint — the bottom of the run.
  _deepestChamber() {
    const throne = this.map.labyrinthLayout?.boss;
    if (throne) return { id: null, x: throne.x + 0.5, z: throne.z + 0.5 };
    const from = this.checkpoint || { x: this.map.size / 2, z: this.map.size / 2 };
    let best = null, bd = -1;
    for (const n of this.nests) {
      if (n.offMap) continue;
      const d = dist2(n.x, n.z, from.x, from.z);
      if (d > bd) { bd = d; best = n; }
    }
    return best;
  }

  // Later maps meet the next horde role a little sooner. Squad SIZE still
  // follows the real Threat clock — only the mix moves — so a five-hive
  // world does not also invent extra bodies just for being later.
  _mixThreat() {
    if (this.mode === 'labyrinth') return this.threat;
    const mult = Number.isFinite(this.level?.mult) ? this.level.mult : 1;
    return this.threat + Math.max(0, (mult - 0.92) * 1.7);
  }

  _surge() {
    if (!this.liveNests() || this.firstSiegeRelief()) return;
    this.msg(`☠️ THREAT ${this.threatLevel}. Every hive musters at once — they are coming from all sides.`, 'bad');
    for (const n of this.nests) {
      if (!n.alive) continue;
      this._hiveMuster(n, SURGE_MULT);
      this.emit({ type: 'ping', x: n.x, z: n.z });
    }
    this.emit({ type: 'surge', level: this.threatLevel });
    // Survival: a boss walks every fifth Threat level, forever.
    if (this.mode === 'survival' && this.threatLevel % 5 === 0 && !this.boss) this._spawnBoss(null);
  }

  // Income is credited automatically now. Physical coins fall from combat and
  // conquest only — no more laps around your own town at dawn.
  _updateIncome(dt) {
    // Learning time is free, not an unlimited resource farm. Both income and
    // enemy pressure begin with the first opening purchase.
    if(this.firstSiege?.stage==='opening'){this.incomeRate=0;return;}
    if(this.commanderBases){
      this.incomeT-=dt;const payout=this.incomeT<=0;if(payout)this.incomeT=SIEGE.incomeTick;
      this.commanderBases.forEach((base,p)=>{
        const sum=this.buildings.reduce((v,b)=>v+(b.alive&&b.ownerSeat===p&&(b.expansionSite==null||this.time>=this.expansionAt(b.expansionSite).activeAt)?(b.def.income||0):0),0);
        let nodeRate=0;for(const building of this.buildings)if(building.ownerSeat===p && building.kind==='outpost' && building.alive){
          const n=this.nodes[building.plotId-OUTPOST_PLOT_BASE];if(n?.owner==='player' && !n.offMap)nodeRate+=SIEGE.nodeIncome*(n.def.income||1);
        }
        base.incomeRate=(sum*this.economy.income*(1+this.relicMods.income)+nodeRate)/SIEGE.incomePeriod;
        base.incomeAcc+=base.incomeRate*dt;
        const pay=payout?Math.floor(base.incomeAcc):0;if(pay){base.incomeAcc-=pay;this._creditSeat(p,pay);this.stats.coins+=pay;}
      });this.incomeRate=this.commanderBases[0].incomeRate;return;
    }
    let rate = 0;
    for (const b of this.buildings) {
      if (!b.alive || !b.def.income || (b.expansionSite != null && this.time < this.expansionAt(b.expansionSite)?.activeAt)) continue;
      rate += b.def.income;
    }
    rate *= this.economy.income * (1 + this.relicMods.income);
    for (const n of this.nodes) {
      const supplied = !this.ironRain || this.buildings.some(b => b.alive && b.kind === 'outpost' && b.plotId === OUTPOST_PLOT_BASE + n.id);
      if (!n.offMap && n.owner === 'player' && supplied) rate += SIEGE.nodeIncome * (n.def.income || 1);
    }
    rate /= SIEGE.incomePeriod;
    this.incomeRate = rate;
    this._incomeAcc += rate * dt;
    this.incomeT -= dt;
    if (this.incomeT > 0) return;
    this.incomeT = SIEGE.incomeTick;
    const pay = Math.floor(this._incomeAcc);
    if (pay <= 0) return;
    this._incomeAcc -= pay;
    this.gold += pay;
    this.stats.coins += pay;
    if (this.hq) this.emit({ type: 'income', x: this.hq.cx, z: this.hq.cz, v: pay });
  }

  // The ground around a living hive is poison. You cannot simply park an army
  // on a nest and grind it down for free.
  _updateNodeBlight(dt) {
    const r2 = NEST_BLIGHT_R * NEST_BLIGHT_R;
    const dps = NEST_BLIGHT_DPS;
    for (const n of this.nests) {
      if (!n.alive) continue;
      for (const u of this.units) {
        if (u.dead || u.def.air) continue;
        if (dist2(u.x, u.z, n.x, n.z) > r2) continue;
        this._damageUnit(u, dps * dt * (u.hero ? 0.45 : 1));
      }
    }
  }

  _updateHives(dt) {
    // The first decision is safe. The countdown starts only after the player
    // commits to Economy, Defense, or Army; no unseen wave can invalidate it.
    if (this.firstSiege?.stage === 'opening') return;
    // If the warned hive was razed before launch, choose a surviving source.
    // If none remain, release the normal final counterattack, not a fake reward.
    if (this.firstSiege?.stage === 'warning' && !this.nests[this.firstSiege.nestId]?.alive) {
      const next = this.nests.find(n => n.alive && !n.offMap);
      if (next) this.firstSiege.nestId = next.id;
      else this.firstSiege.stage = 'complete';
    }
    for (const n of this.nests) {
      if (this.firstSiege?.stage === 'defend' && this.firstSiegeRelief()) break;
      if (this.firstSiege?.stage === 'warning' && this.firstSiegeRelief() && n.id !== this.firstSiege.nestId) continue;
      if (!n.alive) continue;
      n.musterT -= dt;
      if (n.musterT <= 0) {
        // Cinder's four hives overlap from both sides. Give the fort a
        // recovery window between repeat pushes without delaying the opener.
        const recovery = this.ironRain && this.levelId === 3 ? CINDER_MUSTER_RECOVERY : 0;
        const launchAge = this.time - (this.foundedAt || 0) + n.musterT;
        const roster = hiveRoster(this.levelId, this.mode, n.id, launchAge, n.specialistReadyAt);
        n.musterT = this.level.castleFlagship
          ? 120 + n.id * 6 - Math.min(62, this.threat * 3)
          : hiveInterval(this.threat) + recovery;
        if (this.dailyMods?.has('eager_nests')) n.musterT *= 0.8;
        const first = this.firstSiege?.stage === 'warning' && n.id === this.firstSiege.nestId;
        if (!first && roster) n.specialistReadyAt = Math.round((launchAge + roster.every) * 1000) / 1000;
        this._hiveMuster(n, 1, first, roster);
      }
    }
    if (this.firstSiege?.stage === 'defend') {
      this.firstSiege.waveIds = this.firstSiege.waveIds.filter((id) => this.zombies.some((z) => z.id === id && !z.dead));
      if (!this.firstSiege.waveIds.length) {
        this._partyReward(this.firstSiege.reward);
        this.stats.coins += this.firstSiege.reward;
        this.firstSiege.stage = 'complete';
        // A short earned recovery before the full continuous siege resumes.
        for (const nest of this.nests) if (nest.alive) nest.musterT = Math.max(nest.musterT, 20);
        this.msg(`🏆 FIRST SIEGE BROKEN · +${this.firstSiege.reward} gold. The full city plan is revealed — build your war.`, 'good');
        this.emit({ type: 'firstsiege', x: this.hq?.cx || 0, z: this.hq?.cz || 0, reward: this.firstSiege.reward });
      }
    }
  }

  // Kit survival runs on shared waves: one number and type per window, so all
  // hives mustering inside it march as the same wave.
  _updateKitWaves() {
    if (this.phase !== 'live' || this.over || !gameKit(this)) return;
    const idx = waveIndexAt(this);
    if (idx <= (this.waveNo | 0)) return;
    this.waveNo = idx;
    const type = waveTypeAt(this, idx);
    this.emit({ type: 'wave', number: idx, kind: type.key || null, x: this.hq?.cx || 0, z: this.hq?.cz || 0 });
    if (idx % 5 === 0 && !this.boss) this._spawnBoss(null);
  }

  _hiveMuster(nest, mult, firstSiege = false, roster = null) {
    if (!nest.alive || nest.offMap) return;
    const coopMult = 1 + 0.4 * (this.heroKeys.length - 1);
    const share = 3 / Math.max(3, this.nests.length);
    // A wall-kit survival map names its waves: each muster is the next type.
    const typed = this.mode === 'survival' && gameKit(this) && !firstSiege && this.waveNo > 0 ? waveTypeAt(this, this.waveNo) : null;
    const w = hiveSquad(this.threat, hordeCountMult(this.diff.mult) * this.level.mult * this.economy.pressure * coopMult * mult * share * (typed?.size || 1), this._mixThreat());
    if (typed?.mix) { w.types = typed.mix; roster = null; }
    // A surge comes from every side at once, not out of this hive.
    if (typed?.surround) {
      // A surge is a flood, not a squad: the kit sets how many come.
      const S = swarmRules(this);
      // The wave's flood is one budget shared by every nest's musters; it
      // swells as the waves go on.
      let flood = 0;
      if (S?.surgeBugs) {
        if (this._flood?.wave !== this.waveNo) this._flood = { wave: this.waveNo, left: Math.round(S.surgeBugs * Math.min(1.3, 0.7 + 0.05 * this.waveNo) * hordeCountMult(this.diff.mult) * coopMult) };
        flood = Math.min(this._flood.left, Math.ceil(S.surgeBugs / Math.max(1, this.nests.length) * mult));
      }
      const n = this._spawnSurround(S?.surgeBugs ? flood : w.size, w.types);
      if (this._flood) this._flood.left = Math.max(0, this._flood.left - flood); // a blocked spawn point is forfeit
      if (n) this.emit({ type: 'hivemuster', x: nest.x, z: nest.z, n, surge: true });
      return;
    }
    // Ground the hive holds is where part of its muster ACTUALLY appears. This
    // moves pressure closer to you without adding any more of it — so taking a
    // hive-held node is worth doing for position, not just for income.
    const staging = this.ironRain ? [] : this.nodes.filter((n) => !n.offMap && n.owner === 'hive');
    let fromNest = w.size;
    let spawned = 0;
    let specialist = null;
    if (staging.length && !firstSiege) {
      const forward = Math.floor(w.size * 0.4);
      fromNest -= forward;
      for (let i = 0; i < forward; i++) {
        const node = staging[(this.rng() * staging.length) | 0];
        const a = this.rng() * Math.PI * 2, r = 1 + this.rng() * 4;
        const x = node.x + Math.cos(a) * r, z = node.z + Math.sin(a) * r;
        if (!this.map.isWalkable(x | 0, z | 0)) continue;
        const zombie = this._spawnZombie(this._pickHiveType(w.types), x, z, true, true);
        if (zombie) spawned++;
      }
    }
    const before = new Set(this.zombies.map((z) => z.id));
    if (firstSiege) {
      // A readable mixed encounter: a screen, ranged pressure and one committed
      // heavy attack. Normal hive mixes hide these roles until much later.
      const scale = hordeCountMult(this.diff.mult) * coopMult;
      spawned += this._spawnHorde(Math.max(6, Math.round(12 * scale)), [nest.id], { walker: 1 });
      spawned += this._spawnHorde(Math.max(1, Math.round(2 * scale)), [nest.id], { spitter: 1 });
      spawned += this._spawnHorde(Math.max(1, Math.round(coopMult)), [nest.id], { brute: 1 });
    } else if (roster) {
      const reinforcement = this._spawnHorde(1, [nest.id], { [roster.specialist]: 1 });
      if (reinforcement) specialist = roster.specialist;
      spawned += reinforcement;
      const support = roster.support.slice(0, fromNest - 1);
      for (const type of support) spawned += this._spawnHorde(1, [nest.id], { [type]: 1 });
      spawned += this._spawnHorde(Math.max(0, fromNest - 1 - support.length), [nest.id], w.types);
    } else spawned += this._spawnHorde(Math.max(0, fromNest), [nest.id], w.types);
    // A Brutal front sends a heavy escort with each column until razed.
    if (this.ironRain?.longSiege && this.diffKey === 'brutal') {
      spawned += this._spawnHorde(1, [nest.id], { brute: 1 });
    }
    if (firstSiege) {
      for (const zombie of this.zombies) if (!before.has(zombie.id)) this.firstSiege.waveIds.push(zombie.id);
      this.firstSiege.stage = 'defend';
      this.msg(`⚔️ FIRST SIEGE · ${this.firstSiege.waveIds.length} enemies marching on the city. Hold the gate!`, 'bad');
    }
    if (spawned) this.emit({ type: 'hivemuster', x: nest.x, z: nest.z, n: spawned, ...(specialist && { specialist, nestId: nest.id }) });
  }

  _pickHiveType(types) {
    let roll = this.rng(), acc = 0;
    for (const [t, p] of Object.entries(types)) { acc += p; if (roll <= acc) return t; }
    return 'walker';
  }

  // These are invasion approaches, not restored hives. offMap was computed
  // from the founded city's lane graph. Even if no hive lies on its island,
  // reachable capture points still supply an approach.
  _survivalFronts() {
    const ruins = this.nests.filter(n => !n.offMap);
    return ruins.length ? ruins : this.nodes.filter(n => !n.offMap);
  }

  _updateSurvivalFront() {
    if (!this.steps || this.steps % SURVIVAL_ASSAULT_TICKS) return;
    const fronts = this._survivalFronts();
    if (!fronts.length) return;
    const wave = this.steps / SURVIVAL_ASSAULT_TICKS;
    const front = fronts[(wave - 1) % fronts.length];
    const mult = hordeCountMult(this.diff.mult) * this.level.mult * this.economy.pressure * (1 + 0.4 * (this.heroKeys.length - 1));
    const squad = hiveSquad(this.threat, mult, this._mixThreat());
    const active = this.zombies.reduce((count, z) => count + (z.wave && !z.dead ? 1 : 0), 0);
    const room = Math.max(0, Math.max(40, 4 * squad.size) - active);
    // A typed wave scales the squad, never the reinforcement cap.
    const kitF = this.mode === 'survival' && gameKit(this);
    const typedF = kitF && this.waveNo > 0 ? waveTypeAt(this, this.waveNo) : null;
    const size = Math.min(Math.round(squad.size * (typedF?.size || 1)), room);
    let spawned = typedF?.surround ? this._spawnSurround(size, typedF.mix) : this._spawnHorde(size, [], typedF?.mix || squad.types, front);
    // After conquest, a large screen can erase an entire column before its
    // first attack. Escort the normal wave with brutes on the same approach.
    // Keep the existing enemy budget and every camp's full muster.
    const troops = this.units.reduce((n, u) => n + (!u.hero && !u.dead && !u.temp ? 1 : 0), 0);
    const escort = Math.floor((troops - SURVIVAL_ESCORT_THRESHOLD) / SURVIVAL_TROOPS_PER_BRUTE);
    if (escort > 0 && room > spawned) {
      spawned += this._spawnHorde(Math.min(escort, room - spawned), [], { brute: 1 }, front);
    }
    if (spawned) {
      this.emit({type:'horde', wave:spawned, x:front.x, z:front.z});
      this.emit({type:'ping', x:front.x, z:front.z});
    }
    if (spawned && wave % 5 === 0 && !this.boss) this._spawnBoss(null, this.zombies.at(-1));
  }

  // The final counterattack, once no hive is left to march from.
  _edgeAssault(size) {
    // The closer marches out of the hive ruins, not the map rim. A rim spawn
    // can drop a body in a terrain pocket the flow field calls reachable and
    // the body can never leave (playthrough, Black Vale).
    const w = hiveSquad(this.threat, this.diff.mult * this.level.mult * this.economy.pressure, this._mixThreat());
    this._spawnHorde(size, this.nests.map((n) => n.id), w.types);
    this.emit({ type: 'horde', final: true, wave: size });
  }

  // ---------- lane nodes ----------

  _updateNodes(dt) {
    this._nodeT -= dt;
    if (this._nodeT > 0) return;
    const step = 0.25;
    this._nodeT = step;
    const r2 = SIEGE.captureRadius * SIEGE.captureRadius;

    for (const node of this.nodes) {
      if (node.offMap) continue;
      let friendly = 0, hostile = 0;
      for (const u of this.units) {
        if (u.dead || u.def.air) continue;
        if (dist2(u.x, u.z, node.x, node.z) <= r2) friendly++;
      }
      for (const zb of this.zombies) {
        if (zb.dead || zb.def.air) continue;
        if (dist2(zb.x, zb.z, node.x, node.z) <= r2) { hostile++; if (hostile > 2) break; }
      }
      node.friendly = friendly;
      node.hostile = hostile;

      let claimant = null;
      if (friendly > 0 && hostile === 0) claimant = 'player';
      else if (hostile > 0 && friendly === 0) claimant = 'hive';

      if (!claimant || claimant === node.owner) {
        // Uncontested and already settled, or nobody there — bleed back down.
        node.cap = Math.max(0, node.cap - step * 0.5);
        if (node.cap === 0) node.capOwner = null;
        continue;
      }
      if (node.capOwner !== claimant) { node.capOwner = claimant; node.cap = 0; }
      node.cap += step;
      if (node.cap >= SIEGE.captureTime) this._flipNode(node, claimant);
    }

    const held = this.heldNodes();
    if (held > this.stats.bestHeld) this.stats.bestHeld = held;
  }

  _flipNode(node, owner) {
    const was = node.owner;
    node.owner = owner;
    node.cap = 0;
    node.capOwner = null;
    if (owner === 'player') {
      this.stats.nodes++;
      node.seen = true;
      this.threat = Math.min(THREAT.max, this.threat + THREAT.perCapture);
      // Some ground has something under it. Once only.
      const prize = node.def.firstClaim;
      if (prize && !node.looted) {
        node.looted = true;
        this._partyReward(prize.gold);
        this.stats.coins += prize.gold;
        for (const h of this.heroes) if (!h.dead) this.addXp(h, prize.xp);
        this.msg(`${node.def.icon} You break open ${node.name}: ${prize.gold} gold and old knowledge.`, 'info');
        this.emit({ type: 'loot', x: node.x, z: node.z });
      }
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * Math.PI * 2;
        this._spawnCoin(node.x + Math.cos(a) * 1.6, node.z + Math.sin(a) * 1.6, Math.ceil(DROPS.nodeCoins / 4), node.x, node.z);
      }
      this.msg(node.kind === 'clearing'
        ? `🚩 ${node.name} is yours. Fire the kiln for +${this._kilnGoldPerMin().toFixed(1)} gold/min. It goes cold if the yard falls.`
        : this.ironRain ? `🚩 ${node.name} secured. Build and defend a Forward Camp to earn its income and reinforce here.` : `🚩 ${node.name} is yours. It pays, it spawns, and you can raise a Forward Camp on it.`, 'info');
      this.emit({ type: 'nodetaken', x: node.x, z: node.z, id: node.id });
    } else {
      // Losing a node also ruins the whole fort you built on it.
      for (const plot of this.plots.filter((p) => p.nodeId === node.id && p.tier > 0)) {
        for (const b of this.buildings.filter((b) => b.plotId === plot.id)) this._destroyBuilding(b, true);
      }
      if (was === 'player') {
        this.msg(`🩸 ${node.name} has been overrun.`, 'bad');
        this.emit({ type: 'nodelost', x: node.x, z: node.z, id: node.id });
      }
    }
  }

  // ---------- routing ----------

  // Nearest graph index to a world position — where a squad joins the lanes.
  _nearestGi(x, z) {
    if (!this.laneGraph) return -1;
    let best = -1, bd = Infinity;
    for (const n of this.nodes) {
      if (n.offMap) continue;
      const d = dist2(x, z, n.x, n.z);
      if (d < bd) { bd = d; best = n.gi; }
    }
    if (this.hq) {
      const d = dist2(x, z, this.hq.cx, this.hq.cz);
      if (d < bd) { bd = d; best = this.cityGi; }
    }
    return best;
  }

  _giPoint(gi) {
    if (gi < this.nodes.length) return [this.nodes[gi].x, this.nodes[gi].z];
    const ni = gi - this.nodes.length;
    if (ni < this.nests.length) return [this.nests[ni].x, this.nests[ni].z];
    return this.hq ? [this.hq.cx, this.hq.cz] : [this.map.size / 2, this.map.size / 2];
  }

  // Walk `actor` onto the lanes and out to `gi`. Returns false if unreachable.
  _routeTo(actor, gi) {
    if (!this.laneGraph || gi < 0) return false;
    // Only player squads take the gate discipline — raider zombies route by
    // the same lanes but keep their wall-chewing flow field for exits.
    const friendly = !actor.hero && this.units.includes(actor);
    // Close enough to see it? Go straight there. Lanes exist to cross terrain,
    // and forcing a short hop back out through a lane node is how squads used
    // to circle an objective they were already standing next to.
    const [gx, gz] = this._giPoint(gi);
    // ...but only in plain sight: a hive 20 tiles off behind a crag is a
    // lane walk, not a beeline into the rock.
    if (dist2(actor.x, actor.z, gx, gz) < DIRECT_APPROACH_R * DIRECT_APPROACH_R
      && this._walkLine(actor.x, actor.z, gx, gz)) {
      actor.route = null;
      // The direct approach has no watchdog at all — if stone stands between
      // the squad and the objective, take the gate before the grinding starts.
      if (friendly && this._wantsGate(actor, gx, gz)) actor.gateExit = true;
      return true;
    }
    const from = this._nearestGi(actor.x, actor.z);
    if (from < 0) return false;
    const route = nodeRoute(this.laneGraph, from, gi);
    if (!route) return false;
    const pts = routeWaypoints(this.laneGraph, route);
    const [tx, tz] = this._giPoint(gi);
    pts.push([tx, tz]);
    if (!pts.length) return false;
    // Join the path at the waypoint we are ALREADY nearest to, never at index 0.
    // A route always begins at the nearest graph node, so a squad halfway down
    // a lane was being sent back to the node behind it, arriving, re-pathing,
    // and oscillating between the two forever — the whole army marching all day
    // and never once reaching the objective.
    let start = 0, bd = Infinity;
    const enc = friendly ? this._enclosure : null;
    const N = this.map.size;
    const side = enc ? enc[(actor.z | 0) * N + (actor.x | 0)] : 0;
    for (let i = 0; i < pts.length; i++) {
      // Outside the walls, never join at a lane node inside them.
      if (enc && side === 0 && enc[(pts[i][1] | 0) * N + (pts[i][0] | 0)] === 1) continue;
      const d = dist2(actor.x, actor.z, pts[i][0], pts[i][1]);
      if (d < bd) { bd = d; start = i; }
    }
    // A route whose destination lies across stone is the stuck-loop from the
    // QA logs: the lanes ignore buildings, the repath is identical every
    // time, and rank churn hands the squad a fresh route before the watchdog
    // can even time out. This also catches the subtler trap — a lane node
    // INSIDE the compound keeps the first leg wall-free, so the squad ferries
    // between the node and the rampart forever. Hand it to the gate-exit
    // descent instead.
    if (friendly && (this._wantsGate(actor, tx, tz)
      || this._wantsGate(actor, pts[start][0], pts[start][1]))) {
      actor.route = null;
      actor.gateExit = true;
      return false;
    }
    actor.route = pts;
    actor.routeI = start;
    actor.routeStuck = 0;
    actor.routeBest = Infinity;
    return true;
  }

  // Steer one step along a route. Returns true while the route is still live.
  _followRoute(actor, speed, dt, zombie = false) {
    if (!actor.route || actor.routeI >= actor.route.length) { actor.route = null; return false; }
    const [wx, wz] = actor.route[actor.routeI];
    let dx = wx - actor.x, dz = wz - actor.z;
    if (!zombie && !actor.hero) {
      const prev = actor.routeI > 0 ? actor.route[actor.routeI - 1] : [actor.x, actor.z];
      const [ox, oz] = this._formationOffset(actor, wx - prev[0], wz - prev[1]);
      dx = wx + ox - actor.x;
      dz = wz + oz - actor.z;
    }
    const d = Math.hypot(dx, dz);
    if (d < 2.4) {
      actor.routeI++;
      actor.routeStuck = 0;
      actor.routeBest = Infinity;
      if (actor.routeI >= actor.route.length) { actor.route = null; return false; }
      return true;
    }
    // Progress watchdog. "Did it move at all" is the wrong question — a squad
    // grinding along a shoreline moves every tick and gets nowhere. Watch the
    // distance to the waypoint instead, and when that stops falling, throw the
    // route away so a fresh one is flooded from where the squad actually is.
    // Skipping ahead to the NEXT waypoint (the old behaviour) only aims it at
    // something further past the same obstacle.
    if (d < (actor.routeBest ?? Infinity) - 0.25) {
      actor.routeBest = d;
      actor.routeStuck = 0;
    } else {
      actor.routeStuck = (actor.routeStuck || 0) + dt;
      if (actor.routeStuck > 2.5) {
        actor.routeStuck = 0;
        actor.routeBest = Infinity;
        actor.route = null;
        actor.repathT = 0;
        // A friendly squad that ground to a halt with a wall across its line
        // is inside its own rampart (or a forward fort's). Repathing produces
        // the identical terrain-only lane route, so the loop never ends — walk
        // it out the gate first (QA 2026-08-17: squads stuck in every base).
        if (!zombie && !actor.hero && this._wantsGate(actor, wx, wz)) {
          actor.gateExit = true;
        }
        return false;
      }
    }
    // A waypoint standing in a building or on rock can never be reached; the
    // squad used to jiggle against the wall beside it until the watchdog
    // sent it off on a gate-exit detour, and back. Close is close enough.
    const N = this.map.size;
    const wo = this.occ[(wz | 0) * N + (wx | 0)];
    const blockedWp = !zombie && (!this.map.isWalkable(wx | 0, wz | 0) || (wo !== 0 && !this.gateIds.has(wo)));
    const reach = zombie ? 0 : this._fieldReach(actor, wx, wz);
    if (!zombie && !actor.hero && (reach < 0 || blockedWp)) {
      // The lane is terrain-only, so buildings can sit across it and a far
      // waypoint can lie outside the planner's window. Steer down a
      // whole-map field to the route's END instead of grinding at (or
      // skipping blindly past) the lane, swallowing any waypoints we pass.
      const [ex, ez] = actor.route[actor.route.length - 1];
      const er = this._fieldReach(actor, ex, ez, true);
      if (er === 0) { actor.route = null; return false; }
      if (er > 0) {
        const dir = this._fieldDir(actor, ex, ez, true);
        if (dir) {
          this._moveActor(actor, dir[0], dir[1], speed, dt);
          while (actor.routeI < actor.route.length - 1
            && Math.hypot(actor.route[actor.routeI][0] - actor.x, actor.route[actor.routeI][1] - actor.z) < 3) actor.routeI++;
          actor.routeStuck = 0;
          actor.routeBest = Infinity;
          actor.facing = Math.atan2(dir[0], dir[1]);
          return true;
        }
      }
    }
    if ((blockedWp && Math.hypot(wx - actor.x, wz - actor.z) < 4.5)
      || (!zombie && reach === -1)) {
      // ...and a waypoint we are cut off from (across a crag inside the
      // planner's window) is one to skip, not to grind toward.
      actor.routeI++;
      actor.routeStuck = 0;
      actor.routeBest = Infinity;
      if (actor.routeI >= actor.route.length) { actor.route = null; return false; }
      return true;
    }
    if (zombie) this._moveZombie(actor, dx / d, dz / d, speed, dt, true);
    else if (!this._moveActor(actor, dx / d, dz / d, speed, dt, wx, wz, true)
      && Math.hypot(wx - actor.x, wz - actor.z) < 4.5) {
      // The waypoint (or our formation slot beside it) sits in a building or
      // on rock: close enough — take the next leg instead of grinding.
      actor.routeI++;
      actor.routeStuck = 0;
      actor.routeBest = Infinity;
      if (actor.routeI >= actor.route.length) { actor.route = null; return false; }
    }
    actor.facing = Math.atan2(dx, dz);
    return true;
  }

  // Every squad is born into one of two jobs, decided by id so it is stable and
  // deterministic. HOLDERS take a node and stay on it — ground you do not sit
  // on does not stay yours. PUSHERS march on a hive, capturing whatever the
  // holders are already standing on as the front line moves up.
  _isHolder(u) { return !u.def?.air && (u.id % 3) === 0; }

  _rank(u, list, spread) {
    if (!list.length) return -1;
    list.sort((a, b) => (a[0] - b[0]) || (a[1] - b[1]));
    return list[u.id % Math.min(spread, list.length)][1];
  }

  _pickPushTarget(u) {
    const relief = this._isReliefTroop(u);
    const targetDistance = target => relief
      ? dist2(u.holdX, u.holdZ, target.x, target.z)
      : dist2(u.x, u.z, target.x, target.z);
    const openNodes = () => this.nodes
      .filter((n) => !n.offMap && n.owner !== 'player')
      .map((n) => [targetDistance(n), n.gi]);
    const liveNests = () => this.nests
      .filter((n) => n.alive && (!relief || !n.offMap))
      .map((n) => [targetDistance(n), n.gi]);

    // A relief squad enters on the lane Draco picked. Keep it together
    // instead of scattering its rifles by ID across neighboring objectives.
    if (relief) {
      const hive = this._rank(u, liveNests(), 1);
      if (hive >= 0) return hive;
      const flag = this._rank(u, openNodes(), 1);
      if (flag >= 0) return flag;
    }

    if (this._isHolder(u)) {
      const gi = this._rank(u, openNodes(), 6);
      if (gi >= 0) return gi;
      // Everything is ours — fall in with the push.
    }
    const gi = this._rank(u, liveNests(), 2);
    if (gi >= 0) return gi;
    const capture = this._rank(u, openNodes(), 3);
    if (capture >= 0 || this.mode !== 'survival') return capture;
    // No enemy strongholds or uncaptured flags remain. Pushing units screen
    // the reachable invasion approaches instead of parking on their last flag.
    const fronts = this._survivalFronts();
    return fronts.length ? fronts[u.id % fronts.length].gi : -1;
  }

  // ---------- coins ----------

  _spawnCoin(x, z, v, fx, fz) {
    if (v <= 0) return;
    if (this.coins.length >= COIN_CAP) {
      // Merge into the nearest coin instead of flooding the ground.
      let best = null, bd = Infinity;
      for (const cn of this.coins) {
        const d = dist2(cn.x, cn.z, x, z);
        if (d < bd) { bd = d; best = cn; }
      }
      if (best) best.v += v;
      return;
    }
    this.coins.push({ id: this.nextId++, x, z, v });
    this.emit({ type: 'coinspawn', x, z, fx, fz, v });
  }

  // ---------- field loot ----------

  // What the frontier is hiding. Barrows have something under them, a hive
  // hoards what it took off the people it ate, and a pass is where travellers
  // die with their packs still on. Seeded, so lockstep peers agree.
  _scatterLoot() {
    // Two kinds of thing lie on the frontier now. The authored field finds are
    // still here — they are the recognisable ones — and alongside them the
    // world rolls its own gear at a level set by the world itself.
    //
    // The roll seed comes from the map seed, the level, and a per-game serial.
    // All three are identical on every peer, so every peer scatters the same
    // items. The serial is deliberately NOT the global entity id, which can
    // differ between peers that have played a different number of games.
    const ilvl = worldItemLevel(this.levelId, this.level, this.diff);
    const pick = (rare) => {
      if (this.rng() < (rare ? 0.75 : 0.55)) {
        const rarity = rare ? (this.rng() < 0.35 ? 3 : 2) : (this.rng() < 0.2 ? 2 : 1);
        const key = rollLootKey(
          `${this.map.seed}:${this.levelId}:${this._lootSerial++}`,
          ilvl, rarity, this.rng(),
        );
        if (key) return key;
      }
      const pool = rare ? FIELD_LOOT.rare : FIELD_LOOT.common;
      return pool[Math.floor(this.rng() * pool.length)];
    };
    const place = (x, z, key, hidden = true) => {
      const spot = this._lootSpot(x, z);
      if (!spot) return;
      this.loot.push({ id: this.nextId++, key, x: spot[0], z: spot[1], hidden, cool: 0 });
    };
    // Under the barrows, and in the deep places the map named.
    for (const node of this.nodes) {
      if (node.offMap) continue;
      if (node.kind === 'barrow') place(node.x, node.z, pick(this.rng() < 0.55));
      else if (node.kind === 'clearing' || node.kind === 'quarry') {
        if (this.rng() < 0.6) place(node.x, node.z, pick(this.rng() < 0.12));
      } else if (this.rng() < 0.35) place(node.x, node.z, pick(false));
    }
    // Every hive sits on a hoard.
    for (const nest of this.nests) {
      if (nest.offMap) continue;
      place(nest.x, nest.z, pick(this.rng() < 0.45));
    }
    // And somebody always dies in the pass.
    for (const c of (this.map.chokeSpots || []).slice(0, 8)) {
      if (this.rng() < 0.6) place(c.x, c.z, pick(this.rng() < 0.2));
    }
    // Plus a few packs out in the open country, for players who ride wide.
    const N = this.map.size;
    for (let i = 0, guard = 0; i < 4 && guard < 200; guard++) {
      const x = 6 + this.rng() * (N - 12), z = 6 + this.rng() * (N - 12);
      if (this.map.sites.some((s) => Math.hypot(x - s.x, z - s.z) < 26)) continue;
      if (!this.map.isWalkable(x | 0, z | 0)) continue;
      place(x, z, pick(this.rng() < 0.15));
      i++;
    }
  }

  // Loot has to lie on ground a hero can actually stand on, and not inside a
  // building footprint.
  _lootSpot(x, z) {
    for (let r = 0; r < 7; r++) {
      for (let dz = -r; dz <= r; dz++) {
        for (let dx = -r; dx <= r; dx++) {
          if (Math.max(Math.abs(dx), Math.abs(dz)) !== r) continue;
          const nx = Math.round(x + dx), nz = Math.round(z + dz);
          if (!this.map.isWalkable(nx, nz)) continue;
          if (this.occ[nz * this.map.size + nx] > 0) continue;
          if (this.loot.some((l) => Math.abs(l.x - nx) < 2 && Math.abs(l.z - nz) < 2)) continue;
          return [nx + 0.5, nz + 0.5];
        }
      }
    }
    return null;
  }

  // Drop an item on the ground where something died — the only loot the player
  // sees coming.
  dropLoot(x, z, key) {
    // Keep the shared enemy loot roll in the seeded sequence, but never
    // grant siege equipment on a field with no visible pack or item slots.
    if (this.conquest) return;
    const spot = this._lootSpot(x, z);
    if (!spot) return;
    const l = { id: this.nextId++, key, x: spot[0], z: spot[1], hidden: false, cool: LOOT_DROP_COOLDOWN };
    this.loot.push(l);
    this.emit({ type: 'lootdrop', x: l.x, z: l.z, key, id: l.id });
    return l;
  }

  // Walk over it and it is yours. A full pack is the only thing that stops you,
  // and then the game tells you which key empties a slot.
  _updateLoot(dt) {
    if (!this.loot.length) return;
    let taken = false;
    for (const l of this.loot) {
      if (l.cool > 0) l.cool -= dt;
      for (const h of this.heroes) {
        if (h.dead) continue;
        const d2 = dist2(h.x, h.z, l.x, l.z);
        if (l.hidden) {
          if (d2 > LOOT_REVEAL_RADIUS * LOOT_REVEAL_RADIUS) continue;
          l.hidden = false;
          const it = itemInfo(l.key);
          this.msg(`${it ? it.icon : '📦'} You spot something half-buried — ${it ? it.name : 'a cache'}.`, 'info');
          this.emit({ type: 'lootseen', x: l.x, z: l.z, key: l.key, id: l.id });
          continue;
        }
        if (l.cool > 0) continue;
        if (d2 > LOOT_PICKUP_RADIUS * LOOT_PICKUP_RADIUS) continue;
        if ((h.pack || []).length >= PACK_SLOTS) {
          if (this.time - (h._packFullT ?? -99) > 6) {
            h._packFullT = this.time;
            this.emit({ type: 'packFull', player: this.heroes.indexOf(h) });
          }
          continue;
        }
        this.giveItem(h, l.key);
        l.gone = true;
        taken = true;
        break;
      }
    }
    if (taken) this.loot = this.loot.filter((l) => !l.gone);
  }

  // Into the pack, and into the hero's stats immediately — a find you cannot
  // feel until the next level is not a find.
  giveItem(h, key) {
    // Authored or rolled — both arrive here, and both must be takeable.
    const it = itemInfo(key);
    if (!it) return false;
    h.pack = h.pack || [];
    if (h.pack.length >= PACK_SLOTS) return false;
    h.pack.push(key);
    this._refreshPackMods(h);
    const blurb = it.desc || itemLines(it).join(', ') || it.rarityName;
    this.msg(`${it.icon} ${h.def.name} takes the ${it.name} — ${blurb}`, 'good');
    this.emit({ type: 'loot', x: h.x, z: h.z, key });
    return true;
  }

  // A delayed slot command must still name the same item when it executes.
  // Place it before changing the pack so a blocked drop cannot lose anything.
  dropItem(p = 0, index = -1, expectedKey = null) {
    const h = this.heroes[p];
    if (!h || h.dead || !h.pack?.length) return false;
    const i = index === -1 ? h.pack.length - 1 : index;
    if (!Number.isInteger(i) || i < 0 || i >= h.pack.length) return false;
    const key = h.pack[i];
    if (expectedKey != null && key !== expectedKey) return false;
    if (!this.dropLoot(h.x, h.z, key)) {
      this.emit({ type: 'dropBlocked', player: p });
      return false;
    }
    h.pack.splice(i, 1);
    this._refreshPackMods(h);
    const it = itemInfo(key);
    this.msg(`${it ? it.icon : '📦'} Dropped the ${it ? it.name : 'find'}.`, 'info');
    return true;
  }

  _conquestMoveGoal(h) {
    if (!this.conquest || h.orderKind !== 'move' || h.orderX == null || h.orderZ == null) return null;
    return nearestConquestGround(this, h, h.orderX, h.orderZ);
  }

  // Throw yourself out of the way. A command like any other, so every peer
  // rolls on the same tick from the same direction.
  //
  // The direction is sent WITH the command rather than read from the hero's
  // current input, because a peer applying this command a window later may
  // have already seen a different direction arrive.
  dodgeRoll(p = 0, dx = null, dz = null) {
    const h = this.heroes[p];
    if (!h || h.dead) return;
    if (unitBuffMod(h, 'root') || (this.conquest && (unitBuffMod(h, 'stun') || tauntTarget(this, h)))) return;
    if (h.dodgeCd > 0 || h.dodgeT > 0) { this.emit({ type: 'deny' }); return; }
    // A Move and a neutral dodge can arrive together, before the first
    // stride has turned the hero. Follow that path, including its detour.
    // Explicit axes always win. Other orders use the current facing.
    let x = Number(dx) || 0, z = Number(dz) || 0;
    const goal = !x && !z && this._conquestMoveGoal(h);
    if (goal) {
      const [tx, tz] = goal;
      // Tiny position differences must not amplify on a very short click.
      const vx = tx - simulationCoordinate(h.x), vz = tz - simulationCoordinate(h.z);
      const distance = Math.hypot(vx, vz);
      if (distance > CONQUEST_MOVE_STOP + 1e-6) {
        const margin = CONQUEST_MOVE_STOP / distance;
        if (this.clearStride(h, tx - vx * margin, tz - vz * margin)) { x = vx; z = vz; }
        else [x, z] = this._fieldDir(h, tx, tz) || this._fieldDir(h, tx, tz, true) || [0, 0];
      }
    }
    if (!x && !z) { x = Math.sin(h.facing || 0); z = Math.cos(h.facing || 0); }
    const len = Math.hypot(x, z) || 1;
    cancelHeroAttack(h);
    h.dodgeX = x / len;
    h.dodgeZ = z / len;
    h.dodgeT = DODGE_TIME;
    h.dodgeIT = DODGE_IFRAMES;
    h.dodgeCd = DODGE_CD;
    h.facing = Math.atan2(h.dodgeX, h.dodgeZ);
    this.emit({ type: 'dodge', x: h.x, z: h.z, dx: h.dodgeX, dz: h.dodgeZ, heroKey: h.key,
      ...(this.conquest ? { heroId: h.id } : {}) });
  }

  // Draw the other weapon set. A command like any other, so it travels the
  // lockstep path and every peer swaps on the same tick.
  swapWeaponSet(p = 0) {
    const h = this.heroes[p];
    if (!h || h.dead) return;
    if (!hasSecondSet(h.equipment)) { this.emit({ type: 'deny' }); return; }
    if (h.swapCd > 0) { this.emit({ type: 'deny' }); return; }
    cancelHeroAttack(h);
    h.activeSet = h.activeSet === 1 ? 0 : 1;
    h.swapCd = WEAPON_SWAP_CD;
    // The sheathed set's global mods and its doctrines both go away with it, so
    // the whole bag is rebuilt and the rule flags are re-resolved.
    this._refreshPackMods(h);
    this._refreshDoctrines();
    const w = h.weapon;
    this.msg(`🔁 ${h.def.name} draws ${w && w.name ? w.name : 'the other weapon'}.`, 'info');
    this.emit({ type: 'swapset', x: h.x, z: h.z, set: h.activeSet, heroKey: h.key });
  }

  _refreshPackMods(h) {
    h.itemMods = itemMods([
      ...(h.items || []), ...(h.pack || []), ...(h.blessings || []),
      ...equippedKeys(h.equipment, h.activeSet || 0),
    ]);
    this._refreshHeroDerived(h);
  }

  _updateCoins() {
    if (!this.coins.length) return;
    let collected = false;
    for (const cn of this.coins) {
      for (const h of this.heroes) {
        if (h.dead) continue;
        const r = COIN_RADIUS + h.mods.magnet;
        if (dist2(h.x, h.z, cn.x, cn.z) <= r * r) {
          cn.gone = true;
          collected = true;
          this._creditSeat(this.heroes.indexOf(h),cn.v);
          this.stats.coins += cn.v;
          this.emit({ type: 'coin', x: cn.x, z: cn.z, hx: h.x, hz: h.z, v: cn.v });
          break;
        }
      }
    }
    if (collected) this.coins = this.coins.filter((cn) => !cn.gone);
  }

  // ---------- units ----------

  // The definition this match's culture musters for a trade.
  unitDef(key) {
    const def = unitDefFor(this.culture, key);
    return this.level.conquest && key === 'soldier' ? { ...def, hp: 130, dmg: 12, range: 7.75, rof: 2 } : def;
  }

  _spawnUnit(key, x, z, camp = null, seat = null, upgrade = null) {
    const base = this.unitDef(key);
    const d = upgradeAlliedDef(base, upgrade);
    const u = {
      id: this.nextId++, key, ...(this.commanderBases&&seat!=null?{ownerSeat:seat}:{}), def: d, x, z, hp: d.hp, maxHp: d.hp,
      camp, path: null, pathI: 0, cooldown: 0, target: null,
      facing: 0, holdX: x, holdZ: z, retargetT: 0,
      route: null, routeI: 0, targetNodeId: null, targetGi: -1,
      squadId: null, squadIndex: -1, squadSize: 0,
    };
    if (d !== base) u.rosterUpgrade = upgrade;
    const stance = this.stanceFor(seat);
    const forward = stance === 'defend' ? this._forwardDefensePost(u) : null;
    if (stance === 'defend' || stance === 'rally') {
      let n = 0;
      for (const o of this.units) if (!o.hero && !o.dead) n++;
      [u.holdX, u.holdZ] = this._defendSlot(u, n + 1, n, forward);
    }
    if (!this._restoring && !d.air) {
      const seat = this._clearSpawn(x, z);
      if (seat && (seat[0] !== x || seat[1] !== z)) {
        u.x = seat[0]; u.z = seat[1];
        u.holdX = seat[0]; u.holdZ = seat[1];
      }
    }
    this.units.push(u);
    station(this, u, forward);
    return u;
  }

  _forwardDefensePost(unit) {
    if (unit.camp == null) return null;
    const source = this.plots.find(plot => plot.id === unit.camp);
    if (!source || source.ownerSeat !== unit.ownerSeat) return null;
    if (source.expansionSite != null) {
      return this.buildings.find(building => building.alive && building.expansionHall
        && building.expansionSite === source.expansionSite && building.ownerSeat === unit.ownerSeat) || null;
    }
    if (source.nodeId != null && this.nodes[source.nodeId]?.owner === 'player') {
      return this.buildings.find(building => building.alive && building.plotId === source.id) || null;
    }
    return null;
  }

  _defensePerimeter(home) {
    if (!home?.alive) return [];
    const tiles = new Set();
    const slots = [];
    const add = (x, z) => {
      const tx = Math.floor(x), tz = Math.floor(z);
      if (!this.map.isWalkable(tx, tz)) return false;
      const index = tz * this.map.size + tx;
      // Keep gate apertures clear and spread posts along the walls.
      if (this.occ[index] || tiles.has(index)) return false;
      tiles.add(index);
      slots.push([tx + .5, tz + .5]);
      return true;
    };

    if (home.kind === 'outpost' && !home.expansionHall) {
      // Native Forward Camps have a compact sandbag perimeter. The upgraded
      // camp's curtains sit 3.35 tiles from the center.
      const tier = this.plots.find(plot => plot.id === home.plotId)?.tier;
      const edge = tier >= 2 ? 2.6 : 1.6;
      for (const offset of [-edge, 0, edge]) {
        add(home.cx + offset, home.cz - edge);
        add(home.cx - edge, home.cz + offset);
        add(home.cx + edge, home.cz + offset);
        if (offset) add(home.cx + offset, home.cz + edge);
      }
      return slots;
    }

    const walls = this.plots.filter(plot => plot.kind === 'wall' && plot.role !== 'outer'
      && plot.ownerSeat === home.ownerSeat && plot.expansionSite === home.expansionSite);
    const live = new Map(this.buildings.filter(building => building.kind === 'wall' && building.alive)
      .map(building => [building.id, building.plotId]));
    for (const wall of walls) {
      for (const [x, z] of wall.tiles || []) {
        if (live.get(this.occ[z * this.map.size + x]) !== wall.id) continue;
        const dx = home.cx - (x + .5), dz = home.cz - (z + .5);
        const length = Math.hypot(dx, dz);
        if (length < 2) continue;
        const nx = dx / length, nz = dz / length;
        const gate = wall.gate?.[0] === x && wall.gate?.[1] === z;
        if (gate) {
          for (const side of [-1, 1]) {
            for (const depth of [1.5, 2.5]) {
              if (add(x + .5 + nx * depth - nz * side * 2, z + .5 + nz * depth + nx * side * 2)) break;
            }
          }
        } else if (!(wall.arch || []).some(([gx, gz]) => gx === x && gz === z)) {
          const deck = wall.wallWalk?.find(([wx, wz]) => wx === x && wz === z);
          if (deck && add(x + .5 + deck[2], z + .5 + deck[3])) continue;
          for (const depth of [1.5, 2.5]) {
            if (add(x + .5 + nx * depth, z + .5 + nz * depth)) break;
          }
        }
      }
    }
    const angle = ([x, z]) => Math.atan2(z - home.cz, x - home.cx);
    return slots.sort((a, b) => angle(a) - angle(b));
  }

  // Defend posts troops along built walls. Rally keeps the whole force
  // together around the chosen point.
  _defendSlot(u, n, i, forward = null, perimeter = []) {
    const home = forward || this.hqFor(u.ownerSeat ?? u.expeditionOwner ?? 0);
    if (!home?.alive) return [u.x, u.z];
    const rally = this.commanderBases ? this.commanderBases[u.ownerSeat]?.rally : this.armyRally;
    const rallying = this.stanceFor(u.ownerSeat) === 'rally';
    if (!rallying && perimeter.length) {
      const start = Math.floor(i * perimeter.length / Math.max(n, 1));
      for (let offset = 0; offset < Math.min(perimeter.length, 4); offset++) {
        const slot = perimeter[(start + offset) % perimeter.length];
        if (u.def.air || this._fieldReach(u, ...slot) !== -1) return slot;
      }
    }
    const anchor = rallying && rally ? rally : { x: home.cx, z: home.cz };
    const radius = rallying ? Math.min(5.5, 1.5 + Math.sqrt(n) * .4) : forward ? 4 : 5.5;
    const base = n ? (i / n) * Math.PI * 2 : 0;
    for (let k = 0; k < 12; k++) {
      const a = base + (k / 12) * Math.PI * 2;
      const x = anchor.x + Math.cos(a) * radius, z = anchor.z + Math.sin(a) * radius;
      const id = this.occ[(z | 0) * this.map.size + (x | 0)];
      if (this.map.isWalkable(x | 0, z | 0) && (id === 0 || id === undefined || this.gateIds.has(id))) return [x, z];
    }
    const seat = this._reseat(anchor.x, anchor.z);
    return seat || [u.x, u.z];
  }

  // A move or attack order for box-selected troops. The picked units take a
  // compact formation around the point (facing the direction they came from)
  // and hold it until the next stance or rally order. An attack order also
  // focuses the named enemy while it lives. Everything is deterministic:
  // ids are sorted so packet order never matters.
  orderUnits(c) {
    if (this.phase !== 'live' || this.over || this.mode === 'labyrinth'
      || combinedArmsFor(this.levelId, this.mode)) return;
    const size = this.map?.size || 512;
    const x = Math.round(Number(c.x) * 64) / 64, z = Math.round(Number(c.z) * 64) / 64;
    if (!Number.isFinite(x) || !Number.isFinite(z)) return;
    const tx = Math.max(0, Math.min(size - 0.01, x)), tz = Math.max(0, Math.min(size - 0.01, z));
    const picked = [...new Set(Array.isArray(c.ids) ? c.ids : [])]
      .filter((id) => Number.isSafeInteger(id))
      .sort((a, b) => a - b)
      .map((id) => this.units.find((u) => u.id === id && acceptsUnitOrder(this,u,c.p??0)))
      .filter(Boolean);
    if (!picked.length) return;
    const focus = c.k === 'attack' && Number.isSafeInteger(c.id) ? c.id : null;
    if (this.castleRelations && focus != null && !combatTarget(this, picked[0], focus)) return;
    let cx = 0, cz = 0;
    for (const u of picked) { cx += u.x; cz += u.z; }
    cx /= picked.length; cz /= picked.length;
    let dx = tx - cx, dz = tz - cz;
    const len = Math.hypot(dx, dz);
    if (len < 1e-3) { dx = 0; dz = 1; } else { dx /= len; dz /= len; }
    picked.forEach((u, i) => {
      if (orderDeck(this, u, tx, tz)) {
        u.holdOrder = true;
        u.focusId = focus;
        u.route = null;
        return;
      }
      const [ox, oz] = this._formationOffset({ squadIndex: i, squadSize: picked.length }, dx, dz, 1.0);
      const seat = this.conquest ? nearestConquestGround(this, u, tx + ox, tz + oz)
        : this._safeTile(tx + ox, tz + oz) ? [tx + ox, tz + oz] : this._reseat(tx + ox, tz + oz);
      if (!seat) return;
      u.holdX = seat[0]; u.holdZ = seat[1];
      u.route = null; u.targetGi = -1; u.gateExit = false;
      u.holdOrder = true;
      u.focusId = focus;
    });
    this.emit({ type: 'unitorder', x: tx, z: tz, n: picked.length, k: focus != null ? 'attack' : 'move' });
  }

  // Stance and rally orders re-plan every hold point: an explicit move order
  // is spent by then, and so is a focus.
  _clearUnitOrders(p=null) {
    for (const u of this.units) if (!u.hero && (!this.commanderBases || p==null || u.ownerSeat===p)) { u.holdOrder = false; u.focusId = null; }
  }

  // Re-plan the hold points of every troop without an explicit move order: a
  // muster or a stance change re-seats the rest of the army, but troops the
  // player sent somewhere stay where they were sent until the next order.
  _anchorDefense(p = null, regroup = false, units = this.units) {
    const troops = units.filter(u => !u.hero && !u.dead && !u.holdOrder
      && (!this.commanderBases || p == null || u.ownerSeat === p)
      && (regroup || !this._isReliefTroop(u)))
      .sort((a, b) => {
        const as = String(a.squadId || ''), bs = String(b.squadId || '');
        return (as < bs ? -1 : as > bs ? 1 : 0)
          || (a.squadIndex ?? 0) - (b.squadIndex ?? 0) || a.id - b.id;
      });
    const origins = new Map();
    const groups = new Map();
    for (const troop of troops) {
      if (!origins.has(troop.camp)) {
        origins.set(troop.camp, this.stanceFor(troop.ownerSeat) === 'defend' ? this._forwardDefensePost(troop) : null);
      }
      const forward = origins.get(troop.camp);
      const home = forward || this.hqFor(troop.ownerSeat ?? troop.expeditionOwner ?? 0);
      if (!groups.has(home)) groups.set(home, { forward, troops: [] });
      groups.get(home).troops.push(troop);
    }
    for (const [home, { forward, troops: group }] of groups) {
      // Defend at home: man the walls, every side, leaning to the pressure.
      if (!forward && this.stanceFor(group[0].ownerSeat) === 'defend' && home?.alive) {
        for (const troop of group) station(this, troop, null);
        if (manWalls(this, home, group)) continue;
      }
      const perimeter = this.stanceFor(group[0].ownerSeat) === 'defend' ? this._defensePerimeter(home) : [];
      group.forEach((troop, index) => {
        station(this, troop, forward);
        [troop.holdX, troop.holdZ] = this._defendSlot(troop, group.length, index, forward, perimeter);
      });
    }
  }

  // Human troops keep a compact marching order. Zombies deliberately never
  // call this helper: their silhouette remains an irregular flood.
  _formationOffset(u, dx = 0, dz = 1, spacing = 0.95) {
    if (u.hero || u.squadIndex == null || u.squadIndex < 0) return [0, 0];
    const n = Math.max(1, u.squadSize || 1);
    const cols = Math.min(3, n);
    const col = u.squadIndex % cols;
    const row = Math.floor(u.squadIndex / cols);
    const side = (col - (cols - 1) / 2) * spacing;
    const back = row * spacing;
    const len = Math.hypot(dx, dz) || 1;
    const fx = dx / len, fz = dz / len;
    return [-fz * side - fx * back, fx * side - fz * back];
  }

  setRally(x, z, p = 0, armyOnly = false) {
    if (!rallyAllowed(this,p,x,z)) return;
    if (this.conquest && !armyOnly && pingConquestPost(this, p, x, z)) return;
    this._clearUnitOrders(p);
    if(this.commanderBases){
      if(!this.hqFor(p))return;
      Object.assign(this.commanderBases[p],{rally:{x,z},stance:'rally'});
    }else{this.armyRally={x,z};this.stance='rally';}
    this._anchorDefense(p, true);
    for (const u of this.units) if (!u.hero && (!this.commanderBases || u.ownerSeat===p)) {u.route=null;u.targetGi=-1;u.gateExit=false;}
    if (this.conquest) this.msg('Camp troops will gather and hold.', 'info', p);
    else this.msg('Army rally point set. Troops will gather and hold.');
  }

  setStance(st, p = 0) {
    if (!['defend', 'guard', 'attack'].includes(st)) return;
    const h = this.heroes[p];
    if(this.commanderBases && !this.hqFor(p))return;
    if (st === this.stanceFor(p) && st !== 'defend') {
      // A repeated order is acknowledged without resetting the squads' routes.
      this.emit({ type: 'orderconfirmed', stance: st, player: p });
      return;
    }
    this._clearUnitOrders(p);
    if(this.commanderBases)this.commanderBases[p].stance=st;else this.stance=st;
    if (st === 'defend') this._anchorDefense(p, true);
    if (st !== 'attack') for (const u of this.units) if (!u.hero && (!this.commanderBases || u.ownerSeat===p)) { u.route = null; u.targetGi = -1; u.gateExit = false; }
    if (this.castleBotsV2 && this.computerSeats[p]) return;
    const who = h && h.def ? h.def.name.split(' ')[0] : null;
    // Bot matches acknowledge the player's order through the stance banner.
    if (!this.level.conquest && !isCastleBotMatch(this)) this.msg(st === 'defend'
      ? `🛡️ ${who ? who + ' anchors the defense' : 'The army falls back'} — hold the line at the Keep and forward posts.`
      : st === 'guard'
      ? `🚩 ${who ? who + ' forms the army around ' + h.def.name : 'The army forms up around the heroes'}.`
      : this.ironRain?.longSiege && this.soloCastleExpansion
      ? '⚔️ Push! Bring your hero and two different camp troop types to a stronghold for +35% troop damage against it.'
      : `⚔️ ${who ? who + ' pushes' : 'The army pushes'} the lanes — take the nodes, then the hives!`, 'info');
    this.emit({
      type: st === 'defend' ? 'hold' : 'rally', stance: st, player: p,
      x: st === 'defend' ? this.hqFor(p)?.cx ?? h?.x ?? 0 : h?.x ?? 0,
      z: st === 'defend' ? this.hqFor(p)?.cz ?? h?.z ?? 0 : h?.z ?? 0,
    });
  }

  // ---------- hero ----------

  // camp: the persistent campaign hero — { level, xp, items } (WC3-style).
  _spawnHero(key, x, z, camp = null) {
    const d = this.level.conquest ? bannerHero(HEROES[key]) : HEROES[key];
    const items = camp && camp.items ? [...camp.items] : [];
    // The pack is what this hero picked up in THIS run. It counts toward their
    // stats the moment it goes in, and it is the only gear that grows during a
    // survival run.
    const pack = camp && camp.pack ? [...camp.pack] : [];
    const equipmentIn = camp && camp.equipment ? { ...camp.equipment } : {};
    const setIn = camp && camp.activeSet === 1 ? 1 : 0;
    // Worn gear counts. Before this, equipment reached the hero only through
    // the weapon, so wearing armour was strictly worse than leaving it in the
    // stash — the stash was being summed and the body was not.
    const itemModsOnly = itemMods([...items, ...pack, ...equippedKeys(equipmentIn, setIn)]);
    // Socket components are already de-duplicated by instance at the authority
    // snapshot boundary. Fold that one bag in once; never re-read sockets here.
    for (const [mod, value] of Object.entries(camp?.socketMods || {})) itemModsOnly[mod] = (itemModsOnly[mod] || 0) + value;
    const upgrades = normalizeHeroUpgrades((camp && camp.upgrades) || {});
    const level = Math.min(HERO_MAX_LEVEL, (camp && camp.level) || 1);
    // An empty equipment map uses the hero's own attack numbers, including
    // the field adjustments made by this scenario.
    const equipment = equipmentIn;
    const weapon = weaponFor(key, equipment, setIn, d);
    // The Lattice arrives already resolved: a flat bag of numbers and a list of
    // rule flags, one payload per weapon set. Nothing here queries a tree node,
    // now or during the run.
    const treeMods = (camp && camp.treeMods) || null;
    const treeSets = (camp && camp.treeSets) || null;
    const activeSet = camp && camp.activeSet === 1 ? 1 : 0;
    const doctrines = latticeDoctrines(treeSets, activeSet, camp && camp.doctrines);
    const h = {
      id: this.nextId++, key, def: d, hero: true, x, z,
      hp: d.hp, maxHp: d.hp,
      mx: 0, mz: 0, sprint: false,
      orderX: null, orderZ: null, orderKind: null, orderId: null,
      attack: null, attackShots: [], attackRecovery: 0, attackSerial: 0,
      heroKills: 0, heroAssists: 0, heroDeaths: 0, heroHits: {}, heroRewardStep: 0,
      cooldown: 0, target: null, facing: 0, retargetT: 0,
      level, xp: (camp && camp.xp) || 0, abilCd: 0, abilityCds: Array(6).fill(0),
      items, pack, blessings: [], itemMods: itemModsOnly, mods: { ...itemModsOnly }, upgrades,
      equipment, weapon, treeMods, doctrines, treeSets, activeSet, swapCd: 0,
      characterStyle: camp?.characterStyle ? structuredClone(camp.characterStyle) : null,
      dodgeT: 0, dodgeIT: 0, dodgeCd: 0, dodgeX: 0, dodgeZ: 0,
      reviveT: 0, hasteT: 0, hasteMult: 1, shieldHp: 0,
      fortifyT: 0, fortifyArmor: 0, fortifyThorns: 0, _summonId: null, _procT: {},
    };
    this._refreshHeroDerived(h, false);
    this.units.push(h);
    if (!this._restoring) {
      const seat = this._clearSpawn(x, z);
      if (seat) { h.x = seat[0]; h.z = seat[1]; }
    }
    this.heroes.push(h);
    if (!this.hero) this.hero = h;
    this._refreshDoctrines();
    return h;
  }

  _heroPassiveMods(h) {
    const mods = itemMods([]);
    const defs = h.def.passives || [];
    for (let i = 0; i < defs.length; i++) {
      const rank = h.upgrades[`passive${i + 1}`] || 0;
      if (!rank) continue;
      for (const [key, value] of Object.entries(defs[i].mods || {})) {
        mods[key] = (mods[key] || 0) + value * rank;
      }
    }
    return mods;
  }

  _refreshHeroDerived(h, keepHp = true) {
    const previousMax = h.maxHp || h.def.hp;
    const previousHp = h.hp || previousMax;
    const passiveMods = this._heroPassiveMods(h);
    const mods = { ...h.itemMods };
    for (const [key, value] of Object.entries(passiveMods)) mods[key] = (mods[key] || 0) + value;
    // The Lattice folds in here, beside gear and hero passives, on the same
    // additive keys. One bag, one place, one rule.
    // The drawn set decides which tree payload applies. A node pinned to set II
    // is simply not in set I's payload, so nothing here has to know about
    // pinning — including its doctrines, which follow the set with it.
    const treeBag = latticeMods(h.treeSets, h.activeSet || 0, h.treeMods);
    if (treeBag) {
      for (const [key, value] of Object.entries(treeBag)) {
        if (value) mods[key] = (mods[key] || 0) + value;
      }
    }
    h.doctrines = latticeDoctrines(h.treeSets, h.activeSet || 0, h.doctrines);
    const forge = this._heroForgeMods(h);
    mods.dmg = (mods.dmg || 0) + forge.dmg;
    mods.hp = (mods.hp || 0) + forge.hp;
    mods.cdr = (mods.cdr || 0) + forge.cdr;
    h.mods = mods;
    // Equipment can change between runs and, later, between weapon sets. The
    // resolved weapon is rebuilt here so every derived stat reads one source.
    h.weapon = weaponFor(h.key, h.equipment, h.activeSet || 0, h.def) || h.weapon;
    h.maxHp = h.def.hp + h.def.levelHp * heroGrowthUnits(h.level) + h.mods.hp;
    h.skillPoints = Math.min(heroUnspentUpgrades(h.level, h.upgrades), this.heroUpgradeChoices(h).reduce((sum,c)=>sum+Math.max(0,c.max-c.rank),0));
    h.auraRank = this._heroAuraRank(h);
    h.ultRank = h.upgrades.ult || 0;
    h.auraRadius = this.heroAuraRadius(h);
    if (!keepHp) h.hp = h.maxHp;
    else h.hp = Math.min(h.maxHp, previousHp + Math.max(0, h.maxHp - previousMax));
  }

  _heroForgeMods(hero) {
    let best = null;
    for (const plot of this.plots || []) {
      if(this.commanderBases && plot.ownerSeat!==this.heroes.indexOf(hero))continue;
      if (plot.kind !== 'hero_forge' || plot.tier <= 0 || plot.ruined) continue;
      if (!this.buildings.some((b) => b.plotId === plot.id && b.alive)) continue;
      const def = this.tierDef(plot, plot.tier);
      if (!best || (def.heroDmg || 0) > (best.heroDmg || 0)) best = def;
    }
    return { dmg: best?.heroDmg || 0, hp: best?.heroHp || 0, cdr: best?.heroCdr || 0 };
  }

  heroRange(h) {
    const w = h.weapon || h.def;
    return w.range + ((h.mods && h.mods.range) || 0) + spellRangeBonus(h)
      + (deckSegment(this, h) >= 0 ? RAMPART_RANGE : 0); // the wall top sees further
  }

  heroUltDamageMult(h) {
    return 1 + ((h.upgrades && h.upgrades.ult) || 0) * 0.25;
  }

  _heroAuraRank(h) {
    return h.def.aura?.fixed ? 0 : (h.upgrades?.aura || 0);
  }

  heroAuraRadius(h) {
    const aura = h.def.aura;
    if (!aura) return 0;
    return aura.radius * (1 + ((h.mods && h.mods.auraR) || 0) + this._heroAuraRank(h) * 0.16);
  }

  heroAuraEffect(h) {
    const aura = h.def.aura;
    const rank = this._heroAuraRank(h);
    if (!aura) return null;
    return {
      radius: this.heroAuraRadius(h),
      slow: aura.slow ? Math.max(0.35, aura.slow - rank * 0.07) : 0,
      regen: aura.regen ? aura.regen * (1 + rank * 0.22) : 0,
      drain: aura.drain ? aura.drain * (1 + rank * 0.25) : 0,
      leech: aura.leech ? aura.leech * (1 + rank * 0.12) : 0,
      dmgMult: aura.dmgMult ? aura.dmgMult + rank * 0.08 : 0,
      // Newer aura fields — same object, more simultaneous effects, following
      // the existing pattern instead of a second aura slot.
      crit: aura.crit ? aura.crit + rank * 0.03 : 0,
      armor: aura.armor ? Math.min(0.6, aura.armor + rank * 0.03) : 0,
      haste: aura.haste ? aura.haste + rank * 0.05 : 0,
    };
  }

  heroStats(h) {
    const aura = this.heroAuraEffect(h);
    const cdMult = 1 - ((h.mods && h.mods.cdr) || 0);
    return {
      damage: this.heroDmg(h),
      range: this.heroRange(h),
      rate: spellAttackSpeed(h) * attackHaste(h) * (h.weapon || h.def).rof * (1 + ((h.mods && h.mods.rof) || 0)),
      speed: (1+unitBuffMod(h,'speed')) * spellMoveSpeed(h) * h.def.speed * (1 + 0.025 * (h.level - 1)) * (1 + ((h.mods && h.mods.speed) || 0)),
      regen: h.def.regen + 0.25 * (h.level - 1) + ((h.mods && h.mods.regen) || 0),
      cooldown: spellCooldownBase(h) * Math.max(0.15, cdMult),
      auraRadius: aura ? aura.radius : 0,
      auraAllies: h.auraAllies || 0,
      auraEnemies: h.auraEnemies || 0,
      skillPoints: h.skillPoints || 0,
    };
  }

  heroUpgradeChoices(h) {
    // Spell kits reuse the four saved upgrade keys, but each rank stops at 2.
    // Careers saved under the older ladder still hold 3 (HERO_UPGRADE_MAX).
    // Publishing 3 against max 2 is what made the HUD call String.repeat(-1).
    // The stored rank is left alone: aura size, passives, and the lockstep
    // hash still read h.upgrades. Only the choice object is bounded.
    const publish = (choice) => {
      const max = Math.max(0, choice.max | 0);
      const rank = Math.max(0, Math.min(choice.rank | 0, max));
      return { ...choice, rank, max };
    };
    if (h.def.abilities && !h.def.legacyUpgrades) return h.def.abilities.slice(0, 4).map((ab, slot) => publish({
      key: SPELL_UPGRADE_KEYS[slot], icon: ab.icon, name: ab.name, desc: ab.desc,
      rank: h.upgrades[SPELL_UPGRADE_KEYS[slot]] || 0, max: 2,
      requiredLevel: abilityRequiredLevel(ab, (h.upgrades[SPELL_UPGRADE_KEYS[slot]] || 0) + 1),
    }));
    const passives = h.def.passives || [];
    return [
      {
        key: 'aura', icon: h.def.aura?.icon || '◯', name: h.def.aura?.name || 'Aura',
        desc: h.def.legacyUpgrades ? h.def.aura.desc + ' Increase strength and reach.'
          : 'Bigger aura radius and stronger aura effect.',
      },
      {
        key: 'passive1', icon: passives[0]?.icon || '◆', name: passives[0]?.name || 'Passive I',
        desc: passives[0]?.desc || 'Improves core combat stats.',
      },
      {
        key: 'passive2', icon: passives[1]?.icon || '◆', name: passives[1]?.name || 'Passive II',
        desc: h.def.legacyUpgrades
          ? passives[1].desc + ' Also improves ' + h.def.trait.name + '.'
          : passives[1]?.desc || 'Improves survivability or utility.',
      },
      {
        // Not every ult is a pure nuke (Turtle fortifies, Tiger clones, Aaron
        // summons) — keep this label honest for all of them.
        key: 'ult', icon: h.def.ability.icon,
        name: this.conquest ? h.def.ability.name : `${h.def.ability.name} Rank`,
        ...(h.def.legacyUpgrades ? { requiredLevel: abilityRequiredLevel(h.def.ability, h.upgrades.ult + 1) } : {}),
        desc: h.def.legacyUpgrades
          ? 'Strengthen ' + h.def.ability.name + ' and improve ' + h.def.abilities[2].name + ' at levels 6, 8 and 10.'
          : 'Unlocks a stronger tier of your special, and +25% damage per rank where it deals any.',
      },
    ].map((choice) => publish({ ...choice, rank: h.upgrades[choice.key] || 0, max: HERO_UPGRADE_MAX }));
  }

  upgradeHero(p = 0, key) {
    const h = this.heroes[p];
    if (!h || h.dead || !HERO_UPGRADE_KEYS.includes(key)) { this.emit({ type: 'deny' }); return; }
    this._refreshHeroDerived(h);
    const invested = this.heroUpgradeChoices(h).find(choice => choice.key === key);
    if (h.skillPoints <= 0 || !invested || invested.rank >= invested.max || h.level < (invested.requiredLevel || 1)) { this.emit({ type: 'deny' }); return; }
    h.upgrades[key]++;
    this._refreshHeroDerived(h);
    const choice = this.heroUpgradeChoices(h).find((c) => c.key === key);
    this.emit({ type: key === 'aura' ? 'auraupgrade' : 'heroupgrade', heroId: h.id, x: h.x, z: h.z });
    if (this.conquest) this.msg((choice?.name || key) + ' · Rank ' + h.upgrades[key], 'info', p);
    else this.msg(`⭐ ${h.def.name} upgraded ${choice ? `${choice.icon} ${choice.name}` : key} to rank ${h.upgrades[key]}.`, 'info');
  }

  // Optional hero-only attack priority. Inspection never issues this command.
  // The hero does not chase: movement remains entirely player controlled.
  canFocusEnemy(h, enemy) {
    return !!h && !h.dead && !!enemy && !enemy.dead && enemy.hp > 0 && canShootEnemy(h, enemy)
      && dist2(h.x,h.z,enemy.x,enemy.z) < HERO_VISION_RADIUS ** 2
      && dist2(h.x,h.z,enemy.x,enemy.z) <= this.heroRange(h) ** 2
      && (!this.castleRelations || combatTarget(this, h, enemy.id) === enemy);
  }

  focusEnemy(player, id) {
    const h=this.heroes[player];
    if(!h || h.dead || !Number.isInteger(player))return;
    const enemy = combatTarget(this, h, id);
    if (id !== null && !this.canFocusEnemy(h, enemy)) return;
    // A new priority can interrupt a windup, never an already released shot.
    if (h.attack && h.attack.id !== id) cancelHeroAttack(h);
    // Rival inspection offers two distinct orders. Attack pursues, Focus
    // holds, even if the last order was a march rather than an attack.
    const rival = enemy && isRivalSpellTarget(this, h, enemy);
    // The computer uses focus to prioritize a target *during* its route.
    // Cancelling that route would restart its windup on every decision.
    const hold = rival && !this.computerSeats[player];
    if (hold || h.orderId != null || h.raidSeat != null || h.orderKind === 'stop') {
      h.orderKind = 'hold';
      h.orderX = h.orderZ = h.orderId = h.raidSeat = h.raidSite = null;
    }
    if (hold) { h.mx = h.mz = 0; h.moving = false; }
    h.focusId = id;
    h.target = enemy && !rival ? enemy : null;
    h.targetNest = null;
    h.retargetT = 0;
  }

  // Central command entry point — local input and remote co-op players both go
  // through here, so the sim stays deterministic under lockstep.
  exec(c, { record = true } = {}) {
    if (c?.t === 'doctrine') {
      if (resolveSiegeOrder(this, c) && record && this.inputLog) this.inputLog.push([this.steps, { ...c }]);
      return;
    }
    if (record && this.inputLog && !this.over && c && typeof c === 'object') this.inputLog.push([this.steps, JSON.parse(JSON.stringify(c))]);
    if(this.castleRelations && (this.over || !(this.castleRelations.alive & (1<<(c.p??0)))))return;
    if (this.conquest && (c.t === 'horder' || c.t === 'hhalt' || c.t === 'focus' || c.t === 'dodge'
      || c.t === 'cast' || (c.t === 'hdir' && (c.x || c.z)))) stopApproach(this.heroes[c.p ?? 0]);
    switch (c.t) {
      case 'expandBase':
        if (!this.castleCapture && !claimExpansion(this, c.p ?? 0, c.s)) this.emit({ type: 'deny' });
        break;
      case 'diplomacy':
        if (this.level.conquest) break;
        if(c.action==='offer' && this.hqFor(c.p) && this.hqFor(c.to) && offerCastleAlliance(this.castleRelations,c.p,c.to))
          this.msg('Diplomacy updated.','info');
        break;
      case 'hdir': { // hero movement input: direction + sprint flag
        const h = this.heroes[c.p || 0];
        if (h) {
          h.mx = c.x; h.mz = c.z; h.sprint = !!c.s;
          // A real stick direction cancels a click order. Sprint alone does not.
          if (c.x || c.z) { h.raidSeat=null;cancelHeroAttack(h); h.focusId=null; h.orderX = null; h.orderZ = null; h.orderKind = null; h.orderId = null; }
        }
        break;
      }
      case 'hhalt': {
        const h = this.heroes[c.p || 0];
        if (!h || h.dead || !['stop','hold'].includes(c.k)) break;
        // Hold allows attacks in place. Keep an in-range swing going even
        // on repeated presses. Stop and breaking off a siege still cancel.
        if (!this.conquest || c.k === 'stop' || h.attack?.building) cancelHeroAttack(h);
        h.raidSeat=null; h.orderKind=c.k; h.orderId=null; h.orderX=null; h.orderZ=null;
        h.mx=0; h.mz=0; h.moving=false; h.focusId=null; h.target=null; h.targetNest=null; h.retargetT=0;
        break;
      }
      case 'horder': {
        const h = this.heroes[c.p || 0];
        if (!h || h.dead) break;
        if(c.rival!=null){
          // Bind the actual site now. Losing a Keep must not redirect an
          // existing raid towards some other, potentially hidden outpost.
          const site = c.site ?? this.hqFor(c.rival)?.expansionSite ?? null;
          const b=c.k==='attack' && raidTarget(this,c.p,c.rival,true,site);
          if(!b)break;
          // Both rival seats point to the same Keep. Repeating Siege, even
          // through the partner's seat, must not restart a pending swing.
          if (!this.conquest || h.raidSeat == null || this.hqFor(h.raidSeat) !== b) cancelHeroAttack(h);
          h.raidSeat=c.rival;h.raidSite=site;h.target=null;h.targetNest=null;
          h.orderKind='attack';h.orderId=null;h.focusId=null;h.orderX=b.cx;h.orderZ=b.cz;h.mx=h.mz=0;break;
        }
        const size = this.map?.size || 512;
        const q = (n) => Math.round(Number(n) * 64) / 64;
        const x = q(c.x), z = q(c.z);
        if (!Number.isFinite(x) || !Number.isFinite(z)) break;
        if (this.castleRelations && c.k === 'attack' && c.id != null) {
          const target = combatTarget(this, h, c.id);
          if (!target || !canShootEnemy(h, target)) break;
        }
        const repeat = sameAttack(h,c,x,z,this.conquest);
        // An identical march must not rescan the guards or wind up sooner.
        // A held focus can still be cleared, and a pursuit tracks its target.
        if (this.conquest && repeat && c.id == null && h.focusId == null) break;
        // Confirming the current auto-attack starts pursuing its target
        // without restarting preparation. A different target starts fresh.
        const confirming = this.conquest && c.k === 'attack' && c.id != null
          && h.attack?.id === c.id && !h.attack.building && !h.attack.nest;
        if (!repeat && !confirming) cancelHeroAttack(h);
        h.raidSeat=h.raidSite=null;
        h.target=null; h.targetNest=null; h.retargetT=0;
        h.orderX = Math.max(0, Math.min(size - 0.01, x));
        h.orderZ = Math.max(0, Math.min(size - 0.01, z));
        h.orderKind = c.k === 'attack' ? 'attack' : 'move';
        h.orderId = h.orderKind === 'attack' && Number.isInteger(c.id) ? c.id : null;
        h.mx = 0; h.mz = 0;
        h.focusId = h.orderKind === 'attack' ? h.orderId : null;
        break;
      }
      case 'uorder': this.orderUnits(c); break;
      case 'cast':
        if (c.stepIn === true) {
          const h = this.heroes[c.p ?? 0];
          const ab = heroAbility(h?.def,c.slot);
          if (!this.conquest || !h || (c.id == null ? !fieldApproach(ab) : ab?.target !== 'enemy')) break;
          if (beginApproach(this, h, c.slot, c.id, c)) break;
        }
        this.castAbility(c.p ?? 0, c.slot ?? 0, c);
        break;
      case 'focus': this.focusEnemy(c.p ?? 0, c.id); break;
      case 'raise': this.orderRaise(c); break;
      case 'raiseGroup': this.orderRaiseGroup(c); break;
      case 'unraise': this.orderCancel(c); break;
      case 'heroUpgrade': this.upgradeHero(c.p || 0, c.key); break;
      case 'builderOrder': case 'builderPause': case 'builderReserve': case 'builderDoctrine': case 'builderZone': builderCommand(this,c); break;
      case 'callKeep': callKeep(this, c.p ?? 0, c.attack); break;
      case 'fieldOrder': issueFieldOrder(this,c.p ?? 0,c.site); break;
      case 'outpost': buildOutpost(this, c.p ?? 0, c.site, c.kind); break;
      case 'callPost': callPost(this,c.p ?? 0,c.site); break;
      case 'armyRally': if (this.conquest) this.setRally(c.x,c.z,c.p ?? 0,true); break;
      case 'rally': this.setRally(c.x,c.z,c.p || 0); break;
      case 'stance': this.setStance(c.s, c.p || 0); break;
      case 'restoreRuin': {
        const plot=this.plots.find(v=>v.id===c.id&&v.ruinSection),h=this.heroes[c.p??0];
        const rebuild=plot?.clickRebuild&&plot.ruined?this.plotAction(plot):null;
        if(!plot||!this._ownsPlot(c.p??0,plot)||(plot.tier&&rebuild?.mode!=='rebuild')||this.phase!=='live'||this.over||!h||h.dead)break;
        if(Math.hypot(h.x-plot.cx,h.z-plot.cz)>5){this.msg('Move closer to repair the ruins.','info');break;}
        const cost=rebuild?.cost??this.tierDef(plot,1).cost;
        if(this.goldFor(c.p??0)<cost){this.msg('Restoration requires '+cost+' gold.','info');break;}
        if(plot.work || plot.paid>0)break;
        this._creditSeat(c.p??0,-cost);this.stats.spent+=cost;if(rebuild)this._rebuildPlot(plot);else this._construct(plot);break;
      }
      case 'towerpri': this.cycleTowerPriority(c.p || 0,c.id??null); break;
      case 'setGate': setCastleGate(this,c.p,c.id,c.open);break;
      case 'reinforceDoor': reinforceDoor(this,c.p,c.id);break;
      case 'found':
        if(this.commanderBases && !this.castleCapture)this.foundCity(c.s,c.p||0);
        else this.claimTown(c.s,c.p||0);
        break;
      case 'drop': this.dropItem(c.p || 0, c.i ?? -1, c.key); break;
      case 'swapset': this.swapWeaponSet(c.p || 0); break;
      case 'dodge': this.dodgeRoll(c.p || 0, c.x, c.z); break;
      case 'blessing': this.chooseBlessing(c.p || 0, c.i ?? -1); break;
    }
  }

  heroDmg(h) {
    // Base damage comes from the WEAPON. Growth per level stays on the hero,
    // because levelling the character is not levelling the gun.
    const w = h.weapon || h.def;
    return (w.dmg + h.def.levelDmg * heroGrowthUnits(h.level)) * (1 + h.mods.dmg) * (1 + unitBuffMod(h,'damage'));
  }

  _restoreFieldMana(h, fraction) {
    if (!this.conquest || !h.def.mana) return;
    const state = spellState(h);
    state.mana = Math.min(h.def.mana, state.mana + fraction * h.def.mana);
  }

  addXp(h, amount) {
    if (!h || h.dead || h.level >= HERO_MAX_LEVEL) return;
    const oldLevel = h.level;
    const oldPoints = h.skillPoints || 0;
    h.xp += amount;
    while (h.level < HERO_MAX_LEVEL && h.xp >= xpForLevel(h.level)) {
      h.xp -= xpForLevel(h.level);
      h.level++;
      this._refreshHeroDerived(h);
      h.hp = h.maxHp; // full heal on level up
      this._restoreFieldMana(h, .25);
    }
    if (h.level > oldLevel) {
      this.emit({
        type: 'levelup', heroId: h.id, level: h.level, x: h.x, z: h.z,
        pointsEarned: Math.max(0, (h.skillPoints || 0) - oldPoints), skillPoints: h.skillPoints || 0,
      });
      if (!this.conquest) this.msg(`⭐ ${h.def.name} reached level ${h.level}!`, 'info');
    }
    if (h.level >= HERO_MAX_LEVEL) h.xp = 0;
  }

  _fadeSentinels(h) {
    for (const u of this.units) {
      if (u.dead || !u.temp || u.ownerHeroId !== h.id || u.key !== 'aaron_spirit') continue;
      u.dead = true;
      this.emit({ type: 'expire', x: u.x, z: u.z });
    }
    h._summonId = null;
  }

  // Shorten recoil or a formation offset along its own ray. Never cross
  // a wall just because the endpoint beyond it is walkable.
  _clearFieldOffset(origin, x, z, steps = 4) {
    for (let i = steps; i > 0; i--) {
      const scale = i / steps;
      const sx = simulationCoordinate(origin.x + scale * (x - origin.x));
      const sz = simulationCoordinate(origin.z + scale * (z - origin.z));
      if (this.clearStride(origin, sx, sz)) return [sx, sz];
    }
    return [origin.x, origin.z];
  }

  _spawnSentinel(h, stats, x, z) {
    if (this.conquest) [x, z] = this._clearFieldOffset(h, x, z);
    const u = this._spawnUnit('aaron_spirit', x, z, null,this.heroes.indexOf(h));
    const hp = Math.max(1, Math.round(stats.hp));
    const dmg = Math.max(1, Math.round(stats.dmg));
    u.def = { ...UNITS.aaron_spirit, hp, dmg };
    u.hp = hp;
    u.maxHp = hp;
    u.holdX = x;
    u.holdZ = z;
    u.temp = true;
    u.expireT = stats.dur;
    u.ownerHeroId = h.id;
    h._summonId = u.id;
    return u;
  }

  _isReliefTroop(unit) {
    return unit.temp && unit.key === 'ranger' && typeof unit.squadId === 'string' && unit.squadId.startsWith('relay:');
  }

  _deployRelaySquad(hero, { x, z, count, t }) {
    const seat = this.heroes.indexOf(hero);
    const stationed = this.stanceFor(seat) !== 'rally';
    for (const unit of this.units) {
      if (this._isReliefTroop(unit) && unit.ownerHeroId === hero.id && !unit.dead) {
        unit.dead = true;
        this.emit({ type: 'expire', x: unit.x, z: unit.z });
      }
    }
    const squadId = `relay:${hero.id}:${this.steps}`;
    for (let index = 0; index < count; index++) {
      const angle = 2 * Math.PI * index / count;
      const sx = x + Math.cos(angle) * 1.1, sz = z + Math.sin(angle) * 1.1;
      const spawn = this.conquest ? this._clearFieldOffset({x, z}, sx, sz)
        : this._safeTile(sx, sz) && this._walkLine(x, z, sx, sz) ? [sx, sz] : [x, z];
      const unit = this._spawnUnit('ranger', spawn[0], spawn[1], null, seat);
      unit.squadId = squadId;
      unit.squadIndex = index;
      unit.squadSize = count;
      unit.temp = true;
      unit.expireT = t;
      unit.ownerHeroId = hero.id;
      if (stationed) {
        unit.deck = null;
        unit.holdX = x;
        unit.holdZ = z;
      }
    }
  }

  castAbility(p = 0, slot = 0, input = {}) {
    if (!Number.isInteger(p) || p < 0) return;
    const h = this.heroes[p];
    if (!h || h.dead || (this.conquest && (unitBuffMod(h, 'stun') || tauntTarget(this, h)))) return;
    const ab = heroAbility(h.def, slot);
    if (!ab || ab.passive || !heroAbilityUnlocked(h, slot)) return;
    if (ab.spell) { if (!castSpell(this,h,slot,input)) this.emit({type:'deny'}); else cancelHeroAttack(h); return; }
    if (!ab.cast || (ab.cast === 'grenade' && (unitBuffMod(h, 'root') || (this.conquest && h.dodgeT > 0)))) return;
    if (abilityCooldown(h, slot) > 0) { this.emit({ type: 'deny' }); return; }
    const ranked = !!h.def.abilities;
    const r = ranked ? spellRank(h, slot) : abilityRank(h.level, h.upgrades) - 1;
    const cost = spellManaCost(h, slot);
    if (cost && spellState(h).mana < cost) {this.emit({type:'deny'});return;}
    cancelHeroAttack(h);
    if (cost) spellState(h).mana -= cost;
    const ultMult = ranked ? 1 : this.heroUltDamageMult(h);
    const cdBase = Array.isArray(ab.cd) ? ab.cd[Math.min(ab.cd.length - 1, r)] : ab.cd;
    setAbilityCooldown(h, slot, cdBase * Math.max(0.15, 1 - h.mods.cdr));

    const source = spellSource(h, ab, slot);
    const effect = { key: ab.key, slot };
    let target = h;
    switch (ab.cast) {
      case 'aoeDmg': {
        if (h.def.trait?.key === 'fault_charge') spellState(h).faultT = h.def.trait.duration;
        const r2 = ab.radius * ab.radius;
        // Earthfall has separate values for rivals and neutral guards.
        if (this.conquest && h.key === 'scott') for (const u of this.units) {
          if (u.dead || dist2(h.x,h.z,u.x,u.z)>r2 || !isRivalSpellTarget(this,h,u)) continue;
          const before = u.hp;
          this._damageUnit(u, ab.dmg[r], null, h, {spell:true});
          emitSpellHit(this, h, effect, u, before);
          if (!u.dead && u.hp < before) applyRivalSpellControl(u, h, ab.stun[r], 0, this.conquest);
        }
        for (const zb of this.zombies) {
          if (zb.dead) continue;
          if (dist2(h.x, h.z, zb.x, zb.z) <= r2) {
            if (ab.stun) zb.stunT = Math.max(zb.stunT || 0, ab.stun[r]);
            const before = zb.hp;
            this.damageZombie(zb, (ab.guardDmg || ab.dmg)[r] * ultMult, h.x, h.z, null, null, false, h);
            emitSpellHit(this, h, effect, zb, before);
          }
        }
        break;
      }
      case 'grenade': {
        // Vault recoils against the original facing while the charge pushes outward.
        const dirX = Math.sin(h.facing), dirZ = Math.cos(h.facing);
        const ox = h.x, oz = h.z;
        const bx = simulationCoordinate(h.x + dirX * (ab.range || 4), !this.conquest);
        const bz = simulationCoordinate(h.z + dirZ * (ab.range || 4), !this.conquest);
        const r2 = ab.radius * ab.radius;
        for (const zb of spellOpponents(this, h)) {
          if (zb.dead) continue;
          const d2v = dist2(bx, bz, zb.x, zb.z);
          if (d2v > r2 || (this.conquest && dodgeProtected(zb))) continue;
          const evadeChecked = this.conquest && isRivalSpellTarget(this, h, zb);
          if (evadeChecked && this._passiveEvade(zb)) continue;
          // The exact center has no outward vector. Use the direction of
          // the throw there so an accurate hit does not lose its shove.
          if (!zb.boss) {
            const d = Math.sqrt(d2v) || (this.conquest ? 0 : 1);
            const push = ab.knock[r] * (1 - d / (ab.radius + 0.001)) + 0.6;
            const nx = zb.x + (d ? (zb.x - bx) / d : dirX) * push;
            const nz = zb.z + (d ? (zb.z - bz) / d : dirZ) * push;
            if (this.conquest) [zb.x, zb.z] = this._clearFieldOffset(zb, nx, nz, 8);
            else if (this.map.isWalkable(nx | 0, nz | 0) && this.occ[(nz | 0) * this.map.size + (nx | 0)] === 0) {
              zb.x = nx; zb.z = nz;
            }
          }
          const before = zb.hp;
          if (isRivalSpellTarget(this, h, zb)) {
            applyRivalSpellControl(zb, h, ab.stun[r], 0, this.conquest);
            this._damageUnit(zb, ab.dmg[r] * ultMult, null, h, {spell:true, evadeChecked});
          } else {
            zb.stunT = Math.max(zb.stunT || 0, ab.stun[r]);
            this.damageZombie(zb, ab.dmg[r] * ultMult, bx, bz, null, null, false, h);
          }
          emitSpellHit(this, h, effect, zb, before);
        }
        if (this.conquest) {
          const hop = ab.hop || 3;
          [h.x, h.z] = this._clearFieldOffset(h, ox - dirX * hop, oz - dirZ * hop, 8);
          if (h.x !== ox || h.z !== oz) {
            h.spells.effects = h.spells.effects.filter(e => !e.channel);
            this.emit({ type:'stride', key:ab.key, ...source, fx:ox, fz:oz, x:h.x, z:h.z,
              radius:ab.radius, color:ab.color || h.def.trim });
          }
        } else for (let step = ab.hop || 3; step > 0.4; step -= 0.4) {
          const nx = ox - dirX * step, nz = oz - dirZ * step;
          if (this.map.isWalkable(nx | 0, nz | 0) && this.occ[(nz | 0) * this.map.size + (nx | 0)] === 0) {
            h.x = nx; h.z = nz;
            break;
          }
        }
        target = { x: bx, z: bz };
        this.emit({ type: 'grenade', ...source, fx: ox, fz: oz, tx: bx, tz: bz, r: ab.radius,
          ...(this.conquest ? { endX:h.x, endZ:h.z } : {}) });
        break;
      }
      case 'weave':
        // Shukuchi-style: invisible and fast, passing through the horde —
        // damage lands on everything Danny brushes (see _updateHeroOne).
        h.stealth = true;
        h.weaveT = ab.dur[r];
        h.weaveDmg = ab.dmg[r] * ultMult;
        h.weaveKey = (h.weaveKey || 0) + 1;
        if (this.conquest) h.weaveHits = [];
        this.emit({ type: 'stealth', ...source, x: h.x, z: h.z });
        break;
      case 'fortify': {
        // Turtle: an armor/thorns spike plus an instant taunt — anything close
        // forgets there is anyone else on the field for the duration.
        h.fortifyT = ab.dur[r];
        h.fortifyArmor = ab.armor[r];
        h.fortifyThorns = ab.thorns[r];
        tauntRivals(this, h, ab.radius || 7, h.fortifyT);
        const r2 = (ab.radius || 7) * (ab.radius || 7);
        for (const zb of this.zombies) {
          if (zb.dead) continue;
          if (dist2(h.x, h.z, zb.x, zb.z) <= r2) zb.targetU = h;
        }
        this.emit({ type: 'fortify', ...source, x: h.x, z: h.z, r: ab.radius || 7 });
        break;
      }
      case 'brew': {
        // John: an initial splash, then a lingering puddle that slows and
        // periodically staggers anything still standing in it (see _updateBrews).
        const r2 = ab.radius * ab.radius;
        for (const zb of this.zombies) {
          if (zb.dead) continue;
          if (dist2(h.x, h.z, zb.x, zb.z) > r2) continue;
          const before = zb.hp;
          this.damageZombie(zb, ab.dmg[r] * ultMult, h.x, h.z, null, null, false, h);
          emitSpellHit(this, h, effect, zb, before);
        }
        if (this.conquest) for (const u of this.units) {
          if (u.dead || dist2(h.x,h.z,u.x,u.z)>r2 || !isRivalSpellTarget(this,h,u)) continue;
          const before = u.hp;
          this._damageUnit(u, ab.dmg[r] * ultMult, null, h, {spell:true});
          emitSpellHit(this, h, effect, u, before);
        }
        this.brews.push({ x: h.x, z: h.z, r: ab.radius, t: ab.dur[r], slow: ab.slow[r], tickT: 0,
          ...(this.conquest ? { ownerSeat:p } : {}) });
        break;
      }
      case 'clone': {
        // Tiger: temporary copies of himself at reduced stats — real squad
        // units (so they use the same damage/snapshot path), tagged `temp`
        // with a lifespan, and exempt from XP/coin rewards on death like any
        // other non-hero unit.
        const count = ab.count[r];
        const dur = ab.dur[r];
        const mult = ab.statMult[r];
        const baseDmg = this.heroDmg(h);
        for (let i = 0; i < count; i++) {
          const a = (i / Math.max(1, count)) * Math.PI * 2;
          const x = h.x + Math.cos(a) * 1.4, z = h.z + Math.sin(a) * 1.4;
          const u = this._spawnUnit('tiger_clone', x, z, null,this.heroes.indexOf(h));
          const hp = Math.round(h.maxHp * mult);
          const hw = h.weapon || h.def;
          u.def = { ...UNITS.tiger_clone, hp, dmg: Math.round(baseDmg * mult * ultMult), range: hw.range, rof: hw.rof, speed: h.def.speed, color: h.def.color };
          u.hp = hp; u.maxHp = hp;
          u.holdX = x; u.holdZ = z;
          u.temp = true; u.expireT = dur; u.ownerHeroId = h.id;
        }
        this.emit({ type: 'clone', ...source, x: h.x, z: h.z, count });
        break;
      }
      case 'summon': {
        // One spirit sentinel. Recasting replaces every sentinel this hero owns.
        this._fadeSentinels(h);
        const dirX = Math.sin(h.facing), dirZ = Math.cos(h.facing);
        const sx = h.x + dirX * 1.6, sz = h.z + dirZ * 1.6;
        const { id, x, z } = this._spawnSentinel(h, { hp: ab.hp[r], dmg: ab.dmg[r] * ultMult, dur: ab.dur[r] }, sx, sz);
        this.emit({ type: 'summon', ...source, ...(this.conquest ? { x, z, spirits:[{ id, x, z }] } : { x:sx, z:sz }) });
        break;
      }
      case 'choir': {
        this._fadeSentinels(h);
        const dirX = Math.sin(h.facing), dirZ = Math.cos(h.facing);
        const sideX = dirZ, sideZ = -dirX;
        const spirits = [], recipients = this.conquest ? [] : null;
        for (const side of [-1.3, 1.3]) {
          const sx = h.x + dirX * 1.5 + sideX * side, sz = h.z + dirZ * 1.5 + sideZ * side;
          const { id, x, z } = this._spawnSentinel(h, { hp: ab.hp[r], dmg: ab.dmg[r] * ultMult, dur: ab.dur[r] }, sx, sz);
          if (this.conquest) spirits.push({ id, x, z });
        }
        const radius = ab.radius || 7;
        const heal = ab.heal[r];
        const r2 = radius * radius;
        for (const ally of this.units) {
          if (ally.dead || ally.hp <= 0 || !this.alliedUnits(h, ally)) continue;
          if (dist2(h.x, h.z, ally.x, ally.z) > r2) continue;
          healTarget(this, h, ally, heal, recipients);
        }
        this.emit({ type: 'summon', ...source, x: h.x, z: h.z, count: 2, ...(this.conquest ? { spirits } : {}) });
        this.emit({ type: 'mend', ...source, x: h.x, z: h.z, radius, color: 0xf0d060,
          ...(recipients?.length ? { recipients } : {}) });
        break;
      }
    }
    this.wakeZombies(h.x, h.z, 8);
    emitCast(this, h, ab, slot, target);
  }

  _updateHero(dt) {
    // Resolve incoming arrows first. Opposing attack orders then use
    // each other's positions before either has taken a step.
    const contacts = this.conquest ? new Map() : null;
    if (contacts) {
      for (const h of this.heroes) tickHeroProjectiles(this, h, dt, this.steps);
      // Apply all earned reactions, even if a simultaneous counter
      // already killed the responding hero. Earlier hits still interrupt
      // channels, and both deaths settle in the same volley below.
      if (this._counterHits) {
        const counters = this._counterHits;
        this._counterHits = null;
        for (const [target, damage, source, options] of counters) {
          this._damageUnit(target, damage, null, source, options);
        }
      }
      // Finish every due spell before any captain regenerates or moves.
      // Stuns from earlier ticks and incoming basic shots still interrupt.
      for (const h of this.heroes) {
        tickUnitBuffs(h, dt, true);
        tickAbilityCooldowns(h, dt, true);
      }
      updateConquestSpells(this, dt);
      // Both heroes get credit in a trade. Only survivors can earn XP,
      // regardless of which hit was visited first in this combat tick.
      const defeats = this._volleyDefeats;
      this._volleyDefeats = null;
      if (defeats) for (const [hero, source] of defeats) {
        // A nearby Oracle must survive the volley to gather essence, too.
        for (const witness of this.heroes) {
          if (!this.alliedUnits(witness, hero)) collectEssence(this, witness, hero);
        }
        this.msg(recordHeroDamage(this, hero, source) || hero.def.name + ' has fallen.', 'info');
      }
      for (const [seat,h] of this.heroes.entries()) if (h.spells?.approach) checkApproach(this,h,seat);
      for (const h of this.heroes) {
        if (h.dead || h.orderKind !== 'attack' || h.raidSeat != null) continue;
        const target = h.orderId != null ? combatTarget(this, h, h.orderId)
          : rivalContact(this, unitSeat(this, h), h.x, h.z, this.heroRange(h), h);
        if (target) contacts.set(h, { x: target.x, z: target.z, moving: target.hero && target.moving });
      }
    }
    for (const h of this.heroes) this._updateHeroOne(h, dt, contacts);
  }

  // Generic auto-cast proc infrastructure: any hero passive can carry a
  // `proc: { key, kind, every: [r1,r2,r3], amount: [r1,r2,r3] }` alongside its
  // stat `mods`, and it fires on its own timer once that passive is ranked up.
  // Aaron's Aegis Ward (a periodic shield on the nearest wounded ally) is the
  // first user; this stays hero-agnostic so a future passive can reuse it.
  _updateHeroProcs(h, dt) {
    const passives = h.def.passives || [];
    if (!passives.length) return;
    for (let i = 0; i < passives.length; i++) {
      const proc = passives[i].proc;
      if (!proc) continue;
      const rank = h.upgrades[`passive${i + 1}`] || 0;
      if (rank <= 0) continue;
      const r = rank - 1;
      h._procT = h._procT || {};
      const t = (h._procT[proc.key] ?? 0) - dt;
      if (t > 0) { h._procT[proc.key] = t; continue; }
      h._procT[proc.key] = proc.every[r];
      if (proc.kind === 'shield') this._procShield(h, proc.amount[r]);
    }
  }

  // Shields the most wounded living ally (hero or squad unit) within aura
  // range. Uses the shieldHp pool that _damageUnit soaks before HP.
  _procShield(h, amount) {
    const radius = this.heroAuraRadius(h);
    const r2 = radius * radius;
    let best = null, bestFrac = 0.97;
    for (const u of this.units) {
      if (u.dead || u === h || !this.alliedUnits(h, u)) continue;
      if (dist2(h.x, h.z, u.x, u.z) > r2) continue;
      const frac = u.hp / u.maxHp;
      if (frac < bestFrac) { bestFrac = frac; best = u; }
    }
    if (!best) return;
    grantShield(this, h, best, amount);
    this.emit({ type: 'shieldproc', x: best.x, z: best.z });
  }

  // John's Last Call: a lingering puddle that slows and periodically staggers
  // any zombie standing in it. Brew state is snapshotted because reconnecting
  // players and mid-game spectators must continue the same simulation.
  _updateBrews(dt) {
    if (!this.brews.length) return;
    const stagger = 1.4;
    for (const brew of this.brews) {
      brew.t = tickCombatTimer(brew.t, dt, this.conquest);
      brew.tickT = tickCombatTimer(brew.tickT ?? 0, dt, this.conquest);
      const pulse = brew.tickT <= 0;
      if (pulse) brew.tickT = stagger;
      const r2 = brew.r * brew.r;
      const brewer = this.conquest && this.heroes[brew.ownerSeat];
      if (brewer) for (const u of this.units) {
        if (u.dead || dodgeProtected(u) || dist2(brew.x,brew.z,u.x,u.z)>r2 || !isRivalSpellTarget(this,brewer,u)) continue;
        applyRivalSpellControl(u, brewer, pulse ? .35 : 0, 1 - brew.slow, this.conquest);
      }
      for (const zb of this.zombies) {
        if (zb.dead) continue;
        if (dist2(brew.x, brew.z, zb.x, zb.z) > r2) continue;
        if (brewer) slowGuard(zb, 1 - brew.slow, .5);
        else {
          zb.slowMul = Math.min(zb.slowMul ?? 1, brew.slow);
          zb.slowT = Math.max(zb.slowT || 0, 0.5);
        }
        if (pulse) zb.stunT = Math.max(zb.stunT || 0, 0.35);
      }
      if (pulse) this.emit({ type: 'brewzone', ...(brewer ? spellSource(brewer, brewer.def.ability, 0) : {}),
        x: brew.x, z: brew.z, r: brew.r });
    }
    if (this.brews.some((b) => b.t <= 0)) this.brews = this.brews.filter((b) => b.t > 0);
  }

  _commanderRevive(h) {
    const seat = unitSeat(this, h);
    const home = this.hqFor(seat);
    if (home) {
      if (this.level.conquest) {
        // Teammates return to separate tiles behind their shared Keep.
        const rear = home.cx < this.map.size / 2 ? -5 : 5;
        const at = this._reseat(home.cx + rear, home.cz + (seat % 2 ? 1.5 : -1.5), 3);
        if (at) return at;
      }
      return this._reseat(...this._keepStand(home)) || this._keepStand(home);
    }
    // A scout can die before founding. The global HQ may be a rival's
    // Keep. Try the seeded arrival, skipping approaches now held by rivals.
    const arrivals = castleScoutArrivals(this.map, this.nests, this.nodes, this.heroSetups.length, this.rngSeed, this.castleRelations?.sides);
    const hostile = this.buildings.filter(b => b.alive && (b.kind === 'hq' || b.expansionHall)
      && !seatAllied(this, seat, b.ownerSeat));
    for (let i = 0; i < arrivals.length; i++) {
      const at = this._reseat(...arrivals[(seat + i) % arrivals.length]);
      if (at && hostile.every(b => dist2(at[0], at[1], b.cx, b.cz) >= 18 ** 2)) return at;
    }
    return this._reseat(...arrivals[seat], 24) || this._frontierSpawnPoints(1)[0];
  }

  _updateHeroOne(h, dt, contacts = null) {
    if (!contacts) {
      tickHeroProjectiles(this, h, dt);
      tickUnitBuffs(h, dt);
      tickAbilityCooldowns(h, dt);
      updateSpells(this, h, dt);
    }
    if (h.dead) {
      h.raidSeat=null;cancelHeroAttack(h);
      // A roll can outlast its invulnerable frames. Conquest respawns
      // take longer than the cooldown and must never resume that slide.
      if (this.conquest) {
        h.dodgeT = h.dodgeIT = h.dodgeCd = 0;
        h.dodgeX = h.dodgeZ = 0;
      }
      h.focusId = h.target = h.targetNest = null;
      h.orderX = null; h.orderZ = null; h.orderKind = null; h.orderId = null;
      if (h.fallen) return; // out of lives — this fall is final
      h.reviveT = Math.max(0, h.reviveT - dt);
      if (h.reviveT <= 0) {
        h.dead = false;
        h.hp = h.maxHp;
        this._restoreFieldMana(h, .35);
        // Revive on guaranteed ground: first free ring tile around the Keep
        // or at the latest Labyrinth checkpoint. Never use an unchecked fixed
        // offset that can land inside crag, water, or a fresh wall.
        if (this.mode === 'labyrinth' && this.checkpoint) {
          const at = this._walkableNear(this.checkpoint.x, this.checkpoint.z);
          h.x = at.x; h.z = at.z;
        } else if (this.castleCapture || this.hqFor(this.heroes.indexOf(h))) {
          const at = this.commanderBases ? this._commanderRevive(h) : this._keepStand(this.hq);
          h.x = at[0]; h.z = at[1];
        } else {
          const [sx, sz] = this._frontierSpawnPoints(1)[0]; h.x = sx; h.z = sz;
        }
        this.units.push(h);
        this.emit({ type: 'revive', heroId: h.id, x: h.x, z: h.z });
        this.msg(`${h.def.icon} ${h.def.name} has returned to the fight!`, 'info');
      }
      return;
    }
    if (h.dodgeCd > 0) h.dodgeCd = tickCombatTimer(h.dodgeCd, dt, this.conquest);
    const regen = h.def.regen + 0.25 * (h.level - 1) + h.mods.regen;
    h.hp = Math.min(h.maxHp, h.hp + regen * dt);
    // hasteT/hasteMult decay centrally in _updateUnits (it walks every unit,
    // heroes included, once per tick — decrementing it here too would burn it
    // twice as fast).

    // Turtle's Last Stand: armor/thorns spike expires on its own clock.
    if (h.fortifyT > 0) {
      h.fortifyT = tickCombatTimer(h.fortifyT, dt, this.conquest);
      if (h.fortifyT <= 0) { h.fortifyT = 0; h.fortifyArmor = 0; h.fortifyThorns = 0; }
    }

    // Aaron's Aegis Ward (and any future proc-style passive) ticks here.
    this._updateHeroProcs(h, dt);

    // The Weave: while it lasts, cut everything brushed against (once per cast).
    if (h.weaveT > 0) {
      h.weaveT = this.conquest ? tickCombatTimer(h.weaveT, dt, true) : h.weaveT - dt;
      const tag = h.id + ':' + h.weaveKey;
      // A caster-owned list survives a reconnect and two simultaneous
      // Weaves cannot overwrite each other's marks on a shared target.
      const hits = this.conquest ? (h.weaveHits ??= []) : null;
      for (const zb of this.conquest ? spellOpponents(this,h) : this.zombies) {
        if (zb.dead || (hits ? hits.includes(zb.id) : zb._weaveTag === tag)) continue;
        if (dist2(h.x, h.z, zb.x, zb.z) <= 1.8) {
          if (hits) hits.push(zb.id);
          else zb._weaveTag = tag;
          if (this.conquest && isRivalSpellTarget(this,h,zb)) {
            if (!this._damageUnit(zb, h.weaveDmg, null, h, {spell:true})) continue;
          } else this.damageZombie(zb, h.weaveDmg, h.x, h.z, null, null, false, h);
          this.emit({ type:'weavehit', x:zb.x, z:zb.z,
            ...(this.conquest ? { ...spellSource(h, h.def.ability, 0), targetId:zb.id } : {}) });
        }
      }
      if (h.weaveT <= 0 && h.stealth) {
        h.stealth = false;
        h.weaveHits = null;
        primeAmbush(h);
      }
    }

    // Direct WASD movement (Thronefall-style): slide along blockers, pass
    // gates. `moving` tracks ACTUAL movement — pressing into a building counts
    // as standing, so nuzzling a structure funds its upgrade.
    const baseSpeed = spellMoveSpeed(h) * h.def.speed * (1 + 0.025 * (h.level - 1)) * (1 + h.mods.speed);
    // A roll owns the hero for its duration: it ignores the movement keys, so
    // the commitment is real and a peer cannot steer it differently mid-roll.
    if (h.dodgeT > 0) {
      cancelHeroAttack(h);
      h.dodgeT = Math.max(0, h.dodgeT - dt);
      h.dodgeIT = Math.max(0, (h.dodgeIT || 0) - dt);
      const x = h.x, z = h.z, goal = this._conquestMoveGoal(h);
      h.moving = this._moveActor(h, h.dodgeX || 0, h.dodgeZ || 0, baseSpeed * DODGE_SPEED, dt);
      // Rolling past a short Move must not pull us back on landing. Only
      // finish a goal actually crossed, preserving detours and fresh orders.
      if (goal && h.moving) {
        const [tx, tz] = goal;
        const dx = h.x - x, dz = h.z - z;
        const t = clamp(((tx - x) * dx + (tz - z) * dz) / (dx * dx + dz * dz || 1), 0, 1);
        if (dist2(tx, tz, x + dx * t, z + dz * t) <= (CONQUEST_MOVE_STOP + 1e-6) ** 2) {
          h.orderKind = h.orderX = h.orderZ = null;
        }
      }
      h.facing = Math.atan2(h.dodgeX || 0, h.dodgeZ || 0);
      return;
    }
    const forced = tauntTarget(this, h);
    if (forced) {
      this._approachTaunter(h, forced, baseSpeed, dt);
    } else if (h.mx !== 0 || h.mz !== 0) {
      const len = Math.hypot(h.mx, h.mz) || 1;
      // Thronefall gallop rule: sprint only at full health.
      const canSprint = h.sprint && h.hp >= h.maxHp - 0.5;
      const spd = baseSpeed * (canSprint ? 1.5 : 1)
        * (h.weaveT > 0 ? h.def.ability.speed || 1.5 : 1);
      h.moving = this._moveActor(h, h.mx / len, h.mz / len, spd, dt);
      h.facing = Math.atan2(h.mx, h.mz);
    } else if (this.conquest && h.spells?.approach) {
      stepApproach(this,h,baseSpeed,dt);
    } else if (h.orderX != null && h.orderZ != null) {
      this._followHeroOrder(h, baseSpeed, dt, contacts);
    } else {
      h.moving = false;
    }
  }

  _approachTaunter(unit, target, speed, dt) {
    const dx = target.x - unit.x, dz = target.z - unit.z;
    const distance = Math.hypot(dx, dz);
    const reach = unit.hero ? this.heroRange(unit) : unit.def.range;
    unit.facing = Math.atan2(dx, dz);
    unit.moving = distance > reach && this._moveActor(unit, dx / distance, dz / distance, speed, dt, target.x, target.z);
  }

  // Click orders. The destination is part of the snapshot, so every peer
  // walks the same line. Pursuit ends on death, lost sight or an alliance.
  _followHeroOrder(h, baseSpeed, dt, contacts = null) {
    const precise = this.conquest && h.orderKind === 'move';
    let tx = h.orderX, tz = h.orderZ, stop = precise ? CONQUEST_MOVE_STOP : 0.45, trailing = false, localStep = false;
    // During Weave the ranged attack is unavailable. Pass through ordinary
    // contacts and close to cutting distance on an explicit pursuit.
    const weaving = this.conquest && h.weaveT > 0;
    if(h.raidSeat!=null){
      const b=raidTarget(this,this.heroes.indexOf(h),h.raidSeat,false,h.raidSite);
      if(!b){h.raidSeat=null;h.orderKind=null;h.orderX=h.orderZ=null;h.moving=false;return;}
      tx=b.cx;tz=b.cz;stop=this.heroRange(h)+b.size*(this.conquest ? .5 : .48);
    }else if (!weaving && h.orderKind === 'attack' && h.orderId == null) {
      const range = this.heroRange(h);
      if (this.castleRelations) {
        const p = unitSeat(this, h);
        if (contacts ? contacts.get(h) : rivalContact(this, p, h.x, h.z, range, h)) {
          h.moving = false;
          return;
        }
      }
      // Unit targeting already chose between the hive and its guards. Keep
      // the original ground order while firing, then march on when it falls.
      // Labyrinth can have shielded nests and Daily has its own replay rules.
      const nest = h.targetNest;
      if (nest?.alive && !nest.offMap && this.mode !== 'labyrinth' && this.mode !== 'daily'
        && dist2(h.x, h.z, nest.x, nest.z) < Math.min(HERO_VISION_RADIUS, range + 2.5) ** 2) {
        h.moving = false;
        return;
      }
      const target = this.zombies.filter(z => !z.dead && z.hp > 0 && canShootEnemy(h, z) && dist2(h.x,h.z,z.x,z.z) <= range*range)
        .sort((a,b) => dist2(h.x,h.z,a.x,a.z)-dist2(h.x,h.z,b.x,b.z) || a.id-b.id)[0];
      if (target) { h.target=target; h.targetNest=null; h.moving=false; return; }
    }
    if (h.orderKind === 'attack' && h.orderId != null) {
      const target = combatTarget(this, h, h.orderId);
      if (!target || !canShootEnemy(h, target)) {
        cancelHeroAttack(h);
        h.orderX = null; h.orderZ = null; h.orderKind = null; h.orderId = null;
        h.focusId = null;
        h.moving = false;
        return;
      }
      const position = contacts?.get(h) || target;
      tx = position.x; tz = position.z;
      const reach = this.heroRange(h);
      stop = weaving ? 1 : isRivalSpellTarget(this, h, target) ? reach : Math.max(1.15, reach * .86);
      // Chase a moving opponent slightly inside reach. Braking exactly
      // at the edge lets a runner break every wind-up with one ordinary
      // step, even when the attacker is much faster. Sample both seats
      // before movement. A stationary hero never pulls us closer.
      if (this.conquest && !weaving && (!target.hero || position.moving)) {
        trailing = true;
        stop = Math.min(stop, reach - .3);
      }
    } else if (this.conquest && h.raidSeat == null) {
      // Leave the command intact for Attack reissues and save/restore.
      const slot = !weaving && h.orderKind === 'attack' && postApproachGoal(this, h, tx, tz);
      if (slot) { [tx, tz] = slot; stop = .18; localStep = true; }
      else [tx, tz] = nearestConquestGround(this, h, tx, tz);
    }
    const dx = tx - h.x, dz = tz - h.z;
    const dist = Math.hypot(dx, dz);
    if (dist <= stop + (trailing || precise ? 1e-6 : 0)) {
      if (h.orderKind === 'attack' && h.orderId != null) h.focusId = h.orderId;
      else if(h.raidSeat==null){ h.orderX = null; h.orderZ = null; h.orderKind = null; h.orderId = null; }
      h.moving = false;
      if (dist > 0.05) h.facing = Math.atan2(dx, dz);
      return;
    }
    // The short passing step already has a clear swept path. Don't build
    // a new distance field at each intermediate point along a moving ally.
    const localReach = localStep ? 0 : this._fieldReach(h, tx, tz, false);
    const reach = localReach < 0 ? this._fieldReach(h, tx, tz, true) : localReach;
    if (reach < 0) {
      h.orderX = null; h.orderZ = null; h.orderKind = null; h.orderId = null;
      h.focusId = null;
      h.moving = false;
      return;
    }
    const canSprint = h.sprint && h.hp >= h.maxHp - 0.5;
    let spd = baseSpeed * (canSprint ? 1.5 : 1)
      * (h.weaveT > 0 ? h.def.ability?.speed || 1.5 : 1);
    // Match the last stride to the gap for a smooth pursuit and for Move
    // clicks shorter than a single step, including while buffed or sprinting.
    if ((trailing || precise) && dt > 0) spd = Math.min(spd, (dist - stop) / dt / Math.max(.01, 1 + unitBuffMod(h, 'speed')));
    const x0 = h.x, z0 = h.z;
    h.moving = this._moveActor(h, dx / dist, dz / dist, spd, dt, localStep ? null : tx, localStep ? null : tz);
    const sx = h.x - x0, sz = h.z - z0;
    h.facing = (sx || sz) ? Math.atan2(sx, sz) : Math.atan2(dx, dz);
  }

  // Shared friendly movement: walkable check + axis slide, gates passable.
  _moveActor(a, dx, dz, speed, dt, gx = null, gz = null, laneWaypoint = false) {
    if (this.castleRelations && (unitBuffMod(a, 'stun') || unitBuffMod(a, 'root'))) return false;
    const step = speed * (1 + unitBuffMod(a,'speed')) * dt;
    if (a.def?.air) {
      const limit = this.map.size - 0.5;
      const x = Math.max(0.5, Math.min(limit, a.x + dx * step));
      const z = Math.max(0.5, Math.min(limit, a.z + dz * step));
      const moving = x !== a.x || z !== a.z;
      a.x = x; a.z = z;
      return moving;
    }

    // A held direction still slides. A click order names a goal, so the hero
    // uses the same walk-distance field as a squad and goes around the wall.
    const directHero = a.hero && gx == null;
    // If somehow inside a building footprint, any walkable step out is legal.
    const occupied = this.occ[(a.z | 0) * this.map.size + (a.x | 0)];
    // A hero on a rampart walk stands on a wall tile by right: the walk has its
    // own step rule (rampart.js) — along the segment, or down its own ramps.
    const walk = a.hero ? rampartLayer(this) : null;
    const fromK = (a.z | 0) * this.map.size + (a.x | 0);
    const decked = !!walk && deckSegment(this, a) >= 0;
    const trapped = !decked && ((occupied > 0 && !this.gateIds.has(occupied))
      || !this.map.isWalkable(a.x | 0, a.z | 0));
    const pass = (x, z) => {
      if (walk && !trapped) {
        const tx = x | 0, tz = z | 0;
        return tx >= 0 && tz >= 0 && tx < walk.N && tz < walk.N && rampartStep(this, walk, fromK, tz * walk.N + tx);
      }
      if (!this.map.isWalkable(x | 0, z | 0)) return false;
      if (trapped) return true;
      const id = this.occ[(z | 0) * this.map.size + (x | 0)];
      if (!(id === 0 || this.gateIds.has(id))) return false;
      // A stair climber is allowed onto the slope. Everyone else stays off the solid.
      if (!a.deck && groundBlocked(this, x, z)) return false;
      return true;
    };
    // Use the exact swept segment for heroes as well as squads. Requiring
    // BOTH neighbour cells for every diagonal endpoint crossing rejected
    // legal off-centre turns that the path planner had accepted, producing
    // an endless forward/backward oscillation at corners.
    const canStep = (x,z) => pass(x,z) && segOpen(a.x,a.z,x,z,(tx,tz)=>pass(tx+.5,tz+.5));
    // Standing in rock or inside a footprint (a wall raised on top of us, a
    // doorstep on a cliff lip): walk straight to the nearest open tile first.
    // Sliding about inside the footprint used to pin squads in wall tiles.
    if (trapped && !directHero && !this._safeTile(a.x, a.z)) {
      const seat = this._reseat(a.x, a.z, 4);
      if (seat) {
        const cx = seat[0] - a.x, cz = seat[1] - a.z, c = Math.hypot(cx, cz);
        if (c > 1e-3) { const k = Math.min(step, c) / c; a.x += cx * k; a.z += cz * k; return true; }
      }
    }
    const nx = a.x + dx * step, nz = a.z + dz * step;
    // A nearby goal can still require a detour outside the local window.
    // A failed local flood is not proof that no route exists. Share the cached
    // whole-map field in that case (Widow Bluff escort across the cliff).
    const far = gx != null && (Math.max(Math.abs(gx - a.x), Math.abs(gz - a.z)) > 34
      || (!directHero && this._fieldReach(a, gx, gz) < 0));
    // Keep the planned detour until the entire direct line is clear. Looking
    // only six tiles ahead made a returning escort turn toward the cliff again
    // as soon as it stepped away from it, endlessly undoing its own detour.
    if (gx != null && !directHero && !trapped) {
      // A lane route already supplies intermediate waypoints. Its formation
      // slot is not the route destination; keep the established local steering.
      const L = Math.hypot(gx - a.x, gz - a.z), M = laneWaypoint ? Math.min(L, 6) : L;
      const open = L < 1e-3 || segOpen(a.x, a.z, a.x + (gx - a.x) / L * M, a.z + (gz - a.z) / L * M,
        (x, z) => pass(x + 0.5, z + 0.5));
      if (!open || far) {
        const fd = this._fieldDir(a, gx, gz, far);
        if (fd) {
          const ex = a.x + fd[0] * step, ez = a.z + fd[1] * step;
          if (canStep(ex, ez)) { a.x = ex; a.z = ez; return true; }
        }
      }
    }
    if (canStep(nx, nz)) { a.x = nx; a.z = nz; return true; }
    // Everyone but a player-steered hero first plans a short way round
    // (a building corner, a cliff notch, a hold point on the far side of a
    // house) — plain axis-sliding there flip-flops against the detour.
    if (!directHero) {
      // With a known destination, descend a walk-distance field to it (it
      // knows the way between houses and round crags); otherwise plan a
      // short way round along the heading.
      const det = (gx != null && !trapped && this._fieldDir(a, gx, gz, far))
        || this._detour(a.x, a.z, dx, dz, (x, z) => pass(x + 0.5, z + 0.5));
      if (det) {
        const ex = a.x + det[0] * step, ez = a.z + det[1] * step;
        if (canStep(ex, ez)) { a.x = ex; a.z = ez; return true; }
      }
    }
    // Slide along the obstacle — only on an axis we really move along; a
    // near-zero "slide" used to report progress while pressed flat on a wall.
    if (Math.abs(dx) > 0.2 && pass(nx, a.z)) { a.x = nx; return true; }
    if (Math.abs(dz) > 0.2 && pass(a.x, nz)) { a.z = nz; return true; }
    // Pinned against a corner with a known way round: drift to the middle
    // of our own tile, from where the field's straight lines are clear.
    if (gx != null && !directHero && !trapped) {
      const cx = (a.x | 0) + 0.5 - a.x, cz = (a.z | 0) + 0.5 - a.z, c = Math.hypot(cx, cz);
      if (c > 0.05) {
        const k = Math.min(step, c) / c;
        a.x += cx * k; a.z += cz * k;
        return true;
      }
    }
    return false;
  }

  // Walk-distance field to one goal tile over ground a squad can use (open
  // or a gate), in a window round the goal. A pure function of the map and
  // the occupancy grid — memoised by goal tile and occupancy stamp, never
  // snapshotted, so restore and lockstep replay stay exact.
  // `full` floods the whole map instead of the planner's window — used only
  // for a route's destination (a handful of distinct tiles), never per
  // waypoint, so the cost stays a few floods per building change.
  _goalField(gx, gz, full = false, climber = false) {
    const N = this.map.size, R = 36;
    const walk = climber ? rampartLayer(this) : null;
    const W = full ? N : R * 2 + 1;
    const cx = Math.max(0, Math.min(N - 1, gx | 0)), cz = Math.max(0, Math.min(N - 1, gz | 0));
    const stamp = this._occStamp || 0;
    if (!this._goalFields || this._goalStamp !== stamp) { this._goalFields = new Map(); this._goalStamp = stamp; }
    const key = cz * N + cx + (full ? N * N : 0) + (walk ? 2 * N * N : 0);
    let f = this._goalFields.get(key);
    if (f) return f;
    const ox = full ? 0 : cx - R, oz = full ? 0 : cz - R;
    const d = new Int16Array(W * W).fill(-1);
    const q = new Int32Array(W * W);
    const occ = this.occ;
    // Ground fields sample tile centers, just like the horde and exit fields.
    // Reuse their stair mask until occupancy changes. Climbers use deck edges.
    const ramps = walk ? null : this._rampSolids();
    const pass = walk
      ? (x, z) => x >= 0 && z >= 0 && x < N && z < N && rampartStand(this, walk, z * N + x)
      : (x, z) => x >= 0 && z >= 0 && x < N && z < N && this.map.isWalkable(x, z)
        && (occ[z * N + x] === 0 || this.gateIds.has(occ[z * N + x]))
        && !ramps[z * N + x];
    // A climber's field follows the rampart step rule: the walk joins the
    // ground only at its ramps. Flood from the goal, so test the step INTO c.
    const edge = walk ? (x0, z0, x1, z1) => rampartStep(this, walk, z0 * N + x0, z1 * N + x1) : null;
    let head = 0, tail = 0;
    // Seed the goal, or, when it sits in a building or on rock, the open
    // ground hugging it.
    for (let r = 0; r <= 3 && tail === 0; r++) {
      for (let dz = -r; dz <= r; dz++) for (let dx = -r; dx <= r; dx++) {
        if (Math.max(Math.abs(dx), Math.abs(dz)) !== r) continue;
        const x = cx + dx, z = cz + dz;
        if (!pass(x, z)) continue;
        const c = (z - oz) * W + (x - ox);
        if (d[c] < 0) { d[c] = 0; q[tail++] = c; }
      }
    }
    while (head < tail) {
      const c = q[head++];
      const lx = c % W, lz = (c / W) | 0;
      for (let k = 0; k < 4; k++) {
        const nx = lx + DETOUR_DIRS[k * 2], nz = lz + DETOUR_DIRS[k * 2 + 1];
        if (nx < 0 || nz < 0 || nx >= W || nz >= W) continue;
        const nc = nz * W + nx;
        if (d[nc] >= 0 || !pass(ox + nx, oz + nz)) continue;
        if (edge && !edge(ox + nx, oz + nz, ox + lx, oz + lz)) continue;
        d[nc] = d[c] + 1;
        q[tail++] = nc;
      }
    }
    f = { ox, oz, W, d, pass, edge };
    // Large Survival and Long Siege armies use hundreds of target tiles. Keep those
    // windows warm between occupancy changes (~4 MiB for 384 local fields).
    // Returning bot armies can cycle through 120+ distinct defense tiles.
    // A smaller FIFO evicts every field just before the next squad reuses it.
    // At 384², 160 full fields retain at most 45 MiB of distance arrays.
    const limit = this.mode === 'survival' || this.ironRain?.longSiege ? 384
      : isCastleBotMatch(this) ? 160 : 97;
    if (this._goalFields.size >= limit) this._goalFields.delete(this._goalFields.keys().next().value);
    this._goalFields.set(key, f);
    return f;
  }

  // Walk distance from the actor's tile to a goal: -2 outside the planner's
  // window (unknown), -1 cut off, else tiles.
  _fieldReach(a, gx, gz, full = false) {
    if (this.conquest) gx = approachColumn(a.x, gx);
    const f = this._goalField(gx, gz, full, !!a.hero);
    const lx = (a.x | 0) - f.ox, lz = (a.z | 0) - f.oz;
    if (lx < 0 || lz < 0 || lx >= f.W || lz >= f.W) return -2;
    return f.d[lz * f.W + lx];
  }

  // Heading down a goal field from an actor's tile; null when the actor is
  // outside the window or cut off from the goal.
  _fieldDir(a, gx, gz, full = false) {
    if (this.conquest) gx = approachColumn(a.x, gx);
    const f = this._goalField(gx, gz, full, !!a.hero);
    const at = (x, z) => {
      const lx = x - f.ox, lz = z - f.oz;
      return lx < 0 || lz < 0 || lx >= f.W || lz >= f.W ? -1 : f.d[lz * f.W + lx];
    };
    let x = a.x | 0, z = a.z | 0;
    let here = at(x, z);
    if (here <= 0) return null;
    // Greedy descent a few tiles; aim at the furthest one in plain line.
    let aimX = null, aimZ = null;
    for (let step = 0; step < 4; step++) {
      let bx = 0, bz = 0, bd = here;
      for (let k = 0; k < 8; k++) {
        const ox = DETOUR_DIRS[k * 2], oz = DETOUR_DIRS[k * 2 + 1];
        const v = at(x + ox, z + oz);
        if (v < 0 || v >= bd) continue;
        if (ox && oz && (!f.pass(x + ox, z) || !f.pass(x, z + oz))) continue;
        if (f.edge && (!f.edge(x, z, x + ox, z + oz) || (ox && oz && (!f.edge(x, z, x + ox, z) || !f.edge(x, z, x, z + oz))))) continue;
        bd = v; bx = ox; bz = oz;
      }
      if (!bx && !bz) break;
      x += bx; z += bz; here = bd;
      const px = x + 0.5, pz = z + 0.5;
      // Every tile the segment touches must be open (grid traversal, not
      // sampling): sampled checks clipped blocked corners right beside the
      // actor and aimed it into a notch wall.
      const open = segOpen(a.x, a.z, px, pz, f.pass);
      if (!open && aimX != null) break;
      if (f.edge && aimX != null) break; // a climber aims one tile ahead: the step rule is per tile
      aimX = px; aimZ = pz;
      if (here === 0) break;
    }
    if (aimX == null) return null;
    const ddx = aimX - a.x, ddz = aimZ - a.z, L = Math.hypot(ddx, ddz);
    return L < 1e-3 ? null : [ddx / L, ddz / L];
  }

  // True when the straight line between two points crosses only walkable
  // ground (buildings ignored — the horde chews those).
  _walkLine(x0, z0, x1, z1) {
    const d = Math.hypot(x1 - x0, z1 - z0);
    const n = Math.ceil(d / 0.5);
    for (let i = 1; i < n; i++) {
      const t = i / n;
      if (!this.map.isWalkable((x0 + (x1 - x0) * t) | 0, (z0 + (z1 - z0) * t) | 0)) return false;
    }
    return true;
  }

  // Local planner for a wedged walker: breadth-first over the tiles within
  // DETOUR_R, pick the reached tile closest to a point well along the wanted
  // heading, and return the heading to the next tile on the way there.
  // Stateless and RNG-free, so snapshot/restore and lockstep stay exact.
  _detour(x0, z0, dx, dz, passTile) {
    const R = 10, W = R * 2 + 1;
    const N = this.map.size;
    const sx = x0 | 0, sz = z0 | 0;
    const gx = x0 + dx * (R + 4), gz = z0 + dz * (R + 4);
    if (!this._detourPrev) { this._detourPrev = new Int16Array(W * W); this._detourQ = new Int16Array(W * W); }
    const prev = this._detourPrev, q = this._detourQ;
    prev.fill(-2);
    const c0 = R * W + R;
    prev[c0] = -1;
    let head = 0, tail = 0, best = -1;
    // Demand real progress: a tile barely nearer than where we stand is the
    // local-minimum jiggle against a crag, not a way round it.
    let bestD = Math.max(0, Math.hypot(x0 - gx, z0 - gz) - 1.5) ** 2;
    q[tail++] = c0;
    while (head < tail) {
      const c = q[head++];
      const lx = c % W, lz = (c / W) | 0;
      for (let k = 0; k < 8; k++) {
        const ox = DETOUR_DIRS[k * 2], oz = DETOUR_DIRS[k * 2 + 1];
        const nx = lx + ox, nz = lz + oz;
        if (nx < 0 || nz < 0 || nx >= W || nz >= W) continue;
        const nc = nz * W + nx;
        if (prev[nc] !== -2) continue;
        const tx = sx + nx - R, tz = sz + nz - R;
        if (tx < 0 || tz < 0 || tx >= N || tz >= N || !passTile(tx, tz)) continue;
        if (ox && oz && (!passTile(sx + lx - R + ox, sz + lz - R) || !passTile(sx + lx - R, sz + lz - R + oz))) continue;
        prev[nc] = c;
        q[tail++] = nc;
        const d = (tx + 0.5 - gx) ** 2 + (tz + 0.5 - gz) ** 2;
        if (d < bestD) { bestD = d; best = nc; }
      }
    }
    if (best < 0) return null;
    // Walk back to the first step and aim at its centre (aiming further
    // ahead cuts the very corner we are wedged on). Look one step further
    // only when the straight line there is open tile-for-tile.
    let c = best, path = [];
    while (c !== c0 && c >= 0) { path.push(c); c = prev[c]; }
    let step = path[path.length - 1] ?? best;
    if (path.length > 1) {
      const s2 = path[path.length - 2];
      const ax = sx + (s2 % W) - R + 0.5, az = sz + ((s2 / W) | 0) - R + 0.5;
      let open = true;
      for (let i = 1; i <= 6 && open; i++) {
        const t = i / 6;
        open = passTile((x0 + (ax - x0) * t) | 0, (z0 + (az - z0) * t) | 0);
      }
      if (open) step = s2;
    }
    const wx = sx + (step % W) - R + 0.5, wz = sz + ((step / W) | 0) - R + 0.5;
    const ddx = wx - x0, ddz = wz - z0, L = Math.hypot(ddx, ddz);
    if (L < 1e-3) return null;
    return [ddx / L, ddz / L];
  }

  // ---------- zombies ----------

  // Later maps hit harder only after Threat is up, and the bonus is derived
  // from the clock rather than baked into the zombie. Baking it at spawn
  // made a restored horde disagree with the live one: the save does not
  // record each body's birth threat.
  _zombieDmg(zb) {
    if (zb.boss) return zb.def.dmg;
    return zb.def.dmg * hordeDamageScale(this.level, this.mode, this.threat);
  }

  _spawnZombie(type, x, z, aggro, wave = false) {
    const d = ZOMBIES[type];
    if (!d) return null;
    const zb = {
      id: this.nextId++, type, def: d, x, z,
      hp: d.hp, maxHp: d.hp,
      state: aggro ? AGGRO : IDLE,
      dirX: 0, dirZ: 0, timer: this.rng() * 4,
      atkT: 0, targetU: null, phase: this.rng() * Math.PI * 2,
      wave, hitFlash: 0, route: null, routeI: 0, frenzy: 0,
    };
    if (this.dailyMods?.has('thick_hide')) {
      zb.hp = Math.round(d.hp * 1.25);
      zb.maxHp = zb.hp;
    }
    if (this.dailyMods?.has('long_stride')) zb.stride = 1.12;
    if (type === 'breaker') zb.armor = 0.22;
    if (!this._restoring && !d.air) {
      const seat = this._clearSpawn(x, z);
      if (seat) { zb.x = seat[0]; zb.z = seat[1]; }
    }
    this.zombies.push(zb);
    return zb;
  }

  _spawnBoss(nestId, approach = null) {
    if (this.boss) return;
    const B = this.nightBossDef();
    this.bossDef = B;
    const nest = nestId != null ? this.nests[nestId] : null;
    // The labyrinth's champion rises from a razed chamber; everywhere else a
    // dead nest cannot spawn and the boss walks in from the rim.
    const fromNest = nest && (nest.alive || this.level.castleFlagship || this.mode === 'labyrinth');
    const throne = this.mode === 'labyrinth' ? this.map.labyrinthLayout?.boss : null;
    let [x, z] = throne ? [throne.x + 0.5, throne.z + 0.5]
      : approach ? [approach.x, approach.z] : fromNest ? [nest.x, nest.z] : this._edgeSpawnPoint();
    for (let r = 0; !approach && r < 12; r++) {
      if (this.map.isWalkable((x | 0) + r, z | 0)) { x = (x | 0) + r; break; }
      if (this.map.isWalkable((x | 0) - r, z | 0)) { x = (x | 0) - r; break; }
    }
    this.bossSpawnT = this.time;
    const def = {
      hp: Math.round(B.hp * this.diff.mult), dmg: B.dmg, speed: B.speed, chase: B.chase,
      color: B.color, scale: B.scale, score: B.score,
    };
    const zb = {
      id: this.nextId++, type: 'boss', def, x, z,
      hp: def.hp, maxHp: def.hp,
      state: AGGRO, dirX: 0, dirZ: 0, timer: 0,
      atkT: 0, targetU: null, phase: this.rng() * Math.PI * 2,
      wave: true, hitFlash: 0, boss: true, cfg: B, route: null, routeI: 0, frenzy: 0,
      armor: B.armor || 0, spawnT: B.spawn ? B.spawn.every : 0,
      roarT: this.ironRain?.longSiege ? 3 : B.roar?.every ?? 0,
    };
    this.zombies.push(zb);
    this.boss = zb;
    this.msg(`${B.icon} ${B.name} has entered the field: "${B.desc}"`, 'bad');
    this.emit({ type: 'bossspawn', x, z });
    this.emit({ type: 'ping', x, z });
  }

  // Which boss stalks this run (survival cycles the roster as Threat climbs).
  // Campaign and labyrinth runs fight their level's authored champion.
  nightBossDef() {
    if (this.mode !== 'survival') return this.level.boss;
    const idx = Math.max(0, (((this.threatLevel / 5) | 0) - 1) % LEVELS.length);
    const base = LEVELS[idx].boss;
    return { ...base, hp: Math.round(base.hp * (0.8 + this.threatLevel * 0.06)) };
  }

  _updateBoss(zb, dt) {
    const B = zb.cfg || this.level.boss;
    if (this.mode === 'labyrinth') {
      const ratio = zb.hp / Math.max(1, zb.maxHp);
      const phase = ratio <= 0.33 ? 3 : ratio <= 0.66 ? 2 : 1;
      if (phase > (zb.bossPhase || 0)) {
        zb.bossPhase = phase;
        if (phase > 1) {
          const room = this.map.labyrinthLayout?.boss || { x: zb.x, z: zb.z };
          this._spawnLabyrinthRoomWave(room, phase === 2 ? 'ambush' : 'holdout', phase + 1);
          this.msg(phase === 2
            ? `👑 ${B.name} breaks the outer seal — the throne wakes.`
            : `💀 ${B.name} enters its final phase. No retreat.`, 'bad');
          this.emit({ type: 'bossphase', x: zb.x, z: zb.z, phase });
        }
      }
    }
    // Bosses shrug off most crowd control.
    if (zb.stunT > 0.8 && !(this.ironRain?.longSiege && regentExposed(zb))) zb.stunT = 0.8;
    if (zb.slowT > 0 && zb.slowMul < 0.75) zb.slowMul = 0.75;
    if (B.spawn) {
      zb.spawnT -= dt;
      if (zb.spawnT <= 0) {
        zb.spawnT = B.spawn.every;
        for (let i = 0; i < B.spawn.count; i++) {
          const a = (i / B.spawn.count) * Math.PI * 2;
          this._spawnZombie(B.spawn.type, zb.x + Math.cos(a) * 2, zb.z + Math.sin(a) * 2, true, true);
        }
        this.emit({ type: 'brood', x: zb.x, z: zb.z });
      }
    }
    if (this.ironRain?.longSiege) tickRegent(this, zb, dt);
    else if (B.roar) {
      zb.roarT -= dt;
      if (zb.roarT <= 0) {
        zb.roarT = B.roar.every;
        const r2 = B.roar.radius * B.roar.radius;
        let hit = 0;
        for (const b of this.buildings) {
          if (b.alive && b.kind === 'tower' && dist2(zb.x, zb.z, b.cx, b.cz) <= r2) { b.stunT = B.roar.dur; hit++; }
        }
        this.emit({ type: 'roarwave', x: zb.x, z: zb.z, r: B.roar.radius });
        if (hit) this.msg(`${B.icon} The shriek overloads ${hit} tower${hit > 1 ? 's' : ''}!`, 'warn');
      }
    }
  }

  // The nearest tile a hero can actually stand on — checkpoints sit in razed
  // chambers where the exact center may be blighted ground or a crag lip.
  _walkableNear(x, z) {
    for (let r = 0; r < 8; r++) {
      for (let dz = -r; dz <= r; dz++) {
        for (let dx = -r; dx <= r; dx++) {
          if (Math.max(Math.abs(dx), Math.abs(dz)) !== r) continue;
          const tx = (x | 0) + dx, tz = (z | 0) + dz;
          if (this.map.isWalkable(tx, tz) && this.occ[tz * this.map.size + tx] === 0) {
            return { x: tx + 0.5, z: tz + 0.5 };
          }
        }
      }
    }
    return { x, z };
  }

  _nearestHeroPoint(zb) {
    let best = null, bd = Infinity;
    for (const h of this.heroes) {
      if (h.dead) continue;
      const d = dist2(zb.x, zb.z, h.x, h.z);
      if (d < bd) { bd = d; best = h; }
    }
    return best ? { x: best.x, z: best.z } : null;
  }

  wakeZombies(x, z, r) {
    const r2 = r * r;
    for (const zb of this.zombies) {
      if (zb.dead || zb.state === AGGRO) continue;
      if (dist2(zb.x, zb.z, x, z) < r2) zb.state = AGGRO;
    }
  }

  // A random spawn point at the map rim — the final counterattack's road in,
  // and the escape hatch for marooned horde zombies.
  _edgeSpawnPoint() {
    const N = this.map.size;
    const edge = (this.rng() * 4) | 0;
    const along = this.rng() * (N - 4) + 2;
    const depth = this.rng() * 5;
    if (edge === 0) return [along, 1 + depth];
    if (edge === 1) return [N - 2 - depth, along];
    if (edge === 2) return [along, N - 2 - depth];
    return [1 + depth, along];
  }

  // A swarm surge: bugs on a ring round the hold, every one marked as swarm.
  _spawnSurround(size, types) {
    const S = swarmRules(this);
    if (!S || size <= 0) return 0;
    // Bounded: never more than maxBugs of the swarm alive at once.
    if (S.maxBugs) {
      let live = 0;
      for (const z of this.zombies) if (z.swarm && !z.dead) live++;
      size = Math.min(size, Math.max(0, S.maxBugs - live));
      if (size <= 0) return 0;
    }
    const pts = surroundPoints(this, size, this.rng, this.swarmFlow || this.flow);
    let spawned = 0;
    for (const [x, z] of pts) {
      const zb = this._spawnZombie(this._pickHiveType(types), x, z, true, true);
      if (!zb) continue;
      zb.swarm = true; zb.pressK = null; zb.pressT = 0; zb.climb = null;
      zb.ladderK = null; zb.fall = null;
      spawned++;
    }
    return spawned;
  }

  // Defend re-plans its wall posts on a short clock, so deaths, arrivals
  // and a shifting siege rebalance the line.
  _updateManning(dt) {
    if (this.mode === 'labyrinth' || this.phase !== 'live' || this.over) return;
    this._manT = (this._manT ?? MANNING.period) - dt;
    if (this._manT > 0) return;
    this._manT = MANNING.period;
    const seats = this.commanderBases ? this.commanderBases.map((_, p) => p) : [0];
    for (const p of seats) if (this.stanceFor(p) === 'defend') this._anchorDefense(p);
  }

  _spawnHorde(size, nestIds, types, approach = null) {
    let spawned = 0, guard = 0;
    const pickType = () => {
      let roll = this.rng(), acc = 0;
      for (const [t, p] of Object.entries(types)) { acc += p; if (roll <= acc) return t; }
      return 'walker';
    };
    // Raiders peel off to hit the ground you hold; the rest march on the Keep.
    const playerNodes = this.nodes.filter((n) => !n.offMap && n.owner === 'player');
    while (spawned < size && guard++ < size * 30) {
      let x, z;
      if (approach || nestIds.length) {
        const n = approach || this.nests[nestIds[(this.rng() * nestIds.length) | 0]];
        const a = this.rng() * Math.PI * 2, r = 1.5 + this.rng() * 6;
        x = n.x + Math.cos(a) * r; z = n.z + Math.sin(a) * r;
      } else {
        [x, z] = this._edgeSpawnPoint();
      }
      if (!this.map.isWalkable(x | 0, z | 0)) continue;
      // Only spawn where the city is actually reachable, so the siege always
      // arrives and the map can always be cleared.
      if (this.flow.distAt(x | 0, z | 0) === Infinity && (approach || guard < size * 25)) continue;
      if (approach && this.occ[(z | 0) * this.map.size + (x | 0)]) continue;
      const zb = this._spawnZombie(pickType(), x, z, true, true);
      if (!zb) continue;
      spawned++;
      if (playerNodes.length && this.rng() < SIEGE.raiderShare) {
        const node = playerNodes[(this.rng() * playerNodes.length) | 0];
        if (this._routeTo(zb, node.gi)) zb.raider = true;
      }
    }
    return spawned;
  }

  // ---------- damage ----------

  // Does any hero in this game carry a doctrine? Doctrines are global rules
  // rather than per-hero stats, so in co-op one player's pact changes the war
  // for everybody. Resolved from the flags the camp carried in.
  hasDoctrine(id) {
    for (const h of this.heroes) {
      if (h.doctrines && h.doctrines.includes(id)) return true;
    }
    return false;
  }

  // Rule-bearing doctrines are read on every hit, so they are resolved to
  // plain booleans whenever the roster changes rather than searched each time.
  //
  // Called on spawn, on restore, and on every weapon-set swap.
  _refreshDoctrines() {
    this._doctrineScorched = this.hasDoctrine('scorched_supply');
    this._doctrineHollow = this.hasDoctrine('hollow_pact');
  }

  // Armour and per-type resistance, resolved together. Void is the exception
  // the type table promises: it ignores most armour, which is what makes a
  // psi-focus worth carrying into a plated horde.
  _resolveTypedDamage(zb, dmg, types, mods = null) {
    if (!types) {
      // The pre-types path, kept exact.
      return zb.armor ? dmg * (1 - zb.armor) : dmg;
    }
    const resist = zb.resist || (zb.def && zb.def.resist) || null;
    // Doctrine: Scorched Supply. Your fire renders everything, so a resistance
    // only counts for half. A vulnerability is not halved — this doctrine is a
    // promise about what you burn through, not a penalty on what burns easy.
    const resistScale = this._doctrineScorched ? 0.5 : 1;
    // Doctrine: Hollow Pact. Void ignores armour outright rather than mostly.
    const voidArmor = this._doctrineHollow ? 0 : VOID_ARMOR_SHARE;
    let total = 0;
    for (const type of DAMAGE_TYPES) {
      const share = types[type] || 0;
      if (!share) continue;
      let part = dmg * share;
      // Increased damage of one type, from gear and the Lattice. This is what
      // the Thermics and Abyss sectors and the elemental cores actually do —
      // without it two whole sectors were inert.
      const increased = mods ? (mods[type] || 0) : 0;
      if (increased) part *= 1 + increased;
      const armor = type === 'void' ? (zb.armor || 0) * voidArmor : (zb.armor || 0);
      if (armor) part *= 1 - armor;
      let r = resist ? (resist[type] || 0) : 0;
      if (r > 0) r *= resistScale;
      if (r) part *= 1 - Math.max(-1, Math.min(RESIST_CAP, r));
      total += part;
    }
    return total;
  }

  // `types` is a weapon's damage split — { thermal: 0.8, kinetic: 0.2 }. Pass
  // nothing and the hit is pure kinetic against no resistance, which is
  // exactly how every damage source behaved before types existed. That default
  // is why adding this axis moved no balance number.
  damageZombie(zb, dmg, sx, sz, types = null, mods = null, pure = false, source = null) {
    if (zb.hp <= 0) return;
    if (!pure) dmg = this._resolveTypedDamage(zb, dmg, types, mods);
    if (zb.boss && this.ironRain?.longSiege && regentExposed(zb)) dmg *= 1.5;
    zb.hp -= dmg;
    const bcfg = zb.cfg;
    if (zb.boss && bcfg && bcfg.enrage && !zb.enraged && zb.hp < zb.maxHp * bcfg.enrage) {
      zb.enraged = true;
      zb.def = { ...zb.def, speed: zb.def.speed * 1.5, chase: zb.def.chase * 1.5, dmg: Math.round(zb.def.dmg * 1.3) };
      this.msg(`${bcfg.icon} ${bcfg.name} ENRAGES!`, 'bad');
      this.emit({ type: 'enrage', x: zb.x, z: zb.z });
    }
    zb.hitFlash = 0.15;
    if (zb.state !== AGGRO) zb.state = AGGRO;
    if (zb.hp <= 0) {
      zb.dead = true;
      if (this.conquest && source) source.killCount = (source.killCount || 0) + 1;
      this.stats.kills++;
      if (zb.swarm) addCorpse(this, zb);
      if(this.level.castleFlagship)onCastleQuestKill(this,zb);
      if (zb.boss) {
        this.boss = null;
        this.stats.bossKillT = Math.round(this.time - (this.bossSpawnT || 0));
        this.msg(`🏆 ${(zb.cfg || this.level.boss).name} IS SLAIN!`, 'info');
        this.emit({ type: 'bossdown', x: zb.x, z: zb.z });
        for (let i = 0; i < 5; i++) {
          const a = (i / 5) * Math.PI * 2;
          this._spawnCoin(zb.x + Math.cos(a) * 1.4, zb.z + Math.sin(a) * 1.4, Math.ceil(DROPS.bossCoins / 5), zb.x, zb.z);
        }
        // Campaign/labyrinth victory: the hives are ash and their champion is down.
        if (!this.castleRelations && this.mode !== 'survival' && this.finalStand) { this._gameOver(true); return; }
      }
      // Launch vector for corpse physics: away from the damage source.
      let ldx, ldz;
      if (sx !== undefined) {
        ldx = zb.x - sx; ldz = zb.z - sz;
        const ld = Math.hypot(ldx, ldz) || 1;
        ldx /= ld; ldz /= ld;
      } else {
        const a = this.rng() * Math.PI * 2;
        ldx = Math.cos(a); ldz = Math.sin(a);
      }
      const force = dmg >= 150 ? 2.4 : dmg >= 60 ? 1.4 : 0.8;
      this.emit({ type: 'zdeath', fromId: zb.id, enemyType: zb.type, x: zb.x, z: zb.z, big: zb.type === 'brute' || zb.type === 'sieger', dx: ldx, dz: ldz, force });
      // Shared XP for kills near any hero.
      for (const h of this.heroes) {
        collectEssence(this, h, zb);
        if (!h.dead && dist2(h.x, h.z, zb.x, zb.z) < XP_RADIUS * XP_RADIUS) {
          this.addXp(h, zb.def.score * (zb.swarm ? 3 : 8));
        }
      }
      // Every enemy pays (swarm bugs into a shared purse). Large enemies and bosses keep their larger rewards,
      // but no kill can produce an empty corpse.
      // A flood of swarm bugs pays into one purse instead: a coin drops for
      // every few dead, so a thousand-bug surge doesn't carpet the field.
      if (zb.swarm && !zb.boss) {
        this._swarmPurse = (this._swarmPurse || 0) + DROPS.enemyCoins * (this.killGold || 1) * SWARM_PURSE;
        if (this._swarmPurse >= 1) {
          const value = Math.floor(this._swarmPurse);
          this._swarmPurse -= value;
          this._spawnCoin(zb.x, zb.z, value, zb.x, zb.z);
        }
      } else if (!zb.boss) {
        const value = Math.max(1, Math.round((zb.type === 'brute' || zb.type === 'sieger' ? DROPS.bruteCoins : DROPS.enemyCoins) * (this.killGold || 1)));
        this._spawnCoin(zb.x, zb.z, value, zb.x, zb.z);
      }
      // Some of them are carrying something. A boss always is — which is what
      // keeps a survival run growing wave after wave.
      if (zb.boss) {
        this.dropLoot(zb.x, zb.z, FIELD_LOOT.rare[Math.floor(this.rng() * FIELD_LOOT.rare.length)]);
      } else if ((zb.type === 'brute' || zb.type === 'sieger') && this.rng() < 0.06) {
        this.dropLoot(zb.x, zb.z, FIELD_LOOT.common[Math.floor(this.rng() * FIELD_LOOT.common.length)]);
      }
    }
  }

  _damageBuilding(b, dmg, source = null) {
    if (!b.alive) return;
    if (this.siegeDoctrine?.choices[0] === 'bulwark') dmg *= 0.8;
    if (this.conquest) noteBannerDamage(this, b, source, dmg);
    b.hp -= dmg;
    const sourceKey = source?.type || source?.key || 'horde';
    this.stats.damageTaken[sourceKey] = (this.stats.damageTaken[sourceKey] || 0) + dmg;
    b.hitT = this.time;
    this.emit({ type: 'bhit', x: b.cx, z: b.cz, fromId: source?.id, fx: source?.x, fz: source?.z });
    const outpost = this.castleRelations && b.expansionSite != null && this.expansionAt(b.expansionSite);
    if (this.conquest) {
      // One alarm per team, with an immediate escalation for a shared Keep.
      // The tower/camp owner can be a bot. Their human partner still needs
      // the warning, so route it by side on each client, not by controller.
      const side = this.castleRelations.sides[b.ownerSeat];
      const warnings = this._conquestWarnings ??= [null, null];
      const prev = warnings[side];
      const keep = b.kind === 'hq';
      if (b.hp > 0 && (!prev || this.time - prev.at >= 20 || (keep && !prev.keep))) {
        warnings[side] = { at: this.time, keep };
        const gate = (side ? 'East' : 'West') + ' Keep';
        const flank = b.ownerSeat % 2 ? 'South' : 'North';
        const name = keep ? gate : gate + ' · ' + flank + (b.kind === 'tower' ? ' tower' : ' camp');
        this.msg(name + ' is under attack!', 'warn', null, b);
        const alarm = { x: b.cx, z: b.cz, ownerSeat: b.ownerSeat };
        this.emit({ type: 'ping', conquestAlarm: true, ...alarm });
        this.emit({ type: 'underattack', ...alarm });
      }
    } else if (outpost && outpost.ownerSeat === b.ownerSeat) {
      if (outpost.warnOwner !== b.ownerSeat || this.time - (outpost.warnAt ?? -99) > 20) {
        outpost.warnOwner = b.ownerSeat;
        outpost.warnAt = this.time;
        this.emit({ type:'outpostAttack', player:b.ownerSeat, site:b.expansionSite, x:b.cx, z:b.cz });
      }
    } else if (this.time - (this._uaT ?? -99) > 20) {
      this._uaT = this.time;
      this.msg('⚔️ The city is under attack!', 'warn', null, b);
      this.emit({ type: 'ping', x: b.cx, z: b.cz });
      this.emit({ type: 'underattack', x:b.cx, z:b.cz });
    }
    if (b.hp <= 0) this._destroyBuilding(b, true);
  }

  // A returning hit must not erase another hero's response to a strike
  // already arriving this tick. Only Conquest batches physical attacks.
  _counterHit(target, damage, source, options) {
    if (this._volleyDefeats && target.hero) {
      (this._counterHits ||= []).push([target, damage, source, options]);
    } else this._damageUnit(target, damage, null, source, options);
  }

  // Direct field spells check before displacing or marking a target.
  // The same single roll decides whether the damage lands.
  _passiveEvade(u) {
    const chance = (u.def.evadeChance || 0) + (u.mods?.evadeChance || 0);
    if (!(chance > 0) || this.rng() >= chance) return false;
    this.emit({ type: 'evade', x: u.x, z: u.z });
    return true;
  }

  // Single choke point for damage landing on a hero OR a squad unit. Evade,
  // armor, shield-absorb and thorns-reflect all live here so every attacker
  // (zombie melee/ranged, blight DoT) gets the same defensive resolution.
  // `attacker` is the zombie that dealt the hit, when one is available — pass
  // null for damage sources thorns should not reflect against (e.g. blight).
  _damageUnit(u, dmg, attacker = null, attackSource = attacker, options = {}) {
    if (u.dead || u.hp <= 0 || (this.conquest && u.weaveT > 0)) return false;
    // Mid-roll, and inside the invulnerable window, nothing lands. The window
    // is shorter than the roll, so a late dodge still eats the hit.
    if (dodgeProtected(u)) {
      this.emit({ type: 'evade', x: u.x, z: u.z, ...(this.conquest && dmg > 0 ? { dodgeId:u.id } : {}) });
      return false;
    }
    const mods = u.mods || null;
    if (dmg > 0 && !options.evadeChecked && this._passiveEvade(u)) return false;
    const armor = (u.def.armor || 0) + ((mods && mods.armor) || 0) + (u.fortifyArmor || 0) + (u.auraArmor || 0) + (u.spells?.cullArmor || 0) + unitBuffMod(u,'armor');
    // Negative armour has to bite. Gating on `armor > 0` silently discarded
    // every doctrine drawback that traded armour away, making them free.
    if (armor && !(this.conquest && options.pure)) dmg *= Math.max(0.25, Math.min(1.75, 1 - armor));
    if (!u.hero && this.siegeDoctrine?.choices[1] === 'armor') dmg *= 0.75;
    if (u.shieldHp > 0 && dmg > 0) {
      const absorb = Math.min(u.shieldHp, dmg);
      u.shieldHp -= absorb;
      dmg -= absorb;
    }
    const thorns = (u.def.thorns || 0) + ((mods && mods.thorns) || 0) + (u.fortifyThorns || 0);
    if (thorns > 0 && dmg > 0 && attacker && !attacker.dead) {
      this.damageZombie(attacker, dmg * thorns, u.x, u.z, null, null, false, u);
    } else if (this.conquest && u.key === 'turtle' && thorns > 0 && dmg > 0 && !options.reflected && !options.spell
      && attackSource && !attackSource.dead && attackSource.plotId == null && isRivalSpellTarget(this,u,attackSource)) {
      // Reflect only damage actually dealt. Thorns cannot reflect thorns
      // back indefinitely or amplify a large overkill against a weakened hero.
      this._counterHit(attackSource, Math.min(dmg,u.hp) * thorns, u, {reflected:true,spell:true});
    }
    if (dmg > 0) {
      if (options.cue) {
        this.emit(options.cue);
        options.cue = null;
      }
      if (this.conquest && u.hero) {
        spellState(u).keepHealAt = this.steps + KEEP_HEAL_DELAY;
        creditDamage(this, u, attackSource, dmg);
        noteFieldHit(u, attackSource, dmg, this.steps);
      }
      const sourceKey = attackSource?.type || attackSource?.key || attackSource?.kind || 'hive_blight';
      this.stats.damageTaken[sourceKey] = (this.stats.damageTaken[sourceKey] || 0) + dmg;
    }
    u.hp -= dmg;
    const defer = u.hero && u.hp <= 0 && !!this._volleyDefeats;
    const elimination = !defer && u.hero && this.castleRelations && dmg > 0 && recordHeroDamage(this, u, attackSource);
    // A damage-over-time effect can tick every simulation step.
    // Only actual attacks count toward Axe's next Counter Helix.
    if (u.hp > 0 && !(this.conquest && options.spell)) spellOnAttackTaken(this, u, attackSource);
    if (u.hp <= 0) {
      u.dead = true;
      if (!u.hero && u.expeditionOwner != null) this.expeditionLosses[u.expeditionOwner] = (this.expeditionLosses[u.expeditionOwner] || 0) + 1;
      if (!u.hero) this.stats.troopsLost = (this.stats.troopsLost || 0) + 1;
      if(attackSource)attackSource.killCount=(attackSource.killCount||0)+1;
      this.emit({ type: 'udeath', x: u.x, z: u.z, fromId: u.id, kind: u.key, airHeight: u.def.airHeight });
      if (this.castleRelations && !defer) {
        const waveTroop = this.level.conquest && !u.temp && !u.hero && (u.key === 'soldier' || u.key === 'ranger');
        for (const hero of this.heroes) {
          if (hero.dead || this.alliedUnits(hero, u)) continue;
          collectEssence(this, hero, u);
          if (waveTroop && dist2(hero.x, hero.z, u.x, u.z) < XP_RADIUS ** 2) {
            this.addXp(hero, 12);
            this._creditSeat(unitSeat(this, hero), 2);
          }
        }
      }
      if (u.hero) {
        if (this.conquest) {
          for (const unit of this.units) if (unit.spellBuffs) delete unit.spellBuffs['taunt:' + u.id];
        }
        this.stats.heroDeaths++;
        this.emit({ type: 'herodown', heroId: u.id });
        if (this.mode === 'labyrinth') {
          // A fall spends a shared life. Out of lives, the fall is final —
          // and when the last hero is down, the labyrinth keeps them.
          if (this.lives > 0) {
            this.lives--;
            u.reviveT = 9;
            this.msg(`☠️ ${u.def.name} has fallen! Returning at the last checkpoint in ${Math.round(u.reviveT)}s — ${this.lives} ${this.lives === 1 ? 'life' : 'lives'} left.`, 'bad');
          } else {
            u.fallen = true;
            this.msg(`☠️ ${u.def.name} has fallen, and there are no lives left.`, 'bad');
          }
          // The run ends only when nobody is coming back — a dead hero with a
          // revive pending is still in the fight.
          if (this.heroes.every((h) => h.dead && h.fallen)) {
            this.defeatCause = 'party_exhausted';
            this._gameOver(false);
          }
        } else {
          // Briarford has no lives limit. Keep the opening return short,
          // then leave the victors a window to push a wave into the Keep.
          u.reviveT = this.conquest ? Math.min(16, 5 + 2 * u.level) : 12 + 2.5 * u.level;
          const home = this.hqFor(unitSeat(this, u));
          const where = this.castleCapture && !home ? 'in the field' : home?.expansionHall ? 'at the outpost' : 'at the Keep';
          if (defer) this._volleyDefeats.push([u, attackSource]);
          else if (this.conquest) this.msg(elimination || u.def.name + ' has fallen.', 'info');
          else this.msg(`☠️ ${elimination || u.def.name + ' has fallen!'} Reviving ${where} in ${Math.round(u.reviveT)}s…`, 'bad');
        }
      }
    }
    return true; // A shield can absorb a hit that still made contact.
  }

  _gameOver(won) {
    if (this.over) return;
    this.over = true;
    this.won = won;
    if (this.mode === 'daily') {
      this._refreshDailyCleared();
      const hq = this.hq;
      this.dailyResult = {
        waves: this.dailyCleared | 0,
        cityHp: hq && hq.alive ? Math.max(0, Math.round(hq.hp)) : 0,
        cityMaxHp: hq ? Math.max(1, Math.round(hq.maxHp)) : 1,
        seconds: Math.max(0, Math.round(this.time)),
        won: !!won,
      };
    }
    // Side quests are judged at the end of a campaign run; rewards persist
    // (the renderer grants them to the profile — WC3-style loot that stays).
    const quests = this.mode === 'campaign' ? this.level.quests || [] : [];
    this.questResults = quests.map((q) => ({
      id: q.id, name: q.name, desc: q.desc, reward: q.reward, done: won && !!q.check(this),
    }));
    this.emit({ type: won ? 'victory' : 'defeat' });
  }

  // ---------- main update ----------

  update(dt) {
    if (this.over) return;
    this.steps++;
    this.time += dt;
    tickOccupation(this,dt);
    if (this.siegeDoctrine?.finalAt != null) tickSiegeDoctrine(this);
    this._armyPeakSampleAt = sampleArmyPeak(
      this.units, this.stats.armyPeak, this.time, this._armyPeakSampleAt,
    );
    this._updateSiege(dt);
    if (this.over) return;
    for (const [seat, difficulty] of Object.entries(this.computerSeats || {})) {
      if (this.steps % (difficulty === 'casual' ? 45 : difficulty === 'brutal' ? 9 : 15) !== 0) continue;
      (this.level.laneDuel ? commandLaneComputer : commandScenarioComputer)(this, Number(seat));
    }
    this._updatePlots(dt);
    if(this.commanderBases){
      this.commanderBases.forEach((b,p)=>{if(b.crew && this.hqFor(p))updateBuilders(this,dt,b.crew);});
    }else updateBuilders(this,dt);
    this._updateCamps(dt);
    this._updateSupport(dt);
    this._updateCoins();
    this._updateLoot(dt);
    this._updateFlow(dt);
    this._unstickFootprints();
    // Pooled per Game (not snapshotted): rebuilt from the actor lists each tick.
    this._unitBucketPool ||= new Map();
    this._zombieBucketPool ||= new Map();
    this._unitBuckets = combatBuckets(this.units, this._unitBucketPool);
    this._zombieBuckets = combatBuckets(this.zombies, this._zombieBucketPool);
    updateBreaches(this);
    updatePiles(this, dt);
    updateNight(this, dt);
    this._updateManning(dt);
    this._updateZombies(dt);
    this._zombieBuckets = combatBuckets(this.zombies, this._zombieBucketPool);
    this._updateAuras(dt);
    this._updateBrews(dt);
    if (this.conquest) this._volleyDefeats = [];
    this._updateUnits(dt);
    this._updateTowers(dt);
    this._updateHero(dt);
    // Claims settle after the hero has moved this tick, and a settled claim
    // does not also tick the siege clock — the first siege counts from the
    // next tick, as if the Keep rose on the boundary.
    this._updateClaims(dt);
    this._cleanup();
    if(this.castleRelations)finishCastleSides(this);
    if (this.mode === 'daily') this._tickDaily();
  }

  _refreshDailyCleared() {
    if (!this.daily) return;
    let cleared = 0;
    for (let i = 0; i < this.dailyWave; i++) {
      let alive = false;
      for (const zombie of this.zombies) {
        if (!zombie.dead && zombie.dailyWave === i) { alive = true; break; }
      }
      if (!alive) cleared++;
    }
    this.dailyCleared = cleared;
  }

  _spawnDailyWave(wave, index) {
    const kind = ZOMBIES[wave.kind] ? wave.kind : 'walker';
    const nests = this.nests.filter((nest) => nest.alive && !nest.offMap);
    let spawned = 0;
    let guard = 0;
    while (spawned < wave.count && guard++ < wave.count * 40) {
      let x;
      let z;
      if (nests.length) {
        const nest = nests[guard % nests.length];
        const angle = this.rng() * Math.PI * 2;
        const radius = 1.5 + this.rng() * 5;
        x = nest.x + Math.cos(angle) * radius;
        z = nest.z + Math.sin(angle) * radius;
      } else {
        [x, z] = this._edgeSpawnPoint();
      }
      if (!this.map.isWalkable(x | 0, z | 0)) continue;
      const zombie = this._spawnZombie(kind, x, z, true, true);
      if (!zombie) continue;
      zombie.dailyWave = index;
      spawned++;
    }
    this.msg(`Wave ${index + 1} of ${this.daily.waves.length}. ${spawned} of the dead are on the field.`, 'bad');
    this.emit({ type: 'dailywave', wave: index + 1, total: this.daily.waves.length, n: spawned });
  }

  // Scripted waves are the daily clock. Razing every hive does not end the day.
  _tickDaily() {
    if (!this.daily || this.over) return;
    // The day's clock starts when the Keep rises, so the walk to the flag is
    // not charged against the player; a day nobody claims still ends.
    const clock = this.phase === 'live' && this.foundedAt != null ? this.time - this.foundedAt : null;
    if (this.phase === 'live') {
      const waves = this.daily.waves;
      while (this.dailyWave < waves.length && clock >= waves[this.dailyWave].at) {
        this._spawnDailyWave(waves[this.dailyWave], this.dailyWave);
        this.dailyWave++;
      }
      this._refreshDailyCleared();
      if (this.dailyWave >= waves.length && this.dailyCleared >= waves.length) {
        this.msg('The last wave is broken. The city still stands.', 'good');
        this._gameOver(true);
        return;
      }
    }
    if ((clock != null && clock >= this.daily.timeCap) || (clock == null && this.time >= DAILY_UNCLAIMED_SECONDS)) {
      this.msg('The day is spent. The siege is scored where it stands.', 'bad');
      this._gameOver(false);
    }
  }

  // Hero auras — the passive third of the kit (auto-attack, aura, special).
  _updateAuras(dt) {
    for (const u of this.units) {
      if (!u.hero) u.auraDmg = 1;
      // Troops recalculate support from the living captains every tick.
      // Only heroes have a saved haste timer on this field.
      if (this.conquest && !u.hero) u.auraHaste = 1;
      u.auraCrit = 0;
      u.auraArmor = 0;
      if (u.auraSources) u.auraSources.length = 0; else u.auraSources = [];
    }
    // Reused per actor rather than reallocated every tick for every zombie.
    for (const zb of this.zombies) {
      if (zb.auraSources) zb.auraSources.length = 0; else zb.auraSources = [];
    }
    for (const h of this.heroes) {
      if (h.dead) continue;
      const aura = h.def.aura;
      if (!aura) continue;
      const effect = this.heroAuraEffect(h);
      const radius = effect.radius;
      const r2 = radius * radius;
      h.auraAllies = 0;
      h.auraEnemies = 0;
      if (effect.dmgMult || effect.regen || effect.crit || effect.armor || effect.haste) {
        for (const u of nearbyBuckets(this._unitBuckets, this.units, h.x, h.z, radius)) {
          if (u.dead || u === h || !this.alliedUnits(h,u)) continue;
          if (dist2(h.x, h.z, u.x, u.z) > r2) continue;
          h.auraAllies++;
          u.auraSources.push(aura.key);
          if (effect.dmgMult && !u.hero) u.auraDmg = Math.max(u.auraDmg, effect.dmgMult);
          if (effect.regen) healTarget(this, h, u, effect.regen * dt);
          if (effect.crit) u.auraCrit = Math.max(u.auraCrit || 0, effect.crit);
          if (effect.armor) u.auraArmor = Math.max(u.auraArmor || 0, effect.armor);
          if (effect.haste && this.conquest && !u.hero) {
            u.auraHaste = Math.max(u.auraHaste, 1 + effect.haste);
          } else if (effect.haste) {
            u.hasteT = Math.max(u.hasteT || 0, 0.4);
            u.hasteMult = Math.max(u.hasteMult || 1, 1 + effect.haste);
          }
        }
      }
      if (effect.slow || effect.drain) {
        if (this.conquest && h.weaveT > 0) continue;
        h._auraT = (h._auraT || 0) - dt;
        const tick = 0.3;
        const applyTick = h._auraT <= (this.conquest ? 1e-8 : 0);
        if (applyTick) h._auraT = tick;
        let drained = 0;
        if (this.conquest) for (const u of nearbyBuckets(this._unitBuckets, this.units, h.x, h.z, radius)) {
          if (u.hero || u.dead || !isRivalSpellTarget(this, h, u)) continue;
          const distance = dist2(h.x, h.z, u.x, u.z);
          if (distance > r2 || (distance >= HERO_VISION_RADIUS ** 2 && !combatTarget(this, h, u.id))) continue;
          h.auraEnemies++;
          u.auraSources.push(aura.key);
          if (!applyTick) continue;
          if (effect.slow) applyRivalSpellControl(u, h, 0, effect.slow, this.conquest);
          if (effect.drain) {
            const before = u.hp;
            this._damageUnit(u, effect.drain * tick, null, h, { spell:true });
            drained += before - Math.max(0, u.hp);
          }
        }
        for (const zb of nearbyBuckets(this._zombieBuckets, this.zombies, h.x, h.z, radius)) {
          if (zb.dead) continue;
          if (dist2(h.x, h.z, zb.x, zb.z) > r2) continue;
          h.auraEnemies++;
          zb.auraSources.push(aura.key);
          if (!applyTick) continue;
          if (this.conquest && effect.slow) slowGuard(zb, effect.slow, .5);
          else if (effect.slow) {
            zb.slowT = Math.max(zb.slowT || 0, 0.5);
            zb.slowMul = effect.slow;
          }
          if (effect.drain) {
            const before = zb.hp;
            this.damageZombie(zb, effect.drain * tick);
            drained += this.conquest ? before - Math.max(0, zb.hp) : Math.min(before, effect.drain * tick);
          }
        }
        // Dense waves still take the drain, but cannot turn a whole lane
        // into more healing than three unshielded enemies would provide.
        if (this.conquest && effect.drain) drained = Math.min(drained, 3 * effect.drain * tick);
        if (applyTick && drained > 0 && effect.leech) h.hp = Math.min(h.maxHp, h.hp + drained * effect.leech);
      } else {
        for (const zb of nearbyBuckets(this._zombieBuckets, this.zombies, h.x, h.z, radius)) {
          if (zb.dead) continue;
          if (dist2(h.x, h.z, zb.x, zb.z) > r2) continue;
          h.auraEnemies++;
          zb.auraSources.push(aura.key);
        }
      }
    }
  }

  _updateFlow(dt) {
    this.flowTimer -= dt;
    if (this.flowDirty || this.flowTimer <= 0) {
      const sources = [];
      if (this.mode === 'labyrinth') {
        // No colony to besiege: the horde hunts the heroes themselves. The
        // field re-seeds on a short clock because the target keeps walking —
        // which makes the field's contents SIMULATION STATE: the seeds of the
        // last compute are snapshotted so a restore rebuilds the exact field
        // instead of one from the heroes' current positions.
        for (const h of this.heroes) {
          if (h.dead) continue;
          const i = (h.z | 0) * this.map.size + (h.x | 0);
          if (i >= 0 && i < this.occ.length) sources.push(i);
        }
        this._flowSeeds = [...sources];
      } else {
        // A kit hold's corner bastions and gate towers are part of the wall:
        // the horde aims past them at the hold, so an open door funnels it.
        const kitFlow = gameKit(this)?.flow;
        const inWall = kitFlow ? new Set(this.plots.filter((p) => p.kind === 'tower' && (p.bastion || p.gateDefenses)).map((p) => p.id)) : null;
        for (const b of this.buildings) {
          if (!b.alive || b.kind === 'wall') continue;
          if (inWall?.has(b.plotId)) continue;
          for (let dz = 0; dz < b.size; dz++) for (let dx = 0; dx < b.size; dx++) {
            sources.push((b.z + dz) * this.map.size + (b.x + dx));
          }
        }
      }
      // Always compute, even with zero sources: an empty compute fills the
      // field with Infinity, which is what "nothing to hunt" must read as.
      // Skipping it would leave the buffer's initial zeros — every idle creep
      // on the map would read "the objective is right here" and wake.
      const rampSolids = this._rampSolids();
      this.flow.compute(this.occ, sources, this.gateIds, false, gameKit(this)?.flow?.wallCost, rampSolids);
      const swarm = swarmRules(this);
      if (swarm) {
        this.swarmFlow ||= new FlowField(this.map);
        this.swarmFlow.compute(this.occ, sources, this.gateIds, false, swarm.wallCost, rampSolids);
      }
      // The friendly gate-exit field rides the same clock: same Dijkstra,
      // but stone is impassable — only the gates let a squad through. Seeded
      // from every open gate tile (the arch), so descending it from anywhere
      // walks a stuck squad out the nearest gate instead of grinding the wall.
      const gateTiles = [];
      for (let i = 0; i < this.occ.length; i++) {
        const id = this.occ[i];
        if (id !== 0 && this.gateIds.has(id)) gateTiles.push(i);
      }
      if(this.commanderBases)for(const b of this.buildings)if(b.gate && b.alive && !this.occ[b.z*this.map.size+b.x])gateTiles.push(b.z*this.map.size+b.x);
      this.exitField.compute(this.occ, gateTiles, this.gateIds, true, undefined, this._rampSolids());
      this._computeEnclosure();
      this.flowDirty = false;
      this.flowTimer = this.mode === 'labyrinth' ? 0.8 : 2.5;
    }
  }

  _updateZombies(dt) {
    const specialistCombat = hiveRoster(this.levelId, this.mode, 0) != null;
    // Ground effects stay on the caster snapshot. Rooted guards can
    // still attack and finish windups. A fallen hero cannot keep taunting.
    const taunted = new Map();
    let rooted;
    for (const hero of this.heroes) for (const e of hero.spells?.effects || []) {
      if (e.kind === 'taunt' && e.t > 0 && !hero.dead) for (const id of e.targets) taunted.set(id, hero);
      if ((e.kind === 'seed' || e.kind === 'snare') && e.rootT > 0) {
        rooted ||= new Set();
        for (const id of e.hit) rooted.add(id);
      }
    }

    const N = this.map.size;

    // Cheap separation: shove apart zombies sharing a tile.
    if (!this._sepMap) this._sepMap = new Map();
    const sep = this._sepMap;
    sep.clear();
    for (const zb of this.zombies) {
      if (zb.dead || zb.def.air || zb.ladderK != null) continue;
      const k = ((zb.z | 0) * N + (zb.x | 0));
      const arr = sep.get(k);
      if (arr) arr.push(zb); else sep.set(k, [zb]);
    }
    for (const arr of sep.values()) {
      if (arr.length < 2) continue;
      for (let i = 1; i < arr.length; i++) {
        const a = arr[i - 1], b = arr[i];
        let dx = b.x - a.x, dz = b.z - a.z;
        const d = Math.hypot(dx, dz) || 0.01;
        // A surge bunches: two skitters pack tighter than the rest.
        const gap = a.swarm && b.swarm ? 0.26 : 0.42;
        if (d < gap) {
          const push = (gap - d) * 0.5;
          dx /= d; dz /= d;
          // Never shove a zombie onto unwalkable ground — dense hordes used
          // to ferry each other across narrow water onto unreachable shores.
          const ax = a.x - dx * push, az = a.z - dz * push;
          if (this.map.isWalkable(ax | 0, az | 0)) { a.x = ax; a.z = az; }
          const bx = b.x + dx * push, bz = b.z + dz * push;
          if (this.map.isWalkable(bx | 0, bz | 0)) { b.x = bx; b.z = bz; }
        }
      }
    }

    // Callers: everything near one hits harder and moves faster until it dies.
    for (const zb of this.zombies) zb.frenzy = 0;
    for (const caller of this.zombies) {
      const call = caller.def.call;
      if (!call || caller.dead) continue;
      const r2 = call.radius * call.radius;
      for (const zb of nearbyBuckets(this._zombieBuckets, this.zombies, caller.x, caller.z, call.radius)) {
        if (zb.dead || zb === caller) continue;
        if (dist2(caller.x, caller.z, zb.x, zb.z) <= r2) zb.frenzy = Math.max(zb.frenzy, 1);
      }
    }

    for (const zb of this.zombies) {
      if (zb.dead) continue;
      const tauntTarget = taunted.get(zb.id);
      const forcedTaunt = tauntTarget && this._enemyCanTarget(zb, tauntTarget) ? tauntTarget : null;
      if (forcedTaunt) { zb.targetU = forcedTaunt; zb.state = AGGRO; }
      if (zb.hitFlash > 0) zb.hitFlash -= dt;
      zb.timer -= dt;
      zb.atkT -= dt;

      if (zb.boss) this._updateBoss(zb, dt);
      const guardSpeed = zb.fieldSlows ? tickGuardSlows(zb, dt) : null;

      // On the wall: up the pile, over the deck, down inside.
      if (zb.climb) { stepClimb(this, zb, dt); continue; }
      // Latched on a ladder: hold the face and keep pushing up it (and
      // chewing). Anything that kills it brings down the bugs above.
      if (zb.ladderK != null) {
        if (zb.stunT > 0) { zb.stunT -= dt; continue; }
        const N = this.map.size, lx = zb.ladderK % N + 0.5 - zb.x, lz = ((zb.ladderK / N) | 0) + 0.5 - zb.z, ld = Math.hypot(lx, lz) || 1;
        this._moveZombie(zb, lx / ld, lz / ld, zb.def.chase * zb.speedMul, dt, true);
        continue;
      }

      if (zb.stunT > 0) {
        zb.stunT = this.conquest ? tickCombatTimer(zb.stunT, dt, true) : zb.stunT - dt;
        zb.windup = null;
        continue;
      }
      if (zb.windup) {
        this._resolveEnemyWindup(zb,dt);
        continue;
      }
      let speedMul = 1 + (zb.frenzy ? (zb.def.call ? 0 : 0.3) : 0);
      if (guardSpeed != null) speedMul *= guardSpeed;
      else if (zb.slowT > 0) { zb.slowT -= dt; speedMul *= zb.slowMul; }
      zb.speedMul = rooted?.has(zb.id) ? 0 : speedMul;

      if (this.conquest) {
        if (guardConquestPost(this, zb, dt)) continue;
        zb.state = AGGRO;
      }
      if (zb.state === IDLE) {
        if (zb.wave) { zb.state = AGGRO; continue; } // horde zombies never rest
        if (zb.timer <= 0) {
          zb.state = WANDER;
          const a = this.rng() * Math.PI * 2;
          zb.dirX = Math.cos(a); zb.dirZ = Math.sin(a);
          zb.timer = 2 + this.rng() * 4;
        }
        // Wake only when the city practically touches them — creeps out in the
        // wild are optional XP, not an ambush.
        if (this.flow.distAt(zb.x | 0, zb.z | 0) < 5) zb.state = AGGRO;
        continue;
      }

      if (zb.state === WANDER) {
        if (zb.timer <= 0) { zb.burst = false; zb.state = zb.wave ? AGGRO : IDLE; zb.timer = 3 + this.rng() * 6; continue; }
        if (!zb.burst && this.flow.distAt(zb.x | 0, zb.z | 0) < 5) { zb.state = AGGRO; continue; }
        this._moveZombie(zb, zb.dirX, zb.dirZ, zb.def.speed * 0.6 * zb.speedMul, dt, false);
        continue;
      }

      // Stuck detector: an aggro zombie that hasn't gone anywhere for a few
      // seconds (wedged in a terrain notch) takes a short random walk to
      // shake free, then re-acquires the flow field.
      zb.progressT = (zb.progressT || 0) + dt;
      if (zb.progressT > 4) {
        zb.progressT = 0;
        const moved = dist2(zb.x, zb.z, zb.px || 0, zb.pz || 0);
        zb.px = zb.x; zb.pz = zb.z;
        // Marooned on ground the city can't be reached from? Relocate the
        // horde zombie so every siege can always be finished.
        if (zb.wave && !zb.def.air && !zb.route && this.flow.distAt(zb.x | 0, zb.z | 0) === Infinity) {
          const aliveNests = this.nests.filter((n) => n.alive);
          for (let tries = 0; tries < 60; tries++) {
            let x, z;
            if (aliveNests.length) {
              const n = aliveNests[(this.rng() * aliveNests.length) | 0];
              const a = this.rng() * Math.PI * 2, r = 2 + this.rng() * 5;
              x = n.x + Math.cos(a) * r; z = n.z + Math.sin(a) * r;
            } else {
              [x, z] = this._edgeSpawnPoint();
            }
            if (this.map.isWalkable(x | 0, z | 0) && this.flow.distAt(x | 0, z | 0) < Infinity) {
              zb.x = x; zb.z = z;
              break;
            }
          }
          continue;
        }
        if (moved < 0.25 && zb.atkT <= -1) { // not moving and not attacking
          zb.state = WANDER;
          zb.burst = true;
          const a = this.rng() * Math.PI * 2;
          zb.dirX = Math.cos(a); zb.dirZ = Math.sin(a);
          zb.timer = 2 + this.rng() * 2;
          continue;
        }
      }

      // AGGRO
      const dmgMul = 1 + (zb.frenzy && !zb.def.call ? (ZOMBIES.caller.call.dmg) : 0);
      const range = zb.def.ranged || 0;

      // Siegers ignore your army entirely and go eat a building. With nothing
      // built (the labyrinth, or a not-yet-founded run) they fight like the
      // rest of the horde instead of trailing the heroes inertly.
      if (zb.def.siege && this.buildings.length && !forcedTaunt) { this._updateSieger(zb, dt, dmgMul); continue; }

      // Keep a valid target through a fight. When it leaves the chase radius
      // or goes behind terrain, look for a reachable replacement this tick.
      const acquireRadius = Math.max(10, range + 2);
      if (zb.targetU && !forcedTaunt) {
        const target = zb.targetU;
        const distance = dist2(zb.x, zb.z, target.x, target.z);
        if (distance > Math.max(130, acquireRadius ** 2)
          || !this._enemyCanReach(zb, target, distance, range)) {
          zb.targetU = null;
          zb.retarget = 0;
        }
      }
      zb.retarget = (zb.retarget || 0) - dt;
      if (!zb.targetU && zb.retarget <= 0) {
        zb.retarget = 0.4 + this.rng() * 0.3;
        const tieSide = this.conquest ? guardTieSide(this, zb) : null;
        let best = null, bestScore = Infinity;
        for (const u of nearbyBuckets(this._unitBuckets, this.units, zb.x, zb.z, acquireRadius)) {
          const distance = dist2(zb.x, zb.z, u.x, u.z);
          if (distance >= acquireRadius ** 2) continue;
          let score = distance * this._enemyTargetWeight(zb, u, specialistCombat);
          if (this.conquest) {
            // Mirrored arrivals can differ by floating-point dust.
            const side = unitSeat(this, u) >> 1;
            score = Math.round(score * 1e8) * 2 + (side === tieSide ? 0 : 1);
          }
          if ((score < bestScore || (score === bestScore && u.id < best.id))
            && this._enemyCanReach(zb, u, distance, range)) {
            bestScore = score;
            best = u;
          }
        }
        zb.targetU = best;
      }

      if (zb.targetU) {
        const u = zb.targetU;
        const dx = u.x - zb.x, dz = u.z - zb.z;
        const d = Math.hypot(dx, dz);
        const reach = range || 0.75;
        if (d < reach) {
          const cd = range ? (1 / (zb.def.rof || 0.5)) : 0.8;
          if (zb.atkT <= 0) {
            zb.atkT = cd;
            // Thorns only reflects real melee contact (a bite), not a spitter's
            // ranged acid from outside the fight.
            if(!zb.boss && (zb.type==='brute' || zb.type==='spitter')) {
              // Commit to a ground point before the hit, allowing a dodge or
              // stun to change the outcome. Cooldown still starts at commitment.
              const duration = range ? 0.8 : 0.6;
              zb.windup={x:u.x,z:u.z,r:range?1.25:1.4,t:duration,duration,
                damage:this._zombieDmg(zb)*dmgMul,kind:range?'acid':'slam'};
            } else if (zb.type === 'burrower' && specialistCombat) {
              this._windupAmbush(zb, u, dmgMul);
            } else if (zb.type === 'brood' || zb.type === 'spore') {
              const duration = zb.type === 'brood' ? 0.52 : 0.78;
              zb.dirX = dx; zb.dirZ = dz;
              zb.windup = { kind: zb.type === 'brood' ? 'dive' : 'spore', targetId: u.id,
                x: u.x, z: u.z, r: 0.9, t: duration, duration, damage: this._zombieDmg(zb) * dmgMul };
            } else {
              this._damageUnit(u, this._zombieDmg(zb) * dmgMul, range ? null : zb, zb);
              this.emit({ type: range ? 'spit' : 'bite', fromId: zb.id, fx: zb.x, fz: zb.z, tx: u.x, tz: u.z, x: u.x, z: u.z, targetScale: u.hero ? 1.18 : 1 });
            }
          }
        } else {
          const px = zb.x, pz = zb.z, pa = zb.atkT;
          this._moveZombie(zb, dx / d, dz / d, zb.def.chase * zb.speedMul, dt, true);
          // Pinned against a rock face with the target up on the ledge (the
          // lock was taken from elsewhere): let go and follow the horde's
          // field for a while instead of pressing into the cliff for good.
          if (zb.x === px && zb.z === pz && zb.atkT === pa) { zb.targetU = null; zb.retarget = 2; }
        }
        continue;
      }

      // A neutral guard between targets holds its ground. The siege flow
      // field points at a city and would pull idle guards toward one side.
      if (this.conquest) continue;

      // 2) Raiders walk their lane to the ground you took.
      if (!zb.def.air && zb.route && this._followRoute(zb, zb.def.chase * zb.speedMul, dt, true)) continue;

      // 3) Spitters shell whatever structure is in reach before closing.
      if (range && !zb.def.airOnly && this._spitAtBuilding(zb, range, dmgMul)) continue;

      // 4) Follow the flow field toward the city (or, in the labyrinth, the
      // heroes — the field is seeded on them there).
      // Most of a surge goes straight at the nearest wall; a share still
      // hunts the open doors on the main field.
      const field = zb.swarm && this.swarmFlow && !funnels(this, zb) ? this.swarmFlow : this.flow;
      let dir = !zb.def.air && field.dirAt(zb.x | 0, zb.z | 0);
      // A surge flows like water: each bug weaves off the stream a little.
      if (dir && zb.swarm) dir = floodSteer(this, zb, dir);
      if (dir) {
        this._moveZombie(zb, dir[0], dir[1], zb.def.chase * zb.speedMul, dt, true);
        continue;
      }
      // Off the flow field (local dead spot) — shamble straight at the
      // objective until the field picks us up again. Horde zombies never give
      // up. The anchor is only resolved here, on the rare dead-spot path.
      const anchor = this.hq && this.hq.alive ? { x: this.hq.cx, z: this.hq.cz } : this._nearestHeroPoint(zb);
      if (anchor) {
        const dx = anchor.x - zb.x, dz = anchor.z - zb.z;
        const d = Math.hypot(dx, dz) || 1;
        if (zb.def.air && d < 2.2 && this.hq?.alive && zb.atkT <= 0) {
          zb.atkT = 1.4;
          this._damageBuilding(this.hq, this._zombieDmg(zb) * dmgMul, zb);
          this.emit({ type: 'bite', fromId: zb.id, fx: zb.x, fz: zb.z, tx: anchor.x, tz: anchor.z,
            x: anchor.x, z: anchor.z, targetKind: 'building' });
        } else if (!zb.def.air || d >= 2.2) {
          this._moveZombie(zb, dx / d, dz / d, zb.def.chase * (zb.def.air ? 1 : 0.7) * zb.speedMul, dt, true);
        }
        if (!zb.wave) {
          zb.stuckT = (zb.stuckT || 0) + dt;
          if (zb.stuckT > 6) { // ambient zombies do give up eventually
            zb.stuckT = 0;
            zb.state = WANDER;
            const a = this.rng() * Math.PI * 2;
            zb.dirX = Math.cos(a); zb.dirZ = Math.sin(a);
            zb.timer = 4;
          }
        }
      }
    }
  }

  _enemyCanTarget(zb, unit) {
    return unit.def.air ? !!zb.def.antiAir : !zb.def.airOnly;
  }

  _enemyCanReach(zb, unit, distance, range) {
    return !unit.dead && !unit.stealth && this._enemyCanTarget(zb, unit)
      // Biters cannot climb: a hero up on the rampart walk is out of their reach.
      && (zb.def.air || range > 0 || !unit.hero || deckSegment(this, unit) < 0)
      && (zb.def.air || (range > 0 && distance <= range ** 2)
        || this._walkLine(zb.x, zb.z, unit.x, unit.z));
  }

  _enemyTargetWeight(zb, unit, specialistCombat) {
    if (zb.type === 'brood' && unit.def.air) return 0.2;
    if (!specialistCombat) return 1;
    if (zb.type === 'runner' && (unit.key === 'sniper' || unit.key === 'scout_jeep')) return 0.55;
    if (zb.type === 'burrower' && unit.key === 'siege_tank') return 0.4;
    return 1;
  }

  _windupAmbush(zb, target, damageMultiplier) {
    const sensors = nearbyBuckets(this._unitBuckets, this.units, zb.x, zb.z, 12).some(unit => {
      const radius = unit.def.detectRadius || 0;
      return !unit.dead && unit.rosterUpgrade === 'sensors' && dist2(unit.x, unit.z, zb.x, zb.z) < radius * radius;
    });
    zb.dirX = target.x - zb.x; zb.dirZ = target.z - zb.z;
    const duration = sensors ? 1.24 : 0.73;
    const armorBonus = target.key === 'siege_tank' && !sensors ? 2.1 : 1;
    zb.atkT = 2.1;
    zb.windup = { kind: 'ambush', x: target.x, z: target.z, r: 1.15, t: duration, duration,
      damage: this._zombieDmg(zb) * damageMultiplier * armorBonus };
  }

  _resolveEnemyWindup(zb, dt) {
    const hit=zb.windup;
    hit.t-=dt;
    if(hit.t>1e-8)return;
    zb.windup=null;
    if (hit.kind === 'breach') {
      const target = this.buildings.find(building => building.id === hit.targetId && building.alive);
      if (target) this._damageBuilding(target, hit.damage, zb);
      this.emit({ type: 'groundstrike', kind: hit.kind, x: hit.x, z: hit.z, radius: hit.r, fromId: zb.id });
      return;
    }
    if (hit.kind === 'dive' || hit.kind === 'spore') {
      const target = this.units.find(unit => unit.id === hit.targetId && !unit.dead);
      if (!target || !this._enemyCanTarget(zb, target) || dist2(target.x, target.z, zb.x, zb.z) > (zb.def.ranged + 1) ** 2) return;
      this._damageUnit(target, hit.damage, null, zb);
      this.emit({ type: hit.kind === 'spore' ? 'spit' : 'bite', enemyShot: hit.kind,
        fromId: zb.id, fx: zb.x, fz: zb.z, tx: target.x, tz: target.z,
        x: target.x, z: target.z, sourceAirHeight: zb.def.airHeight,
        targetAirHeight: target.def.airHeight, targetScale: target.hero ? 1.18 : 1 });
      return;
    }
    const groundOpen=(x,z)=>{
      const id=this.occ[z*this.map.size+x];
      return this.map.isWalkable(x,z)&&(!id||this.gateIds.has(id));
    };
    // A melee smash cannot land through a wall raised during its windup or
    // across a blocked diagonal corner. Acid is an intentional arcing lob.
    if(hit.kind==='slam'&&!segOpen(zb.x,zb.z,hit.x,hit.z,groundOpen))return;
    const victims=this.units.filter(u=>{
      if(u.dead || u.def.air || dist2(u.x,u.z,hit.x,hit.z)>hit.r*hit.r)return false;
      // Fixed ground impact cannot pass through a cliff or an intact wall.
      return segOpen(hit.x,hit.z,u.x,u.z,groundOpen);
    }).sort((a,b)=>dist2(a.x,a.z,hit.x,hit.z)-dist2(b.x,b.z,hit.x,hit.z)||a.id-b.id);
    if (hit.kind === 'regent' && !victims.some(u => u.id === hit.targetId)) exposeRegent(this, zb);
    // Full damage at the impact centre; the surrounding splash shares one
    // small budget. A crowded gate must not multiply one brute's damage by
    // the number of troops, since autonomous squads cannot dodge individually.
    const splash=victims.length>1?hit.damage*.25/(victims.length-1):0;
    victims.forEach((u,index)=>this._damageUnit(u,index===0?hit.damage:splash,hit.kind==='slam'?zb:null,zb));
    this.emit({type:'groundstrike',kind:hit.kind,x:hit.x,z:hit.z,radius:hit.r,fromId:zb.id});
  }

  // Spitter: hits structures from outside their reach, so turtling is not a
  // strategy — somebody has to come out.
  _spitAtBuilding(zb, range, dmgMul) {
    // Destroyed structures are absent after restore. Release their stale live
    // references too, or one peer holds still while its restored peer walks.
    if (zb._spitTarget && !zb._spitTarget.alive) zb._spitTarget = null;
    if (zb.atkT > 0) {
      // Already shelling something this cycle; hold position.
      return !!zb._spitTarget;
    }
    let best = null, bd = range * range;
    for (const b of this.buildings) {
      if (!b.alive) continue;
      const d = dist2(zb.x, zb.z, b.cx, b.cz);
      if (d < bd) { bd = d; best = b; }
    }
    zb._spitTarget = best;
    if (!best) return false;
    zb.atkT = 1 / (zb.def.rof || 0.5);
    zb.dirX = best.cx - zb.x; zb.dirZ = best.cz - zb.z;
    this._damageBuilding(best, this._zombieDmg(zb) * dmgMul, zb);
    this.emit({ type: 'spit', fromId: zb.id, fx: zb.x, fz: zb.z, tx: best.cx, tz: best.cz, x: best.cx, z: best.cz, targetKind: 'building' });
    return true;
  }

  // Sieger: walks past your army, ignores it completely, and eats structures.
  _updateSieger(zb, dt, dmgMul) {
    let best = null, bd = Infinity;
    for (const b of this.buildings) {
      if (!b.alive) continue;
      const d = dist2(zb.x, zb.z, b.cx, b.cz);
      if (d < bd) { bd = d; best = b; }
    }
    if (!best) {
      const dir = this.flow.dirAt(zb.x | 0, zb.z | 0);
      if (dir) this._moveZombie(zb, dir[0], dir[1], zb.def.chase * zb.speedMul, dt, true);
      return;
    }
    const dx = best.cx - zb.x, dz = best.cz - zb.z;
    const d = Math.hypot(dx, dz) || 1;
    if (d < best.size / 2 + 1.1) {
      if (zb.atkT <= 0) {
        if (zb.type === 'breaker') {
          const duration = 0.9;
          zb.atkT = 1.65;
          zb.windup = { kind: 'breach', targetId: best.id, x: best.cx, z: best.cz, r: best.size / 2 + 0.7,
            t: duration, duration, damage: this._zombieDmg(zb) * dmgMul };
          zb.dirX = dx / d;
          zb.dirZ = dz / d;
          return;
        }
        zb.atkT = 1.1;
        this._damageBuilding(best, this._zombieDmg(zb) * dmgMul, zb);
        this.emit({ type: 'bite', fromId: zb.id, fx: zb.x, fz: zb.z, tx: best.cx, tz: best.cz, x: best.cx, z: best.cz, targetKind: 'building' });
      }
      return;
    }
    // A beeline across a cliff or a lake parks the sieger on the shore for
    // good — take the horde's flow field until the target is in plain sight.
    // Exact tile walk, at any range: a sieger four tiles from its target
    // with a crag corner between used to beeline into the rock forever
    // (playthrough check, Barrow Hills). Buildings on the line are fine —
    // it chews through those.
    if (!segOpen(zb.x, zb.z, best.cx, best.cz, (x, z) => this.map.isWalkable(x, z))) {
      const dir = this.flow.dirAt(zb.x | 0, zb.z | 0);
      if (dir) { this._moveZombie(zb, dir[0], dir[1], zb.def.chase * zb.speedMul, dt, true); return; }
    }
    this._moveZombie(zb, dx / d, dz / d, zb.def.chase * zb.speedMul, dt, true);
  }

  _moveZombie(zb, dx, dz, speed, dt, canAttack) {
    if (zb.stride) speed *= zb.stride;
    const daily = this.mode === 'daily';
    const nx = simulationCoordinate(zb.x + dx * speed * dt, daily);
    const nz = simulationCoordinate(zb.z + dz * speed * dt, daily);
    const tx = nx | 0, tz = nz | 0;
    if (zb.def.air) {
      if (this.map.inBounds(Math.floor(nx), Math.floor(nz))) {
        zb.x = nx; zb.z = nz; zb.dirX = dx; zb.dirZ = dz;
      }
      return;
    }
    const occId = this.occ[tz * this.map.size + tx];
    // Burrowers bypass barriers, not economic/production buildings. Tunneling
    // into a building source left them circling its zero-distance flow tiles.
    if (occId > 0 && zb.def.burrow && this.buildings.find(b => b.id === occId)?.kind === 'wall') {
      if (this.map.isWalkable(tx, tz)) { zb.x = nx; zb.z = nz; zb.dirX = dx; zb.dirZ = dz; }
      return;
    }
    if (occId > 0 && canAttack) {
      // A surge bug heaps against a wall, and once the heap reaches the
      // deck it climbs over instead of chewing.
      if (zb.swarm && this.buildings.find((o) => o.id === occId)?.kind === 'wall' && pressWall(this, zb, tx, tz)) return;
      // Chew on whatever is in the way (gates included).
      if (zb.atkT <= 0) {
        zb.atkT = 0.85;
        const b = this.buildings.find((o) => o.id === occId);
        if (b) {
          this._damageBuilding(b, this._zombieDmg(zb), zb);
          // Shock fence: every bite bites back.
          if (b.def.zap) {
            this.damageZombie(zb, b.def.zap, b.cx, b.cz);
            zb.slowT = Math.max(zb.slowT || 0, 0.9);
            zb.slowMul = Math.min(zb.slowMul || 1, 0.7);
            this.emit({ type: 'zap', x: zb.x, z: zb.z });
          }
        }
      }
      return;
    }
    if (this.map.isWalkable(tx, tz) && occId === 0 && !groundBlocked(this, nx, nz)) {
      zb.x = nx; zb.z = nz;
      zb.dirX = dx; zb.dirZ = dz;
    } else if (!canAttack) {
      // Wanderer bumped into something — turn around.
      const a = this.rng() * Math.PI * 2;
      zb.dirX = Math.cos(a); zb.dirZ = Math.sin(a);
    } else {
      // Aggro but blocked by terrain: slide along axes, and if both are shut
      // (a cliff notch) plan a short way round over open ground.
      const N = this.map.size, st = speed * dt;
      const free = (x, z) => this.map.isWalkable(x | 0, z | 0) && this.occ[(z | 0) * N + (x | 0)] === 0 && !groundBlocked(this, x, z);
      const slideX = daily ? zb.x + dx * st : nx;
      const slideZ = daily ? zb.z + dz * st : nz;
      if (Math.abs(dx) > 0.2 && free(slideX, zb.z)) {
        zb.x = slideX;
      } else if (Math.abs(dz) > 0.2 && free(zb.x, slideZ)) {
        zb.z = slideZ;
      } else {
        const det = this._detour(zb.x, zb.z, dx, dz, (x, z) => this.map.isWalkable(x, z));
        if (det) {
          const nx2 = simulationCoordinate(zb.x + det[0] * st, daily);
          const nz2 = simulationCoordinate(zb.z + det[1] * st, daily);
          if (!this.map.isWalkable(nx2 | 0, nz2 | 0)) return;
          const occ2 = this.occ[(nz2 | 0) * N + (nx2 | 0)];
          if (occ2 === 0) { zb.x = nx2; zb.z = nz2; }
          else if (zb.atkT <= 0) {
            zb.atkT = 0.85;
            const b = this.buildings.find((o) => o.id === occ2);
            if (b) this._damageBuilding(b, this._zombieDmg(zb), zb);
          }
        }
      }
    }
  }

  _updateUnits(dt) {
    // All troops and heroes acquire from the same battlefield. Commit the
    // tick's rival hits after both sides have had their chance to release.
    const frame = this.conquest ? { contacts: new Map(), hits: [] } : null;
    if (frame) for (const u of this.units) {
      if (u.dead) continue;
      const range = u.hero ? this.heroRange(u) : u.def.range;
      frame.contacts.set(u, rivalContact(this, unitSeat(this, u), u.x, u.z, range, u));
    }
    // Once a hero starts a visible Keep raid, Follow squads can close the
    // last few tiles instead of holding formation behind a ranged commander.
    const raids = this.castleBotsV2 && this.castleRelations ? this.heroes.map((h, p) => {
      if (h.dead || h.raidSeat == null || this.stanceFor(p) !== 'guard') return null;
      const b = raidTarget(this, p, h.raidSeat, false, h.raidSite);
      return b && dist2(h.x, h.z, b.cx, b.cz) <= HERO_VISION_RADIUS ** 2 ? b : null;
    }) : null;
    const combinedArms = combinedArmsFor(this.levelId, this.mode);
    for (const u of this.units) {
      // Temporary allies (Tiger's clones, Aaron's spirit sentinel) expire on
      // their own clock instead of dying to damage. No XP/coins either way —
      // _damageUnit never revives or rewards a non-hero unit's death.
      if (!u.dead && u.expireT != null) {
        u.expireT -= dt;
        if (u.expireT <= (this.conquest ? FIELD_TIME_EPSILON : 0)) {
          u.dead = true;
          this.emit({ type: 'expire', x: u.x, z: u.z });
        }
      }
      if (!u.hero) tickUnitBuffs(u, dt, this.conquest);
      if (u.hasteT > 0) u.hasteT -= dt;
      if (u.dead || u.hero) { if (u.hero) { u.cooldown -= dt; u.retargetT -= dt; } } else {
        u.cooldown -= dt;
        u.retargetT -= dt;
      }
      if (u.dead) continue;
      if (this.castleRelations && unitBuffMod(u, 'stun')) {
        u.moving = false;
        if (u.hero) cancelHeroAttack(u);
        continue;
      }
      if (u.sortiePhase) {
        this._updateSortie(u, dt);
        continue;
      }

      let squadTarget = null;
      const forced = tauntTarget(this, u);
      if (!u.hero) {
        if (forced) this._approachTaunter(u, forced, u.def.speed, dt);
        else if (u.conquestPost === -1) u.moving = false;
        else if (u.conquestPost != null) this._pushLane(u, dt, frame);
        else if(tickDeck(this,u,dt)){} else if (u.holdOrder && (this.stanceFor(u.ownerSeat) === 'guard' || this.stanceFor(u.ownerSeat) === 'attack')) {
          // Long Siege lets the player detach a squad to hold an approach.
          // A new stance spends the order, or a later click replaces it.
          u.route = null;
          const dx = u.holdX - u.x, dz = u.holdZ - u.z;
          const d = Math.hypot(dx, dz);
          const open = this._safeTile(u.holdX, u.holdZ);
          if (d > 1.4 && open) {
            u.moving = this._moveActor(u, dx / d, dz / d, u.def.speed, dt, u.holdX, u.holdZ);
            u.facing = Math.atan2(dx, dz);
          } else {
            u.moving = false;
            const holdPosition = this.level.castleFlagship && this.ironRain && !this.commanderBases;
            if (!open || !holdPosition) u.holdOrder = false;
          }
        } else if (this.stanceFor(u.ownerSeat) === 'guard') {
          // GUARD: escort the nearest living hero, loosely fanned out by id.
          u.route = null;
          let h = null, hd = Infinity;
          for (const hh of this.heroes) {
            if(this.commanderBases && hh!==this.heroes[u.ownerSeat])continue;
            if (hh.dead) continue;
            const d = dist2(u.x, u.z, hh.x, hh.z);
            if (d < hd) { hd = d; h = hh; }
          }
          const raid = raids?.[u.ownerSeat];
          if (h && raid?.alive && !u.temp && dist2(u.x, u.z, h.x, h.z) <= 22 ** 2) {
            squadTarget = raid;
            const dx = raid.cx - u.x, dz = raid.cz - u.z, d = Math.hypot(dx, dz);
            u.facing = Math.atan2(dx, dz);
            u.moving = d > u.def.range + raid.size * .45
              && this._moveActor(u, dx / d, dz / d, u.def.speed, dt, raid.cx, raid.cz);
          } else if (h) {
            const facingX = Math.sin(h.facing || 0), facingZ = Math.cos(h.facing || 0);
            const [ox, oz] = this._formationOffset(u, facingX, facingZ, 1.05);
            let tx = h.x - facingX * 2.1 + ox, tz = h.z - facingZ * 2.1 + oz;
            if (this.conquest) {
              // Stay with the captain if the slot is in water or on the
              // far side of a tower. Regain formation once it clears.
              if (!this.clearStride(h, tx, tz)) { tx = h.x; tz = h.z; }
              [tx, tz] = nearestConquestGround(this, u, tx, tz);
            }
            const dx = tx - u.x, dz = tz - u.z;
            const d = Math.hypot(dx, dz);
            if (d > 1.2) {
              const sprint = d > 7 ? 1.4 : 1;
              u.moving = this._moveActor(u, dx / d, dz / d, u.def.speed * sprint, dt, tx, tz);
              u.facing = Math.atan2(dx, dz);
            } else u.moving = false;
          }
        } else if (this.stanceFor(u.ownerSeat) === 'attack') {
          // ATTACK: creep-wave. Fight what's in front of you; otherwise walk
          // the lanes to the next thing that isn't ours yet.
          this._pushLane(u, dt, frame);
        } else {
          // DEFEND: drift back to the hold point if shoved away.
          u.route = null;
          // Construction can cover a formation slot. The goal field then
          // ends on adjacent open tiles: a defender already there has arrived.
          // Trying to reach the occupied point oscillates through fallback
          // detours, reporting movement forever without making progress.
          if (!u.def.air && !this._safeTile(u.holdX, u.holdZ)
            && this._fieldReach(u, u.holdX, u.holdZ) === 0) {
            u.holdX = u.x; u.holdZ = u.z;
          }
          const dx = u.holdX - u.x, dz = u.holdZ - u.z;
          const d = Math.hypot(dx, dz);
          if (d > 1.4) {
            // A slot it cannot reach (shoved behind a house) is close enough.
            u.moving = this._moveActor(u, dx / d, dz / d, u.def.speed * 0.8, dt, u.holdX, u.holdZ);
            u.facing = Math.atan2(dx, dz);
            if (!u.moving && d < 6) { u.holdX = u.x; u.holdZ = u.z; }
          } else u.moving = false;
        }
      }

      // Auto-attack — units fire even while moving. A weaving hero is a blade
      // between worlds: no gunfire until the threads release him.
      if (u.hero && u.swapCd > 0) u.swapCd = Math.max(0, u.swapCd - dt);
      if (u.hero && u.weaveT > 0) { cancelHeroAttack(u); u.target = null; u.targetNest = null; continue; }
      const haste = attackHaste(u);
      // Resolve the chosen target before looking for incidental contacts.
      // A focused hero holds position. An attack order may pursue, but
      // never fires at a bystander while the chosen target is out of reach.
      const pursuing = u.hero && u.orderKind === 'attack' && u.orderId != null;
      const priority = pursuing ? u.orderId : u.focusId;
      let focus = forced;
      if (!forced && priority != null) {
        focus = combatTarget(this, u, priority);
        if (!focus || !canShootEnemy(u, focus) || (u.hero && !pursuing && !this.canFocusEnemy(u, focus))) {
          u.focusId = null;
          u.retargetT = 0;
          focus = null;
          if (pursuing) {
            cancelHeroAttack(u);
            u.target = u.targetNest = null;
            continue; // _followHeroOrder releases the invalid pursuit.
          }
        }
      }
      if(this.castleRelations){
        const p=unitSeat(this,u),range=u.hero?this.heroRange(u):u.def.range;
        const keep=u.hero && u.raidSeat!=null ? raidTarget(this,p,u.raidSeat,false,u.raidSite) : squadTarget;
        let target = null;
        if (focus) {
          if (isRivalSpellTarget(this, u, focus)) {
            target = focus;
            if (!u.hero && dist2(u.x, u.z, target.x, target.z) > range * range) {
              u.target = u.targetNest = null;
              continue;
            }
          }
        } else if (keep && Math.hypot(keep.cx-u.x,keep.cz-u.z)<=range+keep.size*.5) {
          target = keep;
        } else if (keep && u.hero && this.conquest) {
          // An explicit Siege walks past incidental contacts. Orders update
          // movement after combat, so the first approach tick may be idle.
          cancelHeroAttack(u);
          u.target = u.targetNest = null;
          continue;
        } else if (u.hero || this.hqFor(p)) {
          target = frame ? frame.contacts.get(u) : rivalContact(this, p, u.x, u.z, range, u);
        }
        if(target){
          u.target=null;u.targetNest=null;
          if (u.hero && (target.plotId == null || this.conquest)) {
            updateHeroAttack(this, u, dt, spellAttackSpeed(u) * haste * (1 + u.mods.rof), target, !!forced, frame?.hits);
          } else {
            if (u.hero) cancelHeroAttack(u);
            if (u.cooldown <= 0) {
              const weapon = u.weapon || u.def;
              const fieldTroop = this.conquest && !u.hero;
              u.cooldown = 1 / Math.max(.1, (weapon.rof || 1) * (fieldTroop ? haste : 1));
              // Like hero attacks, troops can crit a rival but never a building.
              const crit = fieldTroop && target.plotId == null && u.auraCrit > 0 && this.rng() < u.auraCrit;
              const damage = u.hero ? this.heroDmg(u) : u.def.dmg * (u.auraDmg || 1) * (crit ? 1.75 : 1);
              strikeRival(this, u, target, damage, frame?.hits);
            }
          }
          continue;
        }
      }
      if (u.retargetT <= 0 || (u.target && u.target.dead) || (u.hero && !u.target && !u.targetNest)) {
        u.retargetT = 0.25;
        // Pushing troops HUNT (see far beyond weapon range); everyone else
        // only engages what wanders into range.
        const hunting = !u.hero && this.stanceFor(u.ownerSeat) === 'attack';
        const range = u.hero ? this.heroRange(u) : u.def.range;
        // A pushing squad only stops for what is actually on top of it.
        const seek = hunting ? Math.max(range + 2, 10) : range;
        let best = null, bd = seek * seek, bestScore = Infinity, bestInRange = false;
        const tactical = combinedArms && !u.hero;
        for (const zb of nearbyBuckets(this._zombieBuckets, this.zombies, u.x, u.z, seek)) {
          if (zb.dead || !canShootEnemy(u, zb)) continue;
          const d = dist2(u.x, u.z, zb.x, zb.z);
          if (d >= seek * seek) continue;
          const matchup = tactical ? troopDamageMultiplier(u, zb) : 1;
          const score = d / (matchup * matchup);
          // Always prefer an immediate shot to a better match we must chase.
          const inRange = d <= range * range;
          if (tactical && bestInRange && !inRange) continue;
          if (score >= bestScore && (!tactical || bestInRange || !inRange)) continue;
          if (tactical && hunting && !u.def.air && !zb.def.air && this._wallBetween(u.x, u.z, zb.x, zb.z)) continue;
          bd = d;
          bestScore = score;
          bestInRange = inRange;
          best = zb;
        }
        // Hunting troops do not acquire contacts through stone: a squad
        // sealed behind its own rampart would stand at the wall firing at a
        // zombie it can never reach on foot, looking stuck in base forever
        // (QA 2026-08-17). Wall-less sight stays for defenders — firing over
        // the rampart from a hold point is legal defense, not a trap.
        if (!tactical && hunting && best && this._wallBetween(u.x, u.z, best.x, best.z)) best = null;
        u.target = best;
        // Siege priority. A squad that has marched all the way to a hive must
        // shoot the HIVE, not the endless garrison around it — otherwise the
        // garrison is an infinite shield and the nest never takes a scratch.
        // Anything actually in your face still comes first.
        u.targetNest = null;
        let bn = null, bnd = (range + 2.5) ** 2;
        for (const n of this.nests) {
          if (!n.alive) continue;
          const d = dist2(u.x, u.z, n.x, n.z);
          if (d < bnd) { bnd = d; bn = n; }
        }
        const intercept = u.def.antiAir && best?.def.air && bestInRange;
        if (bn && !intercept && (!best || bd > SIEGE_GUARD_R * SIEGE_GUARD_R)) {
          u.targetNest = bn;
          u.target = null;
        }
      }
      if(focus){u.target=focus;u.targetNest=null;}
      if (u.hero) {
        updateHeroAttack(this, u, dt, spellAttackSpeed(u) * haste * (1 + u.mods.rof));
        continue;
      }

      if (u.cooldown > 0) continue;
      const weapon = u.def;
      const enemy = u.target && !u.target.dead && canShootEnemy(u, u.target) ? u.target : null;
      const nest = u.targetNest?.alive ? u.targetNest : null;
      const target = enemy || nest;
      if (!target) continue;
      const range = weapon.range + (enemy ? 0 : 2.5);
      if (dist2(u.x, u.z, target.x, target.z) > range * range) continue;

      u.cooldown = 1 / (weapon.rof * haste);
      u.facing = Math.atan2(target.x - u.x, target.z - u.z);
      const critChance = u.auraCrit || 0;
      const crit = critChance > 0 && this.rng() < critChance;
      let damage = weapon.dmg * (u.auraDmg || 1) * (1 + this.relicMods.troopDmg) * (crit ? 1.75 : 1);
      if (this.siegeDoctrine?.choices[1] === 'volley') damage *= 1.3;
      if (!enemy && this.siegeDoctrine?.choices[2] === 'sappers') damage *= 1.6;
      const hpBefore = target.hp;
      if (enemy) {
        const multiplier = combinedArms ? troopDamageMultiplier(u, enemy) : 1;
        this.damageZombie(enemy, damage * multiplier, u.x, u.z, weapon.types || null, null, false, u);
        if (weapon.splash) {
          const radius2 = weapon.splash ** 2;
          for (const other of nearbyBuckets(this._zombieBuckets, this.zombies, enemy.x, enemy.z, weapon.splash)) {
            if (other === enemy || other.dead || !canShootEnemy(u, other)) continue;
            if (dist2(enemy.x, enemy.z, other.x, other.z) > radius2) continue;
            const m = combinedArms ? troopDamageMultiplier(u, other) : 1;
            this.damageZombie(other, damage * m * 0.55, u.x, u.z, weapon.types || null, null, false, u);
          }
        }
      } else {
        const supported = this.ironRain?.longSiege && this.soloCastleExpansion && supportedSiegeVolley(this, u, nest);
        this._damageNest(nest, damage * (weapon.groundDamage || 1) * (supported ? 1.35 : 1));
      }
      this.emit({
        type: 'shot', kind: u.key, fromId: u.id, heroKey: null,
        fx: u.x, fz: u.z, tx: target.x, tz: target.z, fy: (weapon.muzzleHeight || 0.7) + wallHeight(u),
        ...(enemy ? { targetScale: enemy.def.scale, targetAirHeight: enemy.def.airHeight }
          : { targetKind: 'nest' }),
        damage: Math.max(0, hpBefore - target.hp), crit,
      });
      if (weapon.noise > 0) this.wakeZombies(u.x, u.z, weapon.noise);
    }
    if (frame) for (const hit of frame.hits) hit();
  }

  // One squad's push: engage what's in front, else walk the lane to the next
  // piece of ground that isn't ours. No micro — the player only chose a stance.
  _pushLane(u, dt, frame = null) {
    if (this.level.laneDuel) { pushLaneDuel(this, u, dt, frame); return; }
    if (u.def.air) { this._pushAircraft(u, dt); return; }
    // Something in weapon reach? Stand and fight.
    if (u.target && !u.target.dead) {
      const d = Math.hypot(u.target.x - u.x, u.target.z - u.z);
      if (d > u.def.range * 0.85) {
        // Chasing a contact that stands on the far side of stone is the
        // quiet version of the sealed-base bug: the squad grinds the wall
        // forever because the retarget cycle re-acquires the same zombie
        // through the rampart. Drop it and let the push (and the gate exit)
        // take over; standing fire over walls stays legal below.
        if (this._wallBetween(u.x, u.z, u.target.x, u.target.z)
          || !this._walkLine(u.x, u.z, u.target.x, u.target.z)) {
          // ...and the same across water or a crag: chasing in a straight
          // line there pins the squad to the shore.
          u.target = null;
          u.retargetT = Math.max(u.retargetT || 0, 1); // walk a beat before re-acquiring
        } else {
          this._moveActor(u, (u.target.x - u.x) / d, (u.target.z - u.z) / d, u.def.speed, dt);
          u.facing = Math.atan2(u.target.x - u.x, u.target.z - u.z);
          u.moving = true;
        }
      } else u.moving = false;
      if (u.target) return;
    }
    if (u.targetNest && u.targetNest.alive) {
      const n = u.targetNest;
      const dx = n.x - u.x, dz = n.z - u.z;
      const d = Math.hypot(dx, dz) || 1;
      if (d > u.def.range + 1.2) {
        if (this._wallBetween(u.x, u.z, n.x, n.z)) {
          // The hive is behind our own wall — route to it, don't grind at it.
          u.targetNest = null;
        } else {
          u.moving = this._moveActor(u, dx / d, dz / d, u.def.speed, dt, n.x, n.z, true);
          u.facing = Math.atan2(dx, dz);
        }
      } else u.moving = false;
      if (u.targetNest) return;
    }

    // Gate-exit: a squad caught inside its own walls walks the exit field
    // down to the nearest gate. dirAt goes null exactly on the gate tile
    // (it is the field's minimum) — that is "out", and normal routing
    // resumes from the threshold instead of from behind the rampart.
    if (u.gateCool > 0) u.gateCool -= dt;
    if (u.gateExit) {
      const ex = u.x | 0, ez = u.z | 0;
      const d = this.exitField.distAt(ex, ez);
      const dir = this.exitField.dirAt(ex, ez);
      if (d === 0) {
        // On the gate itself — the field's minimum. Out. Return now: the
        // repath below this block would otherwise assign a lane route whose
        // nearest node is back inside, and the beeline would never run.
        u.gateExit = false;
        u.gateCool = 2;             // beeline straight through the door below
        u.route = null;
        u.repathT = 0;
        return;
      } else if (dir) {
        // Remember the march: the last descent step points through the arch,
        // and the cooldown beeline below reuses it. Repathing during the
        // cooldown instead hands the squad a wall-crossing lane route whose
        // nearest node is INSIDE the compound — it would walk straight back
        // in and oscillate on the threshold forever.
        u.exitDx = dir[0]; u.exitDz = dir[1];
        this._moveActor(u, dir[0], dir[1], u.def.speed, dt);
        u.facing = Math.atan2(dir[0], dir[1]);
        u.moving = true;
        return;
      } else {
        // Wedged in a corner with distance still to walk: shove past it.
        // dirAt null here is NOT arrival — treating it as such is the
        // oscillation that kept squads bouncing off their own junctions.
        const spot = this._exitUnstick(ex, ez);
        if (spot) { u.x = spot[0] + 0.5; u.z = spot[1] + 0.5; u.moving = true; return; }
        u.gateExit = false;         // truly wedged — let lane routing try a way around
        u.gateCool = 1;
        u.route = null;
        u.repathT = 0;
      }
    } else if (u.gateCool > 0 && u.exitDx != null) {
      // Fresh off the gate: keep walking the way the arch pointed — do NOT
      // repath while the nearest lane node may still be inside the walls.
      const moved = this._moveActor(u, u.exitDx, u.exitDz, u.def.speed, dt);
      u.facing = Math.atan2(u.exitDx, u.exitDz);
      u.moving = true;
      if (!moved || u.gateCool <= 0) u.exitDx = u.exitDz = null;
      else return;
    } else if (u.targetGi >= 0 && !u.route) {
      // The direct approach has no route and therefore no watchdog — a squad
      // marching straight at an objective across a wall would grind it forever
      // without ever tripping the stuck timer. Check before it starts.
      const [tx, tz] = this._giPoint(u.targetGi);
      if (this._wantsGate(u, tx, tz)) u.gateExit = true;
    }

    // Re-pick a destination when we have none, or when ours went friendly.
    const holder = this._isHolder(u);
    const stale = u.targetGi < 0
      || (!holder && u.targetGi < this.nodes.length && this.nodes[u.targetGi].owner === 'player' && !u.route)
      || (u.targetGi >= this.nodes.length && u.targetGi < this.nodes.length + this.nests.length
          && !this.nests[u.targetGi - this.nodes.length].alive
          && !(this.mode === 'survival' && !this.liveNests()));
    u.repathT = (u.repathT || 0) - dt;
    if (stale || (!u.route && u.repathT <= 0)) {
      u.repathT = 1.5;
      const gi = this._pickPushTarget(u);
      if (gi >= 0 && gi !== u.targetGi) {
        u.targetGi = gi;
        u.targetNodeId = gi < this.nodes.length ? gi : null;
        this._routeTo(u, gi);
      } else if (gi >= 0 && !u.route) {
        this._routeTo(u, gi);
      }
    }

    if (u.route && this._followRoute(u, u.def.speed, dt)) { u.moving = true; return; }

    // Arrived: hold the ground so the capture ticks over.
    if (u.targetGi >= 0) {
      const [tx, tz] = this._giPoint(u.targetGi);
      const rawX = tx - u.x, rawZ = tz - u.z;
      const [ox, oz] = this._formationOffset(u, rawX, rawZ);
      const dx = tx + ox - u.x, dz = tz + oz - u.z;
      const d = Math.hypot(dx, dz);
      if (d > 3.5 && !(Math.hypot(tx - u.x, tz - u.z) < 7 && this._fieldReach(u, tx + ox, tz + oz) === -1)) {
        // A formation slot on rock or inside a building: hold where we are.
        u.moving = this._moveActor(u, dx / d, dz / d, u.def.speed, dt, tx + ox, tz + oz, true);
        u.facing = Math.atan2(dx, dz);
        if (u.moving || Math.hypot(tx - u.x, tz - u.z) > 8) return;
      }
    }
    u.moving = false;
  }

  _pushAircraft(unit, dt) {
    const enemy = unit.target && !unit.target.dead && canShootEnemy(unit, unit.target) ? unit.target : null;
    const nest = unit.targetNest?.alive ? unit.targetNest : null;
    const contact = enemy || nest;
    unit.repathT = (unit.repathT || 0) - dt;
    if (!contact && unit.repathT <= 0) {
      unit.repathT = 1.5;
      unit.targetGi = this._pickPushTarget(unit);
    }
    const goal = contact ? [contact.x, contact.z] : unit.targetGi >= 0 ? this._giPoint(unit.targetGi) : null;
    const stop = contact ? unit.def.range * 0.84 : 4;
    unit.moving = false;
    if (!goal) return;
    const dx = goal[0] - unit.x, dz = goal[1] - unit.z;
    const distance = Math.hypot(dx, dz);
    if (distance <= stop) return;
    unit.moving = this._moveActor(unit, dx / distance, dz / distance, unit.def.speed, dt);
    unit.facing = Math.atan2(dx, dz);
  }

  _damageNest(n, dmg) {
    if (!n.alive) return;
    if (this.mode === 'labyrinth') {
      const def = this.map.labyrinthLayout?.encounters?.find((e) => e.nest === n.id);
      const state = def && this.labyrinthEncounters.find((e) => e.key === def.key);
      // A long-range shot must not bypass a fork, its waves or its blessing.
      if ((this.soloTrial && state?.status !== 'active')
          || (def?.kind === 'holdout' && state && state.wave < def.waves)) {
        this.emit({ type: 'shieldhit', x: n.x, z: n.z });
        return;
      }
    }
    // The final commander deploys from a still-living base, never its ruins.
    if (!this.level.castleFlagship && this.ironRain && !this.ironRain.commanderReleased && this.liveNests() === 1) {
      this.ironRain.commanderReleased = true;
      this._spawnBoss(n.id);
    }
    const beforeHp=n.hp;
    n.hp -= dmg;
    if(this.level.castleFlagship && n.hp>0){
      for(const fraction of [.67,.34])if(beforeHp>n.maxHp*fraction && n.hp<=n.maxHp*fraction){
        this.msg(n.name+' deploys its reserve!', 'bad');
        this._spawnHorde(4+n.id,[n.id],{[STRONGHOLDS[n.id].type]:1});
      }
    }
    this.emit({ type: 'bhit', x: n.x, z: n.z });
    // A hive under the knife spits defenders. Razing one is a siege you have
    // to commit to, not a speed bump you walk over.
    if (!this.soloTrial && !this.level.laneTest && (n.defendT || 0) <= this.time && (!this.ironRain || n.hp > 0)) {
      n.defendT = this.time + 9;
      const w = hiveSquad(this.threat, hordeCountMult(this.diff.mult) * this.level.mult, this._mixThreat());
      this._spawnHorde(Math.max(4, Math.round(w.size * 0.8)), [n.id], w.types);
      this.emit({ type: 'hivemuster', x: n.x, z: n.z });
    }
    if (n.hp <= 0) {
      n.alive = false;
      n.hp = 0;
      this.stats.nests++;
      if(this.ironRain && this.level.castleFlagship)this.ironRain.lastStronghold=n.id;
      if (!this.ironRain) this.threat = Math.min(THREAT.max, this.threat + THREAT.perNestRazed);
      // Razing a hive pays: a fountain of gold from the corpse-hoard.
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        this._spawnCoin(n.x + Math.cos(a) * 1.8, n.z + Math.sin(a) * 1.8, Math.ceil(DROPS.nestCoins / 6), n.x, n.z);
      }
      // The hoard the hive was sitting on is out in the open now.
      for (const l of this.loot) {
        if (l.hidden && dist2(l.x, l.z, n.x, n.z) < 100) {
          l.hidden = false;
          this.emit({ type: 'lootseen', x: l.x, z: l.z, key: l.key, id: l.id });
        }
      }
      const left = this.liveNests();
      this.emit({ type: 'nestdown', x: n.x, z: n.z });
      if (!this.soloTrial) this.msg(`🔥 A hive nest is razed! ${left ? `${left} still mustering.` : this.mode === 'survival' ? 'Enemy columns keep coming. Large armies draw extra brutes.' : 'The land holds its breath…'}`, 'info');
      if (this.mode === 'labyrinth') {
        // A cleared chamber is the run's progress made physical: the fallen
        // now return here, and the chamber pays its blessing.
        this.checkpoint = { x: n.x, z: n.z };
        this._offerBlessings();
      }
    }
  }

  // Tower targeting doctrine — the free tactical decision.
  _towerPick(b) {
    const r2 = b.def.range * b.def.range;
    const mode = TOWER_PRIORITY[b.priority || 0].key;
    let best = null, bd = r2, bestScore = -Infinity;
    for (const zb of this.zombies) {
      if (zb.dead || (zb.def.air && b.def.branch === 'flame')) continue;
      const d = dist2(b.cx, b.cz, zb.x, zb.z);
      if (d > r2) continue;
      if (mode === 'nearest') {
        if (d < bd) { bd = d; best = zb; }
        continue;
      }
      let score;
      if (mode === 'strongest') score = zb.hp;
      else if (mode === 'siege') score = (zb.def.siege || zb.boss ? 1e6 : 0) - d;
      else score = (zb.def.ranged || zb.def.call ? 1e6 : 0) - d;
      // Ties (and "nothing matches") fall back to nearest.
      score -= d * 1e-3;
      if (score > bestScore) { bestScore = score; best = zb; }
    }
    return best;
  }

  _updateTowers(dt) {
    for (const b of this.buildings) {
      if (!b.alive || !b.def.dmg || !b.def.range || !b.def.rof) continue;
      b.cooldown -= dt;
      if (b.stunT > 0) { b.stunT -= dt; continue; }
      if (b.cooldown > 0) continue;
      if(this.castleRelations && b.ownerSeat!=null){
        const enemy=rivalContact(this,b.ownerSeat,b.cx,b.cz,b.def.range);
        if(enemy){b.cooldown=1/b.def.rof;strikeRival(this,b,enemy,b.def.dmg);continue;}
      }
      const best = this._towerPick(b);
      if (best) {
        b.cooldown = 1 / b.def.rof;
        let tdmg = b.def.dmg * (1 + this.relicMods.towerDmg) * (best.def.air ? 0.55 : 1);
        if (this.siegeDoctrine?.choices[1] === 'crossfire') tdmg *= 1.4;
        const plot = this.plots.find((p) => p.id === b.plotId);
        const shotY = b.kind === 'outpost'
          ? 1.75 + (((plot && plot.tier) || 1) - 1) * 0.28
          : 2.2 + ((plot && plot.tier) || 1) * 0.45 + 0.48;
        const shotKind = b.kind === 'outpost'
          ? (b.def.splash ? 'outpostSiege' : 'outpost')
          : (b.def.branch === 'ballista' ? 'ballista' : 'tower');
        if (b.def.splash) {
          const s2 = b.def.splash * b.def.splash;
          for (const zb of this.zombies) {
            if (!zb.dead && !!best.def.air === !!zb.def.air && dist2(best.x, best.z, zb.x, zb.z) <= s2) this.damageZombie(zb, tdmg, b.cx, b.cz);
          }
          this.emit({ type: 'shot', kind: b.kind === 'outpost' ? shotKind : 'flame', buildingId: b.id, fx: b.cx, fz: b.cz, tx: best.x, tz: best.z, fy: shotY, targetScale: best.def.scale, targetAirHeight: best.def.airHeight });
        } else {
          this.damageZombie(best, tdmg, b.cx, b.cz);
          this.emit({ type: 'shot', kind: shotKind, buildingId: b.id, fx: b.cx, fz: b.cz, tx: best.x, tz: best.z, fy: shotY, targetScale: best.def.scale, targetAirHeight: best.def.airHeight });
        }
        b.lastTx = best.x; b.lastTz = best.z;
        this.wakeZombies(b.cx, b.cz, b.kind === 'outpost' ? 7 : 9);
      }
    }
  }

  _cleanup() {
    if (this.zombies.some((z) => z.dead)) this.zombies = this.zombies.filter((z) => !z.dead);
    if (this.units.some((u) => u.dead)) {
      this.units = this.units.filter((u) => !u.dead);
      // Drop the chase when its troop leaves the snapshot. This is the same
      // invalidation _updateZombies would do before its next target search.
      // Dead heroes remain in the hero roster. Daily uses its own replay rules.
      if (this.mode !== 'daily') for (const z of this.zombies) {
        if (!z.targetU?.dead || z.targetU.hero) continue;
        z.targetU = null;
        z.retarget = 0;
      }
    }
  }

  aggroCount() {
    let n = 0;
    for (const zb of this.zombies) if (zb.state === AGGRO) n++;
    return n;
  }
}

// ---------------------------------------------------------------------------
// Run scoring (read-only)
// ---------------------------------------------------------------------------
// The simulation has always kept the numbers a run is judged by — kills, coins,
// hives razed, nodes taken, the Threat it reached. This is the one place that
// folds them into a single score, so the end screen, the profile and the
// meta-progression layer (`src/meta.js`) all read the SAME number instead of
// each inventing one. It reads the game and writes nothing: calling it mid-run
// is legal and cannot perturb the sim or a lockstep hash.
export const RUN_SCORE_WEIGHTS = {
  kill: 1, coin: 0.5, nest: 150, node: 40, built: 5, lost: -10, threat: 25,
  boss: 200, win: 1.5, loss: 0.6,
};

export function runScore(game) {
  const stats = (game && game.stats) || {};
  const num = (v) => (Number.isFinite(v) ? v : 0);
  const W = RUN_SCORE_WEIGHTS;
  const level = game && game.level ? game.level : null;
  const mult = level?.rewardMult ?? (level && Number.isFinite(level.mult) ? level.mult : 1);
  const won = !!(game && game.won);
  const bossKilled = stats.bossKillT != null;
  const raw = num(stats.kills) * W.kill
    + num(stats.coins) * W.coin
    + num(stats.nests) * W.nest
    + num(stats.nodes) * W.node
    + num(stats.built) * W.built
    + num(stats.lost) * W.lost
    + Math.max(0, num(game && game.threatLevel) - 1) * W.threat
    + (bossKilled ? W.boss : 0);
  // A loss still scores — half a war is still a war — but never below zero,
  // whatever the building losses did to the raw total.
  const score = Math.max(0, Math.round(raw * mult * (won ? W.win : W.loss)));
  return {
    score, won, bossKilled,
    mode: (game && game.mode) || 'campaign',
    levelId: (game && game.levelId) || 0,
    worldKind: (level && level.worldKind) || (level && level.labyrinth ? 'labyrinth' : 'earth'),
    mult, threatLevel: num(game && game.threatLevel),
    time: num(game && game.time),
    kills: num(stats.kills), coins: num(stats.coins), nests: num(stats.nests),
    nodes: num(stats.nodes), built: num(stats.built), lost: num(stats.lost),
    bestHeld: num(stats.bestHeld), heroDeaths: num(stats.heroDeaths),
  };
}
