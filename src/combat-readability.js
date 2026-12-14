const n = (value) => Number.isFinite(Number(value)) ? Number(value) : 0;

export function combatAlert(game, player = 0) {
  if (!game || game.over || game.phase === 'found') return null;
  const hero = game.heroes?.[player];
  const keep = game.commanderBases ? game.hqFor(player) : game.buildings?.find((b) => b.kind === 'hq' && b.alive);
  const keepHealth = keep && n(keep.maxHp) > 0 ? n(keep.hp) / n(keep.maxHp) : null;
  const heroHealth = hero && !hero.dead && n(hero.maxHp) > 0 ? n(hero.hp) / n(hero.maxHp) : null;
  // Briarford already signals low health and incoming attacks on the order
  // bar. Only a critical Keep warrants a persistent warning over the field.
  if (game.conquest) return keepHealth != null && keepHealth <= .35
    ? { key:'keep-critical', tone:'critical', icon:'🏰', title:'KEEP CRITICAL',
        detail:'Choose Defend to return. Call your ally to help hold the gate.' } : null;
  if (keepHealth != null && keepHealth <= 0.35) return { key: 'keep-critical', tone: 'critical', icon: '🏰', title: 'KEEP CRITICAL', detail: 'Return to the city. Set the army to Defend and repair the inner line.' };
  if ((game.finalStand || game.ironRain) && game.boss && !game.boss.dead) return { key: game.boss.enraged ? 'boss-enraged' : 'boss-walking', tone: 'boss', icon: '☠️', title: game.boss.enraged ? 'BOSS ENRAGED' : 'CHAMPION AT LARGE', detail: game.boss.enraged ? 'Break contact if needed; focus the champion before it reaches the Keep.' : 'Regroup at the city and focus the marked champion.' };
  if (heroHealth != null && heroHealth <= 0.25) return { key: 'hero-critical', tone: 'warning', icon: '❤️', title: 'HERO WOUNDED', detail: 'Disengage, dodge, and let regeneration work before re-entering the horde.' };
  if (keepHealth != null && keepHealth <= 0.75) return { key: 'keep-damaged', tone: 'warning', icon: '🏰', title: 'KEEP UNDER PRESSURE', detail: 'Check the city line now. Siegers can bypass your army.' };
  const specialist = game.specialistAlert?.();
  if (specialist) {
    const { roster } = specialist;
    // The HUD clock handles the exact countdown. Announce the advisory once
    // per specialist so the live region doesn't repeat it every second.
    return { key: `hive-${roster.specialist}`, tone: 'warning', icon: '⚠️',
      title: `${roster.warning.toUpperCase()} APPROACHING`, detail: roster.response };
  }
  return null;
}

export function runReview({ won = false, stats = {}, threat = 0, mode = 'campaign', game = null } = {}) {
  stats ||= {};
  const safe = { kills: n(stats.kills), built: n(stats.built), lost: n(stats.lost), nests: n(stats.nests), bestHeld: n(stats.bestHeld), heroDeaths: n(stats.heroDeaths) };
  const keep = game?.buildings?.find((b) => b.kind === 'hq');
  const remainingNests = game?.liveNests ? n(game.liveNests()) : null;
  if (won) {
    const cause = safe.lost === 0
      ? { icon: '🛡️', title: 'Your defensive line held', detail: `${safe.built} structures raised with none lost.` }
      : safe.nests > 0
        ? { icon: '🔥', title: 'You kept pressure on the hives', detail: game?.ironRain ? `${safe.nests} enemy bases destroyed.` : `${safe.nests} nests razed before the final counterattack.` }
        : { icon: '⚔️', title: 'You survived the final pressure', detail: `${safe.kills} enemies slain through Threat ${n(threat)}.` };
    return { cause, action: game?.ironRain ? 'Choose another map or try a different opening.' : mode === 'campaign' ? 'Review the new rewards, then prepare for the next front.' : 'Continue while this loadout is working.' };
  }
  if (game?.defeatCause === 'party_exhausted') return {
    cause: { icon: '❤️', title: 'The company ran out of lives', detail: `${safe.heroDeaths} hero ${safe.heroDeaths === 1 ? 'fall' : 'falls'} exhausted the shared life pool.` },
    action: 'Slow down before sealed encounters and save abilities for the largest wave.',
  };
  if (mode === 'labyrinth' && safe.heroDeaths > 0) return { cause: { icon: '❤️', title: 'The company ran out of lives', detail: `${safe.heroDeaths} hero falls exhausted the shared life pool.` }, action: 'Slow down before sealed encounters and save abilities for the largest wave.' };
  if (game?.defeatCause === 'keep_destroyed' || (keep && n(keep.hp) <= 0)) return {
    cause: { icon: '🏰', title: 'The Keep was destroyed', detail: safe.lost > 0 ? `${safe.lost} structures fell before the city collapsed.` : 'The enemy reached the heart of the city.' },
    action: !game?.finalStand
      ? 'Keep the army on Defend while building income and camps. Stabilize the city before pushing a lane.'
      : 'Recall the army to Defend before the champion reaches the city; repair the Keep and focus the champion.',
  };
  if (remainingNests != null && remainingNests > 0) return { cause: { icon: '🔥', title: `${remainingNests} ${remainingNests === 1 ? 'hive remained' : 'hives remained'}`, detail: 'Uncleared hives kept adding pressure to the battlefield.' }, action: safe.bestHeld === 0 ? 'Capture a lane node before pushing the nearest hive.' : 'Push one lane at a time and destroy its hive before the next Threat surge.' };
  return { cause: { icon: '☠️', title: 'The army was overwhelmed', detail: `${safe.kills} enemies slain; ${safe.lost} structures lost by Threat ${n(threat)}.` }, action: safe.heroDeaths > 1 ? 'Disengage earlier when hero health turns red; a dead hero leaves the army without its aura.' : 'Concentrate structures around one defensible lane and use the mission warnings to regroup.' };
}

export const RETRY_SCHEMA = 'zillions.retry.v1';
const RETRY_KEY = 'zillions-retry-mission';
const RETRY_DIFFICULTIES = new Set(['casual', 'normal', 'brutal']);

function retryMarker(retry) {
  const level = Number(retry?.level);
  const hero = typeof retry?.hero === 'string' ? retry.hero.trim() : '';
  const difficulty = retry?.difficulty || 'normal';
  if (retry?.mode !== 'campaign' || !Number.isInteger(level) || level < 1
    || !hero || hero.length > 64 || !RETRY_DIFFICULTIES.has(difficulty)) return null;
  return { schema: RETRY_SCHEMA, mode: 'campaign', level, difficulty, hero };
}

// The pause veil sits behind a translucent end screen. Hide it once the
// match is over, and whenever a menu already explains the pause.
export function pauseVeilHidden({ paused = false, menusOpen = false, pauseOpen = false, matchOver = false } = {}) {
  return !!(matchOver || !paused || menusOpen || pauseOpen);
}

// Solo campaign losses can retry the same level. Co-op does not: the room
// owns that setup, and a guest reload would not rejoin the same seats.
export function retryAllowed({ netMode = false, mode = '', levelId = 0, unlocked = 0, hero = '' } = {}) {
  const level = Number(levelId);
  const cap = Number(unlocked);
  return !netMode && mode === 'campaign'
    && Number.isInteger(level) && level >= 1 && level <= cap
    && typeof hero === 'string' && hero.trim().length > 0;
}

// Direction of the introductory wave once the source hive is known, and
// before that wave has spawned. Presentation only.
export function firstWaveApproach(game) {
  const siege = game?.firstSiege;
  if (!game || game.over || game.phase === 'found' || !siege) return null;
  if (siege.stage !== 'opening' && siege.stage !== 'warning') return null;
  const nest = game.nests?.[siege.nestId];
  if (!nest || nest.alive === false) return null;
  const keep = game.hq || game.buildings?.find((b) => b.kind === 'hq' && b.alive);
  if (!keep || !Number.isFinite(nest.x) || !Number.isFinite(nest.z)) return null;
  return {
    x: nest.x,
    z: nest.z,
    fromX: keep.cx ?? keep.x,
    fromZ: keep.cz ?? keep.z,
    label: siege.stage === 'warning' ? 'Wave approaching' : 'First wave',
  };
}

// Place an arrow on the inset screen edge, pointing along (dx, dy) from center.
// y grows downward, matching the DOM.
export function edgeMarker(dx, dy, width, height, margin = 48) {
  const len = Math.hypot(dx, dy);
  if (!(len > 8) || !(width > margin * 2) || !(height > margin * 2)) return null;
  const hw = width / 2 - margin;
  const hh = height / 2 - margin;
  const scale = Math.min(hw / Math.max(Math.abs(dx), 0.001), hh / Math.max(Math.abs(dy), 0.001));
  return {
    x: width / 2 + dx * scale,
    y: height / 2 + dy * scale,
    angle: Math.atan2(dy, dx),
  };
}

export function clearRetry(storage) {
  try { storage?.removeItem(RETRY_KEY); } catch { /* blocked storage */ }
}

export function storeRetry(storage, retry) {
  const marker = retryMarker(retry);
  if (!storage || !marker) return false;
  const serialized = JSON.stringify(marker);
  try {
    storage.setItem(RETRY_KEY, serialized);
    return storage.getItem(RETRY_KEY) === serialized;
  } catch {
    return false;
  }
}

// Retry is a one-shot request, not a save file. Consume it even when invalid so
// malformed or stale state cannot survive across later sign-ins.
export function consumeRetry(storage, { allowedHeroes = [], maxLevel = 0 } = {}) {
  let raw = null;
  try { raw = storage?.getItem(RETRY_KEY); } catch { return null; }
  clearRetry(storage);
  if (!raw) return null;
  let parsed;
  try { parsed = JSON.parse(raw); } catch { return null; }
  const marker = retryMarker(parsed);
  if (!marker || parsed.schema !== RETRY_SCHEMA) return null;
  if (!allowedHeroes.includes(marker.hero) || marker.level > Number(maxLevel || 0)) return null;
  return marker;
}
