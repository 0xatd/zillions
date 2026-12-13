import test from 'node:test';
import assert from 'node:assert/strict';
import { fixture } from './field-fx-fixture.mjs';
const { Group } = await import('three');

function hart(seat=0,reduced=false) {
  const world=fixture('tynor',seat,reduced);
  const {hero,app,draw}=world;
  hero.def.abilities=[
    {key:'faultline',spell:'wave',range:13,radius:1.25},
    {key:'phase_brake',spell:'blast',radius:2.8,delay:.55},
    {key:'compression_well',spell:'ward',radius:4.2,delay:.5,duration:4},
    {key:'fracture_rounds',passive:true},
  ];
  const wave={key:'faultline',kind:'wave',slot:0,sx:21,sz:18,x:22.8,z:18,
    radius:1.25,remaining:11.2,dx:1,dz:0,delay:0};
  const ward={key:'compression_well',kind:'ward',slot:2,x:27,z:18,radius:4.2,t:4,delay:.22};
  const blast={key:'phase_brake',kind:'blast',slot:1,x:27,z:18,radius:2.8,t:0,delay:.34};
  const mark={type:'fracturemark',heroId:undefined,fromId:4,targetId:5,x:27,z:18,venom:false};
  const cast={type:'cast',slot:0,abilityKey:'faultline',x:21,z:18,targetX:27,targetZ:18};
  const heard=[];
  draw();
  app._fieldMagic.audio.play=(a,l,p,k,c,o)=>heard.push([c,o.spell,p.x,p.z]);
  return {...world,heard,wave,ward,blast,mark,cast};
}

test('Faultline leaves from the nocked arrow and never pivots around the caster after launch', () => {
  const {hero,app,game,draw,shape,wave,cast,send,heard}=hart();
  hero.spells.effects.push(wave);
  const mesh = new Group();
  const muzzle = mesh.userData.muzzle = new Group();
  const ability = mesh.userData.ability = new Group();
  mesh.rotation.y=Math.PI/2;
  muzzle.position.set(0,1.5,1.2);
  ability.position.set(0,2,-1);
  mesh.add(muzzle,ability);
  app.unitMeshes.set(hero.id,{mesh});
  send(cast);
  const origin=app._fieldMagic.launch.get(wave);
  assert.equal(origin.x,22.2);
  assert.ok(Math.abs(origin.y-(app.map.groundY(21,18)+1.5))<1e-9);
  assert.equal(app.unitMeshes.get(hero.id).cast.kind,'faultline');
  assert.deepEqual(heard,[['cast','faultline',21,18]]);
  game.time=.07;
  draw();
  const before=shape();
  assert.ok(before.length);
  hero.x=22;
  hero.z=21;
  mesh.rotation.y=0;
  muzzle.position.set(0,1.5,-3);
  draw();
  assert.deepEqual(shape(),before);
  game.time=.58;
  hero.spells.effects=[{...wave,x:32.6,remaining:1.4}];
  draw();
  assert.ok(shape().length);
  assert.equal(heard.length,1,'a restored wave cannot replay the release');
  hero.spells.effects=[];
  draw();
  assert.equal(shape().length,0);
});

test('marks have three distinct sounds and signatures based on the confirmed burst, even against a guard', () => {
  for (const targetId of [5,99]) for (const reduced of [true,false]) {
    const {hero,game,draw,send,heard,shape,mark}=hart(0,reduced);
    game.zombies.push({id:99,x:27,z:18,hp:200});
    const variants=[];
    for (const [type,crossedBand,note] of [
      ['fracturemark',false,'mark'],['fractureburst',false,'split'],['fractureburst',true,'crossed'],
    ]) {
      send({...mark,type,crossedBand,targetId});
      game.time+=.093;
      draw();
      const state=shape();
      assert.ok(state.length);
      assert.deepEqual(heard.at(-1),[note,'fracture_rounds',27,18]);
      // Movement after the crossing can't recolor the actual impact.
      hero.x=30;
      draw();
      assert.deepEqual(shape(),state);
      for (const prior of variants) assert.notDeepEqual(prior,state);
      variants.push(state);
      hero.x=21;
      game.time+=.73;
      draw();
      assert.equal(shape().length,0);
    }
  }
});

test('a hidden guard has no Split Shot cue or sound, only its owner sees the lingering mark', () => {
  for (const seat of [0,1]) {
    const {hero,game,vision,heard,send,mark,draw,shape}=hart(seat);
    game.zombies.push({id:99,x:27,z:18,hp:200});
    hero.spells.fractures={99:1.2};
    vision[0].radius=3;
    send({...mark,targetId:99});
    draw();
    assert.equal(heard.length,0);
    assert.equal(shape().length,0);
    vision[0].radius=9;
    draw();
    assert.equal(!!shape().length,!seat);
    assert.equal(heard.length,0);
    game.time=1.2;
    draw();
    assert.equal(shape().length,0);
  }
});

test('Stasis and Vortex derive their whole warning and discharge from the saved clocks', () => {
  for (const reduced of [false,true]) {
    const {hero,game,send,draw,ward,blast,heard,shape,vision}=hart(1,reduced);
    const sig=[];
    for (const effect of [blast,ward]) {
      hero.spells.effects=[effect];
      draw();
      const sample=shape();
      assert.ok(sample.length);
      game.time+=.19;
      draw();
      if (reduced || effect===blast) assert.deepEqual(shape(),sample);
      else assert.notDeepEqual(shape(),sample);
      sig.push(sample);
      hero.spells.effects=[];
      draw();
      assert.equal(shape().length,0);
      send({type:'groundstrike',slot:effect.slot,abilityKey:effect.key,x:27,z:18,radius:effect.radius});
      game.time+=.09;
      draw();
      assert.notDeepEqual(shape(),sample);
      assert.deepEqual(heard.at(-1),['strike',effect.key,27,18]);
      game.time+=1;
      draw();
      assert.equal(shape().length,0);
    }
    assert.notDeepEqual(sig[0],sig[1]);
    hero.spells.effects=[{...ward,delay:0,t:3.21}];
    draw();
    assert.ok(shape().length);
    assert.notDeepEqual(shape(),sig[1]);
    vision[0].radius=4;
    draw();
    assert.equal(shape().length,0);
  }
});

test('thin edges grow at phone distance without changing the saved range or the ward clock', () => {
  const {hero,app,wave,blast,ward,shape,draw}=hart(1,true);
  hero.spells.effects=[{...wave,x:27,remaining:7},blast,{...ward,delay:0}];
  const snapshot=structuredClone(hero.spells);
  draw();
  const desk=shape();
  app.renderer={domElement:{clientHeight:390}};
  app.camDist=93;
  app.camera={fov:46};
  draw();
  const phone=shape();
  assert.notDeepEqual(phone,desk);
  assert.equal(phone.length,desk.length);
  assert.deepEqual(snapshot,hero.spells);
});

test('overlapping Vortex, Stasis and golden strikes retain space for the last wave on the field', () => {
  for (const quality of ['high','low']) {
    const {hero,app,game,draw,shape,send,blast,wave,ward,mark}=hart();
    hero.spells.effects=[{...ward,t:3.31,delay:0},blast,{...wave,x:27,remaining:7}];
    app.tacticalVisuals={quality};
    for (let i=1;i<4;i++) {
      game.heroes.push({...structuredClone(hero),id:i+5,x:20+i});
      game.castleRelations.sides.push(i%2);
    }
    for (const h of game.heroes) if (h.key==='tynor') {
      send({...mark,type:'fractureburst',fromId:h.id,crossedBand:true});
      send({type:'spellhit',heroId:h.id,slot:0,abilityKey:'faultline',tx:27,tz:18,damage:112,crit:true});
      send({type:'groundstrike',heroId:h.id,slot:1,abilityKey:'phase_brake',x:27,z:18,radius:2.8});
    }
    game.time=.083;
    draw();
    assert.ok(shape().length);
    assert.equal(app._fieldMagic.strokes.crowded,true);
    for (const layer of app.scene.children) {
      const {drawRange,attributes}=layer.geometry;
      assert.ok(drawRange.count<attributes.position.count,quality+' '+layer.name);
    }
  }
});

test('a watchman mark clears the crest and the hit reaches the near shoulder of each rig', () => {
  for (const [type,scale,crest] of [['brute',1.75,3.3],['walker',1,1.83],['runner',.92,1.13],['spitter',1.05,2.09]]) {
    const {app,hero,game,send,draw,shape}=hart();
    const guard={type,id:71,x:27,z:18,hp:125,def:{scale}};
    game.zombies.push(guard);
    hero.spells.fractures={71:1.8};
    draw();
    assert.ok(shape().length);
    const geometry=app.scene.children.find(o=>o.name==='field-forms').geometry;
    const positions=geometry.attributes.position;
    const heights=Array.from({length:geometry.drawRange.count},(_,i)=>positions.getY(i)-app.map.groundY(27,18));
    assert.ok(Math.min(...heights)>crest,type);
    send({type:'heroimpact',targetId:71,tx:27,tz:18,fx:21,fz:18,damage:42});
    const strike=app._fieldMagic.queue.at(-1);
    const h=strike.p.y-app.map.groundY(27,18);
    assert.ok(strike.p.x<26.6 && strike.p.x>25.72,type);
    assert.ok(h>.65 && h<crest,type);
    if (type==='brute') assert.ok(h>1.9);
    guard.dead=true;
    game.time=.8;
    draw();
    assert.equal(shape().length,0);
  }
});
