import test from 'node:test';
import assert from 'node:assert/strict';
import { fixture } from './field-fx-fixture.mjs';
const { clearFieldMagic } = await import('../src/field-magic.js');

function shadow(seat=0,reduced=false) {
  const world=fixture('danny',seat,reduced);
  const {hero,rival,app,draw}=world;
  hero.def.abilities=[
    {key:'weave',cast:'weave'},
    {key:'nightthorn',spell:'curse',duration:4},
    {key:'briar_snare',spell:'snare',radius:3.2,delay:.12,projectileSpeed:25},
    {key:'ambush',passive:true,duration:4},
  ];
  const curse={slot:1,kind:'curse',key:'nightthorn',targetId:rival.id,x:27,z:18,kills:0,t:4};
  const snare={slot:2,kind:'snare',key:'briar_snare',targetId:rival.id,x:27,z:18,sx:21,sz:18,
    delay:.36,radius:3.2,t:1.45};
  const cast={x:21,z:18,type:'cast',slot:0,abilityKey:'weave'};
  const hit={type:'weavehit',x:27,z:18,slot:0,abilityKey:'weave',targetId:rival.id};
  const heard=[];
  draw();
  app._fieldMagic.audio.play=(a,l,p,k,c,o)=>heard.push([c,o.spell,p.x,p.z]);
  return {...world,curse,snare,cast,hit,heard};
}

test('allies see a moving veil and the owner gets a motion-reduced fold, rivals see no part of either', () => {
  for (const seat of [0,1]) for (const reduced of [true,false]) {
    const {hero,draw,shape,game,heard,send,cast}=shadow(seat,reduced);
    hero.weaveT=2.8;
    hero.moving=true;
    send(cast);
    draw();
    assert.equal(!!shape().length,!seat);
    assert.equal(heard.length,seat ? 0 : 1);
    game.time=.91;
    draw();
    const first=shape();
    game.time=1.16;
    draw();
    if (seat || reduced) assert.deepEqual(shape(),first);
    else assert.notDeepEqual(shape(),first);
    game.castleRelations.sides[1]=0;
    draw();
    assert.ok(shape().length);
    hero.weaveT=0;
    draw();
    assert.equal(shape().length,0);
  }
});

test('an enemy sees and hears the cut only on the victim, independent of the concealed source', () => {
  const {hero,game,draw,shape,send,heard,hit,vision}=shadow(1);
  hero.weaveT=3;
  send(hit);
  draw();
  const cut=shape();
  assert.ok(cut.length);
  assert.deepEqual(heard,[['strike','weave',27,18]]);
  game.time=.87;
  hero.x=33;
  hero.z=16;
  hero.facing=4.4;
  send(hit);
  draw();
  assert.deepEqual(shape(),cut);
  assert.deepEqual(heard[0],heard[1]);
  game.time=1.62;
  vision[0].radius=4;
  send(hit);
  draw();
  assert.equal(heard.length,2);
  assert.equal(shape().length,0);
});

test('Nightthorn follows its host across restore and disappears on a kill, death or concealment', () => {
  const {hero,rival,app,game,draw,shape,curse,vision}=shadow(0,true);
  hero.spells.effects=[curse];
  vision[0]={x:rival.x,z:rival.z,radius:3};
  draw();
  const moon=shape();
  assert.ok(moon.length);
  rival.z+=1;
  draw();
  assert.notDeepEqual(shape(),moon);
  rival.z-=1;
  rival.weaveT=.22;
  draw();
  assert.equal(shape().length,0);
  rival.weaveT=0;
  clearFieldMagic(app);
  app.game=structuredClone(game);
  draw();
  assert.deepEqual(shape(),moon);
  const target=app.game.heroes[1];
  target.killCount=1;
  draw();
  assert.equal(shape().length,0);
  target.killCount=0;
  target.dead=true;
  draw();
  assert.equal(shape().length,0);
});

test('Ambush survives a restore in flight and a regular shot carries only a single crescent', () => {
  const {hero,fire,draw,shape,app,game}=shadow(0,true);
  fire();
  game.time=.17;
  draw();
  const single=shape();
  assert.ok(single.length);
  const shot=hero.attackShots[0];
  shot.onHit={bonus:36,slow:.57};
  draw();
  assert.ok(shape().length>single.length);
  clearFieldMagic(app);
  app.game=structuredClone(game);
  draw();
  assert.ok(shape().length>single.length);
  app.game.heroes[0].attackShots=[];
  draw();
  assert.equal(shape().length,0);
});

test('Briar Snare winds up in the casting hand, flies to the live target and pins only real victims', () => {
  const {app,hero,rival,snare,draw,send,shape,game,heard}=shadow();
  hero.spells.effects=[snare];
  const cue={slot:2,abilityKey:snare.key};
  send({...cue,type:'cast',x:21,z:18,targetX:27,targetZ:18});
  draw();
  const windup=shape();
  assert.ok(app._fieldMagic.launch.has(snare));
  game.time=.19;
  snare.delay=.17;
  rival.z+=1.39;
  draw();
  assert.notDeepEqual(shape(),windup);
  snare.rootT=.81;
  snare.delay=0;
  game.time=1;
  draw();
  assert.equal(shape().length,0);
  rival.spellBuffs={['thorn_root:'+hero.id]:{kind:'thorn_root',t:.81,mods:{root:1}}};
  draw();
  const purple=shape();
  assert.ok(purple.length);
  rival.spellBuffs['thorn_root:11']={kind:'thorn_root',t:1.43,mods:{root:1}};
  draw();
  assert.notDeepEqual(shape(),purple);
  rival.spellBuffs={};
  const strike={...cue,type:'groundstrike',x:27,z:18};
  send({...strike,radius:.9});
  draw();
  const plain=shape();
  game.time+=.74;
  send({...strike,radius:3.2});
  draw();
  assert.ok(shape().length>plain.length);
  assert.deepEqual(heard.map(e=>e[0]),['cast','strike','split']);
});

test('a witnessed shot finishes when Nix disappears, without following the hidden thrower', () => {
  const {app,hero,game,fire,draw,shape}=shadow(1);
  fire();
  game.time=.17;
  draw();
  const before=shape();
  assert.ok(before.length);
  hero.weaveT=2.9;
  hero.x+=4.31;
  hero.z-=2.87;
  draw();
  assert.deepEqual(shape(),before);
  clearFieldMagic(app);
  draw();
  assert.deepEqual(shape(),[],'a concealed launch cannot be reconstructed after a reconnect');
});

test('four overlapping branches, curses and hooked shots preserve both batch capacities', () => {
  for (const quality of ['low','high']) {
    const {hero,curse,snare,game,app,send,draw,shape}=shadow();
    app.tacticalVisuals={quality};
    hero.spells.effects=[curse,{...snare,delay:.109}];
    for (let i=1;i<4;i++) {
      game.heroes.push({...structuredClone(hero),id:i+5,x:21+i});
      game.castleRelations.sides.push(i%2);
    }
    for (const h of game.heroes) if (h.key==='danny') {
      send({type:'groundstrike',x:27,z:18,radius:3.2,heroId:h.id,slot:2,abilityKey:'briar_snare'});
      send({type:'spellhit',tx:27,tz:18,damage:61,heroId:h.id,slot:2,abilityKey:'briar_snare'});
    }
    game.time=.136;
    draw();
    assert.ok(shape().length);
    assert.equal(app._fieldMagic.strokes.crowded,true);
    for (const layer of app.scene.children) {
      const {drawRange,attributes}=layer.geometry;
      assert.ok(drawRange.count<attributes.position.count,quality+' '+layer.name);
    }
  }
});
