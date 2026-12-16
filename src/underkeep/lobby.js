import {heroKey, validSeat} from './round.js';
import {HEROES} from './heroes.js';

// The host stays at 0. Seats 0–1 play Dawn and 2–3 play Dusk, even when
// the only two humans choose opposite sides.
const roster=Object.keys(HEROES);
const alternate=['turtle','sniper','vesper','danny','lina','axe'];
export function computer(key) {
  return {key,bot:true,ready:true,away:false};
}
export function player(key,ready=false) {
  return {key,bot:false,ready,away:false};
}
export function lineup(key) {
  const slots=[player(key,true),computer('turtle'),computer('danny'),computer('vesper')];
  fill(slots);
  return slots;
}
export function fill(slots) {
  const used=new Set(slots.filter(p=>!p.bot).map(p=>p.key));
  for(const p of slots) if(p.bot) {
    if(used.has(p.key)) p.key=alternate.find(k=>!used.has(k));
    used.add(p.key);
  }
}
export function choose(slots,seat,key) {
  if(!validSeat(seat) || !heroKey(key) || slots[seat].bot || slots[seat].away) return false;
  const friend=slots[seat^1];
  if(!friend.bot && friend.key===key) return false;
  slots[seat].key=key;
  if(seat) slots[seat].ready=false;
  fill(slots);
  return true;
}
export function admit(slots,key) {
  const seat=slots.findIndex(p=>p.bot);
  if (seat===-1) return -1;
  slots[seat]=player(slots[seat].key);
  if(heroKey(key)) choose(slots,seat,key);
  return seat;
}
export function swap(slots,seat,target) {
  if(!seat || !validSeat(seat) || !validSeat(target) || slots[seat].bot || !slots[target].bot) return false;
  [slots[seat],slots[target]]=[slots[target],slots[seat]];
  const friend=slots[target^1];
  if(!friend.bot && slots[target].key===friend.key) slots[target].key=roster.find(k=>!slots.some(p=>p.key===k));
  slots[target].ready=false;
  fill(slots);
  return true;
}
export const canStart=slots=>slots.every(p=>p.bot || p.ready && !p.away);
export function readSeats(slots) {
  if(!Array.isArray(slots) || slots.length!==4 || slots[0]?.bot!==false ||
    !slots.every(s=>heroKey(s?.key) && ['ready','bot','away'].every(k=>typeof s[k]==='boolean'))) return null;
  return slots.map(({key,ready,bot,away})=>({key,ready,bot,away}));
}
