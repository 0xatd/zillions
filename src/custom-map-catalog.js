import { CUSTOM_LEVELS, LABYRINTH_LEVELS, LEVELS, CASTLE_FLAGSHIP_ID, CAULDRON_ID, SPILLWAY_ID, levelById } from './config.js';
import { LANE_DUEL_ID } from './lane-test.js';
import { scenarioCollections } from './scenario-journey.js';
import { combinedArmsFor } from './combined-arms.js';

const CAMPAIGN_DESCRIPTIONS = {
  1: 'Build a frontier fortress, hold the forest approaches, then lead your army against three hives.',
  2: 'Fortify a river bend, then choose between safe nearby income and richer deposits farther from your defenses.',
  3: 'Defend an exposed industrial outpost. Shift your hero and reserves between separated enemy approaches.',
  4: 'Scout the hollows before committing your army. Break four hives and stop the Gravelord from raising the dead.',
  5: 'Defend the three passes across the rift. Destroy five hives and bring down the Zillion.',
};

// Scripted scenario forces are separate from the computer commanders a host can seat.
export function scriptedOpponent(level, mode) {
  if (level.terrainStudy || level.laneDuel) return null;
  if (level.laneTest) return 'East Outpost';
  if (level.castleFlagship) return 'Invasion Forces';
  if (mode === 'survival') return 'Endless Horde';
  if (level.labyrinth) return 'Labyrinth Brood';
  return level.castleTrial || level.nests > 0 ? 'Hive Forces' : null;
}

const LANE_RULES = [
  { key: 'practice', label: 'Lane Practice' },
  { key: 'duel', label: 'Duel', level: LANE_DUEL_ID, name: 'Twin Outposts', players: '2',
    description: levelById(LANE_DUEL_ID).blurb },
];
// A lobby can change rules without changing the underlying level.
export function roomMapName(level, mode) {
  if (mode === 'battle-or-ally') return 'Iron Rain — Battle or Ally';
  if (mode === 'survival' && Number(level) === 1) return 'Endless Siege';
  return levelById(level).name;
}

// Deployment and arrival share a short objective. Keep presentation names
// separate from terrain names when two modes use the same level.
export function scenarioBrief(level, mode) {
  let blurb;
  if (mode === 'survival') {
    if (level.id === CAULDRON_ID) blurb = 'Your Keep is ready. Guard all four gates and hold as long as you can.';
    else if (level.id === SPILLWAY_ID) blurb = 'Your Keep is ready. Defend the bridge and causeway against endless waves.';
    else if (level.id === 1) blurb = 'Found a Keep at a gold flag and hold as long as you can. Waves continue after the last hive falls.';
  } else if (mode === 'labyrinth' && level.labyrinth) {
    blurb = `Choose a path at each fork. Clear four chambers and defeat ${level.boss.name}.`;
  } else if (mode === 'battle-or-ally' && level.castleFlagship) {
    blurb = IRON_RAIN_RULES.find(rule => rule.mode === mode)?.description;
  } else if (mode === 'campaign') {
    if (level.castleFlagship) blurb = 'Found your Keep. Break all 12 invasion fronts, then defeat the Regent.';
    else if (level.laneTest && !level.laneDuel) blurb = 'Escort your troops down the lane. Defend the West Keep and destroy the East Outpost.';
    else if (LEVELS.some(map => map.id === level.id)) {
      blurb = `Claim a gold flag to build your Keep. Destroy all ${level.nests} hives and defeat ${level.boss.name}.`;
    }
  }
  return blurb ? { name: roomMapName(level.id, mode), blurb } : null;
}

const IRON_RAIN_RULES = [
  { key: 'siege', label: 'The Long Siege' },
  { key: 'battle-or-ally', label: 'Battle or Ally', mode: 'battle-or-ally',
    name: roomMapName(CASTLE_FLAGSHIP_ID, 'battle-or-ally'), players: '2–4', supportsSolo: false,
    rules: 'Rival Keeps', description: 'Hold a ruin for 15 seconds to establish your Keep. Fight rivals or offer an alliance. The last side standing wins.' },
];

export function customMapCatalog({ includeLocal = false } = {}) {
  const maps = [
    ...LEVELS.map(level => ({
      id: `campaign-${level.id}`,
      level: level.id,
      mode: 'campaign',
      name: level.name,
      players: '1–4',
      description: CAMPAIGN_DESCRIPTIONS[level.id] || level.blurb || level.desc || 'Build, defend, and lead the counterattack.',
    })),
    ...CUSTOM_LEVELS.filter(level => !level.laneDuel && (level.castleFlagship || level.laneTest || includeLocal)).map(level => ({
      id: `study-${level.id}`,
      level: level.id,
      mode: 'campaign',
      name: level.name,
      players: level.laneTest || level.castleTrial || level.castleFlagship ? '1–4' : 'Solo',
      format: level.laneTest ? 'One lane · prebuilt bases' : level.castleFlagship ? 'Full siege · about 2 hours' : level.castleTrial ? 'Short trial' : 'Terrain study',
      localOnly: !level.laneTest && !level.castleTrial && !level.castleFlagship,
      laneRules: !!level.laneTest,
      rulesets: level.laneTest ? LANE_RULES : level.castleFlagship ? IRON_RAIN_RULES : null,
      description: level.laneTest ? 'Start with a Keep and troops. Escort your first wave down the lane to destroy the East Outpost.' : level.blurb,
    })),
    ...LABYRINTH_LEVELS.map(level => ({
      id: `labyrinth-${level.id}`,
      level: level.id,
      mode: 'labyrinth',
      name: level.name,
      players: '1–3',
      description: `Lead your hero without a base. Choose a path at two forks, clear four chambers and defeat ${level.boss.name}.`,
    })),
    {
      id: 'survival-1',
      level: 1,
      mode: 'survival',
      name: roomMapName(1, 'survival'),
      players: '1–4',
      description: 'Hold the Keep. Even after the last hive falls, enemy columns keep coming.',
    },
    {
      id: `survival-${CAULDRON_ID}`,
      level: CAULDRON_ID,
      mode: 'survival',
      name: 'The Cauldron',
      players: '1–4',
      format: 'Prebuilt hold · four lanes',
      description: 'A fortress stands ready. Move between its four gates to stop the horde. Climb the ramps to fight from the walls.',
    },
    {
      id: `survival-${SPILLWAY_ID}`,
      level: SPILLWAY_ID,
      mode: 'survival',
      name: 'The Spillway',
      players: '1–4',
      format: 'Ridge and river hold · four lanes',
      description: 'Begin on a fortified ridge. Defend the bridge and causeway, then fall back when swarms climb the walls.',
    },
  ];
  return scenarioCollections(maps).map(map => {
    const arsenal = combinedArmsFor(map.level, map.mode);
    return {
      ...map,
      supportsSolo: map.mode !== 'battle-or-ally',
      supportsHosting: !map.localOnly,
      rules: arsenal ? (arsenal.air ? 'Armor and air support' : 'Scout and armor production') : map.format,
    };
  });
}
