import test from 'node:test';
import assert from 'node:assert/strict';
import { fixture } from './field-fx-fixture.mjs';
const { barrelDistance, halfTurns } = await import('../src/field-brew.js');

function wave(f,travel=1) {
  const ab={key:'barrel_roll',range:11,spell:'wave',radius:1.65,speed:13};
  const e={key:ab.key,kind:ab.spell,slot:2,radius:ab.radius,x:21+travel,z:18,sx:21,sz:18,
    dx:1,dz:0,remaining:10-travel};
  f.hero.def.abilities[2]=ab;
  f.hero.spells.effects=[e];
  return e;
}

test('Barrel Roll leaves the grip and rotates by actual ground travelled, including short aims', () => {
  const f=fixture('john');
  const e=wave(f,.51);
  f.send({type:'cast',slot:2,abilityKey:e.key,x:21,z:18,targetX:23.14,targetZ:18});
  assert.equal(f.app._fieldMagic.launch.get(e),f.app._fieldMagic.queue[0].hand);
  f.draw();
  assert.ok(f.shape().length);
  e.x=23;
  f.game.time=.56;
  f.draw();
  assert.equal(halfTurns(e),1);
  const end=f.shape();
  e.remaining=.01;
  f.draw();
  assert.deepEqual(f.shape(),end,'the same distance from launch gives the same angle');
  f.hero.spells.effects=[structuredClone(e)];
  f.draw();
  assert.deepEqual(f.shape(),end);
  e.x=21;
  e.z=14;
  assert.equal(barrelDistance(e),4);
  assert.equal(halfTurns(e),2);
});

test('each observed half-turn rolls once at the keg, across a restore and leaving fog', () => {
  const f=fixture('john',1);
  const e=wave(f);
  f.draw();
  const notes=[];
  f.app._fieldMagic.audio.play=(_audio,_listener,p,key,cue)=>notes.push([p.x,key,cue]);
  f.vision[0]={x:27,z:18,radius:2.2};
  e.x=23;
  f.draw();
  e.x=24.8;
  f.draw();
  assert.equal(notes.length,0);
  e.x=25;
  f.draw();
  f.draw();
  const restore=structuredClone(e);
  restore.x=27;
  f.hero.spells.effects=[restore];
  f.draw();
  restore.x=29;
  f.draw();
  assert.deepEqual(notes,[[25,'john','roll'],[29,'john','roll']]);
  f.hero.spells.effects=[];
  f.draw();
  assert.equal(f.shape().length,0);
  f.send({type:'mend',abilityKey:e.key,slot:2,x:29,z:18,radius:3.5});
  f.draw();
  assert.equal(notes.at(-1)[2],'break');
  assert.ok(f.shape().length);
});

test('only Reprieve staggers produce a fresh splash, with a static puddle in reduced motion', () => {
  const {game,app,send,shape,draw}=fixture('john',0,true);
  const brew={x:22,z:18,r:4.2,t:4,tickT:1.4,ownerSeat:0};
  game.brews=[brew];
  draw();
  const quiet=shape();
  assert.ok(quiet.length);
  brew.tickT=.31;
  game.time+=1.09;
  for(const abilityKey of ['hearthmist','barrel_roll','silk_stream']) {
    send({type:'brewzone',abilityKey,slot:1,x:22,z:18,r:3.2});
  }
  draw();
  assert.deepEqual(shape(),quiet);
  assert.equal(app._fieldMagic.queue.length,0);
  send({type:'brewzone',abilityKey:'brew',slot:0,x:22,z:18,r:4.2});
  draw();
  assert.ok(shape().length>quiet.length);
  assert.equal(app._fieldMagic.queue.length,1);
  game.brews=[];
  game.time+=1;
  draw();
  assert.equal(shape().length,0);
});

test('Second Wind answers in two registers according to the actual doubled heal', () => {
  function take(soaked) {
    const f=fixture('john');
    f.draw();
    const notes=[];
    f.app._fieldMagic.audio.play=(_audio,_listener,_p,_key,cue)=>notes.push(cue);
    f.send({type:'mend',slot:3,abilityKey:'second_wind',x:21,z:18,radius:1.5,soaked,
      recipients:[{id:4,x:21,z:18,heal:3}]});
    f.hero.x=24.1;
    f.game.time=.11;
    f.draw();
    assert.deepEqual(notes,[soaked ? 'double' : 'mend']);
    assert.deepEqual(f.app._fieldMagic.queue.map(c=>[c.type,c.p.x]),[['heal',24.1],['mend',24.1]]);
    return f.shape().length;
  }
  assert.ok(take(true)>take(false));
});

test('an unwitnessed pour stays silent and the incoming mist opens at its visible location only', () => {
  const f=fixture('john',1);
  f.draw();
  const notes=[];
  f.app._fieldMagic.audio.play=(_audio,_listener,p,key,cue)=>notes.push([p.x,key,cue]);
  f.vision[0]={x:28,z:18,radius:2.1};
  f.send({type:'cast',slot:1,abilityKey:'hearthmist',x:21,z:18,targetX:28,targetZ:18,radius:3.2});
  f.send({type:'brewzone',slot:0,abilityKey:'brew',x:21,z:18,r:4.2});
  f.draw();
  assert.equal(f.shape().length,0);
  assert.deepEqual(notes,[]);
  f.send({type:'groundstrike',slot:1,abilityKey:'hearthmist',x:28,z:18,radius:3.2});
  f.game.time=.12;
  f.draw();
  assert.deepEqual(notes,[[28,'john','strike']]);
  assert.ok(f.shape().length);
  f.vision.length=0;
  f.draw();
  assert.equal(f.shape().length,0);
});

test('four rolling kegs amidst mash, mist, strikes and sprays leave room in both batches', () => {
  for (const reduced of [false,true]) {
    const f=fixture('john',0,reduced);
    wave(f,6);
    f.hero.def.abilities[1]={key:'hearthmist',spell:'ward',radius:3.2};
    f.hero.spells.effects.push({slot:1,kind:'ward',key:'hearthmist',x:26,z:18,t:3,radius:3.2});
    f.game.brews=[];
    for (let i=0;i<4;i++) {
      const h=i ? {...structuredClone(f.hero),id:5+i,x:21+i} : f.hero;
      if (i) {
        f.game.heroes.push(h);
        f.game.castleRelations.sides.push(i%2);
      }
      f.game.brews.push({ownerSeat:f.game.heroes.indexOf(h),x:h.x,z:h.z,t:3,r:4.2,tickT:.8});
      f.send({type:'brewzone',heroId:h.id,abilityKey:'brew',slot:0,x:h.x,z:h.z,r:4.2});
      f.send({type:'spellhit',heroId:h.id,abilityKey:'barrel_roll',slot:2,tx:27,tz:18,damage:105});
      f.send({type:'groundstrike',heroId:h.id,abilityKey:'hearthmist',slot:1,x:26,z:18,radius:3.2});
    }
    f.game.time=.15;
    f.draw();
    assert.ok(f.shape().length);
    assert.equal(f.app._fieldMagic.strokes.crowded,true);
    for (const {name,geometry} of f.app.scene.children) {
      assert.ok(geometry.drawRange.count<geometry.attributes.position.count,name);
    }
  }
});
