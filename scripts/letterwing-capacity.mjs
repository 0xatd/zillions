import {enableLocalCastleTrial,CASTLE_FLAGSHIP_ID,levelById} from '../src/config.js';import {TerrainField} from '../src/terrain.js';import {Game} from '../src/game.js';
enableLocalCastleTrial();const l=levelById(CASTLE_FLAGSHIP_ID),m=new TerrainField(l.seed,l.theme,{size:l.size,nests:l.nests}),g=new Game(m,'normal','alexander',null,l.id,'campaign'),i=m.sites.findIndex(s=>s.referenceId==='P26');g.foundCity(i);
import {WING_ROUTES} from '../src/castle-letterwing.js';
const FACE_ROUTES={...WING_ROUTES,strip:[[287,178],[291,181],[295,183],[302,186],[308,189]],launch:[[299,173],[299,176],[299,178]],mine:[[300,189],[300,191],[294,192],[289,192]]};
const at=([x,z])=>Number(m.groundY(x,z).toFixed(2));const start=[m.sites[i].x+2,m.sites[i].z-2],q=[start],dist=new Map([[String(start),0]]);
for(let i=0;i<q.length;i++){const [x,z]=q[i];for(const [dx,dz]of [[1,0],[-1,0],[0,1],[0,-1]]){const a=[x+dx,z+dz],k=String(a);if(Math.abs(a[0]-start[0])>30||Math.abs(a[1]-start[1])>27||dist.has(k)||!m.isWalkable(...a)||g.occ[m.idx(...a)])continue;q.push(a);dist.set(k,dist.get(String([x,z]))+1);}}
console.log(JSON.stringify({fromYard:start,roadHeights:Object.fromEntries(Object.entries(FACE_ROUTES).map(([k,path])=>[k,path.map(at)])),grade:{keep:m.groundY(296,182),timber:m.groundY(288,197),mine:m.groundY(288,192),wreck:m.groundY(288.9,175.4)},plots:g.plots.filter(p=>!p.ruinSection).map(p=>{
 const access=[];for(let n=0;n<p.size;n++)access.push([p.x-1,p.z+n],[p.x+p.size,p.z+n],[p.x+n,p.z-1],[p.x+n,p.z+p.size]);
 const apron=access.filter(a=>dist.has(String(a))).sort((a,b)=>dist.get(String(a))-dist.get(String(b)))[0],d=g.tierDef(p,1);
 return {type:p.kind,at:[p.cx,p.cz],plotSize:p.size,walkToApron:apron?dist.get(String(apron)):null,cost:d?.cost||0,income:d?.income||0};})},null,2));
