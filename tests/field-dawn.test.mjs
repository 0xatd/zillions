import test from 'node:test';
import assert from 'node:assert/strict';
import { fixture } from './field-fx-fixture.mjs';
const { Group } = await import('three');

function dawn(seat=0,reduced=false) {
  const world=fixture('lina',seat,reduced);
  const {hero,app,draw}=world;
  hero.def.abilities=[
    {key:'dragon_slave',spell:'wave',range:14,radius:1.6},
    {key:'light_strike_array',spell:'blast',radius:2.5,delay:.5},
    {key:'laguna_blade',spell:'bolt',delay:.25},
    {key:'fiery_soul',passive:true},
  ];
  const wave={key:'dragon_slave',kind:'wave',slot:0,sx:21,sz:18,x:22.54,z:18,
    radius:1.6,remaining:12.46,dx:1,dz:0,delay:0};
  const bolt={key:'laguna_blade',kind:'bolt',slot:2,x:27,z:18,sx:21,sz:18,targetId:5,delay:.16};
  const blast={key:'light_strike_array',kind:'blast',slot:1,x:27,z:18,radius:2.5,delay:.34};
  const cast={type:'cast',slot:0,abilityKey:'dragon_slave',x:21,z:18,targetX:27,targetZ:18};
  const soul={type:'soul',slot:3,abilityKey:'fiery_soul',x:21,z:18};
  const shot={type:'shot',slot:2,abilityKey:'laguna_blade',fx:21,fz:18,tx:27,tz:18,targetId:5};
  const heard=[];
  draw();
  app._fieldMagic.audio.play=(a,l,p,k,c,o)=>heard.push([c,o.spell,o.serial]);
  return {...world,heard,wave,bolt,blast,cast,shot,soul};
}

test('Wildfire lifts from the torch and Skyfire from the opposite hand', () => {
  const {app,hero,game,send,draw,shape,wave,cast,shot}=dawn();
  const mesh=new Group();
  const right=mesh.userData.muzzle=new Group();
  const left=mesh.userData.ability=new Group();
  mesh.add(right,left);
  mesh.rotation.y=Math.PI/2;
  right.position.set(0,1.73,.91);
  left.position.set(0,2.1,.54);
  app.unitMeshes.set(hero.id,{mesh});
  hero.spells.effects=[wave];
  send(cast);
  const fx=app._fieldMagic;
  const launch=fx.launch.get(wave);
  const ground=app.map.groundY(21,18);
  assert.equal(launch.x,21.91);
  assert.ok(Math.abs(launch.y-(1.73+ground))<1e-8);
  const saved=structuredClone(hero.spells);
  game.time=.04;
  draw();
  const arc=shape();
  hero.x=23;
  right.position.set(0,2,2);
  draw();
  assert.ok(arc.length);
  assert.deepEqual(shape(),arc);
  assert.deepEqual(saved,hero.spells);
  send(shot);
  const from=fx.queue.at(-1).from;
  assert.equal(from.x,21.54);
  assert.ok(Math.abs(from.y-(2.1+ground))<1e-8);
  hero.spells.effects=[];
  game.time=.71;
  draw();
  assert.equal(shape().length,0);
});

test('each authentic Ember gain sounds at its intended pitch regardless of attack serial', () => {
  for (const seat of [0,1]) for (const reduced of [true,false]) {
    const {game,hero,send,soul,heard,shape,draw}=dawn(seat,reduced);
    for (let n=1;n<=7;n++) {
      hero.attackSerial++;
      hero.spells.soul=n;
      send({...soul,soul:n});
      game.time+=.097;
      draw();
      assert.equal(!!shape().length,!seat);
      if (!seat) assert.deepEqual(heard.at(-1),['ember'+n,'fiery_soul',0]);
      game.time+=.59;
      draw();
      assert.equal(shape().length,0);
    }
    assert.equal(heard.length,seat ? 0 : 7);
  }
});

test('a single three-target rise has one cue and no trail into the shroud', () => {
  const {game,hero,app,send,soul,vision,heard,shape,draw}=dawn();
  hero.spells.soul=3;
  for (let n=1;n<=3;n++) send({...soul,soul:n});
  assert.deepEqual(heard,[['ember3','fiery_soul',0]]);
  assert.equal(app._fieldMagic.queue.length,1);
  game.time+=.11;
  draw();
  assert.ok(shape().length);
  hero.x=24;
  draw();
  assert.equal(app._fieldMagic.queue[0].p.x,24);
  vision[0].radius=2;
  draw();
  assert.equal(shape().length,0);
  assert.equal(app._fieldMagic.queue.length,0);
  hero.spells.soul=4;
  send({...soul,x:24,soul:4});
  assert.equal(heard.length,1);
});

test('a concealed Skyfire victim cannot be located, a hidden caster cannot supply a visible tether', () => {
  const {game,hero,rival,vision,draw,shape,send,shot,bolt,heard,app}=dawn();
  hero.spells.effects=[bolt];
  draw();
  assert.ok(shape().length);
  rival.weaveT=3;
  send(shot);
  draw();
  assert.equal(heard.length,0);
  assert.equal(shape().length,0);
  rival.weaveT=0;
  vision[0].radius=3;
  send(shot);
  draw();
  assert.equal(heard.length,0);
  assert.equal(shape().length,0);
  vision[0]={x:27,z:18,radius:3};
  hero.spells.effects=[];
  send(shot);
  game.time=.06;
  draw();
  assert.equal(heard.length,1);
  assert.equal(app._fieldMagic.queue.at(-1).from,null);
  const sample=shape();
  assert.ok(sample.length);
  hero.x=19;
  hero.z=17;
  draw();
  assert.deepEqual(shape(),sample);
});

test('stationary Sun Seal and the Skyfire reticle freeze under reduced motion and change with team view', () => {
  const signatures=[];
  for (const seat of [0,1]) {
    const {hero,blast,bolt,game,send,shape,draw,heard}=dawn(seat,true);
    hero.spells.effects=[blast,bolt];
    draw();
    const sample=shape();
    assert.ok(sample.length);
    signatures.push(sample);
    blast.delay=.09;
    bolt.delay=.05;
    game.time+=.17;
    draw();
    assert.deepEqual(shape(),sample);
    hero.spells.effects=[];
    send({type:'groundstrike',abilityKey:blast.key,slot:1,radius:2.5,x:27,z:18});
    draw();
    assert.notDeepEqual(shape(),sample);
    assert.equal(heard.at(-1)[0],'strike');
    game.time+=.58;
    draw();
    assert.equal(shape().length,0);
  }
  assert.notDeepEqual(...signatures);
});

test('four simultaneous Skyfire and Sun Seal contacts preserve the last firebird in the draw budget', () => {
  for (const quality of ['high','low']) {
    const {hero,app,game,draw,shape,send,shot,blast,wave}=dawn();
    hero.spells.effects=[{...wave,x:27,remaining:8}];
    app.tacticalVisuals={quality};
    for (let i=1;i<4;i++) {
      game.heroes.push({...structuredClone(hero),id:i+5,x:20+i});
      game.castleRelations.sides.push(i%2);
    }
    for (const h of game.heroes) if (h.key==='lina') {
      send({...shot,heroId:h.id});
      send({type:'spellhit',heroId:h.id,slot:2,abilityKey:shot.abilityKey,tx:27,tz:18,damage:130});
      send({type:'groundstrike',heroId:h.id,slot:1,abilityKey:blast.key,x:27,z:18,radius:2.5});
    }
    game.time=.078;
    draw();
    assert.ok(shape().length);
    assert.equal(app._fieldMagic.strokes.crowded,true);
    for (const layer of app.scene.children) {
      const {drawRange,attributes}=layer.geometry;
      assert.ok(drawRange.count<attributes.position.count,quality+' '+layer.name);
    }
  }
});
