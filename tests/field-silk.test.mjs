import test from 'node:test';
import assert from 'node:assert/strict';
import { fixture } from './field-fx-fixture.mjs';

function lunar(seat=0,reduced=false) {
  const world=fixture('vesper',seat,reduced);
  const { app,draw,hero }=world;
  hero.def.abilities=[
    {key:'moon_stitch',spell:'blast',radius:2.9,range:11,delay:.1},
    {key:'silk_stream',spell:'wave',radius:1.55,range:13.5,speed:19},
    {key:'moonwake',spell:'pulse',radius:5,duration:4,interval:1,delay:.2},
    {key:'silver_thread',passive:true,capacity:3},
  ];
  const wake={kind:'pulse',key:'moonwake',slot:2,x:21,z:18,t:4,radius:5,delay:0};
  const wave={kind:'wave',key:'silk_stream',slot:1,x:26,z:18,radius:1.55,dx:1,dz:0,remaining:8.5};
  const heard=[];
  draw();
  app._fieldMagic.audio.play=(a,l,p,k,c,o)=>heard.push([c,o.spell]);
  return {...world,wake,wave,heard};
}

test('only the owner hears and sees the thread counter, and one seam shows for each spent thread', () => {
  for (const seat of [0,1]) {
    const {hero,game,send,draw,shape,app,heard}=lunar(seat);
    const position={x:hero.x,z:hero.z};
    let last=0;
    for (let thread=0;thread<=3;thread++) {
      if (thread) {
        send({...position,type:'thread',slot:3,abilityKey:'silver_thread',thread});
        draw();
        if (seat===0) {
          assert.ok(shape().length);
          assert.deepEqual(heard.pop(),['take'+thread,'silver_thread']);
          assert.equal(app._fieldMagic.queue[0].recipient,hero.id);
        } else assert.equal(shape().length,0);
        game.time+=.61;
      }
      const cue={...position,slot:0,abilityKey:'moon_stitch',thread};
      send({...cue,type:'mend',recipients:[{...position,id:hero.id,heal:42}]});
      send({...cue,type:'groundstrike'});
      draw();
      assert.deepEqual(heard.pop(),['stitch'+thread,'moon_stitch']);
      assert.equal(heard.length,0);
      assert.deepEqual(app._fieldMagic.queue.map(e=>e.type),['heal','groundstrike']);
      assert.ok(shape().length>last);
      last=shape().length;
      game.time+=1;
    }
  }
});

test('the travelling moth distinguishes ally from rival and healing follows only visible recipients', () => {
  const views=[];
  for (const seat of [0,1]) {
    const {hero,game,send,draw,shape,heard,wave,vision}=lunar(seat);
    hero.spells.effects=[wave];
    draw();
    views.push(shape());
    assert.ok(shape().length);
    const cue={slot:1,abilityKey:wave.key};
    const mend={...cue,type:'brewzone',x:26,z:18,recipients:[{id:hero.id,x:21,z:18,heal:32}]};
    vision[0]={x:21,z:18,radius:3};
    draw();
    assert.deepEqual(shape(),[]);
    send(mend);
    send(mend);
    send({...cue,type:'spellhit',tx:26,tz:18,damage:57});
    draw();
    assert.ok(shape().length);
    assert.deepEqual(heard,[['mend','silk_stream']]);
    vision[0]={x:26,z:18,radius:3};
    game.time+=1;
    send(mend);
    send({...cue,type:'spellhit',tx:26,tz:18,damage:57});
    draw();
    assert.deepEqual(heard.at(-1),['strike','silk_stream']);
    assert.equal(heard.length,2);
  }
  assert.equal(views[0].length,views[1].length);
  assert.notDeepEqual(views[0],views[1]);
});

test('Moonwake sounds only on actual pulses, trails only moving allies with live haste', () => {
  for (const reduced of [true,false]) {
    const {hero,game,wake,send,draw,shape,heard}=lunar(0,reduced);
    hero.spells.effects=[wake];
    draw();
    const start=shape();
    game.time=.27;
    wake.t-=.27;
    draw();
    if (reduced) assert.deepEqual(shape(),start);
    else assert.notDeepEqual(shape(),start);
    assert.deepEqual(heard,[]);
    for (let pulse=1;pulse<=4;pulse++) {
      send({type:'mend',x:wake.x,z:wake.z,slot:2,abilityKey:wake.key,pulse,total:4});
      draw();
      assert.deepEqual(heard.pop(),['beat'+pulse,'moonwake']);
      game.time+=1;
      wake.t-=1;
    }
    hero.spells.effects=[];
    hero.spellBuffs={moonwake:{kind:'moonwake',t:.6,mods:{speed:1.18}}};
    draw();
    assert.equal(shape().length,0);
    hero.moving=true;
    draw();
    assert.equal(!!shape().length,!reduced);
    hero.spellBuffs={};
    draw();
    assert.equal(shape().length,0);
  }
});

test('four Moonwakes and four fully threaded casts fit both mesh budgets on both presets', () => {
  for (const quality of ['low','high']) {
    const {hero,app,game,wake,send,draw,shape}=lunar();
    app.tacticalVisuals={quality};
    hero.spells.effects=[wake];
    for (let n=1;n<4;n++) {
      game.heroes.push({...structuredClone(hero),id:5+n,x:hero.x+n});
      game.castleRelations.sides.push(n%2);
    }
    for (const h of game.heroes) if (h.key==='vesper') {
      const cue={x:h.x,z:h.z,heroId:h.id};
      send({...cue,type:'mend',slot:2,abilityKey:wake.key,pulse:4,total:4,
        recipients:[{...cue,id:h.id,heal:39}]});
      send({...cue,type:'groundstrike',slot:0,abilityKey:'moon_stitch',thread:3});
    }
    draw();
    assert.ok(shape().length);
    for (const layer of app.scene.children) {
      const {drawRange,attributes}=layer.geometry;
      assert.ok(drawRange.count<attributes.position.count,quality+' '+layer.name+' preserves hit space');
    }
  }
});
