import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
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
  // A rider who went straight to the flag and pressed build never moved first:
  // founding counts as the move, so the landing lesson is not shown afterwards.
  const direct = coachAdvance(freshCoach(), { type: 'founded' });
  assert.equal(coachStep(direct).id, 'build', 'founding without moving skips the landing lesson');
  assert.equal(direct.moved, false, 'the move flag itself is untouched');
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

test('the flag lesson points at the nearest site without a city, in tiles, and only repaints when the pointer moves', () => {
  const sites = [{ name: 'Old Crossroads', x: 0, z: -80 }, { name: 'Fen Shelf', x: 300, z: 300 }];
  const pointer = ridePointer(sites, 0, 0);
  assert.equal(pointer.text, 'Nearest flag: Old Crossroads — about 80 tiles north.', 'world units are tiles, as the HUD reports them');
  assert.equal(pointer.key, '0:80:north');
  const closer = ridePointer(sites, 0, -8);
  assert.equal(closer.key, '0:70:north', 'a 10-tile bucket moves the key');
  assert.equal(ridePointer(sites, 0, -4).key, '0:80:north', 'inside the bucket the card holds still');
  const far = ridePointer(sites, 290, 290);
  assert.equal(far.key, '1:10:south-east');
  assert.match(far.text, /Fen Shelf/);
  assert.equal(ridePointer([], 0, 0), null);
  assert.equal(ridePointer(sites), null, 'no hero yet, no pointer');
  assert.equal(ridePointer([{ x: 5, z: 5 }], 0, 0).text, 'Nearest flag: Site 1 — about 10 tiles south-east.');
  // The founded site is never the target; the key keeps the site's real index.
  const founded = ridePointer(sites, 0, 0, 0);
  assert.equal(founded.key, '1:420:south-east', 'Old Crossroads is skipped once it holds the city');
  assert.match(founded.text, /Fen Shelf/);
  assert.equal(ridePointer(sites, 0, 0, -1).key, '0:80:north', '-1 means nothing is founded yet');
  assert.equal(ridePointer([{ x: 5, z: 5 }], 0, 0, 0).key, '0:10:south-east', 'a lone founded site falls back to every site');
});

test('the first lesson opens on arrival, for every colony mode, and never comes back', () => {
  const source = readFileSync(new URL('../src/main.js', import.meta.url), 'utf8');
  assert.doesNotMatch(source, /this\.game\.firstSiege\) this\._startCoach\(\)/, 'the first-siege gate no longer hides the coach');
  const open = source.slice(source.indexOf('_openOpeningLessons() {'), source.indexOf('_clearWorldMeshes() {'));
  assert.match(open, /coachPlan\(this\.game, \{ touch \}\)/, 'the mode gate lives in the lesson plan');
  assert.match(open, /if \(plan\) this\._startCoach\(plan\)/);
  assert.match(open, /else if \(this\.game\.mode !== 'daily'\) this\._startTutorial\(\)/, 'Labyrinth keeps its opening notes');
  const frame = source.slice(source.indexOf('  frame() {'), source.indexOf('  frame() {') + 1600);
  assert.match(frame, /if \(this\._pendingLessons && !this\.missionIntro\) this\._openOpeningLessons\(\)/,
    'the coach waits for the mission intro — or its Enter battlefield skip — to clear');
  const start = source.slice(source.indexOf('_startCoach(plan) {'), source.indexOf('_noteCoach(event) {'));
  assert.match(start, /freshCoach\(plan\)/);
  assert.doesNotMatch(start, /tutorialDone/, 'opening the card marks nothing: quitting in the first seconds keeps the lessons for next match');
  const paint = source.slice(source.indexOf('_paintCoach() {'), source.indexOf('_skipCoach() {'));
  assert.match(paint, /if \(this\._coach\.founded && !this\.profile\.tutorialDone\) \{\s*this\.profile\.tutorialDone = true;\s*this\._saveProfile\(\);\s*\}/,
    'the first real progress (founding) marks the profile');
  assert.match(paint, /coachComplete\(this\._coach\)\) \{\s*this\.profile\.tutorialDone = true;/, 'completion still marks the profile');
  assert.match(paint, /step\.id === 'ride' \? ridePointer\(this\.map\?\.sites, hero\?\.x, hero\?\.z, this\.game\?\.site\)/,
    'the flag lesson leaves the founded site out');
  assert.match(paint, /this\._coach\.steps\.length, pointer\?\.text \|\| '', this\._coach\.kicker/);
  const skip = source.slice(source.indexOf('_skipCoach() {'), source.indexOf('_startTutorial() {'));
  assert.match(skip, /this\.profile\.tutorialDone = true;\s*this\._saveProfile\(\);\s*this\.ui\.hideCoach\(\)/, 'skipping marks the profile and dismisses the card');
  const ui = readFileSync(new URL('../src/ui.js', import.meta.url), 'utf8');
  assert.match(ui, /setCoach\(step, index, total, extra = '', kicker = 'FIRST SIEGE'\)/);
  assert.match(ui, /\$\{kicker\} · \$\{index \+ 1\}\/\$\{total\}/);
});

test('claim guidance follows the match rules for mouse and touch', () => {
  for (const touch of [false, true]) {
    const game = { mode: 'campaign', firstSiege: {}, instantTownClaim: true, ironRain: {} };
    const instant = coachPlan(game, { touch });
    assert.match(instant.steps[0].body, /40 gold/);
    assert.doesNotMatch(instant.steps.map(step => step.body).join(' '), /3 seconds/);
    assert.match(instant.steps[0].body, touch ? /^Tap Claim/ : /\{build\}/);
    assert.match(instant.steps.at(-1).body, /Forward Camp/);
    game.instantTownClaim = false;
    assert.match(coachPlan(game, { touch }).steps[0].body, /3 seconds/);
  }
});

test('a squad victory in the default stance moves the lesson on to Push', () => {
  const coach = coachApply(freshCoach(), [{ type: 'founded' }, { type: 'built' }]);
  assert.equal(coachStep(coach).id, 'stances');
  const won = coachAdvance(coach, { type: 'firstsiege' });
  assert.equal(coachStep(won).id, 'push');
  assert.ok(coachComplete(coachAdvance(won, { type: 'stance', stance: 'attack' })));
});
