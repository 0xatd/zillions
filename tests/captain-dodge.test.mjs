import test from 'node:test';
import assert from 'node:assert/strict';
import { CONQUEST_ID, DODGE_IFRAMES, levelById, SIM_DT } from '../src/config.js';
import { Game } from '../src/game.js';
import { TerrainField } from '../src/terrain.js';
import { updateHeroAttack } from '../src/hero-attacks.js';
import { dodgeInput } from '../scripts/captain-dodge.mjs';
import { issuePilotOrder } from '../scripts/captain-seats.mjs';

const level = levelById(CONQUEST_ID);
const map = new TerrainField(level.seed, level.theme, level);
function field() {
  const g = new Game(map,'normal',['sven','john','rowan','vesper'],null,level.id,'campaign',{rngSeed:1213});
  Object.assign(g.hero,{ x:33,z:40.5,cooldown:0 });
  Object.assign(g.heroes[2],{ x:34.5,z:40.5 });
  return g;
}

test('an East trial can roll a threatened melee attack after a visible windup', () => {
  const g = field(), [foe, , hero] = g.heroes;
  updateHeroAttack(g,foe,SIM_DT,1,hero,true);
  assert.ok(foe.attack.t > DODGE_IFRAMES);
  assert.equal(dodgeInput(hero,[foe],true),null);
  while (foe.attack.t > DODGE_IFRAMES) updateHeroAttack(g,foe,SIM_DT,1,hero,true);
  assert.equal(dodgeInput(hero,[foe]),null);
  assert.equal(dodgeInput(hero,[],true),null);
  const order = dodgeInput(hero,[foe],true);
  assert.equal(order.x,1);
  issuePilotOrder(g,2,order);
  assert.ok(hero.dodgeIT > 0);
  assert.equal(dodgeInput(hero,[foe],true),null);
  // Keep the formation fixed to isolate protection from stepping away.
  const before = hero.hp;
  updateHeroAttack(g,foe,foe.attack.t,1,hero,true);
  assert.equal(hero.hp,before);
  assert.ok(g.events.some(e => e.type === 'heroimpact' && e.evaded && e.targetId === hero.id));
});

test('the trial ignores other targets, hidden casts, roots and expired effects', () => {
  const g = field(), [hero, ally, foe] = g.heroes;
  const effect = { kind:'bolt', delay:.15, targetId:ally.id };
  foe.spells = { effects:[effect] };
  assert.equal(dodgeInput(hero,[foe],true),null);
  effect.targetId = hero.id;
  for (const kind of ['bolt','cull']) {
    effect.kind = kind;
    assert.equal(dodgeInput(hero,[foe]),null);
    assert.equal(dodgeInput(hero,[foe],true).x,1);
  }
  foe.weaveT = 1;
  assert.equal(dodgeInput(hero,[foe],true),null);
  foe.weaveT = 0;
  hero.spellBuffs = { lock:{kind:'root',t:1,mods:{root:1}} };
  assert.equal(dodgeInput(hero,[foe],true),null);
  hero.spellBuffs = {};
  effect.delay = 0;
  assert.equal(dodgeInput(hero,[foe],true),null);
  foe.attackShots = [{ id:hero.id, t:.2 }];
  assert.equal(dodgeInput(hero,[foe]).x,1);
});
