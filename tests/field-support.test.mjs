import test from 'node:test';
import assert from 'node:assert/strict';
import { fixture } from './field-fx-fixture.mjs';

const { clearFieldMagic } = await import('../src/field-magic.js');

function planted(seat=0) {
  const world=fixture('rowan',seat);
  const { hero }=world;
  const seed={key:'thorn_seed',slot:0,kind:'seed',radius:2.5,growth:0,
    sx:21,sz:18,x:27,z:18,delay:.15,t:8};
  const tree={key:'heartwood',slot:2,kind:'pulse',x:24,z:18,radius:4.5,delay:0,t:3.6,heal:22};
  hero.def.abilities=[
    {key:'thorn_seed',radius:2.5,duration:8,delay:.15,spell:'seed'},
    {key:'wild_bloom',radius:3.2,spell:'bloom'},
    {key:'heartwood',radius:4.5,duration:5,delay:.2,spell:'pulse'},
    {key:'deep_roots',capacity:3,passive:true},
  ];
  hero.spells.effects=[seed];
  return {...world,seed,tree};
}

test('Rowan opens one bud per growth step and sounds the second strike only once', () => {
  const {app,game,hero,seed,draw,shape,send}=planted();
  draw();
  app.motionPreference.matches=true;
  const heard=[], states=new Set();
  app._fieldMagic.audio.play=(a,l,p,k,c,opts)=>heard.push([opts.spell,c]);
  const target={x:27,z:18};
  const strike=()=>send({...target,type:'groundstrike',abilityKey:seed.key,slot:0,radius:seed.radius});
  seed.delay=0;
  seed.t=7.6;
  strike();
  for (let i=0;i<=3;i++) {
    seed.growth=i;
    seed.radius=2.5+.35*i;
    if (i===3) strike();
    else if (i) send({...target,type:'seedgrowth',slot:3,abilityKey:'deep_roots',growth:i,radius:seed.radius});
    draw();
    assert.ok(shape().length);
    game.time++;
    draw();
    assert.equal(app._fieldMagic.queue.length,0);
    states.add(JSON.stringify(shape()));
  }
  assert.equal(states.size,4);
  assert.deepEqual(heard,[['thorn_seed','strike'],['deep_roots','bud'],['deep_roots','open'],['deep_roots','strike']]);
  const mature=shape();
  clearFieldMagic(app);
  app.game=structuredClone(game);
  draw();
  assert.deepEqual(shape(),mature);
  assert.equal(app._fieldMagic.queue.length,0);
  assert.equal(hero.spells.effects[0].growth,3);
});

test('a planted patch does not expose an unseen thrower and a binding lasts only as long as Root', () => {
  const {app,seed,rival,hero,draw,shape,send,vision}=planted(1);
  vision[0]={x:rival.x,z:rival.z,radius:3.4};
  send({type:'cast',key:seed.key,x:21,z:18,targetX:27,targetZ:18,slot:0});
  draw();
  assert.ok(shape().length,'the targeted ground still has a warning');
  assert.equal(app._fieldMagic.queue.length,0);
  for (const layer of app.scene.children) {
    const {drawRange,attributes}=layer.geometry;
    for (let i=0;i<drawRange.count;i++) assert.ok(attributes.position.getX(i)>23);
  }
  seed.delay=0;
  seed.t=7;
  draw();
  const plain=shape();
  rival.spellBuffs={['thorn_root:'+hero.id]:{kind:'thorn_root',mods:{root:1},t:.73}};
  draw();
  assert.ok(shape().length>plain.length);
  rival.spellBuffs={};
  draw();
  assert.deepEqual(shape(),plain);
  vision.length=0;
  send({type:'seedgrowth',slot:3,abilityKey:'deep_roots',x:27,z:18,radius:2.85,growth:1});
  draw();
  assert.deepEqual(shape(),[]);
  assert.equal(app._fieldMagic.queue.length,0);
});

test('a mature patch, grove and two simultaneous blooms fit in the shared batches', () => {
  for (const reduced of [false,true]) {
    const {app,game,seed,tree,hero,draw,shape,send}=planted();
    app.motionPreference.matches=reduced;
    seed.delay=0;
    seed.growth=3;
    seed.radius=3.55;
    seed.t=4;
    hero.spells.effects.push(tree);
    for (const zone of [seed,hero]) send({type:'groundstrike',slot:1,abilityKey:'wild_bloom',
      x:zone.x,z:zone.z,radius:zone.radius||3.2});
    game.time=.16;
    draw();
    assert.ok(shape().length);
    const {ink,light}=app._fieldMagic.strokes;
    assert.ok(ink.count<ink.position.count*.43);
    assert.ok(light.count<light.position.count*.43);
    game.time=.78;
    draw();
    assert.ok(shape().length);
    const garden=shape();
    game.time+=.1;
    draw();
    if (reduced) assert.deepEqual(shape(),garden);
    else assert.notDeepEqual(shape(),garden);
  }
});

test('healing glints follow only visible captains who gained HP and throttle sustained wards independently', () => {
  const {app,game,hero,send,shape,draw,vision}=planted(1);
  const partner={...hero,id:7,x:22,spells:{effects:[]}};
  game.heroes.push(partner);
  game.castleRelations.sides.push(0);
  hero.spells.effects=[];
  const receipt=unit=>({id:unit.id,x:unit.x,z:unit.z,heal:.43});
  const ward=()=>{
    send({type:'brewzone',abilityKey:'heartwood',slot:2,x:36,z:18,recipients:[receipt(hero),receipt(partner)]});
    draw();
  };
  // Both healed captains are visible, but the ward center is not.
  vision[0].radius=3;
  ward();
  assert.equal(app._fieldMagic.queue.length,2);
  const both=shape();
  assert.ok(both.length);
  game.time=.13;
  ward();
  assert.equal(app._fieldMagic.queue.length,2);
  partner.weaveT=1;
  draw();
  assert.equal(app._fieldMagic.queue.length,1);
  assert.ok(shape().length<both.length);
  game.time=.81;
  ward();
  assert.deepEqual(app._fieldMagic.queue.map(c=>c.recipient),[hero.id]);
  partner.weaveT=0;
  game.time=.84;
  ward();
  assert.deepEqual(app._fieldMagic.queue.map(c=>c.recipient),[hero.id,partner.id]);
  vision.length=0;
  ward();
  assert.equal(shape().length,0);
  game.time=2.1;
  vision.push({x:21,z:18,radius:3});
  send({type:'brewzone',abilityKey:'heartwood',x:21,z:18,recipients:[{...receipt(hero),heal:0}]});
  draw();
  assert.equal(shape().length,0);
});

test('four simultaneous groves fit without suppressing the last cast, and hidden casts cannot change detail', () => {
  const {hero,app,game,seed,tree,draw,shape,send}=planted();
  seed.delay=0;
  seed.growth=3;
  seed.radius=3.55;
  hero.spells.effects=[seed,tree];
  draw();
  const single=shape();
  const others=Array.from({length:3},(_,i)=>{
    const copy=structuredClone(hero);
    copy.id=13+i;
    copy.x=80;
    for (const e of copy.spells.effects) e.x=80;
    return copy;
  });
  game.heroes.push(...others);
  draw();
  assert.deepEqual(shape(),single,'no change in detail across the fog boundary');
  for (const [i,other] of others.entries()) {
    other.x=17+3*i;
    for (const e of other.spells.effects) e.x=other.x;
  }
  for (const caster of [hero,...others]) {
    for (const x of [caster.x,caster.x+2]) send({heroId:caster.id,type:'groundstrike',
      slot:1,abilityKey:'wild_bloom',x,z:18,radius:3.2});
  }
  game.time=.17;
  draw();
  const {ink,light}=app._fieldMagic.strokes;
  assert.ok(ink.count<ink.position.count*.84);
  assert.ok(light.count<light.position.count*.84);
  assert.equal(app._fieldMagic.queue.length,8);
});

test('a heal reads as a plus from above with both arms equally visible', () => {
  const {app,hero,send,draw}=fixture('rowan',0,true);
  send({type:'brewzone',x:21,z:18,abilityKey:'heartwood',slot:2,
    recipients:[{id:hero.id,x:21,z:18,heal:35}]});
  draw();
  const {count,position,color}=app._fieldMagic.strokes.ink;
  const horizontal=[],vertical=[];
  for (let i=0;i<count;i++) {
    if (color.getY(i)<.75) continue;
    horizontal.push(position.getX(i));
    vertical.push(position.getY(i)*.63-position.getZ(i)*.78);
  }
  const span=values=>Math.max(...values)-Math.min(...values);
  assert.ok(span(horizontal)>.48);
  assert.ok(Math.abs(span(horizontal)-span(vertical))<.015);
});
