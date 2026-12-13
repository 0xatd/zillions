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
    hit, cast('moon_stitch'), hit,
    { type:'groundstrike', heroId:26, abilityKey:'moon_stitch', thread:1 },
    { type:'spellhit', heroId:26, abilityKey:'silk_stream', damage:51 },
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

test('a delayed seal can follow the wave and finishing spell without awarding a missed combo',()=>{
  const hero={id:33};
  const cast=key=>({type:'cast',heroId:33,key});
  const hit=abilityKey=>({type:'spellhit',heroId:33,abilityKey,damage:20});
  const steps=drills.lina;
  const castAll=advanceDrill(steps,{at:0},hero,steps.map(s=>cast(s.key)),1);
  assert.deepEqual(castAll.pending,[0,1]);
  const two=advanceDrill(steps,castAll,hero,[
    hit(steps[1].key),hit(steps[2].key),{...hit(steps[0].key),heroId:9},
  ],2);
  assert.deepEqual(two.pending,[0]);
  assert.ok(!two.done);
  assert.ok(advanceDrill(steps,two,hero,[hit(steps[0].key)],2.1).done);
  assert.equal(advanceDrill(steps,two,hero,[hit(steps[0].key)],11).at,1);
});

test('an interrupted Waystone, an empty Kiln Heart and an ordinary Vanguard shot do not graduate',()=>{
  const hero={id:7};
  const last=(key,events)=>advanceDrill(drills[key],{at:2,until:20},hero,events,1).done;
  const signal=(type,abilityKey)=>({type,heroId:7,abilityKey});
  const waystone=signal('mend','relay_step');
  assert.ok(!last('draco',[{...waystone,arrival:false}]));
  assert.ok(last('draco',[{...waystone,arrival:true}]));
  const burst=signal('groundstrike','kiln_heart');
  assert.ok(!last('kesh',[{...burst,heat:0}]));
  assert.ok(last('kesh',[{...burst,heat:2}]));
  const step = (empowered)=>advanceDrill(drills.scott,{at:1,until:20},hero,[
    {type:'heroimpact',fromId:7,damage:32,empowered},
  ],2).at;
  assert.equal(step(null),1);
  assert.equal(step('fault_charge'),2);
});

test('throwing a ground spell into empty space does not earn practice credit',()=>{
  const g=new Game(map,'casual',fieldTeam(['sniper'],'casual'),null,level.id,'campaign',{rngSeed:721});
  preparePractice(g);
  const h=g.hero;
  const loop=(x,z)=>{
    g.exec({t:'cast',p:0,slot:0,x,z});
    let touches=0;
    for(let n=0;n<68;n++){
      g.update(SIM_DT);
      touches+=g.events.filter(e=>e.type==='practicecontact'&&e.heroId===h.id).length;
      g.events.length=0;
    }
    return touches;
  };
  assert.equal(loop(h.x-6,h.z),0);
  const post=g.conquest.sites[0];
  assert.equal(loop(post.x,post.z),1);
});
