import test from 'node:test';
import assert from 'node:assert/strict';
import {CUSTOM_LEVELS} from '../src/config.js';
import {TerrainField} from '../src/terrain.js';
import {Game} from '../src/game.js';
import {castleSiteStrategy} from '../src/castle-site-strategy.js';
import {HIGHLAND_RUINS} from '../src/castle-highland-stories.js';
test('Quiet Line rock abutments frame a real switchback and preserve both routes, tower and HQ apron',()=>{
 const l=CUSTOM_LEVELS.find(l=>l.reconstruction),m=new TerrainField(l.seed,l.theme,{size:l.size,nests:l.nests});
 const idx=m.sites.findIndex(s=>s.referenceId==='P06'),s=m.sites[idx],p=castleSiteStrategy(m,s),g=new Game(m,'normal','scott',null,l.id,'campaign');
 const rise=(x,z)=>m.ledgeH[m.idx(s.x+x,s.z+z)];
 assert.equal(p.type,'switchback');assert.ok(p.primary.walk>p.secondary.walk*2);assert.ok(p.primary.width>0&&p.secondary.width>0);
 assert.deepEqual([s.x,s.z],[211,103]);
 assert.ok(rise(6,-16)>rise(0,0)+1.5);assert.ok(rise(15,-6)>rise(0,0)+1.5);
 for(const z of [-1,0,1])for(const x of [-1,0,1])assert.equal(m.isBuildable(s.x+x,s.z+z),true);
 g.foundCity(idx);assert.equal(g.site,idx);assert.equal(g.phase,'live');assert.ok(g.hq.hp>0);
 assert.ok(g.plots.some(plot=>plot.kind===HIGHLAND_RUINS.P06.rebuildKind));
});

import {quietLineDefenseBlueprint} from '../src/castle-north-ravine.js';
test('P06 proposed gates, independently of visual art, seal the actual saturated map and reopen both routes',()=>{
 const l=CUSTOM_LEVELS.find(l=>l.reconstruction),m=new TerrainField(l.seed,l.theme,{size:l.size,nests:l.nests});
 const i=m.sites.findIndex(s=>s.referenceId==='P06'),s=m.sites[i],g=new Game(m,'normal','scott',null,l.id,'campaign');
 g.foundCity(i);for(const p of g.plots)if(p.kind!=='hq')g._construct(p,true);
 const cells=quietLineDefenseBlueprint(s),sources=[[187,100],[211,83],[231,112],[195,123]];
 for(const {x,z} of cells){assert.ok(m.isWalkable(x,z));assert.ok(!g.occ[m.idx(x,z)])}
 for(const closed of [true,false]){
  const block=new Set(cells.filter(p=>closed||p.kind==='wall').map(p=>m.idx(p.x,p.z)));
  const start=m.idx(s.x,s.z+3),q=[start],f=new Set(q);
  for(let j=0;j<q.length;j++){let k=q[j],x=k%m.size,z=Math.floor(k/m.size);
   for(const [X,Z] of [[x-1,z],[x+1,z],[x,z+1],[x,z-1]]){if(!m.inBounds(X,Z)||!m.isWalkable(X,Z))continue;let K=m.idx(X,Z);if(g.occ[K]||block.has(K)||f.has(K))continue;f.add(K);q.push(K)}
  }
  for(const [x,z] of sources)assert.equal(f.has(m.idx(x,z)),!closed,'outside target '+[x,z]);
 }
});
