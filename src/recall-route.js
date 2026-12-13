import * as THREE from 'three';
import { abilityRequiredLevel } from './hero-abilities.js';
import { castBarrier } from './field-casting.js';
import { recallBlock } from './wing-recall.js';

// Only Corvin's owner gets a path to their own mark. Each chevron points
// back toward the actual landing. Terrain and conditions can change along
// the route, so do not cache an open path when a barrier appears.
function arrows() {
  const geo = new THREE.BufferGeometry();
  const positions = new THREE.BufferAttribute(new Float32Array(10 * 6 * 3),3);
  positions.setUsage(THREE.DynamicDrawUsage);
  geo.setAttribute('position',positions);
  const mesh = new THREE.Mesh(geo,new THREE.MeshBasicMaterial({
    color:0xffdb8a, transparent:true, opacity:.88, depthWrite:false, side:THREE.DoubleSide,
  }));
  mesh.material.forceSinglePass = true;
  mesh.frustumCulled = false;
  mesh.renderOrder = 4;
  mesh.name = 'wing-recall';
  return mesh;
}

export function markRecall(app) {
  const {game,fieldArt:field,map} = app;
  if (field.recall) field.recall.visible = false;
  if (app.mpRole === 'spectator' || app.replay || game.over) return;
  const hero = game.heroes?.[app.myPlayer];
  if (hero?.key !== 'corvin' || hero.dead) return;
  const anchor = hero.spells?.effects?.find(e => e.kind === 'feather' && e.t > 0);
  if (!anchor) return;
  const slot = hero.def.abilities.findIndex(a => a.key === 'wing_recall');
  const spell = hero.def.abilities[slot];
  if (!spell || hero.level < abilityRequiredLevel(spell) || castBarrier(hero,slot,0,game)
    || recallBlock(game,hero,spell,anchor)) return;
  const dx=anchor.x-hero.x, dz=anchor.z-hero.z;
  const range=Math.hypot(dx,dz);
  if (range<2) return;
  if (!field.recall) {
    field.recall = arrows();
    field.root.add(field.recall);
  }
  const mesh = field.recall;
  mesh.visible = true;
  const cache = mesh.userData;
  if (cache.x === hero.x && cache.z === hero.z && cache.anchor === anchor) return;
  cache.x=hero.x;cache.z=hero.z;cache.anchor=anchor;
  const count = Math.min(10,Math.floor(range-1));
  const pos = mesh.geometry.attributes.position;
  let n = 0;
  function vertex(u,v) {
    const x = hero.x + (dx*u - dz*v)/range, z = hero.z + (dz*u + dx*v)/range;
    pos.setXYZ(n++,x,map.groundY(x,z)+.146,z);
  }
  for (let i=0; i<count; i++) {
    const tip = 1.23 + (range-1.84)*(i+.5)/count;
    for (const side of [-1,1]) {
      vertex(tip,0);
      vertex(tip-.34,side*.23);
      vertex(tip-.147,0);
    }
  }
  mesh.geometry.setDrawRange(0,n);
  pos.needsUpdate = true;
}
