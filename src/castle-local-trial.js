// Zillions-authored live enemy positions for an explicitly enabled local
// co-op playtest. These are NOT recovered source-engine spawn coordinates.
// The noncombat reference survey never calls this function.
export function castleTrialNests(map){
 const H=map.size-4,W=H*190/238,L=(map.size-W)/2,blocked=new Set(),result=[];
 for(const [u,v] of [[.553,.301],[.658,.433]]){
  const cx=L+u*W,cz=2+v*H,spots=[];
  for(let z=Math.floor(cz)-7;z<=cz+7;z++)for(let x=Math.floor(cx)-7;x<=cx+7;x++){
   if(!map.inBounds(x,z)||!map.isBuildable(x,z)||blocked.has(z*map.size+x))continue;
   const openness=[[1,0],[-1,0],[0,1],[0,-1]].reduce((n,[dx,dz])=>n+Number(map.isWalkable(x+dx,z+dz)),0);
   if(openness<3)continue;
   spots.push({x,z,score:(x+.5-cx)**2+(z+.5-cz)**2+(4-openness)*3});
  }
  spots.sort((a,b)=>a.score-b.score||a.z-b.z||a.x-b.x);
  if(!spots.length)throw Error('Castle trial map lacks a legal hive approach');
  const {x,z}=spots[0];blocked.add(z*map.size+x);result.push([x,z]);
 }
 return result;
}
