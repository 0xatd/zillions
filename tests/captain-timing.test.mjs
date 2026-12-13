import test from 'node:test';
import assert from 'node:assert/strict';
import { HEROES, SIM_DT } from '../src/config.js';
import { abilityCooldown, setAbilityCooldown, tickAbilityCooldowns } from '../src/hero-abilities.js';
import { fieldKit } from '../src/conquest-kits.js';
import { applyUnitBuff, tickUnitBuffs, unitBuffMod } from '../src/combat-buffs.js';

const steps = seconds => Math.ceil(seconds / SIM_DT - 1e-8);

test('all field cooldown ranks become ready on their advertised step and never a step early', () => {
  const late = [];
  for (const [key, base] of Object.entries(HEROES)) {
    const def = fieldKit(base);
    for (const [slot, ab] of def.abilities.entries()) {
      if (ab.passive) continue;
      for (const cooldown of [].concat(ab.cd)) {
        const h = { def };
        setAbilityCooldown(h, slot, cooldown);
        for (let i = 1; i < steps(cooldown); i++) tickAbilityCooldowns(h, SIM_DT, true);
        assert.ok(abilityCooldown(h, slot) > 0, key + ' ' + ab.key + ' early');
        tickAbilityCooldowns(h, SIM_DT, true);
        if (abilityCooldown(h, slot)) late.push([key, ab.key, cooldown]);
      }
    }
  }
  assert.equal(late.length, 0, JSON.stringify(late.slice(0, 3)));
});

test('last four ticks stay queued until cooldown reaches zero, preserving real fractions', () => {
  for (const remaining of [0, .0001]) {
    const hero = {};
    setAbilityCooldown(hero, 0, 12 + remaining);
    for (let i = 0; i < 356; i++) tickAbilityCooldowns(hero, SIM_DT, true);
    for (let i = 4; i > 0; --i) {
      assert.ok(Math.abs(abilityCooldown(hero, 0) - i * SIM_DT - remaining) < 1e-8);
      tickAbilityCooldowns(hero, SIM_DT, true);
    }
    assert.equal(abilityCooldown(hero, 0) === 0, remaining === 0);
  }
});

test('short rival controls and long field enhancements expire independently at 30 Hz', () => {
  for (const duration of [.25, .3, .55, .8, 1.3, 2.4, 3, 8, 20]) {
    const target = {};
    applyUnitBuff(target, 'stop', 1, duration, { stun:1 });
    applyUnitBuff(target, 'armor', 2, duration + .2, { armor:.5 });
    for (let i = 1; i < steps(duration); i++) tickUnitBuffs(target, SIM_DT, true);
    assert.equal(unitBuffMod(target, 'stun'), 1);
    tickUnitBuffs(target, SIM_DT, true);
    assert.equal(unitBuffMod(target, 'stun'), 0, String(duration));
    assert.equal(unitBuffMod(target, 'armor'), .5);
  }
});
