// World-space shapes for Briarford's combat. Two draws across every captain,
// independent of how many blades, missiles and sparks are on the field.
// Both layers depth-test against the stage. The shroud draws over both.
import * as THREE from 'three';

export const TAU = Math.PI * 2;
export const clamp01 = t => Math.max(0, Math.min(1, t));
export const out = t => t * (2 - t);
export const mix = (a, b, t) => a + (b - a) * t;
export const point = (x, y, z) => ({ x, y, z });
export const lift = (p, h) => point(p.x, p.y + h, p.z);
export const between = (a, b, t, height = 0) => point(mix(a.x,b.x,t), mix(a.y,b.y,t) + height, mix(a.z,b.z,t));
export const heading = (a, b) => Math.atan2(b.x - a.x, b.z - a.z);
export function offset(p, yaw, ahead, side = 0, height = 0) {
  const s = Math.sin(yaw), c = Math.cos(yaw);
  return point(p.x + s * ahead + c * side, p.y + height, p.z + c * ahead - s * side);
}

// World-space bearings stay on the same ground as the radius band.
// A broad patch can straddle a road, a slope and a bridge deck.
export function groundOffset(f, center, yaw, ahead, side = 0, height = .21) {
  const s = Math.sin(yaw), c = Math.cos(yaw);
  return f.floor(center.x+s*ahead+c*side,center.z+c*ahead-s*side,height);
}

// Local presentation variation must be stable through pause, Watch and restore.
export function variation(i) {
  const v = Math.imul(i + 317, 0x9e3779b1);
  return (Math.imul(v ^ (v >>> 16), 0x7feb352d) >>> 0) / 4294967296;
}

const colors = new Map();
function linear(hex) {
  let color = colors.get(hex);
  if (!color) colors.set(hex, color = new THREE.Color(hex));
  return color;
}

class StrokeLayer {
  constructor(scene, emissive, triangles) {
    const geometry = new THREE.BufferGeometry();
    this.position = new THREE.BufferAttribute(new Float32Array(triangles * 9), 3);
    this.color = new THREE.BufferAttribute(new Float32Array(triangles * 12), 4);
    geometry.setAttribute('position', this.position.setUsage(THREE.DynamicDrawUsage));
    geometry.setAttribute('color', this.color.setUsage(THREE.DynamicDrawUsage));
    const material = new THREE.MeshBasicMaterial({
      vertexColors: true, transparent: true, side: THREE.DoubleSide, depthWrite: false,
      blending: emissive ? THREE.AdditiveBlending : THREE.NormalBlending,
      toneMapped: false,
    });
    material.forceSinglePass = true;
    const mesh = this.mesh = new THREE.Mesh(geometry, material);
    mesh.renderOrder = emissive ? 38 : 37;
    mesh.name = emissive ? 'field-light' : 'field-forms';
    mesh.frustumCulled = false;
    mesh.visible = false;
    this.count = 0;
    scene.add(mesh);
  }

  vertex(p, col, alpha) {
    this.position.setXYZ(this.count, p.x, p.y, p.z);
    this.color.setXYZW(this.count++, col.r, col.g, col.b, alpha);
  }

  triangle(a, b, tip, color, strength, tipColor = color, tipStrength = strength) {
    if (this.count + 3 > this.position.count) return;
    const c = linear(color);
    this.vertex(a, c, strength);
    this.vertex(b, c, strength);
    this.vertex(tip, linear(tipColor), tipStrength);
  }

  strip(a, b, c, d, color, strength, endColor = color, endStrength = strength) {
    this.triangle(a, b, c, color, strength, endColor, endStrength);
    this.triangle(c, d, b, endColor, endStrength, color, strength);
  }

  commit() {
    this.mesh.visible = this.count > 0;
    this.mesh.geometry.setDrawRange(0, this.count);
    if (!this.count) return;
    for (const attribute of [this.position, this.color]) {
      attribute.clearUpdateRanges();
      attribute.addUpdateRange(0, this.count * attribute.itemSize);
      attribute.needsUpdate = true;
    }
  }

  dispose() {
    this.mesh.removeFromParent();
    this.mesh.geometry.dispose();
    this.mesh.material.dispose();
  }
}

export class FieldStrokes {
  constructor(scene, budget = 4096) {
    this.ink = new StrokeLayer(scene, false, budget * 2);
    this.light = new StrokeLayer(scene, true, budget);
  }

  begin({ map, game, motionPreference, tacticalVisuals }, visible) {
    this.map = map;
    this.visible = visible;
    this.reduced = !!motionPreference?.matches;
    this.low = tacticalVisuals?.quality === 'low';
    this.time = this.reduced ? 0 : game.time;
    this.ink.count = this.light.count = 0;
  }

  floor(x, z, above = .2) {
    return point(x, this.map.groundY(x, z) + above, z);
  }

  commit() {
    this.ink.commit();
    this.light.commit();
  }

  dispose() {
    this.ink.dispose();
    this.light.dispose();
  }
}

// Direction-adaptive widths in the fixed battlefield view. The vertical
// component keeps spikes and threads legible even directly up a lane.
function sides(p, dx, dy, dz, size) {
  const width = size / (Math.hypot(dx, dy, dz) || 1);
  return [
    point(p.x - dx * width, p.y - dy * width, p.z - dz * width),
    point(p.x + dx * width, p.y + dy * width, p.z + dz * width),
  ];
}

export function streak(layer, a, b, width, color, opacity, endWidth = 0, endColor = color, endOpacity = opacity) {
  const dx = b.x - a.x, across = (b.z - a.z) * .78 - (b.y - a.y) * .63;
  const [l, r] = sides(a, across, dx * .63, -dx * .78, width);
  if (!endWidth) layer.triangle(l, r, b, color, opacity, endColor, endOpacity);
  else {
    const [u, v] = sides(b, across, dx * .63, -dx * .78, endWidth);
    layer.strip(l, r, u, v, color, opacity, endColor, endOpacity);
  }
}

// Broad-bellied, pointed and ridged. Change the shoulder position for
// fletching, leaves or splinters. A fourth, shaded plane closes the back.
export function shard(f, a, b, width, paint, opacity = 1, shoulder = .44) {
  const m = between(a, b, shoulder);
  const x = b.x - a.x, z = b.z - a.z, y = b.y - a.y;
  const d = Math.hypot(x, z);
  const [l, r] = sides(m, d ? z : 1, 0, -x, width);
  const [lo, hi] = sides(m, d ? -x * y : 0, d*d, d ? -z * y : 1, width * .78);
  const { shade, main, light } = paint;
  const ink = f.ink;
  ink.triangle(l, lo, a, shade, opacity);
  ink.triangle(lo, r, a, shade, opacity);
  ink.triangle(l, lo, b, shade, opacity, main);
  ink.triangle(lo, r, b, main, opacity);
  ink.triangle(r, hi, a, main, opacity, shade);
  ink.triangle(hi, l, a, light, opacity, main);
  ink.triangle(r, hi, b, main, opacity, light);
  ink.triangle(hi, l, b, light, opacity);
}

// Several pulses can land together. Temper only the additive flare inside
// overlapping visible zones, leaving outlines, timers and distant hits alone.
function exposure(f,p) {
  if (!f.zones || f.zones.size<3) return 1;
  let overlap=0;
  for (const zone of f.zones.values()) {
    const { x,z,r }=zone.userData;
    const inside=r*r-(p.x-x)**2-(p.z-z)**2;
    // Cross a moving rim gradually, without switching a spark on or off.
    if (inside>0) overlap+=Math.min(1,inside/(.29*r*r));
  }
  return overlap<=2 ? 1 : 1/(1+.88*(overlap-2));
}

// Painted falloff without a texture, light source or dependency on bloom.
export function glow(f, p, radius, color, opacity, ground = false) {
  opacity *= exposure(f,p);
  if (opacity < .01 || radius < .01) return;
  const n = f.low ? 8 : 14;
  const ring = (c, s) => point(p.x + c * radius, p.y + (ground ? 0 : .63 * s * radius), p.z - (ground ? 1 : .78) * s * radius);
  let last = ring(1, 0);
  for (let i = 1; i <= n; ++i) {
    const angle = i * TAU / n;
    const next = ring(Math.cos(angle), Math.sin(angle));
    f.light.triangle(last, next, p, color, 0, color, opacity);
    last = next;
  }
}

export function glint(f, p, r, color, opacity, tilt = 0) {
  opacity *= Math.sqrt(exposure(f,p));
  for (let k = 0; k < 4; ++k) {
    const a = k * Math.PI / 2 + tilt;
    const tip = (c, s, size) => point(p.x + c * size, p.y + .63 * s * size, p.z - .78 * s * size);
    const c = Math.cos(a), s = Math.sin(a);
    const w = r * .16;
    f.light.triangle(tip(-s,c,w), tip(s,-c,w), tip(c,s,r * (k%2 ? 1 : .72)), 0xfff9e3, opacity, color, opacity * .43);
  }
}

// A tapered ground sweep, with a separate sharp leading edge. Keep its
// inside open so the viewer can read the actor, ownership and ground cues.
export function sweep(f, center, start, angle, radius, width, paint, opacity, rise = 0, tilt = 0) {
  const n = Math.max(6, Math.ceil(Math.abs(angle) * (f.low ? 5 : 9)));
  let rim = offset(center, start, radius, 0, -tilt);
  let inner = rim, lip = rim;
  for (let i = 1; i <= n; i++) {
    const t = i / n, a = start + angle * t;
    const size = width * Math.sin(t * Math.PI) ** .74;
    const y = Math.sin(t * Math.PI) * rise + tilt * (2*t - 1);
    const edge = offset(center, a, radius, 0, y);
    const root = offset(center, a, radius - size, 0, y - size * .26);
    const bevel = offset(center, a, radius - size * .21, 0, y);
    f.ink.strip(rim, inner, edge, root, paint.main, opacity * .74);
    f.ink.strip(rim, lip, edge, bevel, paint.light, opacity);
    f.light.strip(rim, lip, edge, bevel, paint.main, opacity * .67);
    rim = edge; inner = root; lip = bevel;
  }
}

// One continuous ribbon. Adjacent segments share the same corners even at
// a bend. Reject individual hidden segments on the path through the shroud.
export function ribbon(f, path, width, paint, alpha, steps = 9) {
  let p, left, right, show;
  let next = path(0);
  for (let i = 0; i <= steps; i++) {
    const q = i / steps;
    const cur = next;
    if (i < steps) next = path((i+1)/steps);
    const prior = p || cur;
    const dx = next.x - prior.x;
    const slope = .78*(next.z-prior.z) - .63*(next.y-prior.y);
    const [a,b] = sides(cur,slope,.63*dx,-.78*dx,width(q));
    const seen = f.visible(cur.x,cur.z);
    if (show && seen) {
      f.ink.strip(left,a,p,cur,paint.shade,alpha,paint.main);
      f.ink.strip(p,cur,right,b,paint.main,alpha,paint.light);
    }
    p = cur; left = a; right = b; show = seen;
  }
}
