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
