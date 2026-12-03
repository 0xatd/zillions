import {gameKit,doorTier} from './wall-kit.js';
// Gates with doors: Iron Rain gates (shared, or commander-owned and closing
// against every seat including the owner's), and every gate on a level on a
// wall kit with doors (wall-kit.js).
export function ownedGate(g,plot){
  if(!(plot?.kind==='wall' && plot.gate))return false;
  if(gameKit(g)?.doors && !g.commanderBases)return true;
  return !!(g.level?.castleFlagship && (!g.commanderBases || Number.isInteger(plot.ownerSeat)));
}
export function setCastleGate(g,seat,id,open){
  if(g.over || !Number.isInteger(seat) || !Number.isSafeInteger(id) || typeof open!=='boolean')return false;
  const plot=g.plots.find(p=>p.id===id);
  const shared = !!gameKit(g)?.doors && !g.commanderBases; // a door-kit level: one hold, every seat may work its doors
  const owner = g.commanderBases ? plot?.ownerSeat : 0;
  if(!ownedGate(g,plot)||(!shared&&owner!==seat)||!(shared?g.hq?.alive:g.hqFor(seat)))return false;
  const arch=g.buildings.filter(b=>b.alive&&b.plotId===id&&b.gate);
  if(!arch.length)return false;
  if(plot.gateOpen===open)return true; // explicit desired state; retries cannot invert it
  if(!open){
    const crews = g.commanderBases ? g.commanderBases.map(base => base.crew).filter(Boolean) : [];
    const crossing = g.commanderBases ? [...g.units, ...g.zombies, ...crews]
      : shared ? [...g.units, ...g.zombies, g.builders].filter(Boolean) : g.zombies;
    if(arch.some(b=>crossing.some(u=>!u.dead && u.hp>0 && !u.recover && u.x>=b.x-.2 && u.x<b.x+1.2 && u.z>=b.z-.2 && u.z<b.z+1.2))){
      g.emit({type:'gateState',player:seat,blocked:true});return false;
    }
  }
  plot.gateOpen=open;
  for(const b of arch)g.occ[b.z*g.map.size+b.x]=open?0:b.id;
  g._occStamp=(g._occStamp||0)+1;g.flowDirty=true;
  g.emit({type:'gateState',player:seat,open,id});return true;
}

// Reinforce a kit blast door to its next tier: more HP on every arch tile.
// Costs gold from the seat's purse (the shared purse off commander maps).
export function reinforceDoor(g,seat,id){
  const kit=gameKit(g);if(g.over||!kit?.doors||!Number.isSafeInteger(id))return false;
  const plot=g.plots.find(p=>p.id===id);
  if(!ownedGate(g,plot)||(g.commanderBases&&plot.ownerSeat!==seat))return false;
  const next=kit.doors.tiers[(plot.doorTier|0)+1];if(!next)return false;
  const arch=g.buildings.filter(b=>b.alive&&b.plotId===id&&b.gate);if(!arch.length)return false;
  if(g.goldFor(seat)<next.cost)return false;
  const before=doorTier(kit,plot).hpMult;
  g._creditSeat(seat,-next.cost);g.stats.spent=(g.stats.spent||0)+next.cost;
  plot.doorTier=(plot.doorTier|0)+1;
  for(const b of arch){const f=next.hpMult/before;b.maxHp=Math.round(b.maxHp*f);b.hp=Math.min(b.maxHp,Math.round(b.hp*f));}
  g.emit({type:'doorReinforced',player:seat,id,tier:plot.doorTier,x:plot.cx,z:plot.cz});return true;
}
