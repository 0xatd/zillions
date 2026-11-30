// A claimed keep owns repair actions, not an entire valley's visible history.
// Radius is a coarse cost guard for these hand-authored, <50-unit sites;
// each prop still uses its original per-piece sight predicate.
const indexes=new WeakMap();
const empty=Object.freeze([]);
export function landmarkInSight(map,id,sources){
 if(!map?.sites)return false;
 let byId=indexes.get(map.sites);
 if(!byId){byId=new Map(map.sites.map(s=>[s.referenceId,s]));indexes.set(map.sites,byId);}
 const center=byId.get(id);
 return !!center&&sources.some(s=>Math.hypot(s.x-center.x,s.z-center.z)<50+s.radius);
}
export function landmarkOwned(game,map,id){
 return game.phase!=='found'&&map?.sites?.[game.site]?.referenceId===id;
}
export function landmarkPlots(game,map,id){
 return landmarkOwned(game,map,id)?game.plots:empty;
}
