import test from 'node:test';
import assert from 'node:assert/strict';
import { HEROES } from '../src/config.js';
import { fieldTeam } from '../src/briarford.js';
import { clashes, guidedLineup, soloLineup, swapSeat } from '../src/solo-teams.js';

test('five opening matchups use twenty distinct heroes once each', () => {
  assert.deepEqual(clashes.flatMap(([,keys]) => keys).sort(),Object.keys(HEROES).sort());
  for (const [title,keys] of clashes) {
    assert.equal(keys.length,4,title);
    const team = soloLineup(keys[0],'casual',keys);
    assert.deepEqual(team.map(e=>e.k),keys);
    assert.deepEqual(team.map(e=>e.computer),[undefined,'normal','casual','casual']);
    assert.deepEqual(team.map(e=>e.team),[0,0,1,1]);
  }
});

test('the opening lineups preserve distinct seats while drills keep their scripted matchup', () => {
  for (const k of Object.keys(HEROES)) {
    const team = soloLineup(k,'casual');
    assert.deepEqual(team.map(seat => seat.k),[k,k==='turtle'?'draco':'turtle',
      k==='sven'?'axe':'sven',k==='danny'?'corvin':'danny']);
    const normal = soloLineup(k,'normal');
    assert.deepEqual(normal.map(seat => seat.k),[k,k==='draco'?'turtle':['corvin','sven'].includes(k)?'torren':'draco',
      k==='sven'?'axe':'sven',k==='corvin'?'turtle':'corvin']);
    assert.equal(new Set(normal.map(seat=>seat.k)).size,4);
    assert.deepEqual(team.map(seat => seat.computer),[undefined,'normal','casual','casual']);
    assert.deepEqual(soloLineup(k,'casual',null,true),fieldTeam([{k}],'casual'));
  }
});

test('quick-picking every possible lead never duplicates a bot or modifies the configured team', () => {
  for (const k of Object.keys(HEROES)) {
    assert.deepEqual(soloLineup(k,'brutal',null),fieldTeam([{k}],'brutal'));
    for (const [,keys] of clashes) {
      const original = keys.slice();
      const team = soloLineup(k,'brutal',keys);
      assert.deepEqual(team.map(u=>u.computer),[undefined,'normal','brutal','brutal']);
      assert.equal(team[0].k,k);
      assert.equal(new Set(team.map(u=>u.k)).size,4);
      assert.deepEqual(keys,original);
    }
  }
  assert.deepEqual(swapSeat(['lina','kesh','john','alexander'],1,'john'),['lina','john','kesh','alexander']);
});

test('guided matches teach visible rivals and preserve explicit team picks', () => {
  const keys = clashes[0][1];
  for (const hero of Object.keys(HEROES)) {
    const team = guidedLineup(hero);
    assert.equal(team[0].k, hero);
    assert.equal(new Set(team.map(seat => seat.k)).size,4);
    assert.deepEqual(team.map(seat => seat.computer),[undefined,'normal','casual','casual']);
    assert.ok(team.slice(2).every(seat => seat.k !== 'danny'));
    assert.deepEqual(guidedLineup(hero, keys), soloLineup(hero, 'casual', keys));
  }
  assert.deepEqual(guidedLineup('sniper').map(seat => seat.k),['sniper','turtle','sven','draco']);
});
