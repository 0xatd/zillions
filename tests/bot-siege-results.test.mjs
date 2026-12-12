import test from 'node:test';
import assert from 'node:assert/strict';
import { isBotSiege, botSiegeResult, botBaseLoss } from '../src/bot-siege-results.js';

function game() {
  const heroSetups = [
    { k: 'scott', team: 3 }, { k: 'tynor', team: 1, computer: 'casual' },
    { k: 'sniper', team: 3, computer: 'normal' }, { k: 'draco', team: 1, computer: 'brutal' },
  ];
  return {
    castleBotsV2: true, heroSetups, computerSeats: { 1: 'casual', 2: 'normal', 3: 'brutal' },
    heroes: heroSetups.map(h => ({ def: { name: h.k } })), commanderBases: heroSetups.map(() => ({ crew: {} })),
    castleRelations: { alive: 0b0101, sides: heroSetups.map(h => h.team) },
    hqFor: p => p === 0 ? { expansionHall: true, hp: 1, maxHp: 900 } : p === 2 ? { kind: 'hq', hp: 500, maxHp: 1000 } : null,
  };
}

test('only a single player with at least one computer is a bot siege', () => {
  const g = game();
  assert.equal(isBotSiege(g), true);
  assert.equal(isBotSiege({ ...g, castleBotsV2: false }), false);
  assert.equal(isBotSiege({ ...g, commanderBases: null }), false);
  assert.equal(isBotSiege({ ...g, heroSetups: g.heroSetups.slice(0, 1) }), false);
  g.heroSetups[2] = { k: 'sniper', human: true };
  assert.equal(isBotSiege(g), false);
});

test('team counts use commander survival, including a player holding only an outpost', () => {
  const g = game();
  const result = botSiegeResult(g, true);
  assert.deepEqual(result.stats, [['Team survivors', '2/2'], ['Rivals out', '2/2']]);
  assert.deepEqual(result.roster.map(row => row.team), [4, 2, 4, 2]);
  assert.deepEqual(result.roster.map(row => row.status), ['Outpost 1% HP', 'Eliminated', 'Keep 50% HP', 'Eliminated']);
  g.castleRelations.alive = 0b0100;
  assert.match(botSiegeResult(g, false).outcome, /allies held/);
  g.castleRelations.alive = 0b0010;
  assert.deepEqual(botSiegeResult(g, false).stats, [['Team survivors', '0/2'], ['Rivals out', '1/2']]);
  g.castleRelations.alive = 0;
  assert.match(botSiegeResult(g, false).outcome, /No commander/);
});

test('Defend together totals count only visible invasion fronts and attribute kills to the whole team', () => {
  const g = game();
  g.castleRelations = null;
  g.nests = [{ alive: true }, { alive: false }, { alive: false, offMap: true }];
  g.stats = { kills: 41 };
  g.commanderBases[3].crew = null;
  const result = botSiegeResult(g, false);
  assert.deepEqual(result.stats, [['Fronts broken', '1/2'], ['Team kills', 41]]);
  assert.deepEqual(result.roster.map(row => row.status), ['Outpost 1% HP', 'Keep lost', 'Keep 50% HP', 'No Keep']);
});

test('Keep loss distinguishes elimination from holding an outpost and rebuilding in co-op', () => {
  const g = game();
  assert.match(botBaseLoss(g, { player: 0 }).text, /outpost still stands/);
  assert.equal(botBaseLoss(g, { player: 2, expansionSite: 0 }), null);
  assert.equal(botBaseLoss(g, { player: 1 }).kind, 'good');
  g.hqFor = () => null;
  assert.match(botBaseLoss(g, { player: 0, expansionSite: 0 }).text, /last outpost/);
  g.castleRelations = null;
  assert.match(botBaseLoss(g, { player: 0 }).text, /rebuild/);
  assert.equal(botBaseLoss(g, { player: 1 }).kind, 'bad');
  g.over = true;
  assert.equal(botBaseLoss(g, { player: 0 }), null);
});

test('a rival losing a Keep while holding an outpost requires sight, elimination is public', () => {
  const g = game();
  g.map = { sites: [{ x: 45, z: 18 }] };
  g.castleRelations.alive |= 1 << 1;
  g.hqFor = () => ({ expansionHall: true });
  const event = { player: 1, site: 0 };
  assert.equal(botBaseLoss(g, event, [{ x: 20, z: 18, radius: 10 }]), null);
  assert.match(botBaseLoss(g, event, [{ x: 42, z: 19, radius: 10 }]).text, /Keep fell/);
  g.castleRelations.alive &= ~(1 << 1);
  g.hqFor = () => null;
  assert.match(botBaseLoss(g, { ...event, expansionSite: 0 }, []).text, /eliminated/);
});
