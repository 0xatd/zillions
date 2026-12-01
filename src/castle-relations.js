// Simulation-only rules. Seat IDs (not heroes or connection IDs) survive rejoin.
// Alliances last the match. A disconnect is NOT an elimination. Resolve victory
// after all keep deaths in a simulation tick; simultaneous wipes can draw.
export function newCastleRelations(mode, count) {
  if (mode !== 'battle-or-ally' || !Number.isInteger(count) || count < 2 || count > 4) return null;
  return { sides:Array.from({length:count}, (_,p)=>p), alive:(1<<count)-1, offers:Array(count).fill(0) };
}

function living(s,p) {
  return !!s && Number.isInteger(p) && p>=0 && p<s.sides.length && !!(s.alive & (1<<p));
}

// Use only for player-owned targets. Enemy hordes use normal PvE targeting.
export function castleCanAttackSeat(s,from,to) {
  return living(s,from) && living(s,to) && s.sides[from]!==s.sides[to];
}

export function offerCastleAlliance(s,from,to) {
  if (!castleCanAttackSeat(s,from,to) || (s.offers[from] & (1<<to))) return false;
  s.offers[from] |= 1<<to;
  const a=s.sides[from], b=s.sides[to];
  // Every surviving member consents to each new ally. A guest cannot commit
  // an existing ally to a larger coalition just by clicking Accept.
  for (let i=0;i<s.sides.length;i++) for (let j=0;j<s.sides.length;j++) {
    if (!living(s,i) || !living(s,j) || s.sides[i]!==a || s.sides[j]!==b) continue;
    if (!(s.offers[i] & (1<<j)) || !(s.offers[j] & (1<<i))) return true;
  }
  const id=Math.min(a,b);
  s.sides=s.sides.map(side=>side===a || side===b ? id : side);
  // Membership has changed: proposals involving this side must be renewed.
  const mask=s.sides.reduce((m,side,i)=>side===id ? m|(1<<i) : m,0);
  s.offers=s.offers.map((m,i)=>mask&(1<<i) ? 0 : m & ~mask);
  return true;
}

export function eliminateCastleSeat(s,p) {
  if (!living(s,p)) return false;
  s.alive &= ~(1<<p);
  // Changing coalition membership invalidates pending offers involving it.
  const side=s.sides[p], mask=s.sides.reduce((m,id,i)=>id===side ? m|(1<<i) : m,0);
  s.offers=s.offers.map((m,i)=>mask&(1<<i) ? 0 : m & ~mask);
  return true;
}

export function castleSideResult(s) {
  if (!s) return null;
  const remaining=s.sides.map((_,p)=>p).filter(p=>living(s,p));
  if (!remaining.length) return {draw:true,winners:[]};
  if (remaining.some(p=>s.sides[p]!==s.sides[remaining[0]])) return null;
  return {draw:false,winners:remaining};
}
