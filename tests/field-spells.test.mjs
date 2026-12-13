import '../scripts/resolve-three.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { CONQUEST_ID, HEROES, levelById } from '../src/config.js';
import { Game } from '../src/game.js';
import { TerrainField } from '../src/terrain.js';
import { updateSpells } from '../src/hero-spells.js';
import { stateHash } from '../src/lockstep-hash.js';
import { setFogViewer } from '../src/fog-of-war.js';
import { FIELD_PAINT } from '../src/field-combat-art.js';
const { Scene } = await import('three');
const { consumeFieldEvent, syncFieldMagic, clearFieldMagic } = await import('../src/field-magic.js');
const { syncFieldZones, clearFieldZones } = await import('../src/field-zones.js');

const lane = levelById(CONQUEST_ID);
const vision = [{ x:30,z:40,radius:19 }];
const seen = () => true;
function duel(key) {
  const map = new TerrainField(lane.seed,lane.theme,lane);
  const game = new Game(map,'normal',[key,'draco','turtle','aaron'],null,lane.id,'campaign',{rngSeed:41517});
  const [hero,ally,enemy] = game.heroes;
  Object.assign(hero,{ level:12,x:30,z:40,orderKind:'stop' });
  Object.assign(ally,{ x:31.25,z:42 });
  Object.assign(enemy,{ x:31.8,z:40 });
  game.events.length = 0;
  setFogViewer(game,0);
  return {
    game,map,scene:new Scene(),myHero:()=>hero,
    motionPreference:{ matches:false },audio:{ hitConfirm(){} },
    hitFeedback:{ show(){},addSpellHit(){} },
  };
}

function paint(app,label) {
  for (const event of app.game.events) consumeFieldEvent(app,event,vision);
  app.game.events.length = 0;
  syncFieldZones(app,seen);
  syncFieldMagic(app,seen);
  let vertices = 0;
  for (const batch of app.scene.children) {
    if (!batch.visible) continue;
    const { attributes, drawRange } = batch.geometry;
    assert.equal(drawRange.count%3,0,label);
    for (const attribute of Object.values(attributes)) {
      assert.ok(drawRange.count<=attribute.count,label+' capacity');
      const values = attribute.array.subarray(0,drawRange.count*attribute.itemSize);
      assert.ok(values.every(Number.isFinite),label+' finite '+batch.name);
    }
    vertices += drawRange.count;
  }
  return vertices;
}

// Exercise actual side-specific kits and event payloads, including legacy
// casts. No handcrafted spell records or synthetic impact events.
test('every available field kit renders its active spells without changing match state', () => {
  for (const key of Object.keys(HEROES)) {
    assert.ok(FIELD_PAINT[key],key);
    const base = duel(key);
    for (const [slot,ability] of base.game.hero.def.abilities.entries()) {
      if (ability.passive) continue;
      const app = duel(key);
      const { game } = app;
      const label = key+'/'+ability.key;
      const enemy = game.heroes[2];
      game.exec({ t:'cast',p:0,slot,id:enemy.id,x:enemy.x,z:enemy.z });
      assert.ok(game.events.some(e=>e.type==='cast'),label+' casts');
      let count = paint(app,label);
      for (const elapsed of [.073,.14,.37,.57,.91,1.28,1.77,2.06,2.37]) {
        const dt = elapsed-game.time;
        game.time = elapsed;
        updateSpells(game,game.hero,dt);
        count += paint(app,label);
      }
      assert.ok(count>0,label+' has visible art');
      const snapshot = stateHash(game);
      app.motionPreference.matches = true;
      setFogViewer(game,2);
      paint(app,label);
      assert.equal(stateHash(game),snapshot,label+' leaves simulation unchanged');
      clearFieldZones(app);
      clearFieldMagic(app);
      assert.equal(app.scene.children.length,0,label+' cleanup');
    }
  }
});
