import test from 'node:test';
import assert from 'node:assert/strict';
import { fixture } from './field-fx-fixture.mjs';
import { fieldCondition } from '../src/field-combat-art.js';

function preset(seat=0,reduced=false) {
  const world=fixture('iska',seat,reduced);
  const {hero}=world;
  hero.def.abilities=[
    {key:'rime_lance',spell:'wave',range:13,radius:1.4},
    {key:'ice_break',spell:'blast',radius:2.9,delay:.28},
    {key:'whiteout',spell:'pulse',radius:4.3,duration:4,delay:.35},
  ];
  const storm={key:'whiteout',kind:'pulse',slot:2,x:27,z:18,radius:4.3,
    delay:.35,t:4,pulses:0,total:4};
  return {...world,storm};
}

test('only the owner can see a ready Chill, while Freeze follows the actual control source for everyone', () => {
  for (const seat of [0,1]) {
    const {hero,rival,app,draw,shape,game,vision}=preset(seat);
    hero.spells.chill={[rival.id]:1.2};
    draw();
    assert.equal(!!shape().length,seat===0);
    const label=()=>fieldCondition(rival,game.heroes,game.time,app.myHero());
    assert.equal(label(),seat===0?'Chill 1.2':'');
    game.time=1.21;
    draw();
    assert.deepEqual(shape(),[]);
    const stun={kind:'rival_stun',t:.93,mods:{stun:1}};
    rival.spellBuffs={['rival_stun:'+hero.id]:stun};
    draw();
    const frozen=shape();
    assert.ok(frozen.length);
    assert.equal(label(),'Freeze 1.0');
    // The ice remains on a visible victim if its source retreats into fog.
    hero.x=96;
    draw();
    assert.deepEqual(shape(),frozen);
    rival.spellBuffs['rival_stun:11']={...stun,t:1.4};
    assert.equal(label(),'Stun 1.4');
    delete rival.spellBuffs['rival_stun:'+hero.id];
    draw();
    assert.deepEqual(shape(),[]);
    rival.spellBuffs['rival_stun:'+hero.id]=stun;
    vision.length=0;
    draw();
    assert.deepEqual(shape(),[]);
  }
});

test('the closing Whiteout has a separate sound even when the final pulse misses', () => {
  const {app,storm,hero,draw,shape,send,game,vision}=preset();
  hero.spells.effects=[storm];
  draw();
  const warning=shape();
  assert.ok(warning.length);
  const heard=[];
  app._fieldMagic.audio.play=(a,l,p,k,c,opts)=>heard.push([opts.spell,c]);
  const pulse=n=>send({type:'groundstrike',slot:2,abilityKey:storm.key,
    x:storm.x,z:storm.z,radius:storm.radius,total:4,pulse:n});
  const beats=[];
  for (let i=1; i<=4; ++i) {
    storm.pulses=i;
    storm.delay=0;
    storm.t=5-i;
    pulse(i);
    draw();
    assert.equal(app._fieldMagic.queue.length,1);
    assert.equal(app._fieldMagic.queue[0].final,i===4);
    beats.push(shape());
    game.time++;
  }
  assert.ok(beats[3].length>beats[0].length);
  assert.deepEqual(heard.map(e=>e[1]),['strike','strike','strike','finish']);
  vision.length=0;
  pulse(4);
  draw();
  assert.deepEqual(shape(),[]);
  assert.equal(heard.length,4);
  assert.equal(app._fieldMagic.queue.length,0);
});

test('a still storm keeps its preview and final warning without animating snow or gusts', () => {
  for (const reduced of [false,true]) {
    const {hero,draw,shape,storm,game}=preset(1,reduced);
    hero.spells.effects=[storm];
    draw();
    const before=shape();
    assert.ok(before.length);
    storm.delay=0;
    storm.pulses=2;
    storm.t=2.1;
    draw();
    const middle=shape();
    assert.notDeepEqual(before,middle);
    game.time=.12;
    draw();
    if (reduced) assert.deepEqual(shape(),middle);
    else assert.notDeepEqual(shape(),middle);
    storm.pulses=3;
    draw();
    assert.ok(shape().length>middle.length,'additional frost precedes the final pulse');
  }
});

test('an incoming Rime Lance cannot trail back through the shroud to a hidden caster', () => {
  const {hero,app,rival,draw,vision,shape}=preset(1);
  const lance={key:'rime_lance',kind:'wave',slot:0,x:27,z:18,radius:1.4,dx:1,dz:0,remaining:7};
  hero.spells.effects=[lance];
  vision[0]={x:rival.x,z:rival.z,radius:2.7};
  draw();
  assert.ok(shape().length);
  for (const layer of app.scene.children) {
    const {drawRange,attributes}=layer.geometry;
    for (let i=0;i<drawRange.count;i++) assert.ok(attributes.position.getX(i)>23.9);
  }
  lance.x=23;
  draw();
  assert.equal(shape().length,0);
});
