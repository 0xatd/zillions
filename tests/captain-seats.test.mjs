import test from 'node:test';
import assert from 'node:assert/strict';
import { CONQUEST_ID, HEROES, SIM_DT, levelById } from '../src/config.js';
import { Game } from '../src/game.js';
import { TerrainField } from '../src/terrain.js';
import { soloLineup } from '../src/solo-teams.js';
import { buildShareReplay, replayShare } from '../src/share-replay.js';
import { eastRoom, issuePilotOrder, scriptedHost } from '../scripts/captain-seats.mjs';

test('East trial mirrors each solo lineup with the same partners and legal opposing guest seats', () => {
  for (const key of Object.keys(HEROES)) for (const difficulty of ['casual','normal','brutal']) {
    const west = soloLineup(key, difficulty);
    const east = eastRoom(west, difficulty);
    const message = key + ' ' + difficulty;
    assert.deepEqual(east.map(s => s.k), [west[2].k, west[3].k, key, west[1].k], message);
    assert.deepEqual(east.map(s => s.team), [0,0,1,1]);
    assert.deepEqual(east.map(s => s.computer), [undefined,difficulty,undefined,'normal'], message);
    assert.equal(east[2].human, true);
  }
});

test('ordinary West decisions and checked East guest inputs replay without the test driver', () => {
  const level = levelById(CONQUEST_ID);
  const room = eastRoom(soloLineup('rowan', 'normal'), 'normal');
  const g = new Game(new TerrainField(level.seed,level.theme,level), 'normal', room,
    null, level.id, 'campaign', { rngSeed:1213 });
  g.inputLog = [];
  const host = scriptedHost(g, 'normal');
  assert.deepEqual(g.computerSeats, { 1:'normal', 3:'normal' });
  const center = g.conquest.sites[0];
  issuePilotOrder(g, 2, { t:'horder', k:'attack', x:center.x, z:center.z });
  const hero = g.heroes[2];
  const forward = { x:hero.x - 4, z:hero.z };
  issuePilotOrder(g, 2, { t:'cast', slot:0, ...forward });
  assert.ok(hero.abilCd > 0);
  for (let i = 0; i < 150; i++) {
    host();
    g.update(SIM_DT);
  }
  assert.ok(g.inputLog.some(([,cmd]) => cmd.p === 0));
  assert.ok(g.inputLog.some(([,cmd]) => cmd.p === 2));
  assert.deepEqual(g.computerSeats, { 1:'normal', 3:'normal' });
  assert.equal(replayShare(buildShareReplay(g)).status, 'verified');
});
