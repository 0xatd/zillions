import test from 'node:test';
import assert from 'node:assert/strict';
import { castMotionSeconds, fieldShot, fieldCondition, showStride, fieldSwing } from '../src/field-combat-art.js';

test('Control takes priority over channels and expires with the actual source', () => {
  const h = {spells:{effects:[{channel:true, delay:.39}]},spellBuffs:{
    taunt:{mods:{taunt:8},t:1.35}, stun:{mods:{stun:1},t:.28},
  }};
  const enemy = {id:8};
  assert.equal(fieldCondition(h,[enemy]),'Stun 0.3');
  delete h.spellBuffs.stun;
  assert.equal(fieldCondition(h,[enemy]),'Taunt 1.4');
  enemy.dead = true;
  assert.equal(fieldCondition(h,[enemy]),'Cast 0.4');
  h.spells.effects = [];
  assert.equal(fieldCondition(h,[]),'');
});

test('A stride shows only the visible end and never traces a hidden path', () => {
  const rings = [];
  let points = 0;
  const app = { motionPreference:{matches:false}, _spawnAbilityRing(x){ rings.push(x); },
    map:{groundY:()=>0},burst(){points++;} };
  const event = {key:'windstep',fx:31,fz:40,x:36,z:40,radius:2};
  showStride(app,event,x => x>34);
  assert.deepEqual(rings,[36]);
  assert.equal(points,0);
  showStride(app,event,()=>true);
  assert.ok(points>0);
  points = 0;
  app.motionPreference.matches=true;
  showStride(app,event,()=>true);
  assert.equal(points,0);
});

test('Field shot wakes distinguish teams and melee wind-up resets cleanly', () => {
  assert.notEqual(fieldShot('sniper',false).trail,fieldShot('sniper',true).trail);
  assert.notEqual(fieldShot('tynor',false).sound,fieldShot('nightshed',false).sound);
  const mesh = () => ({rotation:{x:0,y:0,z:0}, position:{z:0}});
  const actor = {def:{melee:true}}, limbs = {armR:mesh(), armL:mesh()}, body = mesh();
  fieldSwing(actor,limbs,body,.9,0,false);
  assert.ok(body.rotation.y > 0);
  fieldSwing(actor,limbs,body,0,.9,false);
  assert.ok(body.rotation.y < 0);
  fieldSwing(actor,limbs,body,0,0,false);
  assert.equal(body.rotation.y,0);
  assert.equal(limbs.armR.rotation.z,0);
});

test('the Hall and the match share the same cast duration for each gesture', () => {
  assert.equal(castMotionSeconds({spell:'stride',delay:1}),.31);
  assert.equal(castMotionSeconds({spell:'pulse',delay:.35}),.46);
  assert.equal(castMotionSeconds({spell:'blast',delay:.5}),.64);
  assert.equal(castMotionSeconds(undefined),.46);
});
