import test from 'node:test';
import assert from 'node:assert/strict';
import { fixture } from './field-fx-fixture.mjs';
const { clearFieldMagic } = await import('../src/field-magic.js');

function forge(seat=0,reduced=false) {
  const world=fixture('kesh',seat,reduced);
  const { app,draw,hero }=world;
  hero.def.abilities=[
    {key:'cinder_fan',spell:'fan',halfAngle:55,range:5.4},
    {key:'kiln_heart',spell:'blast',radius:3.1},
    {key:'caldera',spell:'pulse',radius:3.6,duration:5,interval:1},
    {key:'hot_blood',passive:true,capacity:4},
  ];
  const field={kind:'pulse',key:'caldera',slot:2,x:21,z:18,t:5,radius:3.6,pulses:1,total:5};
  const heard=[];
  draw();
  app._fieldMagic.audio.play=(a,l,p,k,c,o)=>heard.push([c,o.spell]);
  return {...world,field,heard};
}

test('the fan follows aim and uses actual range and angle, even when the cast target is beyond sight', () => {
  for (const reduced of [false,true]) {
    const {hero,app,vision,send,draw,game,shape,heard}=forge(1,reduced);
    vision[0].radius=6;
    const cue={type:'cast',slot:0,abilityKey:'cinder_fan',x:21,z:18,targetX:31,targetZ:18};
    send(cue);
    draw();
    const cast=app._fieldMagic.queue[0];
    assert.equal(cast.aim,null);
    assert.equal(cast.yaw,Math.PI/2);
    assert.equal(cast.range,5.4);
    assert.equal(cast.halfAngle,55);
    const first=shape();
    assert.ok(first.length);
    game.time=1;
    hero.def.abilities[0].halfAngle=38;
    send(cue);
    draw();
    assert.notDeepEqual(shape(),first);
    send({type:'spellhit',slot:0,tx:24,tz:17,abilityKey:cue.abilityKey,damage:77});
    assert.deepEqual(heard.at(-1),['strike','cinder_fan']);
    game.time=2;
    vision[0].x=29;
    send(cue);
    draw();
    assert.deepEqual(shape(),[]);
    assert.equal(heard.length,3);
  }
});

test('Hot Blood counts only for its owner, a charged hit uses another claw and a dodge cannot scorch', () => {
  for (const seat of [0,1]) {
    const {app,hero,heard,send,draw,shape,game}=forge(seat);
    const point={x:hero.x,z:hero.z};
    for (let heat=1;heat<=4;heat++) {
      send({...point,type:'heat',slot:3,abilityKey:'hot_blood',heat});
      draw();
      if (seat) assert.deepEqual(shape(),[]);
      else {
        assert.equal(app._fieldMagic.queue[0].heat,heat);
        assert.deepEqual(heard.pop(),['coal'+heat,'hot_blood']);
      }
      game.time+=.53;
    }
    const cue={fx:21,fz:18,tx:22.8,tz:18,kind:'melee',empowered:'hot_blood',serial:2};
    send({...cue,type:'herorelease'});
    send({...cue,type:'heroimpact',damage:59});
    draw();
    const cut=shape().length;
    assert.ok(cut>0);
    assert.deepEqual(heard,[['release','hot_blood'],['contact','hot_blood']]);
    game.time+=.43;
    send({...cue,type:'heroimpact',damage:0,evaded:true,empowered:undefined});
    draw();
    assert.ok(shape().length<cut);
    assert.equal(heard.length,2);
  }
});

test('Kiln Heart shows and sounds the spent coals exactly once including same-step earnings', () => {
  const {hero,game,app,heard,send,shape,draw}=forge();
  hero.spells.heat=0;
  let last=0;
  for (let heat=0;heat<=4;heat++) {
    const cue={x:21,z:18,slot:1,abilityKey:'kiln_heart',heat};
    send({...cue,type:'mend',recipients:[{id:hero.id,x:21,z:18,heal:32+heat*15}]});
    send({...cue,type:'groundstrike'});
    draw();
    assert.deepEqual(heard.pop(),['burst'+heat,'kiln_heart']);
    assert.equal(heard.length,0);
    assert.deepEqual(app._fieldMagic.queue.map(e=>e.type),['heal','groundstrike']);
    assert.ok(shape().length>last);
    last=shape().length;
    game.time++;
  }
});

test('Caldera moves with the carrier and disappears with concealment, death or expiration', () => {
  const {hero,app,game,heard,send,shape,draw,field}=forge(1,true);
  hero.spells.effects=[field];
  draw();
  const hot=shape();
  assert.ok(hot.length);
  hero.x+=2.5;
  draw();
  assert.notDeepEqual(shape(),hot);
  hero.weaveT=.48;
  send({type:'groundstrike',x:hero.x,z:hero.z,slot:2,abilityKey:'caldera',pulse:1,total:5,heat:2});
  draw();
  assert.equal(heard.length,0);
  assert.equal(shape().length,0);
  hero.weaveT=0;
  hero.dead=true;
  draw();
  assert.equal(shape().length,0);
  hero.dead=false;
  hero.x-=2.5;
  field.t=2.62;
  game.time=2.38;
  draw();
  assert.deepEqual(shape(),hot);
  clearFieldMagic(app);
  app.game=structuredClone(game);
  draw();
  assert.deepEqual(shape(),hot);
  app.game.heroes[0].spells.effects=[];
  draw();
  assert.deepEqual(shape(),[]);
});

test('five separately timed vents and a four-captain eruption leave enough room for melee cues', () => {
  for (const quality of ['low','high']) {
    const {hero,field,app,game,send,draw,shape,heard}=forge();
    app.tacticalVisuals={quality};
    const vent=(h,pulse)=>send({type:'groundstrike',heroId:h.id,x:h.x,z:h.z,slot:2,
      abilityKey:'caldera',pulse,total:5,heat:4});
    for (let i=1;i<=5;i++) vent(hero,i);
    assert.deepEqual(heard.map(e=>e[0]),['strike','answer','strike','answer','finish']);
    game.time=1;
    hero.spells.effects=[field];
    hero.spells.heat=4;
    for (let n=1;n<4;n++) {
      game.heroes.push({...structuredClone(hero),id:5+n,x:hero.x+n});
      game.castleRelations.sides.push(n%2);
    }
    for (const h of game.heroes) if (h.key==='kesh') {
      vent(h,5);
      send({type:'cast',heroId:h.id,x:h.x,z:h.z,targetX:h.x+4,targetZ:h.z,
        slot:0,abilityKey:'cinder_fan'});
      send({type:'groundstrike',heroId:h.id,x:h.x,z:h.z,slot:1,abilityKey:'kiln_heart',heat:4});
    }
    game.time+=.2;
    draw();
    assert.ok(shape().length);
    for (const layer of app.scene.children) {
      const {drawRange,attributes}=layer.geometry;
      assert.ok(drawRange.count<attributes.position.count,quality+' '+layer.name+' reserves hit space');
    }
  }
});

test('hidden carried fields and expired cues cannot reduce the visible plate detail', () => {
  const {app,field,hero,game,send,draw,shape}=forge(0,true);
  hero.spells.effects=[field];
  draw();
  const normal=shape();
  const other={...structuredClone(hero),id:8,x:61};
  // Carried fields still store their original world position between ticks.
  other.spells.effects=Array.from({length:6},()=>({...field}));
  game.heroes.push(other);
  game.castleRelations.sides.push(1);
  for (let i=0;i<10;i++) send({type:'groundstrike',x:21,z:18,abilityKey:'kiln_heart',slot:1});
  game.time=1;
  draw();
  assert.equal(app._fieldMagic.strokes.crowded,false);
  assert.deepEqual(shape(),normal);
  other.x=23;
  other.weaveT=3;
  draw();
  assert.equal(app._fieldMagic.strokes.crowded,false);
  assert.deepEqual(shape(),normal);
  other.weaveT=0;
  draw();
  assert.equal(app._fieldMagic.strokes.crowded,true);
  assert.notDeepEqual(shape(),normal);
});
