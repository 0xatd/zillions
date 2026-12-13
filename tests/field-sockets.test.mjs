import test from 'node:test';
import assert from 'node:assert/strict';
import { fixture } from './field-fx-fixture.mjs';
const { Group }=await import('three');

test('Zarek opens Rift Lance at the palm and his other bearings at the staff', () => {
  const {hero,app,game,send,draw,shape}=fixture('tiger');
  hero.def.abilities=[
    {key:'rift_lance',spell:'wave',radius:1.55,range:12},
    {key:'stillpoint',spell:'blast',radius:2.6,delay:.55},
    {key:'dread_well',spell:'zone',radius:3.6,delay:.25,duration:6},
    {key:'unmake',spell:'blast',radius:3.8,delay:.7},
  ];
  const mesh=new Group();
  const palm=mesh.userData.muzzle=new Group();
  const staff=mesh.userData.ability=new Group();
  mesh.add(palm,staff);
  palm.position.set(0,1.16,.63);
  staff.position.set(0,2.42,-.34);
  mesh.rotation.y=Math.PI/2;
  app.unitMeshes.set(hero.id,{mesh});
  const wave={kind:'wave',key:'rift_lance',slot:0,x:22.61,z:18,sx:21,sz:18,
    dx:1,dz:0,remaining:10.39,radius:1.55,delay:0};
  hero.spells.effects=[wave];
  for (const [slot,ab] of hero.def.abilities.entries()) {
    send({type:'cast',abilityKey:ab.key,slot,x:21,z:18,targetX:27,targetZ:18});
    const fx=app._fieldMagic;
    const cue=fx.queue.at(-1);
    const h=cue.hand.y-app.map.groundY(21,18);
    assert.ok(Math.abs(h-(slot===0 ? 1.16 : 2.42))<1e-8);
    if (!slot) assert.equal(fx.launch.get(wave),cue.hand);
    game.time+=.97;
  }
  draw();
  const sample=shape();
  assert.ok(sample.length);
  palm.position.set(0,1.4,1.83);
  hero.x=19;
  draw();
  assert.deepEqual(shape(),sample);
});

test('channel shots stay on their strings and the two woodland captains alternate hands', async () => {
  const { castSocket }=await import('../src/field-combat-art.js');
  for (const [key,primary,other] of [
    ['sniper',['shrapnel','assassinate'],['windstep']],
    ['alexander',['trueflight','meridian'],['grenade']],
    ['sven',['gods_strength','great_cleave'],['storm_hammer','warcry']],
    ['corvin',['raven_step'],['wing_recall','dusk_fall']],
    ['rowan',['thorn_seed'],['wild_bloom','heartwood']],
    ['nightshed',['faultline','soulbloom'],['phase_brake']],
    ['lina',['dragon_slave'],['light_strike_array','laguna_blade']],
    ['iska',['rime_lance'],['ice_break','whiteout']],
    ['john',['hearthmist'],['brew','barrel_roll']],
  ]) {
    for (const spell of primary) assert.equal(castSocket(key,spell),'muzzle',key+' '+spell);
    for (const spell of other) assert.equal(castSocket(key,spell),'ability',key+' '+spell);
  }
});

test('Kesh keeps the breath at his face but carries the two self casts at his chest', () => {
  const {hero,app,send}=fixture('kesh');
  hero.def.abilities=[{key:'cinder_fan',range:5.4,halfAngle:55},{key:'kiln_heart'},{key:'caldera'}];
  const mesh=new Group();
  const face=mesh.userData.ability=new Group(), chest=new Group();
  face.position.y=1.92;
  chest.position.y=1.13;
  chest.name='socket_chest';
  mesh.add(face,chest);
  app.unitMeshes.set(hero.id,{mesh});
  function pose(slot) {
    send({type:'cast',abilityKey:hero.def.abilities[slot].key,slot,x:21,z:18,targetX:25,targetZ:18});
    return +(app._fieldMagic.queue.at(-1).hand.y-app.map.groundY(21,18)).toFixed(2);
  }
  assert.equal(pose(0),1.92);
  assert.equal(pose(1),1.13);
  assert.equal(pose(2),1.13);
  mesh.remove(chest);
  assert.equal(pose(2),1.92);
});
