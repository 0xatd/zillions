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

// Decide from what the team has seen. A scout can reveal danger on
// either the approach road or the ring, even before the hero gets there.
export function postRisk(hero, post, foes) {
  return distance(hero, post) + 12 * foes.filter(enemy => distance(enemy, post) < 10).length;
}

// When both captains are pinned at the Keep, let one slip past the front
// line. Two computer captains leave the closer one guarding the gate. With
// a human partner use their position and health, never their private order.
export function gateResponse(game, seat, foes, cover, held, threatened) {
  const home = game.hqFor(seat), hero = game.heroes[seat], partner = game.heroes[seat ^ 1];
  const defend = { point:cover, kind:'attack' };
  if (threatened && home.hp < home.maxHp * (held ? .55 : .3)) return defend;
  const posts = game.conquest.sites;
  const cutOff = !held && posts.every(post => post.owner !== null);
  if (cutOff && game.computerSeats[seat] !== 'casual') {
    // The two bends sit between the towers and the blocked ridges. Commit
    // until we're past the wave, even if the front temporarily clears.
    const x = home.cx + (seat < 2 ? 14 : -14);
    if (hero.orderKind === 'move' && hero.orderX === x) {
      const point = { x, z:hero.orderZ };
      return distance(hero, point) > 1.5 ? { point, kind:'move' } : null;
    }
    if (!threatened || Math.abs(hero.z - home.cz) > 10 ||
      posts.some(post => post.claimant === (seat >> 1) && distance(hero, post) <= post.radius)) return null;

    if (partner.dead || partner.hp < partner.maxHp * .45 || distance(partner, cover) >= 10 ||
      hero.hp < hero.maxHp * .6) return defend;
    if (game.computerSeats[seat ^ 1]) {
      const closer = distance(hero, cover) - distance(partner, cover);
      if (closer < 0 || (closer === 0 && seat % 2)) return defend;
    }
    const bend = post => ({ x, z:post.z + Math.sign(home.cz - post.z) * 4 });
    const risk = post => postRisk(hero, post, foes) + 5 * foes.filter(enemy => distance(enemy, bend(post)) < 12).length;
    const [, north, south] = posts;
    return { point:bend(risk(north) <= risk(south) ? north : south), kind:'move' };
  }
  return threatened && seat % 2 ? defend : null;
}
