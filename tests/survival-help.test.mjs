import test from 'node:test';
import assert from 'node:assert/strict';
import { CAULDRON_ID, SPILLWAY_ID, SIM_DT, levelById } from '../src/config.js';
import { TerrainField } from '../src/terrain.js';
import { Game } from '../src/game.js';
import { stateHash } from '../src/lockstep-hash.js';
import { coachPlan } from '../src/first-run.js';
import { builderStatus } from '../src/builders.js';

function survival(id) {
  const level = levelById(id);
  const map = new TerrainField(level.seed, level.theme, { size: level.size, nests: level.nests });
  return new Game(map, 'normal', 'sniper', null, id, 'survival', { rngSeed: 43, builderOpening: true });
}

test('Survival teaches coin collection and node income on desktop and touch', () => {
  for (const id of [1, CAULDRON_ID, SPILLWAY_ID]) {
    const game = survival(id);
    assert.equal(game.economy.income, 0);
    for (const touch of [false, true]) {
      const { steps } = coachPlan(game, { touch });
      const body = id => steps.find(step => step.id === id).body;
      assert.match(body('build'), /Buildings earn no gold/);
      assert.match(body('stances'), /hero near dropped coins.*Hold lane nodes/);
      assert.match(body('stances'), touch ? /Tap Defend/ : /\{defend\}/);
      assert.equal(body('attack').includes('climb the walls'), id === SPILLWAY_ID);
    }
  }
  const campaign = coachPlan({ mode: 'campaign', economy: { income: 1 } });
  assert.match(campaign.steps.find(step => step.id === 'build').body, /Cottage or Field earns gold/);
});

test('Survival offers and automatic work show no building income without changing the crew', () => {
  const game = survival(SPILLWAY_ID);
  const house = game.plots.find(p => p.kind === 'house' && game.plotOffers(p).length);
  const keep = game.plots.find(p => p.kind === 'hq');
  assert.match(game.plotOffers(house)[0].blurb, /No building income/);
  assert.match(game.plotOffers(keep)[0].blurb, /HP .*No building income/);
  game.exec({ p: 0, t: 'builderOrder', s: 'economy' });
  game.exec({ p: 0, t: 'builderZone', ids: [house.id], on: true });
  game.update(SIM_DT);
  assert.equal(game.builders.job.id, house.id);
  const before = stateHash(game);
  assert.match(builderStatus(game), /Building Cottage · no building income/);
  assert.equal(stateHash(game), before);
});
