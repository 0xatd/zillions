import test from 'node:test';
import assert from 'node:assert/strict';
import {TerrainField} from '../src/terrain.js';
import {Game,isCompatibleSnapshot,SNAPSHOT_VERSION} from '../src/game.js';
import {CUSTOM_LEVELS,TILE} from '../src/config.js';
import {castlePoint} from '../src/castle-reference.js';
const l=CUSTOM_LEVELS[0],make=()=>new TerrainField(l.seed,l.theme,{size:l.size,nests:l.nests});
function walk(g,p,actor=g.heroes[0]){
 const[x,z]=p;
 for(let i=0;i<15000;i++){
  const dx=x-actor.x,dz=z-actor.z,d=Math.hypot(dx,dz);if(d<.6)return;
  g._moveActor(actor,dx/d,dz/d,5,1/30,x,z);assert.ok(g.map.isWalkable(actor.x|0,actor.z|0));
 }assert.fail('combined route stalled');
}
test('live combined map connects island, west and eastern raised crossing; deck and shallows stay nonbuildable',()=>{
 const m=make(),g=new Game(m,'normal','scott',null,l.id,'campaign');g.foundCity(0);
 for(const p of [[.329,.122],[.329,.045],[.329,.122],[.307,.389],[.608,.413]])walk(g,castlePoint(...p,m.size).map(n=>n+.5));
 const b=m.bridges.find(b=>b.indexed);assert.ok(b);
 walk(g,[b.x0,b.z0]);walk(g,[b.x1,b.z1]);walk(g,[b.x0,b.z0]);
 const squad=g.units.filter(u=>!u.hero).slice(0,4);assert.equal(squad.length,4);
 for(const u of squad){u.x=b.x0;u.z=b.z0;walk(g,[b.x1,b.z1],u);}
 let count=0;for(let k=0;k<m.tiles.length;k++)if(m.tiles[k]===TILE.DECK||m.tiles[k]===TILE.SHALLOW){assert.ok(!m.isBuildable(k%m.size,(k/m.size)|0));count++;}
 assert.ok(count>500);assert.ok(Number.isFinite(m.deckY((b.x0+b.x1)/2,(b.z0+b.z1)/2)));
 const restored=new Game(make(),'normal','scott',g.snapshot(),l.id,'campaign');assert.deepEqual(restored.map.tiles,m.tiles);assert.deepEqual(restored.map.bridges,m.bridges);assert.deepEqual(restored.map.ledgeH,m.ledgeH);
 assert.equal(isCompatibleSnapshot({v:SNAPSHOT_VERSION,level:l.id,layoutVersion:2}),false);assert.equal(isCompatibleSnapshot({v:SNAPSHOT_VERSION,level:1}),true);
});
