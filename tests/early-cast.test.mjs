import test from 'node:test';
import assert from 'node:assert/strict';
import { HEROES } from '../src/config.js';
import { bannerHero } from '../src/briarford.js';
import { heroAbilityEntries } from '../src/hero-abilities.js';
import { CAST_AHEAD, castBarrier, recheckCast } from '../src/field-casting.js';
import { aimHint } from '../src/field-aim.js';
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

test('status on the card tracks the exact blocked spells and releases with the taunter', () => {
  for (const key of Object.keys(HEROES)) {
    const h = make(key).actor;
    const enemy = { id:7, dead:false };
    const g = { conquest:{}, heroes:[h,enemy] };
    h.abilCd = 0;
    for (const entry of heroAbilityEntries(h.def)) {
      const { ability:ab, slot } = entry;
      const movement = ab.spell === 'stride' || ab.spell === 'redeploy' || ab.cast === 'grenade';
      const base = ab.passive ? 'passive' : 'ready';
      const state = () => spellStateForBar(h,entry,null,null,g);
      const buff = mods => { h.spellBuffs = { check:{kind:'status', t:.1, mods} }; };
      const blocked = (label, prefix) => {
        const bar = state();
        assert.equal(bar.state,'blocked',ab.key);
        assert.equal(bar.meta,label,ab.key);
        assert.equal(bar.disabled,true,ab.key);
        assert.ok(bar.restriction.startsWith(prefix),ab.key);
        assert.equal(bar.restriction,castBarrier(h,slot,CAST_AHEAD,g),ab.key);
      };
      buff({ stun:1 });
      if (ab.passive) assert.equal(state().state,base,ab.key);
      else blocked('Stun','Stunned');
      buff({ root:1 });
      if (movement) blocked('Root','Rooted');
      else assert.equal(state().state,base,ab.key);
      enemy.dead = false;
      buff({ taunt:7 });
      if (!ab.passive) blocked('Taunt','Taunted');
      enemy.dead = true;
      assert.equal(state().state,base,ab.key);
      assert.equal(castBarrier(h,slot,0,g),'',ab.key);
    }
  }
});

test('a blocked spell stays unavailable through the early input window', () => {
  const {actor:h} = make('torren');
  const entry = heroAbilityEntries(h.def)[0];
  h.spellBuffs = { root:{kind:'root', t:.1, mods:{root:1}} };
  const state = () => spellStateForBar(h,entry);
  assert.equal(state().disabled,true);
  h.spellBuffs.root.t = 0;
  assert.equal(state().disabled,false);
  h.abilCd = 0;
  h.dodgeT = .03;
  assert.equal(state().meta,'Roll');
  h.dodgeT = 0;
  assert.equal(state().state,'ready');
});

test('Waystone asks for open ground while the other channels need a visible enemy', () => {
  for (const key of ['draco','sniper','alexander']) {
    const h = make(key).actor;
    const entry = heroAbilityEntries(h.def).find(e => e.ability.channel);
    const hint = aimHint(entry.ability);
    assert.match(hint,key === 'draco' ? /open ground/ : /visible enemy/);
    assert.match(hint,/stand still/i);
    h.mx = 1;
    assert.equal(spellStateForBar(h,entry).meta,'Stop');
  }
});
