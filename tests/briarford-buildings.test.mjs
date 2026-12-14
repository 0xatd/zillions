import assert from 'node:assert/strict';
import test from 'node:test';
import '../scripts/resolve-three.mjs';

const { Box3, Raycaster, Vector3 }=await import('three');
const { briarfordBuilding }=await import('../src/briarford-art.js');

const pieces=[
  ['hq',5,1,2,5000],['tower',2,1,2,1000],
  ['camp_militia',2,1,1,1000],['camp_militia',2,2,1,1300],
];

test('Briarford structures stay pickable inside their real plots, for either army',()=>{
  for(const [kind,size,plotTier,draws,limit] of pieces) for(const cx of [10.5,69.5]) {
    const plot=Object.freeze({kind,size,plotTier,cx});
    const mesh=briarfordBuilding(plot,cx>40);
    mesh.updateMatrixWorld();
    let calls=0, triangles=0;
    mesh.traverse(o=>{
      if(!o.isMesh) return;
      calls++;
      triangles+=o.geometry.index.count/3;
      for(const attr of Object.values(o.geometry.attributes)) assert.ok(attr.array.every(Number.isFinite));
    });
    assert.equal(calls,draws);
    assert.ok(triangles>0 && triangles<limit);
    const box=new Box3().setFromObject(mesh);
    for(const axis of ['x','z']) {
      assert.ok(box.max[axis]<=size*.5 && box.min[axis]>=-size*.5,`${kind} overhang on ${axis}`);
    }
    const ray=new Raycaster(new Vector3(0,14,0),new Vector3(0,-1,0));
    assert.ok(ray.intersectObject(mesh,true).length);
  }
});

test('team cloth follows the viewer, the crystal can turn and the camp gets a taller profile',()=>{
  const plot={kind:'hq',cx:69.5,size:5};
  const allied=briarfordBuilding(plot,false), enemy=briarfordBuilding(plot,true);
  assert.deepEqual(allied.geometry.attributes.position.array,enemy.geometry.attributes.position.array);
  assert.notDeepEqual(allied.geometry.attributes.color.array,enemy.geometry.attributes.color.array);
  const crystal=briarfordBuilding({kind:'tower'},false).userData.head;
  assert.equal(crystal.name,'briarford-crystal');
  const camp=plotTier=>new Box3().setFromObject(briarfordBuilding({kind:'camp_militia',plotTier},false));
  assert.ok(camp(2).max.y>camp(1).max.y+.5);
});
