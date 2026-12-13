import assert from 'node:assert/strict';
import test from 'node:test';
import { Game } from '../src/game.js';
import { TerrainField } from '../src/terrain.js';
import { CONQUEST_ID, HEROES, SIM_DT, levelById } from '../src/config.js';
import { bannerHero } from '../src/briarford.js';
import { heroAbilityEntries } from '../src/hero-abilities.js';
import { updateConquestSpells } from '../src/hero-spells.js';
import { stateHash } from '../src/lockstep-hash.js';

const level = levelById(CONQUEST_ID);
const map = new TerrainField(level.seed, level.theme, level);
function create(key, snap) {
  const game = new Game(map, 'normal', [key,'sven','danny','draco'], snap, level.id, 'campaign', { rngSeed:1213 });
  if (snap) return game;
  const [h, ,foe] = game.heroes;
  Object.assign(h, { level:10, x:34, z:40.5, orderKind:'stop' });
  Object.assign(foe, { x:35.8, z:40.5 });
  game._refreshHeroDerived(h,false);
  game.zombies = [];
  game.units = [...game.heroes];
  return game;
}

function pending(key, slot) {
  const g = create(key), foe = g.heroes[2];
  g.exec({ t:'cast', slot, p:0, id:foe.id, x:foe.x, z:foe.z });
  g.events.length = 0;
  const effect = g.hero.spells.effects.find(e => e.slot === slot);
  assert.ok(effect, key + ' slot ' + slot);
  return { g, effect, due:Math.ceil(effect.delay / SIM_DT - 1e-8) };
}

test('each delayed field spell activates on its first due step and never one step early', () => {
  const late = [];
  for (const [key,base] of Object.entries(HEROES)) for (const { slot,ability } of heroAbilityEntries(bannerHero(base))) {
    if (ability.passive || !ability.delay) continue;
    const { g, effect, due } = pending(key,slot);
    const activated = () => !g.hero.spells.effects.includes(effect)
      || g.events.some(e => e.heroId === g.hero.id || e.fromId === g.hero.id);
    for (let step = 1; step < due; step++) {
      updateConquestSpells(g,SIM_DT);
      assert.equal(activated(),false,key + ' ' + slot + ' early at ' + step);
    }
    updateConquestSpells(g,SIM_DT);
    if (!activated()) late.push([key,slot,due]);
  }
  assert.deepEqual(late,[]);
});

test('channeling until the advertised step survives a rejoin, while moving one tick early cancels', () => {
  for (const [key,slot] of [['sniper',2],['alexander',3],['draco',2]]) {
    for (const interrupted of [false,true]) {
      const {g,due} = pending(key,slot);
      for (let step = 1; step < due; step++) updateConquestSpells(g,SIM_DT);
      const copy = create(key,JSON.parse(JSON.stringify(g.snapshot())));
      for (const run of [g,copy]) {
        const actor = run.hero;
        if (interrupted) actor.mx = 1;
        updateConquestSpells(run,SIM_DT);
        actor.mx = 1;
        updateConquestSpells(run,SIM_DT);
        assert.equal(actor.spells.effects.length,0,key);
        const released = run.events.filter(e => e.heroId === actor.id && (e.type === 'shot' || e.arrival === true));
        assert.equal(released.length,interrupted ? 0 : 1,key);
      }
      assert.equal(stateHash(copy),stateHash(g),key);
    }
  }
});

test('a field opening exactly on a step advertises the area before any damage has accrued', () => {
  for (const [key,slot] of [['sniper',0],['tynor',2],['nightshed',2]]) {
    const {g,effect,due} = pending(key,slot), foe = g.heroes[2];
    const hp = foe.hp, duration = effect.t;
    for (let step = 0; step < due; step++) updateConquestSpells(g,SIM_DT);
    assert.equal(effect.t,duration,key);
    assert.equal(foe.hp,hp,key);
    const area = g.events.filter(e => e.type === 'brewzone' && e.heroId === g.hero.id);
    assert.equal(area.length,1,key);
    updateConquestSpells(g,SIM_DT);
    assert.ok(Math.abs(hp-foe.hp-effect.damage*SIM_DT)<1e-8,key);
  }
});

test('Heartwood and Moonwake start at six steps and keep exactly one second between pulses', () => {
  for (const [key,count] of [['rowan',5],['vesper',4]]) {
    const {g} = pending(key,2), beats = [];
    for (let step = 1; step <= 170; step++) {
      updateConquestSpells(g,SIM_DT);
      if (g.events.some(e => e.heroId === g.hero.id && e.pulse > 0)) beats.push(step);
      g.events.length = 0;
    }
    assert.deepEqual(beats,Array.from({length:count}, (_,i) => 6 + i * 30),key);
  }
});
