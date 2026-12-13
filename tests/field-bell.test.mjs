import test from 'node:test';
import assert from 'node:assert/strict';
import { fixture } from './field-fx-fixture.mjs';
const { clearFieldMagic } = await import('../src/field-magic.js');

function rampart(seat=0,reduced=false) {
  const world=fixture('torren',seat,reduced);
  const { app,draw,hero }=world;
  hero.def.abilities=[
    {key:'horn_rush',spell:'stride',radius:1.55,range:6},
    {key:'iron_fleece',spell:'guard',radius:4.5,duration:2.5,capacity:4},
    {key:'bell_quake',spell:'taunt',radius:4.25,duration:1.5},
    {key:'sure_foot',passive:true,armor:[.06,.08,.1],capacity:3,duration:4},
  ];
  hero.def.trait=hero.def.abilities[3];
  const quake={kind:'taunt',key:'bell_quake',slot:2,x:21,z:18,t:1.5,radius:4.25};
  const guard={kind:'guard',key:'iron_fleece',slot:1,x:21,z:18,t:2.5,radius:4.5,counters:0};
  const heard=[];
  draw();
  const listen=()=>app._fieldMagic.audio.play=(a,l,p,k,c,o)=>heard.push([c,o.spell]);
  listen();
  return {...world,guard,quake,heard,listen};
}

test('Bell Quake is timed by the live taunt, with no replaying a missed beat through fog or restore', () => {
  const {game,app,hero,quake,heard,listen,vision,send,draw,shape}=rampart(1);
  // The effect stores its cast position while Torren moves.
  quake.x=71;
  hero.spells.effects=[quake];
  const cue={x:hero.x,z:hero.z,abilityKey:quake.key,slot:2};
  send({...cue,type:'cast'});
  draw();
  game.time=.53;
  quake.t=.97;
  draw();
  assert.ok(shape().length);
  draw();
  assert.deepEqual(heard,[['cast','bell_quake'],['sway','bell_quake']]);
  clearFieldMagic(app);
  draw();
  listen();
  const visible=vision.pop();
  game.time=1.1;
  quake.t=.4;
  draw();
  assert.equal(shape().length,0);
  vision.push(visible);
  draw();
  assert.equal(heard.length,2);
  assert.ok(shape().length);
  hero.spells.effects=[];
  game.time=1.5;
  send({...cue,type:'groundstrike'});
  draw();
  assert.deepEqual(heard.at(-1),['strike','bell_quake']);
  game.time=2.11;
  draw();
  assert.deepEqual(shape(),[]);
});

test('taunt arrows never point toward a concealed caller and both final notes play once when visible', () => {
  const {hero,rival,quake,game,draw,shape,vision,heard}=rampart(1);
  hero.spells.effects=[quake];
  draw();
  const plain=shape();
  rival.spellBuffs={['taunt:'+hero.id]:{kind:'taunt',t:1.4,mods:{taunt:hero.id}}};
  draw();
  assert.ok(shape().length>plain.length);
  for (const t of [1.21,.98,.77,.51,.49,.31]) {
    game.time=1.5-t;
    quake.t=t;
    draw();
  }
  assert.deepEqual(heard,[['sway','bell_quake'],['fall','bell_quake']]);
  vision[0]={x:rival.x,z:rival.z,radius:3};
  draw();
  assert.equal(shape().length,0);
  vision[0].radius=12;
  hero.weaveT=1;
  draw();
  assert.equal(shape().length,0);
  hero.weaveT=0;
  hero.dead=true;
  draw();
  assert.equal(shape().length,0);
});

test('each visible Iron Fleece counter turns a clasp gold with an ascending note and a special full answer', () => {
  const {hero,app,guard,draw,shape,send,heard,game}=rampart(0,true);
  hero.spells.effects=[guard];
  const cue={x:hero.x,z:hero.z,slot:1,abilityKey:guard.key};
  draw();
  let previous=shape();
  for (let counters=1;counters<=4;counters++) {
    guard.counters=counters;
    send({...cue,type:'fleececharge',counters});
    draw();
    assert.equal(app._fieldMagic.queue[0].recipient,hero.id);
    game.time+=.37;
    draw();
    assert.equal(app._fieldMagic.queue.length,0);
    const active=shape();
    assert.ok(active.length>previous.length);
    previous=active;
  }
  send({...cue,type:'groundstrike',counters:4});
  assert.equal(app._fieldMagic.queue.at(-1).counters,4);
  send({...cue,type:'groundstrike',counters:3});
  assert.deepEqual(heard.map(e=>e[0]),['clasp1','clasp2','clasp3','clasp4','finish','strike']);
});

test('Sure Foot preserves actual protected strength and ally clasps remain after leaving the radius', () => {
  const {hero,rival,game,draw,shape,vision}=rampart();
  game.castleRelations.sides[1]=0;
  const source='sure_foot:'+hero.id;
  const lengths=[];
  for (const n of [1,2,3]) for (const rate of hero.def.trait.armor) {
    hero.spellBuffs={[source]:{kind:'sure_foot',t:3,mods:{armor:n*rate}}};
    draw();
    const count=shape().length;
    if (!lengths[n]) lengths[n]=count;
    assert.equal(count,lengths[n]);
  }
  assert.ok(lengths[3]>lengths[2] && lengths[2]>lengths[1]);
  hero.spellBuffs={};
  rival.spellBuffs={['iron_fleece:'+hero.id]:{kind:'iron_fleece',t:1.43,mods:{armor:.19}}};
  draw();
  const guard=shape();
  assert.ok(guard.length);
  vision[0]={x:rival.x,z:rival.z,radius:4};
  draw();
  assert.deepEqual(shape(),guard);
  rival.spellBuffs={};
  draw();
  assert.deepEqual(shape(),[]);
});

test('four separate Iron Fleece and Bell Quake fields stay in budget at both motion settings', () => {
  for (const reduced of [false,true]) {
    const {hero,guard,game,app,quake,send,draw,shape}=rampart(0,reduced);
    guard.counters=4;
    hero.spells.effects=[guard,quake];
    for (let n=1;n<4;n++) {
      game.heroes.push({...structuredClone(hero),id:n+5,x:hero.x+n});
      game.castleRelations.sides.push(n%2);
    }
    draw();
    const base=shape();
    game.time=.21;
    quake.t=1.29;
    draw();
    if (reduced) assert.deepEqual(shape(),base);
    else assert.notDeepEqual(shape(),base);
    for (const h of game.heroes) if (h.key==='torren') {
      send({type:'groundstrike',slot:1,abilityKey:'iron_fleece',counters:4,heroId:h.id,x:h.x,z:h.z});
    }
    draw();
    assert.ok(shape().length>base.length);
    assert.equal(app._fieldMagic.strokes.crowded,true);
    for (const layer of app.scene.children) {
      const {drawRange,attributes}=layer.geometry;
      assert.ok(drawRange.count<attributes.position.count,layer.name+' reserves space for hits');
    }
  }
});
