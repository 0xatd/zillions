// Two commanders share a Keep. Each captain controls an income stream,
// a tower and a camp. Field posts always send their troops down the lane.
import { contributionRows } from './conquest-contributions.js';
import { fieldOrders, claimBanner, advanceOrders } from './field-orders.js';
import { pulseSpring } from './outposts.js';
import { POSTS } from './lane-conquest.js';
import { SIM_DT } from './config.js';
import { hashString } from './items.js';
import { makeRNG } from './utils.js';

export const CAPTURE_SECONDS = 5;
export const WAVE_SECONDS = 19;
const POST_RADIUS = 4.5;
const POST_XP = 25;
const LEVEL_FOUR_CAPTURE_XP = 40;
const POST_XP_TICKS = Math.round(5 / SIM_DT);
const SKIRMISH_RADIUS = 12;
const GUARD_RANGE = 9;
const KEEP_MANA_TICKS = Math.round(1 / SIM_DT);
export const KEEP_RADIUS = 10;
export const KEEP_HEAL_DELAY = Math.round(3 / SIM_DT);
const FILL = ['sniper', 'draco', 'tiger', 'turtle'];
// The direct crossing has a brute. North offers extra kills at the cost of
// two ranged guards, while South is the quickest way to start a wave.
const GUARDS = [
  ['brute', 'spitter'],
  ['walker', 'runner', 'spitter', 'spitter'],
  ['walker', 'runner'],
];

// Network seats are humans first, then configured computers. A short lineup
// fills at the end, never displacing an invited human. Persistent power and
// arbitrary team overrides stay outside the arena, including on a rematch.
export function conquestRoster(roster, savedSeats = null, difficulty = 'normal') {
  const keys = roster.map(entry => typeof entry === 'string' ? entry : entry?.k);
  const used = new Set(keys);
  return FILL.map((fallback, seat) => {
    // A solo Rift mage vacates the middle lane opponent slot. Match
    // the mage with a Hunter there. The Ranger's extra reach locks the
    // default mage out of the opening fight on the direct crossing.
    const replacement = seat === 2 && keys.length === 1 && keys[0] === 'tiger'
      ? 'tynor' : FILL.find(key => !used.has(key));
    const k = keys[seat] || (used.has(fallback) ? replacement : fallback);
    used.add(k);
    // A snapshot stores bare hero keys and a separate computer seat map.
    // Reconstruct the same metadata for replays and rematches as for play.
    const role = { k, team: seat >> 1, camp: null };
    if (seat > 0) {
      const computer = savedSeats ? savedSeats[seat] : roster[seat]?.computer;
      // The challenge setting adjusts the opposition. A solo commander's
      // partner stays equally helpful on all three settings.
      const rivalLevel = difficulty === 'casual' || difficulty === 'brutal' ? difficulty : 'normal';
      if (computer || !keys[seat]) role.computer = computer || (seat === 1 ? 'normal' : rivalLevel);
      else role.human = true;
    }
    return role;
  });
}

export function conquestTier(kind, tier, base) {
  if (kind === 'hq') return { ...base, hp: 22500, income: 0 };
  if (kind === 'tower') return { ...base, hp: 2300, dmg: 25, range: 11.5 };
  if (kind === 'camp_militia') {
    return { ...base, count: tier, every: 21, income: 14, cost: tier === 2 ? 42 : base.cost };
  }
  return base;
}

export function setupConquest(g) {
  g.phase = 'live';
  g.site = 0;
  g.stance = 'attack';
  g.gold = g.level.economy.startGold;
  g.foundedAt = 0;
  g.castleRelations.sides = g.heroSetups.map(entry => entry.team);
  for (const [seat, entry] of g.heroSetups.entries()) {
    const base = g.commanderBases[seat];
    base.site = entry.team;
    base.stance = 'attack';
    base.gold = g.gold;
    g._spawnHero(entry.k, entry.team ? 60.5 : 19.5, seat % 2 ? 42 : 39, null);
    g.plots.push(...g._sitePlots(base.site, seat));
  }
  g._buildLaneSystems(g.map.sites[0]);
  for (const plot of g.plots) g._construct(plot, true);
  g.hq = g.hqFor(0);
  g.conquest = {
    orders: fieldOrders(),
    captures: [0, 0], reinforcements: [0, 0], pings: [null, null],
    sites: POSTS.map((post, id) => {
      const guards = GUARDS[id];
      const guardIds = guards.map((key, index) =>
        g._spawnZombie(key, post.x, post.z + (index - (guards.length - 1) / 2) * 1.8, false).id);
      return { id, ...post, radius: POST_RADIUS, owner: null, claimant: null,
        progress: 0, contested: false, guards: guards.length, guardIds, waveT: 0 };
    }),
    contributions: contributionRows(g),
  };
  g.messages.length = 0;
}

// A neutral guard must remain at its post even after hearing combat in a
// different lane. Keep the normal windup, damage, stun and loot code.
export function guardConquestPost(g, enemy, dt) {
  const post = g.conquest.sites.find(s => s.guardIds.includes(enemy.id));
  if (!post) return false;
  const range = GUARD_RANGE;
  const close = g.units.some(u => !u.dead && Math.hypot(post.x - u.x, post.z - u.z) < range);
  const dx = post.x - enemy.x, dz = post.z - enemy.z;
  const d = Math.hypot(dx, dz);
  if (close && d < range - 1) return false;
  enemy.targetU = null;
  if (d > 2) g._moveZombie(enemy, dx / d, dz / d, enemy.def.chase * enemy.speedMul, dt, false);
  return true;
}

// Nearest still wins. For a genuinely simultaneous arrival, don't let
// construction order or tiny coordinate drift decide which side is attacked.
// Salt with the unordered lineup so reusing a seed across squads doesn't
// give the same camp the entire first wave. No combat RNG is consumed.
export function guardTieSide(g, enemy) {
  const lineup = g.heroKeys.slice().sort().join(',');
  const seed = hashString([g.rngSeed, lineup, enemy.id, g.steps]);
  return makeRNG(seed)() < .5 ? 0 : 1;
}

function sendWave(g, post, captured) {
  const side = post.owner;
  const direction = side === 0 ? 1 : -1;
  const banner = claimBanner(g, post);
  const scout = post.outpost?.kind === 'camp';
  const count = (captured || banner ? 3 : 2) + (scout ? 1 : 0);
  if (scout) (g.conquest.scouts ??= [0, 0])[side]++;
  for (let i = 0; i < count; i++) {
    const z = post.z + (i - (count - 1) / 2) * 2;
    const extra = scout && i === count - 1;
    const u = g._spawnUnit(extra ? 'ranger' : 'soldier', post.x + direction * 1.6, z, null,
      extra ? post.outpost.seat : side * 2 + i % 2);
    u.conquestPost = post.id;
    if (banner) {
      if (i === 1) banner.ids.unshift(u.id);
      else banner.ids.push(u.id);
    }
  }
  g.conquest.reinforcements[side] += count;
  post.waveT = WAVE_SECONDS;
  g.emit({ type: captured ? 'conquestCapture' : 'conquestWave', site: post.id,
    side, x: post.x, z: post.z, count, banner: !!banner, scout, time:g.time });
}

// Legacy rally commands encoded a call by proximity. Live clients send
// callPost by id and armyRally by coordinates, including on the circle.
export function pingConquestPost(g, player, x, z) {
  const side = g.castleRelations.sides[player];
  const post = g.conquest.sites.find(s => Math.hypot(x - s.x, z - s.z) <= s.radius);
  if (!post || side == null || !g.hqFor(player)) return false;
  return signal(g, player, post.id, post);
}

export function callPost(g, player, site) {
  if (!g.conquest || g.phase !== 'live' || g.over || !Number.isInteger(site)
    || !Number.isInteger(player) || !g.heroes[player] || !g.hqFor(player)) return false;
  const post = g.conquest.sites[site];
  return post ? signal(g, player, site, post) : false;
}

// A Keep call never needs a remote coordinate. A second commander echoing
// the same call acknowledges it without changing the original or its expiry.
export function callKeep(g, player, attack) {
  if (!g.conquest || g.phase !== 'live' || g.over || typeof attack !== 'boolean'
    || !Number.isInteger(player) || !g.heroes[player] || !g.hqFor(player)) return false;
  const side = g.castleRelations.sides[player];
  return signal(g, player, attack ? -2 : -1, g.map.sites[attack ? 1-side : side]);
}

function signal(g, player, id, point) {
  const side = g.castleRelations.sides[player];
  const previous = g.conquest.pings[side];
  if (previous?.site === id && previous.until > g.time && previous.player !== player) {
    if (previous.ack) return true;
    previous.ack = true;
  } else {
    if (previous?.site === id && previous.until > g.time + 10) return true;
    g.conquest.pings[side] = { player, site: id, until: g.time + 12 };
  }
  g.emit({ type: 'conquestPing', player, site: id, x: point.x, z: point.z });
  return true;
}

const canClaim = hero => !hero.dead && !(hero.weaveT > 0);
const within = (a, b, range) => (a.x - b.x) ** 2 + (a.z - b.z) ** 2 <= range ** 2;
const inRing = (hero, post) => canClaim(hero) && within(hero, post, post.radius);

// Share the early levels with supports and defenders even when a teammate
// lands the last blow. A quiet post, cloaked hero or distant camp pays nothing.
// The approaches overlap, so count the first qualifying fight only.
function skirmishXp(g) {
  for (const [seat, hero] of g.heroes.entries()) {
    if (hero.level >= 4 || !canClaim(hero)) continue;
    const side = g.castleRelations.sides[seat];
    const engaged = g.conquest.sites.some(post => {
      if (!within(hero, post, SKIRMISH_RADIUS)) return false;
      if (!post.guards && post.owner !== side && inRing(hero, post)) return true;
      if (post.guards && Math.hypot(hero.x - post.x, hero.z - post.z) < GUARD_RANGE) return true;
      return g.units.some(u => canClaim(u) && !g.alliedUnits(hero, u)
        && within(u, post, SKIRMISH_RADIUS) && within(u, hero, SKIRMISH_RADIUS));
    });
    if (engaged) g.addXp(hero, POST_XP);
  }
}

// The HUD and the refill share the same seat and boundary, including
// for a guest following the other side.
export function atHomeKeep(game, hero, seat) {
  if (!game?.conquest || !hero || hero.dead || hero.hp <= 0 || game.heroes[seat] !== hero) return false;
  const keep = game.hqFor(seat);
  return !!keep?.alive && keep.hp > 0
    && (hero.x - keep.cx) ** 2 + (hero.z - keep.cz) ** 2 <= KEEP_RADIUS ** 2;
}

// The quiet period starts at the last loss of health, including damage
// taken out on the road. It can elapse while the captain is running home.
export function keepHealWait(game, hero, seat) {
  if (!atHomeKeep(game, hero, seat) || hero.hp >= hero.maxHp) return 0;
  return Math.max(0, (hero.spells?.keepHealAt || 0) - game.steps) * SIM_DT;
}

export function keepHealRate(game, hero, seat) {
  if (!hero || hero.hp >= hero.maxHp || (hero.spells?.keepHealAt || 0) > game?.steps) return 0;
  return atHomeKeep(game, hero, seat) ? hero.maxHp * .05 : 0;
}

function recoverAtKeep(g, dt) {
  const manaTick = g.steps > 0 && g.steps % KEEP_MANA_TICKS === 0;
  for (const [seat, hero] of g.heroes.entries()) {
    if (manaTick && hero.spells?.mana < hero.def.mana && atHomeKeep(g, hero, seat)) g._restoreFieldMana(hero, .04);
    const rate = keepHealRate(g, hero, seat);
    if (rate) hero.hp = Math.min(hero.maxHp, hero.hp + rate * dt);
  }
}

export function advanceConquest(g, dt) {
  for (const [team, ping] of g.conquest.pings.entries()) {
    if (ping && ping.until <= g.time + 1e-8) g.conquest.pings[team] = null;
  }
  g._updateIncome(dt);
  g._updateScouting();
  recoverAtKeep(g, dt);
  for (const post of g.conquest.sites) {
    post.guards = g.zombies.filter(z => !z.dead && post.guardIds.includes(z.id)).length;
  }
  // Let both opening squads reach the line before the first five-second
  // interval. An arrival bonus could turn a guard tie into an instant heal.
  if (g.steps >= 2 * POST_XP_TICKS && g.steps % POST_XP_TICKS === 0) skirmishXp(g);
  for (const post of g.conquest.sites) {
    let present = 0;
    for (const [seat, hero] of g.heroes.entries()) {
      if (inRing(hero, post)) {
        present |= 1 << g.castleRelations.sides[seat];
      }
    }
    post.contested = present === 3;
    const side = present === 1 ? 0 : present === 2 ? 1 : null;
    const claimant = !post.guards && side !== post.owner ? side : null;
    if (post.claimant !== claimant) {
      post.claimant = claimant;
      post.progress = 0;
    }
    if (claimant !== null) {
      post.progress += dt;
      if (post.progress + 1e-8 < CAPTURE_SECONDS) continue;
      delete post.outpost;
      post.owner = claimant;
      post.claimant = null;
      post.progress = 0;
      g.conquest.captures[claimant]++;
      for (const [seat, hero] of g.heroes.entries()) if (inRing(hero, post)) {
        g.conquest.contributions[seat].captures++;
        g.addXp(hero, hero.level >= 4 ? LEVEL_FOUR_CAPTURE_XP : POST_XP);
      }
      sendWave(g, post, true);
    } else if (post.owner !== null && !post.contested) {
      // An uncontested attacker cuts off the previous side's reinforcements.
      pulseSpring(g, post);
      post.waveT -= dt;
      if (post.waveT <= 1e-8) sendWave(g, post, false);
    }
  }
  advanceOrders(g);
}
