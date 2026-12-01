// Comparative local terrain fixture. No live/wave behavior is changed: test
// walkers are inserted at the measured approaches, not claimed WC3 spawns.
import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';
import {CUSTOM_LEVELS} from '../src/config.js';
import {Game} from '../src/game.js';
import {TerrainField} from '../src/terrain.js';
import {castleSiteStrategy,castleChoiceCue} from '../src/castle-site-strategy.js';
const dirs=[[1,0],[0,1],[-1,0],[0,-1]];
function component(g){
 const m=g.map,N=m.size,h=g.heroes[0],q=[[Math.floor(h.x),Math.floor(h.z)]],r=new Map([[q[0][1]*N+q[0][0],0]]);
 for(let i=0;i<q.length;i++){
  const [x,z]=q[i],d=r.get(z*N+x);if(d>=140)continue;
  for(const[dx,dz]of dirs){const X=x+dx,Z=z+dz,k=Z*N+X;if(!m.inBounds(X,Z)||r.has(k)||g.occ[k]||!m.isWalkable(X,Z))continue;r.set(k,d+1);q.push([X,Z]);}
 }
 return r;
}
function trip(field,p,N){
 let result=Infinity;for(let i=0;i<p.size;i++)for(const[x,z]of [[p.x-1,p.z+i],[p.x+p.size,p.z+i],[p.x+i,p.z-1],[p.x+i,p.z+p.size]])result=Math.min(result,field.get(z*N+x)??Infinity);return result;
}
export function compareCastleOpenings(){
 const level=CUSTOM_LEVELS.find(l=>l.reconstruction),m=new TerrainField(level.seed,level.theme,{size:level.size,nests:level.nests});
 const rows=[];
 for(const [i,site]of m.sites.entries()){
  const g=new Game(m,'normal','scott',null,level.id,'campaign'),profile=castleSiteStrategy(m,site),cue=castleChoiceCue(m,site);
  g.foundCity(i);const price=g.gold;
  for(const p of g.plots)if(p.kind!=='hq')g._construct(p,true);
  const field=component(g),camps=g.plots.filter(p=>p.kind.startsWith('camp_')),mills=g.plots.filter(p=>p.kind==='mill');
  for(const camp of camps)assert.ok(Number.isFinite(trip(field,camp,m.size)),site.referenceId+' unreachable camp');
  const points=[profile.primary,...(profile.secondary?[profile.secondary]:[])];
  const probes=points.map(t=>{
   // Use nearest open cell on the tested frontage AFTER all plots occupy
   // real space. Each firing trial starts all watchtowers with identical CDs.
   const q=[];for(let dz=-3;dz<=3;dz++)for(let dx=-3;dx<=3;dx++){const x=t.x+dx,z=t.z+dz;if(field.has(z*m.size+x))q.push({x,z,r:dx*dx+dz*dz});}
   q.sort((a,b)=>a.r-b.r||a.z-b.z||a.x-b.x);if(!q.length)return {direction:t.direction,apronTravel:null,towerShots:0};
   const p=q[0],target=g._spawnZombie('walker',p.x+.5,p.z+.5,true,true);
   target.hp=target.maxHp=10000;g.events=[];for(const b of g.buildings)b.cooldown=0;
   g._updateTowers(1/30);const fired=new Set(g.events.filter(e=>e.type==='shot').map(e=>e.buildingId));
   const towerShots=g.buildings.filter(b=>b.kind==='tower'&&fired.has(b.id)).length;
   g.zombies=[];
   let heroSeconds;
   if(['P01','P06','P09','played-south-central'].includes(site.referenceId)){
    const h=g.heroes[0],ox=h.x,oz=h.z;
    let ticks=0;
    for(;ticks<2400;ticks++){
     const dx=p.x+.5-h.x,dz=p.z+.5-h.z,d=Math.hypot(dx,dz);
     if(d<.55)break;
     g._moveActor(h,dx/d,dz/d,5,1/30,p.x+.5,p.z+.5);
    }
    heroSeconds=ticks<2400?Math.round(ticks/3)/10:null;h.x=ox;h.z=oz;h._path=null;
   }
   return {direction:t.direction,apronTravel:field.get(p.z*m.size+p.x),towerShots,heroSeconds,sample:[p.x,p.z]};
  });
  rows.push({id:site.referenceId,tactic:profile.type,room:profile.room,outerWidths:profile.outer.map(e=>e.width),
    plotCount:g.plots.length,camps:camps.map(p=>trip(field,p,m.size)),mills:mills.map(p=>trip(field,p,m.size)),probes,startingGold:price,cue:cue.text});
 }
 return rows;
}
if(import.meta.url===pathToFileURL(process.argv[1]||'').href)console.log(JSON.stringify(compareCastleOpenings(),null,2));
