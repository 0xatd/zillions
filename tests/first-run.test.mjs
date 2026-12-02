import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { CULTURE_ARMIES } from '../src/config.js';
import { HEROES } from '../src/config.js';
import {
  QUICK_DEFAULTS, TITLE_CLICKS, abilityBar, coachAdvance, coachApply, coachComplete,
  coachStep, cultureExplain, fittedLabel, freshCoach, leaderRoster, normalizeQuickSetup,
  pauseIntent, randomizeQuickSetup,
} from '../src/first-run.js';

test('quick setup defaults are legal and randomize stays inside them', () => {
  const draft = normalizeQuickSetup({});
  assert.deepEqual(draft, QUICK_DEFAULTS);
  const sequence = [0.1, 0.9, 0.4, 0.2, 0.8, 0.6];
  let i = 0;
  const rolled = randomizeQuickSetup(() => sequence[i++ % sequence.length]);
  const clean = normalizeQuickSetup(rolled);
  assert.equal(clean.chapterName, rolled.chapterName);
  assert.ok(Object.hasOwn(CULTURE_ARMIES, clean.army));
  assert.equal(normalizeQuickSetup({ chapterName: '  ', founderName: '', army: 'nope', difficulty: 'easy' }).chapterName, 'First Landing');
});

test('each army culture says what it changes', () => {
  for (const key of Object.keys(CULTURE_ARMIES)) {
    const explained = cultureExplain(key);
    assert.ok(explained.summary.length > 20, key);
    assert.ok(explained.changes.length > 20, key);
  }
  assert.match(cultureExplain('european').changes, /baseline/);
  assert.match(cultureExplain('asian').changes, /Evades 8%/);
  assert.match(cultureExplain('south_american').changes, /armour/);
  assert.match(cultureExplain('middle_eastern').changes, /Longest range/);
});

test('the leader grid preserves chapter recruitment and uses actual cast bindings', () => {
  const roster = leaderRoster();
  assert.equal(roster.length, 12);
  assert.deepEqual(roster.filter((leader) => leader.playable).map((leader) => leader.key), ['vanguard']);
  assert.ok(roster.every((leader) => !leader.soon), 'implemented companions are recruited, not coming soon');
  const bar = abilityBar({ ability: { name: 'Gravity Hammer', icon: '🔨', desc: 'A circle.' }, tagline: 'Short range.', shotgun: true });
  assert.deepEqual(bar.map((slot) => slot.key), ['Auto', 'Q']);
  assert.equal(bar[1].name, 'Gravity Hammer');
  assert.doesNotMatch(bar[0].key, /^W$/, 'movement key is never advertised as firing');
  for (const key of ['alexander','aaron','tiger']) {
    const kit=abilityBar(HEROES[key], ['J','K','L','Ctrl+J']);
    assert.deepEqual(kit.map(s=>s.key), ['Auto','J','K','L','Ctrl+J']);
  }
});

test('Rykus preview labels his passive abilities without a hotkey', () => {
  const bar = abilityBar(HEROES.sniper, ['Q', 'W', 'E', 'R', 'Ctrl+Q']);
  assert.deepEqual(bar.slice(1).map(({ key, name }) => [key, name]), [
    ['Q', 'Microdrone Field'], ['Passive', 'Concussive Shells'], ['Passive', 'Longglass'], ['R', 'Rail Lance'],
  ]);
  assert.equal(bar[2].state, 'passive');
  assert.equal(bar[3].state, 'passive');
});

test('Nightshed has two setup casts, a passive, and Compression Well on R', () => {
  const bar = abilityBar(HEROES.nightshed).slice(1);
  assert.deepEqual(bar.map(({ key, name }) => [key, name]), [
    ['Q', 'Faultline'], ['W', 'Phase Brake'], ['Passive', 'Fracture Fangs'], ['R', 'Compression Well'],
  ]);
  assert.equal(bar[2].state, 'passive');
});

test('the opening lesson rewards a real defense, never cycling unsafe orders', () => {
  let coach = coachApply(freshCoach(), [{ type: 'attack' }, { type: 'move' }]);
  assert.equal(coachStep(coach).id, 'ride', 'riding and swinging without founding keeps the flag lesson');
  coach = coachAdvance(coach, { type: 'founded' });
  assert.equal(coachStep(coach).id, 'build', 'founding a site advances past the landing lessons');
  coach = coachAdvance(coach, { type: 'built' });
  assert.equal(coachStep(coach).id, 'stances');
  coach = coachApply(coach, [{ type: 'stance', stance: 'guard' }, { type: 'stance', stance: 'attack' }]);
  assert.equal(coachStep(coach).id, 'stances', 'follow/push never substitutes for defending');
  coach = coachAdvance(coach, { type: 'stance', stance: 'defend' });
  assert.equal(coachStep(coach).id, 'victory', 'an earlier real hit is remembered');
  assert.equal(coachComplete(coach), false, 'pressing controls is not a victory');
  coach = coachAdvance(coach, { type: 'firstsiege' });
  assert.equal(coachStep(coach).id, 'push', 'an early push does not skip the counterattack lesson');
  assert.match(coachStep(coach, { push: 'J' }).body, /press J/);
  coach = coachAdvance(coach, { type: 'stance', stance: 'attack' });
  assert.equal(coachComplete(coach), true);
});

test('the bound pause action wins, and the mode key only resumes a pause', () => {
  assert.equal(pauseIntent({ paused: false, action: 'pause' }), 'ignore');
  assert.equal(pauseIntent({ paused: true, action: 'pause' }), 'resume');
  assert.equal(pauseIntent({ menuOpen: true, action: 'pause' }), 'resume-menu');
  assert.equal(pauseIntent({ paused: false, action: 'dodge' }), 'ignore');
  assert.equal(pauseIntent({ paused: true, action: 'dodge' }), 'resume');
  assert.equal(pauseIntent({ paused: true, action: 'menu' }), 'open-menu');
  const source = readFileSync(new URL('../src/main.js', import.meta.url), 'utf8');
  const start = source.indexOf("const act = actionFor(binds, k, 'battle')");
  const handler = source.slice(start, source.indexOf('switch (act)', start));
  assert.match(handler, /pauseIntent\(\{[\s\S]*action: act/);
  assert.doesNotMatch(handler, /=== ' '/);
  const end = source.indexOf("window.addEventListener('keyup'", start);
  assert.match(source.slice(start, end), /case 'pause':[\s\S]{0,120}setSpeed\(0\)/);
});

test('email sign-in clears its busy button when the request finishes', () => {
  const source = readFileSync(new URL('../src/main.js', import.meta.url), 'utf8');
  const fn = source.slice(source.indexOf('async _signInWithEmail'), source.indexOf('async _signOut'));
  assert.match(fn, /finally[\s\S]*_clearBusy\(\)/);
});

test('node labels keep the full place name', () => {
  const fitted = fittedLabel('OLD CROSSROADS');
  assert.equal(fitted.text, 'OLD CROSSROADS');
  assert.ok(fitted.text.length * fitted.size * 0.62 <= fitted.width - 24);
  assert.doesNotMatch(fitted.text, /^LD /);
});

test('a new guest reaches play in two clicks and a returning guest skips setup', () => {
  assert.deepEqual(TITLE_CLICKS.afterNew, ['Play', 'Start']);
  assert.equal(TITLE_CLICKS.afterReturning.length, 1);
  assert.ok(TITLE_CLICKS.before.length >= 7);
});
