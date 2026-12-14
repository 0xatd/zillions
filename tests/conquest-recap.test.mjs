import test from 'node:test';
import assert from 'node:assert/strict';
import { CONQUEST_ID, levelById, SIM_DT } from '../src/config.js';
import { TerrainField } from '../src/terrain.js';
import { Game } from '../src/game.js';
import { fieldRecap, noteFieldHit } from '../src/conquest-recap.js';
import { stateHash } from '../src/lockstep-hash.js';

test('the last eight seconds of a single life show effective damage by group only', () => {
  const target = { hp:100 }, hidden = { hero:true, key:'danny', x:39, z:57, id:26 };
  const start = Math.round(8/SIM_DT);
  noteFieldHit(target, hidden, 12, 0);
  noteFieldHit(target, { key:'ranger' }, 20, 1);
  noteFieldHit(target, { type:'brute' }, 7.5, 26);
  noteFieldHit(target, { kind:'tower' }, 9, 39);
  noteFieldHit(target, hidden, 5, start);
  assert.equal(fieldRecap(target),null);
  target.hp = 30;
  noteFieldHit(target, hidden, 85, start);
  target.dead = true;
  assert.deepEqual(fieldRecap(target),{ total:71.5, rows:[
    {kind:'Heroes',amount:35}, {kind:'Troops',amount:20},
    {kind:'Defenses',amount:9}, {kind:'Guards',amount:7.5},
  ] });
  target.dead = false;
  assert.equal(fieldRecap(target),null);
  noteFieldHit(target, { type:'brute' }, 100, start+1);
  target.dead = true;
  assert.deepEqual(fieldRecap(target),{total:30,rows:[{kind:'Guards',amount:30}]});
  assert.equal(fieldRecap({...target}),null);
});

test('damage recap respects shields, overkill and seat identity and never alters lockstep', () => {
  const level = levelById(CONQUEST_ID);
  const g = new Game(new TerrainField(level.seed,level.theme,level),'normal',
    ['tynor','tiger','sniper','sven'],null,level.id,'campaign',{rngSeed:2019});
  const target = g.heroes[2];
  target.shieldHp = 75;
  target.hp = 92;
  g._damageUnit(target,50,null,g.hero,{pure:true,spell:true,evadeChecked:true});
  g._damageUnit(target,1000,null,g.zombies[0],{pure:true,spell:true,evadeChecked:true});
  const hash = stateHash(g);
  assert.deepEqual(fieldRecap(target),{ total:92, rows:[{kind:'Guards',amount:92}] });
  assert.equal(fieldRecap(g.hero),null);
  assert.equal(stateHash(g),hash);
  assert.doesNotMatch(JSON.stringify(g.snapshot()),/last-fight|Defenses|Guards/);
});
