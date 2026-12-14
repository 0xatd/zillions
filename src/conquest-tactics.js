import { CAPTURE_SECONDS } from './conquest.js';
import { atSpring, securePost } from './outposts.js';

const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const toKeep = (u, keep) => Math.hypot(u.x - keep.cx, u.z - keep.cz);
const vulnerable = keep => keep.hp < keep.maxHp * .15;

// Occupation matters more than a fresh assignment. Leaving on the last
// tick loses the whole capture, and a contested post stops both clocks.
export function holdPost(game, seat, difficulty, foes) {
  const posts = game.conquest.sites, hero = game.heroes[seat], side = seat >> 1;
  const here = posts.find(post => distance(hero, post) <= post.radius);
  if (here && (here.claimant === side || (here.owner === side && here.contested))) return here;
  // A partner's Spring also works. Use real pulses, including the quiet
  // period after damage. A call or a retreat can interrupt the rest.
  if (hero.hp < hero.maxHp * .65 && atSpring(game, hero, seat, here)) return here;
  if (difficulty === 'casual') return;
  // Read the public claim clock. Don't cross the map after a lost flag.
  // Crossing the near edge, even for one tick, breaks the opponent's claim.
  const defend = posts.find(post => post.owner === side && post.claimant === 1 - side
    && distance(hero, post) <= Math.min(12, post.radius + hero.def.speed * (CAPTURE_SECONDS - post.progress)));
  if (defend) return defend;

  // A short stop only pays if both the road and the Spring are clear.
  // Use a lower threshold to turn back than to stay for another pulse.
  if (hero.hp < hero.maxHp * .55 && !foes.some(u => distance(hero, u) < 8)) {
    return posts.find(post => post.owner === side && post.outpost?.kind === 'spring' && securePost(post)
      && distance(hero, post) < 10 && !foes.some(u => distance(post, u) < 10));
  }
}

// Attack-move can stall outside a ring. Fight the guards first, then
// cross the last stretch and resume attacking from inside the circle.
export function postApproach(hero, post, difficulty) {
  const range = distance(hero, post);
  return difficulty !== 'casual' && !post.guards && range > post.radius && range < 10 ? 'move' : 'attack';
}

// Decide from what the team has seen. A scout can reveal danger on
// either the approach road or the ring, even before the hero gets there.
function postRisk(hero, post, foes) {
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
    const risk = post => {
      const corner = bend(post);
      return postRisk(hero, post, foes) + 5 * foes.filter(enemy => distance(enemy, corner) < 12).length;
    };
    const [, north, south] = posts;
    return { point:bend(risk(north) <= risk(south) ? north : south), kind:'move' };
  }
  return threatened && seat % 2 ? defend : null;
}

// A wounded partner can draw a nearby captain into a skirmish without
// sending a ping. Limit pursuit to the fight around that partner. A
// concealed ally should not give away their position by attracting help.
export function rescueTarget(game, seat, foes, siege) {
  const hero = game.heroes[seat], partner = game.heroes[seat ^ 1];
  if (siege && (vulnerable(siege) || toKeep(hero, siege) <= game.heroRange(hero) + siege.size / 2)) return;
  if (game.computerSeats[seat] === 'casual' || hero.hp < hero.maxHp * .45 ||
      partner.dead || partner.weaveT > 0 || partner.hp >= partner.maxHp * .65 ||
      distance(hero, partner) > 15) return;
  // Don't alternate targets as the fight crosses the edge of reach.
  const engaged = foes.find(u => u.id === hero.orderId && u.hero && distance(u, partner) < 9);
  if (engaged) return engaged;
  return foes.filter(u => u.hero && distance(u, partner) < 7 && distance(u, hero) < 15)
    .sort((a, b) => distance(a, partner) - distance(b, partner) || a.id - b.id)[0];
}

// Brutal cuts off the last enemy wave before committing both captains.
// Normal sends one hero ahead with two sites and one to secure the last.
export function nextCapture(game, seat, foes, held) {
  const side = seat >> 1, hero = game.heroes[seat], difficulty = game.computerSeats[seat];
  if (held > 2 || (held === 2 && seat % 2 === 0 && difficulty !== 'brutal')) return;
  const posts = game.conquest.sites;
  const open = posts.filter(post => post.owner !== side);
  const current = open.find(post => distance(hero, post) <= post.radius);
  if (current) return current;
  // Share bot assignments, never the other player's private destination.
  const partner = difficulty === 'brutal' && game.computerSeats[seat ^ 1] && game.heroes[seat ^ 1];
  const duplicate = post => partner && !partner.dead && partner.orderX === post.x && partner.orderZ === post.z;
  // A Casual pair opens at the Crossroads and the richer North Ridge.
  // This gives the suggested South Ford opening time to develop. Once
  // the ridge falls to either team its rival can rotate to the ford.
  const ridge = game.diffKey === 'casual' && game.computerSeats[seat ^ 1] && posts[1].owner == null;
  const flank = side && !ridge ? 2 : 1;
  const preferred = posts[seat % 2 ? flank : 0];
  const cutOff = !held && posts.every(post => post.owner !== null);
  if (!cutOff && preferred.owner !== side && !duplicate(preferred)) return preferred;
  const risk = post => postRisk(hero, post, foes) + (duplicate(post) ? 18 : 0);
  return open.sort((a, b) => risk(a) - risk(b))[0];
}

// A Siege call can expire during the crossing. Don't turn around at
// the enemy gate if the human is there or the Keep is about to fall.
export function finishSiege(game, seat, keep) {
  const hero = game.heroes[seat], partner = game.heroes[seat ^ 1];
  if (toKeep(hero, keep) > 21) return false;
  if (vulnerable(keep)) return true;
  return !game.computerSeats[seat ^ 1] && !partner.dead && !(partner.weaveT > 0) &&
    hero.hp >= hero.maxHp * .35 && toKeep(partner, keep) < 16;
}

// A raid bypasses every defender. If alone on the approach, travel with
// the next wave or fight through visible resistance first. An explicit
// Siege call bypasses staging. Never wait on a contested wave clock.
export function stageSiege(game, seat, keep, allies, foes) {
  if (game.computerSeats[seat] === 'casual' || vulnerable(keep)) return;
  const hero = game.heroes[seat];
  const range = toKeep(hero, keep);
  if (range <= game.heroRange(hero) + keep.size / 2 + 1) return;
  const escort = allies.filter(u => u !== hero && !(u.weaveT > 0) &&
    distance(hero, u) < 8 && toKeep(u, keep) <= range + 3);
  if (escort.length >= 2 || escort.some(u => u.hero)) return;
  const wave = game.conquest.sites.find(post => post.owner === (seat >> 1) &&
    post.waveT <= 3 && securePost(post) && distance(hero, post) <= post.radius);
  if (wave) return wave;
  if (range <= 24 && foes.some(u => distance(hero, u) < 10 && toKeep(u, keep) < range)) {
    return { x:keep.cx + (seat < 2 ? -3 : 3), z:keep.cz };
  }
}
