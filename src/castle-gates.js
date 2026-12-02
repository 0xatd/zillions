// Shared Iron Rain gates admit allies while defended. A commander-owned
// gate can close against every seat, including its owner.
export function ownedGate(g,plot){
  return !!(g.level?.castleFlagship && plot?.kind==='wall' && plot.gate
    && (!g.commanderBases || Number.isInteger(plot.ownerSeat)));
}
export function setCastleGate(g,seat,id,open){
  if(g.over || !Number.isInteger(seat) || !Number.isSafeInteger(id) || typeof open!=='boolean')return false;
  const plot=g.plots.find(p=>p.id===id);
  const owner = g.commanderBases ? plot?.ownerSeat : 0;
  if(!ownedGate(g,plot)||owner!==seat||!g.hqFor(seat))return false;
  const arch=g.buildings.filter(b=>b.alive&&b.plotId===id&&b.gate);
  if(!arch.length)return false;
  if(plot.gateOpen===open)return true; // explicit desired state; retries cannot invert it
  if(!open){
    const crews = g.commanderBases ? g.commanderBases.map(base => base.crew).filter(Boolean) : [];
    const crossing = g.commanderBases ? [...g.units, ...g.zombies, ...crews] : g.zombies;
    if(arch.some(b=>crossing.some(u=>!u.dead && u.hp>0 && !u.recover && u.x>=b.x-.2 && u.x<b.x+1.2 && u.z>=b.z-.2 && u.z<b.z+1.2))){
      g.emit({type:'gateState',player:seat,blocked:true});return false;
    }
  }
  plot.gateOpen=open;
  for(const b of arch)g.occ[b.z*g.map.size+b.x]=open?0:b.id;
  g._occStamp=(g._occStamp||0)+1;g.flowDirty=true;
  g.emit({type:'gateState',player:seat,open});return true;
}
