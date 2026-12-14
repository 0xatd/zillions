import assert from 'node:assert/strict';
import test from 'node:test';
import '../scripts/resolve-three.mjs';

const { Color, InstancedMesh } = await import('three');
const { compileBattlefield } = await import('../src/field-warmup.js');

function field(post = 'full') {
  const batch = () => {
    const mesh = new InstancedMesh(undefined, undefined, 8);
    mesh.count = 0;
    return mesh;
  };
  const readBuffer = {}, original = {}, submissions = [];
  return {
    game:{ conquest:{} }, scene:{}, camera:{}, original, submissions,
    tacticalVisuals:{ preset:{ post }, composer:{ readBuffer } },
    horde:{ sets:{ post_walker:{ meshes:[batch(),batch()] }, walker:{ meshes:[batch()] } } },
    barFg:batch(), corpseMesh:batch(),
    _ensureProjectiles() {
      this._projCore ??= batch();
      this._projTrail ??= batch();
    },
    renderer:{
      active:original,
      getRenderTarget() { return this.active; },
      setRenderTarget(target) { this.active = target; },
      compileAsync(scene,camera) {
        submissions.push({ scene, camera, target:this.active });
        return Promise.resolve(scene);
      },
    },
  };
}

test('High prepares the first fight in the compositor buffer and restores the current target immediately', async () => {
  const app = field();
  const pending = compileBattlefield(app);
  assert.equal(app.renderer.active,app.original);
  assert.equal(app.submissions[0].target,app.tacticalVisuals.composer.readBuffer);
  assert.equal(await pending,app.scene);
  const pools = [app.corpseMesh,app.barFg,app._projCore,app._projTrail,...app.horde.sets.post_walker.meshes];
  for (const mesh of pools) {
    assert.ok(mesh.instanceColor);
    assert.equal(mesh.count,0);
  }
  assert.equal(app.horde.sets.walker.meshes[0].instanceColor,null);
  const existing = app.barFg.instanceColor;
  app.barFg.count = 1;
  app.barFg.setColorAt(0,new Color(0xe12345));
  await compileBattlefield(app);
  const tint = new Color();
  app.barFg.getColorAt(0,tint);
  assert.equal(tint.getHex(),0xe12345);
  assert.equal(app.barFg.instanceColor,existing);
  assert.equal(app.barFg.count,1);
});

test('a failed shader submission restores the previous target', () => {
  const app = field();
  app.renderer.compileAsync = () => { throw Error('submission failed'); };
  assert.throws(()=>compileBattlefield(app),/submission failed/);
  assert.equal(app.renderer.active,app.original);
});

test('the direct renderer keeps its target, and other modes keep their pools untouched', async () => {
  const direct = field('none');
  await compileBattlefield(direct);
  assert.equal(direct.submissions[0].target,direct.original);
  assert.ok(direct.barFg.instanceColor);
  const siege = field();
  siege.game.conquest = null;
  await compileBattlefield(siege);
  assert.equal(siege.submissions[0].target,siege.original);
  assert.equal(siege._projCore,undefined);
  assert.equal(siege.barFg.instanceColor,null);
});
