import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import '../scripts/resolve-three.mjs';

const THREE = await import('three');
const here = dirname(fileURLToPath(import.meta.url));
const src = resolve(here, '../src');
const { buildSiteBeacon, SITE_BEACON } = await import('../src/site-beacon.js');

// A recording 2D context so the plaque's text can be asserted in node.
function stubCanvas() {
  const calls = [];
  const ctx = new Proxy({}, {
    get(target, prop) {
      if (prop in target) return target[prop];
      if (prop === 'measureText') return (text) => ({ width: text.length * 30 });
      return (...args) => { calls.push([prop, ...args]); };
    },
    set(target, prop, value) { calls.push([prop, value]); target[prop] = value; return true; },
  });
  return { canvas: { width: 0, height: 0, getContext: () => ctx }, calls };
}

// Every module the simulation reaches from its entry point, following
// relative imports only.
function simClosure(entry) {
  const seen = new Set();
  const visit = (file) => {
    if (seen.has(file)) return;
    seen.add(file);
    const code = readFileSync(file, 'utf8');
    for (const m of code.matchAll(/from\s+['"](\.\.?\/[^'"]+)['"]/g)) visit(resolve(dirname(file), m[1]));
  };
  visit(resolve(src, entry));
  return [...seen];
}

test('the simulation never imports the beacon or the renderer', () => {
  for (const file of simClosure('game.js')) {
    const code = readFileSync(file, 'utf8');
    assert.ok(!/site-beacon/.test(code), `${file} must not import the site beacon`);
    assert.ok(!/from\s+['"]three['"]/.test(code), `${file} must not import three`);
  }
});

test('one beacon is a few untextured meshes: glow ring, pulse ring, merged mast, rippling flag, plaque', () => {
  const { canvas, calls } = stubCanvas();
  const b = buildSiteBeacon({ name: 'High Shelf', caption: 'Founding site', canvasFactory: () => canvas });
  const meshes = [], sprites = [];
  b.group.traverse((o) => { if (o.isMesh) meshes.push(o); if (o.isSprite) sprites.push(o); });
  assert.equal(meshes.length, 4, 'glow, pulse, mast and flag — four draw calls');
  assert.equal(sprites.length, 1, 'the name plaque');
  for (const m of meshes) {
    for (const mat of [].concat(m.material)) assert.equal(mat.map, null, 'only the plaque carries a texture');
  }
  // The plaque drew the site name and the caption in the beacon palette.
  const texts = calls.filter((c) => c[0] === 'fillText').map((c) => c[1]);
  assert.deepEqual(texts, ['HIGH SHELF', 'FOUNDING SITE']);
  const fills = calls.filter((c) => c[0] === 'fillStyle').map((c) => c[1]);
  assert.ok(fills.includes(SITE_BEACON.ink), 'name is gold');
  assert.ok(calls.some((c) => c[0] === 'strokeStyle' && c[1] === SITE_BEACON.tintCss), 'plaque border is the culture tint');
  assert.equal(b.group.name, 'site-beacon');
});

test('in plain node (no document) the beacon still builds and flies without a plaque', () => {
  assert.equal(typeof globalThis.document, 'undefined');
  const b = buildSiteBeacon({ name: 'X' });
  const sprites = [];
  b.group.traverse((o) => { if (o.isSprite) sprites.push(o); });
  assert.equal(sprites.length, 0);
  assert.doesNotThrow(() => b.update(1.5));
});

test('the ground glow fades to nothing at its outer edge and peaks in a band, all gold', () => {
  const b = buildSiteBeacon({ name: 'X' });
  const color = b.glow.geometry.attributes.color;
  assert.equal(color.itemSize, 4, 'per-vertex alpha carries the softness, no texture');
  const pos = b.glow.geometry.attributes.position;
  let outer = 1, peak = 0;
  for (let i = 0; i < color.count; i++) {
    const [r, g, bl] = [color.getX(i), color.getY(i), color.getZ(i)];
    assert.ok(r === 1 && g === 1 && bl === 1, 'white vertex RGB so the material colour stays gold');
    const radius = Math.hypot(pos.getX(i), pos.getZ(i));
    if (radius > 6.3) outer = Math.min(outer, color.getW(i));
    peak = Math.max(peak, color.getW(i));
  }
  assert.equal(outer, 0, 'outer edge is fully transparent');
  assert.ok(peak > 0.7, 'a bright band inside the ring');
  assert.equal(b.glow.material.color.getHex(), SITE_BEACON.gold);
  assert.equal(b.glow.material.transparent, true);
  assert.equal(b.glow.material.depthWrite, false);
});

test('the flag is a swallowtail banner with the rust hoist stripe and the pulse ring wears the culture tint', () => {
  const b = buildSiteBeacon({ name: 'X' });
  const pos = b.flag.geometry.attributes.position, col = b.flag.geometry.attributes.color;
  const gold = new THREE.Color(SITE_BEACON.gold), tint = new THREE.Color(SITE_BEACON.tint);
  const near = (a, c) => Math.abs(a.r - c.r) < 1e-6 && Math.abs(a.g - c.g) < 1e-6 && Math.abs(a.b - c.b) < 1e-6;
  const ys = Array.from({ length: pos.count }, (_, j) => pos.getY(j));
  const yTop = Math.max(...ys), yBot = Math.min(...ys), yMid = (yTop + yBot) / 2;
  let stripes = 0, fly = 0, midFly = 0;
  for (let i = 0; i < pos.count; i++) {
    const c = new THREE.Color(col.getX(i), col.getY(i), col.getZ(i));
    const x = pos.getX(i), y = pos.getY(i);
    if (near(c, tint)) { stripes++; assert.ok(x <= 0.55 + 1e-6, 'tint only on the hoist band'); continue; }
    assert.ok(near(c, gold), 'the field is gold');
    assert.ok(x >= 0.55 - 1e-6, 'gold starts where the band ends');
    if (y === yTop || y === yBot) fly = Math.max(fly, x);          // corner tips reach full length
    if (Math.abs(y - yMid) < 1e-6) midFly = Math.max(midFly, x);    // the V cuts in from the fly edge
  }
  const notch = fly - midFly;
  assert.ok(stripes >= 10, 'band runs the full hoist height (two columns)');
  assert.ok(fly > 2 && notch > 0.5 && notch < 0.8, `swallowtail notch ${notch.toFixed(2)}`);
  assert.equal(b.flag.material.side, THREE.DoubleSide);
  assert.equal(b.pulse.material.color.getHex(), SITE_BEACON.tint);
  // Mast is one merged mesh (pole + finial), vertex coloured.
  assert.equal(b.mast.geometry.attributes.color.count, b.mast.geometry.attributes.position.count);
  assert.equal(b.mast.material.vertexColors, true);
});

test('update is a pure function of time: same t, same ripple and pulse; the pulse fades out as it expands', () => {
  const a = buildSiteBeacon({ name: 'X' }), b = buildSiteBeacon({ name: 'X' });
  const snap = (m) => ({
    z: Array.from(m.flag.geometry.attributes.position.array),
    scale: m.pulse.scale.x, opacity: m.pulse.material.opacity, glow: m.glow.material.opacity,
  });
  a.update(2.25); b.update(2.25);
  assert.deepEqual(snap(a), snap(b));
  a.update(0); const o0 = a.pulse.material.opacity, s0 = a.pulse.scale.x;
  a.update(0.8); const o1 = a.pulse.material.opacity, s1 = a.pulse.scale.x;
  assert.ok(o1 < o0 && s1 > s0, 'pulse ring grows and fades');
  const z0 = snap(a).z; a.update(0.9);
  assert.notDeepEqual(snap(a).z, z0, 'flag cloth moves with time');
});

test('dispose releases every geometry and material the beacon owns', () => {
  const b = buildSiteBeacon({ name: 'X' });
  let disposed = 0;
  b.group.traverse((o) => {
    if (o.geometry) o.geometry.addEventListener('dispose', () => disposed++);
    for (const m of [].concat(o.material || [])) m.addEventListener('dispose', () => disposed++);
  });
  b.dispose();
  assert.equal(disposed, 8, '4 geometries + 4 materials');
});

test('the plaque sprite flags its geometry as shared so the app-wide disposer leaves it alone', () => {
  // three.js hands every Sprite the same module-level geometry; freeing it
  // through a group dispose would drop the GPU buffer for every other label.
  const { canvas } = stubCanvas();
  const b = buildSiteBeacon({ name: 'X', canvasFactory: () => canvas });
  assert.ok(b.label && b.label.isSprite);
  assert.equal(b.label.geometry.userData.sharedGeometry, true);
});

test('the terrain-following boundary stays on the claim edge and brightens inside', () => {
  const beacon = buildSiteBeacon();
  const ground = (x, z) => x / 10 + z / 20;
  beacon.setBoundary(19, false, ground);
  const boundary = beacon.group.getObjectByName('claim-boundary');
  const { position } = boundary.geometry.attributes;
  let outer = 0;
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i), y = position.getY(i), z = position.getZ(i);
    assert.ok(Math.abs(y - ground(x, z) - 0.14) < 1e-5);
    outer = Math.max(outer, Math.hypot(x, z));
  }
  assert.ok(Math.abs(outer - 19) < 1e-5);
  assert.equal(beacon.glow.visible, false);
  assert.equal(beacon.pulse.visible, false);
  const opacity = boundary.material.opacity, geometry = boundary.geometry;
  beacon.setBoundary(19, true, ground);
  assert.equal(boundary.geometry, geometry);
  assert.ok(boundary.material.opacity > opacity);
  beacon.setBoundary(7, false, ground);
  assert.notEqual(boundary.geometry, geometry);
  assert.equal(beacon.group.getObjectByName('claim-boundary'), boundary);
});

test('the Last Lantern leaves the solo hero visible from the opening camera', async () => {
  const { GameMap } = await import('../src/map.js');
  const { Game } = await import('../src/game.js');
  const { LABYRINTH_LEVELS } = await import('../src/config.js');
  for (const level of LABYRINTH_LEVELS) {
    const map = new GameMap(level.seed, level.theme, level);
    const { hero } = new Game(map, 'normal', 'axe', null, level.id, 'labyrinth', { soloTrial: true });
    const landmarks = map._buildLabyrinthLandmarks();
    landmarks.updateMatrixWorld(true);
    // Cast through both shoulders from the default camera south of the hero.
    const feet = new THREE.Vector3(hero.x, map.groundY(hero.x, hero.z), hero.z);
    const camera = feet.clone().add(new THREE.Vector3(0, 24, 21));
    for (const dx of [-.3, 0, .3]) {
      const delta = feet.clone().add(new THREE.Vector3(dx, .7, 0)).sub(camera);
      const ray = new THREE.Raycaster(camera, delta.clone().normalize(), 0, delta.length());
      assert.equal(ray.intersectObject(landmarks, true).length, 0, level.name);
    }
  }
});
