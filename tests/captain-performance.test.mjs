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

test('Fen sinks into the draw, lets the hand pass the cheek and springs clear on Windstep', t=>{
  const fen=captain(t,'sniper');
  const ready=point(fen,'pelvis');
  fen.pose({charge:.42});
  assert.ok(point(fen,'pelvis').y<ready.y-.115);
  fen.pose({charge:1});
  const grip=point(fen,'hand_r'), aim=point(fen,'socket_muzzle');
  fen.pose({recovery:.72});
  assert.ok(point(fen,'hand_r').z<grip.z-.17);
  assert.ok(point(fen,'socket_muzzle').distanceTo(aim)<.12);
  fen.pose({skill:'shrapnel',cast:.68});
  assert.ok(point(fen,'socket_muzzle').y>aim.y+.3);
  assert.ok(part(fen,'nocked_arrow').getWorldDirection(new THREE.Vector3()).y>.4);
  fen.pose({skill:'windstep',cast:.55});
  for(const name of ['foot_r','foot_l']) assert.ok(point(fen,name).y>.265);
  fen.pose({hit:.71});
  assert.ok(point(fen,'head').x<-.14);
  assert.ok(point(fen,'hand_r').y>1.29);
});

test('Pell braces behind the shield and carries the swing past the mark without moving his feet', t=>{
  const pell=captain(t,'turtle');
  const shield=point(pell,'heater'), heel=point(pell,'foot_r');
  pell.pose({hit:.71});
  assert.ok(point(pell,'heater').x<shield.x-.195);
  assert.ok(point(pell,'heater').y>shield.y+.165);
  pell.pose({charge:.47});
  const load=point(pell,'pelvis');
  const blade=point(pell,'socket_muzzle').sub(point(pell,'hand_r'));
  // From the North approach the raised blade used to point straight
  // into the camera and disappear behind the pauldron.
  const yaw=2.636;
  assert.ok(Math.cos(yaw)*blade.x+Math.sin(yaw)*blade.z>.48);
  pell.pose({recovery:.86});
  const released=point(pell,'socket_muzzle');
  assert.ok(released.z>1.76);
  pell.pose({recovery:.59});
  assert.ok(point(pell,'socket_muzzle').x>released.x+.36);
  assert.ok(point(pell,'pelvis').x>load.x+.14);
  assert.ok(point(pell,'foot_r').distanceTo(heel)<1e-6);
});

test('Vesper folds and flares on every attack regardless of wingbeat, then winds her thread back in', t=>{
  const actor=captain(t,'vesper');
  const spread=()=>part(actor,'upper_wing_l').rotation.y;
  for(const time of [.01,.24,.53,.79]) {
    actor.pose({time,charge:.361});
    const folded=spread(), high=point(actor,'pelvis').y;
    actor.pose({time,recovery:.86});
    assert.ok(folded>spread()+.62);
    assert.ok(point(actor,'pelvis').y<high-.135);
    const out=point(actor,'socket_muzzle');
    actor.pose({time,recovery:.48});
    assert.ok(point(actor,'socket_muzzle').x<out.x-.325);
  }
  const span=()=>point(actor,'hand_l').distanceTo(point(actor,'hand_r'));
  actor.pose({hit:.71});
  const tucked=span();
  actor.pose({});
  assert.ok(span()>tucked+.244);
  actor.pose({skill:'moon_stitch',cast:.78});
  const star=point(actor,'socket_ability');
  actor.pose({skill:'moon_stitch',cast:.51});
  assert.ok(point(actor,'socket_ability').x>star.x+.226);
  actor.pose({skill:'moonwake',cast:.51});
  assert.ok(span()>1.38);
  actor.pose({skill:'silk_stream',cast:.51});
  assert.ok(point(actor,'socket_ability').z>.83);
});

test('a hit on a banked pursuit keeps the grip within reach through the draw and release', t=>{
  for(const key of trio) {
    const actor=captain(t,key);
    for(const bank of [-.18,.18]) {
      for(let i=0;i<=36;i++) {
        const swing=i<18 ? {charge:i/18} : {recovery:1-(i-18)/18};
        actor.pose({move:1,time:i/60,phase:.24+i/34,bank,hit:.71,...swing});
        for(const name of ['forearm_l','forearm_r']) assert.ok(part(actor,name).scale.y<1.005,key+' '+name);
      }
    }
  }
});

test('the last stagger, shield plant and wingbeat settle into a motionless fall', t=>{
  for(const key of trio) {
    const actor=captain(t,key);
    actor.pose({charge:.55,time:27});
    actor.pose({down:.329,fromLastPose:true,time:27.25});
    if(key==='sniper') {
      assert.ok(point(actor,'head').x<-.3);
      assert.ok(point(actor,'hand_r').x>-.28);
    } else if(key==='turtle') {
      const tip=part(actor,'heater').localToWorld(new THREE.Vector3(0,-.643,.123));
      assert.ok(tip.y>0 && tip.y<.017);
    } else {
      assert.ok(part(actor,'upper_wing_l').rotation.y>.68);
      assert.ok(point(actor,'head').y>1.71);
    }
    actor.pose({down:1,time:28});
    const surfaces=actor.node.children.filter(o=>o.isMesh).map(o=>o.geometry.attributes.position.array);
    const settled=surfaces.map(a=>a.slice());
    actor.pose({down:1,time:29});
    for(const [i,a] of surfaces.entries()) assert.ok(a.every((x,j)=>x===settled[i][j]),key);
  }
});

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
