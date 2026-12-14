import test from 'node:test';
import assert from 'node:assert/strict';
import '../scripts/resolve-three.mjs';
const THREE = await import('three');
const { briarfordUnit } = await import('../src/briarford-art.js');
const { dressObject, disposePresentationMaterial } = await import('../src/presentation.js');

const { advanceAttackPose, advanceHeroLocomotion } = await import('../src/hero-locomotion.js');
const { captains } = await import('../src/captains/roster.js');
const roster = Object.keys(captains);
const part = (actor, name) => actor.node.getObjectByName(name);
const point = (actor, name) => part(actor, name).getWorldPosition(new THREE.Vector3());

function dispose(node) {
  node.traverse(o => {
    if (!o.isMesh) return;
    o.geometry.dispose();
    disposePresentationMaterial(o.material);
  });
}

test('every moving captain lowers a cancelled draw and finishes a released strike without snapping to rest', () => {
  const distance = (a,b) => Math.hypot(...a.map((p,i) => p.distanceTo(b[i])));
  for (const key of roster) {
    const actor = briarfordUnit({ key, hero:true });
    // Hold the stride and time constant to isolate the upper-body motion.
    const sample = pose => {
      actor.pose({ move:1, phase:.22, ...pose });
      return ['hand_r','hand_l','socket_muzzle'].map(name => point(actor,name));
    };
    const ready = sample({});
    for (const unit of [{ attack:{ duration:.25,t:.10 } }, { attackRecovery:.207 }]) {
      let swing = advanceAttackPose(null,unit,1/30);
      const before = sample(swing);
      const full = distance(before,ready);
      assert.ok(full > .20,key + ' shows the strike while running');
      swing = advanceAttackPose(swing,{},1/30);
      const after = sample(swing);
      assert.ok(distance(before,after) < full * .60,key + ' moved straight to rest');
      assert.ok(distance(before,after) > .01,key + ' froze its swing');
      swing = advanceAttackPose(swing,{},.25);
      assert.equal(swing,null);
      assert.ok(distance(ready,sample(swing)) < 1e-6,key + ' kept a stale pose');
    }
    dispose(actor.node);
  }
});

test('Briarford captains retain their grips, limits and moving surfaces across quality changes', () => {
  assert.deepEqual([...roster].sort(), [
    'aaron','alexander','axe','corvin','danny','draco','iska','john','kesh','lina',
    'nightshed','rowan','scott','sniper','sven','tiger','torren','turtle','tynor','vesper',
  ]);
  for (const key of roster) {
    const actor = briarfordUnit(Object.freeze({ key, hero: true }), false);
    assert.equal(actor.kind, 'briarford');
    assert.equal(actor.node.name, 'asset_root');
    for (const name of ['body','arm_l','arm_r','leg_l','leg_r','weapon','socket_muzzle','socket_ability']) {
      assert.ok(part(actor, name), key + ' missing ' + name);
    }
    const surfaces = actor.node.children.filter(o => o.isMesh);
    const triangles = surfaces.reduce((sum, o) => sum + o.geometry.index.count / 3, 0);
    assert.ok(triangles <= 8000, key + ' has ' + triangles + ' triangles');
    assert.ok(surfaces.length <= 4 && surfaces.length > 0);
    const geometry = surfaces.map(o => o.geometry);
    const idle = geometry[0].attributes.position.array.slice();
    const root = new THREE.Group();
    root.add(actor.node);
    root.position.set(41, .34, 13);
    root.rotation.y = 1.54;
    root.updateMatrixWorld();
    for (const pbr of [false, true, false]) {
      dressObject(actor.node, pbr);
      assert.equal(surfaces[0].material.isMeshStandardMaterial, pbr || undefined);
      for (const state of [
        { move: 1, phase: .84 }, { charge: 1 }, { recovery: .7 },
        { cast: .6 }, { hit: .7 }, { down: .91 }, { move: .7, reduced: true },
      ]) {
        actor.pose(state);
        assert.notDeepEqual(geometry[0].attributes.position.array, idle);
        for (const g of geometry) {
          const { center, radius } = g.boundingSphere;
          const xyz=g.attributes.position.array;
          let farthest=0;
          for(let j=0; j<xyz.length; j+=3) {
            const x=xyz[j]-center.x, y=xyz[j+1]-center.y, z=xyz[j+2]-center.z;
            farthest=Math.max(farthest,x*x+y*y+z*z);
          }
          assert.ok(Number.isFinite(farthest) && farthest<=radius*radius,key+' render bounds');
          assert.ok(g.attributes.normal.array.every(Number.isFinite), key + ' normal');
        }
      }
    }
    actor.pose();
    // The local pose is recovered after a world-space parent transform.
    assert.ok(geometry[0].attributes.position.array.every((x,i) => Math.abs(x-idle[i]) < 1e-6),
      key + ' should return to rest');
    for (let i = 0; i < surfaces.length; i++) assert.equal(surfaces[i].geometry, geometry[i]);
    dispose(actor.node);
  }
});

test('Hall framing stays fixed through wide swings, raised hands and running poses', async () => {
  const { HEROES }=await import('../src/config.js');
  const { bannerHero }=await import('../src/briarford.js');
  const { stageFit }=await import('../src/hero-stage.js');
  const { previewClip, previewMotion }=await import('../src/hero-preview.js');
  for (const key of roster) {
    const actor=briarfordUnit({key,hero:true});
    const hero=bannerHero(HEROES[key]);
    const {frame}=stageFit(actor.node,key);
    const front=frame(.52,0), side=frame(.52,Math.PI/2), wide=frame(2,0);
    assert.equal(front.half,side.half);
    const surfaces=actor.node.children.filter(o=>o.isMesh).map(o=>o.geometry.attributes.position.array);
    const check=state=>{
      actor.pose(state);
      let radiusSq=0,rise=0;
      const k=actor.node.scale.x;
      for (const a of surfaces) for (let i=0; i<a.length; i+=3) {
        const x=a[i]*k, y=a[i+1]*k, z=a[i+2]*k;
        radiusSq=Math.max(radiusSq,(x-front.shift)**2+(z-side.shift)**2);
        // The orthographic camera sits 1.8 above and 11 behind its aim.
        rise=Math.max(rise,Math.abs(y-wide.center)*11+1.8*Math.sqrt(x*x+z*z));
      }
      assert.ok(Math.sqrt(radiusSq)<front.half*.52,key+' width '+JSON.stringify(state));
      assert.ok(rise<wide.half*Math.hypot(11,1.8),key+' height '+JSON.stringify(state));
    };
    for(const phase of [0,.21,.45,.77]) check({move:1,phase});
    for(const charge of [.58,.78,.95,1]) check({charge});
    for(const recovery of [.91,.72,.54,.34]) check({recovery});
    for(const ability of hero.abilities) {
      if(ability.passive) continue;
      const clip=previewClip(hero,'cast',ability.key);
      for(const t of [.24,.35,.43,.54,.73]) check(previewMotion(clip,t*clip.castDuration));
      if(clip.second) check(previewMotion(clip,clip.second+.22));
    }
    dispose(actor.node);
  }
});

test('Hooves, roots and short boots keep a support foot still at lane speed', () => {
  for (const key of ['rowan','torren','john','corvin','turtle','scott','axe']) {
    const actor=briarfordUnit({hero:true,key});
    const speed=key==='scott' ? 2 : 4;
    const dt=key==='john' || key==='torren' ? 1/30 : 1/60, scale=1.18;
    const strideLength=actor.strideLength*scale;
    const unit={def:{speed:4},moving:true,x:0,z:0,facing:0};
    let gait=null, last, count=0;
    for (let i=0;i<169;i++) {
      unit.z=speed*dt*i;
      gait=advanceHeroLocomotion(gait,unit,dt,{strideLength});
      if (i<60 || gait.phase<.115 || gait.phase>.35) { last=null; continue; }
      actor.pose({move:gait.blend,phase:gait.phase});
      const planted=point(actor,'foot_l').z*scale+unit.z;
      if (last!=null) {
        assert.ok(Math.abs(last-planted)<.001,key+' slides');
        count++;
      }
      last=planted;
    }
    assert.ok(count>10,key);
    dispose(actor.node);
  }
});

test('Turning through a hit leaves the next cast within reach of each shoulder', async () => {
  const { HEROES }=await import('../src/config.js');
  const { bannerHero }=await import('../src/briarford.js');
  const { previewClip, previewMotion }=await import('../src/hero-preview.js');
  for(const [key,skill,start] of [['rowan','wild_bloom',.625],['tiger','stillpoint',.625],
    ['tynor','phase_brake',.125],['turtle','fortify',.625]]){
    const actor=briarfordUnit({hero:true,key});
    const clip=previewClip(bannerHero(HEROES[key]),'cast',skill);
    for(let frame=0;frame<25;frame++){
      const t=frame/60;
      actor.pose({...previewMotion(clip,t),time:t,phase:start+1.91*t,move:1,
        hit:Math.max(0,1-t/.23),bank:-.2*Math.exp(-13*t)});
      for(const arm of ['forearm_l','forearm_r']) assert.ok(part(actor,arm).scale.y<1.005,key);
    }
    dispose(actor.node);
  }
});

test('Mantles carry a separate hem that trails the shoulder turn', () => {
  for(const key of ['draco','sven','sniper','torren','nightshed','turtle']) {
    const model=briarfordUnit({hero:true,key});
    const hem=part(model,'cloak_hem');
    assert.equal(hem.parent,part(model,'mantle'));
    model.pose({move:1,phase:0});
    const forward=hem.quaternion.clone();
    model.pose({move:1,phase:.5});
    assert.ok(hem.quaternion.angleTo(forward)>.15,key);
    model.pose({move:1,phase:0});
    assert.ok(hem.quaternion.angleTo(forward)<1e-6,key);
    dispose(model.node);
  }
});

test('Halvar plants the standard and commands through the full stride without stretching', () => {
  const actor=briarfordUnit({hero:true,key:'draco'});
  const base=point(actor,'ferrule');
  const fly=part(actor,'fly'), turn=fly.quaternion.clone();
  assert.ok(base.y>=0 && base.y<.016);
  actor.pose({time:1.24});
  assert.ok(point(actor,'ferrule').distanceTo(base)<.002);
  assert.ok(fly.quaternion.angleTo(turn)>.08);
  actor.pose({skill:'relay_field',cast:.79});
  assert.ok(point(actor,'ferrule').y>.22);
  actor.pose({skill:'relay_field',cast:.54});
  assert.ok(point(actor,'ferrule').distanceTo(base)<.012);
  for(const phase of [0,.21,.43,.67,.89]) {
    for(const skill of ['relay_step','relay_field','relief_column']) {
      actor.pose({skill,phase,move:1,cast:.56});
      for(const side of ['l','r']) assert.ok(part(actor,'forearm_'+side).scale.y<1.015);
    }
  }
  dispose(actor.node);
});

test('Casting palms fan four fingers and keep the thumbs on the outer edge', () => {
  const actor=briarfordUnit({hero:true,key:'iska'});
  for(const [suffix,s] of [['l',1],['r',-1]]) {
    actor.pose();
    const fingers=Array.from({length:4},(_,i)=>part(actor,'finger_'+suffix+'_'+i));
    const thumb=part(actor,'thumb_'+suffix);
    assert.ok(thumb.position.x*s>0);
    const spread=()=>Math.abs(fingers[0].rotation.y-fingers[3].rotation.y);
    const rest=spread();
    actor.pose({cast:.56,skill:'ice_break'});
    assert.ok(spread()>rest+.2);
    actor.pose({down:1});
    assert.ok(fingers[2].rotation.x < -.16);
  }
  dispose(actor.node);
});

test('Fen draws the string to his cheek and sights along his shot', () => {
  const actor = briarfordUnit({ hero: true, key: 'sniper' });
  actor.pose({ charge: 1 });
  const hand = point(actor, 'hand_r'), arrow = point(actor, 'nocked_arrow');
  assert.ok(hand.distanceTo(arrow) < .001);
  assert.ok(Math.abs(arrow.x - point(actor, 'eye_r').x) < .07);
  assert.ok(part(actor, 'nocked_arrow').getWorldDirection(new THREE.Vector3()).z > .998);
  for (const name of ['bowstring_top', 'bowstring_base']) assert.ok(point(actor, name).distanceTo(hand) < .001);
  for(const shot of [{charge:.47},{charge:.81},{channel:.65},{channel:1}]){
    actor.pose(shot);
    for(const end of ['top','base']){
      const wire=part(actor,'bowstring_'+end);
      const tip=wire.localToWorld(new THREE.Vector3(0,1,0));
      assert.ok(tip.distanceTo(point(actor,'tip_'+end)) < .001);
      assert.ok(point(actor,'bowstring_'+end).distanceTo(point(actor,'hand_r')) < .001);
    }
  }
  assert.ok(part(actor,'bow_top').rotation.x < -.06);
  actor.pose({ recovery: .98 });
  assert.ok(part(actor, 'nocked_arrow').scale.x < .01);
  assert.ok(hand.distanceTo(point(actor,'hand_r')) < .018);
  for(const cast of [.87,.66,.54,.37,.22,.14]){
    actor.pose({cast,skill:'windstep'});
    assert.ok(part(actor,'nocked_arrow').scale.x < .01);
    actor.pose({cast,skill:'shrapnel'});
    if(cast<.4) assert.ok(part(actor,'nocked_arrow').scale.x < .01);
  }
  dispose(actor.node);
});

test('Both marksmen maintain the sight line at speed and the bowstrings stay tied on impact', () => {
  for (const key of ['sniper','tynor']) {
    const actor=briarfordUnit({hero:true,key});
    for(let i=0;i<12;i++){
      actor.pose({charge:1,phase:i/12,time:i/24,move:1,bank:.16*Math.sin(i)});
      const nock=point(actor,'nocked_arrow');
      assert.ok(Math.abs(point(actor,'eye_r').x-nock.x)<.061,key);
      assert.ok(point(actor,'hand_r').distanceTo(nock)<.001,key);
    }
    for(const down of [.021,.08,.139,.201,.25]){
      actor.pose({fromLastPose:true,down});
      for(const end of ['top','base']){
        const wire=part(actor,'bowstring_'+end);
        const tip=wire.localToWorld(new THREE.Vector3(0,1,0));
        assert.ok(tip.distanceTo(point(actor,'tip_'+end))<.001,key);
      }
    }
    dispose(actor.node);
  }
});

test('Zarek turns the palm shard forward and arrests both satellites for Stillpoint', () => {
  const actor=briarfordUnit({hero:true,key:'tiger'});
  const crystal=part(actor,'lance');
  const direction=()=>crystal.localToWorld(new THREE.Vector3(0,1,0)).sub(point(actor,'lance')).normalize();
  assert.ok(direction().y>.99);
  actor.pose({charge:1});
  assert.ok(direction().z>.996);
  actor.pose({recovery:1});
  assert.ok(crystal.scale.y<.01);
  actor.pose({skill:'stillpoint',cast:.72,time:3});
  const a=point(actor,'spark_l'), b=point(actor,'spark_r');
  assert.ok(Math.abs(a.y-b.y)<.005);
  actor.pose({skill:'stillpoint',cast:.609,time:3.081});
  assert.ok(point(actor,'spark_l').distanceTo(a)<.001);
  assert.ok(point(actor,'spark_r').distanceTo(b)<.001);
  for(const phase of [0,.22,.43,.58,.75,.94]) {
    actor.pose({skill:'unmake',cast:.54,time:1,move:1,phase});
    assert.ok(part(actor,'forearm_r').scale.y<1.01);
    assert.ok(point(actor,'spark_r').y>point(actor,'head').y+.248);
    assert.ok(point(actor,'spark_l').y>point(actor,'head').y+.248);
  }
  dispose(actor.node);
});

test('A spell, a shield plant and a sword hit lead from their corresponding joint', () => {
  const mage = briarfordUnit({hero:true,key:'tiger'});
  const mageOrigin = point(mage,'socket_muzzle');
  mage.pose({charge:1});
  assert.ok(point(mage,'socket_muzzle').z > mageOrigin.z + .1);
  mage.pose({cast:.62,skill:'dread_well'});
  const pull=point(mage,'spark_r');
  mage.pose({cast:.62,skill:'unmake'});
  assert.ok(point(mage,'spark_r').y > pull.y + .19);
  dispose(mage.node);
  const guard=briarfordUnit({hero:true,key:'turtle'});
  const shield=point(guard,'socket_ability');
  guard.pose({cast:.62,skill:'bastion'});
  assert.ok(point(guard,'socket_ability').z > shield.z + .21);
  guard.pose({charge:1});
  assert.ok(point(guard,'socket_muzzle').z > 1.6);
  guard.pose({down:1});
  assert.ok(point(guard,'head').y < .53);
  assert.ok(point(guard,'socket_muzzle').x < -.46);
  dispose(guard.node);
});

test('Pell plants Iron Circle, opens Last Stand and leads Bastion without an elbow flip', () => {
  const actor=briarfordUnit({hero:true,key:'turtle'});
  const shield=part(actor,'heater'), arm=part(actor,'forearm_r');
  const pointAtFloor=()=>shield.localToWorld(new THREE.Vector3(0,-.643,.123));
  actor.pose({skill:'iron_circle',cast:.636});
  const low=pointAtFloor();
  assert.ok(low.y>0 && low.y<.017);
  actor.pose({skill:'iron_circle',cast:.58,time:2.1});
  assert.ok(pointAtFloor().distanceTo(low)<.003);
  actor.pose({skill:'fortify',cast:.61});
  assert.ok(pointAtFloor().x>low.x+.61);
  assert.ok(pointAtFloor().y>low.y+.55);
  let prev;
  for(let i=0;i<19;i++){
    const t=i/60;
    actor.pose({move:1,phase:.25+1.91*t,time:1.25+t,skill:'bastion',cast:1-t/.31});
    if(prev) assert.ok(prev.angleTo(arm.quaternion)<.64);
    prev=arm.quaternion.clone();
  }
  actor.pose({down:1});
  assert.ok(part(actor,'visor_l').scale.y<.005);
  dispose(actor.node);
});

test('Rowan spreads the boughs, Iska raises a blizzard and casts from moving ice', () => {
  const dryad=briarfordUnit({hero:true,key:'rowan'});
  const blossom=part(dryad,'branch_l').getObjectByName('bloom');
  const size=blossom.scale.x;
  const buds=part(dryad,'branch_l').children.filter(p=>p.name==='bloom');
  const tip=buds.reduce((a,b)=>a.position.x>b.position.x?a:b);
  dryad.pose({cast:.816,skill:'wild_bloom'});
  assert.ok(blossom.scale.x>tip.scale.x+.21,'the inner flowers open first');
  dryad.pose({cast:.54,skill:'thorn_seed'});
  const seed=point(dryad,'socket_muzzle');
  dryad.pose({cast:.54,skill:'wild_bloom'});
  assert.ok(point(dryad,'socket_muzzle').x < seed.x - .47);
  assert.ok(blossom.scale.x > size * 1.4);
  assert.ok(tip.scale.x > 1.4);
  assert.ok(part(dryad,'leaf_hem').scale.x>1.27);
  assert.equal(part(dryad,'leaf_skirt').scale.x,1);
  dryad.pose({cast:.54,skill:'heartwood'});
  assert.ok(point(dryad,'socket_ability').y > 1.71);
  dispose(dryad.node);

  const queen=briarfordUnit({hero:true,key:'iska'});
  const braid=part(queen,'rear_plait'),floe=part(queen,'ice_floe');
  const relaxed=braid.rotation.x;
  queen.pose({move:1,phase:.47,time:1.1});
  assert.ok(braid.rotation.x > relaxed+.27);
  assert.ok(floe.rotation.y > .32);
  const glide=point(queen,'head');
  const drift=part(queen,'rear_tassel').rotation.x;
  queen.pose({move:1,phase:.73,time:1.1});
  assert.ok(glide.distanceTo(point(queen,'head'))<1e-6,'the ice glide ignores walking phase');
  assert.ok(part(queen,'ice_wake').scale.x>.1);
  queen.pose({cast:.54,skill:'rime_lance'});
  assert.ok(part(queen,'ice_wake').scale.x<.01);
  assert.ok(point(queen,'socket_muzzle').z > 1.21);
  queen.pose({cast:.54,skill:'ice_break'});
  const smash=point(queen,'socket_ability');
  assert.ok(part(queen,'forearm_l').scale.y<1.01);
  queen.pose({cast:.54,skill:'whiteout'});
  assert.ok(Math.abs(part(queen,'rear_tassel').rotation.x-drift)>.08);
  assert.ok(point(queen,'socket_ability').y > smash.y + .45);
  queen.pose({down:1});
  assert.ok(floe.scale.x < .01);
  dispose(queen.node);
});

test('Capes gather at the floor and long grips settle beside a falling captain', () => {
  for (const key of roster) {
    const actor=briarfordUnit({hero:true,key});
    const surfaces=actor.node.children.filter(o=>o.isMesh);
    const frame=key==='axe' ? {cast:.51,skill:'counter_helix'} : {charge:1};
    actor.pose(frame);
    const live=point(actor,'socket_muzzle');
    actor.pose({down:.001,fromLastPose:true});
    assert.ok(live.distanceTo(point(actor,'socket_muzzle'))<.001,key+' resets before falling');
    actor.pose({down:.13,fromLastPose:true});
    if(key==='axe') assert.ok(part(actor,'head').getWorldDirection(new THREE.Vector3()).z<-.86);
    for (const down of [.27,.49,.58,.66,.79,.84,1]) {
      actor.pose({down,time:2.42});
      let low=Infinity;
      for (const mesh of surfaces) {
        const vertex=mesh.geometry.attributes.position.array;
        for (let i=1;i<vertex.length;i+=3) low=Math.min(low,vertex[i]);
      }
      assert.ok(low>-.046,key+' sinks below ground at '+down+' by '+(-low));
      for(const bone of ['arm_l','arm_r','forearm_l','forearm_r']) {
        assert.ok(part(actor,bone).scale.y<1.01,key+' stretches '+bone+' at '+down);
      }
    }
    dispose(actor.node);
  }
});

test('Corvin thrusts with one talon and crosses the pair at different heights in Dusk Fall', () => {
  const bird=briarfordUnit({hero:true,key:'corvin'});
  bird.pose({charge:1});
  assert.ok(point(bird,'socket_muzzle').z > 1.51);
  assert.ok(point(bird,'socket_ability').z < -.41);
  const floor=point(bird,'foot_r').y;
  bird.pose({cast:.8,skill:'dusk_fall'});
  assert.ok(point(bird,'foot_r').y>floor+.13,'the boots lift on the upward sweep');
  bird.pose({cast:1-.18/.46,skill:'dusk_fall'});
  assert.ok(point(bird,'socket_muzzle').x>.18 && point(bird,'socket_ability').x<-.18,
    'the talons cross at the delayed strike');
  bird.pose({cast:.51,skill:'dusk_fall'});
  const first=point(bird,'socket_muzzle'), second=point(bird,'socket_ability');
  assert.ok(first.x > .18 && second.x < -.18);
  assert.ok(second.y > first.y + .21);
  assert.ok(point(bird,'hand_r').distanceTo(point(bird,'hand_l')) > .5);
  bird.pose({cast:.51,skill:'wing_recall'});
  assert.ok(point(bird,'socket_ability').z > 1.1);
  // Moving into the cut used to flip the right forearm in one frame.
  // Sample both windups, retaining enough time to see the full release.
  for(const skill of ['attack','raven_step']) {
    const joint=part(bird,'forearm_'+(skill==='attack'?'r':'l'));
    const last=joint.quaternion.clone();
    for(let frame=0;frame<11;frame++) {
      const t=frame/60, phase=(skill==='attack'?.25:0)+1.91*t;
      const swing=skill==='attack'?{charge:Math.min(1,t/.14)}:{cast:1-t/.31};
      bird.pose({time:t,move:1,phase,skill,...swing});
      if(frame) assert.ok(joint.quaternion.angleTo(last)<.67,skill+' wrist flip at '+frame);
      for(const side of ['r','l'])assert.ok(part(bird,'forearm_'+side).scale.y<1.01);
      last.copy(joint.quaternion);
    }
  }
  dispose(bird.node);
});

test('Torren guards first and slams the bell rim to floor height on delayed impact', () => {
  const ram=briarfordUnit({hero:true,key:'torren'});
  const beard=part(ram,'wool_beard');
  const jaw=beard.rotation.x;
  ram.pose({cast:.56,skill:'horn_rush'});
  assert.ok(beard.rotation.x > jaw + .18);
  ram.pose({cast:.56,skill:'iron_fleece'});
  assert.ok(point(ram,'socket_ability').z > 1.09);
  ram.pose({cast:.56,skill:'bell_quake'});
  assert.ok(point(ram,'socket_muzzle').y > 1.2);
  ram.pose({cast:.56,skill:'bell_quake_impact'});
  const bell=point(ram,'socket_muzzle');
  assert.ok(bell.z > 1.29 && bell.y > 0 && bell.y < .081);
  assert.ok(point(ram,'socket_ability').x > .66);
  const cup=part(ram,'bell');
  for(const phase of [0,.17,.49,.62,.81]) {
    ram.pose({move:1,phase,cast:.56,skill:'bell_quake_impact'});
    assert.ok(part(ram,'forearm_r').scale.y<1.01);
    assert.ok(part(ram,'forearm_l').scale.y<1.01);
    const lip=cup.localToWorld(new THREE.Vector3(0,.305,0));
    assert.ok(lip.y>=0 && lip.y<.014,'the actual bell lip meets the floor');
    for(const surface of ram.node.children.filter(node=>node.isMesh)){
      const positions=surface.geometry.attributes.position.array;
      for(let i=1;i<positions.length;i+=3) assert.ok(positions[i]>-.001);
    }
  }
  dispose(ram.node);
});

test('Vesper keeps her silk attached as her hands and four wings change pose', () => {
  const weaver=briarfordUnit({hero:true,key:'vesper'});
  const wing=part(weaver,'upper_wing_l');
  const lag=part(weaver,'lower_wing_l');
  weaver.pose({time:.254});
  const narrow=wing.rotation.y;
  weaver.pose({time:.764});
  assert.ok(narrow > wing.rotation.y + .5);
  assert.ok(lag.rotation.y > wing.rotation.y);
  for(const input of [
    {time:.13}, {move:1,phase:.87}, {charge:1}, {recovery:.41},
    {cast:.62,skill:'moon_stitch'}, {cast:.62,skill:'moonwake'}, {cast:.62,skill:'silk_stream'},
  ]) {
    weaver.pose(input);
    const tip=part(weaver,'thread_7').localToWorld(new THREE.Vector3(0,1,0));
    assert.ok(tip.distanceTo(point(weaver,'socket_ability')) < 1e-6);
    const first=point(weaver,'thread_0');
    const spindle=part(weaver,'weapon').localToWorld(new THREE.Vector3(0,.279,.126));
    assert.ok(first.distanceTo(spindle) < 1e-6);
  }
  const feather=part(weaver,'forewing_tip');
  weaver.pose({time:.09,phase:.21,move:1});
  const front=feather.rotation.y;
  const glide=point(weaver,'foot_l');
  weaver.pose({time:.09,phase:.47,move:1});
  assert.ok(glide.distanceTo(point(weaver,'foot_l'))<1e-6);
  weaver.pose({time:.52,phase:.47,move:1});
  assert.ok(Math.abs(feather.rotation.y-front)>.15);
  weaver.pose({time:.52,skill:'silk_stream',cast:.69});
  // A knockout during the cast preserves every link and its glint.
  weaver.pose({down:.144,fromLastPose:true});
  let last=part(weaver,'weapon').localToWorld(new THREE.Vector3(0,.279,.126));
  const glint=point(weaver,'silver_transfer');
  let nearest=Infinity;
  for(let i=0;i<8;i++) {
    const piece=part(weaver,'thread_'+i);
    const start=piece.getWorldPosition(new THREE.Vector3());
    assert.ok(last.distanceTo(start)<1e-6);
    last=piece.localToWorld(new THREE.Vector3(0,1,0));
    const closest=new THREE.Line3(start,last).closestPointToPoint(glint,true,new THREE.Vector3());
    nearest=Math.min(nearest,glint.distanceTo(closest));
  }
  assert.ok(last.distanceTo(point(weaver,'socket_ability'))<1e-6);
  assert.ok(nearest<1e-6);
  dispose(weaver.node);
});

test('Kesh swings with his tail, then breathes from the opening at his muzzle', () => {
  const lizard=briarfordUnit({hero:true,key:'kesh'});
  const tail=point(lizard,'tail_ember');
  const jaw=part(lizard,'jaw').rotation.x;
  const hand=part(lizard,'weapon');
  const finger=hand.getObjectByName('talon_2');
  const uncurled=finger.rotation.y;
  lizard.pose({charge:1});
  assert.ok(finger.rotation.y>uncurled+.12);
  assert.equal(part(lizard,'socket_muzzle').parent,hand.getObjectByName('talon_1'));
  assert.ok(point(lizard,'socket_muzzle').z > 1.55);
  const swept=point(lizard,'tail_ember');
  assert.ok(tail.distanceTo(swept) > .41);
  lizard.pose({recovery:1});
  assert.ok(swept.distanceTo(point(lizard,'tail_ember'))<1e-6);
  lizard.pose({cast:.56,skill:'cinder_fan'});
  assert.ok(part(lizard,'jaw').rotation.x > jaw + .62);
  assert.ok(point(lizard,'socket_ability').z > point(lizard,'head').z + .5);
  lizard.pose({cast:.56,skill:'kiln_heart'});
  const heart=point(lizard,'socket_chest');
  assert.ok(heart.y<point(lizard,'socket_ability').y-.23);
  assert.ok(heart.distanceTo(point(lizard,'heart_vent'))<.124);
  assert.ok(part(lizard,'heart_vent').scale.x>1);
  lizard.pose({cast:.56,skill:'caldera'});
  assert.ok(point(lizard,'hand_l').distanceTo(point(lizard,'hand_r')) > 1.44);
  dispose(lizard.node);
});

test('Earned traits wind silk, kindle scales and light the paired blades until spent', () => {
  for (const [key,trait,max,partName] of [
    ['vesper','threads',3,'silk_band_'], ['kesh','heat',4,'heat_'],
  ]) {
    const model=briarfordUnit({hero:true,key});
    for(let i=max;i>=0;i--) {
      const input=Object.freeze({[trait]:i});
      model.pose(input);
      for(let n=1;n<=max;n++) {
        assert.equal(part(model,partName+n).scale.y > .5,n<=i);
      }
    }
    dispose(model.node);
  }
  const raven=briarfordUnit({hero:true,key:'corvin'});
  raven.pose({sharp:true});
  assert.ok(part(raven,'sharp_quill').scale.x > .91);
  raven.pose();
  assert.ok(part(raven,'sharp_quill').scale.x < .02);
  dispose(raven.node);
});

test('Osric sights along his focus and releases his other hand to throw', () => {
  const model=briarfordUnit({hero:true,key:'alexander'});
  for(const input of [{}, {move:.8,phase:.58}, {charge:1}, {channel:1}, {recovery:.53}]) {
    model.pose(input);
    const rest=part(model,'weapon').localToWorld(new THREE.Vector3(.044,-.006,.447));
    assert.ok(rest.distanceTo(point(model,'hand_l')) < 1e-6);
    if(input.charge || input.channel) {
      const eye=point(model,'eye_r'), sight=point(model,'glass_sight');
      assert.ok(eye.z < sight.z);
      assert.ok(Math.hypot(eye.x-sight.x,eye.y-sight.y) < .001);
    }
  }
  model.pose({skill:'grenade',cast:.69});
  const rest=part(model,'weapon').localToWorld(new THREE.Vector3(.044,-.006,.447));
  assert.ok(rest.distanceTo(point(model,'hand_l')) > .49);
  assert.ok(part(model,'kickback_charge').scale.x > .7);
  model.pose({skill:'grenade',cast:.53});
  assert.ok(part(model,'kickback_charge').scale.x < .1);
  assert.ok(part(model,'knuckle_l_2').rotation.y > 1);
  model.pose({skill:'trueflight',cast:.63});
  assert.ok(part(model,'sun_bolt').scale.x < .02);
  dispose(model.node);
});

test('Osric tips the brim without flipping the wrist and clears his face on the Meridian release', () => {
  const actor=briarfordUnit({hero:true,key:'alexander'});
  const hand=part(actor,'hand_l'), fore=part(actor,'forearm_l');
  let priorHand=hand.quaternion.clone(), priorArm=fore.quaternion.clone();
  for(let frame=0;frame<=30;frame++) {
    const t=frame/30;
    actor.pose({skill:'glass_sight',cast:1-t,sightUp:Math.min(1,2*t)});
    assert.ok(priorHand.angleTo(hand.quaternion)<.56);
    assert.ok(priorArm.angleTo(fore.quaternion)<.41);
    if(t>.4 && t<.54) {
      const brim=point(actor,'salute');
      const finger=part(actor,'knuckle_l_3').localToWorld(new THREE.Vector3(-.095,0,-.038));
      assert.ok(finger.distanceTo(brim)<.065);
    }
    priorHand.copy(hand.quaternion);
    priorArm.copy(fore.quaternion);
  }
  const lens=part(actor,'glass_sight'), head=part(actor,'head');
  actor.pose({channel:1});
  const held=point(actor,'socket_muzzle');
  for(let frame=0;frame<=10;frame++) {
    actor.pose({skill:'meridian',recovery:1-.05*frame});
    const rear=lens.localToWorld(new THREE.Vector3(0,-.12,0));
    assert.ok(head.worldToLocal(rear).z>.26);
    assert.ok(fore.scale.y<1.02);
    if(frame===4) assert.ok(point(actor,'socket_muzzle').y>held.y+.21);
  }
  // Start moving through the release without separating either hand.
  for(let frame=0;frame<18;frame++){
    const t=frame/60;
    actor.pose({skill:'meridian',recovery:1-t/.31,move:1,time:t,phase:.885+1.91*t});
    const rest=part(actor,'weapon').localToWorld(new THREE.Vector3(.044,-.006,.447));
    assert.ok(rest.distanceTo(point(actor,'hand_l'))<1e-6);
    assert.ok(fore.scale.y<1.01);
  }
  dispose(actor.node);
});

test('Nix releases the attack and curse crescents from opposite hands', () => {
  const model=briarfordUnit({hero:true,key:'danny'});
  const right=part(model,'weapon'), left=part(model,'sister_moon');
  const fingers=part(model,'knuckle_r_1');
  model.pose({charge:.54});
  assert.ok(point(model,'socket_muzzle').y > point(model,'head').y);
  assert.equal(right.scale.x,1);
  model.pose({recovery:.92});
  assert.ok(right.scale.x < .01 && Math.abs(fingers.rotation.y) > 1);
  assert.equal(left.scale.x,1);
  model.pose({skill:'nightthorn',cast:.48});
  assert.ok(left.scale.x < .024);
  assert.equal(right.scale.x,1);
  model.pose({shroud:1});
  const sneak=point(model,'head').y;
  model.pose({ambush:true});
  assert.ok(sneak < point(model,'head').y-.061);
  assert.ok(part(model,'mark_l').scale.y >= 1);
  const fringe=part(model,'fringe'), rest=fringe.quaternion.clone();
  for(const skill of ['nightthorn','briar_snare','weave']) {
    model.pose({skill,cast:.53,move:1,phase:.12});
    assert.ok(fringe.quaternion.angleTo(rest)>.44);
    assert.ok(part(model,'forearm_l').scale.y<1.01);
    if(skill==='nightthorn')assert.ok(point(model,'socket_ability').z>1.13);
    if(skill==='briar_snare')assert.ok(point(model,'socket_ability').y<1);
    for(let frame=0;frame<=12;frame++) {
      model.pose({skill,cast:1-frame/12,move:1,phase:.75+frame/24});
      for(const side of [-1,1]) {
        const tip=left.localToWorld(new THREE.Vector3(0,.396*side,-.248));
        assert.ok(tip.distanceTo(point(model,'head'))>.36);
      }
    }
  }
  dispose(model.node);
});

test('Lorn draws with his right hand and casts his wards from the open grip', () => {
  const model=briarfordUnit({hero:true,key:'tynor'});
  const antler=part(model,'stag_light_l');
  model.pose({charge:.32});
  assert.ok(point(model,'bowstring_top').distanceTo(point(model,'hand_r')) < .015);
  model.pose({charge:1});
  assert.ok(point(model,'hand_r').distanceTo(point(model,'nocked_arrow')) < .001);
  assert.ok(part(model,'nocked_arrow').getWorldDirection(new THREE.Vector3()).z > .998);
  assert.ok(antler.scale.x > 1.1);
  const height=antler.scale.x;
  model.pose({recovery:1});
  assert.ok(Math.abs(antler.scale.x-height) < .001);
  for(const phase of [.1,.29,.55,.87]) {
    model.pose({charge:1,phase,move:1,time:phase*3});
    const arrow=point(model,'nocked_arrow');
    assert.ok(Math.abs(point(model,'eye_r').x-arrow.x)<.08);
    assert.ok(point(model,'hand_r').distanceTo(arrow)<.001);
    assert.ok(part(model,'forearm_l').scale.y<1.01);
  }
  model.pose({cast:.72,skill:'faultline'});
  assert.ok(part(model,'nocked_arrow').scale.x > .85);
  assert.ok(part(model,'nocked_arrow').getWorldDirection(new THREE.Vector3()).y < -.19);
  const anchor=point(model,'hand_r');
  for(const cast of [.66,.61,.58,.53]) {
    model.pose({cast,skill:'faultline'});
    assert.ok(point(model,'hand_r').z <= anchor.z+.006);
  }
  for(const cast of [.43,.32,.24,.1]) {
    model.pose({cast,skill:'faultline'});
    assert.ok(part(model,'nocked_arrow').scale.x < .01);
  }
  model.pose({cast:.6,skill:'phase_brake'});
  const low=point(model,'socket_ability');
  assert.ok(part(model,'hart_sigil').scale.x > .7);
  model.pose({cast:.6,skill:'compression_well'});
  assert.ok(point(model,'socket_ability').y > low.y + .51);
  dispose(model.node);
});

test('Mira keeps the heartfire upright and lights one ringlet per stack', () => {
  const model=briarfordUnit({hero:true,key:'lina'});
  const aim=point(model,'socket_muzzle');
  model.pose({charge:1});
  assert.ok(point(model,'socket_muzzle').z > aim.z+.34);
  model.pose({cast:.55,skill:'light_strike_array'});
  const low=point(model,'socket_ability');
  model.pose({cast:.55,skill:'laguna_blade'});
  assert.ok(point(model,'socket_ability').y > low.y+.91);
  for(let soul=7;soul>=0;soul--){
    model.pose({soul,time:soul*.538,move:1});
    for(let i=1;i<=7;i++) assert.equal(part(model,'kindled_'+i).scale.x > .9,soul>=i);
    const flame=point(model,'socket_muzzle').sub(point(model,'weapon')).normalize();
    assert.ok(flame.y > .999);
    for(let i=1;i<=soul;i++) assert.ok(part(model,'curl_'+i).quaternion
      .angleTo(part(model,'warm_curl_'+i).quaternion)<1e-6);
  }
  // A fully lit wreath has the shortest windup. The palm faces out
  // on release and the forearm stays continuous across the throw.
  const arm=part(model,'forearm_r'), last=arm.quaternion.clone();
  for(let frame=0;frame<=11;frame++) {
    const t=frame/60;
    model.pose({move:1,soul:7,time:t,phase:.875+1.91*t,charge:Math.min(1,t/.18)});
    if(frame)assert.ok(arm.quaternion.angleTo(last)<.676);
    last.copy(arm.quaternion);
  }
  assert.ok(point(model,'weapon').z>point(model,'hand_r').z+.18);
  model.pose({soul:7,down:.62});
  assert.ok(part(model,'kindled_1').scale.y<.01);
  dispose(model.node);
});

test('Sivra banks essence in the crook and plants its root for Soulbloom', () => {
  const model=briarfordUnit({hero:true,key:'nightshed'});
  for(let essence=0;essence<=6;essence++){
    model.pose({essence});
    for(let i=1;i<=6;i++) assert.equal(part(model,'essence_'+i).scale.x > .8, i<=essence);
  }
  model.pose({charge:1});
  assert.ok(point(model,'socket_muzzle').z > 1.62);
  model.pose({skill:'soulbloom',cast:.55});
  const ground=point(model,'root_tip');
  assert.ok(ground.y >= 0 && ground.y < .053);
  assert.ok(point(model,'socket_ability').y > 1.59);
  for(const cast of [.58,.55,.52]) {
    model.pose({cast,skill:'soulbloom'});
    assert.ok(point(model,'root_tip').distanceTo(ground)<.02);
  }
  model.pose({skill:'phase_brake',cast:.55,move:1});
  assert.ok(point(model,'socket_ability').z>.97);
  for(const phase of [.125,.25,.625,.875]){
    model.pose({skill:'faultline',move:1,phase,cast:.55});
    for(const side of ['l','r'])assert.ok(part(model,'forearm_'+side).scale.y<1.01);
  }
  dispose(model.node);
});

test('Eamon conducts from the wheel, then raises both wings for Choir', () => {
  const model=briarfordUnit({hero:true,key:'aaron'});
  const folded=part(model,'primaries_l').rotation.y;
  model.pose({charge:1});
  assert.ok(point(model,'socket_muzzle').z > 1.01);
  model.pose({cast:.57,skill:'still_ward'});
  const ward=point(model,'socket_ability');
  model.pose({cast:.57,skill:'summon'});
  assert.ok(point(model,'socket_ability').y > ward.y+.39);
  assert.ok(part(model,'luminous_halo').scale.x < .1);
  model.pose({cast:.57,skill:'mending_pulse'});
  const height=point(model,'hand_r').y;
  model.pose({cast:.57,skill:'choir'});
  assert.ok(part(model,'luminous_halo').scale.x > 1);
  assert.ok(part(model,'primaries_l').rotation.y < folded-.36);
  assert.ok(point(model,'hand_r').y > height+.48);
  const flight=part(model,'flight_l'), crest=flight.quaternion.clone();
  model.pose({move:1,phase:.5});
  assert.ok(flight.quaternion.angleTo(crest)>.22);
  for(const skill of ['summon','still_ward','mending_pulse','choir']) {
    model.pose({skill,cast:.71,bank:.217,hit:.42,move:1,phase:.5});
    for(const side of ['l','r'])assert.ok(part(model,'forearm_'+side).scale.y<1.02);
  }
  model.pose({down:1});
  const still=flight.quaternion.clone();
  model.pose({down:1,time:2.4});
  assert.ok(flight.quaternion.angleTo(still)<1e-6);
  dispose(model.node);
});

test('Hobb swings his tankard, grounds the keg and releases it only for Barrel Roll', () => {
  const model=briarfordUnit({hero:true,key:'john'});
  model.pose({charge:1});
  assert.ok(point(model,'socket_muzzle').z > 1.35);
  model.pose({cast:.55,skill:'hearthmist',brewHits:2});
  assert.ok(part(model,'weapon').getWorldDirection(new THREE.Vector3()).y < -.9);
  assert.equal(part(model,'brew_hit_2').scale.x,1);
  model.pose({cast:.55,skill:'brew'});
  const keg=point(model,'barrel_floor');
  assert.ok(keg.y >= 0 && keg.y < .042);
  assert.equal(part(model,'barrel_grip').scale.x,1);
  assert.ok(part(model,'brew_hit_1').scale.x < .1);
  const plaits=part(model,'plaits').quaternion.clone();
  for(const cast of [.875,.51]) {
    model.pose({cast,skill:'barrel_roll'});
    assert.ok(part(model,'barrel_grip').scale.x < .01);
    assert.ok(part(model,'knuckle_l_2').rotation.y>1);
  }
  model.pose({move:1,phase:.75,charge:.42});
  assert.ok(part(model,'plaits').quaternion.angleTo(plaits)>.23);
  assert.ok(part(model,'whisker_l').rotation.z>.1);
  assert.equal(part(model,'knuckle_l_2').rotation.y,0);
  dispose(model.node);
});

test('Cairn plants his fists and primes his casting hand after Stonebound', () => {
  const model=briarfordUnit({hero:true,key:'scott'});
  const stance=point(model,'foot_l').y;
  model.pose({cast:.96,skill:'stonebound'});
  assert.ok(point(model,'foot_l').y > stance+.21);
  for(const [skill,cast] of [['stonebound',.68],['hammer',.55]]) {
    model.pose({skill,cast});
    const fist=point(model,'ground_contact');
    assert.ok(fist.y >= 0 && fist.y < .094,skill+' '+fist.y);
  }
  model.pose({skill:'aftershock',cast:.55});
  assert.ok(point(model,'hand_l').z > 1);
  model.pose({fault:true,charge:1});
  assert.ok(point(model,'socket_muzzle').z > 1.28);
  assert.ok(part(model,'fault_charge').scale.x > 1);
  assert.ok(part(model,'rear_seal').scale.x>1.2);
  assert.ok(part(model,'finger_r_1').rotation.y<-.6);
  model.pose();
  assert.ok(part(model,'fault_charge').scale.x < .01);
  assert.equal(Math.abs(part(model,'finger_r_1').rotation.y),0);
  // The elbow used to reverse when the moving shoulder overtook
  // the fist. Cover the swings and the recovery on the same stride.
  for(const action of ['attack','hammer','aftershock']){
    const forearm=part(model,action==='aftershock'?'forearm_l':'forearm_r');
    const last=forearm.quaternion.clone();
    for(let frame=0;frame<=28;frame++){
      const t=frame/60;
      const state=action!=='attack'?{skill:action,cast:Math.max(0,1-t/.46)}:
        t<.18?{charge:t/.18}:{recovery:1-(t-.18)/.31};
      model.pose({...state,move:1,phase:.25+1.91*t,time:1.25+t});
      if(frame)assert.ok(forearm.quaternion.angleTo(last)<.55);
      assert.ok(forearm.scale.y<1.01);
      last.copy(forearm.quaternion);
    }
  }
  dispose(model.node);
});

test('Aldren keeps his support grip through the sweep and opens it for a hammer', () => {
  const model=briarfordUnit({hero:true,key:'sven'});
  const base=part(model,'weapon');
  const support=()=>base.localToWorld(new THREE.Vector3(0,-.249,0));
  for(const q of [{},{move:1,phase:.319},{charge:.47},{charge:1},{recovery:.65},{cast:.59,skill:'gods_strength'}]){
    model.pose(q);
    assert.ok(support().distanceTo(point(model,'hand_l')) < 1e-6);
    const tip=point(model,'socket_muzzle');
    if(q.charge===1) assert.ok(tip.z > 2 && Math.abs(tip.x) < .21);
    if(q.recovery) assert.ok(tip.x > 1.12);
  }
  model.pose({cast:.57,skill:'warcry'});
  assert.ok(part(model,'shout').scale.y > .8);
  for(let i=1;i<=12;i++){
    model.pose({cast:1-i/27.6,skill:'storm_hammer',move:1,phase:i/30+.875});
    const hammer=part(model,'storm_hammer');
    if(i===3)assert.ok(hammer.scale.x<.01);
    if(hammer.scale.x>.1){
      const edge=hammer.localToWorld(new THREE.Vector3(-.223,.372,0));
      assert.ok(edge.distanceTo(point(model,'head'))>.3);
    }
  }
  model.pose({cast:.65,skill:'storm_hammer'});
  assert.ok(support().distanceTo(point(model,'hand_l')) > .67);
  assert.ok(part(model,'storm_hammer').scale.x > .96);
  model.pose({cast:.39,skill:'storm_hammer'});
  assert.ok(part(model,'storm_hammer').scale.x < .01);
  assert.ok(part(model,'knuckle_l_1').rotation.y > .78);
  // A long follow-through carries the tip left of the target, then the
  // catch draws it back to guard more slowly than the cutting stroke.
  const fastest = frames => {
    let speed=0, last;
    for (const frame of frames) {
      model.pose(frame);
      const tip=point(model,'socket_muzzle');
      if (last) speed=Math.max(speed,tip.distanceTo(last));
      last=tip;
    }
    return speed;
  };
  const cut=fastest(Array.from({length:17},(_,i)=>({charge:i/16})));
  const catchUp=fastest(Array.from({length:15},(_,i)=>({recovery:1-i/14})));
  assert.ok(catchUp<cut);
  model.pose({might:true});
  assert.ok(part(model,'gilded_fuller').scale.x > .9);
  dispose(model.node);
});

test('Brann heaves and lands with both hands, turns once, then recovers', () => {
  const model=briarfordUnit({hero:true,key:'axe'});
  const blade=part(model,'weapon');
  for(const q of [{},{move:.81,phase:.28},{charge:.61},{charge:1},{recovery:.4},
    {cast:.77,skill:'culling_blade'}, {cast:.438,skill:'culling_blade'},
    {cast:.51,skill:'counter_helix'}]) {
    model.pose(q);
    const grip=blade.localToWorld(new THREE.Vector3(0,-.311,0));
    assert.ok(grip.distanceTo(point(model,'hand_l')) < 1e-5);
    if(q.cast===.438 || q.charge===1) assert.ok(point(model,'socket_muzzle').z > 1.86);
  }
  const look=()=>part(model,'head').getWorldDirection(new THREE.Vector3()).z;
  assert.ok(look() < -.9);
  model.pose({cast:.51,skill:'counter_helix',reduced:true});
  assert.ok(look() > .85);
  model.pose({skill:'berserkers_call',cast:.57,victories:2});
  assert.ok(part(model,'shout').scale.y > .9);
  assert.equal(part(model,'victory_l_2').scale.x,1);
  assert.ok(part(model,'victory_l_3').scale.x < .01);
  model.pose({skill:'battle_hunger',cast:.57});
  assert.ok(point(model,'socket_ability').z > .73);
  assert.ok(part(model,'knuckle_l_1').rotation.y > .73);
  // Both paths pass through the front guard. Prevent a reversal of the
  // supporting forearm as it frees the haft at the start of a roar.
  const support=part(model,'forearm_l');
  const last=support.quaternion.clone();
  for(let i=0;i<29;i++){
    const t=i/60;
    model.pose({skill:'berserkers_call',cast:Math.max(0,1-t/.46),
      move:1,phase:.375+1.91*t,time:1.875+t});
    if(i)assert.ok(last.angleTo(support.quaternion)<.62);
    assert.ok(support.scale.y < 1.01);
    last.copy(support.quaternion);
  }
  model.pose();
  assert.ok(look() > .9);
  dispose(model.node);
});
