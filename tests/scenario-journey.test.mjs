import test from 'node:test';
import assert from 'node:assert/strict';
import { customMapCatalog, scenarioBrief } from '../src/custom-map-catalog.js';
import { CAULDRON_ID, CASTLE_FLAGSHIP_ID, HEROES, SPILLWAY_ID, levelById } from '../src/config.js';
import { LANE_DUEL_ID } from '../src/lane-test.js';
import { TerrainField } from '../src/terrain.js';
import { Game } from '../src/game.js';
import { stateHash } from '../src/lockstep-hash.js';
import { seedLineup, trialProgress } from '../src/scenario-journey.js';
import { soloRouteActions, soloRoutePanel, soloTrialLoss } from '../src/solo-route.js';
import { discardSolo, finishSolo, lastSoloDifficulty, localScenario, nextScenario, saveSolo, soloProgress, soloRecord, soloSave, soloSummaries } from '../src/local-scenarios.js';

function storage(t) {
  const data = new Map([['zillions_save','campaign']]);
  const original = Object.getOwnPropertyDescriptor(globalThis,'localStorage');
  Object.defineProperty(globalThis,'localStorage',{ configurable: true, value: {
    getItem: key => data.get(key) ?? null,
    setItem: (key, value) => data.set(key, value),
    removeItem: key => data.delete(key),
  } });
  t.after(() => {
    if (original) Object.defineProperty(globalThis, 'localStorage', original);
    else delete globalThis.localStorage;
  });
  return data;
}
function start(map, save) {
  const level = levelById(map.level);
  const field = new TerrainField(level.seed, level.theme, level);
  const game = new Game(field, 'normal', save?.heroes || 'sniper', save?.snap, map.level, map.mode,
    { rngSeed: 442, instantTownClaim: true, builderOpening: true });
  game.inputLog = save?.log || [];
  return game;
}

test('the public 13-map catalog has five independent paths and no forced crossover', () => {
  const maps = customMapCatalog();
  assert.deepEqual(maps.map(map => map.route.title), [
    ...Array(5).fill('Sieges'), 'Iron Rain', 'Twin Outposts', ...Array(3).fill('Trials'), ...Array(3).fill('Survival'),
  ]);
  assert.equal(nextScenario(localScenario(1,'campaign')).level, 2);
  assert.equal(nextScenario(localScenario(5,'campaign')), undefined);
  assert.equal(nextScenario(localScenario(1,'survival')).level, CAULDRON_ID);
  assert.equal(nextScenario(localScenario(CAULDRON_ID,'survival')).level, SPILLWAY_ID);
  assert.equal(nextScenario(localScenario(9001,'labyrinth')).level, 9002);
  assert.equal(localScenario(LANE_DUEL_ID,'campaign'), undefined);
  assert.equal(localScenario(CASTLE_FLAGSHIP_ID,'battle-or-ally'), undefined);
  assert.equal(localScenario(1,'daily'), undefined);
});

test('each scenario opens with its own name, first action and win or survival objective', () => {
  for (const map of customMapCatalog()) {
    const level = levelById(map.level);
    const brief = scenarioBrief(level, map.mode);
    assert.equal(brief.name, map.name);
    if (map.mode === 'labyrinth') {
      assert.match(brief.blurb, /fork.*four chambers/);
      assert.ok(brief.blurb.includes(level.boss.name));
    } else if (map.mode === 'survival') {
      if (level.kitHold) assert.match(brief.blurb, /Keep is ready.*(four gates|bridge and causeway)/);
      else assert.match(brief.blurb, /gold flag.*continue after the last hive/);
    } else if (level.castleFlagship) assert.match(brief.blurb, /12 invasion fronts.*Regent/);
    else if (level.laneTest) assert.match(brief.blurb, /West Keep.*East Outpost/);
    else {
      assert.ok(brief.blurb.includes(level.nests + ' hives'));
      assert.ok(brief.blurb.includes(level.boss.name));
    }
  }
  assert.equal(scenarioBrief(levelById(1), 'daily'), null);
  assert.equal(scenarioBrief(levelById(LANE_DUEL_ID), 'campaign'), null);
  const rivals = scenarioBrief(levelById(CASTLE_FLAGSHIP_ID), 'battle-or-ally');
  assert.match(rivals.name, /Battle or Ally/);
  assert.match(rivals.blurb, /ruin.*last side/);
});

test('either fork of the labyrinth leaves four required chambers and does not count sealed ones', () => {
  const game = start(localScenario(9001, 'labyrinth'));
  assert.deepEqual(trialProgress(game), { total:4, cleared:0 });
  const room = game.map.labyrinthLayout.rooms[2];
  Object.assign(game.hero, { x:room.x, z:room.z });
  game._updateLabyrinthEncounters(1 / 30);
  assert.equal(game.labyrinthEncounters.filter(e => e.status === 'sealed').length, 1);
  assert.deepEqual(trialProgress(game), { total:4, cleared:0 });
  game.nests[0].alive = false;
  assert.deepEqual(trialProgress(game), { total:4, cleared:1 });
});

test('a solo siege resumes without touching the campaign slot, and stale tabs cannot overwrite or clear it', t => {
  const data = storage(t);
  const map = localScenario(CASTLE_FLAGSHIP_ID, 'campaign');
  const game = start(map);
  game.foundCity(0);
  for (let i=0; i<30; ++i) game.update(1/30);
  const session = { map };
  assert.ok(saveSolo(session, game));
  const saved = soloSave(map);
  assert.equal(saved.snap.rngSeed, game.rngSeed);
  assert.equal(stateHash(start(map,saved)), stateHash(game));
  assert.deepEqual(soloSummaries().map(s => s.map.id), [map.id]);
  const stale = { ...session };
  assert.ok(saveSolo(session, game));
  assert.equal(saveSolo(stale,game), false);
  discardSolo(stale);
  assert.ok(soloSave(map));
  discardSolo(session);
  assert.deepEqual([...data], [['zillions_save','campaign']]);
});

test('incompatible, malformed and multiplayer saves are never offered to a solo player', t => {
  const data = storage(t);
  const map = localScenario(9001, 'labyrinth');
  const game = start(map);
  assert.ok(saveSolo({map},game));
  const saved = soloSave(map);
  const key = 'zillions:solo:' + map.id;
  for (const change of [{ v:-1 }, { plots:null }, { diff:['normal'] }, { heroKeys:['scott','sniper'] }, { commanderBases:[{}] }, { mode:'daily' }, { level:1 }]) {
    data.set(key, JSON.stringify({ ...saved, snap:{ ...saved.snap, ...change } }));
    assert.equal(soloSave(map), null);
    assert.ok(saveSolo({map},game), 'a fresh run can replace the unreadable slot');
    assert.equal(soloSave(map).snap.level, map.level);
  }
  data.set(key, '{');
  assert.equal(soloSave(map), null);
  assert.equal(data.get('zillions_save'), 'campaign');
});

test('a skipped Siege cannot consume an Endless Siege save or restart the next saved map', t => {
  const data = storage(t);
  const first = { map: localScenario(1, 'campaign') };
  const endless = { map: localScenario(1, 'survival') };
  const next = { map: nextScenario(first.map) };
  const attempt = start(first.map);
  assert.ok(saveSolo(first, attempt));
  assert.ok(saveSolo(endless, start(endless.map)));
  assert.ok(saveSolo(next, start(next.map)));
  const copy = session => data.get('zillions:solo:' + session.map.id);
  const preserved = [copy(endless), copy(next)];
  const result = finishSolo(first, attempt, false);
  assert.equal(soloSave(first.map), null);
  assert.equal(result.progress.label, '0/5 cleared');
  assert.equal(result.nextSaved, true);
  assert.match(soloRouteActions(result, false, false, String), /View saved · Rotmire/);
  assert.deepEqual([copy(endless), copy(next)], preserved);
  assert.equal(soloRecord(endless.map, 'normal'), null);
  assert.equal(soloRecord(next.map, 'normal'), null);
  discardSolo(next);
  const retry = finishSolo({ map:first.map }, attempt, false);
  assert.match(soloRouteActions(retry, false, false, String), /Skip to Rotmire/);
  assert.equal(copy(endless), preserved[0]);
});

test('survival records are device-local per map and difficulty, and ties are not improvements', t => {
  storage(t);
  const map = localScenario(1,'survival');
  const score = (threatLevel, diffKey = 'normal') => finishSolo({map}, {threatLevel,diffKey}, false);
  assert.equal(score(4).best, 4);
  assert.equal(score(4).improved, false);
  assert.equal(score(2).best, 4);
  assert.equal(score(5).improved, true);
  assert.equal(score(3,'brutal').best, 3);
  assert.equal(soloRecord(localScenario(SPILLWAY_ID,'survival'),'normal'), null);
  assert.equal(soloRecord(map,'normal').plays, 4);
  localStorage.setItem = () => { throw new Error('quota'); };
  assert.equal(score(9).best, undefined);
  assert.equal(soloRecord(map,'normal').best, 5);
});

test('Play this seed retains opposing teams, computer difficulty and all leaders without editing the recording', () => {
  const spec = { difficulty:'normal', leaders:[
    { k:'tynor', team:2 }, { k:'scott', team:2, computer:'casual' },
    { k:'draco', team:1, computer:'brutal' }, { k:'sniper', team:1, human:true },
  ] };
  const lineup = seedLineup(spec);
  assert.deepEqual(lineup.slice(0,3), spec.leaders.slice(0,3));
  assert.deepEqual(lineup[3], { k:'sniper', team:1, computer:'normal' });
  assert.equal(spec.leaders[3].human, true);
  assert.deepEqual(seedLineup({ leaders:['scott'] }), [{ k:'scott' }]);
});

test('all thirteen solo maps have practice advice and five independent routes with optional suggestions', t => {
  storage(t);
  const routes = new Map();
  const maps = customMapCatalog().filter(map => map.route);
  for (const map of maps) {
    const start = soloProgress(map, 'normal');
    assert.ok(start.route.practice);
    assert.doesNotMatch(soloRoutePanel(start, String, false, 'sniper'), /Briarford|Conquest/);
    assert.equal(start.route.total, start.steps.length);
    assert.equal(start.suggested, null);
    routes.set(map.route.key, map.route.practice);
    const { progress, next } = finishSolo({ map }, { diffKey: 'normal', threatLevel: 4 }, map.mode !== 'survival');
    assert.equal(progress.label, map.route.number + '/' + map.route.total + (map.mode === 'survival' ? ' tried' : ' cleared'));
    assert.ok(soloProgress(map, 'brutal').label.startsWith('0/'));
    assert.equal(lastSoloDifficulty(map), 'normal');
    if (next) {
      assert.equal(progress.suggested.id, next.id);
      assert.equal(next.route.key, map.route.key);
    } else {
      assert.notEqual(progress.suggested.route.key, map.route.key);
      assert.match(soloRoutePanel(progress, String), /Explore/);
    }
  }
  assert.equal(maps.length, 13);
  assert.equal(new Set(routes.values()).size, 5);
});

test('Dungeon trial advice names an ability in the selected scenario kit on both progress panels', t => {
  storage(t);
  const trial = soloProgress(localScenario(9001, 'labyrinth'), 'normal');
  const advice = hero => soloRoutePanel(trial, String, false, hero);
  for (const [key, hero] of Object.entries(HEROES)) {
    assert.ok(advice(key).includes(hero.name.split(' ')[0]), hero.name);
    const kit = hero.abilities || [hero.ability];
    assert.ok(kit.some(ability => advice(key).includes(ability.name)), key);
    assert.match(advice(key), /Dungeon trials · 0\/3 cleared/);
    assert.doesNotMatch(advice(key), /Briarford|Conquest/);
    assert.equal(advice(key), soloRoutePanel(trial, String, true, key));
  }
  for (const [key, spell] of Object.entries({
    scott:'Gravity Hammer', danny:'The Weave', turtle:'Last Stand', john:'Last Call',
    sniper:'Microdrone Field', nightshed:'Faultline', lina:'Dragon Slave', axe:'Counter Helix', sven:'Storm Hammer',
  })) assert.ok(advice(key).includes(spell), key);
  const campaign = soloProgress(localScenario(1, 'campaign'), 'normal');
  const endless = soloProgress(localScenario(1, 'survival'), 'normal');
  assert.match(soloRoutePanel(campaign, String), /camp for reinforcements/);
  assert.match(soloRoutePanel(endless, String), /waves keep coming/);
});

test('four cleared chambers still require a champion and remaining lives are never called exhausted', () => {
  const game = { level: levelById(9003), defeatCause: 'party_exhausted', lives: 0 };
  const review = (cleared, lives = 0) => soloTrialLoss({ ...game, lives }, { cleared, total: 4 });
  assert.match(review(4).summary, /all 4 chambers.*The Sunless King still stands/);
  assert.match(review(4).cause.title, /out of lives/);
  assert.match(review(3).cause.detail, /1 chamber left/);
  assert.match(review(3).summary, /out of lives/);
  assert.match(review(1).cause.detail, /3 chambers left/);
  assert.match(review(0, 3).summary, /Clear 4 chambers, then defeat The Sunless King/);
  assert.doesNotMatch(review(4, 1).cause.title, /out of lives/);
  assert.doesNotMatch(review(1, 1).summary, /cleared|still stands/);
  assert.doesNotMatch(soloTrialLoss({ ...game, defeatCause: null }, { cleared: 2, total: 4 }).cause.title, /out of lives/);
});

test('a loss offers retry first, never awards a clear and leaves gaps visible after a skip', t => {
  const data = storage(t);
  const map = localScenario(9001, 'labyrinth');
  const result = win => finishSolo({ map }, { diffKey: 'brutal', threatLevel: 1 }, win);
  const lost = result(false);
  assert.equal(lost.progress.label, '0/3 cleared');
  const actions = soloRouteActions(lost, false, false, String);
  assert.match(actions, /^<button class="startbtn primary" id="b-solo-retry"/);
  assert.match(actions, /Skip to Drowned Vault/);
  const won = result(true);
  assert.match(soloRouteActions(won, true, false, String), /^<button class="startbtn primary" id="b-next-scenario"/);
  assert.equal(won.progress.label, '1/3 cleared');
  assert.equal(won.progress.suggested.level, 9002);
  assert.equal(result(false).progress.label, '1/3 cleared');
  const last = localScenario(9003, 'labyrinth');
  const final = finishSolo({ map: last }, { diffKey: 'brutal', threatLevel: 1 }, true);
  assert.equal(final.next, undefined);
  assert.equal(final.progress.suggested.level, 9002);
  assert.equal(final.progress.label, '2/3 cleared');
  assert.equal(data.get('zillions_save'), 'campaign');
  localStorage.setItem = () => { throw Error('quota'); };
  assert.equal(result(true).progress, undefined);
  assert.equal(soloRecord(map, 'brutal').plays, 3);
});

test('a solo record cannot leak into the duel or battle rules that share the same map row', t => {
  const data = storage(t);
  for (const map of customMapCatalog().filter(map => map.rulesets)) {
    const key = 'zillions:record:' + map.id + ':normal';
    data.set(key, JSON.stringify({ plays: 1, best: 4, cleared: true }));
    assert.equal(soloProgress(map, 'normal').label, '1/1 cleared');
    const alternate = { ...map, ...map.rulesets[1] };
    assert.equal(soloRecord(alternate, 'normal'), null);
    assert.equal(soloProgress(alternate, 'normal'), null);
    data.set(key, JSON.stringify({ plays: -1, best: 4, cleared: 'yes' }));
    assert.equal(soloRecord(map, 'normal'), null);
  }
});
