import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {supabaseDailyStore} from '../api/daily.js';
const source=readFileSync(new URL('../src/main.js',import.meta.url),'utf8');
const start=source.indexOf('  _dropStashedDaily('),end=source.indexOf('  async _finishDailyRun(',start);
const method=source.slice(start,end);
test('an older submission cannot delete the next queued daily run',()=>{
 const older={replay:{hash:1},savedAt:1},newer={replay:{hash:2},savedAt:2};let current=newer;
 const drop=new Function('localStorage','PENDING_DAILY_KEY',`return ({${method}})._dropStashedDaily`)({removeItem(){current=null}},'daily');
 const app={_readStashedDaily:()=>current};
 drop.call(app,older);assert.deepEqual(current,newer);
 drop.call(app,newer);assert.equal(current,null);
});
test('a temporary expired login preserves the daily score for sign-in retry',async()=>{
 const begin=source.indexOf('  async _submitStashedDaily('),finish=source.indexOf('  _recordGameEnd(',begin);
 const submit=new Function('dailyScoreRequest',`return ({${source.slice(begin,finish)}})._submitStashedDaily`)(async()=>{throw new Error('sign_in_required')});
 let dropped=false;
 await submit.call({_readStashedDaily:()=>({replay:{hash:1}}),_dropStashedDaily:()=>{dropped=true},ui:{setDailyStatus(){}}});
 assert.equal(dropped,false);
});
test('leaderboard identity is a claimed handle, never a bootstrap profile label',async()=>{
 const store=supabaseDailyStore({url:'https://example.invalid',serviceKey:'test',fetchImpl:async()=>({ok:true,json:async()=>[{handle:'unclaimed_person',username_set:false}]})});
 assert.equal(await store.displayName('11111111-1111-1111-1111-111111111111'),'');
});

function dailyApp({ enabled = true, signedIn = false, full = false, outdated = false } = {}) {
  const storage = new Map();
  const localStorage = {
    getItem: k => storage.get(k),
    setItem(k,v) { if (full) throw Error('quota'); storage.set(k,v); },
    removeItem: k => storage.delete(k),
  };
  const deps = {
    localStorage, PENDING_DAILY_KEY: 'daily', acceptableDay: () => true,
    buildDailyReplay: game => ({ day:game.day || '2026-12-12', hash:game.hash ?? 123, v:1 }),
    dailyScore: standing => standing.score ?? 30,
    formatDailyStanding: () => '0 waves', shareReplayPath: () => null,
    dailyScoreRequest: async ({ replay }) => { submitted.push(replay.hash); return response; },
  };
  const submitted = [];
  let response;
  const start = source.indexOf('  _stashDaily(');
  const finish = source.indexOf('  _recordGameEnd(', start);
  const App = new Function(...Object.keys(deps), 'return class { ' + source.slice(start,finish) + ' }')(...Object.values(deps));
  const app = Object.assign(new App(), {
    _dailyChallenge: {}, _dailyOutdated: outdated, game: { dailyResult: {} },
    auth: { enabled, isSignedIn:()=>signedIn, status:()=>({ needsUsername:false }) },
    ui: { setDailyStatus: line => { app.line = line; }, dailyBriefOpen: () => false,
      showBanner: line => { app.banner = line; } },
    _signIn: () => { app.signIn = 'Google'; },
    _signInWithEmail: email => { app.signIn = email; },
  });
  return { app, storage, submitted, calls:()=>submitted.length, respond: value => { response = value; } };
}

test('only eligible guests get sign-in actions, with the correct queued score', async () => {
  const { app, storage, calls } = dailyApp();
  await app._finishDailyRun(false);
  assert.equal(app._endExtras.dailyGuest, true);
  assert.equal(app._endExtras.dailyScore, 30);
  assert.equal(JSON.parse(storage.get('daily_guest')).replay.hash, 123);
  assert.ok(!storage.has('daily'));
  assert.equal(calls(), 0);
});

test('static, outdated and quota-blocked games show local feedback and never submit an older run', async () => {
  for (const options of [{ enabled:false }, { outdated:true }, { signedIn:true, full:true }]) {
    const { app, storage, calls } = dailyApp(options);
    const before = JSON.stringify({ replay: { hash: 99 } });
    storage.set('daily', before);
    await app._finishDailyRun(false);
    assert.equal(app._endExtras.dailyGuest, false);
    assert.match(app._endExtras.dailyStatus, /Local score only/);
    assert.equal(storage.get('daily'), before);
    assert.equal(calls(), 0);
  }
});

test('only a confirmed server response can display a rank and retire a score', async () => {
  const { app, storage, respond } = dailyApp();
  await app._finishDailyRun(false);
  await app._approveGuestDaily();
  respond({ ok:false });
  await app._submitStashedDaily();
  assert.match(app.line, /pending/);
  assert.ok(storage.has('daily'));
  respond({ ok:true, improved:true, rank:1, score:30 });
  await app._submitStashedDaily();
  assert.match(app.line, /Rank 1 with 30/);
  assert.equal(storage.has('daily'), false);
});

test('a weaker retry keeps the stronger guest replay through explicit email or Google submission', async () => {
  for (const email of [undefined, 'player@example.invalid']) {
    const { app, storage, submitted, respond } = dailyApp();
    app.game.dailyResult.score = 6_000_030;
    await app._finishDailyRun(false);
    const best = storage.get('daily_guest');
    app.game.dailyResult.score = 30;
    app.game.hash = 456;
    await app._finishDailyRun(false);
    assert.equal(app._endExtras.dailyScore, 30);
    assert.equal(app._endExtras.dailyGuest, true);
    assert.match(app._endExtras.dailyStatus, /best pending score is 6000030/);
    assert.equal(storage.get('daily_guest'), best);
    assert.equal(storage.has('daily'), false);
    await app._approveGuestDaily(email);
    assert.equal(app.signIn, email ?? 'Google');
    assert.equal(storage.has('daily_guest'), false);
    assert.equal(JSON.parse(storage.get('daily')).replay.hash, 123);
    assert.deepEqual(submitted, []);
    // Interrupted sign-ins can be retried without re-stashing the lower run.
    await app._approveGuestDaily('new@example.invalid');
    assert.equal(app.signIn, 'new@example.invalid');
    app.auth.isSignedIn = () => true;
    app.auth.status = () => ({ needsUsername:true });
    await app._flushPendingDaily();
    assert.deepEqual(submitted, []);
    app.auth.status = () => ({ needsUsername:false });
    respond({ ok:true, improved:true, rank:3, score:6_000_030 });
    await app._flushPendingDaily();
    assert.deepEqual(submitted, [123]);
    assert.match(app.banner, /Rank 3 with 6000030/);
    assert.equal(storage.has('daily'), false);
  }
});

test('a separate sign-in honors the old outbox without submitting a guest replay until requested', async () => {
  const { app, storage, submitted, respond } = dailyApp();
  const old = JSON.stringify({ v:1, replay:{ day:'2026-12-12', hash:9 }, savedAt:123 });
  storage.set('daily', old);
  await app._finishDailyRun(false);
  app.game.dailyResult.score = 1_000_030;
  app.game.hash = 456;
  await app._finishDailyRun(false);
  assert.equal(storage.get('daily'), old);
  app.auth.isSignedIn = () => true;
  respond({ ok:true, improved:true, rank:3, score:30 });
  await app._flushPendingDaily();
  assert.deepEqual(submitted, [9]);
  assert.equal(JSON.parse(storage.get('daily_guest')).replay.hash, 456);
  respond({ ok:true, improved:true, rank:1, score:1_000_030 });
  await app._approveGuestDaily();
  assert.deepEqual(submitted, [9,456]);
  assert.ok(!storage.has('daily_guest'));
  assert.ok(!storage.has('daily'));
});

test('a stale guest screen cannot promote a different replay or overwrite another tab', async () => {
  const { app, storage, submitted } = dailyApp();
  await app._finishDailyRun(false);
  const other = JSON.stringify({ v:1, replay:{ day:'2026-12-12', hash:777 }, savedAt:123, score:90 });
  storage.set('daily_guest', other);
  await app._approveGuestDaily();
  assert.match(app.banner, /changed/);
  assert.equal(app.signIn, undefined);
  assert.equal(storage.get('daily_guest'), other);
  assert.equal(storage.has('daily'), false);
  assert.deepEqual(submitted, []);
});

test('signed-in retries preserve a pending best on the same day but never substitute it for another day', async () => {
  const { app, storage, submitted } = dailyApp({ signedIn:true });
  app.game.dailyResult.score = 2_000_030;
  await app._finishDailyRun(false);
  app.game.dailyResult.score = 30;
  app.game.hash = 456;
  await app._finishDailyRun(false);
  assert.equal(JSON.parse(storage.get('daily')).replay.hash, 123);
  app.game.day = '2026-12-13';
  await app._finishDailyRun(false);
  assert.equal(JSON.parse(storage.get('daily')).replay.hash, 456);
  assert.deepEqual(submitted, [123,123,456]);
});
