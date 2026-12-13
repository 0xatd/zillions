import test from 'node:test';
import assert from 'node:assert/strict';
import { fixture } from './field-fx-fixture.mjs';
const { Group }=await import('three');
const { syncFieldZones,clearFieldZones }=await import('../src/field-zones.js');

function serpent(seat=0,reduced=false) {
  const world=fixture('nightshed',seat,reduced);
  const {hero,app,draw}=world;
  hero.def.venom=true;
  hero.def.abilities=[
    {key:'faultline',spell:'wave',range:13,radius:1.25},
    {key:'phase_brake',spell:'tide',range:10,radius:2.45,speed:8,duration:3},
    {key:'soulbloom',spell:'ward',radius:3.8,duration:4,delay:.3},
    {key:'fracture_rounds',passive:true},
  ];
  const wave={key:'faultline',kind:'wave',slot:0,sx:21,sz:18,x:26.54,z:18,
    radius:1.25,remaining:7.46,dx:1,dz:0,delay:0};
  const tide={key:'phase_brake',kind:'tide',slot:1,sx:21,sz:18,x:24,z:18,
    remaining:4,endX:28,endZ:18,dx:1,dz:0,delay:0,t:3,radius:2.45};
  const ward={key:'soulbloom',kind:'ward',heal:9,slot:2,x:27,z:18,radius:3.8,t:4,delay:.26};
  const cast={type:'cast',slot:0,abilityKey:'faultline',x:21,z:18,targetX:27,targetZ:18};
  const gain={type:'nightshedEssence',count:1,x:27,z:18};
  const mark={type:'fracturemark',heroId:undefined,fromId:4,targetId:5,x:27,z:18,venom:true};
  const heard=[];
  draw();
  app._fieldMagic.audio.play=(a,l,p,k,c,o)=>heard.push([c,o.spell,p.x,p.z]);
  return {...world,heard,tide,wave,ward,cast,gain,mark};
}

test('the pool travels in both views, then drains in place, tracking actual reach across a save', () => {
  for (const seat of [0,1]) for (const reduced of [false,true]) {
    const {hero,game,tide,draw,shape,heard}=serpent(seat,reduced);
    hero.spells.effects=[tide];
    const snapshot=structuredClone(tide);
    draw();
    const moving=shape();
    assert.ok(moving.length);
    assert.deepEqual(snapshot,tide);
    game.time=.47;
    draw();
    if(reduced) assert.deepEqual(shape(),moving);
    else assert.notDeepEqual(shape(),moving);
    // The viewer cannot use a current tide to read its future endpoint.
    const sample=shape();
    tide.endX=31;
    tide.remaining=7;
    draw();
    assert.deepEqual(shape(),sample);
    const restored={...snapshot,x:28,remaining:0,t:2.59};
    hero.spells.effects=[restored];
    draw();
    const settled=shape();
    assert.notDeepEqual(settled,moving);
    hero.spells.effects=structuredClone(hero.spells.effects);
    draw();
    assert.deepEqual(shape(),settled);
    assert.equal(heard.length,0);
  }
});

test('Coil Tide carries a side-aware rim with no drain before landing and disposes it on concealment', () => {
  for (const seat of [0,1]) {
    const {app,hero,tide,ward}=serpent(seat);
    hero.spells.effects=[tide,ward];
    const draw=()=>syncFieldZones(app,()=>true);
    draw();
    const edge=app._fieldZones.get(tide);
    const blossom=app._fieldZones.get(ward);
    assert.equal(edge.name,seat ? 'field-zone-hostile' : 'field-zone-friendly');
    assert.equal(blossom.name,seat ? 'field-zone-hostile' : 'field-zone-healing');
    const count=()=>edge.geometry.drawRange.count;
    const full=count();
    const p=edge.geometry.attributes.position;
    const x=p.getX(0);
    tide.x=25;
    draw();
    assert.equal(app._fieldZones.get(tide),edge);
    assert.equal(p.getX(0),x+1);
    assert.equal(count(),full);
    tide.x=28;
    tide.remaining=0;
    tide.t=1.5;
    draw();
    assert.equal(count(),(full+edge.userData.base)/2);
    let disposed=0;
    edge.geometry.addEventListener('dispose',()=>disposed++);
    syncFieldZones(app,x=>x<27.5);
    assert.equal(edge.parent,null);
    assert.equal(disposed,1);
    clearFieldZones(app);
    assert.equal(blossom.parent,null);
  }
});

test('each committed count changes the fang and blossom without following later staff changes', () => {
  for (const slot of [0,2]) {
    const {hero,game,heard,send,wave,ward,cast,draw,shape}=serpent();
    const state=slot===0 ? wave : {...ward,delay:0,t:3.55};
    const signatures=[];
    for(let n=0;n<=3;n++) {
      hero.spells.effects=[{...state,essenceSpent:n}];
      send({...cast,slot,abilityKey:state.key,essenceSpent:n});
      assert.deepEqual(heard.at(-1),[n ? 'draw'+n : 'cast',state.key,21,18]);
      if (slot===2) {
        send({type:'groundstrike',slot,abilityKey:state.key,radius:state.radius,x:27,z:18,essenceSpent:n});
        assert.deepEqual(heard.at(-1),[n ? 'bloom'+n : 'strike',state.key,27,18]);
      }
      game.time=.81;
      draw();
      const sample=shape();
      assert.ok(sample.length);
      hero.spells.essence=(n+1)%6;
      draw();
      assert.deepEqual(shape(),sample);
      for (const prior of signatures) assert.notDeepEqual(prior,sample);
      signatures.push(sample);
      game.time=0;
    }
  }
});

test('one essence pickup follows the moving staff, only its owner hears it, and neither endpoint crosses fog', () => {
  for (const seat of [0,1]) {
    const {hero,game,heard,send,gain,app,draw,shape,vision}=serpent(seat);
    const mesh=new Group();
    const staff=mesh.userData.muzzle=new Group();
    mesh.add(staff);
    staff.position.set(0,1.75,.1);
    mesh.rotation.y=hero.facing;
    app.unitMeshes.set(hero.id,{mesh});
    hero.spells.essence=1;
    send(gain);
    game.time=.24;
    draw();
    const moving=shape();
    assert.equal(!!moving.length,!seat);
    assert.deepEqual(heard,seat ? [] : [['seed1','fracture_rounds',21,18]]);
    if (!seat) {
      staff.position.set(0,2.07,1.12);
      draw();
      assert.notDeepEqual(shape(),moving);
      assert.ok(Math.abs(app._fieldMagic.queue[0].end.x-22.12)<1e-7);
    }
    vision[0].radius=3;
    draw();
    assert.equal(shape().length,0);
    vision[0].x=27;
    send(gain);
    draw();
    assert.equal(shape().length,0);
    assert.equal(heard.length,seat ? 0 : 1);
  }
});

test('only the latest chord sounds on a multi-stack step and Viper Kiss cannot claim a crossed burst', () => {
  const {hero,game,heard,send,gain,mark,draw,shape}=serpent();
  hero.spells.essence=6;
  for (let i=4;i<=6;i++) send({...gain,count:i});
  assert.deepEqual(heard,[['seed6','fracture_rounds',21,18]]);
  game.time=1;
  send(mark);
  draw();
  const gem=shape();
  assert.ok(gem.length);
  game.time=2;
  send({...mark,type:'fractureburst',crossedBand:true});
  draw();
  assert.notDeepEqual(shape(),gem);
  assert.deepEqual(heard.at(-1),['split','fracture_rounds',27,18]);
});

test('the compact pool and ward budgets keep a fourth serpent visible through a full bloom', () => {
  for (const quality of ['high','low']) {
    const {hero,app,game,draw,shape,send,tide,ward,wave}=serpent();
    const bloom={...ward,t:3.82,delay:0,essenceSpent:3};
    hero.spells.effects=[{...tide,x:28,remaining:0,t:2.7},bloom,{...wave,essenceSpent:3}];
    app.tacticalVisuals={quality};
    for (let i=1;i<4;i++) {
      game.heroes.push({...structuredClone(hero),id:i+5,x:20+i});
      game.castleRelations.sides.push(i%2);
    }
    for (const h of game.heroes) if (h.key==='nightshed') {
      send({type:'spellhit',heroId:h.id,slot:0,abilityKey:wave.key,tx:27,tz:18,damage:94,crit:true});
      send({type:'groundstrike',heroId:h.id,slot:2,abilityKey:bloom.key,x:27,z:18,radius:3.8,essenceSpent:3});
      send({type:'fractureburst',heroId:h.id,targetId:5,x:27,z:18,venom:true});
    }
    game.time=.098;
    draw();
    assert.ok(shape().length);
    assert.equal(app._fieldMagic.strokes.crowded,true);
    for (const layer of app.scene.children) {
      const {drawRange,attributes}=layer.geometry;
      assert.ok(drawRange.count<attributes.position.count,quality+' '+layer.name);
    }
  }
});
