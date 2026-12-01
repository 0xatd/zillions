import {TerrainField} from '../src/terrain.js';import {enableLocalCastleTrial,levelById,CASTLE_FLAGSHIP_ID} from '../src/config.js';
enableLocalCastleTrial();const l=levelById(CASTLE_FLAGSHIP_ID),m=new TerrainField(l.seed,l.theme,{size:l.size,nests:l.nests}), start=[128,286],end=[150,301],key=(x,z)=>z*m.size+x,q=[start],back=new Map([[key(...start),null]]);
for(let i=0;i<q.length;i++){const [x,z]=q[i];if(x===end[0]&&z===end[1])break;for(const [a,b]of [[0,1],[1,0],[-1,0],[0,-1]]){const X=x+a,Z=z+b,k=key(X,Z);if(!m.isWalkable(X,Z)||back.has(k)||!m.inBounds(X,Z))continue;back.set(k,[x,z]);q.push([X,Z]);}}
let path=[end];while(back.get(key(...path[0])))path.unshift(back.get(key(...path[0])));console.log(JSON.stringify(path.filter((p,i)=>!i||i===path.length-1||path[i-1][0]!==path[i+1][0]&&path[i-1][1]!==path[i+1][1])));console.log(path.length-1,'tiles');
// Compare every spot's first apparent neighbour, using dry terrain alone.
// Founding aprons, not Euclidean center tiles (which may carry a Keep).
const rows=[];for(const site of m.sites){const nearest=m.sites.filter(s=>s!==site).sort((a,b)=>Math.hypot(a.x-site.x,a.z-site.z)-Math.hypot(b.x-site.x,b.z-site.z))[0],d=Math.hypot(site.x-nearest.x,site.z-nearest.z),N=m.size,origin=key(site.x,site.z+3),goal=key(nearest.x,nearest.z+3),D=new Int32Array(N*N).fill(-1),Q=[origin];D[origin]=0;
 for(let j=0;j<Q.length;j++){let a=Q[j];if(a===goal)break;const x=a%N,z=(a/N)|0;for(const [X,Z]of [[x+1,z],[x-1,z],[x,z+1],[x,z-1]]){const i=key(X,Z);if(!m.inBounds(X,Z)||D[i]>=0||!m.isWalkable(X,Z))continue;D[i]=D[a]+1;Q.push(i);}}
rows.push({site:site.referenceId,apparent:nearest.referenceId,straight:+d.toFixed(1),walk:D[goal],ratio:+(D[goal]/d).toFixed(2)});}console.table(rows.sort((a,b)=>b.ratio-a.ratio));
