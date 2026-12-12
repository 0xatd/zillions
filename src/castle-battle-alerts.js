import { bearing } from './campaign-presentation.js';
import { fogVisionSources, rivalInView, visibleInFog } from './fog-of-war.js';

const WATCH_RADIUS = 20;
const HIT_SECONDS = 4;
const keepHealth = keep => Math.max(1, Math.floor(100 * keep.hp / keep.maxHp)) + '% HP';

export function isCastleBotMatch(game) {
  return !!(game.castleBotsV2 && game.commanderBases && Object.keys(game.computerSeats).length);
}

export function visibleCastleRivals(game, vision) {
  if (!isCastleBotMatch(game) || !game.castleRelations) return [];
  return game.units.filter(u => !u.dead && u.hp > 0 && rivalInView(game, u) && visibleInFog(vision, u.x, u.z));
}

const cityWarning = '⚔️ The city is under attack!';
const visibleWarnings = new WeakSet();
export function concealedCastleWarning(game, message) {
  // A long catch-up frame can discard combat effects before the feed paints.
  // Show this otherwise anonymous message only with a local confirmation.
  return message.text === cityWarning && game.castleRelations && isCastleBotMatch(game) && !visibleWarnings.has(message);
}

// Game._damageBuilding broadcasts its effects, paired ping and warning to
// every seat. Keep the local presentation separate from that event log.
export function castleBattleEvents(game, vision) {
  const { events } = game;
  if (!events.length || !game.castleRelations || !isCastleBotMatch(game)) return events;
  const shown = [];
  for (let i = 0; i < events.length; i++) {
    const event = events[i], { type, x, z } = event;
    const next = events[i + 1];
    // A hive or boss can ping a public objective outside current vision.
    const cityPing = type === 'ping' && next?.type === 'underattack' && next.x === x && next.z === z;
    if (cityPing || type === 'underattack' || type === 'bhit' || type === 'breach' || type === 'bdestroyed') {
      if (!visibleInFog(vision, x, z)) continue;
      if (type === 'underattack') {
        // The feed entry has a simulation timestamp but no coordinates.
        const message = game.messages.findLast(m => m.t === game._uaT && m.text === cityWarning);
        if (message) visibleWarnings.add(message);
      }
      if (type === 'bhit' && event.fx !== undefined && !visibleInFog(vision, event.fx, event.fz)) {
        shown.push({ type, x, z }); // show the impact without tracing a hidden attacker
        continue;
      }
    }
    shown.push(event);
  }
  return shown;
}

export function nearestBattleMarker(markers, [x, z], radius) {
  let nearest = null;
  for (const marker of markers) {
    const distance = Math.hypot(x - marker.x, z - marker.z);
    if (distance > radius) continue;
    nearest = marker;
    radius = distance;
  }
  return nearest;
}

// Sample alongside battlefieldAwareness. A single quiet, stable camera button
// follows the most pressing front. Other Keeps still get a marker on the map.
export function castleBattleAlerts(game, seat, sample) {
  if (!isCastleBotMatch(game) || !game.commanderBases[seat] || game.over || game.phase !== 'live') return [];
  // A detached viewer (e.g. spectator) has no local side. Never treat every
  // standing Keep as friendly when a player view hasn't been installed.
  const sides = game.castleRelations?.sides;
  if (sides?.some((side, p) => rivalInView(game, game.heroes[p]) !== (side !== sides[seat]))) return [];
  // Reuse contacts sampled for the HUD count. A click between samples
  // instead checks current visibility before moving the camera.
  const vision = sample?.vision ?? fogVisionSources(game);
  const rivals = sample?.rivals ?? visibleCastleRivals(game, vision);
  const horde = sample?.enemies ?? game.zombies.filter(u => !u.dead && u.hp > 0 && visibleInFog(vision, u.x, u.z));
  const threats = rivals.concat(horde.filter(u => u.wave || (u.targetU && !u.targetU.dead)));
  const keeps = game.buildings.filter(b => b.alive && b.kind === 'hq');
  const commander = p => (game.computerSeats[p] ? 'Bot ' : 'Seat ') + (p + 1);
  const alerts = [];
  for (const keep of keeps) {
    const owner = keep.ownerSeat;
    const x = keep.cx, z = keep.cz;
    if (rivalInView(game, keep)) {
      // Only announce an ally's active raid while its target is in sight.
      // Never infer an incoming raid from a rival's private orders.
      if (!visibleInFog(vision, x, z)) continue;
      const ally = game.heroes.findIndex((h, p) => p !== seat && !h.dead && !h.fallen
        && !rivalInView(game, h) && h.raidSeat === owner && h.raidSite == null);
      if (ally >= 0) alerts.push({
        owner, x, z, kind: 'raid', priority: 4,
        title: `Ally raid · ${commander(ally)}`,
        detail: `${commander(owner)}’s Keep · ${keepHealth(keep)}`,
      });
      continue;
    }

    const own = owner === seat;
    const hit = keep.hitT <= game.time && game.time - keep.hitT < HIT_SECONDS && keep.hp < keep.maxHp;
    let count = 0, nearest, distance = WATCH_RADIUS ** 2;
    for (const u of threats) {
      const d = (u.x - x) ** 2 + (u.z - z) ** 2;
      if (d > WATCH_RADIUS ** 2) continue;
      count++;
      if (d <= distance) { nearest = u; distance = d; }
    }
    if (!hit && !count) continue;
    const enemies = count === 1 ? '1 enemy' : `${count} enemies`;
    const location = own ? 'Your Keep' : `${commander(owner)}’s Keep`;
    alerts.push({
      owner, x, z, kind: hit ? 'hit' : 'approach',
      priority: (hit ? 0 : 2) + (own ? 0 : 1),
      title: hit ? `${location} under attack` : `${location} at risk`,
      detail: [!own && 'Ally', hit ? keepHealth(keep) : enemies, nearest && bearing({ x, z }, nearest)].filter(Boolean).join(' · '),
    });
  }
  // Seat order breaks ties, so a crowd moving around cannot steal focus.
  return alerts.sort((a, b) => a.priority - b.priority || a.owner - b.owner);
}
