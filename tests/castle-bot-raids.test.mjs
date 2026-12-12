import test from 'node:test';
import assert from 'node:assert/strict';
import {CASTLE_FLAGSHIP_ID,enableLocalCastleTrial,levelById} from '../src/config.js';
import {Game} from '../src/game.js';
import {TerrainField} from '../src/terrain.js';
import {tickOccupation} from '../src/castle-occupation.js';
import {stateHash} from '../src/lockstep-hash.js';

test('Follow squads join visible rival Keep raids only in new castle battles', () => {
  enableLocalCastleTrial();
  const l = levelById(CASTLE_FLAGSHIP_ID);
  const map = new TerrainField(l.seed,l.theme,{size:l.size,nests:0});
  const make = snap => new Game(map,'normal',['scott','danny','alexander'],snap,l.id,'battle-or-ally',{rngSeed:836,builderOpening:true});
  const g = make();
  assert.equal(g.castleBotsV2,true);
  g.zombies = [];
  for (const [p,ref] of ['P01','played-SW','P14'].entries()) {
    const s = map.sites.find(site=>site.referenceId===ref);
    Object.assign(g.heroes[p],{x:s.x,z:s.z+4});
    tickOccupation(g,15);
    assert.ok(g.hqFor(p));
  }
  const keep = g.hqFor(1), hp = keep.hp;
  Object.assign(g.heroes[1],{x:keep.cx+25,z:keep.cz+25});
  Object.assign(g.heroes[0],{x:keep.cx,z:keep.cz+6,cooldown:100});
  g.exec({t:'stance',p:0,s:'guard'});
  g.exec({t:'horder',k:'attack',p:0,rival:1,x:0,z:0});
  assert.equal(g.heroes[0].raidSeat,1);
  g._spawnUnit('soldier',keep.cx,keep.cz+2,null,0).cooldown=0;
  const snap = JSON.parse(JSON.stringify(g.snapshot()));
  const reload = make(snap);
  assert.equal(stateHash(g),stateHash(reload));
  for (const current of [g,reload]) {
    current._updateUnits(1/30);
    assert.ok(current.hqFor(1).hp < hp);
  }
  for (const variant of ['legacy','defend','no raid','outside vision']) {
    const saved = structuredClone(snap);
    if (variant==='legacy') delete saved.castleBotsV2;
    const branch = make(saved);
    if (variant==='defend') branch.exec({t:'stance',p:0,s:'defend'});
    if (variant==='no raid') branch.heroes[0].raidSeat=null;
    if (variant==='outside vision') branch.heroes[0].x+=40;
    branch._updateUnits(1/30);
    assert.equal(branch.hqFor(1).hp,hp,variant);
  }
});
