import test from 'node:test';
import assert from 'node:assert/strict';
import {TerrainField} from '../src/terrain.js';
import {CUSTOM_LEVELS,TILE} from '../src/config.js';
import {Game} from '../src/game.js';
import {castlePoint} from '../src/castle-reference.js';
import {CASTLE_RELIEF,applyCastleRelief} from '../src/castle-reference-relief.js';
import {CASTLE_INDEXED_WEST_SOUTH_RELIEF as relief,CASTLE_INDEXED_WEST_SOUTH_FACES as faces,CASTLE_INDEXED_WEST_SOUTH_SITES,applyCastleIndexedWestSouth} from '../src/castle-indexed-west-south.js';
import {castleSwContains} from '../src/castle-sw-pond.js';

const level=CUSTOM_LEVELS[0];
const make=()=>new TerrainField(level.seed,level.theme,{size:level.size,nests:level.nests});
// Isolate this registry in the Node test-file worker; still works after wiring.
const ids=new Set(relief.map(f=>f.id));
const original=CASTLE_RELIEF.filter(f=>!ids.has(f.id));
CASTLE_RELIEF.splice(0,CASTLE_RELIEF.length,...original);
const before=make();
CASTLE_RELIEF.push(...relief);
const detailed=()=>{const m=make();applyCastleIndexedWestSouth(m);applyCastleRelief(m);return m;};

test('indexed west/south changes are source-local, preserve water, and form usable terraces with real cliff lips',()=>{
 const m=detailed(),N=m.size,H=N-4,W=H*190/238,L=(N-W)/2;let changed=0;
 for(let k=0;k<N*N;k++){
  const x=k%N,z=Math.floor(k/N);
  if(before.tiles[k]===TILE.WATER)assert.equal(m.tiles[k],TILE.WATER,'source water filled');
  if(before.isWalkable(x,z)&&!m.isWalkable(x,z)){
   assert.ok(m.referenceIndexedWestFace[k],'unregistered new closure');
   assert.ok(castleSwContains((x+.5-L)/W,(z+.5-2)/H,faces[m.referenceIndexedWestFace[k]-1].polygon));
  }
  if(!before.isWalkable(x,z)&&m.isWalkable(x,z))assert.ok(m.referenceIndexedWestRoute[k]||m.referenceIndexedWestClearing[k],'unregistered new opening');
  if(Math.abs(m.heightAt(x,z)-before.heightAt(x,z))>.01)changed++;
  if(m.isWalkable(x,z))for(const[dx,dz]of[[1,0],[0,1]])if(m.isWalkable(x+dx,z+dz)){
   assert.ok(Math.abs(m.heightAt(x,z)-m.heightAt(x+dx,z+dz))<.221,'ungraded walkable step');
  }
 }
 assert.ok(changed>1000,'no meaningful geometry change');
 for(const f of relief){const tag=CASTLE_RELIEF.indexOf(f)+1;assert.ok(m.referenceRelief.some(v=>v===tag),`${f.id} misses terrain`);}
 for(const site of before.sites)assert.ok(m.isBuildable(site.x,site.z),`lost site${site.referenceId}`);
 const p=(u,v)=>castlePoint(u,v,N);
 assert.ok(m.heightAt(...p(.307,.389))>1.5,'mill floor not raised');
 assert.ok(m.heightAt(...p(.252,.391))<.5,'lower loop road not low');
 assert.ok(!m.isWalkable(...p(.27,.399)),'lower western cliff is not blocking');
 assert.ok(m.isWalkable(...p(.268,.384)),'middle ramp gap closed');
 assert.ok(m.isWalkable(...p(.394,.655)),'observed south-central interior still forest');
});

function walk(game,u,v){
 const map=game.map,hero=game.heroes[0];let[x,z]=castlePoint(u,v,map.size);
 // Fixed source waypoint, never find another disconnected route to make pass.
 assert.ok(map.isWalkable(x,z),`waypoint${u},${v} blocked`);
 for(let i=0;i<20000;i++){
  const dx=x+.5-hero.x,dz=z+.5-hero.z,d=Math.hypot(dx,dz);if(d<.6)return;
  game._moveActor(hero,dx/d,dz/d,5,1/30,x+.5,z+.5);
  assert.ok(map.isWalkable(Math.floor(hero.x),Math.floor(hero.z)),'hero crossed cliff/water');
 }assert.fail(`hero stalled en route${u},${v}`);
}
test('hero can enter mill terrace from low loop, reach western street and shrine, then restore identically',()=>{
 const map=detailed(),game=new Game(map,'normal','scott',null,level.id,'campaign');game.foundCity(0);
 for(const[u,v]of[[.394,.655],[.307,.389],[.268,.384],[.252,.391],[.041,.428],[.105,.372],[.18,.211],[.198,.209]])walk(game,u,v);
 const restored=new Game(detailed(),'normal','scott',game.snapshot(),level.id,'campaign');
 assert.deepEqual(restored.map.tiles,map.tiles);assert.deepEqual(restored.map.ledgeH,map.ledgeH);
 assert.deepEqual(restored.map.referenceIndexedWestFace,map.referenceIndexedWestFace);
 assert.deepEqual(restored.map.referenceIndexedWestRoute,map.referenceIndexedWestRoute);
});

test('a following squad climbs the middle mill entrance without cutting through either cliff lip',()=>{
 const map=detailed(),game=new Game(map,'normal','scott',null,level.id,'campaign');game.foundCity(0);
 const [hx,hz]=castlePoint(.307,.389,map.size),[sx,sz]=castlePoint(.252,.391,map.size);
 const hero=game.heroes[0];hero.x=hx+.5;hero.z=hz+.5;
 // Controlled army fixture: real soldier units and the production guard stance.
 game.units=game.units.filter(u=>u.hero);
 const squad=[];
 for(let i=0;i<4;i++){
  assert.ok(map.isWalkable(sx,sz+i));squad.push(game._spawnUnit('soldier',sx+.5,sz+i+.5));
 }
 game.setStance('guard');let reached=false;
 for(let t=0;t<3000;t++){
  game._updateUnits(1/30);
  for(const u of squad)assert.ok(map.isWalkable(Math.floor(u.x),Math.floor(u.z)),'soldier clipped cliff');
  if(squad.every(u=>Math.hypot(u.x-hero.x,u.z-hero.z)<7)){reached=true;break;}
 }
 assert.ok(reached,'guard squad could not enter raised mill terrace');
});

test('new south-central played pocket fits an HQ without flattening its observed floor or ditch',()=>{
 const m=detailed(),s=CASTLE_INDEXED_WEST_SOUTH_SITES[0],[px,pz]=castlePoint(s.u,s.v,m.size),choices=[];
 for(let dz=-10;dz<=10;dz++)for(let dx=-10;dx<=10;dx++){
  let clear=true;for(let zz=-3;zz<=3;zz++)for(let xx=-3;xx<=3;xx++)if(!m.isBuildable(px+dx+xx,pz+dz+zz))clear=false;
  if(clear)choices.push({x:px+dx,z:pz+dz,d:dx*dx+dz*dz});
 }
 choices.sort((a,b)=>a.d-b.d||a.z-b.z||a.x-b.x);assert.ok(choices.length);
 const f=choices[0];assert.ok(f.d<=9,'registered HQ must fit close to source center');
 m.sites.push({...f,referenceId:s.id,referenceCenter:[px,pz],name:s.name,kind:'woodland'});
 const g=new Game(m,'normal','scott',null,level.id,'campaign'),before=m.tiles.slice(),heights=m.ledgeH.slice();
 g.foundCity(m.sites.length-1);assert.ok(g.hq);
 for(const p of g.plots)if(p.kind!=='hq')g._construct(p,true);
 assert.deepEqual(m.tiles,before);assert.deepEqual(m.ledgeH,heights);
 walk(g,.307,.389); // Real departure from the newly founded pocket to another base.
});
