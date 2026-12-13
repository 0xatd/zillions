import test from 'node:test';
import assert from 'node:assert/strict';
import { fixture } from './field-fx-fixture.mjs';
const { Group }=await import('three');

function highlander(seat=0,reduced=false) {
  const f=fixture('axe',seat,reduced);
  const {hero,app}=f;
  hero.def.abilities=[
    {key:'berserkers_call',spell:'taunt',radius:3.15,duration:3},
    {key:'battle_hunger',spell:'curse',duration:12},
    {key:'culling_blade',spell:'cull',delay:.3,range:2},
    {key:'counter_helix',passive:true},
  ];
  const mesh=new Group(), edge=mesh.userData.muzzle=new Group();
  mesh.add(edge);
  edge.position.set(-.43,2.11,.92);
  mesh.rotation.y=hero.facing;
  const rec={mesh};
  app.unitMeshes.set(hero.id,rec);
  f.draw();
  const heard=[];
  app._fieldMagic.audio.play=(_audio,_listener,p,key,cue,opts)=>heard.push([p.x,cue,opts.spell]);
  return {...f,edge,rec,heard};
}

test('Brann draws the blade from the raised edge and turns even when Reversal misses', () => {
  const {hero,app,edge,draw,shape,impact,game,send,rec,heard}=highlander();
  impact();
  const contact=app._fieldMagic.queue[0];
  assert.ok(Math.abs(contact.sword.x-21.92)<1e-6);
  assert.ok(Math.abs(contact.sword.y-app.map.groundY(21,18)-2.11)<1e-6);
  game.time=.41;
  send({type:'cast',x:21,z:18,slot:3,abilityKey:'counter_helix',radius:2.75});
  assert.equal(rec.cast.dur,.38);
  assert.equal(rec.cast.kind,'counter_helix');
  draw();
  assert.deepEqual(heard.at(-1),[21,'cast','counter_helix']);
  const miss=shape();
  edge.position.y=1.23;
  draw();
  assert.notDeepEqual(shape(),miss);
  rec.cast=null;
  send({type:'groundstrike',x:21,z:18,slot:3,abilityKey:'counter_helix',radius:2.75});
  assert.equal(rec.cast.dur,.38);
  assert.equal(rec.cast.kind,'counter_helix');
  assert.equal(app._fieldMagic.queue.at(-1).yaw,hero.facing);
  assert.deepEqual(heard.at(-1),[21,'strike','counter_helix']);
  const before=game.time;
  game.time=before+.173;
  draw();
  assert.ok(shape().length>miss.length);
  hero.x=22;
  draw();
  assert.deepEqual(app._fieldMagic.queue.map(c=>c.p.x),[22,21]);
  game.time=before+.61;
  draw();
  assert.equal(shape().length,0);
});

test('Challenge follows real armor time and the oath ends on disguise, visibility loss or a kill', () => {
  const {hero,rival,draw,shape,vision}=highlander(1,true);
  hero.fortifyT=2.97;
  draw();
  assert.ok(shape().length);
  hero.fortifyT=0;
  draw();
  assert.equal(shape().length,0);
  hero.spells.effects=[{kind:'curse',key:'battle_hunger',t:8,slot:1,targetId:rival.id}];
  draw();
  const mark=shape();
  assert.ok(mark.length);
  vision[0]={x:21,z:18,radius:3};
  draw();
  assert.equal(shape().length,0);
  vision[0]={x:27,z:18,radius:3};
  draw();
  assert.deepEqual(shape(),mark);
  rival.x=28;
  draw();
  assert.notDeepEqual(shape(),mark);
  hero.spells.effects=[];
  draw();
  assert.equal(shape().length,0);
  const alternate=highlander();
  alternate.hero.spells.effects=[{kind:'curse',key:'battle_hunger',t:8,slot:1,targetId:5}];
  alternate.rival.weaveT=2;
  alternate.draw();
  assert.equal(alternate.shape().length,0);
});

test('Final Toll closes in on its moving target, but the victory horn needs a confirmed reset', () => {
  const {hero,rival,draw,shape,game,rec,app,send,heard}=highlander();
  const cast={abilityKey:'culling_blade',slot:2};
  send({...cast,type:'cast',x:21,z:18,targetX:27,targetZ:18});
  assert.equal(rec.cast.dur,.54);
  const effect={kind:'cull',key:cast.abilityKey,slot:2,delay:.21,targetId:rival.id};
  hero.spells.effects=[effect];
  game.time=.09;
  draw();
  const first=shape();
  effect.delay=.09;
  draw();
  assert.notDeepEqual(first,shape());
  hero.spells.effects=[];
  const hit={...cast,fx:21,fz:18,tx:27,tz:18,targetId:rival.id};
  send({...hit,type:'shot'});
  send({...hit,type:'spellhit',damage:186});
  draw();
  assert.deepEqual(heard.map(note=>note[1]),['cast','strike']);
  game.time+=1;
  send({...hit,type:'spellhit',damage:43,refreshed:true});
  game.time+=.21;
  draw();
  assert.deepEqual(heard.at(-1),[rival.x-.43,'renew','culling_blade']);
  assert.equal(app._fieldMagic.queue.length,1);
  assert.equal(app._fieldMagic.queue[0].refreshSide,1);
  assert.ok(shape().length);
});

test('a hidden turn and an evaded attack cannot grant a false spin or armor sound', () => {
  const {vision,send,rec,draw,shape,heard,hero}=highlander(1);
  vision[0]={x:27,z:18,radius:2};
  send({type:'cast',x:21,z:18,slot:3,abilityKey:'counter_helix',radius:2.75});
  send({type:'groundstrike',x:21,z:18,slot:3,abilityKey:'counter_helix',radius:2.75});
  draw();
  assert.equal(shape().length,0);
  assert.equal(rec.cast,undefined);
  assert.deepEqual(heard,[]);
  vision[0]={x:hero.x,z:18,radius:11};
  send({type:'heroimpact',kind:'melee',fx:21,fz:18,tx:22.6,tz:18,targetId:5,damage:0,evaded:true});
  draw();
  assert.ok(shape().length);
  assert.deepEqual(heard,[]);
});
