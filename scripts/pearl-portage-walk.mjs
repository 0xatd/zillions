import assert from 'node:assert/strict';
import {mkdirSync,writeFileSync} from 'node:fs';
import {portageRoutes} from '../src/castle-pearl-portage.js';
import {enableLocalCastleTrial,levelById,CASTLE_FLAGSHIP_ID as id} from '../src/config.js';
import {TerrainField} from '../src/terrain.js';
import {Game} from '../src/game.js';
enableLocalCastleTrial();
const l=levelById(id),m=new TerrainField(l.seed,l.theme,{size:l.size,nests:l.nests});
const out=process.env.QA_OUTPUT||'/tmp/pearl-portage';mkdirSync(out,{recursive:true});
for(const [key,line] of Object.entries(portageRoutes)){
 const g=new Game(m,'normal','scott',null,id,'campaign');
 g.foundCity(m.sites.findIndex(s=>s.referenceId==='played-SW'));
 const h=g.heroes[0],troops=g.units.filter(u=>!u.hero);
 // Staged common muster at the west entry; no unit relocations after clock starts.
 [h,...troops].forEach((u,i)=>{u.x=77+(i%2)*.6;u.z=223+(i>>1)*.4;});
 g.exec({t:'stance',s:'guard',p:0});writeFileSync(out+'/'+key+'-start.json',JSON.stringify(g.snapshot()));
 let n=0;const track=[],checkpoints=[];
 for(const [x,z] of line.slice(1)){
  g.exec({t:'horder',p:0,k:'move',x,z});
  for(let i=0;i<420;i++){
   if(Math.hypot(h.x-x,h.z-z)<.60)break;
   g.update(1/30);n++;if(n%6===0)track.push([n,h.x,h.z,...troops.map(u=>[u.x,u.z])]);
  }
  assert.ok(Math.hypot(h.x-x,h.z-z)<.6,key+' stalled at '+[x,z,h.x,h.z]);
  checkpoints.push({x,z,n});
 }
 for(let i=0;i<90;i++){g.update(1/30);n++;if(n%6===0)track.push([n,h.x,h.z,...troops.map(u=>[u.x,u.z])]);}
 const arrived=troops.filter(u=>!u.dead&&Math.hypot(u.x-106.5,u.z-235.5)<7).length;
 console.log(key,n/30,arrived,'/',troops.length,checkpoints);
 writeFileSync(out+'/'+key+'-walk.json',JSON.stringify({track,checkpoints,arrived,units:troops.length}));
 assert.equal(arrived,5,'entire founding squad must arrive');
 const minDistance=([x,z])=>Math.min(...track.flatMap(([,hx,hz,...squad])=>[[hx,hz],...squad].map(([X,Z])=>Math.hypot(x-X,z-Z))));
 const gates=[[79.5,223.5],[90.5,228.5],[109.5,230.5]];
 if(key==='ford'){assert.ok(minDistance(gates[0])<.65&&minDistance(gates[1])<.65);assert.ok(minDistance([91.5,233.5])<.7);}
 else assert.ok(gates.every(a=>minDistance(a)>1.5),'flank must bypass every home gate');
 if(key==='ford')globalThis.fordTicks=checkpoints.at(-1).n;
 else assert.ok(checkpoints.at(-1).n>globalThis.fordTicks*1.1,'flank must cost measurable time');
}
