import test from 'node:test';
import assert from 'node:assert/strict';
import { Game } from '../src/game.js';
import { TerrainField } from '../src/terrain.js';
import { CONQUEST_ID, HEROES, SIM_DT, levelById } from '../src/config.js';
import { updateHeroAttack, tickHeroProjectiles } from '../src/hero-attacks.js';
import { updateConquestSpells } from '../src/hero-spells.js';
import { releaseCue } from '../src/hero-labels.js';

const level = levelById(CONQUEST_ID);
const field = new TerrainField(level.seed, level.theme, level);

function setup(key, snapshot) {
  const g = new Game(field, 'normal', [key,'sven','danny','draco'], snapshot, level.id, 'campaign', { rngSeed:1213 });
  if (!snapshot) {
    const [h,,target] = g.heroes;
    Object.assign(h, { x:34, z:40.5, level:10, orderKind:'hold', cooldown:0 });
    g._refreshHeroDerived(h, false);
    Object.assign(target, { x:35, z:40.5 });
    g.zombies = [];
    g.units = [...g.heroes];
  }
  return g;
}

test('all twenty release cues follow the actual attack, including cancelling and moving through recovery', () => {
  for (const key of Object.keys(HEROES)) {
    const g = setup(key), [h,,foe] = g.heroes;
    const tick = () => updateHeroAttack(g,h,SIM_DT,1,foe);
    assert.equal(releaseCue(h),null,key);
    tick();
    assert.deepEqual(releaseCue(h),{ phase:'windup', progress:0 },key);
    tick();
    const first = releaseCue(h);
    assert.ok(first.progress > 0 && first.progress < 1,key);
    const joined = setup(key,JSON.parse(JSON.stringify(g.snapshot())));
    assert.deepEqual(releaseCue(joined.hero),first,key);
    h.moving = true;
    tick();
    assert.equal(releaseCue(h),null,key);
    h.moving = false;
    assert.equal(g.events.some(e => e.type === 'herorelease'),false,key);

    for (let i = 0; i < 30; i++) {
      tick();
      if (g.events.some(e => e.type === 'herorelease')) break;
      assert.equal(releaseCue(h)?.phase,'windup',key);
    }
    assert.deepEqual(releaseCue(h),{ phase:'released', progress:1 },key);
    const recovered = setup(key,JSON.parse(JSON.stringify(g.snapshot())));
    assert.deepEqual(releaseCue(recovered.hero),releaseCue(h),key);
    for (let i=0; i<9; i++) tickHeroProjectiles(recovered,recovered.hero,SIM_DT);
    assert.equal(releaseCue(recovered.hero),null,key);
    h.moving = true;
    tick();
    assert.equal(releaseCue(h),null,key);
    for (let i=0; i<15; i++) tickHeroProjectiles(g,h,SIM_DT);
    assert.equal(g.events.filter(e => e.type === 'heroimpact').length,1,key);
  }
});

test('a real channel takes priority, stops on interruption, and never shows a premature release', () => {
  for (const [key,slot] of [['sniper',2],['alexander',3],['draco',2]]) {
    const g = setup(key), [h,,foe] = g.heroes;
    g.exec({ t:'cast', slot, p:0, id:foe.id, x:foe.x, z:foe.z });
    assert.deepEqual(releaseCue(h),{ phase:'channel', progress:0 },key);
    updateConquestSpells(g,SIM_DT);
    const next = releaseCue(h);
    assert.equal(next?.phase,'channel',key);
    assert.ok(next.progress > 0 && next.progress < 1,key);
    const joined = setup(key,JSON.parse(JSON.stringify(g.snapshot())));
    assert.deepEqual(releaseCue(joined.hero),next,key);
    h.mx = 1;
    updateConquestSpells(g,SIM_DT);
    assert.equal(releaseCue(h),null,key);
    for (let i=0; i<90; i++) updateConquestSpells(joined,SIM_DT);
    assert.equal(releaseCue(joined.hero),null,key);
  }
});
