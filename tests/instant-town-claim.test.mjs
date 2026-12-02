import assert from 'node:assert/strict';
import test from 'node:test';
import { Game } from '../src/game.js';
import { TerrainField } from '../src/terrain.js';
import { CASTLE_FLAGSHIP_ID, SIM_DT, levelById } from '../src/config.js';
import { buildShareReplay, canonicalReplay, replayShare } from '../src/share-replay.js';
import { walkAndClaim } from './helpers/claim.mjs';
import { KEEP_PRICE, claimRadius, claimState, nearbyTownClaim } from '../src/claim.js';

function foundingGame({ instant = true, heroes = ['sniper'], level = levelById(1), snapshot = null } = {}) {
  const map = new TerrainField(level.seed, level.theme, level);
  return new Game(map, 'normal', heroes, snapshot, level.id, 'campaign', { instantTownClaim: instant });
}

test('in-circle Custom claim immediately constructs a Keep once and charges exactly once', () => {
  const game = foundingGame();
  const hero = game.heroes[0];
  const site = game.map.sites[0];
  const { radius } = claimState(game, 0);
  const startGold = game.gold;
  Object.assign(hero, { x: site.x + radius + .01, z: site.z });
  assert.equal(nearbyTownClaim(game), -1);
  game.exec({ t: 'found', s: 0, p: 0 });
  assert.equal(game.phase, 'found');
  assert.equal(game.gold, startGold);

  hero.x = site.x + radius;
  assert.equal(nearbyTownClaim(game), 0);
  game.gold = KEEP_PRICE - 1;
  assert.equal(claimState(game, 0).can, false);
  game.exec({ t: 'found', s: 0, p: 0 });
  assert.equal(game.phase, 'found');

  game.gold = startGold;
  game.exec({ t: 'found', s: 0, p: 0 });
  assert.equal(game.phase, 'live');
  assert.equal(game.hq?.kind, 'hq');
  assert.equal(game.gold, startGold - KEEP_PRICE);
  assert.equal(nearbyTownClaim(game), -1);
  game.exec({ t: 'found', s: 0, p: 0 });
  assert.equal(game.gold, startGold - KEEP_PRICE);
});

test('standard shared founding can use the prompt, while siege occupation retains its own rules', () => {
  const shared = foundingGame({ heroes: ['sniper', 'scott'] });
  assert.equal(shared.instantTownClaim, true);
  Object.assign(shared.heroes[1], shared.map.sites[0]);
  shared.exec({ t: 'found', s: 0, p: 1 });
  assert.equal(shared.hq?.kind, 'hq');

  const occupation = foundingGame({
    heroes: ['sniper', 'scott'], level: levelById(CASTLE_FLAGSHIP_ID),
  });
  assert.equal(occupation.instantTownClaim, false);
  assert.ok(occupation.castleCapture);
  Object.assign(occupation.heroes[0], occupation.map.sites[0]);
  occupation.exec({ t: 'found', s: 0, p: 0 });
  assert.equal(occupation.hqFor(0), null);
});

test('pre-feature saves keep timed founding and fresh snapshots preserve instant founding', () => {
  const fresh = foundingGame();
  assert.equal(foundingGame({ snapshot: fresh.snapshot() }).instantTownClaim, true);
  const snapshot = fresh.snapshot();
  delete snapshot.instantTownClaim;
  const old = foundingGame({ snapshot });
  assert.equal(old.instantTownClaim, false);
  Object.assign(old.heroes[0], old.map.sites[0]);
  old.exec({ t: 'found', s: 0, p: 0 });
  old.update(SIM_DT);
  assert.equal(old.phase, 'found');
  assert.equal(old.claims.length, 1);
});

test('a recorded Custom claim replays with the instant founding rules', () => {
  const game = foundingGame();
  game.inputLog = [];
  walkAndClaim(game);
  game.update(SIM_DT);
  const replay = buildShareReplay(game);
  assert.equal(replay.instantTownClaim, true);
  assert.equal(canonicalReplay(replay).instantTownClaim, true);
  assert.equal(replayShare(replay).status, 'verified');
});

test('slightly smaller instant founding circles preserve previously claimable Castle gates', () => {
  const game = foundingGame({ level: levelById(CASTLE_FLAGSHIP_ID) });
  for (const [index, site] of game.map.sites.entries()) {
    const radius = claimState(game, index).radius;
    const original = claimRadius(game.map, site, { levelId: game.levelId, siteIdx: index });
    assert.ok(radius < original && radius >= original - 1, site.referenceId);
    for (const plot of game._sitePlots(index, 0)) {
      if (!plot.gate) continue;
      const distance = Math.hypot(plot.gate[0] + .5 - site.x, plot.gate[1] + .5 - site.z);
      if (distance <= original) assert.ok(distance <= radius, `${site.referenceId} ${plot.name}`);
    }
  }
});
