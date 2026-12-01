import assert from 'node:assert/strict';
import {CUSTOM_LEVELS,SIEGE} from '../src/config.js';import {Game} from '../src/game.js';import {TerrainField} from '../src/terrain.js';
const l=CUSTOM_LEVELS.find(r=>r.reconstruction),m=new TerrainField(l.seed,l.theme,{size:l.size,nests:l.nests}),g=new Game(m,'normal','scott',null,l.id,'campaign'),i=m.sites.findIndex(s=>s.referenceId==='P09'),s=m.sites[i];
g.foundCity(i);const closed={};for(const p of g.plots)if(!p.tier){assert.ok(g._construct(p,true));assert.ok(p.tier===1);}
const classify=(x,z)=>x<s.x-14?'west approach':z>=s.z+8?'south approach':'inner terrace';
function bfs(a){const f=new Map,q=[a];f.set(a.join(),0);
 for(let i=0;i<q.length;i++){const[x,z]=q[i],d=f.get(q[i].join());for(const [u,v]of [[0,1],[1,0],[0,-1],[-1,0]]){const X=x+u,Z=z+v;if(Math.abs(X-s.x)>30||Math.abs(Z-s.z)>30||f.has([X,Z].join())||g.occ[m.idx(X,Z)]||!m.isWalkable(X,Z))continue;f.set([X,Z].join(),d+1);q.push([X,Z]);}}
 return f;}
const paths=bfs([s.x,s.z+3]);
const rows=g.plots.map(p=>{let nearest=null,d=Infinity;for(let t=0;t<p.size;t++)for(const a of [[p.x+t,p.z-1],[p.x+t,p.z+p.size],[p.x-1,p.z+t],[p.x+p.size,p.z+t]]){const n=paths.get(a.join());if(n!==undefined&&n<d){d=n;nearest=a;}}
 assert.ok(nearest,p.kind+' blocked');let def=g.tierDef(p,1);return {kind:p.kind,id:p.id,zone:classify(p.cx,p.cz),trip:d,apron:nearest,cost:def.cost,income:def.income||0,h:Math.round(m.groundY(p.cx,p.cz)*100)/100};});
g._updateFlow(0);const marches=[[116,143],[133,171]].map(at=>{let [x,z]=at;let path=[];for(let i=0;i<100;i++){path.push([x,z]);const d=g.flow.dirAt(x,z);if(!d)break;x+=Math.round(d[0]);z+=Math.round(d[1]);}return path;});const meet=marches[0].find(p=>marches[1].some(q=>q.join()===p.join()));
// Trace two shortest passable troop routes to the apron using the occupied
// grid, not the enemy flow (it can legitimately terminate at a building).
const directions=[[1,0],[0,1],[-1,0],[0,-1]];
const pathsToApron=[[116,143],[133,171]].map(start=>{const list=[start];let cur=start;
 while(paths.get(cur.join())>0){const n=directions.map(([dx,dz])=>[cur[0]+dx,cur[1]+dz]).find(q=>paths.get(q.join())===paths.get(cur.join())-1);assert.ok(n);list.push(n);cur=n;}
 return list;});
const firstShared=pathsToApron[0].find(p=>pathsToApron[1].some(q=>q.join()===p.join()));
// Use real navigation and movement on the fully occupied layout.
for(const r of rows){let h=g.heroes[0];h.x=s.x+.5;h.z=s.z+3.5;h._path=null;let n=0;for(;n<2400;n++){const dx=r.apron[0]+.5-h.x,dz=r.apron[1]+.5-h.z,d=Math.hypot(dx,dz);if(d<.55)break;g._moveActor(h,dx/d,dz/d,5,1/30,r.apron[0]+.5,r.apron[1]+.5);}r.heroTripAt5=n>=2400?null:Math.round(n/3)/10;}
const camp=rows.find(p=>p.kind==='camp_militia'),unit=g._spawnUnit('soldier',camp.apron[0]+.5,camp.apron[1]+.5,camp.id),reinforcement=[];
for(const r of rows.filter(p=>p.zone!=='inner terrace'&&p.income>0)){
 unit.x=camp.apron[0]+.5;unit.z=camp.apron[1]+.5;unit._path=null;let t=0;
 for(;t<1500;t++){const dx=r.apron[0]+.5-unit.x,dz=r.apron[1]+.5-unit.z,d=Math.hypot(dx,dz);if(d<.55)break;g._moveActor(unit,dx/d,dz/d,unit.def.speed,1/30,r.apron[0]+.5,r.apron[1]+.5,true);}
 reinforcement.push({from:camp.id,to:r.id,zone:r.zone,kind:r.kind,soldierSpeed:unit.def.speed,unopposedSeconds:t<1500?Math.round(t/3)/10:null});
}
console.log(JSON.stringify({reinforcement,note:'Fully built using capacity fixture. Inner = east of west lip x122 and north of south neck z159. Income is gold per '+SIEGE.incomePeriod+' seconds. Trips measured from apron: 4-neighbor route cells, and moving at 5 world units/sec.',rows,enemyFlowsMeetAt:meet,marches,pathsToApron,firstShared,freeArmyThroughBoth:paths.has([116,143].join())&&paths.has([133,171].join()),grade:{west:m.groundY(115,143),south:m.groundY(133,171),keep:m.groundY(s.x,s.z),eastBench:m.groundY(145,149)}},null,2));
