import { applyUnitBuff } from './combat-buffs.js';

export const FIELD_COST = 30;
export const ORDER_RECOVERY = 45;
export const RESERVE_TIME = 20;
export const ESCORT_DISTANCE = 7;
export const BANNER_TIME = 24;
export const PENDING_TIME = 30;
export const ARMOR_DISTANCE = 5;
const near = (a,b,d) => (a.x-b.x)**2 + (a.z-b.z)**2 <= d*d;
// The refund wins a tie with wave departure. Use the wave clock's
// tolerance so repeated fixed steps cannot move that tie by one tick.
const reservationExpired = (g, plan) => g.time + 1e-8 >= plan.until;

// Keep every future-affecting value in the snapshotted, hashed Conquest
// state. Unit ids link an order to the wave it actually sent.
export function fieldOrders() {
  return {
    ready: [0,0,0,0], pending: [null,null,null], waves: [],
    reserves: [0,0], damage: [0,0], standards: [0,0], bestWave: [null,null],
  };
}

export function fieldOrderBlock(g, seat, site) {
  if (!g.conquest || g.over || g.phase !== 'live' || !Number.isInteger(seat) || !g.heroes[seat]
    || !Number.isInteger(site) || site < -1 || site >= g.conquest.sites.length) return 'Unavailable';
  if (g.heroes[seat].dead) return 'Wait for your hero';
  if (!g.hqFor(seat)) return 'Keep lost';
  const camp = g.plots.find(p => p.kind === 'camp_militia' && p.ownerSeat === seat);
  if (camp?.ruined || camp?.work) return 'Camp unavailable';
  if (!camp || camp.tier < 2) return 'Upgrade your camp first';
  const orders = g.conquest.orders;
  const wait = (orders?.ready[seat] || 0) - g.time;
  if (wait > 1e-8) return 'Ready in ' + Math.ceil(wait) + 's';
  if (site >= 0) {
    const post = g.conquest.sites[site];
    if (post.owner !== g.castleRelations.sides[seat]) return 'Capture first';
    if (orders?.pending[site]) return 'Banner queued';
    if (post.contested || post.claimant != null) return 'Secure first';
  }
  if (g.goldFor(seat) < FIELD_COST) return 'Need ' + Math.ceil(FIELD_COST - g.goldFor(seat)) + ' gold';
  return '';
}

export function issueFieldOrder(g, seat, site) {
  const reason = fieldOrderBlock(g, seat, site);
  if (reason) {
    if (g.conquest && Number.isInteger(seat) && g.heroes[seat]) g.msg(reason,'warn',seat);
    return false;
  }
  const side = g.castleRelations.sides[seat];
  const orders = g.conquest.orders ??= fieldOrders();
  const locations = [];
  if (site === -1) {
    const home = g.hqFor(seat);
    for (const dz of [-3,0,3]) {
      const point = g._reseat(home.cx + (side ? -1 : 1) * ((home.size || 4) / 2 + 1.6), home.cz + dz, 3);
      if (!point) return false;
      locations.push(point);
    }
  }
  g._creditSeat(seat, -FIELD_COST);
  g.stats.spent += FIELD_COST;
  orders.ready[seat] = g.time + ORDER_RECOVERY;
  if (site >= 0) {
    orders.pending[site] = { seat, side, until:g.time + PENDING_TIME };
    g.msg(g.conquest.sites[site].name + ' · Escort the next banner for armor.', 'info', seat);
  } else {
    for (const [x,z] of locations) {
      const u = g._spawnUnit('soldier', x, z, null, seat);
      u.temp = true;
      u.expireT = RESERVE_TIME;
      u.conquestPost = -1; // Home reserve. Ignores global Push and cannot be redirected.
      u.facing = side ? -Math.PI/2 : Math.PI/2;
    }
    orders.reserves[side]++;
    g.msg('Three reserves guard the Keep for ' + RESERVE_TIME + 's.', 'info', seat);
  }
  g.emit({ type:'fieldOrder', seat, side, site });
  return true;
}

function cancelPending(g, orders, site) {
  const { seat } = orders.pending[site];
  orders.pending[site] = null;
  orders.ready[seat] = 0;
  g._creditSeat(seat, FIELD_COST);
  g.stats.spent -= FIELD_COST;
  g.msg(g.conquest.sites[site].name + ' · Banner cancelled. ' + FIELD_COST + ' gold returned.', 'warn', seat);
}

// Called after ownership changes and before choosing a wave size. A last
// second takeover must never transfer an allied purchase to the enemy.
export function claimBanner(g, post) {
  const orders = g.conquest.orders;
  const plan = orders?.pending[post.id];
  if (!plan) return null;
  if (plan.side !== post.owner || reservationExpired(g, plan)) {
    cancelPending(g, orders, post.id);
    return null;
  }
  orders.pending[post.id] = null;
  orders.standards[plan.side]++;
  const wave = { site: post.id, seat: plan.seat, side: plan.side, ids: [],
    sent:g.time, damage:0, until:g.time + BANNER_TIME, escorted:false };
  orders.waves.push(wave);
  return wave;
}

export function advanceOrders(g) {
  const orders = g.conquest.orders;
  if (!orders) return;
  for (const [site, plan] of orders.pending.entries()) {
    if (plan && (reservationExpired(g, plan) || g.conquest.sites[site].owner !== plan.side))
      cancelPending(g, orders, site);
  }
  if (!orders.waves.length) return;
  for (let i=orders.waves.length-1; i>=0; i--) {
    const wave = orders.waves[i];
    const bearer = g.units.find(u => u.id === wave.ids[0] && !u.dead);
    if (!bearer || g.time >= wave.until) {
      wave.escorted = false;
      if (!g.units.some(u => !u.dead && wave.ids.includes(u.id))) orders.waves.splice(i,1);
      continue;
    }
    wave.escorted = g.heroes.some(h => !h.dead && !(h.weaveT > 0) && g.alliedUnits(h, bearer)
      && near(h, bearer, ESCORT_DISTANCE));
    if (!wave.escorted) continue;
    for (const u of g.units) {
      if (!u.hero && !u.dead && g.alliedUnits(u,bearer) && near(u,bearer,ARMOR_DISTANCE))
        applyUnitBuff(u, 'escort', bearer.id, .12, { armor:.25 });
    }
  }
}

export function noteBannerDamage(g, building, source, damage) {
  const orders = g.conquest?.orders;
  if (!orders || building.kind !== 'hq' || !source || source.conquestPost == null) return;
  const wave = orders.waves.find(w => w.ids.includes(source.id));
  if (!wave) return;
  // Count the actual push, including survivors that reach the Keep after
  // the enchantment ends. Overkill and attacks by other units don't count.
  const amount = Math.max(0, Math.min(building.hp, damage));
  orders.damage[wave.side] += amount;
  wave.damage = (wave.damage || 0) + amount;
  const best = orders.bestWave ??= [null,null];
  if (wave.damage > (best[wave.side]?.damage ?? 0)) {
    best[wave.side] = { site: wave.site, sent: wave.sent ?? wave.until - BANNER_TIME, damage: wave.damage };
  }
}
