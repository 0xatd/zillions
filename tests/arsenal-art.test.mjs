import test from 'node:test';
import assert from 'node:assert/strict';
await import('../scripts/resolve-three.mjs');
const { Box3, Matrix4, Scene, Vector3 } = await import('three');
const { animateArsenal, arsenalHeight, buildArsenalModel } = await import('../src/arsenal-art.js');
const { buildBuildingMesh } = await import('../src/building-art.js');
const { HordeArt } = await import('../src/horde-art.js');
const { UnitImpostors } = await import('../src/unit-impostors.js');

test('arsenal models retain unique silhouettes, a weapon socket and shared geometry', () => {
  const bounds = new Set();
  for (const key of ['scout_jeep', 'siege_tank', 'gunship', 'anti_air', 'strike_plane']) {
    const actor = { key, def: { air: key === 'gunship' || key === 'strike_plane', color: 0x77aad3 } };
    const a = buildArsenalModel(actor);
    const b = buildArsenalModel(actor);
    assert.equal(a.node.position.y, arsenalHeight(actor));
    assert.ok(a.muzzle, key + ' muzzle socket');
    let calls = 0;
    let triangles = 0;
    a.node.traverse(part => {
      if (!part.isMesh) return;
      calls++;
      triangles += (part.geometry.attributes.position.count / 3) * (part.count ?? 1);
      assert.equal(part.geometry, b.node.getObjectByName(part.name).geometry, key + ' immutable part');
      assert.ok(part.geometry.userData.kitShared);
    });
    assert.ok(calls <= 6, key + ' draw budget');
    assert.ok(triangles <= 1000, key + ' triangle budget');
    const size = new Box3().setFromObject(a.node).getSize(new Vector3()).toArray();
    assert.ok(size.every(Number.isFinite));
    bounds.add(size.map(n => Math.round(n * 10)).join('x'));
  }
  assert.equal(bounds.size, 5);
});

test('arsenal cues animate steering, recoil, flight and upgrades without mutating actors', () => {
  const actor = {
    key: 'scout_jeep', id: 3, x: 1, z: 1, facing: 0, moving: true, rosterUpgrade: 'sensors', def: {},
  };
  const scout = buildArsenalModel(actor);
  const frozen = Object.freeze(actor);
  animateArsenal(scout, frozen, { time: 1, dt: 0.16, attack: 0.7, hit: 0.5 });
  assert.ok(scout.wheels[0].wheel.rotation.x > 0);
  assert.ok(scout.radar.rotation.y > 0);
  assert.ok(scout.gun.position.z < scout.restGunZ);
  assert.equal(scout.upgrade.visible, true);

  const flying = { ...actor, key: 'gunship', moving: false, def: { air: true, airHeight: 3.2 } };
  const gunship = buildArsenalModel(flying);
  assert.equal(gunship.node.position.y, 3.2);
  animateArsenal(gunship, { ...flying, dead: true }, { time: 2, dt: 0.2, attack: 0, hit: 0.2 });
  assert.ok(gunship.node.position.y < 3.2);
  assert.ok(gunship.node.rotation.z < 0);
});

test('specialist horde renders within the instancing budget and flaps both wings', () => {
  const scene = new Scene();
  const horde = new HordeArt(scene, 4);
  try {
    for (const key of ['breaker', 'brood', 'spore']) {
      const { meshes } = horde.sets[key];
      assert.ok(meshes.reduce((n, mesh) => n + mesh.geometry.attributes.position.count / 3, 0) <= 1600);
      horde.write(key, 0, 1, 0, 0, 0, 0, 1, 1, 1, 0.1, 0.1, 0, { r: 1, g: 1, b: 1 }, 0xdd4433, 0.5);
    }
    horde.commit();
    const { arms, otherWing } = horde.sets.brood;
    assert.equal(arms.count, 1);
    assert.equal(otherWing.count, 1);
    const left = new Matrix4(), right = new Matrix4();
    arms.getMatrixAt(0, left);
    otherWing.getMatrixAt(0, right);
    assert.notEqual(left.elements[1], 0);
    assert.equal(left.elements[1], -right.elements[1]);
  } finally {
    horde.dispose();
  }
  assert.equal(scene.children.length, 0);
});

test('arsenal production tiers have their own grounded models and grow vertically', () => {
  for (const kind of ['motor_pool', 'airfield']) {
    const heights = [];
    for (const plotTier of [1, 2, 3]) {
      const mesh = buildBuildingMesh({ kind, plotTier, cx: 0, cz: 0, x: 0, z: 0, size: 2 });
      assert.equal(mesh.name, kind);
      const box = new Box3().setFromObject(mesh);
      heights.push(box.max.y);
      assert.ok(box.min.y < 0.09);
      assert.ok(box.max.y < 2.5);
    }
    assert.ok(heights[0] < heights[1] && heights[1] < heights[2], heights.join(' < '));
    const pad = { kind, plotTier: 1, cx: 0, cz: 0, x: 0, z: 0, size: 2 };
    assert.equal(buildBuildingMesh(pad, { frontage: [3, 0] }).rotation.y, Math.PI / 2);
    assert.equal(buildBuildingMesh(pad, { frontage: [0, -3] }).rotation.y, Math.PI);
  }
});


test('distant hardware keeps separate silhouettes in low-cost instance batches', () => {
  const scene = new Scene();
  const impostors = new UnitImpostors(scene, 6);
  impostors.begin();
  for (const key of ['scout_jeep', 'siege_tank', 'gunship', 'anti_air', 'strike_plane', 'breaker', 'brood', 'spore', 'walker']) {
    impostors.write(0, key === 'gunship' ? 3.2 : 0, 0, 0, 1, 1, 1, 0xff00ff, key);
    impostors.write(1, 0, 0, 0, 1, 1, 1, 0xff00ff, key);
  }
  impostors.commit();
  assert.equal(impostors.batches.size, 9);
  for (const { mesh } of impostors.batches.values()) {
    assert.equal(mesh.count, 2);
    assert.ok(mesh.geometry.attributes.position.count / 3 < 260);
  }
  const matrix = new Matrix4();
  const gunship = impostors.batches.get('gunship').mesh;
  gunship.getMatrixAt(0, matrix);
  assert.ok(Math.abs(matrix.elements[13] - 3.2) < 1e-6);
  impostors.begin();
  impostors.commit();
  assert.equal(gunship.count, 0);
  impostors.dispose();
  assert.equal(scene.children.length, 0);
});
