// Spell boundaries in Briarford. Allied and hostile zones can overlap.
// Read the simulation timers directly, including during Watch and reconnect.
import * as THREE from 'three';
import { heroAbility } from './hero-abilities.js';
import { rivalInView } from './fog-of-war.js';

const steps = 64;
const colors = {
  hostile: [0x54202a, 0xff6557, 0xffefc1],
  friendly: [0x124446, 0x58edda, 0xe8fff9],
  healing: [0x153e34, 0x77f39d, 0xebffd8],
};

function buildZone(zone, style, groundY) {
  const positions = [], inks = [];
  const [shadow, edge, light] = colors[style].map(hex => new THREE.Color(hex));
  const r = zone.radius;
  const point = (i, radius, ink) => {
    const a = (i / steps - .25) * Math.PI * 2;
    const x = zone.x + radius * Math.cos(a), z = zone.z + radius * Math.sin(a);
    positions.push(x, groundY(x,z) + .15, z);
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
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  geometry.setAttribute('color',new THREE.Float32BufferAttribute(inks,3));
  const material = new THREE.MeshBasicMaterial({
    vertexColors:true, side:THREE.DoubleSide, transparent:true, depthWrite:false, opacity:.9,
  });
  material.forceSinglePass = true;
  const mesh = new THREE.Mesh(geometry,material);
  mesh.name = 'field-zone-' + style;
  mesh.userData.base = base;
  return mesh;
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

export function syncFieldZones(app, visible) {
  const game = app.game;
  if (!game?.conquest) return;
  const zones = app._fieldZones ??= new Map();
  for (const mesh of zones.values()) mesh.visible = false;
  for (const hero of game.heroes) for (const effect of hero.spells?.effects || []) {
    if (!['blast','ward','zone'].includes(effect.kind) || !effect.radius || !visible(effect.x,effect.z)) continue;
    const ability = heroAbility(hero.def,effect.slot);
    const arming = effect.delay > 0;
    const fraction = arming ? 1 - effect.delay / (ability?.delay || effect.delay)
      : effect.t / (ability?.duration || effect.t || 1);
    let mesh = zones.get(effect);
    if (!mesh) {
      const style = rivalInView(game,hero) ? 'hostile' : effect.heal ? 'healing' : 'friendly';
      mesh = buildZone(effect,style,(x,z)=>app.map.groundY(x,z));
      zones.set(effect,mesh);
      app.scene.add(mesh);
    }
    mesh.visible = true;
    mesh.geometry.setDrawRange(0, mesh.userData.base + 6 * Math.round(steps * Math.min(1,Math.max(0,fraction))));
    mesh.material.opacity = arming ? .97 : .58 + .24 * Math.min(1,effect.t);
  }
  for (const [effect,mesh] of zones) if (!mesh.visible) {
    release(mesh);
    zones.delete(effect);
  }
}
