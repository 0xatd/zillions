import test from 'node:test';
import assert from 'node:assert/strict';
import { Game } from '../src/game.js';
import { TerrainField } from '../src/terrain.js';
import { CONQUEST_ID, SIM_DT, levelById } from '../src/config.js';
import { stateHash } from '../src/lockstep-hash.js';
import { LOBBY_PROTOCOL_VERSION, roomCompatibility } from '../src/online.js';
import { SIM_HASH_SALT } from '../src/lockstep-hash.js';
import { dailyChallenge } from '../src/daily.js';
import {
  SIM_VERSION, SHARE_LIMITS, boardReplayId, buildShareReplay, decideReplayPublish,
  openReplay, playReplayTo, replayProblem, replayShare, shareReplayFromDaily, validateShareReplay,
} from '../src/share-replay.js';
import { processReplayPublish, processReplayRead, supabaseReplayStore } from '../api/replay.js';
import { replayPageHtml, replayPageModel } from '../api/replay-page.js';
import { walkAndClaim } from './helpers/claim.mjs';

function openingSite(game) {
  if (!game.castleCapture) return 0;
  const hero = game.heroes[0];
  let best = 0, bestD = Infinity;
  game.map.sites.forEach((site, index) => {
    const d = (hero.x - site.x) ** 2 + (hero.z - site.z) ** 2;
    if (d < bestD) { bestD = d; best = index; }
  });
  return best;
}

function play({ heroes = [{ k: 'scott', camp: { level: 2, xp: 0, items: [], upgrades: { aura: 1 }, relics: [] } }], mode = 'campaign', levelId = 1, difficulty = 'normal', culture = 'european', seed = 123456, frames = 36, daily = null, builderOpening = false } = {}) {
  const level = levelById(levelId);
  const mapSeed = daily ? daily.mapSeed : level.seed;
  const map = new TerrainField(mapSeed, level.theme, { size: level.size, nests: level.nests });
  const game = new Game(map, difficulty, heroes, null, levelId, mode, {
    rngSeed: seed, culture, builderOpening, ...(daily ? { daily } : {}),
  });
  game.inputLog = [];
  walkAndClaim(game, openingSite(game));
  while (game.steps < frames && !game.over) {
    if (game.steps === 4) game.exec({ t: 'hdir', p: 0, x: 1, z: 0, s: false });
    if (game.steps === 8) game.exec({ t: 'hdir', p: 1, x: 0, z: -1, s: true });
    if (game.steps === 12) game.exec({ t: 'stance', s: 'defend', p: 0 });
    if (game.steps === 16) game.exec({ t: 'focus', p: 0, id: null });
    game.update(SIM_DT);
  }
  return game;
}

test('a recorded replay reproduces the final lockstep hash, including a seek', () => {
  const game = play({ heroes: ['scott', 'alexander'] });
  const replay = buildShareReplay(game, { leaders: ['scott', 'alexander'], difficulty: 'normal' });
  assert.ok(replay);
  assert.equal(replay.sim, SIM_VERSION);
  assert.equal(replay.leaders.length, 2);
  const verified = replayShare(replay, { snapEvery: 10, snapCap: 8 });
  assert.equal(verified.status, 'verified');
  assert.equal(verified.hash, stateHash(game));
  assert.equal(verified.steps, game.steps);

  const session = openReplay(replay);
  playReplayTo(session, 20, { snapEvery: 10, snapCap: 8 });
  assert.ok(session.snaps.some((entry) => entry.step > 0 && entry.snap));
  const midHash = stateHash(session.game);
  playReplayTo(session, 8, { snapEvery: 10, snapCap: 8 });
  assert.ok(session.step <= 8);
  playReplayTo(session, 20, { snapEvery: 10, snapCap: 8 });
  assert.equal(stateHash(session.game), midHash);
  playReplayTo(session, replay.frames, { snapEvery: 10, snapCap: 8 });
  assert.equal(stateHash(session.game), stateHash(game));
});

test('a daily recording uses the day and reproduces the hash', () => {
  const challenge = dailyChallenge('2026-11-25');
  const game = play({
    heroes: challenge.hero,
    mode: 'daily',
    levelId: challenge.levelId,
    culture: challenge.culture,
    seed: challenge.seed,
    daily: challenge,
    frames: 24,
  });
  const replay = buildShareReplay(game);
  assert.equal(replay.day, challenge.day);
  assert.equal(replay.leaders[0], challenge.hero);
  const verified = replayShare(replay);
  assert.equal(verified.status, 'verified');
  assert.equal(verified.hash, stateHash(game));
  const fromDaily = shareReplayFromDaily({
    v: 1, day: challenge.day, seed: challenge.seed >>> 0, frames: game.steps, hero: challenge.hero,
    culture: challenge.culture, levelId: challenge.levelId, hash: stateHash(game), log: game.inputLog,
  }, { won: game.won });
  assert.equal(replayShare(fromDaily).status, 'verified');
});

test('a simulation version mismatch is refused before the log is played', () => {
  const game = play({ frames: 8 });
  const replay = buildShareReplay(game);
  assert.equal(SIM_VERSION, SIM_HASH_SALT);
  assert.equal(SIM_VERSION, LOBBY_PROTOCOL_VERSION);
  for (const version of [28, 29, 61, SIM_VERSION + 1]) {
    assert.equal(roomCompatibility({ protocol_version: version }).compatible, false);
    assert.equal(validateShareReplay({ ...replay, sim: version }).error, 'sim_version_mismatch');
  }
  const stale = { ...replay, sim: SIM_VERSION + 7 };
  const checked = validateShareReplay(stale);
  assert.equal(checked.ok, false);
  assert.equal(checked.error, 'sim_version_mismatch');
  assert.equal(checked.detail.expected, SIM_VERSION);
  const played = replayShare(stale);
  assert.equal(played.status, 'version');
  assert.equal(played.session, undefined);
  assert.match(replayProblem(played), /not played/);
  const future = validateShareReplay({ ...replay, v: SHARE_LIMITS.maxLog });
  assert.equal(future.error, 'unsupported_replay_version');
  const forged = replayShare({ ...replay, hash: (replay.hash + 1) | 0 });
  assert.equal(forged.status, 'mismatch');
});

test('a replay server on a different build offers a retry instead of blaming a matching recording', () => {
  for (const expected of [SIM_VERSION - 1, SIM_VERSION + 1]) {
    const message = replayProblem({ error: 'sim_version_mismatch', detail: { sim: SIM_VERSION, expected } });
    assert.match(message, /replay server/i);
    assert.match(message, /refresh/i);
  }
  const stale = replayProblem({ error: 'sim_version_mismatch', detail: { sim: SIM_VERSION - 1, expected: SIM_VERSION } });
  assert.ok(stale.includes(`recorded on simulation ${SIM_VERSION - 1}`));
  assert.ok(stale.includes(`runs simulation ${SIM_VERSION}`));
});

test('the share route stores a guest replay once and refuses a stale simulation', async () => {
  const game = play({ frames: 6 });
  const replay = buildShareReplay(game);
  const rows = [];
  const store = {
    async publish({ digest, replay: body, board }) {
      assert.equal(board, false);
      const found = rows.find((row) => row.digest === digest);
      if (found) return { id: found.id, duplicate: true };
      const decision = decideReplayPublish({ bytes: 10, recentUser: 0, recentIp: rows.length >= 12 ? 12 : 0 });
      if (!decision.ok) {
        const error = new Error(decision.error);
        error.status = decision.status;
        throw error;
      }
      const id = 'ABCDEFGH';
      rows.push({ id, digest, body });
      return { id, duplicate: false };
    },
    async read(id) {
      return rows.find((row) => row.id === id)?.body || null;
    },
  };
  const saved = await processReplayPublish({ userId: null, ipHash: 'a'.repeat(64), body: { replay, board: true }, store });
  assert.equal(saved.path, '/r/ABCDEFGH');
  const again = await processReplayPublish({ userId: null, ipHash: 'a'.repeat(64), body: { replay }, store });
  assert.equal(again.duplicate, true);
  assert.equal(again.id, saved.id);
  const loaded = await processReplayRead({ id: saved.id, store });
  assert.equal(loaded.ok, true);
  assert.equal(replayShare(loaded.replay).status, 'verified');
  rows[0].body = { ...rows[0].body, sim: SIM_VERSION + 3 };
  const stale = await processReplayRead({ id: saved.id, store });
  assert.equal(stale.ok, false);
  assert.equal(stale.error, 'sim_version_mismatch');
  const page = replayPageModel({
    id: 'ABCDEFGH',
    origin: 'https://zillions.taborlin.co',
    row: { hero: 'scott', won: false, mode: 'campaign', seed: replay.seed },
  });
  assert.equal(page.status, 200);
  assert.match(page.title, /Scott/);
  assert.equal(page.url, 'https://zillions.taborlin.co/r/ABCDEFGH');
  assert.match(replayPageHtml(page), /<base href="\/">/);
  assert.match(replayPageHtml(page), /href="\/briarford\.css"/);
  assert.equal(replayPageModel({ id: 'nope', origin: 'https://zillions.taborlin.co', row: null }).status, 404);
});

test('Conquest links use the stored level, without loading the full recording or misreporting a draw', async () => {
  for (const won of [false, true]) {
    const store = supabaseReplayStore({
      url: 'https://example.invalid', serviceKey: 'test',
      async fetchImpl(url) {
        const fields = new URL(url).searchParams.get('select').split(',');
        assert.ok(fields.includes('level_id'));
        assert.ok(!fields.includes('body'));
        return { ok: true, json: async () => [{ mode: 'campaign', level_id: CONQUEST_ID, hero: 'sniper', won, seed: 42 }] };
      },
    });
    const id = 'ABCDEFGH';
    const page = replayPageModel({ id, origin: 'https://example.invalid', row: await store.preview(id) });
    assert.match(page.title, /Conquest at Briarford/);
    assert.match(page.description, /2v2 Conquest · seed 42/);
    assert.doesNotMatch(page.description, /campaign|city|won|victory|defeat/i);
    assert.match(replayPageHtml(page), /og:title" content="Zillions replay — Conquest at Briarford"/);
  }
});

test('publish limits reject an oversized body and a full hour, and keep a duplicate', () => {
  assert.deepEqual(decideReplayPublish({ bytes: 10, recentUser: 0, recentIp: 0 }), { ok: true, duplicate: false });
  assert.equal(decideReplayPublish({ bytes: SHARE_LIMITS.maxBytes + 1, recentUser: 0, recentIp: 0 }).error, 'replay_too_large');
  assert.equal(decideReplayPublish({ bytes: 10, recentUser: SHARE_LIMITS.maxPerHour, recentIp: 0 }).status, 429);
  assert.equal(decideReplayPublish({ bytes: 10, recentUser: 0, recentIp: SHARE_LIMITS.maxPerHour }).error, 'rate_limited');
  assert.equal(decideReplayPublish({ bytes: SHARE_LIMITS.maxBytes + 1, recentUser: 0, recentIp: 0, existingId: 'ABCDEFGH' }).id, 'ABCDEFGH');
  assert.equal(boardReplayId(new Map([['u', 'ABCDEFGH']]), 'u'), 'ABCDEFGH');
  assert.equal(boardReplayId(new Map([['u', 'nope']]), 'u'), null);
});
test('battle-or-ally replays require a registered Iron Rain map and multiple commanders',async()=>{
 const {CASTLE_FLAGSHIP_ID,enableLocalCastleTrial}=await import('../src/config.js');
 enableLocalCastleTrial();
 const leaders=['scott','danny'],game=play({heroes:leaders,levelId:CASTLE_FLAGSHIP_ID,mode:'battle-or-ally',frames:8});
 const replay=buildShareReplay(game,{leaders,difficulty:'normal'});assert.ok(replay);
 assert.equal(replayShare(replay).status,'verified');
 assert.equal(validateShareReplay({...replay,levelId:1}).ok,false);
 assert.equal(validateShareReplay({...replay,leaders:['scott']}).ok,false);
});

test('builder-opening replays reproduce an active crew and no free army', () => {
  const game = play({ builderOpening: true });
  const replay = buildShareReplay(game);
  assert.equal(replay.builderOpening, true);
  assert.equal(game.units.filter(unit => !unit.hero).length, 0);
  const verified = replayShare(replay);
  assert.equal(verified.status, 'verified');
  assert.equal(verified.hash, stateHash(game));
});

test('a grouped construction order validates and reproduces its lockstep hash', () => {
  const game = play({ levelId: 2, heroes: ['scott'], frames: 24 });
  const gates = game.plots.filter(plot => plot.kind === 'wall' && plot.gate).slice(0, 2);
  const ids = gates.map(plot => plot.id);
  const [offer] = game.fortificationGroupOffers(ids);
  assert.ok(offer && game.gold >= offer.cost);
  game.exec({ t: 'raiseGroup', p: 0, ids, b: offer.key, mode: offer.mode, cost: offer.cost });
  assert.ok(gates.every(gate => gate.work));
  game.update(SIM_DT);
  const replay = buildShareReplay(game);
  assert.ok(replay);
  const verified = replayShare(replay);
  assert.equal(verified.status, 'verified');
  assert.equal(verified.hash, stateHash(game));
});

test('a field recording taken on the same tick as the last orders applies them once, even after seeking', () => {
  const level = levelById(CONQUEST_ID);
  const map = new TerrainField(level.seed,level.theme,level);
  const leaders = ['iska','john','vesper','torren'].map((k,i) =>
    ({ k, team:i >> 1, ...(i ? {computer:i === 1 ? 'normal' : 'brutal'} : {}) }));
  const game = new Game(map,'brutal',leaders,null,CONQUEST_ID,'campaign',{rngSeed:33});
  game.inputLog = [];
  while (game.steps < 50) game.update(SIM_DT);
  const before = stateHash(game);
  game.exec({ t:'horder',p:0,k:'move',x:42,z:42 });
  game.exec({ t:'horder',p:0,k:'move',x:45,z:40,queue:true });
  const replay = buildShareReplay(game);
  assert.equal(replay.frames,50);
  assert.notEqual(before,replay.hash);
  assert.deepEqual(replay.log.map(([step])=>step),[50,50]);
  const run = openReplay(replay);
  const seek = (n,maxSteps) => playReplayTo(run,n,{snapEvery:5,maxSteps});
  seek(50,49);
  assert.equal(run.step,49);
  assert.equal(run.cursor,0);
  for (const target of [50,50,10,50,12,50]) {
    seek(target);
    assert.equal(run.step,target);
    if (target === 50) {
      assert.equal(run.cursor,2);
      assert.equal(stateHash(run.game),replay.hash);
    } else assert.equal(run.cursor,0);
  }
  assert.equal(replayShare(replay).status,'verified');
});
