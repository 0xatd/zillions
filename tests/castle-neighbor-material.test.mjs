import '../scripts/resolve-three.mjs';
import test from 'node:test';import assert from 'node:assert/strict';import * as T from '../vendor/three.module.js';import {CUSTOM_LEVELS,CASTLE_FLAGSHIP_ID,enableLocalCastleTrial,levelById,TILE} from '../src/config.js';import {TerrainField} from '../src/terrain.js';const {groundControl}=await import('../src/environment-art.js');import {Game} from '../src/game.js';import {syncAssembly} from '../src/castle-last-assembly.js';import {syncWick} from '../src/castle-wick-oak.js';
enableLocalCastleTrial();const study=CUSTOM_LEVELS.find(l=>l.terrainStudy),siege=levelById(CASTLE_FLAGSHIP_ID),field=l=>new TerrainField(l.seed,l.theme,{size:l.size,nests:l.nests}),m=field(siege),game=s=>new Game(m,'normal','scott',s,siege.id,'campaign');
test('reference study has bare grass while Long Siege retains its authored material across the same exact P04 cells',()=>{
 const ref=field(study),s=m.sites.find(t=>t.referenceId==='P04'),i=m.idx(s.x,s.z),base=groundControl(ref),art=groundControl(m);try{assert.equal(ref.tiles[i],TILE.GRASS);assert.equal(base.image.data[i*4],0);assert.ok(art.image.data[i*4]>=100);assert.deepEqual(ref.tiles,m.tiles);assert.deepEqual(ref.elev,m.elev);
 let authored=0;for(let z=s.z-6;z<=s.z+6;z++)for(let x=s.x-6;x<=s.x+6;x++){const j=m.idx(x,z);if(m.tiles[j]===TILE.GRASS&&art.image.data[j*4]>base.image.data[j*4])authored++;}assert.ok(authored>25,'drift survives beyond fitting marker');
 }finally{base.dispose();art.dispose();}
});
test('the Hollow and P12 keep each other’s unclaimed ruins in sight through claiming and reloading; no foreign repair targets or fog reveal',()=>{
 const at=[{x:154,z:235,radius:19}],end=[{x:357,z:87,radius:19}],g=game();
 function groups(a,v){syncAssembly(a,T,v);syncWick(a,T,v);return [a.terrain.userData.lastAssembly,a.terrain.userData.wickOak];}
 const ids=['P12','played-south-central'];for(const [i,id]of ids.entries()){const run=game(),a={terrain:new T.Group(),map:m,game:run},first=groups(a,at);const vis=n=>n.visible?n.children.filter(c=>c.visible).map(c=>c.userData.at.join('/')):[];const other=1-i;const visible=vis(first[other]);assert.ok(visible.length>=3);
 run.foundCity(m.sites.findIndex(s=>s.referenceId===id));groups(a,at);assert.deepEqual(vis(first[other]),visible);assert.ok(first[i].children.some(c=>Number.isInteger(c.userData.plotId)));assert.ok(first[other].children.every(c=>c.userData.plotId==null));
 const matches=new Set(run.plots.map(p=>p.name));const named=first[i].children.find(c=>c.userData.name&&matches.has(c.userData.name));const part=run.plots.find(p=>p.id===named.userData.plotId);run._construct(part,true);
 a.game=game(run.snapshot());a.terrain=new T.Group();const restored=groups(a,at);assert.deepEqual(vis(restored[other]),visible);assert.equal(restored[i].children.find(c=>c.userData.name===part.name).visible,false);groups(a,end);assert.deepEqual(vis(restored[other]),[]);groups(a,at);assert.deepEqual(vis(restored[other]),visible);
 for(const t of [...first,...restored])t.traverse(o=>o.geometry?.dispose());}
});
