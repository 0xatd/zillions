// Each authored slot has one inner boarding tile. The curtain remains solid
// to ground pathfinding; occupying a deck never opens a hole for the horde.
export const DECK_HEIGHT=3.62;
// T3 canopy reaches 3.58 above the gate's tile, which can be higher
// than either curtain tile on a graded slope. Feet must clear both roofs.
export function deckHeight(map,p,x,z){
 const [gx,gz]=p.wardGate||p.gate||[x,z];return DECK_HEIGHT+Math.max(0,map.groundY(gx+.5,gz+.5)-map.groundY(x+.5,z+.5));
}
export function wallHeight(u){return (u.deck?.climb||0)*(u.deck?.height||DECK_HEIGHT);}
export function appendMillGates(plots,individual=false){
 function ward(name,tiles,gate,arch,slots){
 const [x,z]=gate;plots.push({id:1+Math.max(...plots.map(p=>p.id)),kind:'wall',role:'rampart',name,x,z,size:1,cx:x+.5,cz:z+.5,anchor:gate,tiles,gate,arch,wallWalk:slots,tier:0,paid:0,branch:null});}
 ward('Haul Road Tollgate',[146,147,148,149].map(z=>[122,z]),[122,147],[[122,147],[122,148]],[[122,146,0,1],[122,149,1,0]]);
 ward('Sled Notch Gate',[132,133,134].map(x=>[x,161]),[133,161],[[133,161]],[[132,161,0,-1],[134,161,-1,0]]);
 if(individual){
  splitWardSections(plots,2);
 }
 return plots;
}
export function station(g,u,forward=null){
 if(!g.hq||u.hero||u.def.range<4||(g.stanceFor?.(u.ownerSeat)??g.stance)!=='defend'||u.deck)return;
 const slots=[];for(const p of g.plots)for(const [x,z,dx,dz]of p.wallWalk||[]){
 if(g.commanderBases&&p.ownerSeat!==u.ownerSeat)continue;
 if(p.role==='outer'||p.expansionSite!==forward?.expansionSite||(forward&&forward.expansionSite==null))continue;
 const id=g.occ[g.map.idx(x,z)],ax=x+.5+dx,az=z+.5+dz;
 if(!id||!g._safeTile(ax,az)||g.units.some(o=>!o.dead&&o.deck?.id===id))continue;
 slots.push({x,z,dx,dz,id,height:deckHeight(g.map,p,x,z),climb:0,dist:Math.hypot(ax-u.x,az-u.z)});
 }
 slots.sort((a,b)=>a.dist-b.dist||a.id-b.id);
 for(const d of slots){if(g._fieldReach(u,d.x+.5+d.dx,d.z+.5+d.dz)<0)continue;delete d.dist;u.deck=d;return;}
}
export function tickDeck(g,u,dt){
 const d=u.deck;if(!d)return false;
 const ax=d.x+.5+d.dx,az=d.z+.5+d.dz,live=g.occ[g.map.idx(d.x,d.z)]===d.id;
 if(!live||!g._safeTile(ax,az)){
 if(d.climb){[u.x,u.z]=g._reseat(ax,az)||[ax,az];}delete u.deck;return false;
 }
 // An explicit move or attack order outranks Defend. Climb down, then
 // let the hold point run; staying aboard ignored the order forever.
 const want=!u.holdOrder && (g.stanceFor?.(u.ownerSeat)??g.stance)==='defend';
 if(!d.climb&&!want){delete u.deck;return false;}
 if(!d.climb){
 const dx=ax-u.x,dz=az-u.z,n=Math.hypot(dx,dz);
 if(n>.16){u.moving=g._moveActor(u,dx/n,dz/n,u.def.speed*.85,Math.min(dt,n/(u.def.speed*.85)),ax,az);u.facing=Math.atan2(dx,dz);return true;}
 }
 d.climb=Math.min(1,Math.max(0,d.climb+(want?1:-1)*dt/.9));
 u.x=ax-d.dx*d.climb;u.z=az-d.dz*d.climb;u.moving=d.climb>0&&d.climb<1;
 if(!d.climb)delete u.deck;return true;
}

export function splitWardSections(plots,count){
  const wards=plots.splice(-count);
  let id=Math.max(...plots.map(p=>p.id))+1;
  for(const p of wards){
   const groups=[p.arch,...p.wallWalk.map(([x,z])=>[[x,z]])];
   for(const [i,tiles] of groups.entries()){
    const [x,z]=tiles[0];plots.push({...p,id:id++,tiles,x,z,cx:x+.5,cz:z+.5,anchor:[x,z],wardGate:p.gate,wardTiles:p.tiles,gate:i?null:p.gate,arch:i?[]:p.arch,wallWalk:i?[p.wallWalk[i-1]]:[],ruinSection:true,name:p.name+(i?' · '+(groups.length===3?(i===1?'left':'right'):'section '+i)+' curtain':'')});
   }
  }
 return plots;
}
