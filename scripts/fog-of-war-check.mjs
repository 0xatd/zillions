import assert from 'node:assert/strict';
import {
  FOG_DARKNESS,
  FOG_BOUNDARY_FEATHER,
  FOG_EXPLORED_VEIL,
  FOG_INNER_VEIL,
  fogVisionSources,
  HERO_VISION_RADIUS,
  MAX_VISION_SOURCES,
  TROOP_VISION_RADIUS,
} from '../src/fog-of-war.js';

assert.ok(FOG_DARKNESS >= 0.8 && FOG_DARKNESS <= 0.86, 'fog must stay scary without becoming an opaque black sheet');
assert.ok(FOG_INNER_VEIL <= 0.02, 'visible ground must remain clear');
assert.ok(FOG_BOUNDARY_FEATHER > 0 && FOG_BOUNDARY_FEATHER <= 2, 'the visual transition stays close to the contact boundary');
assert.ok(FOG_EXPLORED_VEIL > FOG_INNER_VEIL && FOG_EXPLORED_VEIL < FOG_DARKNESS, 'remembered ground remains visibly distinct from live and unexplored ground');

const sources = fogVisionSources({ units: [
  { id: 1, hero: false, x: 20, z: 21 },
  { id: 2, hero: true, x: 10, z: 11 },
  { id: 3, hero: false, x: 30, z: 31, dead: true },
  { id: 4, hero: true, x: 12, z: 13 },
] });
assert.deepEqual(sources, [
  { x: 10, z: 11, radius: HERO_VISION_RADIUS },
  { x: 12, z: 13, radius: HERO_VISION_RADIUS },
  { x: 20, z: 21, radius: TROOP_VISION_RADIUS },
], 'fog must prioritize living heroes, include living troops, and omit the dead');

const army = { units: Array.from({ length: MAX_VISION_SOURCES + 20 }, (_, i) => ({ x: i, z: i, hero: false })) };
assert.equal(fogVisionSources(army).length, MAX_VISION_SOURCES, 'fog source count must remain GPU-bounded');
assert.deepEqual(fogVisionSources(null), [], 'fog must tolerate menu/no-game state');
assert.ok(HERO_VISION_RADIUS > TROOP_VISION_RADIUS, 'heroes must scout farther than regular troops');

const colony={units:[{hero:true,x:80,z:80},...army.units],buildings:[
  {kind:'hq',cx:15,cz:15,size:4,alive:true,hp:500},
  {kind:'tower',cx:30,cz:15,size:2,alive:true,hp:100},
  {kind:'wall',cx:17,cz:17,size:1,alive:true,hp:60},
  {kind:'wall',cx:40,cz:18,size:1,alive:true,hp:60},
  {kind:'tower',cx:99,cz:9,size:2,alive:false,hp:0},
],zombies:[{x:100,z:100}],plots:[{cx:90,cz:10,tier:0}],_occStamp:1};
const {visibleInFog}=await import('../src/fog-of-war.js');
const f=fogVisionSources(colony);
assert.equal(f.filter(s=>s.radius===HERO_VISION_RADIUS || s.radius===TROOP_VISION_RADIUS).length,64);
for(const p of [[15,15],[30,15],[40,18],[80,80]])assert.ok(visibleInFog(f,...p));
for(const p of [[99,9],[90,10],[100,100]])assert.ok(!visibleInFog(f,...p));
colony.units=[];colony.buildings[1].alive=false;colony.buildings[1].hp=0;colony._occStamp++;
assert.ok(!fogVisionSources(colony).some(s=>s.x===30 && s.z===15));
assert.ok(!visibleInFog(fogVisionSources(colony),30,4),'destroyed tower must stop revealing its frontier');
assert.deepEqual(fogVisionSources(structuredClone(colony)),fogVisionSources(colony),'an independent restored peer sees the same colony');
console.log('Fog-of-war checks passed.');
