import test from 'node:test';
import assert from 'node:assert/strict';
import { HEROES } from '../src/config.js';
import { bannerHero } from '../src/briarford.js';
import { heroAbilityEntries } from '../src/hero-abilities.js';
import { CAST_AHEAD, castBarrier, recheckCast } from '../src/field-casting.js';
import { spellStateForBar } from '../src/spell-bar.js';

const make = (key='iska') => {
  const def = bannerHero(HEROES[key]);
  const actor = { key, def, level:4, hp:100, x:8,z:8, abilCd:.1,
    spells:{mana:def.mana,charges:{}} };
  const cmd = { t:'cast', p:0, slot:0, x:9,z:8 };
  return { actor, cmd, at:70, until:120 };
};

test('a cooling spell accepts its last four ticks, never an earlier, stunned or unaffordable input', () => {
  const r=make(), h=r.actor, entry=heroAbilityEntries(h.def)[0];
  const g={time:70, map:{size:80}};
  const bar = () => spellStateForBar(h,entry);
  assert.ok(castBarrier(h,0));
  assert.equal(castBarrier(h,0,CAST_AHEAD),'');
  assert.equal(bar().timer,'0.1s');
  assert.equal(bar().disabled,false);
  assert.equal(spellStateForBar(h,entry,null,0).state,'queued');
  assert.equal(recheckCast(g,h,r,5),null);
  h.abilCd=.14;
  assert.equal(bar().disabled,true);
  assert.ok(castBarrier(h,0,CAST_AHEAD));
  h.abilCd=0;
  assert.equal(recheckCast(g,h,r,5),true);
  h.spellBuffs={pin:{kind:'stun',t:.01,mods:{stun:1}}};
  assert.equal(recheckCast(g,h,r,5),false);
  h.spellBuffs={};
  h.spells.mana=0;
  assert.equal(recheckCast(g,h,r,5),false);
});

test('a charge belongs to its original hero, point and match instant', () => {
  const r=make('sniper'),h=r.actor,g={time:70.1,map:{size:80}};
  h.abilCd=0;
  h.spells.charges[0]={count:0,t:.06};
  assert.equal(recheckCast(g,h,r,5),null);
  h.spells.charges[0]={count:1,t:34};
  assert.equal(recheckCast(g,h,r,5),true);
  assert.equal(recheckCast(g,{...h},r,5),false);
  assert.equal(recheckCast(g,h,r,125),false);
  assert.equal(recheckCast({...g,time:71},h,r,5),false);
  r.cmd.x=67;
  assert.equal(recheckCast(g,h,r,5),false);
  h.dead=true;
  assert.equal(recheckCast(g,h,r,5),false);
});
