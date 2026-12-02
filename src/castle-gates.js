// Gates with doors: Iron Rain gates (shared, or commander-owned and closing
// against every seat including the owner's), and every gate on a level that
// asks for doors (`gateDoors`, the bulkhead walls).
export function ownedGate(g,plot){
  if(!(plot?.kind==='wall' && plot.gate))return false;
  if(g.level?.gateDoors && !g.commanderBases)return true;
  return !!(g.level?.castleFlagship && (!g.commanderBases || Number.isInteger(plot.ownerSeat)));
}
export function setCastleGate(g,seat,id,open){
  if(g.over || !Number.isInteger(seat) || !Number.isSafeInteger(id) || typeof open!=='boolean')return false;
  const plot=g.plots.find(p=>p.id===id);
  const shared = !!g.level?.gateDoors && !g.commanderBases; // a gateDoors level: one hold, every seat may work its doors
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
  g.emit({type:'gateState',player:seat,open});return true;
}
