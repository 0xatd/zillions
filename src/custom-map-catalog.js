import { CUSTOM_LEVELS, LABYRINTH_LEVELS, LEVELS } from './config.js';
import { combinedArmsFor } from './combined-arms.js';

const CAMPAIGN_DESCRIPTIONS = {
  1: 'Build a frontier fortress, hold the forest approaches, then lead your army against three hives.',
  2: 'Fortify a river bend, then choose between safe nearby income and richer deposits farther from your defenses.',
  3: 'Defend an exposed industrial outpost. Shift your hero and reserves between separated enemy approaches.',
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
      description: level.blurb,
    })),
    ...CUSTOM_LEVELS.filter(level => level.castleFlagship).map(level => ({
      id: 'castle-battle-or-ally',
      level: level.id,
      mode: 'battle-or-ally',
      name: 'Iron Rain — Battle or Ally',
      players: '2–4',
      format: 'Rival Keeps',
      description: 'Hold a ruin for 15 seconds to establish your Keep. Fight rival Keeps or offer an alliance. The last side standing wins.',
    })),
    ...LABYRINTH_LEVELS.map(level => ({
      id: `labyrinth-${level.id}`,
      level: level.id,
      mode: 'labyrinth',
      name: level.name,
      players: '1–3',
      description: level.blurb || level.desc || 'Descend into a compact hero trial.',
    })),
    {
      id: 'survival-1',
      level: 1,
      mode: 'survival',
      name: 'Endless Siege',
      players: '1–4',
      description: 'Hold the Keep. Even after the last hive falls, enemy columns keep coming.',
    },
  ];
  return maps.map(map => {
    const arsenal = combinedArmsFor(map.level, map.mode);
    return {
      ...map,
      supportsSolo: map.mode !== 'battle-or-ally',
      supportsHosting: !map.localOnly,
      rules: arsenal ? (arsenal.air ? 'Armor and air support' : 'Scout and armor production') : map.format,
    };
  });
}
