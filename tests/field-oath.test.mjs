import test from 'node:test';
import assert from 'node:assert/strict';
import { fixture } from './field-fx-fixture.mjs';
const { Group }=await import('three');

function knight(seat=0,reduced=false) {
  const f=fixture('sven',seat,reduced);
  const {hero,app}=f;
  const hammer={key:'storm_hammer',spell:'bolt',range:7,delay:.2,projectileSpeed:18,radius:2.5};
  hero.def.cleave={width:3,distance:6};
  hero.def.abilities=[hammer,
    {key:'warcry',spell:'buff',radius:7,duration:8},
    {key:'gods_strength',spell:'buff',duration:20,selfOnly:true},
    {key:'great_cleave',passive:true},
  ];
  const effect={...hammer,kind:'bolt',targetId:5,x:27,z:18,sx:21,sz:18,slot:0,delay:.2+6/18};
  const mesh=new Group();
  const hand=mesh.userData.ability=new Group(), blade=mesh.userData.muzzle=new Group();
  hand.position.set(.53,1.61,.47);
  blade.position.set(-.43,2.23,.71);
  mesh.add(hand,blade);
  mesh.rotation.y=hero.facing;
  app.unitMeshes.set(hero.id,{mesh});
  f.draw();
  const heard=[];
  app._fieldMagic.audio.play=(_audio,_listener,p,key,cue,opts)=>heard.push([p.x,cue,opts.spell]);
  return {...f,effect,hand,blade,heard};
}

test('Thunderclap stays held until the throw and retains the real socket when Aldren gives chase', () => {
  const {hero,rival,app,draw,send,shape,hand,effect,game}=knight();
  hero.spells.effects=[effect];
  send({type:'cast',abilityKey:effect.key,slot:0,x:21,z:18,targetX:27,targetZ:18});
  effect.delay=6/18+.015;
  draw();
  assert.equal(shape().length,0);
  assert.ok(!app._fieldMagic.launch.has(effect));
  hand.position.set(.28,1.27,1.03);
  effect.delay=6/18;
  game.time=.2;
  draw();
  const start=app._fieldMagic.launch.get(effect);
  assert.ok(Math.abs(start.x-22.03)<1e-5);
  assert.ok(Math.abs(start.y-app.map.groundY(21,18)-1.27)<1e-5);
  assert.ok(Math.abs(start.z-17.72)<1e-5);
  effect.delay=.17;
  draw();
  const airborne=shape();
  assert.ok(airborne.length);
  hand.position.set(-.5,2.04,.25);
  hero.x=23;
  draw();
  assert.deepEqual(shape(),airborne);
  rival.z=20;
  draw();
  assert.notDeepEqual(shape(),airborne);
  assert.equal(app._fieldMagic.launch.get(effect),start);
  rival.weaveT=1;
  draw();
  assert.equal(shape().length,0);
});

test('a witnessed Thunderclap impact stands alone when the windup stays beyond sight', () => {
  const {hero,draw,app,send,shape,effect,heard,vision}=knight(1,true);
  hero.spells.effects=[effect];
  vision[0]={x:27,z:18,radius:3};
  send({type:'cast',abilityKey:effect.key,slot:0,x:21,z:18,targetX:27,targetZ:18});
  effect.delay=.157;
  draw();
  assert.equal(shape().length,0);
  hero.spells.effects=[];
  send({type:'shot',slot:0,abilityKey:effect.key,targetId:5,fx:21,fz:18,tx:27,tz:18});
  draw();
  assert.equal(app._fieldMagic.queue[0].from,null);
  assert.deepEqual(heard,[[27,'strike',effect.key]]);
  assert.ok(shape().length);
});

test('Stand Fast catches the actual recipients and drops them from sight without recruiting late arrivals', () => {
  const {hero,rival,app,game,draw,send,shape}=knight();
  const buff={kind:'warcry',mods:{speed:.15,armor:.1},t:8};
  hero.spellBuffs={'warcry:4':buff};
  const ally={...structuredClone(hero),id:6,x:24,z:18};
  game.castleRelations.sides.push(0);
  game.heroes.push(ally);
  game.units=[...game.heroes,{id:7,x:34,z:18,hero:false},
    {id:8,x:25,z:19,hero:false,spellBuffs:{'warcry:4':buff}}];
  send({type:'cast',slot:1,abilityKey:'warcry',x:21,z:18});
  const standards=()=>app._fieldMagic.queue.filter(c=>c.type==='standard').map(c=>c.recipient);
  assert.deepEqual(standards(),[hero.id,ally.id,8]);
  assert.ok(!standards().includes(rival.id));
  game.units[3].x=22;
  ally.x=40;
  game.units[4].dead=true;
  draw();
  assert.deepEqual(standards(),[hero.id]);
  game.time=1;
  draw();
  assert.ok(shape().length);
  hero.spellBuffs={};
  draw();
  assert.equal(shape().length,0);
});

test('Lionheart changes the sound of real strikes and keeps the leading edge on the sword', () => {
  const {hero,app,heard,shape,game,draw,send,fire,impact}=knight();
  hero.spellBuffs={'gods_strength:4':{kind:'gods_strength',mods:{damage:1},t:20}};
  send({type:'cast',slot:2,abilityKey:'gods_strength',x:21,z:18});
  assert.ok(Math.abs(app._fieldMagic.queue[0].hand.y-2.23-app.map.groundY(21,18))<1e-6);
  game.time=.14;
  draw();
  assert.ok(shape().length);
  fire();
  impact();
  assert.deepEqual(heard.map(n=>n.slice(1)),[['cast','gods_strength'],['release','gods_strength'],['contact','gods_strength']]);
  assert.ok(app._fieldMagic.queue.at(-1).might);
  game.time=21;
  hero.spellBuffs={};
  fire();
  impact();
  assert.deepEqual(heard.slice(-2).map(n=>n[2]),[undefined,undefined]);
});

test('Broad Sweep honors a saved facing at coincident centers and omits the trail from a missing source', () => {
  const {app,game,vision,send,draw,shape}=knight();
  const cue={type:'groundstrike',slot:3,abilityKey:'great_cleave',fx:21,fz:18,x:21,z:18,dx:1,dz:0,radius:3};
  send(cue);
  game.time=.17;
  draw();
  assert.ok(shape().length);
  assert.equal(app._fieldMagic.queue[0].yaw,Math.PI/2);
  assert.equal(app._fieldMagic.queue[0].distance,6);
  game.time=2;
  vision[0]={x:27,z:18,radius:4};
  send({...cue,x:27});
  draw();
  assert.equal(app._fieldMagic.queue[0].distance,undefined);
  assert.equal(app._fieldMagic.queue[0].from,null);
});

test('the lion follows the moving sword and a rally in a dense wave reserves room for the other knights', () => {
  const {hero,app,game,draw,send,shape,blade}=knight();
  send({type:'cast',slot:2,abilityKey:'gods_strength',x:21,z:18});
  hero.x=22;
  blade.position.y=.87;
  game.time=.13;
  draw();
  const mask=app._fieldMagic.queue[0];
  assert.equal(mask.p.x,22);
  assert.ok(Math.abs(mask.hand.y-app.map.groundY(22,18)-.87)<1e-6);
  game.time=1;
  const troops=Array.from({length:72},(_,i)=>({id:i+20,x:20+.06*i,z:18,spellBuffs:{}}));
  const knights=[hero,...[6,7,8].map(id=>({...structuredClone(hero),id}))];
  game.heroes=knights;
  game.units=[...troops,...knights];
  game.castleRelations.sides=[0,0,0,0];
  for (const h of knights) {
    for (const u of game.units) {
      u.spellBuffs??={};
      u.spellBuffs['warcry:'+h.id]={kind:'warcry',t:7.9,mods:{speed:.15,armor:.18}};
    }
    send({type:'cast',heroId:h.id,slot:1,abilityKey:'warcry',x:21,z:18});
  }
  game.time=1.1;
  draw();
  assert.ok(shape().length);
  const crests=app._fieldMagic.queue.filter(c=>c.type==='standard');
  assert.equal(crests.filter(c=>!c.troop).length,16);
  assert.equal(crests.filter(c=>c.troop).length,32);
  for (const {geometry,name} of app.scene.children) {
    assert.ok(geometry.drawRange.count<geometry.attributes.position.count,name);
  }
});
