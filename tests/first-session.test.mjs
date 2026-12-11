import assert from 'node:assert/strict';
import test from 'node:test';
import { edgeMarker, firstWaveApproach, pauseVeilHidden, retryAllowed } from '../src/combat-readability.js';
import { customGameHero, firstSiegeRecovery, localRetryHeroes } from '../src/first-run.js';
import { Game } from '../src/game.js';
import { TerrainField } from '../src/terrain.js';
import { levelById } from '../src/config.js';
import { matchBlocksShell } from '../src/shell-state.js';
import { BATTLE_VERSION } from '../src/battle-versions.js';
import { SIM_HASH_SALT, stateHash } from '../src/lockstep-hash.js';
import { UI } from '../src/ui.js';

test('Custom Games defaults to Rykus and preserves independent hero choices', () => {
  assert.equal(customGameHero(null, null, null), 'sniper');
  assert.equal(customGameHero(null, 'scott', 'scott'), 'sniper');
  assert.equal(customGameHero(null, 'tynor', 'scott'), 'tynor');
  assert.equal(customGameHero('draco', 'tynor', 'scott'), 'draco');
  assert.equal(customGameHero('constructor', 'missing', 'scott'), 'sniper');
});

test('abilities stay available: shell navigation cannot cover a live match with the title', () => {
  assert.equal(matchBlocksShell('account'), true);
  assert.equal(matchBlocksShell('main'), true);
  assert.equal(matchBlocksShell('quick'), true);
  assert.equal(matchBlocksShell('pause'), false);
  assert.equal(matchBlocksShell('help'), false);
  assert.equal(matchBlocksShell('settings'), false);
});

test('loss retry is the same solo mission for a guest or a signed-in leader', () => {
  assert.equal(retryAllowed({ mode: 'campaign', levelId: 1, unlocked: 1, hero: 'scott' }), true);
  assert.equal(retryAllowed({ netMode: true, mode: 'campaign', levelId: 1, unlocked: 1, hero: 'scott' }), false);
  assert.equal(retryAllowed({ mode: 'survival', levelId: 1, unlocked: 1, hero: 'scott' }), false);
  assert.equal(retryAllowed({ mode: 'campaign', levelId: 3, unlocked: 1, hero: 'scott' }), false);
  assert.ok(localRetryHeroes({ lastHero: 'alexander' }, 'scott').includes('scott'));
  assert.ok(localRetryHeroes({}, '').includes('alexander'));
});

test('the pause veil stays off the end screen and the crew label is not the game pause', () => {
  assert.equal(pauseVeilHidden({ paused: true, matchOver: true }), true);
  assert.equal(pauseVeilHidden({ paused: true, menusOpen: true }), true);
  assert.equal(pauseVeilHidden({ paused: true }), false);
  assert.equal(pauseVeilHidden({ paused: false }), true);
});

test('wave 1 direction is known before the wave spawns and points to a screen edge', () => {
  const opening = firstWaveApproach({
    over: false, phase: 'live',
    firstSiege: { stage: 'opening', nestId: 1 },
    nests: [{ x: 0, z: 0, alive: true }, { x: 80, z: 10, alive: true }],
    hq: { cx: 20, cz: 20 },
  });
  assert.equal(opening.label, 'First wave');
  assert.equal(opening.x, 80);
  assert.equal(firstWaveApproach({ ...{ over: false, phase: 'found', firstSiege: { stage: 'opening', nestId: 0 }, nests: [{ alive: true, x: 1, z: 1 }], hq: { cx: 0, cz: 0 } } }), null);
  const edge = edgeMarker(500, 0, 1000, 800, 40);
  assert.ok(edge.x > 900);
  assert.ok(Math.abs(edge.y - 400) < 1);
  assert.equal(edgeMarker(0, 0, 1000, 800), null);
});

test('the keep-health change is part of the lockstep hash on purpose', () => {
  // 34: the landing purse carries the Keep's price (+40 gold at tick 0).
  assert.equal(SIM_HASH_SALT, BATTLE_VERSION);
  const base = { stance: 'defend', gold: 0, coins: [], zombies: [], units: [], buildings: [], stats: { kills: 0 }, heroes: [] };
  assert.equal(stateHash(base), stateHash({ ...base }));
  assert.notEqual(stateHash(base), stateHash({ ...base, gold: 1 }));
});

function greenfallDefense(options = {}) {
  const level = levelById(1);
  const map = new TerrainField(level.seed, level.theme, { size: level.size, nests: level.nests });
  const game = new Game(map, 'normal', 'scott', null, 1, 'campaign', options);
  game.foundCity(0, 0);
  return game;
}

test('inspecting a Greenfall allied troop does not throw', () => {
  const game = greenfallDefense();
  const troop = game.units.find((unit) => !unit.hero && !unit.dead);
  assert.ok(troop);
  assert.equal(troop.ownerSeat, undefined);
  const panel = { classList: { add() {}, remove() {} }, innerHTML: '' };
  const ui = {
    root: { querySelector: () => panel },
    _battlePanel: { mode: 'unit', game, id: troop.id, enemy: false },
    _hudCharacter: null,
    _keyLabel: () => 'Esc',
  };
  assert.doesNotThrow(() => UI.prototype._updateBattleDetails.call(ui, game, 0));
  assert.match(panel.innerHTML, /Allied troop/);
});

test('Greenfall recovery uses the real repair and rebuild offers without spending gold', () => {
  const game = greenfallDefense();
  const keep = game.hq;
  const tower = game.plots.find(plot => plot.kind === 'tower');
  keep.hp *= 0.70;
  assert.equal(firstSiegeRecovery(game), null, 'the safe opening still requires an opening build');
  assert.ok(game._construct(tower));
  const building = game.buildings.find(building => building.plotId === tower.id);
  building.hp *= 0.40;
  const repair = game.plotOffers(game.plots[0]).find(offer => offer.mode === 'repair');
  game.gold = repair.cost;
  const hash = stateHash(game);
  const guidance = firstSiegeRecovery(game);
  assert.deepEqual(guidance.action, { kind: 'plot', id: keep.plotId, label: 'Open Repair' });
  assert.ok(guidance.body.includes(`${repair.cost} gold`));
  assert.equal(stateHash(game), hash);

  game.gold = 0;
  assert.equal(firstSiegeRecovery(game).action.label, 'Inspect defense');
  game.gold = repair.cost;
  game.exec({ t: 'raise', p: 0, id: keep.plotId, b: 'repair' });
  assert.equal(firstSiegeRecovery(game).title, 'Work underway');
  assert.equal(firstSiegeRecovery(game).action, undefined);
  game._finishWork(game.plots[0]);
  assert.equal(firstSiegeRecovery(game).action.id, tower.id);

  game._destroyBuilding(building, true);
  game.gold = 500;
  assert.deepEqual(firstSiegeRecovery(game).action, { kind: 'plot', id: tower.id, label: 'Open Rebuild' });
  game.firstSiege.stage = 'complete';
  assert.equal(firstSiegeRecovery(game), null);
});

test('the stalled siege coach uses only visible contacts and the previously marked approach', () => {
  const game = greenfallDefense();
  game._construct(game.plots.find(plot => plot.kind === 'tower'));
  const siege = game.firstSiege;
  const nest = game.nests[siege.nestId];
  nest.musterT = 0;
  game._updateHives(0.1);
  const attacker = game.zombies.find(zombie => siege.waveIds.includes(zombie.id));
  siege.waveIds = [attacker.id];
  game.time = siege.startedAt + 59;
  assert.equal(firstSiegeRecovery(game), null);
  game.time = siege.startedAt + 60;
  const hash = stateHash(game);
  assert.deepEqual(firstSiegeRecovery(game).action, {
    kind: 'approach', id: nest.id, label: 'View approach', x: nest.x, z: nest.z,
  });
  assert.equal(stateHash(game), hash);
  attacker.x = game.hq.cx + 5;
  attacker.z = game.hq.cz;
  assert.deepEqual(firstSiegeRecovery(game).action, {
    kind: 'attacker', id: attacker.id, label: 'View attacker', x: attacker.x, z: attacker.z,
  });
  game.levelId = 2;
  assert.equal(firstSiegeRecovery(game), null, 'Greenfall coaching stays on its authored lesson');
});

test('a paid opening replaces the build lesson until cancellation or completion', () => {
  const game = greenfallDefense();
  const tower = game.plots.find(plot => plot.kind === 'tower');
  game.exec({ t: 'raise', p: 0, id: tower.id });
  assert.ok(tower.work);
  const hash = stateHash(game);
  const job = firstSiegeRecovery(game);
  assert.match(job.title, /ordered/);
  assert.equal(job.action.id, tower.id);
  assert.equal(stateHash(game), hash);
  game.cancelWork(tower);
  assert.equal(firstSiegeRecovery(game), null);
  game.exec({ t: 'raise', p: 0, id: tower.id });
  game._finishWork(tower);
  assert.equal(game.firstSiege.stage, 'warning');
  assert.equal(firstSiegeRecovery(game), null);
});

test('Greenfall suggests a real, affordable camp without issuing a build order', () => {
  const game = greenfallDefense({ builderOpening: true, instantTownClaim: true });
  const hash = stateHash(game);
  const suggestion = firstSiegeRecovery(game);
  const camp = game.plots.find(plot => plot.id === suggestion.action.id);
  assert.equal(camp.kind, 'camp_militia');
  assert.ok(suggestion.body.includes(game.plotOffers(camp)[0].cost + ' gold'));
  assert.equal(stateHash(game), hash);
  game.gold = 0;
  assert.equal(firstSiegeRecovery(game), null);
  game.gold = 50;
  game.exec({ t: 'raise', p: 0, id: camp.id });
  assert.equal(firstSiegeRecovery(game).action.label, 'View construction');
  game.cancelWork(camp);
  assert.equal(firstSiegeRecovery(game).action.label, 'View Militia Camp');
});
