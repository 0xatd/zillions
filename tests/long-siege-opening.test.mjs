import test from 'node:test';
import assert from 'node:assert/strict';
import { CASTLE_FLAGSHIP_ID, levelById } from '../src/config.js';
import { Game } from '../src/game.js';
import { TerrainField } from '../src/terrain.js';
import { castleClaimNotes } from '../src/castle-claim.js';
import { nearbyTownClaim } from '../src/claim.js';
import { coachAdvance, coachPlan, coachStep, firstSiegeRecovery, freshCoach } from '../src/first-run.js';
import { stateHash } from '../src/lockstep-hash.js';

const level = levelById(CASTLE_FLAGSHIP_ID);
function fresh() {
  const map = new TerrainField(level.seed, level.theme, level);
  return new Game(map, 'normal', 'sniper', null, level.id, 'campaign', {
    rngSeed: 43, instantTownClaim: true, builderOpening: true,
  });
}

test('The Long Siege gives the same site as Claim and offers a camp before automatic work', () => {
  const game = fresh();
  let coach = freshCoach(coachPlan(game, { touch: true }));
  const step = () => coachStep(coach).id;
  const lesson = () => firstSiegeRecovery(game, 0, step());
  const index = nearbyTownClaim(game);
  const site = game.map.sites[index];
  assert.ok(lesson().body.includes(castleClaimNotes[site.referenceId]?.[0] || site.name));
  game.exec({ t: 'found', p: 0, s: index });
  coach = coachAdvance(coach, { type: 'founded' });
  assert.equal(step(), 'build');
  const hash = stateHash(game);
  const offer = lesson();
  const camp = game.plots.find(p => p.id === offer.action.id);
  assert.equal(camp.kind, 'camp_militia');
  assert.equal(stateHash(game), hash);
  game.exec({ t: 'raise', p: 0, id: camp.id });
  assert.ok(camp.work);
  assert.equal(lesson().action, undefined);
  assert.deepEqual(game.builders.approved, []);
  game._finishWork(camp);
  coach = coachAdvance(coach, { type: 'built' });
  assert.equal(step(), 'approve');
  const before = stateHash(game);
  assert.equal(lesson().action.kind, 'approve-home');
  assert.match(lesson().body, /spend gold/);
  assert.equal(stateHash(game), before);
  assert.equal(firstSiegeRecovery(game, 1, step()), null);
  game.exec({ t: 'builderZone', p: 0, on: true, ids: [camp.id] });
  assert.equal(lesson(), null, 'respect manual approvals');
  coach = coachAdvance(coach, { type: 'approved' });
  assert.equal(step(), 'stances');
});

test('the spending offer excludes expansion, frontier and unowned plots, and respects crew settings', () => {
  const game = fresh();
  game.exec({ t: 'found', p: 0, s: nearbyTownClaim(game) });
  const approval = () => firstSiegeRecovery(game, 0, 'approve');
  const home = game.plots.map(p => p.id);
  const extras = [{ expansionSite: 0 }, { kind: 'outpost' }, { nodeId: 0 }, { keep: [4, 2] },
    { role: 'outer' }, { outerDefense: 0 }, { unowned: true }];
  game.plots.push(...extras.map((fields, i) => ({ id: 900000 + i, ...fields })));
  game._ownsPlot = (_, plot) => !plot.unowned;
  const original = approval().action;
  assert.deepEqual(original.ids, home);
  game.exec({ t: 'builderReserve', p: 0, gold: 27 });
  assert.notEqual(approval().action.id, original.id, 'a stale offer must expire');
  assert.match(approval().body, /27/);
  game.exec({ t: 'builderPause', p: 0, on: true });
  assert.equal(approval().action, undefined);
  game.over = true;
  assert.equal(approval(), null);
});
