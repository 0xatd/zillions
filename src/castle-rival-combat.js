// Deliberate raids are siege orders against a rival's Keep, not damage
// packets. Neither a peer's cursor nor the renderer chooses range or damage.
import {loseExpansion} from './castle-expansions.js';
import {sameNeutralRuin} from './castle-occupation.js';
import {canShootEnemy} from './combined-arms.js';
import {castleCanAttackSeat,eliminateCastleSeat,castleSideResult} from './castle-relations.js';
import {HERO_VISION_RADIUS,TROOP_VISION_RADIUS} from './fog-of-war.js';
export const unitSeat=(g,u)=>u?.ownerSeat ?? (u?.hero?g.heroes.indexOf(u):-1);
export function seatAllied(g,a,b){return !g.castleRelations || (g.castleRelations.sides[a]!=null && g.castleRelations.sides[a]===g.castleRelations.sides[b]);}
export function scoutsSeeBuilding(g, p, building) {
  return g.units.some(u => !u.dead && seatAllied(g, p, unitSeat(g, u)) &&
    Math.hypot(u.x - building.cx, u.z - building.cz) < (u.hero ? HERO_VISION_RADIUS : TROOP_VISION_RADIUS));
}
export function raidTarget(g,p,to,visible=false,site=null){
 if(!castleCanAttackSeat(g.castleRelations,p,to)||!g.hqFor(p))return null;
 let b;
 if(site!=null){
   if(!Number.isInteger(site)||g.expansionAt(site)?.ownerSeat!==to)return null;
   // The approach meets the outer defenses first. Stable ID breaks distance ties.
   const h=g.heroes[p],sector=g.buildings.filter(x=>x.alive&&x.expansionSite===site&&x.ownerSeat===to);
   b=sector.filter(x=>x.def.dmg&&!x.expansionHall).sort((a,b)=>Math.hypot(a.cx-h.x,a.cz-h.z)-Math.hypot(b.cx-h.x,b.cz-h.z)||a.id-b.id)[0]||sector.find(x=>x.expansionHall);
 }else b=g.level?.conquest ? g.hqFor(to) : g.buildings.find(k=>k.alive&&k.kind==='hq'&&k.ownerSeat===to);
 if(!b)return null;
 // A shutter on this actual approach intercepts the raid. A commander
 // flanking from another direction need not clear unrelated doors.
 const h=g.heroes[p],dx=b.cx-h.x,dz=b.cz-h.z,len2=dx*dx+dz*dz;
 if(len2){
   let near=Infinity,door=null;
   for(const w of g.buildings){
     if(!w.alive||!w.gate||w.ownerSeat!==b.ownerSeat||g.occ[w.z*g.map.size+w.x]!==w.id)continue;
     const t=((w.cx-h.x)*dx+(w.cz-h.z)*dz)/len2;
     if(t<0||t>=1||t>=near||Math.hypot(w.cx-h.x-t*dx,w.cz-h.z-t*dz)>1.25)continue;
     near=t;door=w;
   }
   b=door||b;
 }
 // The locations of the two fixed Keeps in Conquest are public.
 if(visible && !g.level?.conquest && !scoutsSeeBuilding(g,p,b))return null;
 return b;
}
// Before founding, a scout can settle a standoff with another scout in
// the same circle. Leaving it breaks pursuit and invalidates flying shots.
export function rivalCanEngage(g,from,shooter,target){
 if(g.conquest && target?.weaveT>0)return false;
 const to=unitSeat(g,target);
 if(!castleCanAttackSeat(g.castleRelations,from,to))return false;
 if(g.hqFor(from))return !!g.hqFor(to);
 return !g.hqFor(to) && sameNeutralRuin(g,shooter,target);
}
export function rivalContact(g,from,x,z,range,shooter=null){
 if(!g.castleRelations)return null;let best=null,d2=range*range;
 for(const u of g.units){
  const d=(u.x-x)**2+(u.z-z)**2;
  if(u.dead||u.hp<=0||d>d2||(best&&d===d2)||(shooter&&!canShootEnemy(shooter,u)))continue;
  if(!rivalCanEngage(g,from,shooter,u))continue;
  d2=d;best=u;
 }
 return best;
}
export function strikeRival(g,from,enemy,dmg,hits=null){
 if(hits){
   hits.push(()=>{if(enemy.hp>0)strikeRival(g,from,enemy,dmg);});
   return;
 }
 const hero=from.hero,building=from.plotId!=null;
 const x=building?from.cx:from.x,z=building?from.cz:from.z;
 if(enemy.plotId!=null)g._damageBuilding(enemy,dmg,from);else g._damageUnit(enemy,dmg,null,from);
 g.emit({type:'shot',kind:building?'tower':hero?'hero':from.key,fromId:from.id,
   fx:x,fz:z,tx:enemy.cx??enemy.x,tz:enemy.cz??enemy.z,fy:building?2:.9,
   ...(building?{buildingId:from.id}:{}),...(hero?{heroKey:from.key}:{})});
}
export function finishCastleSides(g){
 const s=g.castleRelations;if(!s)return;
 for(const p of g._fallenKeeps||[]){
  if(!eliminateCastleSeat(s,p))continue;
  for(const e of g.castleExpansions||[])if(e.ownerSeat===p)loseExpansion(g,e.site);
  for(const b of [...g.buildings])if(b.ownerSeat===p)g._destroyBuilding(b,false);
  const h=g.heroes[p];h.fallen=true;h.dead=true;h.hp=0;
  for(const u of g.units)if(unitSeat(g,u)===p){u.dead=true;u.hp=0;}
  g.msg(h.def.name+"'s Keep fell. That commander is out.",'warn');
 }
 g._fallenKeeps=null;
 const result=castleSideResult(s);
 // Shared replays use seat zero. Each live commander sees their own side.
 if(result)g._gameOver(g.conquest ? result.winners.includes(0) : !result.draw);
}
