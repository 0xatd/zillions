import assert from 'node:assert/strict';
import { combatAlert, consumeRetry, edgeMarker, firstWaveApproach, pauseVeilHidden, RETRY_SCHEMA, retryAllowed, runReview, storeRetry } from '../src/combat-readability.js';

const game = (overrides = {}) => ({
  over: false, phase: 'live', finalStand: false,
  heroes: [{ hp: 100, maxHp: 100 }],
  buildings: [{ kind: 'hq', alive: true, hp: 100, maxHp: 100 }],
  liveNests: () => 2, activeNodes: () => [{ id: 1 }], ...overrides,
});
assert.equal(combatAlert(game(), 0), null, 'healthy combat stays quiet');
assert.equal(combatAlert(game({ buildings: [{ kind: 'hq', alive: true, hp: 90, maxHp: 100 }] }), 0), null, 'a scratched Keep stays quiet');
assert.equal(combatAlert(game({ buildings: [{ kind: 'hq', alive: true, hp: 70, maxHp: 100 }] }), 0).key, 'keep-damaged', 'pressure warns before the Keep is half gone');
assert.equal(combatAlert(game({ buildings: [{ kind: 'hq', alive: true, hp: 20, maxHp: 100 }] }), 0).key, 'keep-critical');
const wounded = game({ conquest:{}, heroes:[{ hp:20, maxHp:100 }] });
assert.equal(combatAlert(wounded), null, 'Conquest handles hero retreat on its order bar');
wounded.buildings[0].hp = 30;
assert.match(combatAlert(wounded).detail, /Call your ally/);
const approach = firstWaveApproach({
  over: false, phase: 'live', firstSiege: { stage: 'opening', nestId: 0 },
  nests: [{ x: 12, z: 4, alive: true }], hq: { cx: 40, cz: 40 },
});
assert.equal(approach?.label, 'First wave');
assert.equal(firstWaveApproach({ over: false, phase: 'live', firstSiege: { stage: 'defend', nestId: 0 }, nests: [{ x: 1, z: 1, alive: true }], hq: { cx: 2, cz: 2 } }), null);
const east = edgeMarker(400, 0, 800, 600, 48);
assert.ok(east && east.x > 700 && Math.abs(east.y - 300) < 1, 'an eastbound wave sits on the right edge');
assert.equal(pauseVeilHidden({ paused: true, matchOver: true }), true, 'the end screen hides PAUSED');
assert.equal(pauseVeilHidden({ paused: true }), false);
assert.equal(retryAllowed({ mode: 'campaign', levelId: 1, unlocked: 1, hero: 'scott' }), true);
assert.equal(retryAllowed({ netMode: true, mode: 'campaign', levelId: 1, unlocked: 1, hero: 'scott' }), false);
assert.equal(combatAlert(game({ heroes: [{ hp: 20, maxHp: 100 }] }), 0).key, 'hero-critical');
assert.equal(combatAlert(game({ finalStand: true, boss: { dead: false, enraged: true } }), 0).key, 'boss-enraged');
const keepLoss = runReview({ won: false, stats: { kills: 50, built: 6, lost: 4, bestHeld: 1 }, threat: 3,
  game: game({ buildings: [{ kind: 'hq', alive: false, hp: 0, maxHp: 100 }] }) });
assert.match(keepLoss.cause.title, /Keep/);
assert.doesNotMatch(keepLoss.action, /champion|final counterattack/, 'early Keep loss does not recommend a boss-phase response');
assert.match(keepLoss.action, /defense|Defend|warning/);
const explicitKeep = runReview({ won: false, stats: {}, game: game({ defeatCause: 'keep_destroyed', buildings: [], liveNests: () => 3 }) });
assert.match(explicitKeep.cause.title, /Keep/, 'authoritative Keep cause wins over live nests');
const exhausted = runReview({ won: false, stats: { heroDeaths: 3 }, game: game({ defeatCause: 'party_exhausted', liveNests: () => 3 }) });
assert.match(exhausted.cause.title, /lives/, 'authoritative party exhaustion wins over live nests');
assert.match(exhausted.cause.detail, /3 hero falls exhausted/);
assert.match(runReview({ won: false, stats: { heroDeaths: 1 }, game: game({ defeatCause: 'party_exhausted' }) }).cause.detail, /1 hero fall exhausted/);
const unknown = runReview({ won: false, stats: {}, game: game({ defeatCause: 'future_cause', liveNests: () => 2 }) });
assert.match(unknown.cause.title, /hives/, 'unknown causes retain legacy evidence fallback');
const empty = runReview({ won: false, stats: null, game: null });
assert.ok(empty.cause.title && empty.action, 'missing stats still yield useful copy');
assert.match(runReview({ won: true, stats: { built: 4, lost: 0 } }).cause.title, /held/);
const memory = new Map();
const storage = { setItem: (k, v) => memory.set(k, v), getItem: (k) => memory.get(k) ?? null, removeItem: (k) => memory.delete(k) };
assert.equal(storeRetry(storage, { mode: 'campaign', level: 2, hero: 'scott', difficulty: 'casual' }), true);
assert.equal(JSON.parse(memory.get('zillions-retry-mission')).schema, RETRY_SCHEMA);
assert.deepEqual(consumeRetry(storage, { allowedHeroes: ['scott'], maxLevel: 2 }), {
  schema: RETRY_SCHEMA, mode: 'campaign', level: 2, difficulty: 'casual', hero: 'scott',
});
assert.equal(memory.has('zillions-retry-mission'), false, 'valid retry is one-shot');
assert.equal(storeRetry({ setItem: () => { throw new Error('blocked'); }, getItem: () => null }, { mode: 'campaign', level: 2, hero: 'scott' }), false);
assert.equal(storeRetry({ setItem: () => {}, getItem: () => '{"level":1,"hero":"stale"}' }, { mode: 'campaign', level: 2, hero: 'scott' }), false, 'stale marker is not accepted after a no-op write');
assert.equal(storeRetry(storage, { mode: 'campaign', level: 2 }), false, 'invalid retry is never persisted');
memory.set('zillions-retry-mission', JSON.stringify({ schema: RETRY_SCHEMA, mode: 'campaign', level: 3, hero: 'scott', difficulty: 'normal' }));
assert.equal(consumeRetry(storage, { allowedHeroes: ['scott'], maxLevel: 2 }), null, 'locked levels are rejected');
assert.equal(memory.has('zillions-retry-mission'), false, 'invalid retry is cleared');
memory.set('zillions-retry-mission', JSON.stringify({ schema: RETRY_SCHEMA, mode: 'campaign', level: 1, hero: 'other', difficulty: 'normal' }));
assert.equal(consumeRetry(storage, { allowedHeroes: ['scott'], maxLevel: 2 }), null, 'wrong hero is rejected');
console.log('combat readability checks passed');
