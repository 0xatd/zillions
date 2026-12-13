// Scouting and diplomacy use the same immutable eight-tile site circles as
// the map markers. Only the simulation clock accrues progress (never UI time).
export const CASTLE_OCCUPATION_SECONDS=15;
export const CASTLE_OCCUPATION_RADIUS=8;
export const OCCUPATION_AWARD=Symbol('verified continuous occupation');
const OCCUPATION_RADIUS_SQ=CASTLE_OCCUPATION_RADIUS*CASTLE_OCCUPATION_RADIUS;
const near=(u,site)=>!!u&&!u.dead&&(u.x-site.x)**2+(u.z-site.z)**2<OCCUPATION_RADIUS_SQ;
function nearbySite(g,h){
 let best=-1,d=OCCUPATION_RADIUS_SQ;if(!h||h.dead)return -1;
 for(const [s,point] of g.map.sites.entries()){
   const n=(h.x-point.x)**2+(h.z-point.z)**2;if(n<d){best=s;d=n;}
 }
 return best;
}
function owner(g,s){
 const home=g.commanderBases.findIndex((b,p)=>b.site===s && g.buildings.some(x=>x.alive&&x.kind==='hq'&&x.ownerSeat===p));
 if(home>=0)return home;
 const e=g.expansionAt(s);return e?.state==='held'?e.ownerSeat:null;
}
export function sameNeutralRuin(g,h,other){
 if(!g.castleCapture||!h?.hero||!other?.hero)return false;
 const site=nearbySite(g,h);
 return site>=0 && site===nearbySite(g,other) && owner(g,site)==null;
}
function contested(g,p,s){
 const site=g.map.sites[s],hero=g.heroes[p];
 return g.zombies.some(z=>near(z,site)) || (!!g.castleRelations &&
   g.units.some(u=>near(u,site)&&!g.alliedUnits(hero,u)));
}
function status(g,p,s,record){
 const ownerSeat=owner(g,s),seconds=CASTLE_OCCUPATION_SECONDS,progress=record?.progress||0,claimant=record?.claimant??null;
 if(ownerSeat!=null){
  const enemy=!!g.castleRelations && !g.alliedUnits(g.heroes[p],g.heroes[ownerSeat]);
  return {site:s,state:enemy?'enemy':'held',progress:0,seconds,contested:false,claimant:null,ownerSeat};
 }
 const quote=g.hqFor(p)?g.expansionQuote(p,s):null;
 const blocked=quote?.blockedReason&&quote.blockedReason!=='Contested — clear nearby enemies';
 const occupied=contested(g,claimant??p,s);
 return {site:s,state:blocked?'blocked':occupied?'contested':'capturing',progress,seconds,contested:occupied,claimant,ownerSeat:null,reason:blocked?quote.blockedReason:null};
}
export function captureStatus(g,p){
 if(!g.castleCapture || g.over)return null;
 const s=nearbySite(g,g.heroes[p]);return s<0?null:status(g,p,s,g.castleCapture[s]);
}
export function tickOccupation(g,dt){
 if(!g.castleCapture || g.over || !(dt>0))return;
 const at=g.heroes.map(h=>nearbySite(g,h));
 // If a commander leaves, dies, or loses the site, partial progress vanishes.
 for(const [key,rec] of Object.entries(g.castleCapture)){
  const s=Number(key);if(at[rec.claimant]!==s||owner(g,s)!=null)delete g.castleCapture[s];
 }
 for(const s of new Set(at)){
  if(s<0||owner(g,s)!=null)continue;
  const p=g.castleCapture[s]?.claimant??at.indexOf(s);
  const read=status(g,p,s,g.castleCapture[s]);if(read.state!=='capturing')continue;
  const rec=g.castleCapture[s]??={claimant:p,progress:0};rec.progress+=dt;
  if(rec.progress+1e-8<CASTLE_OCCUPATION_SECONDS)continue;
  if(g.hqFor(p))g._occupyExpansion(p,s,OCCUPATION_AWARD);
  else g.foundCity(s,p,OCCUPATION_AWARD);
  delete g.castleCapture[s];
 }
}
