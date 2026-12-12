import test from 'node:test';
import assert from 'node:assert/strict';
import { CASTLE_FLAGSHIP_ID, enableLocalCastleTrial, levelById, SIM_DT } from '../src/config.js';
import { Game } from '../src/game.js';
import { TerrainField } from '../src/terrain.js';
import { guestCommand } from '../src/multiplayer-command.js';
import { simulationCoordinate } from '../src/simulation-coordinate.js';
import { raidTarget } from '../src/castle-rival-combat.js';
import { commandScenarioComputer } from '../src/lane-computer.js';
import { stateHash } from '../src/lockstep-hash.js';

const party = [
  { k: 'scott' }, { k: 'sniper', computer: 'normal' },
  { k: 'draco', computer: 'brutal' }, { k: 'sniper', computer: 'casual' },
];

function match(mode, roster = party) {
  enableLocalCastleTrial();
  const level = levelById(CASTLE_FLAGSHIP_ID);
  const map = new TerrainField(level.seed, level.theme, { size: level.size, nests: 0 });
  return snap => new Game(map, 'normal', roster, snap, level.id, mode, { rngSeed: 43, builderOpening: true });
}

function run(game, seconds) {
  while (game.steps < Math.round(seconds / SIM_DT) && !game.over) game.update(SIM_DT);
}

test('four commanders found separate Keeps, develop, escort and raid through legal inputs after restore', () => {
  const make = match('battle-or-ally');
  const game = make();
  const actions = [];
  const execute = game.exec.bind(game);
  game.exec = (command, options) => {
    if (command.p) {
      assert.equal(options.record, false);
      assert.ok(guestCommand(command, command.p, party.length, game), JSON.stringify(command));
      if (command.rival != null) {
        assert.equal(game.stanceFor(command.p), 'guard');
        assert.ok(raidTarget(game, command.p, command.rival, true));
      }
      if (command.t === 'cast' || command.t === 'horder') {
        assert.equal(command.x, simulationCoordinate(command.x));
        assert.equal(command.z, simulationCoordinate(command.z));
      }
      actions.push(command);
    }
    return execute(command, options);
  };
  const start = game.map.sites[28];
  game.exec({ t: 'horder', p: 0, k: 'move', x: start.x, z: start.z });
  run(game, 20);
  assert.equal(new Set(game.commanderBases.map(b => b.site)).size, 4);
  assert.ok(game.heroes.every((_, p) => game.hqFor(p)));
  assert.deepEqual(game.commanderBases[0].crew.approved, []);
  assert.deepEqual(game.commanderBases.slice(1).map(b => b.crew.reserve), [5, 0, 10]);
  // Run serially because the simulation's ID allocator is module-scoped.
  const checkpoint = JSON.parse(JSON.stringify(game.snapshot()));
  const initial = stateHash(game);
  run(game, 75);
  for (const seat of [1, 2, 3]) {
    const built = game.plots.filter(p => p.ownerSeat === seat && p.tier > 0);
    assert.ok(built.some(p => p.kind === 'farm'));
    assert.ok(built.some(p => p.kind.startsWith('camp_')));
    assert.ok(game.commanderBases[seat].crew.completed > 3);
  }
  assert.ok(actions.some(c => c.t === 'cast'));
  assert.ok(actions.some(c => c.rival != null && game.hqFor(c.rival).hp < game.hqFor(c.rival).maxHp));
  assert.ok(!actions.some(c => c.t === 'found'));
  const final = stateHash(game);
  const restored = make(checkpoint);
  assert.equal(stateHash(restored), initial);
  run(restored, 75);
  assert.equal(stateHash(restored), final);
});

test('cooperative commanders upgrade, push fronts, relieve an ally and prioritize their own defense', () => {
  const game = match('campaign')();
  run(game, 21);
  const seat = 2, hero = game.heroes[seat], home = game.hqFor(seat), ally = game.hqFor(3);
  assert.ok(home && ally);
  game.zombies = [];
  for (let i = 0; i < 3; i++) game._spawnUnit('soldier', hero.x + i, hero.z, null, seat);
  game.addXp(hero, 1000);
  const points = hero.skillPoints;
  commandScenarioComputer(game, seat);
  assert.ok(hero.skillPoints < points);
  assert.equal(game.stanceFor(seat), 'attack');
  assert.ok(game.nests.some(n => n.x === hero.orderX && n.z === hero.orderZ));
  ally.hp *= .5;
  game._spawnZombie('runner', ally.cx + 4, ally.cz, true);
  commandScenarioComputer(game, seat);
  assert.equal(game.stanceFor(seat), 'guard');
  assert.equal(hero.orderX, ally.cx);
  assert.equal(hero.orderZ, ally.cz);
  game._spawnZombie('runner', home.cx + 4, home.cz, true);
  commandScenarioComputer(game, seat);
  assert.equal(game.stanceFor(seat), 'defend');
  assert.equal(hero.orderX, home.cx + 4);
});

test('only the nearest available army diverts to a distant critical ally', () => {
  const game = match('campaign')();
  run(game, 21);
  game.zombies = [];
  const ally = game.hqFor(2);
  for (const seat of [1, 3]) {
    const hero = game.heroes[seat];
    for (let i = 0; i < 7; i++) game._spawnUnit('soldier', hero.x + i, hero.z, null, seat);
    commandScenarioComputer(game, seat);
    assert.equal(game.stanceFor(seat), 'attack');
  }
  game._spawnZombie('runner', ally.cx + 4, ally.cz, true);
  ally.hp *= .7;
  commandScenarioComputer(game, 3);
  assert.equal(game.stanceFor(3), 'attack');
  ally.hp *= .5;
  commandScenarioComputer(game, 1);
  commandScenarioComputer(game, 3);
  assert.equal(game.stanceFor(1), 'attack');
  assert.equal(game.stanceFor(3), 'guard');
  assert.equal(game.heroes[3].orderKind, 'move');
  assert.equal(game.heroes[3].orderX, ally.cx);
});

test('Tynor aims Faultline identically at moving targets across browser rounding differences', () => {
  const make = match('campaign', [{ k: 'sniper' }, { k: 'tynor', computer: 'normal' }]);
  const game = make();
  run(game, 21);
  const checkpoint = JSON.parse(JSON.stringify(game.snapshot()));
  const fire = offset => {
    const g = make(checkpoint), hero = g.heroes[1];
    assert.ok(g.hqFor(1));
    g.zombies = [];
    const runner = g._spawnZombie('runner', hero.x+4, hero.z+1, true);
    runner.z += offset;
    commandScenarioComputer(g, 1);
    const wave = hero.spells.effects.find(e => e.key === 'faultline');
    assert.ok(wave);
    return wave;
  };
  assert.deepEqual(fire(0), fire(3e-13));
});
