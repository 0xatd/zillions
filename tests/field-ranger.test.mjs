import test from 'node:test';
import assert from 'node:assert/strict';
import {fixture} from './field-fx-fixture.mjs';
const {Group}=await import('three');

test('Hawkeye has a launch even on a miss and opens its wings only on confirmed damage', () => {
  const {hero,app,send,draw,shape,labels,vision,game}=fixture('sniper');
  const shot={type:'shot',abilityKey:'assassinate',slot:2,targetId:5,fx:21,fz:18,tx:27,tz:18};
  const hit={type:'spellhit',abilityKey:shot.abilityKey,slot:2,targetId:5,tx:27,tz:18,damage:220};
  const heard=[];
  draw();
  app._fieldMagic.audio.play=(audio,listener,p,key,cue)=>heard.push([cue,p.x]);
  send(shot);
  draw();
  const release=shape();
  assert.ok(release.length);
  assert.deepEqual(labels,[]);
  assert.deepEqual(heard.map(n=>n[0]),['strike']);
  assert.ok(heard[0][1]<hero.x+1,'the local release is at the bow');
  game.time+=.6;
  draw();
  assert.deepEqual(shape(),[]);
  send(shot);
  send(hit);
  draw();
  assert.ok(shape().length>release.length);
  assert.deepEqual(heard.map(n=>n[0]),['strike','strike','impact']);
  assert.equal(heard[2][1],hit.tx);
  assert.equal(labels.length,1);
  vision[0].radius=3;
  send(shot);
  send(hit);
  assert.equal(heard.length,3,'an unseen target gets no leaked impact');
});

test('only the matching rolled Hawkeye flies past the target, without an endpoint flash', () => {
  const shot={type:'shot',abilityKey:'assassinate',slot:2,targetId:5,fx:21,fz:18,tx:27,tz:18};
  const dodge={type:'evade',dodgeId:5,x:27,z:18};
  for (const reduced of [false,true]) {
    const {app,game,send,draw,shape,labels,vision}=fixture('sniper',0,reduced);
    const heard=[];
    draw();
    app._fieldMagic.audio.play=(a,l,p,k,c)=>heard.push(c);
    const fire = (...events) => {
      game.time++;
      game.events=[shot,...events];
      send(shot);
      draw();
      return shape();
    };
    const normal=fire({type:'shieldproc'});
    assert.deepEqual(fire({...dodge,dodgeId:6}),normal);
    assert.deepEqual(fire({...dodge,x:27.3}),normal);
    assert.deepEqual(fire(dodge,{type:'spellhit',targetId:5,heroId:4,abilityKey:'assassinate'}),normal);
    const miss=fire(dodge);
    const reach = () => {
      const {ink}=app._fieldMagic.strokes;
      return Math.max(...Array.from({length:ink.count},(_,i)=>ink.position.getX(i)));
    };
    const first=reach();
    assert.ok(first>shot.tx+1);
    draw();
    assert.deepEqual(shape(),miss,'pause');
    game.time+=.07;
    draw();
    assert.ok(reduced ? reach()===first : reach()>first);
    assert.deepEqual(heard,Array(5).fill('strike'));
    assert.deepEqual(labels,[]);
    vision[0]={x:shot.tx,z:shot.tz,radius:2};
    draw();
    assert.deepEqual(shape(),[],'no incoming line from fog or glint on the dodger');
  }
});

test('a precision bonus is not telegraphed by the launched arrow', () => {
  const {hero,app,game,fire,send,draw,shape}=fixture('sniper');
  fire();
  draw();
  const ordinary=shape();
  hero.attackShots[0].onHit={stun:.2};
  draw();
  assert.deepEqual(shape(),ordinary);
  hero.attackShots=[];
  const impact={type:'heroimpact',kind:'hero',fx:21,fz:18,tx:27,tz:18,targetId:5,damage:34};
  const heard=[];
  app._fieldMagic.audio.play=(a,l,p,k,c,o)=>heard.push([c,o.spell]);
  game.time+=.5;
  send(impact);
  draw();
  const simple=shape();
  game.time+=.5;
  send({...impact,precision:true});
  draw();
  assert.ok(shape().length>simple.length);
  assert.deepEqual(heard,[['contact',undefined],['contact','headshot']]);
});

test('a target inside Fen or Vesper’s hand gets a release and contact without a backward projectile', () => {
  for (const key of ['sniper','vesper']) {
    const {hero,rival,app,game,fire,send,draw,shape,labels}=fixture(key);
    const mesh=new Group(), muzzle=mesh.userData.muzzle=new Group();
    mesh.rotation.y=hero.facing;
    mesh.add(muzzle);
    muzzle.position.set(0,1.53,1.41);
    app.unitMeshes.set(hero.id,{mesh});
    rival.x=hero.x+.76;
    fire();
    draw();
    assert.ok(shape().length);
    game.time=.16;
    draw();
    assert.deepEqual(shape(),[]);
    hero.attackShots=[];
    send({type:'heroimpact',kind:'hero',fx:21,fz:18,tx:rival.x,tz:18,targetId:5,damage:35});
    draw();
    assert.ok(shape().length);
    assert.equal(labels.length,1);
  }
});
