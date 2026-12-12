import assert from 'node:assert/strict';
import test from 'node:test';
import { longSiegeObjective } from '../src/long-siege-objective.js';

function siege() {
  return {
    level: { castleFlagship: true }, ironRain: { longSiege: true },
    heroes: [{ x: 0, z: 0 }, { x: 80, z: 0 }],
    units: [], plots: [], stance: 'defend',
    stanceFor() { return this.stance; },
    nests: Array.from({ length: 12 }, (_, i) => ({ x: 20 + 5 * i, z: 0, alive: true })),
  };
}

function orders(game, founding = false, seat = 0) {
  return longSiegeObjective(game, seat, founding, game.nests, game.nests.filter(n => n.alive));
}

test('Long Siege explains victory from the first claim and guides training', () => {
  const game = siege();
  const first = orders(game, true);
  assert.equal(first.count, 'Fronts 0/12');
  assert.equal(first.action, 'Claim a Keep');
  assert.match(first.detail, /gold flag.*12 fronts.*Regent/);
  game.units.push({ hero: true }, { dead: true }, { temp: true });
  game.plots.push({ kind: 'camp_militia', tier: 1, ruined: true });
  assert.equal(orders(game).action, 'Build a camp');
  game.plots.push({ kind: 'camp_militia', work: 2 });
  assert.equal(orders(game).action, 'Defend Keep');
  game.units.push({ dead: false });
  assert.equal(orders(game).action, 'Choose Push');
});

test('Push follows the nearest surviving front without changing simulation state', () => {
  const game = siege();
  game.units.push({});
  game.stance = 'attack';
  game.nests[0].alive = false;
  const before = JSON.stringify(game);
  const objective = orders(game);
  assert.equal(objective.count, 'Fronts 1/12');
  assert.equal(objective.action, 'Attack E');
  assert.equal(objective.nearest, game.nests[1]);
  assert.equal(JSON.stringify(game), before);
  game.heroes[0].x = 21;
  assert.equal(orders(game).action, 'Destroy front');
  game.heroes[0].dead = true;
  game.hqFor = () => ({ cx: 100, cz: 0 });
  assert.equal(orders(game).action, 'Attack W');
});

test('co-op shows each commander their own army and fronts', () => {
  const game = siege();
  game.commanderBases = true;
  game.units.push({ ownerSeat: 0 });
  assert.equal(orders(game, false, 1).action, 'Build a camp');
  game.units.push({ ownerSeat: 1 });
  assert.equal(orders(game, false, 1).nearest, game.nests[11]);
});

test('Regent counterplay applies only to the new fight, not prior saves or other modes', () => {
  const game = siege();
  game.nests.forEach(n => { n.alive = false; });
  const last = orders(game);
  assert.equal(last.count, 'Fronts 12/12');
  assert.equal(last.action, 'Defeat Regent');
  assert.match(last.detail, /Dodge.*stun.*exposed/);
  assert.equal(last.nearest, undefined);
  game.ironRain.longSiege = false;
  assert.doesNotMatch(orders(game).detail, /stun/);
  assert.equal(orders({ ...game, castleRelations: {} }), null);
  assert.equal(orders({ ...game, level: {} }), null);
  assert.equal(orders({ ...game, ironRain: null }), null);
});
