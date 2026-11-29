import assert from 'node:assert/strict';
import test from 'node:test';
import {
  COACH_COLONY_PLAN, COACH_SIEGE_PLAN, COACH_STEPS, coachAdvance, coachApply, coachComplete,
  coachPlan, coachStep, compassLabel, freshCoach, ridePointer,
} from '../src/first-run.js';

test('the coach opens with the flag lesson and founding advances it on its own', () => {
  assert.equal(COACH_STEPS[0].id, 'ride');
  assert.match(COACH_STEPS[0].title, /gold flag/i);
  assert.match(COACH_STEPS[0].body, /\{build\}/, 'the lesson names the founding key');
  let coach = freshCoach();
  assert.equal(coachStep(coach).id, 'ride');
  coach = coachApply(coach, [{ type: 'move' }, { type: 'attack' }]);
  assert.equal(coachStep(coach).id, 'ride', 'nothing but founding leaves step 1');
  coach = coachAdvance(coach, { type: 'founded' });
  assert.equal(coachStep(coach).id, 'build', 'founding skips the landing and outpost lessons already met');
});

test('the lesson plan is gated by mode: colony chains, Labyrinth and Daily get none', () => {
  assert.equal(coachPlan({ mode: 'campaign', firstSiege: {} }), COACH_SIEGE_PLAN);
  assert.equal(coachPlan({ mode: 'campaign', firstSiege: null }), COACH_COLONY_PLAN, 'Rotmire and later levels');
  assert.equal(coachPlan({ mode: 'survival' }), COACH_COLONY_PLAN);
  assert.equal(coachPlan({ mode: 'labyrinth' }), null, 'no colony and no flags in the trial');
  assert.equal(coachPlan({ mode: 'daily' }), null, 'the leaderboard run stays clean');
  assert.equal(coachPlan(null), null);
  assert.equal(COACH_SIEGE_PLAN.kicker, 'FIRST SIEGE');
  assert.equal(COACH_COLONY_PLAN.kicker, 'FIRST LESSONS');
  assert.deepEqual(COACH_COLONY_PLAN.steps.map((step) => step.id),
    ['ride', 'move', 'found', 'build', 'stances', 'attack'], 'no marked wave outside the first siege');
  assert.deepEqual(COACH_SIEGE_PLAN.steps, COACH_STEPS);
});

test('a colony match ends the coach on the first real hit, the first siege runs the whole chain', () => {
  let colony = coachApply(freshCoach(COACH_COLONY_PLAN),
    [{ type: 'founded' }, { type: 'move' }, { type: 'built' }, { type: 'stance', stance: 'defend' }, { type: 'attack' }]);
  assert.equal(coachComplete(colony), true, 'the colony plan has nothing after the first hit');
  let siege = coachApply(freshCoach(COACH_SIEGE_PLAN),
    [{ type: 'founded' }, { type: 'move' }, { type: 'built' }, { type: 'stance', stance: 'defend' }, { type: 'attack' }]);
  assert.equal(coachStep(siege).id, 'victory');
  siege = coachAdvance(siege, { type: 'firstsiege' });
  assert.equal(coachStep(siege).id, 'push');
  siege = coachAdvance(siege, { type: 'stance', stance: 'attack' });
  assert.equal(coachComplete(siege), true);
});

test('bearings read off the north-up battlefield', () => {
  assert.equal(compassLabel(0, -10), 'north');
  assert.equal(compassLabel(10, 0), 'east');
  assert.equal(compassLabel(0, 10), 'south');
  assert.equal(compassLabel(-10, 0), 'west');
  assert.equal(compassLabel(10, -10), 'north-east');
  assert.equal(compassLabel(-10, 10), 'south-west');
});

test('the flag lesson points at the nearest un-founded site and only repaints when the pointer moves', () => {
  const sites = [{ name: 'Old Crossroads', x: 0, z: -80 }, { name: 'Fen Shelf', x: 300, z: 300 }];
  const pointer = ridePointer(sites, 0, 0);
  assert.equal(pointer.text, 'Nearest flag: Old Crossroads — about 80 m north.');
  assert.equal(pointer.key, '0:80:north');
  const closer = ridePointer(sites, 0, -8);
  assert.equal(closer.key, '0:70:north', 'a 10 m bucket moves the key');
  assert.equal(ridePointer(sites, 0, -4).key, '0:80:north', 'inside the bucket the card holds still');
  const far = ridePointer(sites, 290, 290);
  assert.equal(far.key, '1:10:south-east');
  assert.match(far.text, /Fen Shelf/);
  assert.equal(ridePointer([], 0, 0), null);
  assert.equal(ridePointer(sites), null, 'no hero yet, no pointer');
  assert.equal(ridePointer([{ x: 5, z: 5 }], 0, 0).text, 'Nearest flag: Site 1 — about 10 m south-east.');
});
