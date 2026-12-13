import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Game } from '../src/game.js';
import { levelById, SIM_DT, CONQUEST_ID, HEROES } from '../src/config.js';
import { TerrainField } from '../src/terrain.js';
import { fieldTeam, bannerHero } from '../src/briarford.js';
import { heroAbilityEntries } from '../src/hero-abilities.js';
import { preparePractice } from '../src/hero-practice.js';
import { drills, drillSteps, advanceDrill } from '../src/hero-combos.js';

const binds = { ability1:'q', ability2:'w', ability3:'e', ability4:'r' };
const level = levelById(CONQUEST_ID);
const map = new TerrainField(level.seed, level.theme, level);

test('the Hall shows the actual slot order, including remaps and passives', () => {
  assert.deepEqual(Object.keys(drills).sort(), Object.keys(HEROES).sort());
  const def = bannerHero(HEROES.sniper);
  const steps = drillSteps(def, { ...binds, ability3:'v' });
  assert.deepEqual(steps.map(s => s.label), ['Q','V','R']);
  assert.deepEqual(steps.map(s => s.name), ['Thorn Rain','Windstep','Hawkeye']);
});

test('a miss, ally, late impact or ineffective hit cannot complete an Ice Break freeze', () => {
  const steps = drills.iska;
  const hero = { id:33 };
  const hit = { heroId:33, type:'spellhit', abilityKey:'rime_lance', damage:50 };
  const freeze = { ...hit, abilityKey:'ice_break', crit:true };
  const start = { at:0 };
  const partial = advanceDrill(steps, start, hero, [hit], 1);
  assert.equal(advanceDrill(steps, partial, hero, [
    { type:'cast', key:'ice_break', heroId:33 },
    { ...freeze, heroId:34 }, { ...freeze, damage:0 }, { ...freeze, crit:false },
  ], 2).at, 1);
  assert.equal(advanceDrill(steps, partial, hero, [freeze], 10).at, 0);
  assert.equal(advanceDrill(steps, partial, { ...hero, dead:true }, [freeze], 2).at, 0);
  assert.ok(advanceDrill(steps, start, hero, [hit, freeze], 1).done);
});

test('auto-attacking never rewinds a combo after spending its resource', () => {
  const hit = { type:'heroimpact', fromId:26, damage:3 };
  const cast = key => ({ type:'cast', heroId:26, key });
  assert.ok(advanceDrill(drills.vesper, { at:0 }, { id:26 }, [
    hit, cast('moon_stitch'), hit, cast('silk_stream'),
  ], 1).done);
});

// Play every lesson on the live starting ground. Only use ordinary
// commands with bots active and with the original fog, damage and mana.
for (const key of Object.keys(HEROES)) test(key + ' can finish the suggested practice combo', () => {
  const g = new Game(map, 'casual', fieldTeam([key], 'casual'), null, level.id, 'campaign', { rngSeed:9217 });
  preparePractice(g);
  const h = g.hero, post = g.conquest.sites[0], steps = drillSteps(h.def, binds);
  const entries = heroAbilityEntries(h.def);
  let progress = { at:0 };
  function advance(n) {
    for (let i = 0; i < n; i++) {
      g.update(SIM_DT);
      progress = advanceDrill(steps, progress, h, g.events, g.time);
      g.events.length = 0;
    }
  }
  const move = (x, z) => g.exec({ t:'horder', p:0, k:'move', x, z });
  if (['axe','rowan','kesh','john','sven'].includes(key)) {
    move(post.x - 1.5, post.z);
    advance(30);
  }
  for (const [i, step] of steps.entries()) {
    const guard = g.zombies.find(z => post.guardIds.includes(z.id) && !z.dead) || g.heroes[2];
    if (step.key) {
      const { ability, slot } = entries.find(e => e.ability.key === step.key);
      assert.ok(!ability.passive && step.label !== 'Hit');
      if (key === 'tynor' && step.key === 'faultline') {
        move(h.x - 4, h.z);
        advance(21);
      }
      const back = step.key === 'windstep' || step.key === 'relay_step';
      let x = back ? h.x - 3 : guard.x, z = back ? h.z : guard.z;
      const d = Math.hypot(x - h.x, z - h.z);
      if (ability.target === 'point' && d > ability.range) {
        x = h.x + (x - h.x) * (ability.range - .1) / d;
        z = h.z + (z - h.z) * (ability.range - .1) / d;
      }
      g.exec({ t:'cast', p:0, slot, x, z, id:guard.id });
    } else g.exec({ t:'focus', p:0, id:guard.id });
    for (let j = 0; j < 95 && progress.at === i; j++) advance(1);
    assert.equal(progress.at, i + 1, step.hint);
    advance(6);
  }
  assert.ok(progress.done);
});
