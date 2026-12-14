import test from 'node:test';
import assert from 'node:assert/strict';
import { fixture } from './field-fx-fixture.mjs';
const {Group}=await import('three');

function sword(reduced) {
  const w=fixture('turtle',0,reduced);
  const mesh=new Group(), grip=new Group();
  grip.name='weapon';
  grip.position.set(.25,1.53,0);
  const tip=mesh.userData.muzzle=new Group();
  tip.position.y=1;
  grip.add(tip);
  mesh.add(grip);
  mesh.rotation.y=w.hero.facing;
  w.app.unitMeshes.set(w.hero.id,{mesh});
  return {...w,grip};
}

test('Pell’s guard uses the actual blade, samples once per step, and discards a cancelled attack', () => {
  for (const reduced of [true,false]) {
    const {app,hero,game,grip,draw,shape,sounds}=sword(reduced);
    const attack=hero.attack={t:.12,duration:.28};
    draw();
    const initial=shape();
    assert.ok(initial.length);
    for (let i=0;i<8;i++) {
      game.time+=.013;
      attack.t-=.013;
      grip.rotation.x+=.14;
      draw();
      const current=shape();
      draw();
      assert.deepEqual(shape(),current,'a second draw per step cannot add geometry');
      if (reduced) assert.equal(current.length,initial.length);
      else assert.ok(current.length>initial.length);
    }
    assert.ok((app._fieldMagic.blades.get(attack)?.length || 0)<=6);
    hero.attack=null;
    draw();
    assert.deepEqual(shape(),[]);
    assert.deepEqual(sounds,[]);
    hero.attack={...attack};
    draw();
    assert.equal(shape().length,initial.length,'a new attack inherits no trail');
    assert.deepEqual(app._fieldMagic.queue,[]);
  }
});

test('Bastion passes a plate only to champions wearing the armor from this visible landing', () => {
  const event={type:'stride',key:'bastion',abilityKey:'bastion',slot:1,fx:17,fz:18,x:21,z:18,radius:3.5};
  const {hero,rival,vision,game,app,draw,send,shape}=fixture('turtle');
  game.castleRelations.sides[1]=0;
  rival.x=24;
  const buff={kind:'bastion',t:3,mods:{armor:.22}};
  hero.spellBuffs={'bastion:4':buff};
  rival.spellBuffs={'bastion:9':buff};
  send(event);
  assert.deepEqual(app._fieldMagic.queue.map(c=>c.type),['stride']);
  rival.spellBuffs['bastion:4']=buff;
  vision[0].radius=2;
  send(event);
  assert.equal(app._fieldMagic.queue.at(-1).type,'stride');
  vision[0].radius=9;
  game.time++;
  send(event);
  draw();
  const cue=app._fieldMagic.queue.at(-1);
  assert.equal(cue.type,'guard');
  assert.equal(cue.recipient,rival.id);
  assert.ok(shape().length);
  rival.z++;
  game.time+=.13;
  draw();
  assert.equal(cue.p.z,rival.z);
  rival.dead=true;
  draw();
  assert.deepEqual(app._fieldMagic.queue.map(c=>c.type),['stride']);
});
