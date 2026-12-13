import test from 'node:test';
import assert from 'node:assert/strict';
import { fixture } from './field-fx-fixture.mjs';

function quarry(seat=0,reduced=false) {
  const f=fixture('scott',seat,reduced);
  const impact=f.hero.def.trait={key:'fault_charge',passive:true,range:7};
  const quake={key:'aftershock',spell:'shock',delay:.25,echoDelay:.7,core:2.5,radius:4.4};
  f.hero.def.abilities=[
    {key:'hammer',cast:'aoeDmg',radius:3.6},
    {key:'stonebound',spell:'stride',radius:2.4},
    quake,impact,
  ];
  const effect={...quake,kind:quake.spell,x:26,z:18,slot:2};
  f.draw();
  const heard=[];
  f.app._fieldMagic.audio.play=(_audio,_listener,p,_key,cue,opts)=>heard.push([p.x,cue,opts.spell]);
  return {...f,effect,heard};
}

test('each Aftershock phase uses its own radius, timing and tone, with a safe central eye on the echo', () => {
  for (const reduced of [true,false]) {
    const {hero,app,game,draw,send,shape,effect,heard}=quarry(1,reduced);
    hero.spells.effects=[effect];
    draw();
    const first=shape();
    assert.ok(first.length);
    effect.echo=true;
    effect.delay=.68;
    draw();
    const second=shape();
    assert.notDeepEqual(second,first);
    for (const mesh of app.scene.children) {
      if (!mesh.visible) continue;
      const {position}=mesh.geometry.attributes;
      for(let i=0;i<mesh.geometry.drawRange.count;i++) {
        const d=Math.hypot(position.getX(i)-effect.x,position.getZ(i)-effect.z);
        assert.ok(d>effect.core*.7-.17);
      }
    }
    game.time=.25;
    effect.delay=.43;
    draw();
    if (reduced) assert.deepEqual(shape(),second);
    else assert.notDeepEqual(shape(),second);
    for (const radius of [effect.core,effect.radius]) {
      send({type:'groundstrike',slot:2,abilityKey:effect.key,x:26,z:18,radius});
    }
    assert.deepEqual(heard,[[26,'strike',effect.key],[26,'echo',effect.key]]);
    assert.deepEqual(app._fieldMagic.queue.map(c=>c.inner),[undefined,1.75]);
    assert.ok(app._fieldMagic.queue[0].life<effect.echoDelay/2,'spent center clears before the echo');
    hero.spells.effects=[];
    game.time=1;
    draw();
    assert.equal(shape().length,0);
  }
});

test('a charged block keeps its bright seam after restore and consumes no extra ability state', () => {
  const {hero,app,fire,draw,shape}=quarry();
  fire();
  draw();
  const plain=shape();
  const shot=hero.attackShots[0];
  shot.onHit={bonus:24,shards:7,dx:1,dz:0};
  draw();
  const charged=shape();
  assert.notDeepEqual(charged,plain);
  const original=structuredClone(shot);
  hero.attackShots=[original];
  assert.equal(app._fieldMagic.releases.has(original),false);
  draw();
  // A rejoined view lacks the frame of the actual hand position. The
  // charged facets come from the saved projectile and remain identical.
  assert.equal(shape().length,charged.length);
  assert.deepEqual(shot,original);
});

test('Fault Charge extends only the remaining distance from the throw and retains the bearing for overlapping centers', () => {
  for (const [tx,reach,yaw] of [[21,7,Math.PI],[25.5,2.5,Math.PI/2],[29,undefined,undefined]]) {
    const {hero,send,draw,shape,game,app}=quarry();
    hero.facing=-Math.PI/2;
    hero.x=24;
    send({type:'heroimpact',fx:21,fz:18,tx,tz:18,targetId:5,serial:4,
      empowered:'fault_charge',damage:63,dx:0,dz:-1});
    const fan=app._fieldMagic.queue[0].fan;
    assert.equal(fan?.length,reach);
    assert.equal(fan?.yaw,yaw);
    if (fan) assert.equal(fan.origin.x,tx);
    game.time=.13;
    draw();
    assert.ok(shape().length);
  }
});

test('the impact stays visible without reconstructing a fan from a concealed throw', () => {
  const {app,vision,draw,shape,send,heard}=quarry(1);
  vision[0]={x:26,z:18,radius:2};
  send({type:'herorelease',fx:21,fz:18,tx:26,tz:18,targetId:5,serial:4,empowered:'fault_charge'});
  send({type:'heroimpact',fx:21,fz:18,tx:26,tz:18,targetId:5,serial:4,empowered:'fault_charge',damage:78});
  draw();
  assert.deepEqual(heard,[[26,'contact','fault_charge']]);
  assert.equal(app._fieldMagic.queue[0].fan,undefined);
  assert.ok(shape().length);
});

test('Stonebound keeps its departure and impact independent through fog', () => {
  const {vision,send,draw,shape,heard,app}=quarry(1);
  vision[0]={x:26,z:18,radius:2};
  send({type:'stride',abilityKey:'stonebound',fx:21,fz:18,x:26,z:18,slot:1});
  const crossing=app._fieldMagic.queue[0];
  assert.equal(crossing.from,null);
  draw();
  assert.equal(shape().length,0);
  send({type:'groundstrike',abilityKey:'stonebound',x:26,z:18,slot:1,radius:2.4});
  draw();
  assert.deepEqual(heard,[[26,'strike','stonebound']]);
  assert.ok(shape().length);
});

test('four simultaneous leaps into the outer shock keep a fourth charged stone in both draw budgets', () => {
  for (const reduced of [false,true]) {
    const {hero,app,game,draw,shape,send,effect}=quarry(0,reduced);
    hero.spells.effects=[{...effect,echo:true,delay:.36}];
    for (let i=0;i<4;i++) {
      const h=i ? {...structuredClone(hero),id:i+5,x:20+i} : hero;
      if (i) {
        game.heroes.push(h);
        game.castleRelations.sides.push(i%2);
      }
      send({type:'stride',heroId:h.id,abilityKey:'stonebound',fx:19,fz:18,x:23,z:18,slot:1});
      send({type:'groundstrike',heroId:h.id,abilityKey:'stonebound',x:23,z:18,slot:1,radius:2.4});
      send({type:'heroimpact',heroId:h.id,fx:21,fz:18,tx:24,tz:18,damage:86,empowered:'fault_charge'});
    }
    game.time=.15;
    draw();
    assert.ok(shape().length);
    assert.equal(app._fieldMagic.strokes.crowded,true);
    for (const {geometry,name} of app.scene.children) {
      assert.ok(geometry.drawRange.count<geometry.attributes.position.count,name);
    }
  }
});
