import test from 'node:test';
import assert from 'node:assert/strict';
import { CAULDRON_ID, SPILLWAY_ID, SIM_DT, levelById } from '../src/config.js';
import { TerrainField } from '../src/terrain.js';
import { Game } from '../src/game.js';
import { stateHash } from '../src/lockstep-hash.js';
import { claimTown } from './helpers/claim.mjs';
import { coachPlan } from '../src/first-run.js';
import { builderCandidates, builderStatus } from '../src/builders.js';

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

test('zero-income plots stay available as direct player orders without automatic spending', () => {
  const game = survival(SPILLWAY_ID);
  const house = game.plots.find(p => p.kind === 'house' && game.plotOffers(p).length);
  const keep = game.plots.find(p => p.kind === 'hq');
  assert.match(game.plotOffers(house)[0].blurb, /No building income/);
  assert.match(game.plotOffers(keep)[0].blurb, /HP .*No building income/);
  game.exec({ p: 0, t: 'builderOrder', s: 'economy' });
  game.exec({ p: 0, t: 'builderZone', ids: [house.id], on: true });
  game.update(SIM_DT);
  assert.equal(game.builders.job, null);
  const idle = stateHash(game);
  assert.equal(builderStatus(game), 'No building income · choose Troops and approve a camp');
  assert.equal(stateHash(game), idle);
  const gold = game.gold;
  for (let i = 0; i < 10 / SIM_DT; i++) game.update(SIM_DT);
  assert.equal(game.gold, gold);
  assert.equal(house.tier, 0);
  const cost = game.plotOffers(house)[0].cost;
  game.exec({ p: 0, t: 'raise', id: house.id });
  assert.equal(game.gold, gold - cost);
  assert.ok(house.work?.manualCrew);
  const before = stateHash(game);
  assert.ok(builderStatus(game).includes(`${cost} gold paid`));
  assert.equal(stateHash(game), before);
  for (let i = 0; i < 20 / SIM_DT && house.work; i++) game.update(SIM_DT);
  assert.equal(house.tier, 1);
});

test('Balanced chooses useful work on all three zero-income holds and retains Keep repairs', () => {
  for (const id of [1, CAULDRON_ID, SPILLWAY_ID]) {
    const game = survival(id);
    if (game.phase === 'found') claimTown(game);
    const plots = game.plots.filter(p => !p.keep && p.nodeId == null && p.outerDefense == null);
    const keep = plots.find(p => p.kind === 'hq');
    game.exec({ p: 0, t: 'builderZone', ids: plots.map(p => p.id), on: true });
    const plans = () => builderCandidates(game, game.builders).choices;
    const candidates = plans();
    assert.ok(candidates.length > 0);
    assert.ok(!candidates.some(c => ['farm', 'house', 'mill', 'mine', 'hq'].includes(c.p.kind)));
    assert.match(candidates[0].p.kind, /^camp_/);
    game._construct(candidates[0].p, true);
    if (id === 1) assert.equal(plans()[0].p.kind, 'tower');
    else assert.match(plans()[0].p.kind, /^camp_/, 'reinforce the prebuilt defenses before buying a workshop');
    game.hq.hp = game.hq.maxHp / 3;
    assert.equal(plans()[0].p.id, keep.id);
    assert.equal(plans()[0].a.mode, 'repair');
  }
});

test('Survival on a map with normal income still funds economy work', () => {
  const game = claimTown(survival(2));
  assert.ok(game.economy.income > 0);
  const farm = game.plots.find(p => p.kind === 'farm' && !p.keep);
  game.exec({ p: 0, t: 'builderZone', ids: [farm.id], on: true });
  const choices = builderCandidates(game, game.builders).choices;
  assert.equal(choices[0].p.id, farm.id);
  assert.match(choices[0].reason, /pays back/);
});
