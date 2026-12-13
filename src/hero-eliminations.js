import { HERO_MAX_LEVEL, SIM_DT } from './config.js';
import { castleCanAttackSeat } from './castle-relations.js';
import { seatAllied, unitSeat } from './castle-rival-combat.js';

const ASSIST_STEPS = Math.round(8 / SIM_DT);
const REWARD_STEPS = Math.round(60 / SIM_DT);

// A victim holds at most one hit timestamp per opposing hero. Count army
// kills for their commander, but only heroes who actually fought earn XP.
// The bounty belongs to the victim, so swapping last hitters cannot farm it.
export function recordHeroDamage(game, target, source) {
  const victim = unitSeat(game, target);
  const player = unitSeat(game, source);
  const hostile = castleCanAttackSeat(game.castleRelations, player, victim);
  const hits = target.heroHits ||= {};
  if (hostile && source.hero) hits[player] = game.steps;
  if (target.hp > 0) return;

  target.heroDeaths++;
  target.heroHits = {};
  if (!hostile) return;

  const killer = game.heroes[player];
  killer.heroKills++;
  const fought = seat => Number.isInteger(hits[seat]) && game.steps - hits[seat] <= ASSIST_STEPS;
  const assists = [];
  for (let seat = 0; seat < game.heroes.length; seat++) {
    if (seat === player || !fought(seat) || !seatAllied(game, seat, player)
      || !castleCanAttackSeat(game.castleRelations, seat, victim)) continue;
    game.heroes[seat].heroAssists++;
    assists.push(seat);
  }
  // The opening duel awards the site. It cannot be farmed for XP.
  const available = game.steps >= target.heroRewardStep && !!game.hqFor(victim);
  const reward = (seat, base, afterUnlock) => {
    const hero = game.heroes[seat];
    if (!available || !fought(seat) || hero.dead || hero.level >= HERO_MAX_LEVEL) return 0;
    // Pay at the recipient’s level before the hit grants any XP.
    const amount = game.conquest && hero.level >= 4 ? afterUnlock : base;
    game.addXp(hero, amount);
    return amount;
  };
  const xp = reward(player, 24, 36);
  const assistXp = assists.map(seat => reward(seat, 12, 18));
  if (xp || assistXp.some(Boolean)) target.heroRewardStep = game.steps + REWARD_STEPS;
  game.emit({ type: 'heroElimination', player, victim, assists, xp, assistXp });
  const name = (seat, amount) => game.heroes[seat].def.name + (amount ? ` (+${amount} XP)` : '');
  const credit = [name(player, xp), ...assists.map((seat, i) => name(seat, assistXp[i]))];
  return `${credit.join(' + ')} defeated ${target.def.name}.`;
}
