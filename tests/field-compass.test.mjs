import test from 'node:test';
import assert from 'node:assert/strict';
import { fixture } from './field-fx-fixture.mjs';

function mapmaker(seat=0,reduced=false) {
  const world=fixture('alexander',seat,reduced);
  const {app,hero,rival,draw}=world;
  hero.def.abilities=[
    {key:'trueflight',spell:'bolt',delay:.12},
    {key:'grenade',cast:'grenade',radius:4,hop:3.2},
    {key:'glass_sight',spell:'aim',duration:4},
    {key:'meridian',spell:'bolt',delay:1.35,channel:true},
  ];
  const line={kind:'bolt',key:'meridian',slot:3,targetId:rival.id,channel:true,
    sx:hero.x,sz:hero.z,x:rival.x,z:rival.z,delay:1.35};
  const cast={type:'cast',slot:3,abilityKey:line.key,x:21,z:18,targetX:27,targetZ:18};
  const rec={};
  app.unitMeshes.set(hero.id,rec);
  const heard=[];
  draw();
  app._fieldMagic.audio.play=(a,l,p,k,c,o)=>heard.push([c,o.spell]);
  return {...world,line,cast,rec,heard};
}

test('Meridian winds up and locks once, then movement cancels every guide and release', () => {
  const {hero,game,send,cast,line,draw,shape,app,heard,rec}=mapmaker();
  hero.spells.effects=[line];
  send(cast);
  draw();
  const early=shape();
  assert.ok(early.length);
  for (const delay of [1,.71,.65,.34,.22,.06]) {
    line.delay=delay;
    game.time=1.35-delay;
    draw();
  }
  assert.deepEqual(heard,[['cast','meridian'],['draw','meridian'],['lock','meridian']]);
  assert.notDeepEqual(shape(),early);
  hero.spells.effects=[];
  hero.moving=true;
  game.time=1.36;
  draw();
  assert.deepEqual(shape(),[]);
  assert.equal(app._fieldMagic.queue.length,0);
  assert.equal(rec.channelShot,undefined);
});

test('a hidden channel gives the visible target a warning that cannot point back to the source', () => {
  const {hero,draw,vision,line,shape,rival,heard,send,cast}=mapmaker(1);
  vision[0]={x:rival.x,z:rival.z,radius:3};
  hero.spells.effects=[line];
  send(cast);
  draw();
  const warning=shape();
  assert.ok(warning.length);
  hero.x-=3;
  hero.z+=2;
  line.sx=hero.x;
  line.sz=hero.z;
  draw();
  assert.deepEqual(shape(),warning);
  line.delay=.21;
  draw();
  assert.deepEqual(heard,[]);
  vision[0].radius=16;
  draw();
  assert.ok(shape().length>warning.length);
  assert.deepEqual(heard,[]);
  vision[0]={x:18,z:20,radius:3};
  draw();
  assert.equal(shape().length,0);
});

test('both bow captains release only from a visible shot, never a concealed shooter or target', () => {
  for (const [key,spell] of [['sniper','assassinate'],['alexander','meridian']]) {
    const {hero,rival,send,rec,heard,draw,shape}=mapmaker(1);
    hero.key=key;
    const shot={type:'shot',abilityKey:spell,heroKey:key,targetId:rival.id,fx:21,fz:18,tx:27,tz:18};
    hero.weaveT=.31;
    send(shot);
    draw();
    assert.ok(shape().length,'visible target still receives the hit');
    assert.equal(rec.channelShot,undefined);
    hero.weaveT=0;
    send(shot);
    assert.deepEqual(rec.channelShot,{t:.31,yaw:Math.PI/2});
    assert.deepEqual(heard.at(-1),['strike',spell]);
    const other=mapmaker();
    other.hero.key=key;
    other.rival.weaveT=1;
    other.send(shot);
    other.draw();
    assert.equal(other.shape().length,0);
    assert.equal(other.rec.channelShot,undefined);
  }
});

test('Trueflight keeps its launch point as a target moves, and Glass Sight persists only for the buff', () => {
  const {cast,hero,rival,send,app,line,draw,shape,game,fire}=mapmaker();
  const bolt={...line,key:'trueflight',slot:0,channel:false,delay:.08};
  hero.spells.effects=[bolt];
  send({...cast,slot:0,abilityKey:bolt.key});
  draw();
  const start=app._fieldMagic.launch.get(bolt);
  const arrow=shape();
  hero.z+=1;
  rival.z+=.59;
  draw();
  assert.notDeepEqual(shape(),arrow);
  assert.deepEqual(app._fieldMagic.launch.get(bolt),start);
  hero.spells.effects=[];
  game.time=1;
  draw();
  assert.equal(shape().length,0);
  hero.spells.aimT=3;
  draw();
  assert.ok(shape().length);
  fire();
  hero.spells.aimT=0;
  const release=app._fieldMagic.releases.get(hero.attackShots[0]);
  assert.equal(release.focus,true);
  draw();
  assert.ok(shape().length);
  hero.attackShots=[];
  game.time=1.31;
  draw();
  assert.equal(shape().length,0);
});

test('Vault blast and recoil depend on separate cues and hidden origin cannot leave a wake', () => {
  const {vision,send,draw,heard,shape,game,app}=mapmaker(1,true);
  const cue={slot:1,abilityKey:'grenade',fx:21,fz:18};
  const blast={...cue,type:'grenade',tx:26,tz:18,r:4};
  send(blast);
  draw();
  assert.equal(app._fieldMagic.queue.length,1);
  assert.deepEqual(heard,[['strike','grenade']]);
  assert.ok(shape().length);
  game.time=1;
  const stride={...cue,type:'stride',x:17.8,z:18};
  vision[0]={x:17.8,z:18,radius:2};
  send(stride);
  send(blast);
  draw();
  assert.equal(app._fieldMagic.queue.length,1);
  assert.equal(app._fieldMagic.queue[0].from,null);
  const landing=shape();
  assert.ok(landing.length);
  game.time=2;
  vision[0].radius=8;
  send(stride);
  draw();
  assert.ok(shape().length>landing.length);
});

test('distant phone view thickens the optical scale without widening the signature compass', () => {
  const {hero,app,draw,shape,line}=mapmaker();
  hero.spells.effects=[line];
  draw();
  const scene=shape();
  assert.equal(app._fieldMagic.strokes.lineScale,1);
  app.renderer={domElement:{clientHeight:390}};
  app.camera={fov:36};
  app.camDist=87;
  draw();
  assert.ok(app._fieldMagic.strokes.lineScale>1.5);
  assert.equal(shape().length,scene.length);
  assert.notDeepEqual(shape(),scene);
});
