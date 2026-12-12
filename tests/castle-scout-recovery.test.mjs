import test from 'node:test';
import assert from 'node:assert/strict';
import { setFogViewer } from '../src/fog-of-war.js';
import { castleBattleAlerts } from '../src/castle-battle-alerts.js';
import { guestCommand } from '../src/multiplayer-command.js';
import { Game } from '../src/game.js';
import { CASTLE_FLAGSHIP_ID, enableLocalCastleTrial, levelById, SIM_DT } from '../src/config.js';
import { TerrainField } from '../src/terrain.js';
import { castleScoutArrivals } from '../src/castle-scout-arrivals.js';
import { tickOccupation } from '../src/castle-occupation.js';
import { stateHash } from '../src/lockstep-hash.js';
import { commandCastleComputer } from '../src/castle-computer.js';
import { raidTarget } from '../src/castle-rival-combat.js';

enableLocalCastleTrial();
const level = levelById(CASTLE_FLAGSHIP_ID);
const map = new TerrainField(level.seed, level.theme, { size: level.size, nests: 0 });
const party = ['sniper','draco','scott','tynor'].map((k, p) => ({ k, team: p >> 1, ...(p ? { computer: 'normal' } : {}) }));
const make = (seed, snapshot) => new Game(map, 'normal', party, snapshot, level.id, 'battle-or-ally', { rngSeed: seed, builderOpening: true });
const refs = ['P01','P13','P14','played-SW','P08','P26'].map(id => map.sites.findIndex(s => s.referenceId === id));
function arrive(hero,s,offset=0){ Object.assign(hero,{ x:map.sites[s].x + offset, z:map.sites[s].z + 3 }); }
function held(seed=428) {
 const g=make(seed); g.zombies=[];
 g.heroes.forEach((h,p) => arrive(h, refs[p]));
 tickOccupation(g,15); return g;
}


test('an outpost keeps its commander, local crew and revived hero after the main Keep falls', () => {
  const g = held();
  const seat = 2, old = g.hqFor(seat), hero = g.heroes[seat], crew = g.commanderBases[seat].crew;
  crew.approved = [old.plotId];
  crew.manualQueue = [old.plotId];
  arrive(hero, refs[4]);
  tickOccupation(g, 15);
  const hall = g.buildings.find(b => b.expansionHall && b.ownerSeat === seat);
  assert.ok(hall);
  g._damageUnit(hero, 1e6);
  g._cleanup();
  g._damageBuilding(old, 1e6);
  assert.equal(g.hqFor(seat), hall);
  assert.equal(g.commanderBases[seat].site, -1);
  assert.deepEqual(crew.approved, []);
  assert.deepEqual(crew.manualQueue, []);
  assert.ok(Math.hypot(crew.x - hall.cx, crew.z - hall.cz) < 8);
  const copy = make(0, g.snapshot());
  assert.equal(stateHash(copy), stateHash(g));
  for (const game of [g, copy]) {
    const h = game.heroes[seat];
    game._updateHeroOne(h, h.reviveT);
    assert.ok(!h.dead && game._safeTile(h.x, h.z));
    assert.ok(Math.hypot(h.x - hall.cx, h.z - hall.cz) < 8);
    assert.equal(game.hqFor(seat).expansionSite, refs[4]);
  }
  assert.equal(stateHash(copy), stateHash(g));
});

test('an allied bot scouts unseen ruins, raids a visible last hall and can finish the match', () => {
  const g = held(), site = refs[4], hero = g.heroes[1];
  arrive(g.heroes[2], site);
  tickOccupation(g, 15);
  const old = g.hqFor(2);
  arrive(g.heroes[2], refs[2]);
  g._damageBuilding(old, 1e6);
  g._damageBuilding(g.hqFor(3), 1e6);
  g.update(SIM_DT);
  const hall = g.hqFor(2);
  assert.ok(hall.expansionHall && !g.over);
  g.setStance('guard', 1);
  for (let i = 0; i < 6; i++) g._spawnUnit('soldier', hero.x, hero.z, null, 1);
  setFogViewer(g, 0);
  commandCastleComputer(g, 1);
  assert.equal(hero.raidSeat ?? null, null);
  assert.equal(hero.orderKind, 'move');
  assert.ok(map.sites.some(s => s.x === hero.orderX && s.z === hero.orderZ));
  assert.equal(castleBattleAlerts(g, 0).some(a => a.kind === 'raid'), false);
  // Follow the bot's chosen landmarks, not a test-supplied target.
  const route = [];
  while (hero.raidSeat == null && route.length <= map.sites.length) {
    assert.equal(hero.orderKind, 'move');
    route.push([hero.orderX, hero.orderZ]);
    hero.x = hero.orderX;
    hero.z = hero.orderZ;
    commandCastleComputer(g, 1);
  }
  assert.equal(hero.raidSeat, 2);
  assert.equal(hero.raidSite, site);
  assert.equal(raidTarget(g, 1, 2, true, site), hall);
  const raid = castleBattleAlerts(g, 0).find(a => a.kind === 'raid');
  assert.equal(raid.site, site);
  assert.match(raid.detail, /outpost/);
  const guest = guestCommand({ t: 'horder', k: 'attack', rival: 2, site, x: hall.cx, z: hall.cz }, 1, 4, g);
  assert.equal(guest.site, site);
  g.exec({ t: 'horder', p: 0, k: 'attack', rival: 2, x: hall.cx, z: hall.cz });
  assert.equal(g.heroes[0].raidSite, site);
  const restored = make(0, g.snapshot());
  assert.equal(restored.heroes[1].raidSite, site);
  assert.equal(restored.heroes[0].raidSite, site);
  setFogViewer(g, 2);
  g._damageBuilding(hall, 20);
  const alert = castleBattleAlerts(g, 2).find(a => a.kind === 'hit');
  assert.equal(alert.site, site);
  assert.match(alert.title, /Your outpost/);
  arrive(hero, site);
  hero.cooldown = 0;
  hall.hp = 1;
  g.update(SIM_DT);
  assert.equal(g.hqFor(2), null);
  assert.equal(g.over, true);
  assert.equal(g.castleRelations.alive, 3);
});
