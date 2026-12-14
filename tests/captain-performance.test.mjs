import test from 'node:test';
import assert from 'node:assert/strict';
import '../scripts/resolve-three.mjs';

const THREE = await import('three');
const { briarfordUnit } = await import('../src/briarford-art.js');
const { stageFit } = await import('../src/hero-stage.js');
const { disposePresentationMaterial } = await import('../src/presentation.js');

const trio = ['sniper','turtle','vesper'];
const part = (actor,name) => actor.node.getObjectByName(name);
const point = (actor,name) => part(actor,name).getWorldPosition(new THREE.Vector3());
function captain(t,key) {
  const actor=briarfordUnit({hero:true,key});
  t.after(()=>actor.node.traverse(mesh=>{
    if (!mesh.isMesh) return;
    mesh.geometry.dispose();
    disposePresentationMaterial(mesh.material);
  }));
  return actor;
}

test('Fen greets the wagons, Pell bows behind his shield and Vesper opens the silver thread', t=>{
  const fen=captain(t,'sniper');
  fen.pose({triumph:.49});
  const salute=point(fen,'hand_r');
  assert.ok(salute.distanceTo(point(fen,'eye_r'))<.36);
  fen.pose({triumph:1});
  assert.ok(point(fen,'hand_r').x<salute.x-.31);
  assert.ok(point(fen,'hand_r').y>point(fen,'eye_r').y);
  assert.ok(part(fen,'knuckle_r_1').rotation.y<-.95);
  assert.ok(part(fen,'nocked_arrow').scale.x<.01);

  const pell=captain(t,'turtle');
  pell.pose({triumph:.29});
  const bow=point(pell,'head'), shield=point(pell,'heater');
  pell.pose({triumph:1});
  assert.ok(point(pell,'head').y>bow.y+.11);
  assert.ok(point(pell,'heater').x>shield.x+.41);
  assert.ok(point(pell,'socket_muzzle').y>point(pell,'head').y+.78);

  const vesper=captain(t,'vesper');
  const span=()=>point(vesper,'hand_l').distanceTo(point(vesper,'hand_r'));
  vesper.pose({triumph:.26});
  const gathered=span(), low=point(vesper,'pelvis');
  vesper.pose({triumph:1});
  assert.ok(span()>gathered+.95);
  assert.ok(point(vesper,'pelvis').y>low.y+.17);
  const tip=part(vesper,'thread_7').localToWorld(new THREE.Vector3(0,1,0));
  assert.ok(tip.distanceTo(point(vesper,'socket_ability'))<1e-6);
});

test('salutes stay in the Hall frame through a full turn and have a still reduced-motion endpoint', t=>{
  for(const key of trio) {
    const actor=captain(t,key);
    const {frame}=stageFit(actor.node,key);
    const narrow=frame(.52,0), side=frame(.52,Math.PI/2), wide=frame(2,0);
    const surfaces=actor.node.children.filter(o=>o.isMesh).map(o=>o.geometry.attributes.position.array);
    const k=actor.node.scale.x;
    for(let i=0;i<=30;i++) {
      actor.pose({triumph:Math.min(1,i/22),time:i/20});
      for(const name of ['forearm_l','forearm_r']) assert.ok(part(actor,name).scale.y<1.005,key);
      let width=0, rise=0;
      for(const a of surfaces) for(let j=0;j<a.length;j+=3) {
        const x=k*a[j], y=k*a[j+1], z=k*a[j+2];
        width=Math.max(width,(x-narrow.shift)**2+(z-side.shift)**2);
        rise=Math.max(rise,Math.abs(y-wide.center)*11+1.8*Math.sqrt(x*x+z*z));
      }
      assert.ok(Math.sqrt(width)<narrow.half*.52,key);
      assert.ok(rise<wide.half*Math.hypot(11,1.8),key);
    }
    const sample=state=>{
      actor.pose({...state,reduced:true});
      return ['head','hand_r','hand_l'].map(name=>point(actor,name).toArray());
    };
    assert.deepEqual(sample({triumph:.05}),sample({triumph:1}),key);
    assert.deepEqual(sample({triumph:1,down:.3}),sample({down:.3}),key);
    assert.deepEqual(sample({triumph:0}),sample({}),key);
  }
});
