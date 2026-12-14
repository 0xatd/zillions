import assert from 'node:assert/strict';
import test from 'node:test';
import {
  clearConquestCareer, conquestCareer, conquestMilestones, finishConquest, noteConquestMoments,
} from '../src/conquest-career.js';

function storage(t) {
  const store = new Map([['zillions_save','campaign'], ['zillions:solo:campaign-1','local run']]);
  const original = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: {
    getItem: k => store.get(k), setItem: (k,v) => store.set(k,v), removeItem: k => store.delete(k),
  } });
  t.after(() => {
    if (original) Object.defineProperty(globalThis, 'localStorage', original);
    else delete globalThis.localStorage;
  });
  return store;
}
function match(alive = 12) {
  return {
    castleRelations: { sides: [0,0,1,1], alive },
    conquest: { captures: [1, 3], reinforcements: [2, 12] },
    over: true, time: 61.4, diffKey: 'normal',
    heroes: ['tynor','sniper','draco','scott'].map(key => ({ key, heroKills: 1, heroDeaths: 2, heroAssists: 1 })),
    inputLog: [[1,{ t:'hdir',p:2,x:0,z:0 }], [3,{ t:'horder',p:0 }], [90,{ t:'horder',p:2 }]],
    computerSeats: { 3: 'normal' },
  };
}
test('Records count exactly once for the local seat. Totals use that side, preserve draws and separate heroes.', t => {
  storage(t);
  const game = match();
  const before = structuredClone(game);
  const first = finishConquest(game, 2, true);
  assert.deepEqual(game, before);
  assert.deepEqual(first.earned, ['First victory']);
  assert.strictEqual(finishConquest(game, 2, true), first);
  assert.deepEqual(first.total, { games: 1, wins: 1, draws: 0, captures: 3, troops: 12, kills: 1, deaths: 2, assists: 1 });
  for (let i=0;i<4;i++) finishConquest(match(), 0, false);
  const draw = finishConquest(match(0), 2, true);
  assert.equal(draw.total.games, 6);
  assert.equal(draw.total.wins, 1);
  assert.equal(draw.total.draws, 1);
  assert.equal(draw.heroes.draco.games, 2);
  assert.equal(draw.heroes.tynor.games, 4);
  assert.equal(draw.heroes.tynor.captures, 4);
  const saved = conquestCareer();
  assert.equal(saved.recent.length, 5);
  assert.equal(saved.recent[0].draw, true);
  assert.equal(saved.recent[0].seconds, 62);
  assert.deepEqual(conquestMilestones(saved.heroes).badges, ['First victory','10 takedowns']);
  assert.doesNotMatch(JSON.stringify(saved), /inputLog|horder|roomId|ticket|session/);
});
test('a guest can reload the final report without counting another match', t => {
  storage(t);
  const session = new Map();
  const original = Object.getOwnPropertyDescriptor(globalThis, 'sessionStorage');
  Object.defineProperty(globalThis, 'sessionStorage', { configurable: true, value: {
    getItem: k => session.get(k), setItem: (k, v) => session.set(k, v),
  } });
  t.after(() => {
    if (original) Object.defineProperty(globalThis, 'sessionStorage', original);
    else delete globalThis.sessionStorage;
  });
  const game = { ...match(), rngSeed: 12, steps: 1800 };
  assert.equal(finishConquest(game, 2, true).total.games, 1);
  assert.equal(finishConquest({ ...game }, 2, true), null);
  assert.equal(conquestCareer().recent.length, 1);
  assert.equal(finishConquest({ ...game, rngSeed: 13 }, 2, true).total.games, 2);
});

test('Timestamps skip neutral input, opponents, later events and incomplete game logs', t => {
  storage(t);
  const game = match();
  game.events = [{type:'conquestCapture',side:0}, { type:'heroElimination',player:1,assists:[] }];
  game.time = 2;
  noteConquestMoments(game, 2);
  game.events = [{type:'conquestCapture',side:1}];
  game.time = 4;
  noteConquestMoments(game, 2);
  game.events.push({type:'heroElimination',player:3,assists:[2]});
  game.time = 6;
  noteConquestMoments(game, 2);
  game.events.push({type:'heroElimination',player:2,assists:[]});
  game.time = 8;
  noteConquestMoments(game, 2);
  const first = finishConquest(game, 2, true);
  assert.deepEqual(first.moments, { order:3, post:4, takedown:6 });
  const restored = { ...game, inputLog:null };
  noteConquestMoments(restored, 2);
  const { moments } = finishConquest(restored, 2, true);
  assert.equal(moments.post, undefined);
  assert.equal(moments.takedown, undefined);
  assert.equal(moments.order, undefined);
});
test('Only completed games count. Clearing or refusing local history never affects other saves.', t => {
  const data = storage(t);
  assert.equal(finishConquest({ ...match(), over:false }, 0, false), null);
  assert.equal(finishConquest(match(15), 2, true), null);
  assert.equal(finishConquest(match(), 3, false), null);
  assert.equal(data.size, 2);
  finishConquest(match(), 0, false);
  assert.equal(data.size, 3);
  assert.equal(clearConquestCareer(), true);
  assert.deepEqual([...data.values()], ['campaign','local run']);
  assert.deepEqual(conquestCareer(), { heroes:{}, recent:[] });
  localStorage.setItem = () => { throw Error('quota'); };
  assert.equal(finishConquest(match(), 0, false).unavailable, true);
  assert.deepEqual(conquestCareer(), { heroes:{}, recent:[] });
});

test('A report can name the winning side’s most productive uninterrupted hold', t => {
  storage(t);
  const game = match();
  game.conquest.sites = [{name:'South Ford'}];
  const event = (time, side, capture) => {
    game.time = time;
    game.events = [{ type:capture ? 'conquestCapture' : 'conquestWave', site:0, side, count:capture ? 3 : 2 }];
    noteConquestMoments(game,0);
  };
  event(12.2,1,true);
  event(31.2,1,false);
  event(47,0,true);
  event(72,1,true);
  assert.deepEqual(finishConquest(game,0,false).highlight,{name:'South Ford',time:12,side:1,troops:5});
  assert.doesNotMatch(JSON.stringify(conquestCareer()),/South Ford/);
});
