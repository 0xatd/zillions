import { bearing } from './campaign-presentation.js';
import { fogVisionSources, rivalInView, visibleInFog } from './fog-of-war.js';
import { isCastleBotMatch } from './lobby-computers.js';

const WATCH_RADIUS = 20;
const HIT_SECONDS = 4;
const keepHealth = keep => Math.max(1, Math.floor(100 * keep.hp / keep.maxHp)) + '% HP';

export function visibleCastleRivals(game, vision) {
  if (!isCastleBotMatch(game) || !game.castleRelations) return [];
  return game.units.filter(u => !u.dead && u.hp > 0 && rivalInView(game, u) && visibleInFog(vision, u.x, u.z));
}

function ownConquestAlarm(game, player, alarm) {
  const sides = game.castleRelations.sides;
  return Number.isInteger(player) && sides[player] != null && sides[player] === sides[alarm.ownerSeat];
}

export function concealedCastleWarning(game, message, player) {
  // A catch-up frame can trim the paired effect before the feed paints.
  const point = message.attack;
  if (!point || !game.castleRelations) return false;
  if (game.conquest && !ownConquestAlarm(game, player, point)) return true;
  return !!((game.conquest || isCastleBotMatch(game)) && !visibleInFog(fogVisionSources(game), point.x, point.z));
}

// Game._damageBuilding broadcasts its effects, paired ping and warning to
// every seat. Keep the local presentation separate from that event log.
export function castleBattleEvents(game, vision, player) {
  const { events } = game;
  if (!events.length || !game.castleRelations || !(game.conquest || isCastleBotMatch(game))) return events;
  const shown = [];
  for (let i = 0; i < events.length; i++) {
    const event = events[i], { type, x, z } = event;
    const next = events[i + 1];
    // A hive or boss can ping a public objective outside current vision.
    const cityPing = type === 'ping' && (game.conquest ? event.conquestAlarm
      : next?.type === 'underattack' && next.x === x && next.z === z);
    if (game.conquest && (cityPing || type === 'underattack') && !ownConquestAlarm(game, player, event)) continue;
    if (cityPing || type === 'underattack' || type === 'bhit' || type === 'breach' || type === 'bdestroyed') {
      if (!visibleInFog(vision, x, z)) continue;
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
  const keeps = game.buildings.filter(b => b.alive && (b.kind === 'hq' || b.expansionHall));
  const commander = p => (game.computerSeats[p] ? 'Bot ' : 'Seat ') + (p + 1);
  const alerts = [];
  for (const keep of keeps) {
    const owner = keep.ownerSeat;
    const site = keep.expansionSite ?? null;
    const label = keep.expansionHall ? 'outpost' : 'Keep';
    const x = keep.cx, z = keep.cz;
    if (rivalInView(game, keep)) {
      // Only announce an ally's active raid while its target is in sight.
      // Never infer an incoming raid from a rival's private orders.
      if (!visibleInFog(vision, x, z)) continue;
      const ally = game.heroes.findIndex((h, p) => p !== seat && !h.dead && !h.fallen
        && !rivalInView(game, h) && h.raidSeat === owner && (h.raidSite ?? null) === site);
      if (ally >= 0) alerts.push({
        owner, site, x, z, kind: 'raid', priority: 4,
        title: `Ally raid · ${commander(ally)}`,
        detail: `${commander(owner)}’s ${label} · ${keepHealth(keep)}`,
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
    const location = (own ? 'Your ' : commander(owner) + '’s ') + label;
    alerts.push({
      owner, site, x, z, kind: hit ? 'hit' : 'approach',
      priority: (hit ? 0 : 2) + (own ? 0 : 1),
      title: hit ? `${location} under attack` : `${location} at risk`,
      detail: [!own && 'Ally', hit ? keepHealth(keep) : enemies, nearest && bearing({ x, z }, nearest)].filter(Boolean).join(' · '),
    });
  }
  // Seat order breaks ties, so a crowd moving around cannot steal focus.
  return alerts.sort((a, b) => a.priority - b.priority || a.owner - b.owner || (a.site ?? -1) - (b.site ?? -1));
}
