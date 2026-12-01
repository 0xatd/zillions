// Only independently owned Iron Rain gates have doors. Shared co-op keeps
// retain the old friendly-passable arch and all other maps are untouched.
export function ownedGate(g,plot){
  return !!(g.level?.castleFlagship && g.commanderBases && plot?.kind==='wall' && plot.gate && Number.isInteger(plot.ownerSeat));
}
export function setCastleGate(g,seat,id,open){
  if(g.over || !Number.isInteger(seat) || !Number.isSafeInteger(id) || typeof open!=='boolean')return false;
  const plot=g.plots.find(p=>p.id===id);
  if(!ownedGate(g,plot)||plot.ownerSeat!==seat||!g.hqFor(seat))return false;
  const arch=g.buildings.filter(b=>b.alive&&b.plotId===id&&b.gate);
  if(!arch.length)return false;
  if(plot.gateOpen===open)return true; // explicit desired state; retries cannot invert it
  if(!open){
    const crossing=[...g.units,...g.zombies,...g.commanderBases.map(b=>b.crew).filter(Boolean)];
    if(arch.some(b=>crossing.some(u=>!u.dead && u.hp>0 && !u.recover && u.x>=b.x-.2 && u.x<b.x+1.2 && u.z>=b.z-.2 && u.z<b.z+1.2))){
      g.emit({type:'gateState',player:seat,blocked:true});return false;
    }
  }
  plot.gateOpen=open;
  for(const b of arch)g.occ[b.z*g.map.size+b.x]=open?0:b.id;
  g._occStamp=(g._occStamp||0)+1;g.flowDirty=true;
  g.emit({type:'gateState',player:seat,open});return true;
}
