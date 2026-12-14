import test from 'node:test';
import assert from 'node:assert/strict';
import { fixture } from './field-fx-fixture.mjs';

const miss = {type:'heroimpact',kind:'hero',targetId:5,fx:21,fz:18,tx:27,tz:18,serial:1,damage:0,evaded:true};

function vertices(app) {
  const layer = app._fieldMagic.strokes.ink;
  return layer.position.array.slice(0,3*layer.count);
}

test('a covered roll leaves the projectile on its original bearing without changing targeting or granting contact', () => {
  for (const key of ['sniper','vesper','lina']) {
    const {hero,rival,game,app,draw,fire,send,shape,labels,sounds} = fixture(key);
    fire();
    draw();
    app._fieldMagic.audio.play=()=>assert.fail('no impact sound for a miss');
    const shot = hero.attackShots[0];
    shot.t=.045;
    game.time=.2;
    draw();
    const path = shape();
    assert.ok(path.length);
    Object.assign(rival,{dodgeT:.21,dodgeIT:.11,dodgeX:0,dodgeZ:-1,z:16.5});
    const saved = structuredClone(shot);
    draw();
    assert.deepEqual(shape(),path);
    assert.deepEqual(shot,saved);
    hero.attackShots=[];
    send({...miss,tz:rival.z});
    draw();
    const tail=vertices(app);
    assert.ok(tail.length>0);
    assert.equal(app._fieldMagic.strokes.light.count,0);
    assert.equal(app._fieldMagic.queue[0].p.z,18);
    game.time+=.087;
    draw();
    assert.ok(vertices(app)[0]>tail[0],'the shaft crosses the old position');
    assert.deepEqual(labels,[]);
    assert.deepEqual(sounds,[]);
    game.time+=.1;
    draw();
    assert.deepEqual(shape(),[]);
  }
});

test('flying shots still home after protection runs out and shields still deflect', () => {
  const {hero,rival,game,app,fire,send,draw,shape}=fixture('sniper');
  fire();
  game.time=.18;
  draw();
  const path=shape();
  Object.assign(rival,{dodgeT:.2,dodgeIT:.1,z:16});
  draw();
  assert.ok(hero.attackShots[0].t>rival.dodgeIT);
  assert.notDeepEqual(shape(),path);
  hero.attackShots=[];
  send({...miss,evaded:false,tz:rival.z});
  draw();
  assert.equal(app._fieldMagic.queue[0].blocked,true);
});

test('an evaded shot needs two visible endpoints and fades in place at reduced motion', () => {
  const {app,game,send,draw,shape,vision,rival}=fixture('vesper',0,true);
  const eye=vision[0];
  eye.radius=4;
  send(miss);
  eye.x=27;
  send(miss);
  eye.radius=10;
  rival.weaveT=1;
  send(miss);
  draw();
  assert.deepEqual(shape(),[]);
  rival.weaveT=0;
  send(miss);
  draw();
  const held=vertices(app), first=shape();
  game.time+=.09;
  draw();
  assert.deepEqual(vertices(app),held);
  assert.notDeepEqual(shape(),first);
  eye.radius=1;
  draw();
  assert.deepEqual(shape(),[]);
});
