import test from 'node:test';
import assert from 'node:assert/strict';
import { CONQUEST_ID, HEROES, levelById } from '../src/config.js';
import { bannerHero } from '../src/briarford.js';
import { TerrainField } from '../src/terrain.js';
import { Game } from '../src/game.js';
import { resolveSpellAim } from '../src/field-aim.js';
import { spellState } from '../src/hero-spells.js';
import { stateHash } from '../src/lockstep-hash.js';
import '../scripts/resolve-three.mjs';
const { createAimRibbon } = await import('../src/aim-ribbon.js');

const level = levelById(CONQUEST_ID);
const field = new TerrainField(level.seed,level.theme,level);

test('all five dashes preview the first obstruction without redirecting or spending a cast', () => {
  let count = 0;
  const ribbon = createAimRibbon();
  for (const [key, base] of Object.entries(HEROES)) {
    const slot = bannerHero(base).abilities.findIndex(a => a.spell === 'stride');
    if (slot < 0) continue;
    count++;
    const g = new Game(field,'normal',[key,'tynor','danny','sven'],null,level.id,'campaign',{rngSeed:1213});
    const hero = g.hero, ab = hero.def.abilities[slot];
    Object.assign(hero, { level:4, x:26.5, z:40.5 });
    spellState(hero);
    const before = stateHash(g);
    const aim = (x,z=40.5) => resolveSpellAim(g,hero,ab,[],{ground:()=>({x,z})});
    const marker = aim(40);
    assert.deepEqual(marker.target,{x:hero.x+ab.range,z:hero.z},key);
    assert.equal(marker.warning,undefined);
    assert.match(aim(26.8).warning.hint,/farther/);
    const safe = g._safeTile.bind(g);
    g._safeTile = (x,z) => safe(x,z) && Math.floor(x)!==29;
    const blocked = aim(40);
    assert.equal(blocked.target,null,key);
    assert.deepEqual(blocked.input,{x:40,z:40.5});
    assert.match(blocked.warning.hint,/blocked/);
    const {hit} = blocked.warning;
    assert.ok(hit.x>=28.97 && hit.x<29 && hit.z===hero.z,key);
    assert.equal(stateHash(g),before,key);
    ribbon.drawStop(field,hero,hit);
    const {drawRange,attributes} = ribbon.mesh.geometry;
    assert.ok(drawRange.count >= 12 && drawRange.count <= attributes.position.count);
    assert.ok(attributes.position.array.every(Number.isFinite),key);
    const mana = hero.spells?.mana;
    g.exec({t:'cast',p:0,slot,...blocked.input});
    assert.deepEqual([hero.x,hero.z,hero.spells?.mana],[26.5,40.5,mana],key);
    assert.ok(!g.events.some(e=>e.type==='stride'),key);
    // The first corner is closed even though the tile on the diagonal is open.
    g._safeTile = (x,z) => !(Math.floor(x)===27 && Math.floor(z)===40);
    const corner = aim(29.5,43.5);
    assert.equal(corner.target,null);
    assert.ok(corner.warning.hit.x < 27 && corner.warning.hit.z < 41);
    // A dodge also rejects the cast but is not a terrain obstruction.
    g._safeTile = safe;
    hero.dodgeT = .1;
    assert.equal(aim(40).warning,undefined);
  }
  ribbon.mesh.geometry.dispose();
  ribbon.mesh.material.dispose();
  assert.equal(count,5);
});
