// Site beacon: the landmark that marks a founding site before the city rises.
//
// Presentation only. Nothing here reads or writes simulation state, and the
// simulation never imports this module (tests/site-beacon.test.mjs guards it).
//
// One beacon is a handful of untextured meshes, so it costs a few draw calls
// and no texture files:
//   • a soft glow ring painted on the ground with per-vertex alpha,
//   • a thin pulse ring that breathes outward from the pole,
//   • a pole with a gold finial (one merged, vertex-coloured mesh),
//   • a gold swallowtail banner with a rust hoist stripe that ripples,
//   • a floating site-name plaque (canvas sprite, the existing label path).
//
// Palette: gold for the flag and the glow, with the WC3-style culture tint
// (#c05338) as the stripe, the pulse and the plaque border.
import * as THREE from 'three';
import { mergeGeometries } from '../vendor/utils/BufferGeometryUtils.js';
import { toyMat } from './toy-style.js';

export const SITE_BEACON = Object.freeze({
  gold: 0xffd75e,
  goldDeep: 0xe3a83c,
  tint: 0xc05338,
  pole: 0x3a3228,
  ink: '#ffd75e',
  tintCss: '#c05338',
  tintText: '#e2755b',
});

const POLE_H = 6.8;
const POLE_X = 2.2;            // the pole stands beside the ring centre so the hero can stand inside it
const RING_IN = 4.2, RING_OUT = 6.4;
const FLAG_LEN = 2.4, FLAG_H = 1.4, FLAG_NOTCH = 0.62, FLAG_TOP = POLE_H - 0.35;
const PULSE_PERIOD = 1.6;

const css = (hex) => '#' + hex.toString(16).padStart(6, '0');

// Paint a geometry one flat colour so several parts can share a single
// vertex-coloured material (and so a single draw call).
function paint(geometry, hex) {
  const c = new THREE.Color(hex);
  const n = geometry.attributes.position.count;
  const colors = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { colors[i * 3] = c.r; colors[i * 3 + 1] = c.g; colors[i * 3 + 2] = c.b; }
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  return geometry;
}

// The ground glow: a flat ring whose alpha rises to a bright band and falls
// off softly on both sides. Radial subdivisions carry the gradient, so no
// texture is needed. White vertex RGB × the material colour keeps it gold.
function glowRingGeometry(inner, outer, bands = 10, segments = 56) {
  const geo = new THREE.RingGeometry(inner, outer, segments, bands);
  geo.rotateX(-Math.PI / 2);
  const pos = geo.attributes.position;
  const colors = new Float32Array(pos.count * 4);
  // Alpha keypoints across the ring: a soft inner fill, a bright band, a
  // soft outer falloff.
  const keys = [[0, 0.05], [0.42, 0.22], [0.6, 0.82], [0.78, 0.6], [1, 0]];
  const alphaAt = (k) => {
    for (let i = 1; i < keys.length; i++) {
      if (k <= keys[i][0]) {
        const [k0, a0] = keys[i - 1], [k1, a1] = keys[i];
        return a0 + (a1 - a0) * ((k - k0) / (k1 - k0 || 1));
      }
    }
    return 0;
  };
  for (let i = 0; i < pos.count; i++) {
    const r = Math.hypot(pos.getX(i), pos.getZ(i));
    colors[i * 4] = 1; colors[i * 4 + 1] = 1; colors[i * 4 + 2] = 1;
    colors[i * 4 + 3] = alphaAt((r - inner) / (outer - inner));
  }
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 4));
  return geo;
}

// A swallowtail banner: a grid whose fly edge is notched in a V. The hoist
// band is the rust stripe (its own quad, so the edge is crisp); the rest is
// gold. Vertex rows ripple in update().
function flagGeometry() {
  const nx = 8, ny = 4, stripe = 0.55;
  const positions = [], colors = [], uvs = [], index = [];
  const gold = new THREE.Color(SITE_BEACON.gold), tint = new THREE.Color(SITE_BEACON.tint);
  const base = { u: [] };
  // One grid: columns 0..nx across the field, plus the hoist band before it.
  // The band's right edge and the field's left edge share x but not vertices,
  // which is what keeps the stripe edge crisp under vertex-colour interpolation.
  const cols = nx + 2; // band-left, band-right, then nx + 1 field columns
  for (let j = 0; j <= ny; j++) {
    const v = j / ny;
    const xMax = FLAG_LEN - FLAG_NOTCH * (1 - Math.abs(2 * v - 1));
    for (let i = 0; i < cols; i++) {
      let x, c;
      if (i === 0) { x = 0; c = tint; }
      else if (i === 1) { x = stripe; c = tint; }
      else { x = stripe + ((i - 1) / nx) * (xMax - stripe); c = gold; }
      positions.push(x, FLAG_TOP - v * FLAG_H, 0);
      base.u.push(x / FLAG_LEN);
      colors.push(c.r, c.g, c.b);
      uvs.push(x / FLAG_LEN, 1 - v);
    }
  }
  for (let j = 0; j < ny; j++) for (let i = 0; i < cols - 1; i++) {
    const a = j * cols + i, b = a + 1, c = a + cols, d = c + 1;
    index.push(a, c, b, b, c, d);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(index);
  geo.computeVertexNormals();
  geo.userData.base = base;
  return geo;
}

// Floating plaque: the site name in gold over a dark plate with a tint border.
// `canvasFactory` lets node tests hand in a stub; in the browser the default
// is a real canvas. Without either (plain node) there is no plaque to draw,
// so the beacon simply flies without one.
function labelSprite(name, caption, canvasFactory) {
  const make = canvasFactory || (typeof document !== 'undefined' ? () => document.createElement('canvas') : null);
  if (!make) return null;
  const cnv = make();
  if (!cnv || typeof cnv.getContext !== 'function') return null;
  cnv.width = 512; cnv.height = 176;
  const ctx = cnv.getContext('2d');
  if (!ctx) return null;
  const round = (x, y, w, h, r) => {
    ctx.beginPath();
    ctx.moveTo(x + r, y); ctx.lineTo(x + w - r, y); ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r); ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h); ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r); ctx.quadraticCurveTo(x, y, x + r, y); ctx.closePath();
  };
  round(6, 6, 500, 164, 20);
  ctx.fillStyle = 'rgba(22,16,12,0.76)'; ctx.fill();
  ctx.lineWidth = 5; ctx.strokeStyle = SITE_BEACON.tintCss; ctx.stroke();
  round(15, 15, 482, 146, 14);
  ctx.lineWidth = 1.5; ctx.strokeStyle = 'rgba(255,215,94,0.5)'; ctx.stroke();
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  const text = String(name || '').toUpperCase();
  let size = 60;
  ctx.font = `800 ${size}px system-ui, sans-serif`;
  while (size > 30 && ctx.measureText(text).width > 440) { size -= 3; ctx.font = `800 ${size}px system-ui, sans-serif`; }
  const nameY = caption ? 70 : 88;
  ctx.lineJoin = 'round'; ctx.lineWidth = 7; ctx.strokeStyle = 'rgba(0,0,0,0.85)';
  ctx.strokeText(text, 256, nameY);
  ctx.fillStyle = SITE_BEACON.ink; ctx.fillText(text, 256, nameY);
  if (caption) {
    ctx.font = '700 26px system-ui, sans-serif';
    ctx.fillStyle = SITE_BEACON.tintText;
    ctx.fillText(String(caption).toUpperCase(), 256, 128);
  }
  const tex = new THREE.CanvasTexture(cnv);
  tex.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false });
  const sp = new THREE.Sprite(mat);
  // three.js shares one module-level geometry across every Sprite, so the
  // app-wide disposer must never free it (it skips objects flagged shared).
  sp.geometry.userData.sharedGeometry = true;
  sp.scale.set(5.8, 2.0, 1);
  return sp;
}

// Build a beacon at the origin (ground level). `caption` is the small line
// under the name — Founding site for a city candidate, Sanctuary for the
// Labyrinth's one safe room. `canvasFactory` is for node tests.
export function buildSiteBeacon({ name = 'SITE', caption = '', canvasFactory = null } = {}) {
  const group = new THREE.Group();
  group.name = 'site-beacon';

  const glow = new THREE.Mesh(
    glowRingGeometry(RING_IN, RING_OUT),
    new THREE.MeshBasicMaterial({ color: SITE_BEACON.gold, vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide }),
  );
  glow.position.y = 0.06;
  glow.renderOrder = 1;
  group.add(glow);

  const pulse = new THREE.Mesh(
    new THREE.RingGeometry(5.2, 5.75, 56, 1).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({ color: SITE_BEACON.tint, transparent: true, opacity: 0.6, depthWrite: false, side: THREE.DoubleSide }),
  );
  pulse.position.y = 0.08;
  pulse.renderOrder = 2;
  group.add(pulse);

  const pole = new THREE.CylinderGeometry(0.09, 0.13, POLE_H, 7).translate(POLE_X, POLE_H / 2, 0);
  const finial = new THREE.SphereGeometry(0.24, 8, 6).translate(POLE_X, POLE_H + 0.16, 0);
  const mast = new THREE.Mesh(mergeGeometries([paint(pole, SITE_BEACON.pole), paint(finial, SITE_BEACON.goldDeep)]),
    toyMat({ vertexColors: true }));
  group.add(mast);

  const flagGeo = flagGeometry();
  const flag = new THREE.Mesh(flagGeo, toyMat({
    vertexColors: true, side: THREE.DoubleSide, flatShading: true,
    // Cloth: no metal (a metallic tint picks up the room IBL on Medium/High and
    // washes the rust band to cream), a small gold floor so the banner never
    // goes olive in shade or under the shroud, kept low so the band keeps its hue.
    emissive: SITE_BEACON.gold, emissiveIntensity: 0.12, metalness: 0, roughness: 0.9, envMapIntensity: 0.2,
  }));
  flag.position.set(POLE_X, 0, 0);
  group.add(flag);

  const label = labelSprite(name, caption, canvasFactory);
  const labelY = POLE_H + 1.75;
  if (label) {
    label.position.set(POLE_X, labelY, 0);
    group.add(label);
  }

  let boundary = null, boundaryRadius = 0;
  function setBoundary(radius, inside, groundAt) {
    glow.visible = pulse.visible = !radius;
    if (!radius) {
      if (boundary) boundary.visible = false;
      return;
    }
    if (radius !== boundaryRadius) {
      const geometry = new THREE.RingGeometry(radius - 0.28, radius, 128).rotateX(-Math.PI / 2);
      const positions = geometry.attributes.position;
      for (let i = 0; i < positions.count; i++) {
        positions.setY(i, groundAt(positions.getX(i), positions.getZ(i)) + 0.14);
      }
      if (boundary) {
        boundary.geometry.dispose();
        boundary.geometry = geometry;
      } else {
        boundary = new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({
          color: 0xe8c873, transparent: true, depthWrite: false, side: THREE.DoubleSide,
        }));
        boundary.name = 'claim-boundary';
        group.add(boundary);
      }
      boundaryRadius = radius;
    }
    boundary.visible = true;
    boundary.material.opacity = inside ? 0.88 : 0.53;
    boundary.material.color.setHex(inside ? 0xffe7a3 : 0xe8c873);
  }

  const pos = flagGeo.attributes.position;
  const base = flagGeo.userData.base;

  function update(t) {
    // Cloth ripple: a wave travelling down the banner, growing toward the fly.
    // ~45 vertices, so this is cheaper than any shader-based cloth.
    for (let i = 0; i < pos.count; i++) {
      const u = base.u[i];
      pos.setZ(i, Math.sin(t * 3.4 - u * 3.2) * 0.26 * u + Math.sin(t * 1.7 + u * 5) * 0.05 * u);
    }
    pos.needsUpdate = true;
    const ph = (t / PULSE_PERIOD) % 1;
    pulse.scale.setScalar(0.86 + ph * 0.42);
    pulse.material.opacity = 0.62 * (1 - ph) * (1 - ph);
    glow.material.opacity = 0.86 + Math.sin(t * 1.3) * 0.1;
    if (label) label.position.y = labelY + Math.sin(t * 1.6) * 0.14;
  }

  // Frees everything the beacon owns. Sprites share one module-level geometry
  // in three.js, so only their material and canvas are released here.
  function dispose() {
    group.traverse((o) => {
      if (o.geometry && !o.isSprite) o.geometry.dispose();
      const mats = Array.isArray(o.material) ? o.material : (o.material ? [o.material] : []);
      for (const m of mats) { m.map?.dispose(); m.dispose(); }
    });
  }

  return { group, update, dispose, setBoundary, glow, pulse, mast, flag, label };
}
