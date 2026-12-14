import { CAPTURE_SECONDS } from './conquest.js';
import { atSpring } from './outposts.js';

const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

// Occupation matters more than a fresh assignment. Leaving on the last
// tick loses the whole capture, and a contested post stops both clocks.
export function holdPost(game, seat, difficulty) {
  const posts = game.conquest.sites, hero = game.heroes[seat], side = seat >> 1;
  const here = posts.find(post => distance(hero, post) <= post.radius);
  if (here && (here.claimant === side || (here.owner === side && here.contested))) return here;
  // A partner's Spring also works. Use real pulses, including the quiet
  // period after damage. A call or a retreat can interrupt the rest.
  if (hero.hp < hero.maxHp * .65 && atSpring(game, hero, seat, here)) return here;
  if (difficulty === 'casual') return;
  // Read the public claim clock. Don't cross the map after a lost flag.
  // Crossing the near edge, even for one tick, breaks the opponent's claim.
  return posts.find(post => post.owner === side && post.claimant === 1 - side
    && distance(hero, post) <= Math.min(12, post.radius + hero.def.speed * (CAPTURE_SECONDS - post.progress)));
}

// Attack-move can stall outside a ring. Fight the guards first, then
// cross the last stretch and resume attacking from inside the circle.
export function postApproach(hero, post, difficulty) {
  const range = distance(hero, post);
  return difficulty !== 'casual' && !post.guards && range > post.radius && range < 10 ? 'move' : 'attack';
}
