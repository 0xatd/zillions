// Four-neighbour movement, saturated plots, nearest-entrance ranged coverage.
// Test injection only; terrain probes are not enemy spawn triggers.
import {CUSTOM_LEVELS} from '../src/config.js';import {TerrainField} from '../src/terrain.js';import {Game} from '../src/game.js';import {castleSiteStrategy} from '../src/castle-site-strategy.js';let l=CUSTOM_LEVELS.find(l=>l.reconstruction),m=new TerrainField(l.seed,l.theme,{size:l.size,nests:l.nests}),i=m.sites.findIndex(s=>s.referenceId==='P06'),s=m.sites[i],g=new Game(m,'normal','scott',null,l.id,'campaign');g.foundCity(i);let p=castleSiteStrategy(m,s),h=(x,z)=>+m.ledgeH[m.idx(x,z)].toFixed(2);console.log('walkable aprons H',h(s.x,s.z+3),'SE',h(p.secondary.x,p.secondary.z),'SW',h(p.primary.x,p.primary.z));console.log('outer',p.outer.map(({direction,x,z,walk,width})=>({direction,x,z,walk,width})));
for(const el of g.plots.filter(p=>['mill','farm','mine'].includes(p.kind)))console.log(el.id,el.kind,el.cx-s.x,el.cz-s.z,'height',h(el.cx,el.cz));
const out=p.outer.map(a=>[a.x,a.z]);let groups=[],done=new Set(),K=(x,z)=>z*m.size+x;
for(const a of out){if(done.has(K(...a)))continue;let q=[a];done.add(K(...a));let group=[];for(let k=0;k<q.length;k++){let [x,z]=q[k];if(out.some(([X,Z])=>X===x&&Z===z))group.push([x,z]);for(const[dx,dz]of[[1,0],[-1,0],[0,1],[0,-1]]){let X=x+dx,Z=z+dz,r=Math.max(Math.abs(X-s.x),Math.abs(Z-s.z));if(r>=10&&r<=23&&m.isWalkable(X,Z)&&!done.has(K(X,Z))){done.add(K(X,Z));q.push([X,Z])}}}groups.push(group)}console.log('approach groups outside inner 10, within 23',groups)
const fwdById={};
const entrance=p.outer;
g.zombies=[];
for(const plot of g.plots){
 const values=[];for(let dz=0;dz<plot.size;dz++)for(let dx=0;dx<plot.size;dx++)values.push(m.ledgeH[m.idx(plot.x+dx,plot.z+dz)]);
 const sl=Math.max(...values)-Math.min(...values);fwdById[plot.id]={id:plot.id,kind:plot.kind,slope:+sl.toFixed(3)};
 if(plot.kind!=='hq')g._construct(plot,true);
}
const walkField=(x,z)=>{let q=[[x,z]],dist=new Map([[K(x,z),0]]);for(let i=0;i<q.length;i++){let [a,b]=q[i],d=dist.get(K(a,b));if(d>=160)continue;for(const[dx,dz]of [[1,0],[-1,0],[0,1],[0,-1]]){const A=a+dx,B=b+dz,k=K(A,B);if(dist.has(k)||!m.inBounds(A,B)||!m.isWalkable(A,B)||g.occ[k])continue;dist.set(k,d+1);q.push([A,B]);}}return dist;};
const apronField=walkField(s.x,s.z+3),fields=entrance.map(e=>walkField(e.x,e.z));
const aCell=(p,f)=>{let pts=[];for(let j=0;j<p.size;j++)for(const [X,Z] of [[p.x+j,p.z-1],[p.x+j,p.z+p.size],[p.x-1,p.z+j],[p.x+p.size,p.z+j]])if(f.has(K(X,Z)))pts.push([X,Z,f.get(K(X,Z))]);return pts.sort((a,b)=>a[2]-b[2])[0]};
for(const pl of g.plots){
 let nearest=fields.map(f=>aCell(pl,f)).filter(Boolean).sort((a,b)=>a[2]-b[2])[0];if(!nearest)continue;
 const b=g._spawnZombie('walker',nearest[0]+.5,nearest[1]+.5,true,true);b.hp=b.maxHp=1e4;g.events=[];
 for(const bu of g.buildings)bu.cooldown=0;
 g._updateTowers(1/30);let shoot=new Set(g.events.filter(e=>e.type==='shot').map(e=>e.buildingId));
 const shots=g.buildings.filter(b=>b.kind==='tower'&&shoot.has(b.id)).length;
 g.zombies=[];Object.assign(fwdById[pl.id],{apronSteps:aCell(pl,apronField)?.[2],fromClosestEntrance:nearest[2],firingTowers:shots})
}
console.log(JSON.stringify(Object.values(fwdById),null,1));
console.log('intact approaches on saturated map',entrance.map(e=>[e.direction,apronField.get(K(e.x,e.z))]));
