// Solo Custom Games use local, per-map slots. No auth tokens, cloud data,
// match tickets, party data or reward-bearing profile writes belong here.
import { DIFFICULTY, HEROES } from './config.js';
import { customMapCatalog } from './custom-map-catalog.js';
import { isCompatibleSnapshot } from './game.js';

const maps = customMapCatalog().filter(map => map.route && map.supportsSolo);
const runKey = map => 'zillions:solo:' + map.id;
const recordKey = (map, difficulty) => 'zillions:record:' + map.id + ':' + difficulty;

export function localScenario(level, mode) {
  return maps.find(map => map.level === level && map.mode === mode);
}

export function nextScenario(map) {
  return map?.route && maps.find(other => other.route.key === map.route.key && other.route.number === map.route.number + 1);
}

function read(key) {
  try { return JSON.parse(localStorage.getItem(key)); }
  catch { return null; }
}

export function soloSave(map) {
  if (!map || !localScenario(map.level, map.mode)) return null;
  const save = read(runKey(map));
  const snap = save?.snap;
  if (!snap || snap.mode !== map.mode || snap.level !== map.level || !isCompatibleSnapshot(snap)
      || !Number.isFinite(save.when) || !Number.isFinite(snap.time) || !Number.isInteger(snap.seed)
      || typeof snap.diff !== 'string' || !Object.hasOwn(DIFFICULTY, snap.diff)
      || typeof snap.heroKeys?.[0] !== 'string' || !Object.hasOwn(HEROES, snap.heroKeys[0])
      || !Array.isArray(snap.heroKeys) || snap.heroKeys.length !== 1 || snap.heroes?.length !== 1 || snap.heroes[0]?.k !== snap.heroKeys[0]
      || !Array.isArray(save.heroes) || save.heroes.length !== 1 || save.heroes[0]?.k !== snap.heroKeys[0] || save.heroes[0].computer
      || !Array.isArray(snap.plots) || !Array.isArray(snap.buildings) || !Array.isArray(snap.zombies)
      || !Array.isArray(snap.units) || !Array.isArray(snap.nests) || snap.worldArmy?.length
      || snap.commanderBases || snap.computerSeats || snap.daily) return null;
  return save;
}

export function soloSummaries() {
  return maps.flatMap(map => {
    const save = soloSave(map);
    if (!save) return [];
    const { time, diff, heroKeys } = save.snap;
    return [{ map, time, diff, hero: heroKeys[0], when: save.when }];
  }).sort((a, b) => b.when - a.when);
}

// Don't let a stale tab erase a newer run on the same map.
export function saveSolo(session, game) {
  const { map } = session;
  if (game.over || game.heroKeys.length !== 1 || game.levelId !== map.level || game.mode !== map.mode) return false;
  try {
    const key = runKey(map);
    // A newer, usable save takes priority. An incompatible slot that never
    // appears under Continue must not block saving a fresh run forever.
    if (soloSave(map)?.when !== session.when) return false;
    const when = Math.max(Date.now(), (session.when || 0) + 1);
    const save = { when, snap: game.snapshot(), heroes: game.heroSetups, log: game.inputLog };
    try { localStorage.setItem(key, JSON.stringify(save)); }
    catch {
      // A long input log can overflow localStorage. Prefer a playable save
      // with no replay button over losing the player's whole session.
      localStorage.setItem(key, JSON.stringify({ ...save, log: null }));
    }
    session.when = when;
    return true;
  } catch { return false; }
}

export function discardSolo(session) {
  const key = runKey(session.map);
  try { if (read(key)?.when === session.when) localStorage.removeItem(key); }
  catch { /* The device may block writes. */ }
}

export function soloRecord(map, difficulty) {
  const record = read(recordKey(map, difficulty));
  return Number.isInteger(record?.plays) && Number.isFinite(record.best) ? record : null;
}

export function finishSolo(session, game, won) {
  const { map } = session;
  discardSolo(session);
  const old = soloRecord(map, game.diffKey);
  const best = Math.max(old?.best || 0, game.threatLevel);
  const record = { plays: (old?.plays || 0) + 1, cleared: won || !!old?.cleared, best };
  const outcome = { next: nextScenario(map) };
  try {
    localStorage.setItem(recordKey(map, game.diffKey), JSON.stringify(record));
    if (map.mode === 'survival') {
      outcome.best = best;
      outcome.improved = !!old && best > old.best;
    }
  } catch { /* Never announce an unsaved personal best. */ }
  return outcome;
}
