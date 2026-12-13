// Spell boundaries in Briarford. Allied and hostile zones can overlap.
// Read the simulation timers directly, including during Watch and reconnect.
import * as THREE from 'three';
import { heroAbility } from './hero-abilities.js';
import { spellRank } from './hero-spells.js';
import { carriedField } from './field-combat-art.js';
import { rivalInView, hiddenByWeave } from './fog-of-war.js';

const steps = 64;
const colors = {
  hostile: [0x54202a, 0xff6557, 0xffefc1],
  friendly: [0x124446, 0x58edda, 0xe8fff9],
  healing: [0x153e34, 0x77f39d, 0xebffd8],
};

function buildZone(r, style) {
  const positions = [], inks = [];
  const [shadow, edge, light] = colors[style].map(hex => new THREE.Color(hex));
  const point = (i, radius, ink) => {
    const a = (i / steps - .25) * Math.PI * 2;
    positions.push(Math.cos(a), radius - r, Math.sin(a));
    inks.push(ink.r,ink.g,ink.b);
  };
  function strip(i, end, radius, width, ink) {
    point(i,radius,ink); point(end,radius,ink); point(i,radius-width,ink);
    point(i,radius-width,ink); point(end,radius,ink); point(end,radius-width,ink);
  }
  for (let i=0; i<steps; i++) {
    strip(i,i+1,r+.035,.21,shadow);
    strip(i,i+1,r,.095,edge);
    if (i%8) continue;
    if (style === 'hostile') {
      // Inward teeth distinguish danger even with limited color vision.
      point(i-.83,r-.08,edge); point(i+.83,r-.08,edge); point(i,r-.5,light);
    } else if (style === 'healing') {
      strip(i-.58,i+.58,r-.31,.095,light);
      strip(i-.14,i+.14,r-.17,.37,light);
    } else {
      strip(i-.65,i+.65,r-.22,.075,light);
    }
  }
  // One draw per area. The final band fills up to impact, then drains
  // with the remaining lifetime. No geometry rebuild on an animation tick.
  const base = positions.length / 3;
  for (let i=0; i<steps; i++) strip(i,i+.92,r-.105,.052,light);
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position',new THREE.BufferAttribute(new Float32Array(positions.length),3)
    .setUsage(THREE.DynamicDrawUsage));
  geometry.setAttribute('color',new THREE.Float32BufferAttribute(inks,3));
  const material = new THREE.MeshBasicMaterial({
    vertexColors:true, side:THREE.DoubleSide, transparent:true, depthWrite:false, opacity:.9,
  });
  material.forceSinglePass = true;
  const mesh = new THREE.Mesh(geometry,material);
  mesh.name = 'field-zone-' + style;
  mesh.userData.base = base;
  mesh.userData.directions = new Float32Array(positions);
  return mesh;
}

// Heartwood feeds a growing thicket, and a caster can carry a field.
// Move the existing band, retaining line widths and conforming to ground.
function place(mesh, map, x, z, r, scale) {
  const data = mesh.userData;
  if (data.x === x && data.z === z && data.r === r && data.scale === scale) return;
  data.x = x; data.z = z; data.r = r; data.scale = scale;
  const pos = mesh.geometry.attributes.position;
  const dir = data.directions;
  for (let i = 0; i < dir.length; i += 3) {
    const radius = r + (dir[i+1]>0 ? dir[i+1] : dir[i+1]*scale);
    const px = x + dir[i]*radius, pz = z + dir[i+2]*radius;
    pos.setXYZ(i/3, px, map.groundY(px,pz) + .15, pz);
  }
  pos.needsUpdate = true;
  mesh.geometry.computeBoundingSphere();
}

function release(mesh) {
  mesh.removeFromParent();
  mesh.geometry.dispose();
  mesh.material.dispose();
}

export function clearFieldZones(app) {
  for (const mesh of app._fieldZones?.values() || []) release(mesh);
  app._fieldZones = null;
}

// At maximum distance a phone can show less than one pixel of a rim
// or aim line. Eighth steps avoid reprojecting on every eased zoom tick.
const renderSize = new THREE.Vector2();
export function fieldWidthScale(app) {
  // getSize stores CSS pixels independently of the render scale. A DOM
  // measurement here can force layout immediately after a HUD update.
  const renderer = app.renderer;
  const height = renderer?.getSize?.(renderSize).y ?? renderer?.domElement?.clientHeight;
  const pixel = height && app.camera?.fov && app.camDist
    ? 2*Math.tan(app.camera.fov*Math.PI/360)*app.camDist/height : 0;
  return Math.round(Math.min(2.125,Math.max(1,pixel*15.25))*8)/8;
}

export function syncFieldZones(app, visible) {
  const game = app.game;
  if (!game?.conquest) return;
  const zones = app._fieldZones ??= new Map();
  // Grow only the inward edge. Preserve the real boundary.
  const scale = fieldWidthScale(app);
  for (const mesh of zones.values()) mesh.visible = false;
  function show(hero, effect, center, r, duration, delay) {
    if (!r || !visible(center.x,center.z)) return;
    const arming = effect.delay > 0;
    const fraction = arming ? 1 - effect.delay / (delay || effect.delay)
      : effect.t / (duration || effect.t || 1);
    const style = rivalInView(game,hero) ? 'hostile' : effect.heal ? 'healing' : 'friendly';
    let mesh = zones.get(effect);
    if (mesh && mesh.name !== 'field-zone-' + style) {
      release(mesh);
      mesh = null;
    }
    if (!mesh) {
      mesh = buildZone(r,style);
      zones.set(effect,mesh);
      app.scene.add(mesh);
    }
    place(mesh,app.map,center.x,center.z,r,Math.min(r,scale));
    mesh.visible = true;
    mesh.geometry.setDrawRange(0, mesh.userData.base + 6 * Math.round(steps * Math.min(1,Math.max(0,fraction))));
    mesh.material.opacity = arming ? .97 : .58 + .24 * Math.min(1,effect.t);
  }
  for (const hero of game.heroes) for (const effect of hero.spells?.effects || []) {
    const follows = effect.kind === 'guard' || carriedField(effect.key);
    if (follows && (hero.dead || hiddenByWeave(game,hero))) continue;
    if (!follows && !['blast','ward','zone','pulse','seed','tide','shock'].includes(effect.kind)) continue;
    const ab = heroAbility(hero.def,effect.slot);
    if (effect.kind==='shock') {
      // Aftershock changes both radius and timer between the central
      // crack and the outer band. Keep the mesh, moving its bearings.
      const r=effect.echo ? effect.radius : effect.core;
      show(hero,effect,effect,r,0,effect.echo ? effect.echoDelay : ab?.delay);
    } else show(hero,effect,follows ? hero : effect,effect.radius,ab?.duration,ab?.delay);
  }
  for (const brew of game.brews || []) {
    const hero = game.heroes[brew.ownerSeat];
    if (!hero) continue;
    const ability = heroAbility(hero.def,0);
    // Reprieve stores its distinct slow strength in the cast and save.
    // Resolve its original duration even if Hobb upgraded while it ran.
    const saved = ability.slow?.indexOf(brew.slow);
    const rank = saved>=0 ? saved : spellRank(hero,0);
    show(hero,brew,brew,brew.r,ability.dur?.[rank]);
  }
  for (const [effect,mesh] of zones) if (!mesh.visible) {
    release(mesh);
    zones.delete(effect);
  }
}
