import {SIEGE} from './config.js';
// A charter competes directly with the 56-gold Stone Keep upgrade. Instead of
// 2300 extra home HP, it buys vulnerable local income and a delayed muster.
const EXPANSION_RADIUS = 8;
export const expansionRadius = game => game.soloCastleExpansion ? 7 : EXPANSION_RADIUS;
export const CHARTER={goldCost:56,income:12,musterEvery:30,activationSeconds:20,count:1,hp:900};
export function expansionAt(g,s){return g.castleExpansions?.find(e=>e.site===s)??null;}
export function expansionQuote(g,p,s){
 const site=g.map.sites[s],h=g.heroes[p];
 if (!Number.isInteger(s) || !site || (!g.commanderBases && !(g.soloCastleExpansion && p === 0))
   || g.over || !g.hqFor(p)?.alive || !h || h.dead
   || (g.commanderBases ? g.commanderBases.some(base => base.site === s) : g.site === s)
   || Math.hypot(h.x - site.x, h.z - site.z) >= expansionRadius(g)) return null;
 const e = expansionAt(g, s);
 const remaining = g.map.sites.length - (g.commanderBases?.filter(b => b.site >= 0).length ?? 1)
   - g.castleExpansions.filter(post => post.state === 'held').length;
 let blockedReason=null;
 if(e?.state==='held')blockedReason=e.ownerSeat===p?'Your outpost':!g.castleRelations||g.castleRelations.sides[e.ownerSeat]===g.castleRelations.sides[p]?'Allied outpost':'Enemy outpost — defeat its defenses';
 else if(g.commanderBases && remaining<=g.commanderBases.filter((b,i)=>b.site<0&&!g.hqFor(i)&&!g.heroes[i]?.fallen).length)blockedReason='Reserved for commanders still scouting';
 else if(g.zombies.some(u=>!u.dead&&Math.hypot(u.x-site.x,u.z-site.z)<8)||
   (g.castleRelations&&g.units.some(u=>!u.dead&&!g.alliedUnits(h,u)&&Math.hypot(u.x-site.x,u.z-site.z)<8)))blockedReason='Contested — clear nearby enemies';
 const {musterEvery,activationSeconds}=CHARTER,goldCost=g.castleCapture?0:CHARTER.goldCost;
 return {goldCost,musterEvery,activationSeconds,incomePerMin:CHARTER.income*g.economy.income*(1+g.relicMods.income)*60/SIEGE.incomePeriod,affordable:g.goldFor(p)>=goldCost,blockedReason};
}
export function claimExpansion(g,p,s){
 const quote=expansionQuote(g,p,s);if(!quote||quote.blockedReason||!quote.affordable)return false;
 const plots=g._sitePlots(s,p,true),hall=plots.find(q=>q.expansionHall);if(!hall || (g.soloCastleExpansion && Array.from({ length: hall.size ** 2 }, (_, i) =>
   g.occ[(hall.z + Math.floor(i / hall.size)) * g.map.size + hall.x + i % hall.size]).some(Boolean))) return false;
 const existing=expansionAt(g,s),e=existing||{site:s};if(!existing)g.castleExpansions.push(e);
 Object.assign(e,{state:'held',ownerSeat:p,lastOwner:existing?.lastOwner??null,activeAt:g.time+CHARTER.activationSeconds});
 g._creditSeat(p,-quote.goldCost);g.stats.spent+=quote.goldCost;g.plots.push(...plots);
 hall.tier=1;hall.musterT=CHARTER.musterEvery;g._addBuilding(hall,hall.x,hall.z,g.tierDef(hall,1),false);
 g.emit({type:'expansionClaimed',site:s,player:p,expansionSite:s,ownerSeat:p});g.flowDirty=true;return true;
}
export function loseExpansion(g,s){
 const e=expansionAt(g,s);if(e?.state!=='held')return;
 const p=e.ownerSeat;Object.assign(e,{ownerSeat:null,lastOwner:p,state:'ruined',activeAt:null});
 for(const b of [...g.buildings])if(b.expansionSite===s)g._destroyBuilding(b,false);
 g.plots=g.plots.filter(q=>q.expansionSite!==s);
 g.emit({type:'expansionLost',site:s,player:p,expansionSite:s,ownerSeat:p});g.flowDirty=true;
}
