import { SIM_DT } from './config.js';

// A captain can maintain one building. Its effects belong to the whole side.
// Keep that single source of truth on the site, inside the hashed snapshot.
export const REFIT_SECONDS = 30;
export const SPRING_RATE = .03;
const second = Math.round(1 / SIM_DT);

export const outpostName = kind => kind === 'camp' ? 'Ranger camp' : kind === 'spring' ? 'Spring' : '';
export const securePost = post => post?.owner != null && !post.contested && post.claimant == null && !post.guards;
export const ownOutpost = (g, seat) => g.conquest.sites.find(post => post.outpost?.seat === seat);
export const refitWait = (g, post) => post?.outpost
  ? Math.max(0, REFIT_SECONDS - Math.floor((g.steps - post.outpost.step) / second)) : 0;

export function outpostBlock(g, seat, site, kind) {
  if (!g.conquest || g.phase !== 'live' || g.over || !Number.isInteger(seat) || !g.heroes[seat]
      || !Number.isInteger(site) || !outpostName(kind) || !g.hqFor(seat)) return 'Unavailable';
  const target = g.conquest.sites[site];
  if (!target || target.owner !== g.castleRelations.sides[seat]) return 'Capture first';
  if (!securePost(target)) return 'Secure first';
  const current = ownOutpost(g, seat);
  if (target.outpost && current !== target) return 'Ally built here';
  if (current === target && current.outpost.kind === kind) return 'Built';
  const wait = refitWait(g, current);
  return wait ? 'Ready in ' + wait + 's' : '';
}

// All sides can plan construction during a respawn. The simulation rechecks
// ownership at execution, including a teammate winning a same-window race.
export function buildOutpost(g, seat, site, kind) {
  const reason = outpostBlock(g, seat, site, kind);
  if (reason) {
    if (g.conquest && !g.over && Number.isInteger(seat) && g.heroes[seat]) {
      const name = g.conquest.sites[site]?.name;
      g.msg(name ? name + ' · ' + reason : reason, 'warn', seat);
    }
    return false;
  }
  const current = ownOutpost(g, seat);
  const post = g.conquest.sites[site];
  if (current && current !== post) delete current.outpost;
  post.outpost = { seat, kind, step:g.steps };
  g.emit({ type:'outpost', seat, site, kind, side:post.owner, x:post.x, z:post.z });
  return true;
}

export function atSpring(g, hero, seat, post) {
  return post?.outpost?.kind === 'spring' && securePost(post) && g.castleRelations.sides[seat] === post.owner
    && g.heroes[seat] === hero && !hero.dead && hero.hp > 0 && !(hero.weaveT > 0)
    && (hero.x - post.x)**2 + (hero.z - post.z)**2 <= post.radius**2;
}

export function springReady(g, hero, seat, post) {
  return (hero.spells?.keepHealAt || 0) <= g.steps && atSpring(g, hero, seat, post);
}

// A hit starts the same quiet period as at the Keep. One pulse per second
// restores both resources. Only the actual HP restored goes into the report.
export function pulseSpring(g, post) {
  if (g.steps % second || post.outpost?.kind !== 'spring' || !securePost(post)) return;
  for (const [seat, hero] of g.heroes.entries()) {
    if (!springReady(g, hero, seat, post)) continue;
    const prior = hero.hp;
    hero.hp = Math.min(hero.maxHp, prior + hero.maxHp * SPRING_RATE);
    g._restoreFieldMana(hero, SPRING_RATE);
    const healed = Math.round((hero.hp - prior) * 100);
    if (healed > 0) {
      const total = g.conquest.springHealing ??= [0,0];
      total[post.owner] += healed;
    }
  }
}

// Give a human partner first choice. On a team with two bot captains, each
// spends its own slot. An upgrade never displaces the other captain's work.
export function planOutpost(g, seat, order) {
  if (ownOutpost(g, seat)) return;
  const side = g.castleRelations.sides[seat];
  const partner = g.computerSeats[seat ^ 1];
  const posts = g.conquest.sites.filter(s => s.owner === side && securePost(s));
  const free = posts.filter(s => !s.outpost);
  if (!free.length || (!partner && free.length === 1 && !ownOutpost(g, seat ^ 1))) return;
  const hero = g.heroes[seat];
  const nearby = free.find(s => (hero.x - s.x)**2 + (hero.z - s.z)**2 <= s.radius**2);
  const target = nearby || free[0];
  const sustain = nearby && hero.hp < hero.maxHp * .6 && !posts.some(s => s.outpost?.kind === 'spring');
  order({ t:'outpost', site:target.id, kind:sustain ? 'spring' : 'camp' });
}
