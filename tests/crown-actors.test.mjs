import test from 'node:test';
import assert from 'node:assert/strict';
import '../scripts/resolve-three.mjs';

const {Scene,Vector3}=await import('three');
const {infantry}=await import('../src/crown/scene-actors-line.js');
const {company}=await import('../src/crown/scene-company.js');
const {createBattle}=await import('../src/crown/sim.js');

const soldiers=['guard','archer','scout','raider','brute','mage'];
function troop(kind) {
  return infantry({kind,side:kind==='guard'||kind==='archer'?0:1});
}

test('each troop deforms one indexed, brush-mapped surface through windup, release and recovery',()=>{
  const colors=new Set();
  for(const kind of soldiers) {
    const {node,pose}=troop(kind);
    const surfaces=node.children.filter(m=>m.isMesh);
    assert.equal(surfaces.length,1);
    const {geometry}=surfaces[0];
    assert.ok(geometry.index.count<6000);
    const {position,color,uv}=geometry.attributes;
    assert.equal(position.count,color.count);
    assert.equal(position.count,uv.count);
    colors.add(JSON.stringify(color.array));
    pose({charge:.41});
    const wind=position.array.slice();
    pose({charge:1});
    const peak=position.array.slice();
    assert.notDeepEqual(wind,peak);
    pose({recovery:1});
    // Archers release the string, but melee contact must not jump.
    if(kind!=='archer')assert.deepEqual(position.array,peak);
    pose({recovery:.38,move:.5,hit:.75,cast:.31});
    for(const attr of Object.values(geometry.attributes))assert.ok(attr.array.every(Number.isFinite));
  }
  assert.equal(colors.size,soldiers.length);
});

test('weight-bearing boots keep both heel and toe grounded through each planted half-stride',()=>{
  for(const kind of soldiers.filter(k=>k!=='mage')) {
    const {node,pose,strideLength}=troop(kind);
    const feet=node.getObjectsByProperty('name','foot');
    assert.equal(feet.length,2);
    for(const foot of feet) {
      const start=foot.parent.parent.position.x>0?0:.5;
      for(const z of [-.131,.241]) {
        let planted;
        for(const dt of [.102,.143,.224,.285]) {
          const phase=start+dt;
          node.position.z=phase*strideLength;
          pose({phase,move:1,time:phase});
          const p=foot.localToWorld(new Vector3(0,-.094,z));
          planted??=p;
          assert.ok(p.distanceTo(planted)<.0001,kind);
          assert.ok(Math.abs(p.y)<.0001,kind);
        }
      }
    }
  }
});

test('Fen carries the same pin, ribbon and quiver through both scenes and reacts to evasion',()=>{
  for(const room of [null,'cells']) {
    const g=createBattle({id:room?2:1,act:1,kind:room?'delve':'hold',room,
      duration:270,pattern:0,biome:room?'dungeon':'city'},{hero:'sniper',companion:'danny',seed:7});
    const before=JSON.stringify(g);
    const cast=company(new Scene());
    cast.update(g,.016,false,()=>true);
    const actor=cast.living.get(g.hero.id);
    assert.equal(actor.node.getObjectByName('sun-brooch').parent.name,'body');
    assert.equal(actor.node.getObjectByName('quiver').parent.name,'body');
    assert.equal(actor.node.getObjectsByProperty('name','green-ribbon').length,2);
    const tip=actor.node.getObjectByName('ribbon-tip');
    const still=tip.getWorldPosition(new Vector3());
    cast.cue({type:'dodge',t:g.time},g);
    cast.update({...g,time:g.time+.26},.016,false,()=>true);
    assert.ok(tip.getWorldPosition(new Vector3()).distanceTo(still)>.17);
    assert.equal(JSON.stringify(g),before);
  }
});

test('Fen’s drawn bow still joins both string tips and its nock under the large sun pauldron',()=>{
  const g=createBattle({kind:'hold',id:1,biome:'city'},{hero:'sniper',seed:33});
  const cast=company(new Scene());
  cast.update(g,.016,false,()=>true);
  const {node,pose}=cast.living.get(g.hero.id);
  const at=name=>node.getObjectByName(name);
  const nock=at('nocked_arrow');
  assert.equal(at('socket_muzzle').parent.name,'weapon');
  for(const q of [{charge:.94},{charge:1,move:1,phase:.43},{recovery:1},{recovery:.41,move:1}]) {
    pose(q);
    const shot=nock.getWorldPosition(new Vector3());
    for(const name of ['top','base']) {
      const wire=at('bowstring_'+name);
      const tip=at('tip_'+name).getWorldPosition(new Vector3());
      assert.ok(wire.getWorldPosition(new Vector3()).distanceTo(shot)<.0001);
      assert.ok(wire.localToWorld(new Vector3(0,1,0)).distanceTo(tip)<.0001);
    }
    if(q.charge)assert.ok(nock.scale.x>.99);
    else assert.ok(nock.scale.x<.001);
  }
});

test('the Drowned change armor between river and cells without changing their attacks',()=>{
  for(const kind of ['scout','raider','brute','mage']){
    const gear=['hold','delve'].map(type=>{
      const actor=infantry({kind,side:1},{kind:type,room:'cells'});
      actor.pose({time:1.4,charge:.8,move:1,phase:.7});
      return actor.node.children.find(m=>m.isMesh).geometry.attributes;
    });
    assert.deepEqual(gear[0].position.array,gear[1].position.array);
    assert.notDeepEqual(gear[0].color.array,gear[1].color.array);
  }
});

test('the Gaoler swings his key, hoists the bell and keeps both pauldrons on his shoulders',()=>{
  const g=createBattle({id:6,kind:'delve',room:'warden',pattern:4,biome:'dungeon'},
    {hero:'sniper',companion:'turtle',seed:71});
  const cast=company(new Scene());
  cast.update(g,.016,false,()=>true);
  const {node,pose}=cast.living.get(g.units.find(u=>u.kind==='boss').id);
  const key=node.getObjectByName('gaoler-key'),bell=node.getObjectByName('gaoler-bell');
  assert.equal(key.parent.name,'hand_r');
  assert.equal(bell.parent.name,'hand_l');
  const armor=node.getObjectsByProperty('name','gaoler-pauldron');
  assert.equal(armor.length,2);
  for(const pad of armor)assert.equal(pad.parent.name,'body');
  const point=joint=>joint.getWorldPosition(new Vector3());
  const idleKey=point(key),idleBell=point(bell);
  pose({charge:1});
  assert.ok(point(key).distanceTo(idleKey)>.4);
  pose({cast:.51});
  assert.ok(point(bell).y>idleBell.y+.4);
});

test('the Drowned have separate silhouettes and attack joints with reduced motion',()=>{
  for(const [kind,part,count] of [['mage','tendril',8],['brute','pincer',2],['scout','sail',2]]) {
    const {node,pose}=troop(kind);
    const joints=node.getObjectsByProperty('name',part);
    assert.equal(joints.length,count);
    if(kind==='brute')assert.equal(node.getObjectsByProperty('name','hind-foot').length,4);
    for(const reduced of [true,false]) {
      pose({charge:.45,reduced});
      const raised=joints[0].quaternion.clone();
      pose({charge:1,reduced});
      assert.ok(raised.angleTo(joints[0].quaternion)>.04,kind);
    }
  }
});

test('the two keys belong to a grounded Turnkey and a floating, articulated alarm bell',()=>{
  const g=createBattle({id:2,kind:'delve',room:'cells'});
  const cast=company(new Scene());
  cast.update(g,.016,false,()=>true);
  const get=key=>cast.living.get(g.units.find(u=>u.jailer===key).id);
  assert.equal(get('chain').node.getObjectByName('jailer-chain').parent.name,'hand_l');
  const {node,pose}=get('toll');
  const chimes=node.getObjectsByProperty('name','chime');
  assert.equal(chimes.length,2);
  const y=()=>chimes[0].getWorldPosition(new Vector3()).y;
  pose({});
  const rest=y();
  pose({cast:.58});
  assert.ok(y()>rest+.5);
  pose({recovery:1});
  assert.ok(y()<rest);
});
