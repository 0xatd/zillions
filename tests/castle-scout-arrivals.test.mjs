import test from 'node:test';
import assert from 'node:assert/strict';
import {enableLocalCastleTrial,levelById,CASTLE_FLAGSHIP_ID} from '../src/config.js';
import {TerrainField} from '../src/terrain.js';
import {Game} from '../src/game.js';
import {sharedMatchFields,parseSharedMatch} from '../src/match-session.js';

test('four safe independent scouting arrivals vary by match, agree across peers, and persist on reconnect',()=>{
 enableLocalCastleTrial();
 const l=levelById(CASTLE_FLAGSHIP_ID),map=new TerrainField(l.seed,l.theme,{size:l.size,nests:0});
 const party=['scott','danny','alexander','john'], layouts=new Set();
 const make=(rngSeed,snap=null)=>new Game(map,'normal',party,snap,l.id,'campaign',{rngSeed});
 const points=g=>g.heroes.map(h=>[h.x,h.z]);
 for(const seed of [0,17,999,0xffffffff]){
   const g=make(seed),ps=points(g),guest=make(parseSharedMatch(sharedMatchFields({seed})).seed);
   assert.deepEqual(ps,points(guest));assert.equal(g.phase,'found');assert.equal(g.site,-1);layouts.add(JSON.stringify(ps));
   for(const [i,[x,z]] of ps.entries()){
     assert.ok(map.isWalkable(x|0,z|0));assert.ok(Math.min(x,z,map.size-x,map.size-z)>=10);
     assert.ok(g.nests.every(n=>Math.hypot(x-n.x,z-n.z)>=18));assert.ok(g.zombies.every(n=>Math.hypot(x-n.x,z-n.z)>=8));
     assert.ok(ps.slice(0,i).every(([a,b])=>Math.hypot(x-a,z-b)>=24));
     const q=[[x|0,z|0]],seen=new Set([q[0].join(',')]);let reached=false;
     for(let j=0;j<q.length&&!reached;j++){
       const [a,b]=q[j];if(map.sites.some(s=>(s.x|0)===a&&(s.z|0)===b)){reached=true;break;}
       for(const pt of [[a+1,b],[a-1,b],[a,b+1],[a,b-1]]){
         const k=pt.join(',');if(seen.has(k)||Math.hypot(pt[0]-x,pt[1]-z)>32||!map.isWalkable(...pt))continue;
         seen.add(k);q.push(pt);
       }
     }assert.ok(reached);
   }
   const restored=make(123,g.snapshot());assert.deepEqual(points(restored),ps);assert.equal(restored.rngSeed,seed);
 }
 assert.equal(layouts.size,4);
});
