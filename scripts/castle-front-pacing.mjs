// Run each arm in its own process: node scripts/castle-front-pacing.mjs 6|12
import {Game} from '../src/game.js';
import {TerrainField} from '../src/terrain.js';
import {STRONGHOLDS} from '../src/castle-strongholds.js';
import {CASTLE_FLAGSHIP_ID,enableLocalCastleTrial,levelById} from '../src/config.js';
import assert from 'node:assert/strict';
const count=Number(process.argv[2]);assert.ok([6,12].includes(count));assert.equal(STRONGHOLDS.length,12);STRONGHOLDS.length=count;
enableLocalCastleTrial();const l=levelById(CASTLE_FLAGSHIP_ID),m=new TerrainField(l.seed,l.theme,{size:l.size,nests:0}),keys=['scott','alexander','danny'];
const g=new Game(m,'normal',keys,null,l.id,'campaign',{rngSeed:999});g.foundCity(m.sites.findIndex(s=>s.referenceId==='defended-river-fortress'),0);
assert.equal(g.nests.length,count);assert.deepEqual(g.heroes.map(h=>h.key),keys);g.exec({t:'builderPause',on:false,p:0});
const range=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z),base={x:g.hq.cx,z:g.hq.cz},n=m.size;
let target,dist;function field(q){
 const a=new Int32Array(n*n).fill(-1),que=new Int32Array(n*n),src=(q.x|0)+n*(q.z|0);a[src]=0;que[0]=src;
 let t=1;for(let h=0;h<t;h++){const k=que[h],x=k%n,z=k/n|0;for(const [dx,dz] of [[1,0],[0,1],[-1,0],[0,-1]]){const xx=x+dx,zz=z+dz,j=xx+n*zz;if(m.inBounds(xx,zz)&&a[j]<0&&m.isWalkable(xx,zz)&&!g.occ[j]){a[j]=a[k]+1;que[t++]=j;}}}return a;
}
function move(h,p){let k=(h.x|0)+n*(h.z|0);if(dist[k]<0)return;
 const opts=[k+1,k-1,k+n,k-n].filter(j=>dist[j]>=0&&dist[j]<dist[k]);if(opts.length){let j=opts[0],d=j-k;while(Math.abs(j-k)<Math.abs(d)*6&&dist[j+d]>=0&&dist[j+d]<dist[j])j+=d;g.exec({t:'horder',k:'move',p,x:j%n+.5,z:(j/n|0)+.5});}}
const phases={travel:0,assault:0,defense:0,other:0},breaks=[],startHp=g.nests.reduce((s,v)=>s+v.hp,0);let last=g.liveNests(),tick=0;
for(;tick<30*7200&&!g.over;tick++){
 if(tick%15===0){
 const lead=g.heroes.slice(1).find(h=>!h.dead)||g.heroes[0];
 if(!target?.alive){target=g.nests.filter(q=>q.alive).sort((a,b)=>range(lead,a)-range(lead,b))[0]||g.boss;if(target)dist=field(target);}
 if(target)for(let p=1;p<=2;p++){const h=g.heroes[p];if(!h.dead&&range(h,target)>4)move(h,p);}
 }
 if(tick%30===0){const threat=g.zombies.some(z=>!z.dead&&range(z,base)<12),near=target&&g.heroes.slice(1).some(h=>!h.dead&&range(h,target)<9);
 phases[threat?'defense':near?'assault':g.heroes.slice(1).some(h=>!h.dead&&h.moving)?'travel':'other']++;}
 g.update(1/30);if(last!==g.liveNests()){last=g.liveNests();breaks.push([Math.round(tick/30),target?.name]);}
}
console.log(JSON.stringify({count,seed:999,keys,startHp,seconds:tick/30,outcome:g.over?(g.won?'victory':'defeat'):'time cap',phases,breaks,remaining:g.liveNests(),keepHp:g.hq.hp,kills:g.stats.kills,gold:g.gold,endingFrontHP:g.nests.map(q=>Math.round(q.hp))},null,2));
