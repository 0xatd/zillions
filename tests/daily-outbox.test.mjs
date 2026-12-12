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
    buildDailyReplay: () => ({ day:'2026-12-12', hash:123 }), dailyScore: () => 30,
    formatDailyStanding: () => '0 waves', shareReplayPath: () => null,
    dailyScoreRequest: async () => { calls++; return response; },
  };
  let calls = 0;
  let response;
  const start = source.indexOf('  _stashDaily()');
  const finish = source.indexOf('  _recordGameEnd(', start);
  const App = new Function(...Object.keys(deps), 'return class { ' + source.slice(start,finish) + ' }')(...Object.values(deps));
  const app = Object.assign(new App(), {
    _dailyChallenge: {}, _dailyOutdated: outdated, game: { dailyResult: {} },
    auth: { enabled, isSignedIn:()=>signedIn, status:()=>({ needsUsername:false }) },
    ui: { setDailyStatus: line => { app.line = line; } },
  });
  return { app, storage, calls:()=>calls, respond: value => { response = value; } };
}

test('only eligible guests get sign-in actions, with the correct queued score', async () => {
  const { app, storage, calls } = dailyApp();
  await app._finishDailyRun(false);
  assert.equal(app._endExtras.dailyGuest, true);
  assert.equal(app._endExtras.dailyScore, 30);
  assert.equal(JSON.parse(storage.get('daily')).replay.hash, 123);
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
  respond({ ok:false });
  await app._submitStashedDaily();
  assert.match(app.line, /pending/);
  assert.ok(storage.has('daily'));
  respond({ ok:true, improved:true, rank:1, score:30 });
  await app._submitStashedDaily();
  assert.match(app.line, /Rank 1 with 30/);
  assert.equal(storage.has('daily'), false);
});
