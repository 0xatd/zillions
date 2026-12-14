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

test('a respawning hero gets an opening through nearby walls, never through the far Keep',async()=>{
  const { syncStructureSight }=await import('../src/briarford-clearance.js');
  const { dressMaterial }=await import('../src/presentation.js');
  const hero={x:10,z:37.85,id:1000};
  const model={visible:true,position:new Vector3(10.5,.45,37.85)};
  const records=[10.5,69.5].map(cx=>{
    const b={kind:'hq',size:5,cx,cz:40.5};
    return {mesh:briarfordBuilding(b,cx>40),b,healthHeight:8.14};
  });
  const app={game:{heroes:[hero]},myPlayer:0,unitMeshes:new Map([[hero.id,{mesh:model}]]),
    buildingMeshes:new Map(records.map((rec,i)=>[i,rec]))};
  const [west,east]=records.map(({mesh})=>mesh.userData.keepViewer);
  syncStructureSight(app);
  assert.equal(west.w,1);
  assert.equal(west.x,model.position.x);
  assert.equal(east.w,0);
  for (const quality of [false,true]) {
    records[0].mesh.traverse(o=>{
      const shader={uniforms:{},vertexShader:'#include <project_vertex>',fragmentShader:'#include <clipping_planes_fragment>'};
      dressMaterial(o.material,quality).onBeforeCompile(shader);
      assert.equal(shader.uniforms.keepViewer.value,west);
      assert.match(shader.fragmentShader,/discard/);
    });
  }
  model.position.x=70;
  syncStructureSight(app);
  assert.equal(west.w,0);
  assert.equal(east.w,1);
  hero.dead=true;
  syncStructureSight(app);
  assert.equal(east.w,0);
  hero.dead=false;
  app.mpRole='spectator';
  syncStructureSight(app);
  assert.equal(east.w,0);
  app.mpRole=null;
  model.position.z=44;
  syncStructureSight(app);
  assert.equal(east.w,0);
});

test('Keep approaches are mirrored, below contact shadows and share one draw',async()=>{
  const { courtyards }=await import('../src/briarford-ground.js');
  const groundY=(x,z)=>.09*(x+z);
  const sites=[{x:10.5,z:40.5},{x:69.5,z:40.5}];
  const paving=courtyards({size:80,sites,groundY});
  assert.equal(paving.children.length,0);
  const p=paving.geometry.attributes.position;
  assert.ok(p.count>0 && p.count<3*2000);
  for(let i=0;i<p.count/2;i++) {
    const other=i+p.count/2;
    assert.ok(Math.abs(p.getX(i)+p.getX(other)-80)<1e-5);
    assert.equal(p.getZ(i),p.getZ(other));
    const lift=p.getY(i)-groundY(p.getX(i),p.getZ(i));
    assert.ok(lift>0 && lift<.066);
  }
});
