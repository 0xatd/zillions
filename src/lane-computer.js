import { TROOP_VISION_RADIUS, HERO_VISION_RADIUS } from './fog-of-war.js';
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
    const choice = game.heroUpgradeChoices(hero).find(item => (hero.upgrades[item.key] || 0) < item.max);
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
  if (policy.hero === 'sniper' && enemies.length && distance(hero, enemies[0]) <= game.heroRange(hero)) {
    order({ t: 'cast', slot: 1 });
  }
  if (attack && allies.length >= 2 && front.length >= enemies.length * policy.riskyPush) {
    if (hero.raidSeat !== 1 - seat) order({ t: 'horder', k: 'attack', rival: 1 - seat });
    if (hero.raidSeat === 1 - seat) return;
  }
  const rally = { x: Math.max(14, Math.min(34, tip.x + direction * (attack ? -1.5 : -4))), z: LANE_Z };
  if (distance(hero, rally) > 2.5) order({ t: 'horder', k: 'move', ...rally });
  else if (hero.orderKind !== 'hold') order({ t: 'hhalt', k: 'hold' });
}
