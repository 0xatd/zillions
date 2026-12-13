import assert from 'node:assert/strict';
import test from 'node:test';
import { levelById, SIM_DT } from '../src/config.js';
import { Game } from '../src/game.js';
import { stateHash } from '../src/lockstep-hash.js';
import { scenarioTargets } from '../src/scenario-orders.js';
import { buildShareReplay, replayShare, validateShareReplay } from '../src/share-replay.js';
import { TerrainField } from '../src/terrain.js';

function create({ level = 9001, mode = 'labyrinth', heroes = ['axe'], soloTrial, snap = null, diff = 'normal' } = {}) {
  const def = levelById(level);
  const game = new Game(new TerrainField(def.seed, def.theme, def), diff, heroes, snap, level, mode, {
    rngSeed: 42424, soloTrial,
  });
  game.inputLog = [];
  return game;
}

test('new solo Trials use authored room waves without changing multiplayer or non-Trial rules', () => {
  const game = create({soloTrial:true});
  const muster = game.nests[0].musterT;
  assert.equal(game.nests[0].hp, 950);
  assert.equal(create({soloTrial:true,diff:'casual'}).nests[0].hp, 760);
  assert.ok(create({soloTrial:true,diff:'brutal'}).nests[0].hp > 950);
  const original = create();
  assert.equal(original.soloTrial, false);
  const party = create({soloTrial:true, heroes:['axe','scott']});
  assert.equal(party.soloTrial, false);
  assert.equal(party.nests[0].hp, original.nests[0].hp);
  assert.equal(create({soloTrial:true,level:1,mode:'campaign'}).soloTrial, false);
  assert.equal(create({soloTrial:true,level:1,mode:'daily'}).soloTrial, false);
  for (let i = 0; i < 13 / SIM_DT; ++i) game.update(SIM_DT);
  assert.equal(game.nests[0].musterT, muster);
  assert.equal(game.labyrinthChoices.first, undefined);
  assert.equal(game.inputLog.length, 0);
  game._damageNest(game.nests[0], 99);
  assert.equal(game.nests[0].hp, 950, 'long range cannot skip an unopened chamber');
});

test('both original and new solo rules survive snapshot restore and replay, even on a new client', () => {
  for (const soloTrial of [false, true]) {
    const game = create({soloTrial});
    for (let i=0; i<90; ++i) game.update(SIM_DT);
    const save = JSON.parse(JSON.stringify(game.snapshot()));
    const restored = create({soloTrial:!soloTrial, snap:save});
    assert.equal(restored.soloTrial, soloTrial);
    assert.equal(restored.nests[0].maxHp, game.nests[0].maxHp);
    assert.equal(stateHash(restored), stateHash(game));
    const replay = buildShareReplay(game);
    assert.equal(replay.soloTrial, soloTrial || undefined);
    assert.equal(replayShare(replay).status, 'verified');
    const wrong = { ...replay, soloTrial:true, leaders:['axe','scott'] };
    assert.equal(validateShareReplay(wrong).ok, false);
    assert.equal(validateShareReplay({ ...replay, soloTrial:true, mode:'campaign', levelId:1 }).ok, false);
  }
});

test('named destinations track the actual choice and never move a hero without a command', () => {
  const game = create({soloTrial:true, diff:'casual'});
  const choices = scenarioTargets(game);
  assert.deepEqual(choices.map(c => c.label), ['Ash Bridge','Red Reliquary']);
  assert.deepEqual(game.inputLog, []);
  const { x, z } = choices[0];
  game.exec({t:'horder',p:0,k:'attack',x,z});
  for (let i=0; i<60 / SIM_DT && !game.labyrinthChoices.first; ++i) game.update(SIM_DT);
  assert.equal(game.labyrinthChoices.first, 'ash_bridge');
  assert.deepEqual(scenarioTargets(game).map(t => t.key), ['ash_bridge']);
  assert.equal(game.labyrinthEncounters[1].status, 'sealed');
  assert.equal(game.inputLog.length, 1);
  for (let i=0; i<120 / SIM_DT && !game.blessingOffers[0]; ++i) game.update(SIM_DT);
  assert.equal(game.stats.nests, 1);
  assert.ok(game.blessingOffers[0]?.length);
  assert.deepEqual(scenarioTargets(game), []);
  assert.ok(game.messages.every(m => !m.text.includes('still mustering')));
  game.exec({ t: 'blessing', p: 0, i: 0 });
  assert.deepEqual(scenarioTargets(game).map(t => t.label), ['Blood Cross']);
});
