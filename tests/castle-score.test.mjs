import test from 'node:test';
import assert from 'node:assert/strict';
import { CASTLE_CUES, CastleScoreDirector, localScoreWin } from '../src/castle-score.js';
import { CastleScorePlayer } from '../src/castle-score-player.js';

function scoreGame(time = 0) {
  return {
    time,
    phase: 'live',
    ironRain: { prep: 0 },
    forecast: [],
    plots: [],
    stance: 'guard',
    upcomingSiege() { return this.forecast; },
  };
}

test('castle music covers six phases during a deterministic two-hour match trace', () => {
  const director = new CastleScoreDirector();
  const game = scoreGame();
  const runs = [];
  const duration = new Map();

  for (let i = 0; i < 7200 * 4; i++) {
    game.time = i / 4;
    const interval = game.time % 400;
    game.phase = game.time < 40 ? 'found' : 'live';
    game.forecast = interval >= 100 && interval < 112 ? [{ seconds: 112 - interval }] : [];
    game.plots = interval >= 225 && interval < 260 ? [{ work: { mode: 'repair' } }] : [];
    game.stance = interval >= 260 && interval < 340 ? 'attack' : 'guard';
    const flicker = interval % 19 < 0.25 ? 4 : 0;
    const nearby = interval >= 112 && interval < 210 ? 8 : flicker;
    const cue = director.update(game, nearby);
    if (!runs.length || runs.at(-1).cue !== cue) runs.push({ cue, time: game.time });
    duration.set(cue, (duration.get(cue) ?? 0) + 0.25);
  }

  assert.deepEqual([...duration.keys()].sort(), Object.keys(CASTLE_CUES).sort());
  assert.deepEqual(runs.slice(0, 7), [
    { cue: 'preparation', time: 0 },
    { cue: 'scouting', time: 43 },
    { cue: 'warning', time: 100.75 },
    { cue: 'assault', time: 112.75 },
    { cue: 'scouting', time: 220 },
    { cue: 'repair', time: 230.25 },
    { cue: 'rally', time: 262 },
  ]);
  assert.ok(runs.every((entry, i) => i === 0 || entry.time - runs[i - 1].time >= 8));
  assert.equal(runs.filter(({ cue }) => cue === 'assault').length, 18);
  assert.equal([...duration.values()].reduce((sum, seconds) => sum + seconds, 0), 7200);
  assert.ok(duration.get('assault') < 2200);
});

test('castle music initializes directly on reload, holds on paused time, and relinquishes to results', () => {
  const director = new CastleScoreDirector();
  const game = scoreGame(825.5);
  game.forecast = [{ seconds: 7 }];
  assert.equal(director.update(game), 'warning');
  game.forecast = [];
  for (let i = 0; i < 20; i++) assert.equal(director.update(game), 'warning');
  game.time += 8;
  assert.equal(director.update(game), 'scouting');
  game.time = 2;
  game.ironRain.prep = 30;
  assert.equal(director.update(game), 'preparation');
  game.over = true;
  assert.equal(director.update(game), null);
  assert.equal(director.update({ ...scoreGame(), ironRain: null }), null);
});

function fakePlayer() {
  const graph = [];
  const activations = [];
  const media = [];
  function node() {
    const ramps = [];
    return {
      ramps,
      gain: {
        value: 0,
        setValueAtTime(value) { this.value = value; },
        cancelScheduledValues() {},
        linearRampToValueAtTime(value, time) { ramps.push([value, time]); },
      },
      connect(destination) { return destination; },
      disconnect() {},
    };
  }
  const ctx = {
    state: 'running', currentTime: 0,
    createGain() { const n = node(); graph.push(n); return n; },
    createMediaElementSource: node,
  };
  const player = new CastleScorePlayer(ctx, node(), active => activations.push(active), () => {
    const events = new Map();
    const entry = {
      currentTime: 0,
      duration: 240,
      addEventListener(type, callback) { events.set(type, callback); },
      emit(type) { events.get(type)?.(); },
      pause() { this.paused = true; },
      play() { this.paused = false; },
      load() {},
      removeAttribute() { this.src = ''; },
    };
    media.push(entry);
    return entry;
  });
  return { player, ctx, media, activations };
}

const settle = () => new Promise(resolve => setImmediate(resolve));

test('long cues crossfade, stay within three decks, and resume an evicted cue', async () => {
  const { player, ctx, activations } = fakePlayer();
  try {
    player.setCue('preparation');
    await settle();
    const first = player.active;
    assert.equal(first.id, 'preparation');
    assert.equal(first.media.loop, true);
    assert.match(first.media.src, /preparation\.ogg$/);
    first.media.currentTime = 42;

    ctx.currentTime = 8;
    player.setCue('warning');
    assert.strictEqual(player.active, first);
    await settle();
    assert.deepEqual(first.gain.ramps.at(-1), [0, 10.5]);
    assert.deepEqual(player.active.gain.ramps.at(-1), [0.5, 10.5]);

    for (const id of ['assault', 'repair', 'rally', 'scouting']) {
      ctx.currentTime += 8;
      player.setCue(id);
      await settle();
      assert.equal(player.active.id, id);
      assert.ok(player.decks.size <= 3);
    }
    assert.equal(player.decks.has('preparation'), false);
    assert.equal(player.positions.get('preparation'), 42);
    player.setCue('preparation');
    await settle();
    player.active.media.emit('loadedmetadata');
    assert.equal(player.active.media.currentTime, 42);
    player.setCue(null);
    assert.deepEqual(activations, [true, true, true, true, true, true, true, false]);
  } finally {
    player.dispose();
  }
});

test('a late or failed stream cannot take over sound after the scene changes', async () => {
  const { player, ctx, activations, media } = fakePlayer();
  try {
    ctx.state = 'suspended';
    player.setCue('scouting');
    assert.equal(media.length, 0);
    ctx.state = 'running';
    player.setCue('scouting');
    let resolve;
    media[0].play = () => new Promise(done => { resolve = done; });
    await settle();
    player.setCue('assault');
    media[1].play = () => Promise.reject(new Error('asset unavailable'));
    await settle();
    resolve();
    await settle();
    assert.equal(player.active, null);
    assert.deepEqual(activations, []);
    assert.equal(media[0].paused, true);
    player.setCue('assault');
    assert.equal(media.length, 2);
    ctx.currentTime = 21;
    player.setCue('assault');
    await settle();
    assert.equal(player.active.id, 'assault');
  } finally {
    player.dispose();
  }
});

test('Briarford scores the local side, uses public objectives and resolves opposite results', () => {
  const west = { x:0,z:0 }, east = { x:40,z:40 };
  const first = { x:40, z:42, contested:true, owner:null };
  const homes = [{hp:500,maxHp:500},{hp:500,maxHp:500}];
  const game = {
    time:12, heroes:[west, west, east, east], conquest:{sites:[first, {owner:1}]},
    castleRelations:{sides:[0,0,1,1],alive:15}, hqFor(seat){return homes[seat >> 1];},
  };
  const cue = seat => new CastleScoreDirector().update(game,0,seat);
  assert.equal(cue(0),'scouting');
  assert.equal(cue(3),'assault');
  first.contested = false;
  first.owner = 1;
  assert.equal(cue(3),'rally');
  assert.equal(cue(1),'scouting');
  homes[0].hp = 120;
  assert.equal(cue(0),'warning');
  east.dead = true;
  assert.equal(cue(2),'repair');
  game.over = true;
  game.castleRelations.alive = 12;
  assert.equal(cue(0),null);
  assert.equal(localScoreWin(game,1),false);
  assert.equal(localScoreWin(game,2),true);
  assert.equal(localScoreWin({over:true,won:true},0),true);
});
