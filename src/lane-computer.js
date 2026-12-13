import { fieldOrderBlock, FIELD_COST } from './field-orders.js';
import { commandCastleComputer } from './castle-computer.js';
import { abilityCooldown, heroAbility, heroAbilityUnlocked } from './hero-abilities.js';
import { spellManaCost, spellTarget } from './hero-spells.js';
import { unitBuffMod } from './combat-buffs.js';
import { TROOP_VISION_RADIUS, HERO_VISION_RADIUS, fogVisionSources, visibleInFog } from './fog-of-war.js';
import { LANE_Z } from './lane-test.js';

const computerOrder = Object.freeze({ record: false });
const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

const policies = {
  Rykus: { hero: 'sniper', opening: ['camp_militia', 'camp_sniper', 'farm', 'camp_ranger'], riskyPush: 1.25, withdraw: .38 },
  Draco: { hero: 'draco', opening: ['camp_ranger', 'camp_militia', 'farm', 'hero_forge'], riskyPush: .8, withdraw: .30 },
};

function buy(game, seat, priorities, keepThreatened) {
  const plots = game.plots.filter(plot => plot.ownerSeat === seat);
  const gold = game.goldFor(seat);
  for (const kind of priorities) {
    const plot = plots.find(candidate => candidate.kind === kind);
    if (!plot || plot.work) continue;
    const choices = game.plotOffers(plot);
    const offer = (keepThreatened && choices.find(choice => choice.mode === 'repair'))
      || choices.find(choice => ['build', 'rebuild', 'upgrade'].includes(choice.mode));
    if (!offer || offer.cost > gold) continue;
    game.exec({ t: 'raise', p: seat, id: plot.id, b: offer.key || offer.branch }, computerOrder);
    if (plot.work) return true;
  }
  return false;
}

export function commandLaneComputer(game, seat) {
  if (game.conquest) return commandConquestComputer(game, seat);
  const hero = game.heroes[seat], home = game.hqFor(seat), enemyKeep = game.hqFor(1 - seat);
  if (!hero || hero.dead || !home || !enemyKeep) return;
  const policy = hero.key === 'sniper' ? policies.Rykus : policies.Draco;
  const allies = game.units.filter(unit => !unit.dead && (unit === hero || unit.ownerSeat === seat));
  const visible = game.units.filter(unit => !unit.dead && !allies.includes(unit)
    && allies.some(ally => distance(unit, ally) < (ally.hero ? HERO_VISION_RADIUS : TROOP_VISION_RADIUS)));
  const homePoint = { x: home.cx, z: home.cz };
  const front = allies.filter(unit => !unit.hero && distance(unit, hero) < 12);
  const enemies = visible.filter(unit => distance(unit, hero) < 12);
  const homeThreat = visible.some(unit => distance(unit, homePoint) < 11);
  const fragile = hero.hp < hero.maxHp * policy.withdraw;
  const defend = homeThreat && (home.hp < home.maxHp * .7 || enemies.length > front.length * 1.4);
  const attack = !defend && game.time >= 5;
  const stance = attack ? 'attack' : 'defend';
  if (game.stanceFor(seat) !== stance) game.exec({ t: 'stance', p: seat, s: stance }, computerOrder);

  const priority = defend ? ['hq', 'tower', 'camp_militia'] : [];
  priority.push(...(game.time < 80 ? policy.opening : ['camp_militia', 'camp_ranger', 'camp_sniper', 'hero_forge']),
    'tower', 'hq', 'workshop');
  buy(game, seat, priority, defend);

  if (hero.skillPoints > 0) {
    const choice = game.heroUpgradeChoices(hero).find(item => item.rank < item.max && hero.level >= (item.requiredLevel || 1));
    if (choice) game.exec({ t: 'heroUpgrade', p: seat, key: choice.key }, computerOrder);
  }
  if (fragile || defend) {
    const cover = { x: home.cx + (seat ? -6 : 6), z: LANE_Z };
    if (distance(hero, cover) > 1) {
      if (!fragile || hero.orderKind !== 'move') game.exec({ t: 'horder', k: 'move', p: seat, ...cover }, computerOrder);
    } else if (hero.orderKind !== 'hold') game.exec({ t: 'hhalt', k: 'hold', p: seat }, computerOrder);
    return;
  }
  const order = fields => game.exec({ p: seat, ...fields }, computerOrder);
  const direction = seat ? -1 : 1;
  const tip = front.reduce((best, unit) => direction * (unit.x - best.x) > 0 ? unit : best, hero);
  if (policy.hero === 'draco' && front.length) {
    if (front.some(unit => unit.hp < unit.maxHp * .7)) {
      order({ t: 'cast', slot: 0, x: tip.x, z: tip.z });
    }
    const drop = { x: Math.max(6, Math.min(42, tip.x + direction * 2)), z: LANE_Z };
    if (attack && enemies.length && game._safeTile(drop.x, drop.z)) order({ t: 'cast', slot: 1, ...drop });
  }
  if (attack && allies.length >= 2 && front.length >= enemies.length * policy.riskyPush) {
    if (hero.raidSeat !== 1 - seat) order({ t: 'horder', k: 'attack', rival: 1 - seat });
    if (hero.raidSeat === 1 - seat) return;
  }
  const rally = { x: Math.max(14, Math.min(34, tip.x + direction * (attack ? -1.5 : -4))), z: LANE_Z };
  if (distance(hero, rally) > 2.5) order({ t: 'horder', k: 'move', ...rally });
  else if (hero.orderKind !== 'hold') order({ t: 'hhalt', k: 'hold' });
}

// In cooperative scenarios, a computer leads its own hero. A shared Keep's
// global stance and spending remain with the human team.
export function commandScenarioComputer(game, seat) {
  if (game.castleBotsV2 && game.commanderBases) return commandCastleComputer(game, seat);
  const hero = game.heroes[seat];
  if (!hero || hero.dead) return;
  const order = fields => game.exec({ p: seat, ...fields }, computerOrder);
  const home = game.hqFor(seat);
  if (!home && game.commanderBases) {
    const sites = game.map.sites.map((site, index) => ({ ...site, index }))
      .filter(site => !game.commanderBases.some(base => base.site === site.index)
        && !game.claims.some(claim => claim.site === site.index && claim.p !== seat));
    sites.sort((a, b) => distance(hero, a) - distance(hero, b) || a.index - b.index);
    const site = sites[0];
    if (!site) return;
    if (distance(hero, site) < 4) {
      if (!game.claims.some(claim => claim.p === seat)) order({ t: 'found', s: site.index });
    } else order({ t: 'horder', k: 'move', x: site.x, z: site.z });
    return;
  }
  if (game.commanderBases && home) {
    const threatened = home.hp < home.maxHp * .7;
    buy(game, seat, threatened ? ['hq', 'tower', 'camp_militia'] : ['camp_militia', 'farm', 'camp_ranger', 'tower'], threatened);
    if (game.stanceFor(seat) !== (threatened ? 'defend' : 'attack')) {
      order({ t: 'stance', s: threatened ? 'defend' : 'attack' });
    }
    if (game.castleRelations && !threatened && hero.raidSeat == null && hero.hp > hero.maxHp * .6) {
      const rival = game.commanderBases.findIndex((_, index) => index !== seat
        && !game.alliedUnits(hero, game.heroes[index]) && game.hqFor(index));
      if (rival >= 0) {
        order({ t: 'horder', k: 'attack', rival });
        if (hero.raidSeat != null) return;
      }
    }
  }
  const partner = game.heroes.find((ally, index) => index !== seat && !ally.dead && game.alliedUnits(hero, ally));
  const enemies = game.zombies.filter(enemy => !enemy.dead && distance(hero, enemy) < 16)
    .sort((a, b) => distance(hero, a) - distance(hero, b) || a.id - b.id);
  const foe = enemies[0];
  if (foe && hero.hp > hero.maxHp * .35) {
    if (hero.key === 'sniper') {
      order({ t: 'cast', slot: 0, x: foe.x, z: foe.z });
    } else if (hero.key === 'draco' && partner && distance(hero, partner) < 10) {
      order({ t: 'cast', slot: 0, x: partner.x, z: partner.z });
      if (game.phase === 'live') order({ t: 'cast', slot: 1, x: hero.x, z: hero.z });
    }
    if (distance(hero, foe) < game.heroRange(hero)) {
      if (hero.orderKind !== 'hold') order({ t: 'hhalt', k: 'hold' });
      return;
    }
    order({ t: 'horder', k: 'attack', id: foe.id, x: foe.x, z: foe.z });
    return;
  }
  const follow = hero.hp < hero.maxHp * .35 && home ? { x: home.cx, z: home.cz } : partner;
  if (follow && distance(hero, follow) > 6) order({ t: 'horder', k: 'move', x: follow.x, z: follow.z });
  else if (hero.orderKind !== 'hold') order({ t: 'hhalt', k: 'hold' });
}

// Only the four reserve heroes enter a vacant Conquest seat. All decisions
// go through the regular controls, including mana, targeting and channel rules.
function castInLane(game, hero, difficulty, allies, nearby, order) {
  const foe = nearby.find(u => u.hero);
  const target = difficulty === 'casual' ? nearby[0] : foe || nearby[0];
  if (!target) return;
  const cast = (slot, point) => {
    const ab = heroAbility(hero.def, slot);
    if (!ab || ab.passive || !heroAbilityUnlocked(hero, slot) || abilityCooldown(hero, slot)
        || (hero.spells?.mana ?? hero.def.mana ?? 0) < spellManaCost(hero, slot)
        || hero.spells?.charges?.[slot]?.count === 0) return false;
    const input = { t: 'cast', slot, x: point.x, z: point.z };
    if (ab.target === 'enemy') input.id = point.id;
    if (ab.spell && !spellTarget(game, hero, ab, input)) return false;
    if (ab.spell === 'wave' && distance(hero, point) < .01) return false;
    order(input);
    return true;
  };

  const brutal = difficulty === 'brutal';
  const support = brutal || (difficulty !== 'casual' && hero.level >= 2);
  if (hero.key === 'draco') {
    const wounded = allies.filter(u => u.hp < u.maxHp * .8 && distance(hero, u) < 11)
      .sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp)[0];
    if (wounded && cast(0, wounded)) return;
    if (support && (foe || nearby.length >= 3) && cast(1, hero)) return;
    if (distance(hero, target) < 6) cast(0, hero);
  } else if (hero.key === 'tiger') {
    const group = nearby.filter(u => distance(target, u) < 3).length;
    // Against heroes, Brutal follows a stun with a delayed burst. Save
    // enough mana to use it instead of emptying the pool on lane troops.
    const exposed = foe && (group >= 2 || !foe.moving || unitBuffMod(foe, 'stun') || foe.hp < 160);
    if (brutal && exposed && cast(3, foe)) return;
    if (brutal && !foe && hero.spells?.mana < spellManaCost(hero, 3) + spellManaCost(hero, 1)) return;
    if (support && (foe || group >= 2) && cast(1, target)) return;
    if (brutal && group >= 2 && cast(2, target)) return;
    cast(0, target);
  } else if (hero.key === 'sniper') {
    if (support && foe && !hero.moving && cast(2, foe)) return;
    // Keep a charge for the next fight instead of overlapping identical zones.
    if (!hero.spells?.effects.some(e => e.kind === 'zone' && distance(e, target) < e.radius)) cast(0, target);
  } else if (hero.key !== 'turtle' || distance(hero, target) < hero.def.ability.radius) {
    cast(0, target);
  }
}

// Spend a captain's own income. A visible push warrants one reserve,
// while a standard needs a friendly hero close enough to escort it.
function planFieldOrder(game, seat, allies, danger, home, order) {
  const side = seat >> 1, orders = game.conquest.orders;
  if (!orders || game.goldFor(seat) < FIELD_COST || game.time < orders.ready[seat]) return;
  const ready = site => !fieldOrderBlock(game,seat,site);
  if (danger && home.hp < home.maxHp && !allies.some(u => u.conquestPost === -1)) {
    if (ready(-1)) order({t:'fieldOrder',site:-1});
    return;
  }
  // Leave a human partner time to choose the site and avoid overlapping
  // a second banner with one already on its way.
  if (orders.pending.some(plan => plan?.side === side)
    || orders.waves.some(w => w.side === side && w.until > game.time)) return;
  const posts = game.conquest.sites.filter(post => post.waveT <= 6 && ready(post.id)
    && allies.some(u => u.hero && !(u.weaveT > 0) && distance(post,u) < 8));
  const first = posts.sort((a,b) => a.waveT - b.waveT)[0];
  if (first) order({t:'fieldOrder',site:first.id});
}

function commandConquestComputer(game, seat) {
  const hero = game.heroes[seat], side = seat >> 1;
  const home = game.hqFor(seat), rival = 2 - side * 2, keep = game.hqFor(rival);
  if (!hero || hero.dead || !home || !keep) return;
  const order = fields => game.exec({ p: seat, ...fields }, computerOrder);
  const difficulty = game.computerSeats[seat];
  const allies = game.units.filter(u => !u.dead && game.alliedUnits(hero, u));
  const sight = fogVisionSources({ units: allies, buildings: game.buildings.filter(b => game.alliedUnits(hero, b)) });
  const foes = game.units.filter(u => !u.dead && !(u.weaveT > 0) && !game.alliedUnits(hero, u) && visibleInFog(sight, u.x, u.z));
  const homeThreat = foes.some(u => Math.hypot(u.x - home.cx, u.z - home.cz) < 13);
  if (difficulty !== 'casual' || hero.level >= 3) buy(game, seat, ['camp_militia'], homeThreat);
  if (difficulty !== 'casual') planFieldOrder(game, seat, allies, homeThreat, home, order);
  if (hero.skillPoints > 0) {
    const choice = game.heroUpgradeChoices(hero).find(item => item.rank < item.max && hero.level >= (item.requiredLevel || 1));
    if (choice) order({ t: 'heroUpgrade', key: choice.key });
  }

  if (unitBuffMod(hero, 'stun') || hero.spells?.effects.some(e => e.channel)) return;
  const nearby = [...foes, ...game.zombies].filter(u => !u.dead && distance(hero, u) < 10)
    .sort((a, b) => distance(hero, a) - distance(hero, b) || a.id - b.id);
  castInLane(game, hero, difficulty, allies, nearby, order);
  if (hero.spells?.effects.some(e => e.channel)) return;
  const approach = (point, k = 'attack') => {
    if (distance(hero, point) < 1.5) {
      if (hero.orderKind !== 'hold') order({ t: 'hhalt', k: 'hold' });
    } else if (hero.orderKind !== k || hero.orderX !== point.x || hero.orderZ !== point.z) {
      order({ t: 'horder', k, x: point.x, z: point.z });
    }
  };

  // Follow the same move order until back under the towers. A retreat
  // survives a save and does not reset each time the last attacker falls
  // just outside vision. Nobody gets bonus healing or a free teleport.
  const cover = { x: home.cx + (side ? -5 : 5), z: home.cz };
  const retreat = hero.orderKind === 'move' && hero.orderX === cover.x && hero.orderZ === cover.z;
  const pressure = nearby.some(u => u.hero) || nearby.length >= 2;
  // Casual yields a contested approach while the hero can still escape.
  // Brutal stays for the last exchange. Health and regen are unchanged.
  const withdraw = difficulty === 'brutal' ? .18 : difficulty === 'casual' ? .48 : .23;
  if ((retreat && distance(hero, cover) > 1.5) ||
      (pressure && hero.hp < hero.maxHp * withdraw && distance(hero, cover) > 9)) {
    approach(cover, 'move');
    return;
  }
  if (difficulty === 'brutal') {
    const weakest = nearby.filter(u => u.hero && game.canFocusEnemy(hero, u))
      .sort((a, b) => a.hp - b.hp)[0];
    if (weakest && hero.focusId !== weakest.id && hero.raidSeat == null) order({ t: 'focus', id: weakest.id });
  }

  const posts = game.conquest.sites;
  const ping = game.conquest.pings[side];
  if (ping && ping.player !== seat) {
    if (ping.site === -1) approach(cover);
    else if (ping.site === -2) {
      if (hero.raidSeat !== rival) order({ t: 'horder', k: 'attack', rival });
      if (hero.raidSeat !== rival) approach({ x: keep.cx + (side ? 7 : -7), z: keep.cz });
    } else approach(posts[ping.site]);
    ping.ack = true;
    return;
  }
  const held = posts.filter(post => post.owner === side).length;
  if (homeThreat && (seat % 2 || (held && home.hp < home.maxHp * .55))) {
    approach(cover);
    return;
  }

  // Divide duties between the centre and the outside path. A partner can
  // finish an interrupted claim. Re-enter a lost lane before the next wave.
  const open = posts.filter(post => post.owner !== side);
  const flank = side ? 2 : 1;
  const preferred = posts[seat % 2 ? flank : 0];
  // When pushed off every post, look for an undefended route back into
  // the fight. Score only enemies inside allied vision, never hidden units.
  // A computer pair can divide open posts. A human's private destination
  // never directs a bot. Their explicit call above always takes priority.
  const partner = difficulty === 'brutal' && game.computerSeats[seat ^ 1] && game.heroes[seat ^ 1];
  const duplicate = post => partner && !partner.dead && partner.orderX === post.x && partner.orderZ === post.z;
  const risk = post => distance(hero, post) + 12 * foes.filter(enemy => distance(enemy, post) < 10).length
    + (duplicate(post) ? 18 : 0);
  const nearest = open.sort((a, b) => risk(a) - risk(b))[0];
  // With two posts, a Brutal pair cuts off the last source of hostile
  // reinforcements before committing both heroes to the Keep.
  if (held < 2 || (held === 2 && (seat % 2 || difficulty === 'brutal'))) {
    const current = open.find(post => distance(hero, post) <= post.radius);
    const cutOff = !held && posts.every(post => post.owner !== null);
    const redirect = cutOff || preferred.owner === side || duplicate(preferred);
    const post = current || (redirect ? nearest : preferred);
    // A ranged attack-move can stop just outside capture range. Cross
    // that last stretch on foot once the guards are gone, then fight.
    const range = distance(hero, post);
    const secure = difficulty === 'brutal' && !post.guards && range > post.radius && range < 10;
    approach(post, secure ? 'move' : 'attack');
    return;
  }
  if (hero.raidSeat !== rival) order({ t: 'horder', k: 'attack', rival });
  if (hero.raidSeat !== rival) approach({ x: keep.cx + (side ? 7 : -7), z: keep.cz });
}
