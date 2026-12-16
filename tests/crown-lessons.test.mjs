import assert from 'node:assert/strict';
import test from 'node:test';
import { newRun, missionSetup, proceed, record } from '../src/crown/journey.js';
import { advance, createBattle, order, skills } from '../src/crown/sim.js';
import { gear } from '../src/crown/command-shop.js';
import { lessons } from '../src/crown/command-lessons.js';
import { riverLane } from '../src/crown/command-banner.js';

const rain = skills('sniper')[0], ring = gear('thorn');
const planning = (g, seen) => lessons(g,rain,ring,seen);
const gate = () => createBattle(...missionSetup(newRun(0)));

test('opening tips respond to accepted orders and do not affect simulation or restart',()=>{
  const g=gate(), seen=new Set(), coach=planning(g,seen);
  assert.equal(coach.step(true),'');
  advance(g,.6);
  const before=JSON.stringify(g);
  assert.equal(coach.step(false),'rain');
  assert.equal(JSON.stringify(g),before);
  assert.equal(order(g,{type:'cast',slot:0}),false);
  assert.equal(coach.step(false),'rain','a failed order cannot teach the cast');
  assert.ok(order(g,{type:'cast',slot:0,x:40,z:28}));
  assert.equal(coach.step(false),'');
  advance(g,3);
  assert.equal(coach.step(false),'move');
  assert.ok(order(g,{type:'move',x:40,z:38}));
  assert.equal(coach.step(false),'');
  advance(g,9);
  assert.ok(g.hero.gold>=ring.cost);
  assert.equal(coach.step(false),'shop');
  assert.ok(order(g,{type:'buy',key:ring.key}));
  assert.equal(coach.step(false),'');
  const retry=gate(), again=planning(retry,seen);
  advance(retry,3);
  assert.equal(again.step(false),'');
});

test('existing knowledge, story and danger take priority over coaching',()=>{
  const g=gate(), coach=planning(g);
  assert.equal(riverLane(g),'Center lane');
  order(g,{type:'move',x:40,z:38});
  advance(g,1);
  assert.equal(coach.step(true),'');
  g.hero.hp=20;
  assert.equal(coach.step(false),'');
  g.hero.hp=g.hero.maxHp;
  const regular=g.focus;
  g.focus={label:'Stop the breach'};
  assert.equal(coach.step(false),'');
  const foe=g.units.find(u=>u.side===1 && u.lane!==g.lane && !u.hidden);
  g.focus.x=foe.x;
  g.focus.z=foe.z;
  assert.equal(riverLane(g),foe.lane===0?'West breach':'East breach');
  g.focus=regular;
  assert.equal(coach.step(false),'rain');
  assert.equal(coach.step(true),'');
  advance(g,4);
  g.hero.gold=ring.cost-1;
  assert.equal(coach.step(false),'','do not resume a dismissed prompt');
  g.hero.gold=ring.cost;
  g.zones.push({side:1,x:g.hero.x,z:g.hero.z,r:4});
  assert.equal(coach.step(false),'');
  g.zones.length=0;
  assert.equal(coach.step(false),'shop');
  coach.used('shop');
  assert.equal(coach.step(false),'');
});

test('a new lane only needs a cue when Fen is away from the action',()=>{
  const g=gate(), coach=planning(g,new Set(['move','rain','shop']));
  advance(g,26);
  assert.equal(coach.step(false),'lane');
  assert.ok(order(g,{type:'move',x:g.focus.x,z:g.focus.z}));
  assert.equal(coach.step(false),'');
  const nearby=planning(g,new Set(['move','rain','shop']));
  g.hero.x=g.focus.x;
  assert.equal(nearby.step(false),'');
});

test('Lockup guides the first jailer and dropped key only',()=>{
  const siege=gate();
  siege.outcome='won';
  const g=createBattle(...missionSetup(proceed(record(newRun(0),siege))));
  const coach=planning(g);
  advance(g,10);
  assert.equal(coach.step(false),'locate');
  coach.used('locate');
  assert.equal(coach.step(false),'');
  advance(g,2);
  g.pickups.push({x:g.hero.x+4,z:g.hero.z,r:2,kind:'key'});
  assert.equal(coach.step(false),'key');
  g.count=1;
  assert.equal(coach.step(false),'');
  g.mission.room='crypt';
  assert.equal(planning(g),null);
});
