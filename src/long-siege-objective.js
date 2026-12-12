import { bearing } from './campaign-presentation.js';

// Only public front markers are valid camera targets. The commander and
// roaming defenders may be outside the player's vision.
export function longSiegeObjective(game, seat, founding, fronts, remaining) {
  if (!game.level.castleFlagship || !game.ironRain || game.castleRelations) return null;
  const count = `Fronts ${fronts.length - remaining.length}/${fronts.length}`;
  const goal = `Destroy all ${fronts.length} fronts, then defeat the Regent. Protect your Keep.`;
  if (!remaining.length) {
    const counter = game.ironRain.longSiege
      ? 'Dodge the marked strike or stun the Regent before it lands. Attack while the Regent is exposed.'
      : 'Bring your army to the last front and protect your Keep.';
    return { count, action: 'Defeat Regent', detail: `All fronts destroyed. ${counter}` };
  }
  if (founding) {
    const claim = game.castleCapture ? 'Stand in a ruin until you claim it.' : 'Ride to a gold flag and select Claim.';
    return { count, action: 'Claim a Keep', detail: `${claim} ${goal}` };
  }
  const troops = game.units.some(u => !u.hero && !u.temp && !u.dead && (!game.commanderBases || u.ownerSeat === seat));
  if (!troops) {
    const camp = game.plots.some(plot => plot.kind?.startsWith('camp_') && !plot.ruined
      && (plot.tier || plot.work) && (!game.commanderBases || plot.ownerSeat === seat));
    return camp
      ? { count, action: 'Defend Keep', detail: `Protect the Keep while your camp trains a squad. ${goal}` }
      : { count, action: 'Build a camp', detail: `Build a Militia Camp to train troops. ${goal}` };
  }

  const hero = game.heroes[seat];
  const keep = hero?.dead && game.hqFor(seat);
  const from = keep ? { x: keep.cx, z: keep.cz } : hero;
  if (!from) return { count, action: 'Destroy fronts', detail: goal };
  let nearest, distance = Infinity;
  for (const front of remaining) {
    const d = Math.hypot(front.x - from.x, front.z - from.z);
    if (d < distance) { nearest = front; distance = d; }
  }
  const direction = bearing(from, nearest);
  const pushing = game.stanceFor(seat) === 'attack';
  const action = !pushing ? 'Choose Push' : distance < 15 ? 'Destroy front' : `Attack ${direction}`;
  const route = pushing ? 'Lead your squads to a diamond on the minimap.' : 'Choose Push to send squads toward the diamonds on the minimap.';
  return { count, action, detail: `${route} ${goal}`, nearest, direction };
}
