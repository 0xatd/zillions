import test from 'node:test';
import assert from 'node:assert/strict';
import { fixture } from './field-fx-fixture.mjs';

function duel(seat=0,reduced=false) {
  const world=fixture('corvin',seat,reduced);
  const { game, hero, rival, draw, app }=world;
  hero.level=4;
  hero.spells.mana=385;
  hero.def.abilities=[
    {key:'raven_step',name:'Raven Step',spell:'stride',duration:3.5,range:6.5,radius:1.25,mana:38},
    {key:'wing_recall',name:'Wing Recall',spell:'recall',returnRange:10,radius:2.7,mana:37,rankLevels:[2]},
    {key:'dusk_fall',name:'Dusk Fall',spell:'bolt',delay:.18,mana:85},
    {key:'sharp_quill',passive:true},
  ];
  game.clearStride=()=>true;
  const anchor={kind:'feather',slot:0,key:'raven_step',x:26,z:18,t:2.8};
  const target={targetId:rival.id,tx:rival.x,tz:rival.z};
  const dark={...target,slot:2,abilityKey:'dusk_fall',fx:hero.x,fz:hero.z};
  draw();
  const heard=[];
  app._fieldMagic.audio.play=(a,l,p,k,c,o)=>heard.push([c,o.spell]);
  return {...world,heard,anchor,dark,target};
}

test('the return feather matches the owner’s actual route, level, control, mana and cooldown', () => {
  const {game,hero,anchor,draw,shape,vision}=duel(0,true);
  hero.spells.effects=[anchor];
  draw();
  const gold=shape();
  assert.ok(gold.length);
  game.clearStride=()=>false;
  draw();
  const grey=shape();
  assert.ok(grey.length);
  assert.notDeepEqual(grey,gold);
  game.clearStride=()=>true;
  function check(apply,clear) {
    apply();
    draw();
    assert.deepEqual(shape(),grey);
    clear();
    draw();
    assert.deepEqual(shape(),gold);
  }
  check(()=>hero.dodgeT=.18,()=>hero.dodgeT=0);
  check(()=>hero.spells.mana=35,()=>hero.spells.mana=55);
  check(()=>hero.level=1,()=>hero.level=4);
  check(()=>hero.abilityCds=[0,4,0],()=>hero.abilityCds=[0,0,0]);
  check(()=>hero.x=15,()=>hero.x=21);
  check(()=>hero.x=26.3,()=>hero.x=21);
  for (const mod of ['root','stun']) {
    check(()=>hero.spellBuffs={control:{t:1,mods:{[mod]:1}}},()=>hero.spellBuffs={});
  }
  vision.length=0;
  draw();
  assert.deepEqual(shape(),[]);
});

test('an opponent cannot infer position or route from the visible feather', () => {
  const {hero,game,anchor,draw,shape,vision}=duel(1);
  hero.spells.effects=[anchor];
  vision[0]={x:26,z:18,radius:2.9};
  game.clearStride=()=>assert.fail('no hidden route checks for opponents');
  draw();
  const mark=shape();
  assert.ok(mark.length);
  hero.x=96;
  hero.spells.mana=1;
  hero.abilityCds=[1,2,3];
  hero.spellBuffs={control:{mods:{root:1},t:.64}};
  draw();
  assert.deepEqual(shape(),mark);
  vision.length=0;
  draw();
  assert.deepEqual(shape(),[]);
});

test('a blocked Wing Recall still slashes but cannot forge a return trail or return sound', () => {
  for (const travel of [false,true]) {
    const {hero,anchor,send,draw,shape,heard,app}=duel();
    const ab={slot:1,abilityKey:'wing_recall'};
    if (travel) send({...ab,type:'stride',fx:hero.x,fz:hero.z,x:anchor.x,z:anchor.z});
    send({...ab,type:'cast',x:travel ? anchor.x : hero.x,z:hero.z});
    send({...ab,type:'groundstrike',x:hero.x,z:hero.z,radius:2.7});
    draw();
    assert.ok(shape().length);
    const cues=app._fieldMagic.queue;
    const strike=cues.find(c=>c.type==='groundstrike');
    assert.equal(strike.p.x,hero.x);
    assert.equal(cues.some(c=>c.type==='stride'),travel);
    assert.equal(heard.some(([name])=>name==='return'),travel);
    assert.equal(heard.filter(([name])=>name==='strike').length,1);
  }
});

test('a disappearing target hides Dusk Fall, and only an actual reset grants a new quill', () => {
  const {hero,rival,send,draw,shape,game,heard,app,dark}=duel();
  hero.spells.effects=[{kind:'bolt',key:'dusk_fall',slot:2,targetId:rival.id,delay:.1}];
  draw();
  assert.ok(shape().length);
  rival.weaveT=1;
  draw();
  assert.equal(shape().length,0);
  const impact=refreshed=>{
    send({...dark,type:'shot'});
    send({...dark,type:'spellhit',damage:135,refreshed});
    draw();
  };
  impact(true);
  assert.deepEqual(heard,[]);
  assert.equal(shape().length,0);
  rival.weaveT=0;
  hero.spells.effects=[];
  impact(false);
  const hit=shape();
  assert.ok(hit.length);
  assert.deepEqual(heard,[['strike','dusk_fall']]);
  game.time=1;
  impact(true);
  assert.ok(shape().length>hit.length);
  assert.equal(heard.at(-1)[0],'renew');
  game.time+=.47;
  draw();
  assert.equal(app._fieldMagic.queue.length,1);
  assert.ok(shape().length);
  game.time+=.21;
  draw();
  assert.deepEqual(shape(),[]);
});

test('Sharp Quill sounds on release but the extra hit remains silent against a dodge or guard', () => {
  for (const damage of [0,62]) {
    const {send,draw,shape,heard,target,hero,app}=duel();
    const hit={...target,fx:hero.x,fz:hero.z,kind:'melee',serial:1};
    send({...hit,type:'herorelease',empowered:'sharp_quill'});
    send({...hit,type:'heroimpact',damage,empowered:damage ? 'sharp_quill' : undefined});
    draw();
    assert.ok(shape().length);
    const cue=app._fieldMagic.queue.find(c=>c.type==='contact');
    assert.equal(!!cue.empowered,damage>0);
    assert.equal(cue.blocked,!damage);
    assert.ok(cue.sword && cue.offhand);
    assert.deepEqual(heard[0],['release','sharp_quill']);
    assert.equal(heard.length,damage ? 2 : 1);
    if (damage) assert.deepEqual(heard[1],['contact','sharp_quill']);
  }
});

test('a missed talon follows through without a hit confirm', () => {
  const {send,heard,target,hero,app,sounds,draw,shape}=duel();
  const hit={...target,fx:hero.x,fz:hero.z,kind:'melee',serial:1};
  send({...hit,type:'herorelease',empowered:'sharp_quill'});
  send({...hit,type:'heroimpact',damage:0,evaded:true});
  draw();
  assert.ok(shape().length);
  assert.ok(app._fieldMagic.queue.find(c=>c.type==='contact').evaded);
  assert.deepEqual(heard,[['release','sharp_quill']]);
  assert.deepEqual(sounds,[]);
});

test('parallel dives and recalls stay inside the two shared batches, with reduced motion keeping the anchor', () => {
  const counts=[];
  for (const reduced of [false,true]) {
    const {send,draw,shape,game,hero,app,anchor,target}=duel(0,reduced);
    hero.spells.effects=[anchor];
    const step={type:'stride',abilityKey:'raven_step',slot:0,fx:26,fz:18,x:21,z:18};
    send(step);
    game.time=.13;
    draw();
    const first=shape();
    assert.ok(first.length);
    counts.push(first.length);
    for (let i=0;i<4;i++) {
      send({...step,abilityKey:'wing_recall',slot:1});
      send({type:'groundstrike',x:26,z:18,radius:2.7,abilityKey:'wing_recall',slot:1});
      send({...target,type:'shot',abilityKey:'dusk_fall',slot:2});
      send({...target,type:'spellhit',abilityKey:'dusk_fall',slot:2,refreshed:true,damage:103});
      send({...target,type:'heroimpact',empowered:'sharp_quill',serial:i+1,
        fx:21,fz:18,kind:'melee',damage:60});
    }
    draw();
    assert.ok(shape().length>first.length);
    assert.equal(app.scene.children.length,2);
    for (const layer of app.scene.children) {
      const {drawRange,attributes}=layer.geometry;
      assert.ok(drawRange.count<attributes.position.count,layer.name+' has room for more hits');
    }
    game.time=1;
    draw();
    assert.equal(app._fieldMagic.queue.length,0);
    assert.ok(shape().length,'only the feather remains');
  }
  assert.ok(counts[0]>counts[1]);
});
