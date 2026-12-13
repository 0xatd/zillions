import test from 'node:test';
import assert from 'node:assert/strict';
import { fixture } from './field-fx-fixture.mjs';
import { synthFieldSound } from '../src/field-audio.js';

test('Choir locates each entrance on its own safe ground and closes a gate lost to fog', () => {
  const {app,game,vision,draw,send,shape}=fixture('aaron',1);
  const spirits=[{id:16,x:20.73,z:21.36},{id:17,x:22.75,z:16.63}];
  send({type:'summon',slot:3,abilityKey:'choir',spirits,x:21,z:18,count:2});
  const gates=app._fieldMagic.queue;
  assert.deepEqual(gates.map(c=>c.p),spirits.map(({x,z})=>({x,z,y:app.map.groundY(x,z)})));
  game.time=.23;
  draw();
  const both=shape().length;
  vision[0]={...spirits[1],radius:2};
  draw();
  assert.equal(gates.length,1);
  assert.equal(gates[0].p.x,spirits[1].x);
  assert.ok(shape().length>0 && shape().length<both);
  game.time=.61;
  draw();
  assert.equal(shape().length,0);
  vision[0]={x:21,z:18,radius:1};
  send({type:'summon',slot:3,abilityKey:'choir',spirits,x:21,z:18,count:2});
  assert.equal(gates.length,0);
});

test('an isolated spirit in sight has one gate without revealing its caller or companion', () => {
  const {app,vision,send,draw,shape}=fixture('aaron',1,true);
  vision[0]={x:23,z:19,radius:1.2};
  const spirits=[{id:23,x:23,z:19},{id:24,x:22,z:16}];
  send({type:'summon',slot:3,abilityKey:'choir',spirits,x:21,z:18,count:2});
  send({type:'mend',slot:3,abilityKey:'choir',x:21,z:18,radius:7});
  send({type:'cast',slot:3,abilityKey:'choir',x:21,z:18});
  draw();
  assert.ok(shape().length>0);
  assert.deepEqual(app._fieldMagic.queue.map(c=>[c.type,c.p.x,c.p.z]),[['summon',23,19]]);
});

test('Still Ward opens at the delayed impact and remains legible without motion on either side', () => {
  function sample(seat,reduced) {
    const {app,hero,game,draw,shape,send}=fixture('aaron',seat,reduced);
    const ward={slot:2,key:'still_ward',kind:'ward',x:25,z:17,sx:21,sz:18,delay:.2,t:8,radius:4.2};
    hero.def.abilities[2]={key:ward.key,spell:'ward',delay:.2,duration:8,radius:4.2};
    hero.spells.effects=[ward];
    draw();
    const before=shape();
    assert.ok(before.length);
    game.time=.2;
    ward.delay=0;
    draw();
    const open=shape();
    assert.notDeepEqual(before,open);
    send({type:'groundstrike',abilityKey:ward.key,slot:2,x:25,z:17,radius:4.2});
    draw();
    assert.ok(shape().length>open.length);
    game.time=1;
    draw();
    assert.equal(app._fieldMagic.queue.length,0);
    if (reduced) assert.deepEqual(open,shape());
    else assert.notDeepEqual(open,shape());
    return open;
  }
  assert.notDeepEqual(sample(0,true),sample(1,true));
  sample(1,false);
});

test('the higher responding voices overlap at the heart of Choir and decay inside the rehearsal', () => {
  const pcm=synthFieldSound('aaron','cast','choir');
  const energy=(from,to)=>pcm.slice(from*pcm.length,to*pcm.length)
    .reduce((sum,v)=>sum+v*v,0);
  assert.ok(energy(.24,.54)>energy(.66,.96)*6);
  assert.ok(energy(.38,.57)>energy(.01,.2));
  assert.ok(Math.abs(pcm.at(-1))<.001);
});
