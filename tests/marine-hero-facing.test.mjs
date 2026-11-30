import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import {
  MARINE_HERO_DROP_NORMAL_MAP,
  MARINE_HERO_FORWARD_Z,
  MARINE_HERO_LOD_NAMES,
  MARINE_HERO_NAMES,
  isGlbBytes,
  marineHeroDropsNormalMap,
  marineHeroFacingYaw,
  marineHeroForwardZ,
  marineHeroFullUrl,
  marineHeroLodUrl,
} from '../src/marine-hero-art.js';

// Minimal GLB reader: JSON chunk only. Node transforms are evaluated down the
// parent chain (quaternion + translation; scale is ignored because the marine
// exports never scale a node) so a socket's position is in asset_root space.
function glbJson(bytes) {
  if (!isGlbBytes(bytes)) return null;
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  let offset = 12;
  while (offset < view.byteLength) {
    const length = view.getUint32(offset, true);
    const type = view.getUint32(offset + 4, true);
    offset += 8;
    if (type === 0x4e4f534a) return JSON.parse(new TextDecoder().decode(bytes.subarray(offset, offset + length)));
    offset += length;
  }
  return null;
}

function rotate(q, v) {
  const [x, y, z, w] = q;
  const [vx, vy, vz] = v;
  // v' = v + 2w(q×v) + 2 q×(q×v)
  const cx = y * vz - z * vy, cy = z * vx - x * vz, cz = x * vy - y * vx;
  const ccx = y * cz - z * cy, ccy = z * cx - x * cz, ccz = x * cy - y * cx;
  return [vx + 2 * (w * cx + ccx), vy + 2 * (w * cy + ccy), vz + 2 * (w * cz + ccz)];
}

function quatMul(a, b) {
  const [ax, ay, az, aw] = a, [bx, by, bz, bw] = b;
  return [
    aw * bx + ax * bw + ay * bz - az * by,
    aw * by - ax * bz + ay * bw + az * bx,
    aw * bz + ax * by - ay * bx + az * bw,
    aw * bw - ax * bx - ay * by - az * bz,
  ];
}

function rootSpacePositions(gltf) {
  const nodes = gltf.nodes;
  const parent = new Map();
  nodes.forEach((n, i) => (n.children || []).forEach((c) => parent.set(c, i)));
  const cache = new Map();
  // [position, orientation] of node i in asset_root space.
  const frame = (i) => {
    if (cache.has(i)) return cache.get(i);
    const node = nodes[i];
    if (node.matrix) throw new Error('matrix nodes are not expected in marine exports');
    const t = node.translation || [0, 0, 0];
    const q = node.rotation || [0, 0, 0, 1];
    const [pp, pq] = parent.has(i) ? frame(parent.get(i)) : [[0, 0, 0], [0, 0, 0, 1]];
    const rt = rotate(pq, t);
    const out = [[pp[0] + rt[0], pp[1] + rt[1], pp[2] + rt[2]], quatMul(pq, q)];
    cache.set(i, out);
    return out;
  };
  return (name) => {
    const i = nodes.findIndex((n) => n.name === name);
    return i < 0 ? null : frame(i)[0];
  };
}

// Forward evidence in asset_root space. Every marine export carries a
// `socket_muzzle` at the end of the weapon; the build_hero_marines.py suits
// also carry `boot_toe` on each leg. +Z means the file faces the runtime's
// forward axis.
function forwardEvidence(gltf) {
  const at = rootSpacePositions(gltf);
  const body = at('body') || [0, 0, 0];
  const muzzle = at('socket_muzzle');
  const toe = at('boot_toe');
  return {
    muzzleZ: muzzle ? muzzle[2] - body[2] : null,
    toeZ: toe ? toe[2] - body[2] : null,
    hasNormalMap: (gltf.materials || []).some((m) => m.normalTexture),
  };
}

async function readGlb(url) {
  try {
    return await readFile(new URL(`../${url}`, import.meta.url));
  } catch {
    return null;
  }
}

const files = [];
for (const name of MARINE_HERO_NAMES) {
  files.push([name, marineHeroFullUrl(name)]);
  if (MARINE_HERO_LOD_NAMES.includes(name)) files.push([name, marineHeroLodUrl(name)]);
}

test('every marine hero GLB faces the declared forward axis (+Z after the loader yaw)', async (t) => {
  let checked = 0;
  let skipped = 0;
  for (const [name, url] of files) {
    const bytes = await readGlb(url);
    if (!bytes) { t.diagnostic(`skip (missing): ${url}`); skipped++; continue; }
    const gltf = glbJson(bytes);
    if (!gltf) { t.diagnostic(`skip (LFS pointer, not a GLB): ${url}`); skipped++; continue; }
    const { muzzleZ, toeZ, hasNormalMap } = forwardEvidence(gltf);
    const declared = marineHeroForwardZ(name);
    assert.ok(muzzleZ !== null && Math.abs(muzzleZ) > 0.1, `${url}: no socket_muzzle to read the forward axis from`);
    assert.equal(Math.sign(muzzleZ), declared, `${url}: socket_muzzle sits at z=${muzzleZ.toFixed(3)} but the loader declares forward Z=${declared}`);
    if (toeZ !== null) assert.equal(Math.sign(toeZ), declared, `${url}: boot_toe sits at z=${toeZ.toFixed(3)} but the loader declares forward Z=${declared}`);
    if (hasNormalMap) assert.equal(marineHeroDropsNormalMap(name), true, `${url}: ships a normal map that is not on the drop list`);
    checked++;
  }
  if (checked === 0) {
    // A checkout without Git LFS content (CI) holds pointers only; the loader
    // tables are still pinned by the other tests in this file.
    t.diagnostic(`no hero GLB content in this checkout; skipped ${skipped} pointer files`);
    return;
  }
  assert.equal(skipped, 0, `${skipped} hero files are LFS pointers next to real GLBs: run git lfs pull`);
  assert.ok(checked >= MARINE_HERO_NAMES.length, `expected to inspect ${MARINE_HERO_NAMES.length} hero files, inspected ${checked}`);
});

test('the TRELLIS exports are the -Z files and get a half turn; the suit exports are +Z', () => {
  assert.deepEqual({ ...MARINE_HERO_FORWARD_Z }, { sniper: -1, tynor: -1, draco: -1 });
  for (const name of ['sniper', 'tynor', 'draco']) {
    assert.equal(marineHeroForwardZ(name), -1, name);
    assert.equal(marineHeroFacingYaw(name), Math.PI, name);
  }
  for (const name of ['scott', 'alexander', 'danny', 'turtle', 'john', 'tiger', 'aaron']) {
    assert.equal(marineHeroForwardZ(name), 1, name);
    assert.equal(marineHeroFacingYaw(name), 0, name);
  }
  // Unknown heroes are not rotated.
  assert.equal(marineHeroForwardZ('rykus'), 1);
  assert.equal(marineHeroFacingYaw(''), 0);
  assert.equal(marineHeroFacingYaw(undefined), 0);
});

test('the non-tangent-space normal maps are dropped on exactly the TRELLIS exports', () => {
  assert.deepEqual([...MARINE_HERO_DROP_NORMAL_MAP], ['sniper', 'tynor', 'draco']);
  for (const name of MARINE_HERO_NAMES) {
    assert.equal(marineHeroDropsNormalMap(name), ['sniper', 'tynor', 'draco'].includes(name), name);
  }
  assert.equal(marineHeroDropsNormalMap('scott'), false);
  assert.equal(marineHeroDropsNormalMap(undefined), false);
});

test('the loader bakes the facing yaw into marine templates and drops the bad normal maps', async () => {
  const src = await readFile(new URL('../src/assets.js', import.meta.url), 'utf8');
  assert.match(src, /root\.rotation\.y = marineHeroFacingYaw\(heroName\)/);
  assert.match(src, /applyMarineHeroMaterial\(o, heroName\)/);
  assert.match(src, /marineHeroDropsNormalMap\(heroName\)/);
  assert.match(src, /const normalMap = dropNormalMap \? null : \(src\.normalMap \|\| null\)/);
  // Medium/High keep the GLB's MeshStandardMaterial, so the drop must also run
  // on the PBR branch, before it hands the material to configurePbrMaterial.
  const start = src.indexOf('function adoptTemplate');
  const adopt = src.slice(start, src.indexOf('\n}\n', start));
  assert.match(adopt, /if \(marineHero && marineHeroDropsNormalMap\(heroName\)\) \{\s*for \(const m of mats\) if \(m && m\.normalMap\) \{ m\.normalMap = null;/);
  assert.ok(adopt.indexOf('marineHeroDropsNormalMap(heroName)') < adopt.indexOf('isPbrMaterial(m)'), 'drop runs before the PBR branch');
});

test('the title stage no longer patches two-handed heroes to face the camera', async () => {
  const src = await readFile(new URL('../src/main.js', import.meta.url), 'utf8');
  assert.doesNotMatch(src, /backFacing/);
  assert.doesNotMatch(src, /twoHanded \? Math\.PI/);
  // The battlefield heading rotation is the single source of facing.
  assert.match(src, /rec\.mesh\.rotation\.y = u\.facing;/);
});
