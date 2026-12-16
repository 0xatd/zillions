import test from 'node:test';
import assert from 'node:assert/strict';
import '../scripts/resolve-three.mjs';

const { Scene, Color }=await import('three');
const { company }=await import('../src/underkeep/scene-company.js');
const { altars }=await import('../src/underkeep/scene-altars.js');
const { blooms }=await import('../src/underkeep/scene-bloom.js');
const onscreen=()=>true;
const unit=(id,kind,key)=>Object.freeze({
  id,kind,key,hp:100,x:40+id,z:32,facing:0,moving:true,side:kind==='hero'?0:2,
});
const game=(heroes=[],units=[])=>Object.freeze({heroes,units,zones:[]});

function finite(root) {
  root.updateMatrixWorld(true);
  let n=0;
  root.traverse(o=>{
    assert.ok(o.matrixWorld.elements.every(Number.isFinite),o.name);
    if(!o.geometry)return;
    for(const attr of Object.values(o.geometry.attributes))assert.ok(attr.array.every(Number.isFinite),o.name);
    n+=o.geometry.attributes.position.count;
  });
  assert.ok(n>120);
}

test('all Underkeep costumes animate from disposable snapshots, including high and low motion',()=>{
  const world=new Scene(),actors=company(world);
  const heroes=['sniper','turtle','danny','vesper','axe','lina'].map((key,i)=>unit(i,'hero',key));
  const npcs=['brute','raider','guard','mage','boss'].map((kind,i)=>unit(i+20,kind));
  const g=game(heroes,npcs),before=JSON.stringify(g);
  const list=[...heroes,...npcs];
  actors.update(list,[],g,.016,1,false,onscreen);
  const count=world.children.length;
  assert.equal(count,list.length);
  for(let slot=0;slot<4;slot++) {
    const events=heroes.map(h=>Object.freeze({type:'cast',slot,source:h.id,x:h.x-2,z:h.z}));
    const copy=structuredClone(g);
    const units=[...copy.heroes,...copy.units];
    actors.update(units,events,copy,.05,slot+2,false,onscreen);
    actors.update(units,[],copy,.05,slot+2.12,false,onscreen);
    finite(world);
    assert.deepEqual(copy,g);
  }
  actors.update(list,[],g,.016,7,true,onscreen);
  finite(world);
  assert.equal(world.children.length,count);
  assert.equal(JSON.stringify(g),before);
});

test('concealment suppresses the occlusion pass immediately while dead monsters finish falling',()=>{
  const world=new Scene(),actors=company(world);
  const scout=unit(2,'hero','danny'),mage=unit(17,'mage');
  actors.update([scout,mage],[],game([scout],[mage]),.016,1,false,onscreen);
  const cloak=actors.live.get(scout.id).node;
  const body=actors.live.get(mage.id).node;
  const hidden=game([{...scout,hidden:true}]);
  actors.update([],[],hidden,.05,1.05,false,onscreen);
  assert.equal(cloak.visible,false);
  assert.equal(body.visible,true);
  actors.update([],[],hidden,.05,1.74,false,onscreen);
  assert.equal(body.visible,false);
  assert.equal(actors.live.size,0);
  const next=unit(35,'mage');
  actors.update([next],[],game([],[next]),.05,1.78,false,onscreen);
  assert.equal(actors.live.get(next.id).node,body);
  assert.equal(body.rotation.x,0);
  assert.equal(body.position.y,0);
  assert.equal(world.children.length,2);
});

test('capture, carrier changes and brush motion reuse existing meshes and preserve gameplay state',()=>{
  const world=new Scene(),lights=[],add=o=>world.add(o);
  const g={shrines:[10,54].map(z=>({x:40,z,r:4.5,side:-1})),vault:{x:40,z:32,carrier:null,open:false}};
  const update=altars(world,g,lights,add);
  const spores=blooms(world,[{x:10,z:31,r:2.4},{x:40,z:6,r:2.8}],add);
  const caster={height:4,node:{position:{x:36,z:16},visible:true}};
  const actors=new Map([[1,caster]]);
  const n=world.children.length;
  const jewel=world.getObjectByName('shrine-heart');
  const crown=world.getObjectByName('carrier');
  update(g,actors,1);
  assert.ok(!crown.visible);
  const capture=structuredClone(g);
  capture.shrines[0].side=0;
  capture.vault={...g.vault,open:true,carrier:1};
  const before=JSON.stringify(capture);
  update(capture,actors,2);
  assert.ok(crown.visible);
  assert.equal(crown.position.x,36);
  assert.ok(jewel.material.color.equals(new Color(0x2ffff2)));
  caster.node.visible=false;
  update(capture,actors,3);
  assert.equal(crown.visible,false);
  spores(3);
  assert.equal(JSON.stringify(capture),before);
  assert.equal(world.children.length,n);
  assert.equal(lights.length,4);
  finite(world);
});

test('crowded health bars remain distinct at the combat camera and widest zoom',async()=>{
  const {barLayout}=await import('../src/underkeep/scene-labels.js');
  const actors=new Map(),units=[];
  for(let id=0;id<7;id++) {
    const boss=id===4,kind=boss?'boss':id<4?'hero':'mage';
    const u=Object.freeze({...unit(id,kind),keys:id===1?2:0,stun:1});
    units.push(u);
    actors.set(id,{height:boss?6.338:id<4?3.62:2.81,node:{
      visible:true,position:{x:(id%2)*2.1,y:0,z:boss?-3:Math.floor(id/2)*1.3},
    }});
  }
  for(const pixels of [23,42,68]) {
    const view={pixels,tilt:.71,project:(x,z,y)=>({x:x*pixels,y:(z-y)*pixels*.71})};
    const {list,occupied}=barLayout(view,units[0],units,actors,null);
    assert.equal(list.length,7);
    assert.equal(list[0].u.id,0);
    for(const [i,a] of occupied.entries())for(const b of occupied.slice(0,i)) {
      assert.ok(Math.abs(a.x-b.x)>=(a.width+b.width)/2||a.bottom<=b.top||b.bottom<=a.top);
    }
  }
});

test('the gallery is stable during updates and never creates new torches',async()=>{
  const {abyss}=await import('../src/underkeep/scene-abyss.js');
  const world=new Scene(),blue=[];
  const move=abyss(world,blue),count=blue.length;
  assert.ok(count>0);
  for(const light of blue) {
    assert.ok(light.x<0||light.x>80||light.z<0||light.z>64);
    assert.ok(light.y<0);
  }
  move(3);move(4);
  assert.equal(blue.length,count);
  finite(world);
});
