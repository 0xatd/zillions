// All decisions are derived from the current match. No private bot state,
// additional random draws or client-local fog caches survive between turns.
import { simulationCoordinate } from './simulation-coordinate.js';
import { raidTarget, scoutsSeeBuilding, seatAllied, unitSeat } from './castle-rival-combat.js';
import { CASTLE_OCCUPATION_RADIUS } from './castle-occupation.js';
import { HERO_VISION_RADIUS, TROOP_VISION_RADIUS } from './fog-of-war.js';
import { abilityCooldown, heroAbilities, heroAbilityUnlocked } from './hero-abilities.js';
import { spellManaCost, spellOpponents, spellTarget } from './hero-spells.js';

const tactics = {
  casual: { muster: 7, retreat: .45, reinforce: 55, reserve: 10 },
  normal: { muster: 5, retreat: .32, reinforce: 85, reserve: 5 },
  brutal: { muster: 3, retreat: .23, reinforce: 120, reserve: 0 },
};
const botOrder = Object.freeze({ record: false });
const distance2 = (a, b) => (a.x - b.x) ** 2 + (a.z - b.z) ** 2;
const center = b => ({ x: b.cx, z: b.cz });

function closest(origin, objects, radius = Infinity) {
  let best, limit = radius ** 2;
  for (const point of objects) {
    const d = distance2(origin, point);
    if (d < limit) { best = point; limit = d; }
  }
  return best;
}

// A moving unit can differ by a few floating-point bits across engines.
// Ground casts preserve explicit command coordinates in the spell state.
function aim(point) {
  return { x: simulationCoordinate(point.x), z: simulationCoordinate(point.z) };
}

function travel(hero, order, k, point) {
  if (hero.raidSeat == null && hero.orderKind === k && hero.orderX != null
    && distance2(point, { x: hero.orderX, z: hero.orderZ }) < .01) return;
  order({ t: 'horder', k, ...aim(point) });
}

function occupy(game, seat, hero, order) {
  // Occupation is automatic. Respect allies already holding a circle and
  // yield to an earlier arrival instead of contesting it indefinitely.
  const sites = game.map.sites.filter((site, index) => {
    if (game.commanderBases.some(b => b.site === index)) return false;
    // An ally on the way has first choice. Other teams' orders are private.
    if (game.heroes.some((other, p) => p !== seat && !other.dead && seatAllied(game, seat, p)
      && other.orderKind === 'move' && !game.hqFor(p) && (p < seat || !game.computerSeats[p])
      && distance2({x:other.orderX,z:other.orderZ},site) < CASTLE_OCCUPATION_RADIUS ** 2)) return false;
    const expansion = game.expansionAt(index);
    if (expansion?.state === 'held' && seatAllied(game, seat, expansion.ownerSeat)) return false;
    // Do not infer enemy positions outside this commander's own vision.
    if (distance2(hero, site) > (HERO_VISION_RADIUS - CASTLE_OCCUPATION_RADIUS) ** 2) return true;
    // Established armies cannot fight a scout. Do not stand forever even
    // if we were the first claimant when they arrived.
    if (expansion?.state === 'held' || game.units.some(u => !u.dead && !game.alliedUnits(hero, u)
      && distance2(u,site) < CASTLE_OCCUPATION_RADIUS ** 2 && game.hqFor(unitSeat(game,u)))) return false;
    const claimant = game.castleCapture[index]?.claimant;
    if (claimant != null) return claimant === seat;
    return !game.heroes.some((other, p) => p !== seat && !other.dead
      && distance2(other, site) < CASTLE_OCCUPATION_RADIUS ** 2
      && (distance2(hero, site) >= CASTLE_OCCUPATION_RADIUS ** 2 || p < seat));
  });
  // Finish walking to an alternate site even after the contested one
  // disappears back into the fog. The destination is saved in the order.
  const chosen = hero.orderKind === 'move' && sites.find(site =>
    distance2(site, { x: hero.orderX, z: hero.orderZ }) < .01);
  const site = chosen || closest(hero, sites);
  if (!site) return;
  if (distance2(hero, site) < (CASTLE_OCCUPATION_RADIUS - 1) ** 2) {
    const blocker = closest(site, game.zombies.filter(z => !z.dead), CASTLE_OCCUPATION_RADIUS);
    if (blocker) {
      lead(game, hero, order, blocker);
      if (distance2(hero, blocker) > game.heroRange(hero) ** 2) return travel(hero, order, 'attack', blocker);
    }
    if (hero.orderKind !== 'hold') order({ t: 'hhalt', k: 'hold' });
  } else travel(hero, order, 'move', site);
}

function develop(game, seat, order, policy) {
  const crew = game.commanderBases[seat].crew;
  if (!crew || crew.approved.length) return;
  const plots = game.plots.filter(plot => plot.ownerSeat === seat);
  // Establish a source of reinforcements and income, then let Balanced
  // handle the local build queue, upgrades and emergency repairs.
  for (const kind of ['camp_militia', 'farm', 'camp_ranger']) {
    const plot = plots.find(p => p.kind === kind && !p.tier);
    const offer = plot && game.plotOffers(plot).find(o => o.mode === 'build');
    if (offer && game.goldFor(seat) >= offer.cost) order({ t: 'raise', id: plot.id, b: offer.key });
  }
  if (crew.reserve !== policy.reserve) order({ t: 'builderReserve', gold: policy.reserve });
  order({ t: 'builderDoctrine', kind: 'tower', branch: 'ballista' });
  order({ t: 'builderZone', ids: plots.slice(0, 400).map(p => p.id), on: true });
  if (crew.paused || crew.order !== 'develop') order({ t: 'builderOrder', s: 'develop' });
}

function lead(game, hero, order, enemy) {
  if (hero.skillPoints > 0) {
    const choice = game.heroUpgradeChoices(hero).find(item => item.rank < item.max && hero.level >= (item.requiredLevel || 1));
    if (choice) order({ t: 'heroUpgrade', key: choice.key });
  }
  if (!enemy) return;
  for (const [slot, ab] of heroAbilities(hero.def).entries()) {
    if (!ab || ab.passive || !heroAbilityUnlocked(hero, slot) || abilityCooldown(hero, slot)
      || hero.spells?.charges?.[slot]?.count === 0 || spellManaCost(hero, slot) > (hero.spells?.mana ?? hero.def.mana ?? 0)) continue;
    // Keep movement under the strategic order. Don't teleport the army or
    // remove its leader from the fight while the troops are assembling.
    if (ab.spell === 'redeploy' || ab.cast === 'weave') continue;
    const range = ab.range || ab.radius || game.heroRange(hero);
    if (distance2(hero, enemy) > range ** 2) continue;
    const point = ab.heal || ab.spell === 'reinforce' ? hero : enemy;
    const cast = { t: 'cast', slot, ...aim(point) };
    if (ab.target === 'enemy') cast.id = enemy.id;
    if (ab.spell && !spellTarget(game, hero, ab, cast)) continue;
    order(cast);
    break;
  }
}

// Sweep public landmarks without using hidden outpost coordinates. The
// destination doubles as the cursor, so reconnect needs no private timer.
function scoutRuins(game, hero, order, home) {
  const remaining = [...game.map.sites], route = [];
  let at = home;
  while (remaining.length) {
    at = closest(at, remaining);
    route.push(at);
    remaining.splice(remaining.indexOf(at), 1);
  }
  const cursor = hero.orderKind === 'move' ? route.findIndex(site =>
    distance2(site, { x: hero.orderX, z: hero.orderZ }) < .01) : -1;
  for (let i = 0; i < route.length; i++) {
    const site = route[(Math.max(0, cursor) + i) % route.length];
    if (distance2(hero, site) < (HERO_VISION_RADIUS - 3) ** 2) continue;
    if (i === 0 && cursor >= 0) return;
    if (game._fieldReach(hero, site.x, site.z, true) >= 0) return travel(hero, order, 'move', site);
  }
}

function raid(game, seat, hero, order, home) {
  // A city's founding site is announced to everyone. Approach that public
  // landmark, but only issue the actual raid once allied scouts have sight.
  const targets = [];
  let search = false;
  for (const [rival, base] of game.commanderBases.entries()) {
    if (seatAllied(game, seat, rival) || !game.hqFor(rival)) continue;
    if (hero.raidSeat === rival && raidTarget(game, seat, rival, false, hero.raidSite)) return;
    if (base.site >= 0) targets.push({ ...game.map.sites[base.site], rival });
    else {
      search = true;
      for (const hall of game.buildings) {
        if (!hall.alive || !hall.expansionHall || hall.ownerSeat !== rival || !scoutsSeeBuilding(game, seat, hall)) continue;
        targets.push({ ...center(hall), rival, site: hall.expansionSite });
      }
    }
  }
  const target = closest(home, targets);
  if (!target) {
    if (search) scoutRuins(game, hero, order, home);
    return;
  }
  if (raidTarget(game, seat, target.rival, true, target.site)) {
    order({ t: 'horder', k: 'attack', rival: target.rival, x: target.x, z: target.z,
      ...(target.site != null ? { site: target.site } : {}) });
  } else travel(hero, order, 'move', target);
}

export function commandCastleComputer(game, seat) {
  const hero = game.heroes[seat];
  if (!hero || hero.dead || hero.fallen) return;
  const order = fields => game.exec({ ...fields, p: seat }, botOrder);
  const keep = game.hqFor(seat);
  if (!keep) return occupy(game, seat, hero, order);

  const policy = tactics[game.computerSeats[seat]] || tactics.normal;
  develop(game, seat, order, policy);
  const enemies = spellOpponents(game, hero).filter(e => !e.dead && e.hp > 0);
  lead(game, hero, order, closest(hero, enemies, HERO_VISION_RADIUS));
  const stance = s => { if (s !== game.stanceFor(seat)) order({ t: 'stance', s }); };
  const home = center(keep);
  const troops = game.units.filter(u => !u.hero && !u.dead && !u.temp && u.ownerSeat === seat);
  const defending = game.stanceFor(seat) === 'defend';
  // Only react to enemies inside Keep sight. Hysteresis prevents a single
  // scout entering and leaving the perimeter from constantly recalling units.
  const threat = closest(home, enemies, defending ? 15 : 10);
  const retreat = hero.hp < hero.maxHp * (policy.retreat + (defending ? .15 : 0));
  if (threat || retreat || (defending && troops.length < policy.muster) || !troops.length) {
    stance('defend');
    if (threat && !retreat) travel(hero, order, 'attack', threat);
    else if (distance2(hero, home) > 7 ** 2) travel(hero, order, 'move', home);
    else if (hero.orderKind !== 'hold') order({ t: 'hhalt', k: 'hold' });
    return;
  }

  const distressed = [];
  for (const [p] of game.commanderBases.entries()) {
    if (p === seat || !seatAllied(game, seat, p)) continue;
    const ally = game.hqFor(p);
    if (!ally || ally.hp >= ally.maxHp * .8 || !closest(center(ally), enemies, 14)) continue;
    const point = center(ally);
    if (distance2(hero, point) >= policy.reinforce ** 2) {
      // A distant critical Keep gets the nearest available escort, so
      // the other armies can keep fighting on their own fronts.
      if (ally.hp >= ally.maxHp * .6) continue;
      const available = game.heroes.filter((h, i) => i !== p && game.computerSeats[i]
        && !h.dead && seatAllied(game, p, i) && game.stanceFor(i) !== 'defend');
      if (closest(point, available) !== hero) continue;
    }
    distressed.push(point);
  }
  const relief = closest(hero, distressed);
  if (relief) {
    stance('guard');
    return travel(hero, order, distance2(hero, relief) > HERO_VISION_RADIUS ** 2 ? 'move' : 'attack', relief);
  }
  if (game.castleRelations) {
    stance('guard');
    return raid(game, seat, hero, order, home);
  }
  stance('attack');
  const front = closest(hero, game.nests.filter(n => n.alive && !n.offMap));
  if (front) travel(hero, order, 'attack', front);
  else if (game.boss && !game.boss.dead) {
    const seen = game.units.some(u => !u.dead
      && distance2(u, game.boss) < (u.hero ? HERO_VISION_RADIUS : TROOP_VISION_RADIUS) ** 2);
    travel(hero, order, 'attack', seen ? game.boss : home);
  }
}
