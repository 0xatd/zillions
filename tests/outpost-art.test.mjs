import test from 'node:test';
import assert from 'node:assert/strict';
import '../scripts/resolve-three.mjs';
const { Group, Box3 } = await import('three');
const { syncPostUpgrade } = await import('../src/outpost-art.js');

test('new outposts match the finish of the rest of the field on each tier', () => {
  for (const kind of ['camp','spring']) {
    for (const pbr of [false,true]) {
      const view = { group:new Group() };
      syncPostUpgrade(view,{ owner:0, id:0, outpost:{ kind } },0,0,true,pbr);
      const { material } = view.group.children[0];
      assert.equal(material.type,pbr ? 'MeshStandardMaterial' : 'MeshLambertMaterial');
      assert.ok(material.vertexColors);
    }
  }
});

test('Outposts stay outside the ring, reuse their geometry and respect still mode', () => {
  const view = { group:new Group() }, site = { owner:1, id:2 };
  const visible = () => view.group.children.filter(mesh => mesh.visible);
  const sync = (team, time = 1, still = false) => syncPostUpgrade(view, site, team, time, still);
  sync(1);
  assert.equal(view.group.children.length,0);
  for (const kind of ['camp','spring']) {
    site.outpost = { kind };
    sync(1);
    const [prop] = visible();
    assert.equal(prop.name, 'post-' + kind);
    assert.equal(visible().length,1);
    const bounds = new Box3().setFromObject(prop);
    assert.ok(Math.hypot(bounds.max.x,bounds.min.z) > 4.5 && bounds.max.y < 2.4 && bounds.min.y >= -.21);
    assert.ok(prop.geometry.index.count < 6000);
    for (const attribute of Object.values(prop.geometry.attributes)) {
      assert.ok(attribute.array.every(Number.isFinite));
    }
    if (kind === 'spring') {
      const gem = prop.getObjectByName('spring-crystal');
      sync(1,1,true);
      const height = gem.position.y, glow = gem.material.emissiveIntensity;
      sync(1,2,true);
      assert.equal(gem.position.y,height);
      assert.equal(gem.rotation.y,0);
      sync(1,3);
      assert.notEqual(gem.position.y,height);
      site.contested = true;
      sync(1,4);
      assert.ok(gem.material.emissiveIntensity < glow);
      delete site.contested;
    }
    sync(0);
    assert.equal(visible().length,1);
    assert.notEqual(visible()[0],prop);
    sync(1);
    assert.equal(visible()[0],prop);
    delete site.outpost;
    sync(1);
    assert.equal(visible().length,0);
  }
  assert.equal(view.group.children.length,4);
});
