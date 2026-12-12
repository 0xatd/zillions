import test from 'node:test';
import assert from 'node:assert/strict';
import { castleBattleAlerts, castleBattleEvents, concealedCastleWarning, nearestBattleMarker } from '../src/castle-battle-alerts.js';
import { battlefieldAwareness } from '../src/battlefield-awareness.js';
import { fogVisionSources, setFogViewer } from '../src/fog-of-war.js';
import { Game } from '../src/game.js';

function match() {
  const buildings = [20, 100, 180, 260].map((cx, ownerSeat) =>
    ({ kind: 'hq', ownerSeat, cx, cz: 80, alive: true, hp: 100, maxHp: 100 }));
  const heroes = buildings.map(b => ({ hero: true, x: b.cx, z: b.cz + 5, hp: 100 }));
  const game = {
    castleBotsV2: true, phase: 'live', time: 60, commanderBases: [{}, {}, {}, {}],
    computerSeats: { 1: 'normal', 2: 'normal', 3: 'normal' },
    castleRelations: { sides: [0, 0, 1, 1] },
    buildings, heroes, units: [...heroes], zombies: [],
  };
  setFogViewer(game, 0);
  return game;
}

test('only visible live threats count, with no hints from incoming rival orders', () => {
  const g = match();
  const rival = g.heroes[2];
  Object.assign(rival, { raidSeat: 0, x: 40, z: 80 });
  g.units.push({ ownerSeat: 2, x: 21, z: 80, hp: 0 });
  g.zombies.push({ x: 26, z: 80, hp: 25 }); // idle guard
  assert.deepEqual(castleBattleAlerts(g, 0), []);
  rival.x = 30;
  const soldier = { ownerSeat: 3, hp: 30, x: 32, z: 80 };
  g.units.push(soldier);
  const alerts = castleBattleAlerts(g, 0);
  assert.equal(alerts.length, 1);
  assert.equal(alerts[0].kind, 'approach');
  assert.match(alerts[0].detail, /2 enemies.*E/);
  rival.dead = true;
  soldier.x = 40;
  assert.deepEqual(castleBattleAlerts(g, 0), []);
});

test('the visible enemy count and bearing include rivals only while in allied sight', () => {
  const g = match();
  const rival = g.heroes[3];
  Object.assign(rival, { x: 23, z: 89 });
  g.zombies.push({ x: 112, z: 80, hp: 35, wave: true });
  const first = battlefieldAwareness(g);
  assert.equal(first.enemies, 2);
  assert.deepEqual(first.nearest, { x: 23, z: 89, distance: 5 });
  assert.equal(first.alerts[0].owner, 0);
  rival.z = 145;
  const next = battlefieldAwareness(g);
  assert.equal(next.enemies, 1);
  assert.equal(next.nearest.x, 112);
  assert.equal(next.alerts[0].owner, 1);
  assert.deepEqual(battlefieldAwareness(g, 0, false).alerts, []);
  setFogViewer(g, null);
  assert.deepEqual(castleBattleAlerts(g, 0), []);
});

test('damage takes priority, expires and never reports a fallen Keep', () => {
  const g = match();
  const [own, ally, enemy] = g.buildings;
  g.zombies.push({ x: 20, z: 69, hp: 30, wave: true });
  for (const b of [ally, enemy]) Object.assign(b, { hp: 80, hitT: g.time });
  const owners = () => castleBattleAlerts(g, 0).map(a => a.owner);
  assert.deepEqual(owners(), [1, 0]);
  Object.assign(own, { hp: 99.9, hitT: g.time });
  assert.match(castleBattleAlerts(g, 0)[0].detail, /99% HP/);
  Object.assign(own, { hp: 40, hitT: g.time });
  assert.deepEqual(owners(), [0, 1]);
  assert.match(castleBattleAlerts(g, 0)[0].detail, /40% HP/);
  own.alive = false;
  assert.deepEqual(owners(), [1]);
  g.time += 5;
  assert.deepEqual(owners(), []);
});

test('ally raids require current target vision and cannot reveal rival intent or a hidden Keep', () => {
  const g = match();
  const ally = g.heroes[1];
  ally.raidSeat = 2;
  assert.deepEqual(castleBattleAlerts(g, 0), []);
  ally.x = 174;
  const before = structuredClone(g);
  const [raid] = castleBattleAlerts(g, 0);
  assert.equal(raid.kind, 'raid');
  assert.deepEqual([raid.x, raid.z], [180, 80]);
  assert.deepEqual(g, before);
  ally.x = 100;
  assert.deepEqual(castleBattleAlerts(g, 0), []);
  ally.x = 174;
  ally.raidSite = 3;
  assert.deepEqual(castleBattleAlerts(g, 0), []);
  setFogViewer(g, 2);
  assert.equal(castleBattleAlerts(g, 2)[0].kind, 'approach');
});

test('Defend together shares alarms and bot-free, pregame and finished matches stay quiet', () => {
  const g = match();
  g.castleRelations = null;
  g.zombies.push({ x: 260, z: 72, hp: 30, wave: true });
  const [front] = castleBattleAlerts(g, 0);
  assert.equal(front.owner, 3);
  assert.match(front.detail, /Ally.*1 enemy/);
  for (const change of [{ phase: 'found' }, { over: true }, { computerSeats: {} },
    { commanderBases: null }, { castleBotsV2: false }]) {
    assert.deepEqual(castleBattleAlerts({ ...g, ...change }, 0), []);
  }
});

test('a camera tap chooses the closest marker within its hit area', () => {
  const markers = [{ x: 20, z: 10 }, { x: 30, z: 10 }];
  assert.equal(nearestBattleMarker(markers, [26, 10], 8), markers[1]);
  assert.equal(nearestBattleMarker(markers, [12, 10], 8), markers[0]);
  assert.equal(nearestBattleMarker(markers, [20, 19], 8), null);
});

test('a hidden rival hit cannot broadcast its location, but public pings and allied warnings survive', () => {
  const g = Object.assign(match(), {
    messages: [], events: [], stats: { damageTaken: {} },
    emit: Game.prototype.emit, msg: Game.prototype.msg,
  });
  const hive = { type: 'ping', x: 280, z: 50 };
  g.events.push(hive);
  Game.prototype._damageBuilding.call(g, g.buildings[2], 5, g.heroes[3]);
  const before = structuredClone(g.events);
  assert.deepEqual(castleBattleEvents(g, fogVisionSources(g)), [hive]);
  assert.equal(concealedCastleWarning(g, g.messages[0]), true);
  assert.equal(concealedCastleWarning({ ...g, castleBotsV2: false }, g.messages[0]), false);
  assert.deepEqual(g.events, before, 'the event queue is unchanged');
  assert.equal(castleBattleEvents({ ...g, castleBotsV2: false }, []), g.events);
  assert.equal(castleBattleEvents({ ...g, castleRelations: null }, []), g.events);

  g.events.length = 0;
  g.time += 21;
  Game.prototype._damageBuilding.call(g, g.buildings[1], 5, g.heroes[3]);
  const ally = castleBattleEvents(g, fogVisionSources(g));
  assert.deepEqual(ally.map(e => e.type), ['bhit', 'ping', 'underattack']);
  assert.equal(concealedCastleWarning(g, g.messages[1]), false);
  assert.equal(ally[0].fx, undefined, 'a visible impact does not reveal a hidden attacker');
  assert.ok(Number.isFinite(g.events[0].fx));
});
